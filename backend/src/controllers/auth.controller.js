const { supabaseRequest, getDbStatus } = require('../config/db');

// 2 Tài khoản quản trị mặc định luôn được đăng ký cố định cho trang Admin
const FIXED_ADMIN_ACCOUNTS = [
  {
    username: 'Quản Trị Viên',
    aliases: ['quản trị viên', 'quantrivien', 'admin'],
    password_hash: '123456',
    display_name: 'Quản Trị Viên',
    role: 'quan-tri-vien',
    rank_title: 'Chính Nhất Phẩm · Quản Trị Viên',
    residence: 'Nội Các Tổng Quản Điện',
    bio: 'Chưởng quản đại điện, điều hành toàn cõi.',
  },
  {
    username: 'Kiemduyetvien',
    aliases: ['kiemduyetvien', 'kiểm duyệt viên'],
    password_hash: '123456',
    display_name: 'Kiểm Duyệt Viên',
    role: 'kiem-duyet-vien',
    rank_title: 'Chính Tam Phẩm · Kiểm Duyệt Viên',
    residence: 'Ngự Sử Đài · Chấp Pháp Các',
    bio: 'Chấp pháp kỷ cương, giám sát điển lệ.',
  },
];

/**
 * Đăng nhập xác thực từ bảng profiles trên Supabase
 * (Hỗ trợ 2 tài khoản cố định của trang Admin: "Quản Trị Viên" và "Kiemduyetvien" - Mật khẩu: 123456)
 */
async function login(req, res) {
  const { username, password, role_id } = req.body || {};
  const rawUser = String(username || '').trim();
  const lowerUser = rawUser.toLowerCase();
  const cleanPass = String(password || '').trim();

  if (!rawUser || !cleanPass) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Danh Hiệu / Tài Khoản và Mật Khẩu Ấn Tín' });
  }

  // Kiểm tra xem có khớp với 2 tài khoản quản trị cố định không
  const matchedAdmin = FIXED_ADMIN_ACCOUNTS.find(
    (acc) => acc.username.toLowerCase() === lowerUser || acc.aliases.includes(lowerUser)
  );

  if (getDbStatus() === 'connected') {
    try {
      // Tìm theo username chính xác hoặc không phân biệt hoa thường trên Supabase
      const targetUsername = matchedAdmin ? matchedAdmin.username : rawUser;
      let query = `username=ilike.${encodeURIComponent(targetUsername)}&select=*`;
      if (role_id) {
        query += `&role=eq.${encodeURIComponent(role_id)}`;
      }

      const rows = await supabaseRequest('profiles', {
        method: 'GET',
        query,
      });

      if (Array.isArray(rows) && rows.length > 0) {
        const user = rows[0];
        if (user.password_hash !== cleanPass) {
          return res.status(401).json({ error: 'Mật khẩu ấn tín không chính xác' });
        }

        const { password_hash, ...safeProfile } = user;
        return res.json({
          source: 'supabase',
          profile: safeProfile,
        });
      }
    } catch (err) {
      console.warn('[Supabase Auth] Lỗi truy vấn Supabase:', err.message);
    }
  }

  // Nếu là 1 trong 2 tài khoản Admin cố định ("Quản Trị Viên" hoặc "Kiemduyetvien")
  if (matchedAdmin) {
    if (role_id && matchedAdmin.role !== role_id) {
      return res.status(401).json({ error: 'Tài khoản này không thuộc thẻ thân phận đã chọn' });
    }
    if (matchedAdmin.password_hash !== cleanPass) {
      return res.status(401).json({ error: 'Mật khẩu ấn tín không chính xác' });
    }
    const { password_hash, aliases, ...safeAdmin } = matchedAdmin;
    return res.json({
      source: 'fixed_admin',
      profile: safeAdmin,
    });
  }

  return res.status(401).json({
    error: 'Tài khoản chưa được trang Quản Trị (Admin) cấp phát hoặc không thuộc thân phận này',
  });
}

/**
 * Lấy danh sách tài khoản từ Supabase
 */
