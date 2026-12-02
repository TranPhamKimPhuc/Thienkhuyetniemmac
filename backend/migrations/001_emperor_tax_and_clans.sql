-- =========================================================
-- MIGRATION 001: THUẾ & LƯƠNG HOÀNG ĐẾ + TƯ KHỐ THẾ GIA + CẤU HÌNH KINH TẾ
-- Idempotent migration, bảo toàn toàn bộ dữ liệu hiện có.
-- =========================================================

-- 1. Bảng Cấu Hình Kinh Tế (economy_config) - không hard-code rải rác
create table if not exists public.economy_config (
  config_key text primary key,
  config_value jsonb not null,
  description text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.economy_config (config_key, config_value, description)
values
  (
    'role_financial_rules',
    '{
      "hoang-de": {
        "id": "hoang-de",
        "order": "00",
        "title": "Vua (Hoàng Đế)",
        "initialSilver": 50000,
        "monthlySalary": 20000,
        "officialMonthlyBonus": 0,
        "monthlyIncomeText": "20.000 lượng / tháng",
        "taxAmount": 5000,
        "taxNote": "Tô thuế định kỳ 5.000 lượng / tháng",
        "landAcres": 100,
        "landLabel": "100 mẫu hoàng gia",
        "weeklyLandYield": 1000,
        "isEmperor": true
      },
      "hoang-that": {
        "id": "hoang-that",
        "order": "01",
        "title": "Hoàng Thất",
        "initialSilver": 20000,
        "monthlySalary": 10000,
        "officialMonthlyBonus": 0,
        "monthlyIncomeText": "10.000 lượng / tháng",
        "taxAmount": 3500,
        "taxNote": "Thuế nhà nước 3.500 lượng (đã gồm phí nuôi binh & nô gia)",
        "landAcres": 50,
        "landLabel": "50 mẫu hoàng tộc",
        "weeklyLandYield": 500,
        "isEmperor": false
      },
      "quan-trieu-dinh": {
        "id": "quan-trieu-dinh",
        "order": "02",
        "title": "Quan Lại (Không thuộc Thế gia)",
        "initialSilver": 10000,
        "monthlySalary": 5000,
        "officialMonthlyBonus": 0,
        "monthlyIncomeText": "5.000 lượng / tháng",
        "taxAmount": 1500,
        "taxNote": "Tô thuế định kỳ 1.500 lượng / tháng",
        "landAcres": 20,
        "landLabel": "20 mẫu quan điền",
        "weeklyLandYield": 200,
        "isEmperor": false
      },
      "the-gia": {
        "id": "the-gia",
        "order": "03",
        "title": "Thế Gia và Quan Lại",
        "initialSilver": 10000,
        "monthlySalary": 5000,
        "officialMonthlyBonus": 0,
        "monthlyIncomeText": "5.000 lượng / tháng",
        "taxAmount": 1500,
        "taxNote": "Tô thuế định kỳ 1.500 lượng / tháng",
        "landAcres": 20,
        "landLabel": "20 mẫu tư điền thế gia",
        "weeklyLandYield": 200,
        "isEmperor": false
      },
      "the-gia-quan-lai": {
        "id": "the-gia-quan-lai",
        "order": "03b",
        "title": "Quan Lại Thuộc Thế Gia",
        "initialSilver": 10000,
        "monthlySalary": 5000,
        "officialMonthlyBonus": 2000,
        "monthlyIncomeText": "5.000 lượng (+2.000 lượng thưởng quan lại)",
        "taxAmount": 1500,
        "taxNote": "Tô thuế định kỳ 1.500 lượng / tháng",
        "landAcres": 20,
        "landLabel": "20 mẫu tư điền thế gia",
        "weeklyLandYield": 200,
        "isEmperor": false
      },
      "nguoi-dan": {
        "id": "nguoi-dan",
        "order": "04",
        "title": "Dân Buôn / Dân Thường",
        "initialSilver": 5000,
        "monthlySalary": 2500,
        "officialMonthlyBonus": 0,
        "monthlyIncomeText": "2.500 lượng / tháng",
        "taxAmount": 300,
        "taxNote": "Tô thuế định kỳ 300 lượng / tháng",
        "landAcres": 2,
        "landLabel": "2 mẫu dân điền",
        "weeklyLandYield": 20,
        "isEmperor": false
      },
      "khach-quan": {
        "id": "khach-quan",
        "order": "05",
        "title": "Khách Quan Ghé Thăm",
        "initialSilver": 0,
        "monthlySalary": 0,
        "officialMonthlyBonus": 0,
        "monthlyIncomeText": "0 lượng / tháng",
        "taxAmount": 0,
        "taxNote": "Không áp dụng tô thuế",
        "landAcres": 0,
        "landLabel": "Không có điền sản",
        "weeklyLandYield": 0,
        "isEmperor": false
      }
    }'::jsonb,
    'Định mức khởi tạo, nguyệt bổng, tô thuế và điền sản theo thân phận'
  ),
  (
    'tax_penalty_rules',
    '{"normalMultiplier": 1, "overdueOnceMultiplier": 2, "overdueThreeTimesMultiplier": 3, "taxOpenDays": 14, "timezone": "Asia/Ho_Chi_Minh"}'::jsonb,
    'Hệ số phạt nộp trễ thuế, số ngày mở sổ đầu tháng (14 ngày = 2 tuần) và múi giờ chuẩn của kỳ ngân khố'
  ),
  (
    'market_rules',
    '{"choDienFeeRate": 0.3, "landCycleSeconds": 604800}'::jsonb,
    'Thuế phí Chợ Điền và chu kỳ hoa lợi điền sản'
  ),
  (
    'clan_spend_purposes',
    '[
      {"id": "tra_gia_no", "label": "Trả gia nô trong gia đình", "description": "Chi trả thù lao/bổng lộc cho gia nô thuộc thế gia"},
      {"id": "cap_con_cai", "label": "Cấp cho con cái thế gia", "description": "Cấp phát chi phí/bổng lộc cho con cái trong thế gia"}
    ]'::jsonb,
    'Các mục đích chi tiêu hợp lệ từ Tư khố Thế Gia'
  )
