-- Migration 002: Transactional PostgreSQL RPC Gateway (hsqlq_rpc)
-- Mục đích:
--   1. Cho phép frontend tĩnh (Vercel/Render không kèm Node proxy) vẫn chạy toàn bộ luồng Auth, Quốc Khố,
--      Thuế/Lương Hoàng Đế và Tư Khố 8 Thế Gia bên trong transaction Postgres thực sự (FOR UPDATE + ACID).
--   2. Thực thi phân quyền (RBAC) bằng HMAC-SHA256 token ký/kiểm tra trực tiếp trong Postgres,
--      secret nằm trong bảng riêng đã REVOKE toàn bộ quyền truy cập của anon/authenticated.
--   3. Tương thích hoàn toàn 1-1 với Express API tại backend/src/controllers/*.

create extension if not exists pgcrypto with schema extensions;

-- Bảng chứa secret nội bộ cho HMAC token (chỉ SECURITY DEFINER sở hữu mới đọc được)
create table if not exists public.app_internal_secrets (
  secret_key text primary key,
  secret_value text not null,
  created_at timestamptz not null default now()
);

insert into public.app_internal_secrets (secret_key, secret_value)
values (
  'rpc_hmac_secret',
  encode(extensions.gen_random_bytes(32), 'hex')
)
on conflict (secret_key) do nothing;

alter table public.app_internal_secrets enable row level security;
revoke all on table public.app_internal_secrets from public, anon, authenticated;

-- =====================================================================
-- Internal helpers (KHÔNG grant execute cho anon/authenticated)
-- =====================================================================

create or replace function public._hsqlq_b64url_encode(p_data bytea)
returns text
language sql
immutable
as $$
  select rtrim(translate(replace(encode(p_data, 'base64'), E'\n', ''), '+/', '-_'), '=');
$$;

create or replace function public._hsqlq_b64url_decode(p_input text)
returns bytea
language plpgsql
immutable
as $$
declare
  v_b64 text;
  v_pad int;
begin
  v_b64 := translate(coalesce(p_input, ''), '-_', '+/');
  v_pad := (4 - (length(v_b64) % 4)) % 4;
  if v_pad > 0 then
    v_b64 := v_b64 || repeat('=', v_pad);
  end if;
  return decode(v_b64, 'base64');
end;
$$;

create or replace function public._hsqlq_get_secret()
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_sec text;
begin
  select secret_value into v_sec
  from public.app_internal_secrets
  where secret_key = 'rpc_hmac_secret'
  limit 1;

  if v_sec is null or length(v_sec) < 16 then
    insert into public.app_internal_secrets (secret_key, secret_value)
    values ('rpc_hmac_secret', encode(extensions.gen_random_bytes(32), 'hex'))
    on conflict (secret_key) do nothing;

    select secret_value into v_sec
    from public.app_internal_secrets
    where secret_key = 'rpc_hmac_secret'
    limit 1;
  end if;

  return v_sec;
end;
$$;

create or replace function public._hsqlq_sign_token(
  p_profile_id uuid,
  p_username text,
  p_role text
)
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_header text;
  v_payload text;
  v_signing_input text;
  v_sig text;
  v_exp bigint;
begin
  v_exp := floor(extract(epoch from now()))::bigint + 7 * 86400;
  v_header := public._hsqlq_b64url_encode(convert_to('{"alg":"HS256","typ":"JWT"}', 'utf8'));
  v_payload := public._hsqlq_b64url_encode(
    convert_to(
      jsonb_build_object(
        'sub', p_profile_id::text,
        'username', p_username,
        'role', p_role,
        'exp', v_exp
      )::text,
      'utf8'
    )
  );
  v_signing_input := v_header || '.' || v_payload;
  v_sig := public._hsqlq_b64url_encode(
    extensions.hmac(
      convert_to(v_signing_input, 'utf8'),
      convert_to(public._hsqlq_get_secret(), 'utf8'),
      'sha256'
    )
  );
  return v_signing_input || '.' || v_sig;
end;
$$;

create or replace function public._hsqlq_verify_user(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_parts text[];
  v_signing_input text;
  v_expected_sig text;
  v_claims jsonb;
  v_exp bigint;
  v_sub uuid;
  v_prof jsonb;
begin
  if p_token is null or btrim(p_token) = '' then
    raise exception 'HTTP_401:Bạn cần đăng nhập để thực hiện thao tác này.';
  end if;

  v_parts := string_to_array(btrim(p_token), '.');
  if array_length(v_parts, 1) <> 3 then
    raise exception 'HTTP_401:Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.';
  end if;

  v_signing_input := v_parts[1] || '.' || v_parts[2];
  v_expected_sig := public._hsqlq_b64url_encode(
    extensions.hmac(
      convert_to(v_signing_input, 'utf8'),
      convert_to(public._hsqlq_get_secret(), 'utf8'),
      'sha256'
    )
  );

  if v_expected_sig <> v_parts[3] then
    raise exception 'HTTP_401:Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.';
  end if;

  v_claims := convert_from(public._hsqlq_b64url_decode(v_parts[2]), 'utf8')::jsonb;
  v_exp := coalesce((v_claims->>'exp')::bigint, 0);
  if v_exp < floor(extract(epoch from now()))::bigint then
    raise exception 'HTTP_401:Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  end if;

  v_sub := (v_claims->>'sub')::uuid;

  select jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'display_name', p.display_name,
    'role', p.role,
    'rank_title', p.rank_title,
    'residence', p.residence,
    'avatar_url', p.avatar_url,
    'bio', p.bio,
    'silver_balance', coalesce(p.silver_balance, 0),
    'gold_balance', coalesce(p.gold_balance, 0),
    'clan_id', p.clan_id,
    'clan_name', c.name,
    'clan_is_royal', coalesce(c.is_royal, false),
    'is_clan_head', coalesce(p.is_clan_head, false),
    'created_at', p.created_at
  )
  into v_prof
  from public.profiles p
  left join public.clans c on c.id = p.clan_id
  where p.id = v_sub
  limit 1;

  if v_prof is null then
    raise exception 'HTTP_401:Tài khoản không còn tồn tại trong hệ thống.';
  end if;

  return v_prof;
exception
  when invalid_text_representation then
    raise exception 'HTTP_401:Phiên đăng nhập không hợp lệ.';
end;
$$;

create or replace function public._hsqlq_is_emperor(p_role text, p_rank_title text)
returns boolean
language sql
immutable
as $$
  select
    lower(coalesce(p_role, '')) = 'hoang-de'
    or (
      lower(coalesce(p_role, '')) = 'hoang-that'
      and coalesce(p_rank_title, '') ~* '(thiên tử|hoàng đế|cửu ngũ)'
    );
$$;

create or replace function public._hsqlq_eff_role(p_role text, p_rank_title text)
returns text
language sql
immutable
as $$
  select case
    when public._hsqlq_is_emperor(p_role, p_rank_title) then 'hoang-de'
    else coalesce(nullif(btrim(p_role), ''), 'nguoi-dan')
  end;
$$;

create or replace function public._hsqlq_load_config()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_roles jsonb := '{}'::jsonb;
  v_penalty jsonb := '{"normalMultiplier":1,"overdueOnceMultiplier":2,"overdueThreeTimesMultiplier":3,"taxOpenDays":14,"timezone":"Asia/Ho_Chi_Minh"}'::jsonb;
  v_market jsonb := '{"choDienFeeRate":0.3,"nightMarketFeeRate":0}'::jsonb;
  v_purposes jsonb := '[{"id":"tra_gia_no","label":"Trả gia nô trong gia đình"},{"id":"cap_con_cai","label":"Cấp cho con cái thế gia"}]'::jsonb;
  v_rec record;
begin
  for v_rec in select config_key, config_value from public.economy_config loop
    if v_rec.config_key = 'role_financial_rules' and v_rec.config_value is not null then
      v_roles := v_rec.config_value;
    elsif v_rec.config_key = 'tax_penalty_rules' and v_rec.config_value is not null then
      v_penalty := v_penalty || v_rec.config_value;
    elsif v_rec.config_key = 'market_rules' and v_rec.config_value is not null then
      v_market := v_market || v_rec.config_value;
    elsif v_rec.config_key = 'clan_spend_purposes' and jsonb_typeof(v_rec.config_value) = 'array' then
      v_purposes := v_rec.config_value;
    end if;
  end loop;

  return jsonb_build_object(
    'roleFinancialRules', v_roles,
    'taxPenaltyRules', v_penalty,
    'marketRules', v_market,
    'clanSpendPurposes', v_purposes
  );
end;
$$;

create or replace function public._hsqlq_tax_state(
  p_profile public.profiles,
  p_cfg jsonb,
  p_month_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_eff_role text;
  v_rule jsonb;
  v_base_tax bigint;
  v_cur public.tax_records%rowtype;
  v_prev public.tax_records%rowtype;
  v_prev_month text;
  v_overdue int := 0;
  v_mult int := 1;
  v_penalty jsonb;
begin
  v_eff_role := public._hsqlq_eff_role(p_profile.role, p_profile.rank_title);
  v_rule := coalesce(p_cfg->'roleFinancialRules'->v_eff_role, p_cfg->'roleFinancialRules'->'nguoi-dan', '{}'::jsonb);
  v_base_tax := greatest(0, coalesce((v_rule->>'taxAmount')::bigint, 0));
  v_penalty := coalesce(p_cfg->'taxPenaltyRules', '{}'::jsonb);

  select * into v_cur
  from public.tax_records
  where profile_id = p_profile.id and month_key = p_month_key
  limit 1;

  if found then
    v_overdue := coalesce(v_cur.overdue_count, 0);
    if v_overdue >= 3 then
      v_mult := coalesce((v_penalty->>'overdueThreeTimesMultiplier')::int, 3);
    elsif v_overdue >= 1 then
      v_mult := coalesce((v_penalty->>'overdueOnceMultiplier')::int, 2);
    else
      v_mult := coalesce((v_penalty->>'normalMultiplier')::int, 1);
    end if;

    return jsonb_build_object(
      'monthKey', p_month_key,
      'status', v_cur.status,
      'overdueCount', v_overdue,
      'isOverdue', (v_overdue > 0 and v_cur.status <> 'paid'),
      'multiplier', v_mult,
      'baseTax', v_base_tax,
      'currentDueTax', v_base_tax * v_mult,
      'paidAmount', coalesce(v_cur.paid_amount, 0),
      'paidAt', v_cur.paid_at
    );
  end if;

  v_prev_month := to_char((to_date(p_month_key || '-01', 'YYYY-MM-DD') - interval '1 month')::date, 'YYYY-MM');
  select * into v_prev
  from public.tax_records
  where profile_id = p_profile.id and month_key = v_prev_month
  limit 1;

  if found and v_prev.status <> 'paid' then
    v_overdue := least(3, coalesce(v_prev.overdue_count, 0) + 1);
  end if;

  if v_overdue >= 3 then
    v_mult := coalesce((v_penalty->>'overdueThreeTimesMultiplier')::int, 3);
  elsif v_overdue >= 1 then
    v_mult := coalesce((v_penalty->>'overdueOnceMultiplier')::int, 2);
  else
    v_mult := coalesce((v_penalty->>'normalMultiplier')::int, 1);
  end if;

  return jsonb_build_object(
    'monthKey', p_month_key,
    'status', 'unpaid',
    'overdueCount', v_overdue,
    'isOverdue', (v_overdue > 0),
    'multiplier', v_mult,
    'baseTax', v_base_tax,
    'currentDueTax', v_base_tax * v_mult,
    'paidAmount', 0,
    'paidAt', null
  );
end;
$$;

create or replace function public._hsqlq_parse_pos_bigint(p_val text)
returns bigint
language plpgsql
immutable
as $$
declare
  v_trim text := btrim(coalesce(p_val, ''));
  v_num bigint;
begin
  if v_trim !~ '^\d+$' then
    return null;
  end if;
  v_num := v_trim::bigint;
  if v_num <= 0 then
    return null;
  end if;
  return v_num;
exception
  when others then
    return null;
end;
$$;

revoke all on function public._hsqlq_b64url_encode(bytea) from public, anon, authenticated;
revoke all on function public._hsqlq_b64url_decode(text) from public, anon, authenticated;
revoke all on function public._hsqlq_get_secret() from public, anon, authenticated;
revoke all on function public._hsqlq_sign_token(uuid, text, text) from public, anon, authenticated;
revoke all on function public._hsqlq_verify_user(text) from public, anon, authenticated;
revoke all on function public._hsqlq_is_emperor(text, text) from public, anon, authenticated;
revoke all on function public._hsqlq_eff_role(text, text) from public, anon, authenticated;
revoke all on function public._hsqlq_load_config() from public, anon, authenticated;
revoke all on function public._hsqlq_tax_state(public.profiles, jsonb, text) from public, anon, authenticated;
revoke all on function public._hsqlq_parse_pos_bigint(text) from public, anon, authenticated;

-- =====================================================================
-- Main RPC Gateway: public.hsqlq_rpc(p_action, p_token, p_payload)
-- =====================================================================

create or replace function public.hsqlq_rpc(
  p_action text,
  p_token text default null,
  p_payload jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_payload jsonb := coalesce(p_payload, '{}'::jsonb);
  v_cfg jsonb;
  v_tz text;
  v_month_key text;
  v_prev_month text;
  v_day int;
  v_actor jsonb;
  v_actor_role text;
  v_is_admin boolean;
  v_is_emperor boolean;

  -- Common vars
  v_raw_user text;
  v_lower_user text;
  v_pass text;
  v_card_role text;
  v_target_user text;
  v_prof public.profiles%rowtype;
  v_target public.profiles%rowtype;
  v_vault public.profiles%rowtype;
  v_clan public.clans%rowtype;
  v_old_clan public.clans%rowtype;
  v_prev_head public.profiles%rowtype;
  v_safe_prof jsonb;
  v_token text;

  v_clan_id text;
  v_profile_id uuid;
  v_target_id uuid;
  v_amount bigint;
  v_note text;
  v_reason text;
  v_action_adj text;
  v_purpose text;
  v_purpose_label text;

  v_tax_state jsonb;
  v_due_tax bigint;
  v_mult int;
  v_new_bal bigint;
  v_new_target_bal bigint;
  v_new_clan_bal bigint;
  v_new_vault bigint;

  v_eff_role text;
  v_role_rule jsonb;
  v_role_title text;
  v_salary bigint;
  v_yield bigint;

  v_mode text;
  v_granted_items jsonb := '[]'::jsonb;
  v_total_granted bigint := 0;
  v_m public.profiles%rowtype;

  v_total_paid bigint := 0;
  v_already_dep bigint := 0;
  v_pending_dep bigint := 0;

  v_pet public.posts%rowtype;
  v_pet_id uuid;
  v_pet_json jsonb;
  v_pet_amt bigint;
  v_pet_reason text;
  v_pet_emp text;

  v_fee_rate numeric;
  v_fee bigint;
  v_seller_net bigint;
  v_seller_name text;
  v_item_name text;
  v_icon_id text;
  v_desc text;
  v_role_text text;
  v_bag_json jsonb;
  v_log_row jsonb;

  v_clean_user text;
  v_clean_pass text;
  v_clean_role text;
  v_clean_disp text;
  v_clean_rank text;
  v_clean_res text;
  v_clean_bio text;
  v_clean_clan text;
  v_wants_head boolean;
  v_replace_head boolean;
  v_init_silver bigint;

  v_res jsonb;
begin
  v_cfg := public._hsqlq_load_config();
  v_tz := coalesce(v_cfg->'taxPenaltyRules'->>'timezone', 'Asia/Ho_Chi_Minh');
  v_month_key := to_char((now() at time zone v_tz)::date, 'YYYY-MM');
  v_prev_month := to_char(((now() at time zone v_tz)::date - interval '1 month')::date, 'YYYY-MM');
  v_day := extract(day from (now() at time zone v_tz))::int;

  -- ===================================================================
  -- 1. PUBLIC ACTIONS (không cần token)
  -- ===================================================================
  if p_action = 'treasury.config' then
    return v_cfg || jsonb_build_object(
      'currentMonthKey', v_month_key,
      'dayOfMonth', v_day
    );
  end if;

  if p_action = 'auth.login' then
    v_raw_user := btrim(coalesce(v_payload->>'username', ''));
    v_lower_user := lower(v_raw_user);
    v_pass := btrim(coalesce(v_payload->>'password', ''));
    v_card_role := nullif(btrim(coalesce(v_payload->>'role_id', '')), '');

    if v_raw_user = '' or v_pass = '' then
      raise exception 'HTTP_400:Vui lòng nhập đầy đủ Danh Hiệu / Tài Khoản và Mật Khẩu Ấn Tín';
    end if;

    v_target_user := case
      when v_lower_user in ('quản trị viên', 'quantrivien', 'admin') then 'Quản Trị Viên'
      when v_lower_user in ('kiemduyetvien', 'kiểm duyệt viên') then 'Kiemduyetvien'
      else v_raw_user
    end;

    select * into v_prof
    from public.profiles
    where lower(username) = lower(v_target_user)
    limit 1;

    if not found then
      raise exception 'HTTP_401:Tài khoản chưa được trang Quản Trị (Admin) cấp phát hoặc không thuộc thân phận này';
    end if;

    if v_card_role is not null then
      if not (
        v_prof.role = v_card_role
        or (v_card_role = 'hoang-that' and public._hsqlq_is_emperor(v_prof.role, v_prof.rank_title))
        or (v_card_role = 'the-gia' and v_prof.role = 'the-gia-quan-lai')
        or (v_card_role = 'quan-trieu-dinh' and v_prof.role = 'the-gia-quan-lai')
      ) then
        raise exception 'HTTP_401:Tài khoản "%" không thuộc thẻ thân phận đã chọn', v_prof.username;
      end if;
    end if;

    if coalesce(v_prof.password_hash, '') <> v_pass then
      raise exception 'HTTP_401:Mật khẩu ấn tín không chính xác';
    end if;

    v_token := public._hsqlq_sign_token(v_prof.id, v_prof.username, v_prof.role);

    select jsonb_build_object(
      'id', p.id,
      'username', p.username,
      'display_name', p.display_name,
      'role', p.role,
      'rank_title', p.rank_title,
      'residence', p.residence,
      'avatar_url', p.avatar_url,
      'bio', p.bio,
      'silver_balance', coalesce(p.silver_balance, 0),
      'gold_balance', coalesce(p.gold_balance, 0),
      'clan_id', p.clan_id,
      'clan_name', c.name,
      'clan_is_royal', coalesce(c.is_royal, false),
      'is_clan_head', coalesce(p.is_clan_head, false),
      'created_at', p.created_at
    )
    into v_safe_prof
    from public.profiles p
    left join public.clans c on c.id = p.clan_id
    where p.id = v_prof.id;

    return jsonb_build_object(
      'source', 'postgres_rpc',
      'token', v_token,
      'profile', v_safe_prof
    );
  end if;

  -- ===================================================================
  -- 2. AUTHENTICATED ACTIONS
  -- ===================================================================
  v_actor := public._hsqlq_verify_user(p_token);
  v_actor_role := v_actor->>'role';
  v_is_admin := v_actor_role in ('quan-tri-vien', 'kiem-duyet-vien');
  v_is_emperor := public._hsqlq_is_emperor(v_actor_role, v_actor->>'rank_title');

  if p_action = 'auth.me' then
    return jsonb_build_object('profile', v_actor);
  end if;

  -- ----------------- ADMIN-ONLY ENDPOINTS -----------------
  if p_action in (
    'auth.list_profiles',
    'auth.create_profile',
    'auth.delete_profile',
    'clans.list',
    'clans.head_history',
    'clans.treasury_logs',
    'clans.assign_member',
    'clans.change_head',
    'treasury.admin_overview',
    'treasury.admin_adjust',
    'treasury.grant_monthly_salary',
    'treasury.deposit_collected_tax',
    'treasury.approve_petition',
    'treasury.reject_petition'
  ) then
    if not v_is_admin then
      raise exception 'HTTP_403:Chỉ tài khoản Quản Trị Viên hoặc Kiểm Duyệt Viên mới có quyền thực hiện thao tác này.';
    end if;
  end if;

  if p_action = 'auth.list_profiles' then
    return jsonb_build_object(
      'profiles',
      coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select p.id, p.username, p.password_hash, p.display_name, p.role, p.rank_title,
                 p.residence, p.avatar_url, p.bio,
                 coalesce(p.silver_balance, 0) as silver_balance,
                 coalesce(p.gold_balance, 0) as gold_balance,
                 p.clan_id, coalesce(p.is_clan_head, false) as is_clan_head,
                 p.created_at, c.name as clan_name, coalesce(c.is_royal, false) as clan_is_royal
          from public.profiles p
          left join public.clans c on c.id = p.clan_id
          where p.role not in ('quan-tri-vien', 'kiem-duyet-vien')
          order by p.created_at desc
        ) t
      ), '[]'::jsonb)
    );
  end if;

  if p_action = 'auth.create_profile' then
    v_clean_user := btrim(coalesce(v_payload->>'username', ''));
    v_clean_pass := btrim(coalesce(v_payload->>'password', ''));
    v_clean_role := btrim(coalesce(v_payload->>'role', ''));
    v_clean_clan := nullif(btrim(coalesce(v_payload->>'clan_id', '')), '');
    v_wants_head := coalesce((v_payload->>'is_clan_head')::boolean, false);
    v_replace_head := coalesce((v_payload->>'replace_existing_head')::boolean, false);

    if v_clean_user = '' or v_clean_pass = '' or v_clean_role = '' then
      raise exception 'HTTP_400:Vui lòng cung cấp đầy đủ tài khoản (username), mật khẩu (password) và thân phận (role)';
    end if;

    if v_clean_role not in ('hoang-de','hoang-that','quan-trieu-dinh','the-gia','the-gia-quan-lai','nguoi-dan','khach-quan') then
      raise exception 'HTTP_400:Thân phận "%" không hợp lệ để cấp cho thành viên.', v_clean_role;
    end if;

    if v_wants_head and v_clean_clan is null then
      raise exception 'HTTP_400:Không thể đánh dấu là Gia Chủ khi tài khoản không thuộc thế gia nào.';
    end if;

    if v_clean_role = 'khach-quan' and (v_clean_clan is not null or v_wants_head) then
      raise exception 'HTTP_400:Khách quan ghé thăm không thể thuộc thế gia hoặc làm gia chủ.';
    end if;

    if exists (select 1 from public.profiles where lower(username) = lower(v_clean_user)) then
      raise exception 'HTTP_409:Tên đăng nhập "%" đã tồn tại trên hệ thống.', v_clean_user;
    end if;

    if v_clean_clan is not null then
      select * into v_clan from public.clans where id = v_clean_clan and is_active = true for update;
      if not found then
        raise exception 'HTTP_400:Thế gia được chọn không tồn tại trong hệ thống.';
      end if;

      if v_wants_head then
        select * into v_prev_head
        from public.profiles
        where clan_id = v_clean_clan and is_clan_head = true
        limit 1
        for update;

        if found and not v_replace_head then
          raise exception 'HTTP_409:% đã có Gia Chủ hiện tại là "%" (@%). Hãy bỏ chọn Gia Chủ hoặc bật thay thế gia chủ.',
            v_clan.name, coalesce(nullif(v_prev_head.display_name,''), v_prev_head.username), v_prev_head.username;
        end if;

        if found then
          update public.profiles set is_clan_head = false where id = v_prev_head.id;
        end if;
      end if;
    end if;

    v_clean_disp := coalesce(nullif(btrim(coalesce(v_payload->>'display_name', '')), ''), v_clean_user);
    v_clean_rank := btrim(coalesce(v_payload->>'rank_title', ''));
    if v_clean_rank = '' then
      v_clean_rank := case v_clean_role
        when 'hoang-de' then 'Cửu Ngũ Chí Tôn · Hoàng Đế'
        when 'hoang-that' then 'Hoàng Thất Tôn Thân'
        when 'quan-trieu-dinh' then 'Triều Thần Đương Triều'
        when 'the-gia' then 'Thế Gia Công Tử / Tiểu Thư'
        when 'the-gia-quan-lai' then 'Thế Gia Quan Lại'
        when 'khach-quan' then 'Khách Quan Du Ngoạn'
        else 'Bách Tính Kinh Thành'
      end;
    end if;
    v_clean_res := coalesce(nullif(btrim(coalesce(v_payload->>'residence', '')), ''), case v_clean_role when 'hoang-de' then 'Tử Cấm Thành · Càn Thanh Cung' else 'Kinh Thành' end);
    v_clean_bio := coalesce(nullif(btrim(coalesce(v_payload->>'bio', '')), ''), 'Ấn tín mới được Đài Quản Trị sắc phong.');
    v_init_silver := greatest(0, coalesce((v_cfg->'roleFinancialRules'->v_clean_role->>'initialSilver')::bigint, 0));

    insert into public.profiles (
      username, password_hash, display_name, role, rank_title, residence, bio,
      silver_balance, gold_balance, clan_id, is_clan_head
    ) values (
      v_clean_user, v_clean_pass, v_clean_disp, v_clean_role, v_clean_rank, v_clean_res, v_clean_bio,
      v_init_silver, 0, v_clean_clan, v_wants_head
    )
    returning * into v_prof;

    if v_clean_clan is not null and v_wants_head then
      insert into public.clan_head_history (
        clan_id, clan_name, previous_head_id, previous_head_username, previous_head_display_name,
        new_head_id, new_head_username, new_head_display_name, changed_by_username, note
      ) values (
        v_clan.id, v_clan.name,
        v_prev_head.id, coalesce(v_prev_head.username, ''), coalesce(v_prev_head.display_name, v_prev_head.username, ''),
        v_prof.id, v_prof.username, v_prof.display_name,
        v_actor->>'username',
        case when v_prev_head.id is not null then 'Bổ nhiệm gia chủ mới khi cấp tài khoản' else 'Bổ nhiệm gia chủ đầu tiên khi cấp tài khoản' end
      );
    end if;

    insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
    values (
      v_actor->>'username',
      v_actor_role,
      coalesce(v_actor->>'rank_title', 'Quản Trị Viên'),
      'Cấp tài khoản User',
      format('Cấp phát tài khoản "%s" (Vai trò: %s%s) thành công.',
        v_prof.username, v_prof.role,
        case when v_clean_clan is not null then format(', Thế gia: %s%s', v_clan.name, case when v_wants_head then ' · Gia Chủ' else '' end) else '' end)
    );

    return jsonb_build_object(
      'success', true,
      'profile', jsonb_build_object(
        'id', v_prof.id,
        'username', v_prof.username,
        'password_hash', v_prof.password_hash,
        'display_name', v_prof.display_name,
        'role', v_prof.role,
        'rank_title', v_prof.rank_title,
        'residence', v_prof.residence,
        'bio', v_prof.bio,
        'silver_balance', v_prof.silver_balance,
        'gold_balance', v_prof.gold_balance,
        'clan_id', v_prof.clan_id,
        'clan_name', v_clan.name,
        'is_clan_head', v_prof.is_clan_head,
        'created_at', v_prof.created_at
      )
    );
  end if;

  if p_action = 'auth.delete_profile' then
    v_profile_id := (v_payload->>'profile_id')::uuid;
    select * into v_target from public.profiles where id = v_profile_id for update;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy tài khoản cần thu hồi.';
    end if;
    if v_target.role in ('quan-tri-vien', 'kiem-duyet-vien') then
      raise exception 'HTTP_403:Không thể xóa tài khoản quản trị hệ thống.';
    end if;

    if v_target.is_clan_head and v_target.clan_id is not null then
      select * into v_clan from public.clans where id = v_target.clan_id;
      insert into public.clan_head_history (
        clan_id, clan_name, previous_head_id, previous_head_username, previous_head_display_name,
        new_head_id, new_head_username, new_head_display_name, changed_by_username, note
      ) values (
        v_target.clan_id, coalesce(v_clan.name, v_target.clan_id),
        v_target.id, v_target.username, coalesce(v_target.display_name, v_target.username),
        null, '', '',
        v_actor->>'username', 'Thu hồi tài khoản gia chủ'
      );
    end if;

    delete from public.profiles where id = v_target.id;

    insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
    values (
      v_actor->>'username', v_actor_role, coalesce(v_actor->>'rank_title', 'Quản Trị Viên'),
      'Thu hồi tài khoản',
      format('Đã thu hồi tài khoản "%s" (%s) khỏi danh phổ.', v_target.username, coalesce(v_target.display_name, v_target.username))
    );

    return jsonb_build_object('success', true);
  end if;

  if p_action = 'clans.list' then
    return jsonb_build_object(
      'clans',
      coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select c.id, c.name, c.is_royal, coalesce(c.treasury_balance, 0) as treasury_balance,
                 c.is_active, c.sort_order,
                 h.id as head_profile_id, h.username as head_username, h.display_name as head_display_name,
                 (select count(*)::int from public.profiles m where m.clan_id = c.id) as member_count
          from public.clans c
          left join public.profiles h on h.clan_id = c.id and h.is_clan_head = true
          where c.is_active = true
          order by c.sort_order asc, c.name asc
        ) t
      ), '[]'::jsonb)
    );
  end if;

  if p_action = 'clans.head_history' then
    v_clan_id := nullif(btrim(coalesce(v_payload->>'clan_id', '')), '');
    return jsonb_build_object(
      'history',
      coalesce((
        select jsonb_agg(row_to_json(h)::jsonb)
        from (
          select * from public.clan_head_history
          where (v_clan_id is null or clan_id = v_clan_id)
          order by created_at desc
          limit 200
        ) h
      ), '[]'::jsonb)
    );
  end if;

  if p_action = 'clans.treasury_logs' then
    v_clan_id := nullif(btrim(coalesce(v_payload->>'clan_id', '')), '');
    return jsonb_build_object(
      'readOnly', true,
      'logs',
      coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select l.*, coalesce(l.amount, 0) as amount, coalesce(l.balance_after, 0) as balance_after, c.name as clan_name
          from public.clan_treasury_logs l
          join public.clans c on c.id = l.clan_id
          where (v_clan_id is null or l.clan_id = v_clan_id)
          order by l.created_at desc
          limit 300
        ) t
      ), '[]'::jsonb)
    );
  end if;

  if p_action = 'clans.assign_member' then
    v_profile_id := (v_payload->>'profile_id')::uuid;
    v_clan_id := nullif(btrim(coalesce(v_payload->>'clan_id', '')), '');

    select * into v_target from public.profiles where id = v_profile_id for update;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy tài khoản thành viên.';
    end if;
    if v_target.role in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') then
      raise exception 'HTTP_400:Không thể gán thế gia cho tài khoản quản trị hoặc khách quan.';
    end if;

    if v_clan_id is not null then
      select * into v_clan from public.clans where id = v_clan_id and is_active = true;
      if not found then
        raise exception 'HTTP_404:Thế gia được chọn không tồn tại.';
      end if;
    end if;

    if coalesce(v_target.clan_id, '') = coalesce(v_clan_id, '') then
      return jsonb_build_object('success', true, 'profile_id', v_target.id, 'clan_id', v_target.clan_id, 'is_clan_head', v_target.is_clan_head);
    end if;

    if v_target.is_clan_head and v_target.clan_id is not null then
      select * into v_old_clan from public.clans where id = v_target.clan_id;
      insert into public.clan_head_history (
        clan_id, clan_name, previous_head_id, previous_head_username, previous_head_display_name,
        new_head_id, new_head_username, new_head_display_name, changed_by_username, note
      ) values (
        v_target.clan_id, coalesce(v_old_clan.name, v_target.clan_id),
        v_target.id, v_target.username, coalesce(v_target.display_name, v_target.username),
        null, '', '', v_actor->>'username', 'Thành viên chuyển gia tộc nên thôi giữ chức Gia chủ'
      );
    end if;

    update public.profiles set clan_id = v_clan_id, is_clan_head = false where id = v_target.id;

    insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
    values (
      v_actor->>'username', v_actor_role, coalesce(v_actor->>'rank_title', 'Quản Trị Viên'),
      'Quản lý thế gia',
      format('Chuyển tài khoản "%s" sang %s.', v_target.username, coalesce(v_clan.name, 'Không thuộc thế gia'))
    );

    return jsonb_build_object('success', true, 'profile_id', v_target.id, 'clan_id', v_clan_id, 'clan_name', v_clan.name, 'is_clan_head', false);
  end if;

  if p_action = 'clans.change_head' then
    v_clan_id := btrim(coalesce(v_payload->>'clan_id', ''));
    v_target_id := (v_payload->>'new_head_profile_id')::uuid;
    v_note := btrim(coalesce(v_payload->>'note', ''));

    select * into v_clan from public.clans where id = v_clan_id and is_active = true for update;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy thế gia này.';
    end if;

    select * into v_target from public.profiles where id = v_target_id for update;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy thành viên được chọn làm Gia Chủ mới.';
    end if;
    if coalesce(v_target.clan_id, '') <> v_clan.id then
      raise exception 'HTTP_400:Thành viên "%" (@%) chưa thuộc %; hãy gán gia tộc trước khi phong làm Gia Chủ.',
        coalesce(v_target.display_name, v_target.username), v_target.username, v_clan.name;
    end if;
    if v_target.role in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') then
      raise exception 'HTTP_400:Tài khoản quản trị hoặc khách quan không thể làm Gia Chủ thế gia.';
    end if;

    select * into v_prev_head from public.profiles where clan_id = v_clan.id and is_clan_head = true limit 1 for update;
    if found and v_prev_head.id = v_target.id then
      raise exception 'HTTP_400:Thành viên này hiện đã là Gia Chủ của % rồi.', v_clan.name;
    end if;

    if v_prev_head.id is not null then
      update public.profiles set is_clan_head = false where id = v_prev_head.id;
    end if;
    update public.profiles set is_clan_head = true where id = v_target.id;

    insert into public.clan_head_history (
      clan_id, clan_name, previous_head_id, previous_head_username, previous_head_display_name,
      new_head_id, new_head_username, new_head_display_name, changed_by_username, note
    ) values (
      v_clan.id, v_clan.name,
      v_prev_head.id, coalesce(v_prev_head.username, ''), coalesce(v_prev_head.display_name, v_prev_head.username, ''),
      v_target.id, v_target.username, coalesce(v_target.display_name, v_target.username),
      v_actor->>'username', coalesce(nullif(v_note, ''), 'Thay đổi gia chủ theo quyết định quản trị')
    );

    insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
    values (
      v_actor->>'username', v_actor_role, coalesce(v_actor->>'rank_title', 'Quản Trị Viên'),
      'Đổi gia chủ thế gia',
      format('Đổi Gia chủ %s: %s → %s (%s).',
        v_clan.name,
        coalesce(nullif(v_prev_head.username, ''), 'Chưa có'),
        v_target.username,
        coalesce(nullif(v_note, ''), 'Cập nhật sổ bộ'))
    );

    return jsonb_build_object(
      'success', true,
      'clan', jsonb_build_object('id', v_clan.id, 'name', v_clan.name),
      'previousHead', case when v_prev_head.id is not null then jsonb_build_object('id', v_prev_head.id, 'username', v_prev_head.username) else null end,
      'newHead', jsonb_build_object('id', v_target.id, 'username', v_target.username, 'display_name', v_target.display_name)
    );
  end if;

  if p_action = 'treasury.admin_overview' then
    select coalesce(sum(paid_amount), 0) into v_total_paid
    from public.tax_records where month_key = v_month_key and status = 'paid';

    select coalesce(sum(amount), 0) into v_already_dep
    from public.tax_vault_deposits where month_key = v_month_key;

    v_pending_dep := greatest(0, v_total_paid - v_already_dep);

    select greatest(0, coalesce(silver_balance, 0)) into v_new_vault
    from public.profiles where username = 'Quản Trị Viên' limit 1;

    return jsonb_build_object(
      'monthKey', v_month_key,
      'timezone', v_tz,
      'taxVaultBalance', coalesce(v_new_vault, 0),
      'actuallyCollectedTaxTotal', v_total_paid,
      'paidMembersCount', (select count(*)::int from public.tax_records where month_key = v_month_key and status = 'paid'),
      'alreadyDepositedTaxTotal', v_already_dep,
      'pendingTaxToDeposit', v_pending_dep,
      'profiles', coalesce((
        select jsonb_agg(
          jsonb_build_object(
            'id', p.id,
            'username', p.username,
            'display_name', p.display_name,
            'role', p.role,
            'rank_title', p.rank_title,
            'residence', p.residence,
            'avatar_url', p.avatar_url,
            'bio', p.bio,
            'silver_balance', coalesce(p.silver_balance, 0),
            'gold_balance', coalesce(p.gold_balance, 0),
            'clan_id', p.clan_id,
            'clan_name', c.name,
            'clan_is_royal', coalesce(c.is_royal, false),
            'is_clan_head', coalesce(p.is_clan_head, false),
            'effectiveRole', public._hsqlq_eff_role(p.role, p.rank_title),
            'monthlyGrantAmount',
              coalesce((v_cfg->'roleFinancialRules'->public._hsqlq_eff_role(p.role, p.rank_title)->>'monthlySalary')::bigint, 0)
              + coalesce((v_cfg->'roleFinancialRules'->public._hsqlq_eff_role(p.role, p.rank_title)->>'officialMonthlyBonus')::bigint, 0),
            'baseTaxAmount',
              coalesce((v_cfg->'roleFinancialRules'->public._hsqlq_eff_role(p.role, p.rank_title)->>'taxAmount')::bigint, 0),
            'taxStatus', jsonb_build_object(
              'isPaid', (public._hsqlq_tax_state(p, v_cfg, v_month_key)->>'status') = 'paid',
              'paidAmount', coalesce((public._hsqlq_tax_state(p, v_cfg, v_month_key)->>'paidAmount')::bigint, 0),
              'multiplier', coalesce((public._hsqlq_tax_state(p, v_cfg, v_month_key)->>'multiplier')::int, 1),
              'overdueCount', coalesce((public._hsqlq_tax_state(p, v_cfg, v_month_key)->>'overdueCount')::int, 0),
              'paidAt', public._hsqlq_tax_state(p, v_cfg, v_month_key)->'paidAt'
            ),
            'monthlyGranted', exists (
              select 1 from public.monthly_salary_grants g
              where g.profile_id = p.id and g.month_key = v_month_key
            )
          )
          order by coalesce(p.silver_balance, 0) desc
        )
        from public.profiles p
        left join public.clans c on c.id = p.clan_id
        where p.role not in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')
      ), '[]'::jsonb),
      'withdrawalPetitions', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (select * from public.posts where category = 'don-rut-thue-dan' order by created_at desc limit 100) t
      ), '[]'::jsonb),
      'userTreasuryLogs', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select * from public.user_activity_logs
          where category in ('trao-doi-tien-bac', 'mua-sam', 'luu-tru-su-dung')
          order by created_at desc limit 120
        ) t
      ), '[]'::jsonb),
      'treasuryLogs', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (select * from public.treasury_logs order by created_at desc limit 120) t
      ), '[]'::jsonb)
    );
  end if;

  if p_action = 'treasury.admin_adjust' then
    v_profile_id := (v_payload->>'profile_id')::uuid;
    v_action_adj := case when v_payload->>'action' = 'take' then 'take' else 'give' end;
    v_amount := public._hsqlq_parse_pos_bigint(v_payload->>'amount');
    v_reason := btrim(coalesce(v_payload->>'reason', ''));

    if v_amount is null then
      raise exception 'HTTP_400:Số lượng tiền điều phối phải là số nguyên dương lớn hơn 0.';
    end if;

    select * into v_target from public.profiles where id = v_profile_id for update;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy tài khoản thành viên.';
    end if;
    if v_target.role in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') then
      raise exception 'HTTP_400:Không áp dụng điều phối ngân lượng trực tiếp lên tài khoản quản trị hoặc khách quan.';
    end if;

    if v_action_adj = 'take' and coalesce(v_target.silver_balance, 0) < v_amount then
      raise exception 'HTTP_400:Tài khoản "%" hiện chỉ có % lượng bạc, không đủ để thu hồi % lượng.',
        v_target.username, coalesce(v_target.silver_balance, 0), v_amount;
    end if;

    v_new_bal := case when v_action_adj = 'give' then coalesce(v_target.silver_balance, 0) + v_amount else coalesce(v_target.silver_balance, 0) - v_amount end;
    update public.profiles set silver_balance = v_new_bal where id = v_target.id;

    v_eff_role := public._hsqlq_eff_role(v_target.role, v_target.rank_title);
    v_role_title := coalesce(v_cfg->'roleFinancialRules'->v_eff_role->>'title', v_target.role);
    v_reason := coalesce(nullif(v_reason, ''), case when v_action_adj = 'give' then 'Đài Quản Trị ban cấp ngân lượng' else 'Đài Quản Trị thu hồi ngân lượng về Quốc Khố' end);

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values (
      v_target.id, v_target.username, v_eff_role,
      case when v_action_adj = 'give' then 'admin_grant' else 'admin_deduct' end,
      case when v_action_adj = 'give' then v_amount else -v_amount end,
      v_new_bal, v_month_key, v_reason
    );

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_target.username, coalesce(v_target.display_name, v_target.username), v_eff_role, v_role_title,
      'trao-doi-tien-bac', 'Trao đổi tiền bạc',
      format('[Đài Quản Trị %s] %s %s lượng bạc %s tài khoản "%s". Châu phê: %s',
        case when v_action_adj = 'give' then 'Chuyển cấp' else 'Thu hồi' end,
        case when v_action_adj = 'give' then 'Chuyển cấp' else 'Thu hồi' end,
        v_amount,
        case when v_action_adj = 'give' then 'vào' else 'từ' end,
        coalesce(v_target.display_name, v_target.username),
        v_reason),
      case when v_action_adj = 'give' then '+' || v_amount || ' lượng bạc' else '-' || v_amount || ' lượng bạc' end
    );

    insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
    values (
      v_actor->>'username', v_actor_role, coalesce(v_actor->>'rank_title', 'Quản Trị Viên'),
      'Duyệt tiền ngân khố',
      format('%s %s lượng cho "%s" (Số dư mới: %s). Lý do: %s',
        case when v_action_adj = 'give' then 'Chuyển cấp' else 'Thu hồi' end,
        v_amount, v_target.username, v_new_bal, v_reason)
    );

    return jsonb_build_object('success', true, 'profile_id', v_target.id, 'newSilverBalance', v_new_bal);
  end if;

  if p_action = 'treasury.grant_monthly_salary' then
    v_mode := case when v_payload->>'mode' = 'all' then 'all' else 'single' end;
    if v_mode = 'single' then
      v_profile_id := (v_payload->>'profile_id')::uuid;
    end if;

    for v_m in
      select * from public.profiles
      where (v_mode = 'all' and role not in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan'))
         or (v_mode = 'single' and id = v_profile_id)
      order by id
      for update
    loop
      if v_m.role in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') then
        continue;
      end if;
      if exists (select 1 from public.monthly_salary_grants where profile_id = v_m.id and month_key = v_month_key) then
        if v_mode = 'single' then
          raise exception 'HTTP_409:Tài khoản "%" đã nhận bổng lộc tháng % rồi.', coalesce(v_m.display_name, v_m.username), v_month_key;
        end if;
        continue;
      end if;

      v_eff_role := public._hsqlq_eff_role(v_m.role, v_m.rank_title);
      v_role_rule := coalesce(v_cfg->'roleFinancialRules'->v_eff_role, '{}'::jsonb);
      v_salary := coalesce((v_role_rule->>'monthlySalary')::bigint, 0) + coalesce((v_role_rule->>'officialMonthlyBonus')::bigint, 0);
      if v_salary <= 0 then
        continue;
      end if;

      v_new_bal := coalesce(v_m.silver_balance, 0) + v_salary;
      update public.profiles set silver_balance = v_new_bal where id = v_m.id;

      insert into public.monthly_salary_grants (profile_id, username, month_key, amount, granted_by)
      values (v_m.id, v_m.username, v_month_key, v_salary, v_actor->>'username');

      v_role_title := coalesce(v_role_rule->>'title', v_m.role);

      insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
      values (v_m.id, v_m.username, v_eff_role, 'monthly_salary', v_salary, v_new_bal, v_month_key,
        format('Phát bổng lộc tháng %s bởi %s', v_month_key, v_actor->>'username'));

      insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
      values (
        v_m.username, coalesce(v_m.display_name, v_m.username), v_eff_role, v_role_title,
        'trao-doi-tien-bac', 'Trao đổi tiền bạc',
        format('[Cấp Tiền Theo Tháng] Đài Quản Trị phát bổng lộc tháng +%s lượng cho "%s" (%s)', v_salary, coalesce(v_m.display_name, v_m.username), v_role_title),
        '+' || v_salary || ' Lượng'
      );

      v_total_granted := v_total_granted + v_salary;
      v_granted_items := v_granted_items || jsonb_build_array(
        jsonb_build_object('profile_id', v_m.id, 'username', v_m.username, 'amount', v_salary, 'newSilverBalance', v_new_bal)
      );
    end loop;

    if jsonb_array_length(v_granted_items) = 0 then
      if v_mode = 'single' then
        raise exception 'HTTP_404:Không tìm thấy tài khoản thành viên cần cấp bổng lộc.';
      end if;
      raise exception 'HTTP_409:Không có thành viên nào đủ điều kiện nhận bổng lộc tháng %.', v_month_key;
    end if;

    insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
    values (
      v_actor->>'username', v_actor_role, coalesce(v_actor->>'rank_title', 'Quản Trị Viên'),
      'Duyệt tiền ngân khố',
      case when v_mode = 'all'
        then format('Phát bổng lộc tháng %s đồng loạt cho %s tài khoản (Tổng cộng: +%s lượng)', v_month_key, jsonb_array_length(v_granted_items), v_total_granted)
        else format('Cung cấp tiền theo tháng %s +%s lượng cho "%s"', v_month_key, v_total_granted, v_granted_items->0->>'username')
      end
    );

    return jsonb_build_object('success', true, 'monthKey', v_month_key, 'totalGranted', v_total_granted, 'grantedItems', v_granted_items);
  end if;

  if p_action = 'treasury.deposit_collected_tax' then
    select coalesce(sum(paid_amount), 0) into v_total_paid from public.tax_records where month_key = v_month_key and status = 'paid';
    select coalesce(sum(amount), 0) into v_already_dep from public.tax_vault_deposits where month_key = v_month_key;
    v_pending_dep := greatest(0, v_total_paid - v_already_dep);
    if v_pending_dep <= 0 then
      raise exception 'HTTP_409:Không còn xu thuế chưa nhập kho nào trong kỳ này.';
    end if;

    select * into v_vault from public.profiles where username = 'Quản Trị Viên' for update;
    if not found then
      raise exception 'HTTP_500:Không tìm thấy tài khoản giữ Quỹ Thuế Dân (Quản Trị Viên).';
    end if;
    v_new_vault := greatest(0, coalesce(v_vault.silver_balance, 0)) + v_pending_dep;
    update public.profiles set silver_balance = v_new_vault where id = v_vault.id;

    insert into public.tax_vault_deposits (month_key, amount, deposited_by, vault_balance_after, note)
    values (v_month_key, v_pending_dep, v_actor->>'username', v_new_vault, format('Nhập thuế dân kỳ %s vào Quỹ Thuế Dân', v_month_key));

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values (v_vault.id, v_actor->>'username', v_actor_role, 'tax_vault_deposit', v_pending_dep, v_new_vault, v_month_key,
      format('Gửi %s lượng xu thuế kỳ %s vào Quỹ Thuế Dân', v_pending_dep, v_month_key));

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (v_actor->>'username', coalesce(v_actor->>'display_name', v_actor->>'username'), 'quan-tri-vien', 'Hộ Bộ Quốc Khố',
      'trao-doi-tien-bac', 'Trao đổi tiền bạc',
      format('[Gửi Thuế Vào Quỹ Thuế Dân] Đã chuyển toàn bộ +%s lượng xu thuế thu được kỳ này vào Quỹ Thuế Dân. Số dư mới: %s lượng.', v_pending_dep, v_new_vault),
      '+' || v_pending_dep || ' Lượng (Thuế Dân)');

    insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
    values (v_actor->>'username', v_actor_role, coalesce(v_actor->>'rank_title', 'Chưởng quản Quốc Khố'), 'Duyệt tiền ngân khố',
      format('Chuyển toàn bộ +%s lượng xu thuế kỳ %s vào Quỹ Thuế Dân. Số dư mới: %s lượng.', v_pending_dep, v_month_key, v_new_vault));

    return jsonb_build_object('success', true, 'depositedAmount', v_pending_dep, 'newVaultBalance', v_new_vault, 'monthKey', v_month_key);
  end if;

  if p_action in ('treasury.approve_petition', 'treasury.reject_petition') then
    v_pet_id := (v_payload->>'petition_id')::uuid;
    select * into v_pet from public.posts where id = v_pet_id for update;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy đơn xin rút.';
    end if;
    if v_pet.status <> 'pending' or v_pet.category <> 'don-rut-thue-dan' then
      raise exception 'HTTP_409:Đơn này không ở trạng thái chờ duyệt.';
    end if;

    begin
      v_pet_json := v_pet.content::jsonb;
      v_pet_amt := coalesce((v_pet_json->>'amount')::bigint, 0);
      v_pet_reason := coalesce(v_pet_json->>'reason', v_pet.summary, '');
      v_pet_emp := coalesce(v_pet_json->>'emperor_username', v_pet.author_name, '');
    exception when others then
      v_pet_amt := coalesce(nullif(regexp_replace(coalesce(v_pet.title,''), '\D', '', 'g'), '')::bigint, 0);
      v_pet_reason := coalesce(v_pet.summary, '');
      v_pet_emp := coalesce(v_pet.author_name, '');
    end;

    if p_action = 'treasury.approve_petition' then
      if v_pet_amt <= 0 then
        raise exception 'HTTP_400:Không xác định được số lượng ngân lượng của đơn này.';
      end if;

      if v_pet.author_id is not null then
        select * into v_target from public.profiles where id = v_pet.author_id for update;
      end if;
      if not found then
        select * into v_target from public.profiles where lower(username) = lower(v_pet_emp) or role = 'hoang-de' limit 1 for update;
      end if;
      if not found then
        raise exception 'HTTP_404:Không tìm thấy tài khoản Hoàng Đế để chuyển tiền.';
      end if;

      v_new_bal := coalesce(v_target.silver_balance, 0) + v_pet_amt;
      update public.profiles set silver_balance = v_new_bal where id = v_target.id;
      update public.posts set status = 'approved' where id = v_pet.id;

      insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
      values (v_target.id, v_target.username, 'hoang-de', 'vault_petition_approved', v_pet_amt, v_new_bal, v_month_key, format('Giải ngân đơn rút Quỹ Thuế Dân (%s)', v_pet_reason));

      insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
      values (v_actor->>'username', v_actor_role, 'Chưởng quản Quốc Khố', 'Duyệt tiền ngân khố',
        format('Phê chuẩn đơn xin trích Thuế Dân (%s lượng) của Hoàng Đế (%s). Số dư mới: %s lượng.', v_pet_amt, coalesce(v_target.display_name, v_target.username), v_new_bal));

      insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
      values (v_target.username, coalesce(v_target.display_name, v_target.username), 'hoang-de', 'Vua (Hoàng Đế)', 'trao-doi-tien-bac', 'Trao đổi tiền bạc',
        format('[Phê Chuẩn Trích Thuế Dân] Đài Quản Trị đã duyệt đơn tấu trình: Chuyển thẳng +%s lượng từ Quỹ Thuế Dân vào tài khoản bệ hạ (Lý do: "%s").', v_pet_amt, v_pet_reason),
        '+' || v_pet_amt || ' Lượng');

      return jsonb_build_object('success', true, 'grantedAmount', v_pet_amt, 'nextSilver', v_new_bal, 'emperorUsername', v_target.username);
    else
      select * into v_vault from public.profiles where username = 'Quản Trị Viên' for update;
      v_new_vault := greatest(0, coalesce(v_vault.silver_balance, 0)) + greatest(0, v_pet_amt);
      if v_vault.id is not null and v_pet_amt > 0 then
        update public.profiles set silver_balance = v_new_vault where id = v_vault.id;
      end if;
      update public.posts set status = 'rejected' where id = v_pet.id;

      if v_vault.id is not null and v_pet_amt > 0 then
        insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
        values (v_vault.id, v_actor->>'username', v_actor_role, 'vault_petition_refund', v_pet_amt, v_new_vault, v_month_key, format('Hoàn trả Quỹ Thuế Dân do bác bỏ đơn (%s)', v_pet_reason));
      end if;

      insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
      values (v_actor->>'username', v_actor_role, 'Chưởng quản Quốc Khố', 'Duyệt tiền ngân khố',
        format('Bác bỏ đơn xin trích Thuế Dân (%s lượng). Hoàn trả lại +%s lượng vào Quỹ Thuế Dân.', v_pet_amt, v_pet_amt));

      return jsonb_build_object('success', true, 'refundedAmount', v_pet_amt, 'nextVault', v_new_vault);
    end if;
  end if;

  -- ----------------- ACTIVE CITIZEN GUARD -----------------
  if v_actor_role = 'khach-quan' or v_is_admin then
    raise exception 'HTTP_403:Tài khoản khách quan hoặc quản trị viên không thể thực hiện giao dịch này.';
  end if;

  -- ----------------- CLAN ENDPOINTS (USER) -----------------
  if p_action = 'clans.my_treasury' then
    if v_actor->>'clan_id' is null or btrim(v_actor->>'clan_id') = '' then
      return jsonb_build_object(
        'hasClan', false, 'readOnly', true, 'canDeposit', false, 'canWithdraw', false,
        'clan', null, 'members', '[]'::jsonb, 'logs', '[]'::jsonb, 'spendPurposes', '[]'::jsonb
      );
    end if;
    v_clan_id := v_actor->>'clan_id';
    select * into v_clan from public.clans where id = v_clan_id and is_active = true;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy dữ liệu Tư khố của thế gia này.';
    end if;

    select * into v_prev_head
    from public.profiles
    where clan_id = v_clan.id and is_clan_head = true
    limit 1;

    return jsonb_build_object(
      'hasClan', true,
      'readOnly', false,
      'canDeposit', true,
      'canWithdraw', coalesce((v_actor->>'is_clan_head')::boolean, false),
      'clan', jsonb_build_object(
        'id', v_clan.id,
        'name', v_clan.name,
        'is_royal', v_clan.is_royal,
        'treasury_balance', coalesce(v_clan.treasury_balance, 0),
        'is_active', v_clan.is_active,
        'head_profile_id', v_prev_head.id,
        'head_username', coalesce(v_prev_head.username, ''),
        'head_display_name', coalesce(v_prev_head.display_name, v_prev_head.username, '')
      ),
      'members', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select id, username, display_name, role, rank_title, coalesce(is_clan_head, false) as is_clan_head,
                 coalesce(silver_balance, 0) as silver_balance
          from public.profiles
          where clan_id = v_clan.id and role not in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')
          order by is_clan_head desc, username asc
        ) t
      ), '[]'::jsonb),
      'logs', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select *, coalesce(amount, 0) as amount, coalesce(balance_after, 0) as balance_after
          from public.clan_treasury_logs
          where clan_id = v_clan.id
          order by created_at desc limit 100
        ) t
      ), '[]'::jsonb),
      'spendPurposes', v_cfg->'clanSpendPurposes'
    );
  end if;

  if p_action = 'clans.deposit' then
    v_clan_id := btrim(coalesce(v_payload->>'clan_id', ''));
    v_amount := public._hsqlq_parse_pos_bigint(v_payload->>'amount');
    v_note := btrim(coalesce(v_payload->>'note', ''));

    if coalesce(v_actor->>'clan_id', '') <> v_clan_id or v_clan_id = '' then
      raise exception 'HTTP_403:Bạn không thuộc thế gia này, không thể nộp tiền vào Tư khố của gia khác.';
    end if;
    if v_amount is null then
      raise exception 'HTTP_400:Số lượng ngân lượng nộp vào Tư khố phải là số nguyên dương lớn hơn 0.';
    end if;

    select * into v_clan from public.clans where id = v_clan_id and is_active = true for update;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy thế gia này.';
    end if;
    select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
    if not found or coalesce(v_prof.clan_id, '') <> v_clan.id then
      raise exception 'HTTP_403:Bạn không thuộc thế gia này, không thể nộp tiền vào Tư khố.';
    end if;

    if coalesce(v_prof.silver_balance, 0) < v_amount then
      raise exception 'HTTP_400:Số dư cá nhân (% lượng) không đủ để nộp % lượng vào Tư khố %.',
        coalesce(v_prof.silver_balance, 0), v_amount, v_clan.name;
    end if;

    v_new_bal := coalesce(v_prof.silver_balance, 0) - v_amount;
    v_new_clan_bal := coalesce(v_clan.treasury_balance, 0) + v_amount;

    update public.profiles set silver_balance = v_new_bal where id = v_prof.id;
    update public.clans set treasury_balance = v_new_clan_bal where id = v_clan.id;

    insert into public.clan_treasury_logs (
      clan_id, action_type, spend_purpose, actor_profile_id, actor_username, actor_display_name,
      target_profile_id, target_username, target_display_name, amount, balance_after, note
    ) values (
      v_clan.id, 'deposit', null, v_prof.id, v_prof.username, coalesce(v_prof.display_name, v_prof.username),
      null, '', '', v_amount, v_new_clan_bal, coalesce(nullif(v_note, ''), format('Nộp ngân lượng vào Tư khố %s', v_clan.name))
    ) returning row_to_json(clan_treasury_logs.*)::jsonb into v_log_row;

    v_eff_role := public._hsqlq_eff_role(v_prof.role, v_prof.rank_title);
    v_role_title := coalesce(v_cfg->'roleFinancialRules'->v_eff_role->>'title', v_prof.role);

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_prof.username, coalesce(v_prof.display_name, v_prof.username), v_eff_role, v_role_title,
      'trao-doi-tien-bac', 'Trao đổi tiền bạc',
      format('[Tư Khố %s] %s nộp +%s lượng vào Tư khố gia tộc (Số dư Tư khố: %s lượng)%s',
        v_clan.name, coalesce(v_prof.display_name, v_prof.username), v_amount, v_new_clan_bal,
        case when v_note <> '' then '. Ghi chú: ' || v_note else '' end),
      '-' || v_amount || ' Lượng'
    );

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values (v_prof.id, v_prof.username, v_eff_role, 'clan_deposit', -v_amount, v_new_bal, v_month_key,
      format('Nộp Tư khố %s%s', v_clan.name, case when v_note <> '' then ': ' || v_note else '' end));

    return jsonb_build_object('success', true, 'newSilverBalance', v_new_bal, 'newClanBalance', v_new_clan_bal, 'log', v_log_row);
  end if;

  if p_action = 'clans.withdraw' then
    v_clan_id := btrim(coalesce(v_payload->>'clan_id', ''));
    v_amount := public._hsqlq_parse_pos_bigint(v_payload->>'amount');
    v_purpose := btrim(coalesce(v_payload->>'spend_purpose', ''));
    v_target_id := nullif(btrim(coalesce(v_payload->>'target_profile_id', '')), '')::uuid;
    v_note := btrim(coalesce(v_payload->>'note', ''));

    if coalesce(v_actor->>'clan_id', '') <> v_clan_id or v_clan_id = '' then
      raise exception 'HTTP_403:Bạn không thuộc thế gia này, không thể thao tác Tư khố của gia khác.';
    end if;
    if not coalesce((v_actor->>'is_clan_head')::boolean, false) then
      raise exception 'HTTP_403:Chỉ Gia Chủ mới có quyền rút và chi tiêu tiền từ Tư khố.';
    end if;
    if v_amount is null then
      raise exception 'HTTP_400:Số lượng rút khỏi Tư khố phải là số nguyên dương lớn hơn 0.';
    end if;
    if v_target_id is null then
      raise exception 'HTTP_400:Vui lòng chọn đối tượng nhận tiền trong gia tộc.';
    end if;
    if v_target_id = (v_actor->>'id')::uuid then
      raise exception 'HTTP_400:Gia chủ không thể tự nhận tiền chi từ Tư khố cho chính mình; tiền Tư khố chỉ dùng để trả gia nô hoặc cấp cho con cái trong gia.';
    end if;

    select elem->>'label' into v_purpose_label
    from jsonb_array_elements(v_cfg->'clanSpendPurposes') elem
    where elem->>'id' = v_purpose limit 1;

    if v_purpose_label is null then
      raise exception 'HTTP_400:Mục đích chi Tư khố không hợp lệ. Chỉ được chi để trả gia nô trong gia đình hoặc cấp cho con cái thế gia.';
    end if;

    select * into v_clan from public.clans where id = v_clan_id and is_active = true for update;
    if not found then
      raise exception 'HTTP_404:Không tìm thấy thế gia này.';
    end if;

    if (v_actor->>'id')::uuid < v_target_id then
      select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
      select * into v_target from public.profiles where id = v_target_id for update;
    else
      select * into v_target from public.profiles where id = v_target_id for update;
      select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
    end if;

    if v_prof.id is null or coalesce(v_prof.clan_id, '') <> v_clan.id or not coalesce(v_prof.is_clan_head, false) then
      raise exception 'HTTP_403:Quyền Gia Chủ của bạn không còn hiệu lực.';
    end if;
    if v_target.id is null then
      raise exception 'HTTP_404:Không tìm thấy tài khoản người nhận trong hệ thống.';
    end if;
    if coalesce(v_target.clan_id, '') <> v_clan.id or v_target.role in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') then
      raise exception 'HTTP_403:Đối tượng nhận "%" không thuộc %. Tiền Tư khố chỉ được chi cho người thuộc đúng gia tộc.',
        coalesce(v_target.display_name, v_target.username), v_clan.name;
    end if;
    if coalesce(v_clan.treasury_balance, 0) < v_amount then
      raise exception 'HTTP_400:Số dư Tư khố % hiện chỉ còn % lượng, không đủ để rút % lượng.',
        v_clan.name, coalesce(v_clan.treasury_balance, 0), v_amount;
    end if;

    v_new_clan_bal := coalesce(v_clan.treasury_balance, 0) - v_amount;
    v_new_target_bal := coalesce(v_target.silver_balance, 0) + v_amount;

    update public.clans set treasury_balance = v_new_clan_bal where id = v_clan.id;
    update public.profiles set silver_balance = v_new_target_bal where id = v_target.id;

    insert into public.clan_treasury_logs (
      clan_id, action_type, spend_purpose, actor_profile_id, actor_username, actor_display_name,
      target_profile_id, target_username, target_display_name, amount, balance_after, note
    ) values (
      v_clan.id, 'withdraw', v_purpose, v_prof.id, v_prof.username, coalesce(v_prof.display_name, v_prof.username),
      v_target.id, v_target.username, coalesce(v_target.display_name, v_target.username),
      v_amount, v_new_clan_bal, coalesce(nullif(v_note, ''), v_purpose_label)
    ) returning row_to_json(clan_treasury_logs.*)::jsonb into v_log_row;

    v_eff_role := public._hsqlq_eff_role(v_target.role, v_target.rank_title);
    v_role_title := coalesce(v_cfg->'roleFinancialRules'->v_eff_role->>'title', v_target.role);

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_target.username, coalesce(v_target.display_name, v_target.username), v_eff_role, v_role_title,
      'trao-doi-tien-bac', 'Trao đổi tiền bạc',
      format('[Tư Khố %s · %s] Gia chủ "%s" chi +%s lượng cho "%s" (@%s). Số dư Tư khố còn: %s lượng%s',
        v_clan.name, v_purpose_label, coalesce(v_prof.display_name, v_prof.username),
        v_amount, coalesce(v_target.display_name, v_target.username), v_target.username, v_new_clan_bal,
        case when v_note <> '' then '. Ghi chú: ' || v_note else '' end),
      '+' || v_amount || ' Lượng'
    );

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values (v_target.id, v_target.username, v_eff_role, 'clan_withdraw_receive', v_amount, v_new_target_bal, v_month_key,
      format('Nhận chi Tư khố %s (%s) từ @%s%s', v_clan.name, v_purpose_label, v_prof.username,
        case when v_note <> '' then ': ' || v_note else '' end));

    return jsonb_build_object('success', true, 'newClanBalance', v_new_clan_bal, 'targetNewSilverBalance', v_new_target_bal, 'log', v_log_row);
  end if;

  -- ----------------- TREASURY USER ENDPOINTS -----------------
  if p_action = 'treasury.user_overview' then
    select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid;
    v_tax_state := public._hsqlq_tax_state(v_prof, v_cfg, v_month_key);

    if v_is_emperor then
      select greatest(0, coalesce(silver_balance, 0)) into v_new_vault
      from public.profiles where username = 'Quản Trị Viên' limit 1;
    else
      v_new_vault := 0;
    end if;

    return jsonb_build_object(
      'profile', v_actor,
      'monthKey', v_month_key,
      'dayOfMonth', v_day,
      'timezone', v_tz,
      'isEmperor', v_is_emperor,
      'taxRecord', v_tax_state,
      'monthlySalaryGrant', coalesce((
        select jsonb_build_object('granted', true, 'amount', amount, 'grantedAt', created_at)
        from public.monthly_salary_grants
        where profile_id = v_prof.id and month_key = v_month_key
        limit 1
      ), jsonb_build_object('granted', false, 'amount', 0, 'grantedAt', null)),
      'taxVaultBalance', coalesce(v_new_vault, 0),
      'emperorPetitions', case when v_is_emperor then coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select * from public.posts
          where category = 'don-rut-thue-dan'
            and (author_id = v_prof.id or lower(author_name) = lower(v_prof.username) or lower(author_name) = lower(coalesce(v_prof.display_name,'')))
          order by created_at desc limit 50
        ) t
      ), '[]'::jsonb) else '[]'::jsonb end,
      'citizens', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select id, username, display_name, role, rank_title, coalesce(silver_balance, 0) as silver_balance,
                 clan_id, coalesce(is_clan_head, false) as is_clan_head
          from public.profiles
          where role not in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')
          order by silver_balance desc
        ) t
      ), '[]'::jsonb),
      'topFourRichest', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select id, username, display_name, role, rank_title, coalesce(silver_balance, 0) as silver_balance,
                 clan_id, coalesce(is_clan_head, false) as is_clan_head
          from public.profiles
          where role not in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')
          order by silver_balance desc limit 4
        ) t
      ), '[]'::jsonb),
      'availableRecipients', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select id, username, display_name, role, rank_title, coalesce(silver_balance, 0) as silver_balance,
                 clan_id, coalesce(is_clan_head, false) as is_clan_head
          from public.profiles
          where role not in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') and id <> v_prof.id
          order by silver_balance desc
        ) t
      ), '[]'::jsonb),
      'activityLogs', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select * from public.user_activity_logs
          where category in ('trao-doi-tien-bac', 'mua-sam', 'luu-tru-su-dung')
          order by created_at desc limit 120
        ) t
      ), '[]'::jsonb),
      'treasuryLogs', coalesce((
        select jsonb_agg(row_to_json(t)::jsonb)
        from (
          select * from public.treasury_logs
          where profile_id = v_prof.id or lower(actor_username) = lower(v_prof.username)
          order by created_at desc limit 60
        ) t
      ), '[]'::jsonb)
    );
  end if;

  if p_action = 'treasury.pay_tax' then
    select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
    v_tax_state := public._hsqlq_tax_state(v_prof, v_cfg, v_month_key);
    if v_tax_state->>'status' = 'paid' then
      raise exception 'HTTP_409:Bạn đã hoàn tất đóng xu thuế kỳ % rồi.', v_month_key;
    end if;

    if not coalesce((v_tax_state->>'isOverdue')::boolean, false)
       and v_day > coalesce((v_cfg->'taxPenaltyRules'->>'taxOpenDays')::int, 14) then
      raise exception 'HTTP_400:Sổ tô thuế kỳ % chỉ mở trong % ngày đầu tháng (ngày 01 – %). Vui lòng quay lại vào kỳ mở sổ kế tiếp.',
        v_month_key,
        coalesce((v_cfg->'taxPenaltyRules'->>'taxOpenDays')::int, 14),
        coalesce((v_cfg->'taxPenaltyRules'->>'taxOpenDays')::int, 14);
    end if;

    v_due_tax := coalesce((v_tax_state->>'currentDueTax')::bigint, 0);
    v_mult := coalesce((v_tax_state->>'multiplier')::int, 1);
    if v_due_tax <= 0 then
      raise exception 'HTTP_400:Thân phận hiện tại không có định mức thuế cần đóng.';
    end if;
    if coalesce(v_prof.silver_balance, 0) < v_due_tax then
      raise exception 'HTTP_400:Số dư trong tài khoản không đủ để đóng tô thuế (% lượng · Hệ số x%). Hiện chỉ có % lượng.',
        v_due_tax, v_mult, coalesce(v_prof.silver_balance, 0);
    end if;

    v_new_bal := coalesce(v_prof.silver_balance, 0) - v_due_tax;
    update public.profiles set silver_balance = v_new_bal where id = v_prof.id;

    insert into public.tax_records (
      profile_id, username, month_key, base_tax, multiplier, overdue_count, paid_amount, status, paid_at
    ) values (
      v_prof.id, v_prof.username, v_month_key,
      coalesce((v_tax_state->>'baseTax')::bigint, 0),
      v_mult,
      coalesce((v_tax_state->>'overdueCount')::int, 0),
      v_due_tax, 'paid', now()
    )
    on conflict (profile_id, month_key) do update set
      paid_amount = excluded.paid_amount,
      status = 'paid',
      paid_at = excluded.paid_at,
      multiplier = excluded.multiplier,
      overdue_count = excluded.overdue_count;

    v_eff_role := public._hsqlq_eff_role(v_prof.role, v_prof.rank_title);
    v_role_title := coalesce(v_cfg->'roleFinancialRules'->v_eff_role->>'title', v_prof.role);

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values (v_prof.id, v_prof.username, v_eff_role, 'pay_tax', -v_due_tax, v_new_bal, v_month_key,
      format('Nộp xu thuế kỳ %s (Hệ số x%s)', v_month_key, v_mult));

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_prof.username, coalesce(v_prof.display_name, v_prof.username), v_eff_role, v_role_title,
      'trao-doi-tien-bac', 'Trao đổi tiền bạc',
      format('[Xu Thuế Đầu Tháng] %s đã hoàn tất đóng %s lượng xu thuế (Hệ số x%s) về Quốc Khố',
        coalesce(v_prof.display_name, v_prof.username), v_due_tax, v_mult),
      '-' || v_due_tax || ' Lượng'
    );

    insert into public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
    values (
      v_prof.username, v_eff_role, v_role_title, 'Duyệt tiền ngân khố',
      format('Thành viên "%s" (%s) đã đóng %s lượng xu thuế đầu tháng (Hệ số x%s)', v_prof.username, v_role_title, v_due_tax, v_mult)
    );

    return jsonb_build_object(
      'success', true,
      'newSilverBalance', v_new_bal,
      'paidAmount', v_due_tax,
      'multiplier', v_mult,
      'monthKey', v_month_key,
      'taxRecord', v_tax_state || jsonb_build_object('status', 'paid', 'paidAmount', v_due_tax, 'paidAt', now())
    );
  end if;

  if p_action = 'treasury.transfer' then
    v_target_user := btrim(coalesce(v_payload->>'recipient_username', ''));
    v_amount := public._hsqlq_parse_pos_bigint(v_payload->>'amount');
    v_note := btrim(coalesce(v_payload->>'note', ''));

    if v_target_user = '' then
      raise exception 'HTTP_400:Vui lòng chọn tài khoản người nhận.';
    end if;
    if v_amount is null then
      raise exception 'HTTP_400:Số lượng chuyển giao phải là số nguyên dương lớn hơn 0.';
    end if;

    select id into v_target_id from public.profiles where lower(username) = lower(v_target_user) limit 1;
    if v_target_id is null then
      raise exception 'HTTP_404:Không tìm thấy tài khoản "%" trong sổ tịch triều đình.', v_target_user;
    end if;
    if v_target_id = (v_actor->>'id')::uuid then
      raise exception 'HTTP_400:Không thể tự chuyển giao ngân lượng cho chính mình.';
    end if;

    if (v_actor->>'id')::uuid < v_target_id then
      select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
      select * into v_target from public.profiles where id = v_target_id for update;
    else
      select * into v_target from public.profiles where id = v_target_id for update;
      select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
    end if;

    if v_target.id is null or v_target.role in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') then
      raise exception 'HTTP_400:Không thể chuyển ngân lượng tới tài khoản quản trị hoặc khách quan.';
    end if;
    if coalesce(v_prof.silver_balance, 0) < v_amount then
      raise exception 'HTTP_400:Ngân lượng không đủ (hiện có: % lượng).', coalesce(v_prof.silver_balance, 0);
    end if;

    v_new_bal := coalesce(v_prof.silver_balance, 0) - v_amount;
    v_new_target_bal := coalesce(v_target.silver_balance, 0) + v_amount;

    update public.profiles set silver_balance = v_new_bal where id = v_prof.id;
    update public.profiles set silver_balance = v_new_target_bal where id = v_target.id;

    v_eff_role := public._hsqlq_eff_role(v_prof.role, v_prof.rank_title);
    v_role_title := coalesce(v_cfg->'roleFinancialRules'->v_eff_role->>'title', v_prof.role);

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values
      (v_prof.id, v_prof.username, v_eff_role, 'transfer_out', -v_amount, v_new_bal, v_month_key,
        format('Chuyển tới @%s%s', v_target.username, case when v_note <> '' then ': ' || v_note else '' end)),
      (v_target.id, v_target.username, public._hsqlq_eff_role(v_target.role, v_target.rank_title), 'transfer_in', v_amount, v_new_target_bal, v_month_key,
        format('Nhận từ @%s%s', v_prof.username, case when v_note <> '' then ': ' || v_note else '' end));

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_prof.username, coalesce(v_prof.display_name, v_prof.username), v_eff_role, v_role_title,
      'trao-doi-tien-bac', 'Trao đổi tiền bạc',
      format('Chuyển %s lượng bạc cho "%s" (@%s). Lời nhắn: %s', v_amount, coalesce(v_target.display_name, v_target.username), v_target.username, coalesce(nullif(v_note, ''), 'Không có')),
      '-' || v_amount || ' lượng bạc'
    );

    return jsonb_build_object(
      'success', true, 'newSilverBalance', v_new_bal, 'amount', v_amount,
      'recipient', jsonb_build_object('id', v_target.id, 'username', v_target.username, 'display_name', coalesce(v_target.display_name, v_target.username))
    );
  end if;

  if p_action = 'treasury.land_yield' then
    select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
    v_eff_role := public._hsqlq_eff_role(v_prof.role, v_prof.rank_title);
    v_role_rule := coalesce(v_cfg->'roleFinancialRules'->v_eff_role, '{}'::jsonb);
    v_yield := greatest(0, coalesce((v_role_rule->>'weeklyLandYield')::bigint, 0));
    if v_yield <= 0 then
      return jsonb_build_object('success', true, 'newSilverBalance', coalesce(v_prof.silver_balance, 0), 'yieldAmount', 0);
    end if;

    v_new_bal := coalesce(v_prof.silver_balance, 0) + v_yield;
    update public.profiles set silver_balance = v_new_bal where id = v_prof.id;
    v_role_title := coalesce(v_role_rule->>'title', v_prof.role);

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values (v_prof.id, v_prof.username, v_eff_role, 'land_yield', v_yield, v_new_bal, v_month_key,
      format('Hoa lợi %s mẫu điền sản', coalesce(v_role_rule->>'landAcres', '0')));

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_prof.username, coalesce(v_prof.display_name, v_prof.username), v_eff_role, v_role_title,
      'trao-doi-tien-bac', 'Trao đổi tiền bạc',
      format('[Điền Sản Chu Kỳ] Bộ đếm điền sản về 0 · Tự động cấp +%s lượng từ %s mẫu đất (%s)', v_yield, coalesce(v_role_rule->>'landAcres', '0'), v_role_title),
      '+' || v_yield || ' Lượng'
    );

    return jsonb_build_object('success', true, 'newSilverBalance', v_new_bal, 'yieldAmount', v_yield);
  end if;

  if p_action = 'treasury.buy_cho_dien' then
    v_item_name := btrim(coalesce(v_payload->>'name', ''));
    v_seller_name := btrim(coalesce(v_payload->>'seller', ''));
    v_amount := public._hsqlq_parse_pos_bigint(v_payload->>'price');
    v_icon_id := coalesce(nullif(btrim(coalesce(v_payload->>'iconId', '')), ''), 'ngoc-boi');
    v_desc := btrim(coalesce(v_payload->>'desc', ''));

    if v_item_name = '' or v_amount is null then
      raise exception 'HTTP_400:Thông tin vật phẩm hoặc giá mua không hợp lệ.';
    end if;

    v_fee_rate := coalesce((v_cfg->'marketRules'->>'choDienFeeRate')::numeric, 0.3);
    v_fee := round(v_amount * v_fee_rate)::bigint;
    v_seller_net := v_amount - v_fee;

    if v_seller_name <> '' then
      select id into v_target_id from public.profiles where lower(username) = lower(v_seller_name) and id <> (v_actor->>'id')::uuid limit 1;
    end if;

    if v_target_id is not null and (v_actor->>'id')::uuid > v_target_id then
      select * into v_target from public.profiles where id = v_target_id for update;
      select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
    else
      select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
      if v_target_id is not null then
        select * into v_target from public.profiles where id = v_target_id for update;
      end if;
    end if;

    if coalesce(v_prof.silver_balance, 0) < v_amount then
      raise exception 'HTTP_400:Ngân lượng không đủ để mua "%" (Cần % lượng, hiện có % lượng).',
        v_item_name, v_amount, coalesce(v_prof.silver_balance, 0);
    end if;

    v_new_bal := coalesce(v_prof.silver_balance, 0) - v_amount;
    update public.profiles set silver_balance = v_new_bal where id = v_prof.id;

    if v_target.id is not null and v_target.role not in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') then
      update public.profiles set silver_balance = coalesce(silver_balance, 0) + v_seller_net where id = v_target.id;
    end if;

    v_eff_role := public._hsqlq_eff_role(v_prof.role, v_prof.rank_title);
    v_role_title := coalesce(v_cfg->'roleFinancialRules'->v_eff_role->>'title', v_prof.role);

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values (v_prof.id, v_prof.username, v_eff_role, 'market_buy', -v_amount, v_new_bal, v_month_key,
      format('Mua "%s" tại Chợ Điền (Phí 30%%: %s lượng)', v_item_name, v_fee));

    v_bag_json := jsonb_build_object(
      'id', 'bag-buy-' || floor(extract(epoch from now()) * 1000)::bigint,
      'itemName', v_item_name,
      'iconId', v_icon_id,
      'imageUrl', '',
      'senderUsername', v_seller_name,
      'senderDisplayName', coalesce(nullif(btrim(coalesce(v_payload->>'sellerDisplay', '')), ''), v_seller_name),
      'recipientUsername', v_prof.username,
      'recipientDisplayName', coalesce(v_prof.display_name, v_prof.username),
      'sourceType', format('Mua Tại Chợ Điền (%s lượng)', v_amount),
      'description', format('%s — Đã mua từ chủ sạp "%s" tại Chợ Điền với giá %s lượng.', v_desc, v_seller_name, v_amount),
      'createdAt', now()
    );

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_prof.username, coalesce(v_prof.display_name, v_prof.username), v_eff_role, v_role_title,
      'luu-tru-su-dung', 'Lưu trữ & Sử dụng',
      format('[Chợ Điền - Phí 30%%] Mua vật phẩm "%s" giá %s lượng (Nộp Quốc Khố 30%% = %s lượng, Người bán nhận 70%% = %s lượng) & lưu vào Túi Đồ ||TUIDO||%s',
        v_item_name, v_amount, v_fee, v_seller_net, v_bag_json::text),
      '+1 Vật Phẩm Túi Đồ'
    );

    return jsonb_build_object('success', true, 'newSilverBalance', v_new_bal, 'feeToTreasury', v_fee, 'sellerNetReceive', v_seller_net);
  end if;

  if p_action = 'treasury.night_trade' then
    v_seller_name := btrim(coalesce(v_payload->>'partner_username', ''));
    v_item_name := btrim(coalesce(v_payload->>'item_name', ''));
    v_role_text := btrim(coalesce(v_payload->>'role_text', ''));
    v_amount := public._hsqlq_parse_pos_bigint(v_payload->>'amount');

    if v_seller_name = '' or v_item_name = '' or v_amount is null then
      raise exception 'HTTP_400:Vui lòng nhập đầy đủ Tài khoản đối tác, Tên món đồ và Số lượng (> 0).';
    end if;
    if length(v_role_text) < 15 then
      raise exception 'HTTP_400:Theo Quy Chế Chợ Đen: bắt buộc đính kèm bài role ngắn mô tả quá trình giao dịch (tối thiểu 15 ký tự).';
    end if;

    select id into v_target_id from public.profiles where lower(username) = lower(v_seller_name) limit 1;
    if v_target_id is null then
      raise exception 'HTTP_404:Không tìm thấy tài khoản đối tác "%" trong sổ bộ.', v_seller_name;
    end if;
    if v_target_id = (v_actor->>'id')::uuid then
      raise exception 'HTTP_400:Không thể tự giao dịch Chợ Đêm với chính mình.';
    end if;

    if (v_actor->>'id')::uuid < v_target_id then
      select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
      select * into v_target from public.profiles where id = v_target_id for update;
    else
      select * into v_target from public.profiles where id = v_target_id for update;
      select * into v_prof from public.profiles where id = (v_actor->>'id')::uuid for update;
    end if;

    if v_target.id is null or v_target.role in ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan') then
      raise exception 'HTTP_400:Đối tác giao dịch không hợp lệ.';
    end if;
    if coalesce(v_prof.silver_balance, 0) < v_amount then
      raise exception 'HTTP_400:Ngân lượng không đủ để chuyển khoản Chợ Đêm (Cần % lượng, hiện có % lượng).', v_amount, coalesce(v_prof.silver_balance, 0);
    end if;

    v_new_bal := coalesce(v_prof.silver_balance, 0) - v_amount;
    v_new_target_bal := coalesce(v_target.silver_balance, 0) + v_amount;

    update public.profiles set silver_balance = v_new_bal where id = v_prof.id;
    update public.profiles set silver_balance = v_new_target_bal where id = v_target.id;

    v_eff_role := public._hsqlq_eff_role(v_prof.role, v_prof.rank_title);
    v_role_title := coalesce(v_cfg->'roleFinancialRules'->v_eff_role->>'title', v_prof.role);

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values
      (v_prof.id, v_prof.username, v_eff_role, 'night_market_out', -v_amount, v_new_bal, v_month_key,
        format('Giao dịch Chợ Đêm mua "%s" từ @%s (Phí 0%%)', v_item_name, v_target.username)),
      (v_target.id, v_target.username, public._hsqlq_eff_role(v_target.role, v_target.rank_title), 'night_market_in', v_amount, v_new_target_bal, v_month_key,
        format('Bán "%s" tại Chợ Đêm cho @%s (Phí 0%%)', v_item_name, v_prof.username));

    v_bag_json := jsonb_build_object(
      'id', 'bag-night-' || floor(extract(epoch from now()) * 1000)::bigint,
      'itemName', v_item_name,
      'iconId', 'kim-lenh',
      'imageUrl', '',
      'senderUsername', v_target.username,
      'senderDisplayName', coalesce(v_target.display_name, v_target.username),
      'recipientUsername', v_prof.username,
      'recipientDisplayName', coalesce(v_prof.display_name, v_prof.username),
      'sourceType', format('Giao Dịch Chợ Đêm (%s lượng · Phí 0%%)', v_amount),
      'description', format('Bài role quá trình giao dịch giữa %s và %s: “%s”', coalesce(v_prof.display_name, v_prof.username), coalesce(v_target.display_name, v_target.username), v_role_text),
      'createdAt', now()
    );

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_prof.username, coalesce(v_prof.display_name, v_prof.username), v_eff_role, v_role_title,
      'luu-tru-su-dung', 'Lưu trữ & Sử dụng',
      format('[Chợ Đêm / Chợ Đen - Phí 0%%] Chuyển khoản %s lượng cho "%s" mua "%s". Bài role giao dịch: "%s..." ||TUIDO||%s',
        v_amount, v_target.username, v_item_name, left(v_role_text, 120), v_bag_json::text),
      '+1 Vật Phẩm Túi Đồ'
    );

    return jsonb_build_object('success', true, 'newSilverBalance', v_new_bal, 'recipientName', coalesce(v_target.display_name, v_target.username));
  end if;

  if p_action = 'treasury.vault_petition' then
    if not v_is_emperor then
      raise exception 'HTTP_403:Chỉ Hoàng Đế mới có quyền dâng đơn trích rút Quỹ Thuế Dân.';
    end if;
    v_amount := public._hsqlq_parse_pos_bigint(v_payload->>'amount');
    v_reason := btrim(coalesce(v_payload->>'reason', ''));
    if v_amount is null then
      raise exception 'HTTP_400:Số lượng ngân lượng muốn rút phải là số nguyên dương lớn hơn 0.';
    end if;
    if v_reason = '' then
      raise exception 'HTTP_400:Vui lòng ghi rõ lý do trình bày xin trích rút ngân khố.';
    end if;

    select * into v_vault from public.profiles where username = 'Quản Trị Viên' for update;
    if not found then
      raise exception 'HTTP_500:Không tìm thấy tài khoản giữ Quỹ Thuế Dân.';
    end if;
    if greatest(0, coalesce(v_vault.silver_balance, 0)) < v_amount then
      raise exception 'HTTP_400:Số dư Quỹ Thuế Dân hiện chỉ còn % lượng, không đủ để trích rút % lượng!',
        greatest(0, coalesce(v_vault.silver_balance, 0)), v_amount;
    end if;

    v_new_vault := greatest(0, coalesce(v_vault.silver_balance, 0)) - v_amount;
    update public.profiles set silver_balance = v_new_vault where id = v_vault.id;

    insert into public.posts (author_id, author_name, category, title, summary, content, status)
    values (
      (v_actor->>'id')::uuid,
      coalesce(v_actor->>'display_name', v_actor->>'username'),
      'don-rut-thue-dan',
      format('Đơn xin trích rút %s lượng từ Thuế Dân', v_amount),
      v_reason,
      jsonb_build_object(
        'amount', v_amount,
        'reason', v_reason,
        'emperor_username', v_actor->>'username',
        'emperor_display_name', coalesce(v_actor->>'display_name', v_actor->>'username'),
        'created_at', now()
      )::text,
      'pending'
    ) returning * into v_pet;

    insert into public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
    values (v_vault.id, v_actor->>'username', 'hoang-de', 'vault_petition_hold', -v_amount, v_new_vault, v_month_key,
      'Hoàng Đế dâng đơn rút Quỹ Thuế Dân: ' || v_reason);

    insert into public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
    values (
      v_actor->>'username', coalesce(v_actor->>'display_name', v_actor->>'username'),
      'hoang-de', 'Vua (Hoàng Đế)', 'trao-doi-tien-bac', 'Trao đổi tiền bạc',
      format('[Tấu Trình Trích Thuế Dân] Hoàng Đế làm đơn xin trích %s lượng từ Quỹ Thuế Dân (Lý do: "%s"). Hệ thống đã tự động khấu trừ khỏi quỹ Thuế Dân, chờ Admin phê chuẩn.', v_amount, v_reason),
      '-' || v_amount || ' Lượng (Thuế Dân)'
    );

    return jsonb_build_object('success', true, 'newVaultBalance', v_new_vault, 'petition', row_to_json(v_pet)::jsonb);
  end if;

  raise exception 'HTTP_404:Hành động "%" không tồn tại.', p_action;
end;
$$;

grant execute on function public.hsqlq_rpc(text, text, jsonb) to anon, authenticated, service_role;