async function listProfiles(req, res) {
  if (getDbStatus() !== 'connected') {
    return res.status(503).json({ error: 'Hệ thống lưu trữ Supabase chưa sẵn sàng kết nối' });
  }

  try {
    const rows = await supabaseRequest('profiles', {
      method: 'GET',
      query: 'select=id,username,display_name,role,rank_title,residence,bio,silver_balance,gold_balance,created_at&order=created_at.desc',
    });
    return res.json({ profiles: rows || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * API dành cho trang Admin cấp phát tài khoản mới lên Supabase
 */
async function createProfile(req, res) {
  const { username, password, display_name, role, rank_title, residence, bio } = req.body || {};
  const cleanUser = String(username || '').trim();
  const cleanPass = String(password || '').trim();

  if (!cleanUser || !cleanPass || !role) {
    return res.status(400).json({
      error: 'Vui lòng cung cấp đầy đủ tài khoản (username), mật khẩu (password) và thân phận (role)',
    });
  }

  try {
    const created = await supabaseRequest('profiles', {
      method: 'POST',
      body: {
        username: cleanUser,
        password_hash: cleanPass,
        display_name: display_name || cleanUser,
        role,
        rank_title: rank_title || '',
        residence: residence || '',
        bio: bio || '',
      },
    });

    const profile = Array.isArray(created) ? created[0] : created;
    return res.status(201).json({ profile });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * API dành cho trang Admin xóa tài khoản trên Supabase
 */
async function deleteProfile(req, res) {
  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ error: 'Thiếu ID tài khoản cần xóa' });
  }

  try {
    await supabaseRequest('profiles', {
      method: 'DELETE',
      query: `id=eq.${encodeURIComponent(id)}`,
    });
    return res.json({ deleted: true, id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * Lấy danh sách lịch sử đăng nhập & hoạt động của Quản Trị Viên và Kiểm Duyệt Viên từ Supabase
 */
async function listActivityLogs(req, res) {
  if (getDbStatus() !== 'connected') {
    return res.status(503).json({ error: 'Hệ thống lưu trữ Supabase chưa sẵn sàng kết nối' });
  }

  try {
    const rows = await supabaseRequest('admin_activity_logs', {
      method: 'GET',
      query: 'select=*&order=created_at.desc&limit=200',
    });
    return res.json({ logs: rows || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * Ghi nhận một hoạt động mới của Quản Trị Viên hoặc Kiểm Duyệt Viên lên Supabase
 */
async function createActivityLog(req, res) {
  const { actor_username, actor_role, actor_title, action_type, action_detail } = req.body || {};
  if (!actor_username || !action_type || !action_detail) {
    return res.status(400).json({ error: 'Thiếu thông tin hoạt động cần ghi nhận' });
  }

  try {
    const created = await supabaseRequest('admin_activity_logs', {
      method: 'POST',
      body: {
        actor_username,
        actor_role: actor_role || 'quan-tri-vien',
        actor_title: actor_title || actor_username,
        action_type,
        action_detail,
      },
    });
    const logItem = Array.isArray(created) ? created[0] : created;
    return res.status(201).json({ log: logItem });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * Lấy danh sách hoạt động của các thành viên bên User (5 nhóm trọng tâm)
 */
async function listUserActivityLogs(req, res) {
  if (getDbStatus() !== 'connected') {
    return res.status(503).json({ error: 'Hệ thống lưu trữ Supabase chưa sẵn sàng kết nối' });
  }

  try {
    const rows = await supabaseRequest('user_activity_logs', {
      method: 'GET',
      query: 'select=*&order=created_at.desc&limit=200',
    });
    return res.json({ logs: rows || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * Ghi nhận hoạt động của thành viên bên User lên Supabase
 */
async function createUserActivityLog(req, res) {
  const {
    username,
    display_name,
    role_id,
    role_title,
    category,
    category_label,
    action_detail,
    amount_change,
  } = req.body || {};

  if (!username || !category || !action_detail) {
    return res.status(400).json({ error: 'Thiếu thông tin hoạt động của thành viên' });
  }

  try {
    const created = await supabaseRequest('user_activity_logs', {
      method: 'POST',
      body: {
        username,
        display_name: display_name || username,
        role_id: role_id || 'khach-quan',
        role_title: role_title || 'Khách Quan Ghé Thăm',
        category,
        category_label: category_label || category,
        action_detail,
        amount_change: amount_change || '',
      },
    });
    const logItem = Array.isArray(created) ? created[0] : created;
    return res.status(201).json({ log: logItem });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * Xóa toàn bộ lịch sử làm sạch data (CHỈ QUẢN TRỊ VIÊN mới có quyền thực hiện)
 */
async function clearAllActivityLogs(req, res) {
  const { actor_role, actor_username, target = 'all' } = req.body || {};
  const isQuanTriVien =
    actor_role === 'quan-tri-vien' ||
    String(actor_username || '').trim().toLowerCase() === 'quản trị viên';

  if (!isQuanTriVien) {
    return res.status(403).json({
      error: 'Chỉ có Quản Trị Viên mới có quyền xóa toàn bộ lịch sử làm sạch dữ liệu.',
    });
  }

  if (getDbStatus() !== 'connected') {
    return res.status(503).json({ error: 'Hệ thống lưu trữ Supabase chưa sẵn sàng kết nối' });
  }

  try {
    if (target === 'admin' || target === 'all') {
      await supabaseRequest('admin_activity_logs', {
        method: 'DELETE',
        query: 'id=not.is.null',
      });
    }
    if (target === 'user' || target === 'all') {
      await supabaseRequest('user_activity_logs', {
        method: 'DELETE',
        query: 'id=not.is.null',
      });
    }
    return res.json({ cleared: true, target });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  login,
  listProfiles,
  createProfile,
  deleteProfile,
  listActivityLogs,
  createActivityLog,
  listUserActivityLogs,
  createUserActivityLog,
  clearAllActivityLogs,
};