on conflict (config_key) do update set
  config_value = excluded.config_value,
  description = excluded.description,
  updated_at = now();

-- 2. Bảng Gia Tộc / Thế Gia (clans) - Thiết kế dạng dữ liệu động
create table if not exists public.clans (
  id text primary key,
  name text unique not null,
  is_royal boolean not null default false,
  treasury_balance bigint not null default 0 check (treasury_balance >= 0),
  head_profile_id uuid references public.profiles(id) on delete set null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Seed 8 Thế Gia mặc định (khởi tạo Tư khố = 0, bảo toàn tổng tiền)
insert into public.clans (id, name, is_royal, treasury_balance, sort_order)
values
  ('minh-gia', 'Minh Gia', false, 0, 1),
  ('co-gia', 'Cố Gia', false, 0, 2),
  ('on-gia', 'Ôn Gia', false, 0, 3),
  ('lu-gia', 'Lữ Gia', false, 0, 4),
  ('pho-gia', 'Phó Gia', false, 0, 5),
  ('tran-gia', 'Trần Gia', false, 0, 6),
  ('luc-gia', 'Lục Gia', false, 0, 7),
  ('vuong-gia', 'Vương Gia', true, 0, 8)
on conflict (id) do update set
  name = excluded.name,
  is_royal = excluded.is_royal,
  sort_order = excluded.sort_order;

-- 3. Nâng cấp bảng profiles: gán gia tộc, đánh dấu gia chủ, ràng buộc không âm
alter table public.profiles add column if not exists clan_id text references public.clans(id) on delete set null;
alter table public.profiles add column if not exists is_clan_head boolean not null default false;

-- Làm sạch dữ liệu cũ (nếu có số dư âm hoặc null)
update public.profiles set silver_balance = 0 where silver_balance is null or silver_balance < 0;
update public.profiles set gold_balance = 0 where gold_balance is null or gold_balance < 0;

-- Nếu trước đây tài khoản Hoàng Đế bị lưu nhầm sang 'hoang-that' do bug cũ, khôi phục về 'hoang-de'
update public.profiles
set role = 'hoang-de'
where role = 'hoang-that'
  and rank_title ~* '(thiên tử|hoàng đế|cửu ngũ)';

-- Đảm bảo check constraint role đầy đủ
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (
  role in (
    'hoang-de',
    'hoang-that',
    'quan-trieu-dinh',
    'the-gia',
    'the-gia-quan-lai',
    'nguoi-dan',
    'khach-quan',
    'quan-tri-vien',
    'kiem-duyet-vien'
  )
);

-- Đảm bảo số dư không bao giờ âm
alter table public.profiles drop constraint if exists profiles_silver_non_negative;
alter table public.profiles add constraint profiles_silver_non_negative check (silver_balance >= 0);

alter table public.profiles drop constraint if exists profiles_gold_non_negative;
alter table public.profiles add constraint profiles_gold_non_negative check (gold_balance >= 0);

-- Nếu không thuộc gia tộc thì không thể là gia chủ
alter table public.profiles drop constraint if exists profiles_clan_head_requires_clan;
alter table public.profiles add constraint profiles_clan_head_requires_clan check (
  clan_id is not null or is_clan_head = false
);

-- Mỗi gia tộc chỉ có ĐÚNG MỘT gia chủ tại một thời điểm (unique partial index)
create unique index if not exists idx_profiles_one_head_per_clan
  on public.profiles (clan_id)
  where (is_clan_head = true and clan_id is not null);

create index if not exists idx_profiles_clan_id
  on public.profiles (clan_id);

-- 4. Bảng Lịch Sử Tư Khố Thế Gia (clan_treasury_logs)
create table if not exists public.clan_treasury_logs (
  id uuid primary key default gen_random_uuid(),
  clan_id text not null references public.clans(id) on delete cascade,
  action_type text not null check (action_type in ('deposit', 'withdraw')),
  spend_purpose text check (spend_purpose in ('tra_gia_no', 'cap_con_cai') or spend_purpose is null),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  actor_username text not null,
  actor_display_name text not null default '',
  target_profile_id uuid references public.profiles(id) on delete set null,
  target_username text not null default '',
  target_display_name text not null default '',
  amount bigint not null check (amount > 0),
  balance_after bigint not null check (balance_after >= 0),
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint clan_treasury_logs_purpose_rule check (
    (action_type = 'deposit' and spend_purpose is null)
    or
    (action_type = 'withdraw' and spend_purpose is not null and target_profile_id is not null)
  )
);

create index if not exists idx_clan_treasury_logs_clan_created
  on public.clan_treasury_logs (clan_id, created_at desc);

-- 5. Bảng Lịch Sử Đổi Gia Chủ (clan_head_history)
create table if not exists public.clan_head_history (
  id uuid primary key default gen_random_uuid(),
  clan_id text not null references public.clans(id) on delete cascade,
  clan_name text not null,
  previous_head_id uuid references public.profiles(id) on delete set null,
  previous_head_username text not null default '',
  previous_head_display_name text not null default '',
  new_head_id uuid references public.profiles(id) on delete set null,
  new_head_username text not null default '',
  new_head_display_name text not null default '',
  changed_by_username text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_clan_head_history_clan_created
  on public.clan_head_history (clan_id, created_at desc);

-- 6. Bảng Sổ Thuế Theo Kỳ (tax_records) & Bảng Phát Bổng Lộc Tháng (monthly_salary_grants)
create table if not exists public.tax_records (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  username text not null,
  month_key text not null,
  status text not null default 'unpaid' check (status in ('unpaid', 'paid')),
  overdue_count int not null default 0 check (overdue_count >= 0),
  multiplier int not null default 1 check (multiplier in (1, 2, 3)),
  base_tax bigint not null default 0 check (base_tax >= 0),
  paid_amount bigint not null default 0 check (paid_amount >= 0),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, month_key)
);

create index if not exists idx_tax_records_month
  on public.tax_records (month_key, status);

create table if not exists public.monthly_salary_grants (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  username text not null,
  month_key text not null,
  amount bigint not null check (amount > 0),
  granted_by text not null,
  created_at timestamptz not null default now(),
  unique (profile_id, month_key)
);

create index if not exists idx_monthly_salary_grants_month
  on public.monthly_salary_grants (month_key);

-- 7. Bảng theo dõi các lần đã chuyển thuế vào Quỹ Thuế Dân (tax_vault_deposits)
create table if not exists public.tax_vault_deposits (
  id uuid primary key default gen_random_uuid(),
  month_key text not null,
  amount bigint not null check (amount > 0),
  deposited_by text not null,
  vault_balance_after bigint not null check (vault_balance_after >= 0),
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_tax_vault_deposits_month
  on public.tax_vault_deposits (month_key);

-- 8. Nâng cấp bảng treasury_logs (Lịch sử giao dịch Quốc Khố chính thức)
alter table public.treasury_logs add column if not exists actor_username text not null default '';
alter table public.treasury_logs add column if not exists actor_role text not null default '';
alter table public.treasury_logs add column if not exists balance_after bigint;
alter table public.treasury_logs add column if not exists month_key text not null default '';

create index if not exists idx_treasury_logs_created
  on public.treasury_logs (created_at desc);

-- 9. Sửa check constraint của phong_than_nominations để đồng bộ 'phu-gia-dich-quoc'
alter table public.phong_than_nominations drop constraint if exists phong_than_nominations_category_id_check;
alter table public.phong_than_nominations add constraint phong_than_nominations_category_id_check check (
  category_id in (
    'tu-dai-danh-canh',
    'thien-tac-chi-hop',
    'van-dan-tu-kiet',
    'phu-gia-dich-quoc',
    'tu-hung',
    'phong-nguyet-tu-cong-tu',
    'tuy-sinh-mong-tu'
  )
);

-- 10. Bật RLS cho các bảng mới (backend truy cập trực tiếp bằng quyền service/postgres;
--     không mở public write/read chéo gia tộc ra bên ngoài)
alter table public.economy_config enable row level security;
alter table public.clans enable row level security;
alter table public.clan_treasury_logs enable row level security;
alter table public.clan_head_history enable row level security;
alter table public.tax_records enable row level security;
alter table public.monthly_salary_grants enable row level security;
alter table public.tax_vault_deposits enable row level security;
alter table public.treasury_logs enable row level security;

-- Chỉ cho phép đọc công khai cấu hình kinh tế (read-only) nếu cần
drop policy if exists "Allow public read economy_config" on public.economy_config;
create policy "Allow public read economy_config"
  on public.economy_config for select
  to anon, authenticated
  using (true);

-- Policy đọc treasury_logs (không cho anon tự ghi bừa)
drop policy if exists "Allow public read treasury_logs" on public.treasury_logs;
create policy "Allow public read treasury_logs"
  on public.treasury_logs for select
  to anon, authenticated
  using (true);

-- 11. Backfill dữ liệu nộp thuế & phát bổng lộc tháng hiện tại (múi giờ Asia/Ho_Chi_Minh) từ user_activity_logs nếu có
insert into public.tax_records (profile_id, username, month_key, status, overdue_count, multiplier, base_tax, paid_amount, paid_at)
select distinct on (p.id, to_char(l.created_at at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM'))
  p.id,
  p.username,
  to_char(l.created_at at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') as month_key,
  'paid',
  0,
  1,
  coalesce(nullif(regexp_replace(coalesce((regexp_match(l.action_detail, '(\d[\d\.,]*)\s*lượng'))[1], ''), '[^\d]', '', 'g'), '')::bigint, 0),
  coalesce(nullif(regexp_replace(coalesce((regexp_match(l.action_detail, '(\d[\d\.,]*)\s*lượng'))[1], ''), '[^\d]', '', 'g'), '')::bigint, 0),
  l.created_at
from public.user_activity_logs l
join public.profiles p on lower(p.username) = lower(l.username)
where l.action_detail ~* '(đóng.*xu thuế|đóng.*tô thuế|hoàn tất đóng.*thuế)'
order by p.id, to_char(l.created_at at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM'), l.created_at desc
on conflict (profile_id, month_key) do nothing;

insert into public.monthly_salary_grants (profile_id, username, month_key, amount, granted_by, created_at)
select distinct on (p.id, to_char(l.created_at at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM'))
  p.id,
  p.username,
  to_char(l.created_at at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM') as month_key,
  greatest(1, coalesce(nullif(regexp_replace(coalesce((regexp_match(l.action_detail, '(\d[\d\.,]*)\s*lượng'))[1], ''), '[^\d]', '', 'g'), '')::bigint, 1)),
  'Quản Trị Viên',
  l.created_at
from public.user_activity_logs l
join public.profiles p on lower(p.username) = lower(l.username)
where l.action_detail like '%[Cấp Tiền Theo Tháng]%'
order by p.id, to_char(l.created_at at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM'), l.created_at desc
on conflict (profile_id, month_key) do nothing;
