-- =========================================================
-- KHỞI TẠO CƠ SỞ DỮ LIỆU SUPABASE CHO HỆ THỐNG QUẢN LÝ QUỐC
-- Project ID: qnwluswhjevtcejvdunh
-- Thân phận người dùng & Quản trị:
--   1. hoang-de (Vua / Hoàng Đế)
--   2. hoang-that (Hoàng Thất)
--   3. quan-trieu-dinh (Quan Triều Đình)
--   4. the-gia (Thế Gia)
--   5. the-gia-quan-lai (Thế Gia Quan Lại)
--   6. nguoi-dan (Dân Thường)
--   7. khach-quan (Khách Quan)
--   8. quan-tri-vien (Quản Trị Viên)
--   9. kiem-duyet-vien (Kiểm Duyệt Viên)
--
-- Quỹ Thuế Dân Triều Đình:
--   - Lưu trữ ở silver_balance của tài khoản 'Quản Trị Viên'.
--   - Khởi tạo về 0. Tích lũy từ tiền thuế thực tế dân nộp.
--   - Chỉ dùng để chuyển tiền khi Hoàng Đế làm đơn xin rút và Admin duyệt.
-- =========================================================

-- 1. Bảng Danh Phổ Tài Khoản (Profiles)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  display_name text not null default '',
  role text not null check (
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
  ),
  rank_title text default '',
  residence text default '',
  courtesy_name text default '',
  age_years text default '',
  user_quote text default '',
  circle_images jsonb default '["", "", "", ""]'::jsonb,
  bio text default '',
  silver_balance bigint default 0,
  gold_balance bigint default 0,
  created_at timestamptz default now()
);

-- 2. Đăng ký cố định 2 tài khoản của trang Admin (Mật khẩu chung: 123456)
-- Tài khoản 'Quản Trị Viên' đồng thời lưu trữ số dư Quỹ Thuế Dân Triều Đình (khởi tạo: 0 lượng)
insert into public.profiles (username, password_hash, display_name, role, rank_title, residence, bio, silver_balance, gold_balance)
values
  ('Quản Trị Viên', '123456', 'Quản Trị Viên', 'quan-tri-vien', 'Chính Nhất Phẩm · Quản Trị Viên', 'Nội Các Tổng Quản Điện', 'Chưởng quản đại điện, điều hành toàn cõi.', 0, 0),
  ('Kiemduyetvien', '123456', 'Kiểm Duyệt Viên', 'kiem-duyet-vien', 'Chính Tam Phẩm · Kiểm Duyệt Viên', 'Ngự Sử Đài · Chấp Pháp Các', 'Chấp pháp kỷ cương, giám sát điển lệ.', 0, 0)
on conflict (username) do update set
  password_hash = excluded.password_hash,
  display_name = excluded.display_name,
  role = excluded.role;

-- 3. Bảng Ngân Khố (Lịch sử thu chi Quốc Khố & Bổng Lộc)
create table if not exists public.treasury_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  action_type text not null,
  amount bigint not null,
  note text default '',
  created_at timestamptz default now()
);

-- 4. Bảng Bài Viết / Cáo Thị / Thông Báo, Sự Kiện & Đơn Rút Thuế Dân
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete cascade,
  author_name text default 'Đài Quản Trị',
  category text not null default 'thong-bao-chung',
  title text not null,
  summary text default '',
  content text not null,
  is_event boolean default false,
  event_time text default '',
  event_location text default '',
  status text not null default 'approved',
  created_at timestamptz default now()
);

-- 5. Bảng Lịch Sử Hoạt Động & Đăng Nhập của Quản Trị Viên & Kiểm Duyệt Viên
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_username text not null,
  actor_role text not null,
  actor_title text not null,
  action_type text not null,
  action_detail text not null,
  created_at timestamptz default now()
);

-- 6. Bảng Lịch Sử Hoạt Động Thành Viên Bên User:
--    1. Đăng nhập & Đăng xuất (dang-nhap-dang-xuat)
--    2. Mua sắm (mua-sam)
--    3. Trao đổi tiền bạc (trao-doi-tien-bac)
--    4. Lưu trữ & Sử dụng (luu-tru-su-dung)
--    5. Tham gia đăng ký hoạt động (tham-gia-hoat-dong)
create table if not exists public.user_activity_logs (
  id uuid primary key default gen_random_uuid(),
  username text not null,
  display_name text not null default '',
  role_id text not null,
  role_title text not null,
  category text not null check (
    category in (
      'dang-nhap-dang-xuat',
      'mua-sam',
      'trao-doi-tien-bac',
      'luu-tru-su-dung',
      'tham-gia-hoat-dong'
    )
  ),
  category_label text not null,
  action_detail text not null,
  amount_change text default '',
  created_at timestamptz default now()
);

-- 7. Bảng Phong Thần (Bảng 1 & Bảng 2)
create table if not exists public.phong_than_nominations (
  id uuid primary key default gen_random_uuid(),
  board_id text not null check (board_id in ('bang-1', 'bang-2')),
  board_title text not null,
  category_id text not null check (
    category_id in (
      'tu-dai-danh-canh',
      'thien-tac-chi-hop',
      'van-dan-tu-kiet',
      'phu-gia-dich-quoc',
      'tu-hung',
      'phong-nguyet-tu-cong-tu',
      'tuy-sinh-mong-tu'
    )
  ),
  category_title text not null,
  slot_order int default 1,
  username text not null,
  display_name text not null default '',
  partner_username text default '',
  partner_display_name text default '',
  role text not null default 'nguoi-dan',
  trigger_reason text not null default '',
  granted_title_card text not null,
  admin_public_note text default '',
  image_url text default '',
  votes_count int default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now()
);

-- =========================================================
-- LỆNH CẬP NHẬT MIGRATION CHO CÁC BẢNG ĐANG CHẠY (NẾU CẦN CHẠY LẠI SQL EDITOR)
-- =========================================================

-- Nâng cấp check constraint thân phận role cho bảng profiles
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

-- Reset số dư Quỹ Thuế Dân về 0 (nếu tài khoản Quản Trị Viên chưa reset)
update public.profiles
set silver_balance = 0
where username = 'Quản Trị Viên';
