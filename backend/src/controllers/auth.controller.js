const { pgQuery, withTransaction, supabaseRequest, getDbStatus } = require('../config/db');
const { loadEconomyConfig, getRoleRuleFromConfig, ADMIN_ROLES } = require('../config/economy');
const { signAuthToken } = require('../middlewares/auth.middleware');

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

const ALLOWED_USER_ROLES = new Set([
  'hoang-de',
  'hoang-that',
  'quan-trieu-dinh',
  'the-gia',
  'the-gia-quan-lai',
  'nguoi-dan',
  'khach-quan',
]);

function isRoleCompatibleWithLoginCard(profileRole, cardRoleId) {
  if (!cardRoleId) return true;
  if (profileRole === cardRoleId) return true;
  if (cardRoleId === 'hoang-that') {
    return profileRole === 'hoang-that' || profileRole === 'hoang-de';
  }
  if (cardRoleId === 'the-gia') {
    return profileRole === 'the-gia' || profileRole === 'the-gia-quan-lai';
  }
  if (cardRoleId === 'quan-trieu-dinh') {
    return profileRole === 'quan-trieu-dinh' || profileRole === 'the-gia-quan-lai';
  }
  return false;
}

/**
 * Đăng nhập xác thực từ bảng profiles trên Postgres/Supabase & cấp JWT token
 */
async function login(req, res) {
  const { username, password, role_id } = req.body || {};
  const rawUser = String(username || '').trim();
  const lowerUser = rawUser.toLowerCase();
  const cleanPass = String(password || '').trim();

  if (!rawUser || !cleanPass) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Danh Hiệu / Tài Khoản và Mật Khẩu Ấn Tín' });
  }

  const matchedAdmin = FIXED_ADMIN_ACCOUNTS.find(
    (acc) => acc.username.toLowerCase() === lowerUser || acc.aliases.includes(lowerUser)
  );
  const targetUsername = matchedAdmin ? matchedAdmin.username : rawUser;

  try {
    const resDb = await pgQuery(
      `SELECT p.*, c.name AS clan_name, c.is_royal AS clan_is_royal
       FROM public.profiles p
       LEFT JOIN public.clans c ON c.id = p.clan_id
       WHERE lower(p.username) = lower($1)
       LIMIT 1`,
      [targetUsername]
    );

    if (resDb.rows && resDb.rows.length > 0) {
      const user = resDb.rows[0];
      if (!isRoleCompatibleWithLoginCard(user.role, role_id)) {
        return res.status(401).json({
          error: `Tài khoản "${user.username}" không thuộc thẻ thân phận đã chọn`,
        });
      }
      if (String(user.password_hash || '') !== cleanPass) {
        return res.status(401).json({ error: 'Mật khẩu ấn tín không chính xác' });
      }

      const { password_hash, ...safeProfile } = user;
      safeProfile.silver_balance = Number(safeProfile.silver_balance) || 0;
      safeProfile.gold_balance = Number(safeProfile.gold_balance) || 0;
      safeProfile.is_clan_head = Boolean(safeProfile.is_clan_head);
      const token = signAuthToken(safeProfile);

      return res.json({
        source: 'postgres',
        token,
        profile: safeProfile,
      });
    }
  } catch (err) {
    console.warn('[Auth Login] Lỗi truy vấn Postgres:', err.message);
  }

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
      token: null,
      profile: safeAdmin,
    });
  }

  return res.status(401).json({
    error: 'Tài khoản chưa được trang Quản Trị (Admin) cấp phát hoặc không thuộc thân phận này',
  });
}

async function getMe(req, res) {
  return res.json({ profile: req.user });
}

/**
 * Lấy danh sách tài khoản thành viên cho trang Admin (kèm thông tin gia tộc & gia chủ)
 */
async function listProfiles(req, res) {
  try {
    const result = await pgQuery(
      `SELECT p.id, p.username, p.password_hash, p.display_name, p.role, p.rank_title,
              p.residence, p.avatar_url, p.bio, p.silver_balance, p.gold_balance,
              p.clan_id, p.is_clan_head, p.created_at,
              c.name AS clan_name, c.is_royal AS clan_is_royal
       FROM public.profiles p
       LEFT JOIN public.clans c ON c.id = p.clan_id
       WHERE p.role NOT IN ('quan-tri-vien', 'kiem-duyet-vien')
       ORDER BY p.created_at DESC`
    );
    const profiles = (result.rows || []).map((row) => ({
      ...row,
      silver_balance: Number(row.silver_balance) || 0,
      gold_balance: Number(row.gold_balance) || 0,
      is_clan_head: Boolean(row.is_clan_head),
    }));
    return res.json({ profiles });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * API dành cho trang Admin cấp phát tài khoản mới (hỗ trợ gán gia tộc & đánh dấu gia chủ trong transaction)
 */
async function createProfile(req, res) {
  const {
    username,
    password,
    display_name,
    role,
    rank_title,
    residence,
    bio,
    clan_id,
    is_clan_head,
    replace_existing_head,
  } = req.body || {};

  const cleanUser = String(username || '').trim();
  const cleanPass = String(password || '').trim();
  const cleanRole = String(role || '').trim();
  const cleanClanId = clan_id ? String(clan_id).trim() : null;
  const wantsHead = Boolean(is_clan_head);
  const allowReplaceHead = Boolean(replace_existing_head);

  if (!cleanUser || !cleanPass || !cleanRole) {
    return res.status(400).json({
      error: 'Vui lòng cung cấp đầy đủ tài khoản (username), mật khẩu (password) và thân phận (role)',
    });
  }

  if (!ALLOWED_USER_ROLES.has(cleanRole)) {
    return res.status(400).json({
      error: `Thân phận "${cleanRole}" không hợp lệ để cấp cho thành viên.`,
    });
  }

  if (wantsHead && !cleanClanId) {
    return res.status(400).json({
      error: 'Không thể đánh dấu là Gia Chủ khi tài khoản không thuộc thế gia nào.',
    });
  }

  if (cleanRole === 'khach-quan' && (cleanClanId || wantsHead)) {
    return res.status(400).json({
      error: 'Khách quan ghé thăm không thể thuộc thế gia hoặc làm gia chủ.',
    });
  }

  try {
    const createdProfile = await withTransaction(async (client) => {
      const dupRes = await client.query(
        'SELECT id FROM public.profiles WHERE lower(username) = lower($1) LIMIT 1',
        [cleanUser]
      );
      if (dupRes.rows.length > 0) {
        const err = new Error(`Tên đăng nhập "${cleanUser}" đã tồn tại trên hệ thống.`);
        err.statusCode = 409;
        throw err;
      }

      let clanRow = null;
      let previousHead = null;
      if (cleanClanId) {
        const clanRes = await client.query(
          'SELECT * FROM public.clans WHERE id = $1 AND is_active = true FOR UPDATE',
          [cleanClanId]
        );
        if (clanRes.rows.length === 0) {
          const err = new Error(`Thế gia "${cleanClanId}" không tồn tại hoặc đã ngừng hoạt động.`);
          err.statusCode = 400;
          throw err;
        }
        clanRow = clanRes.rows[0];

        if (wantsHead && clanRow.head_profile_id) {
          const prevRes = await client.query(
            'SELECT id, username, display_name FROM public.profiles WHERE id = $1 FOR UPDATE',
            [clanRow.head_profile_id]
          );
          previousHead = prevRes.rows[0] || null;
          if (previousHead && !allowReplaceHead) {
            const err = new Error(
              `${clanRow.name} đã có gia chủ là "${previousHead.display_name || previousHead.username}" (@${previousHead.username}). Mỗi gia chỉ có đúng một gia chủ tại một thời điểm — hãy bỏ chọn Gia Chủ hoặc bật chuyển đổi Gia Chủ.`
            );
            err.statusCode = 409;
            throw err;
          }
          await client.query(
            'UPDATE public.profiles SET is_clan_head = false WHERE clan_id = $1 AND is_clan_head = true',
            [cleanClanId]
          );
        }
      }

      const economyConfig = await loadEconomyConfig(client);
      const roleRule = getRoleRuleFromConfig(economyConfig, { role: cleanRole, rank_title });
      const initialSilver = Math.max(0, Number(roleRule?.initialSilver) || 0);

      const insRes = await client.query(
        `INSERT INTO public.profiles (
          username, password_hash, display_name, role, rank_title, residence, bio,
          silver_balance, gold_balance, clan_id, is_clan_head
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0, $9, $10)
        RETURNING id, username, password_hash, display_name, role, rank_title, residence, bio,
                  silver_balance, gold_balance, clan_id, is_clan_head, created_at`,
        [
          cleanUser,
          cleanPass,
          String(display_name || '').trim() || cleanUser,
          cleanRole,
          String(rank_title || '').trim(),
          String(residence || '').trim(),
          String(bio || '').trim(),
          initialSilver,
          cleanClanId,
          wantsHead,
        ]
      );
      const newProfile = insRes.rows[0];

      if (clanRow && wantsHead) {
        await client.query('UPDATE public.clans SET head_profile_id = $1 WHERE id = $2', [
          newProfile.id,
          clanRow.id,
        ]);

        await client.query(
          `INSERT INTO public.clan_head_history (
            clan_id, clan_name, previous_head_id, previous_head_username, previous_head_display_name,
            new_head_id, new_head_username, new_head_display_name, changed_by_username, note
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            clanRow.id,
            clanRow.name,
            previousHead ? previousHead.id : null,
            previousHead ? previousHead.username : '',
            previousHead ? previousHead.display_name || previousHead.username : '',
            newProfile.id,
            newProfile.username,
            newProfile.display_name || newProfile.username,
            req.user?.username || 'Quản Trị Viên',
            previousHead
              ? `Bổ nhiệm gia chủ mới khi cấp tài khoản (thay thế @${previousHead.username})`
              : 'Chỉ định gia chủ đầu tiên khi tạo tài khoản',
          ]
        );
      }

      const clanLabel = clanRow ? ` · Thế gia: ${clanRow.name}${wantsHead ? ' (Gia Chủ)' : ''}` : ' · Không thuộc thế gia';
      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user?.username || 'Quản Trị Viên',
          req.user?.role || 'quan-tri-vien',
          req.user?.rank_title || 'Quản Trị Viên',
          'Duyệt / Cấp tài khoản',
          `Cấp tài khoản mới "${newProfile.username}" (${newProfile.display_name}) thuộc thân phận "${roleRule?.title || cleanRole}"${clanLabel} · Khởi tạo: ${initialSilver.toLocaleString()} lượng`,
        ]
      );

      return {
        ...newProfile,
        silver_balance: Number(newProfile.silver_balance) || 0,
        gold_balance: Number(newProfile.gold_balance) || 0,
        is_clan_head: Boolean(newProfile.is_clan_head),
        clan_name: clanRow ? clanRow.name : null,
        clan_is_royal: clanRow ? Boolean(clanRow.is_royal) : false,
      };
    });

    return res.status(201).json({ profile: createdProfile });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Tên đăng nhập đã tồn tại hoặc thế gia đã có gia chủ.' });
    }
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * API dành cho trang Admin xóa tài khoản trên Supabase (dọn dẹp quyền gia chủ nếu cần)
 */
async function deleteProfile(req, res) {
  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ error: 'Thiếu ID tài khoản cần xóa' });
  }

  try {
    const deletedUser = await withTransaction(async (client) => {
      const targetRes = await client.query(
        'SELECT p.*, c.name AS clan_name FROM public.profiles p LEFT JOIN public.clans c ON c.id = p.clan_id WHERE p.id = $1 FOR UPDATE',
        [id]
      );
      if (targetRes.rows.length === 0) {
        const err = new Error('Không tìm thấy tài khoản cần thu hồi.');
        err.statusCode = 404;
        throw err;
      }
      const target = targetRes.rows[0];
      if (ADMIN_ROLES.has(target.role)) {
        const err = new Error('Không thể xóa tài khoản quản trị hệ thống.');
        err.statusCode = 403;
        throw err;
      }

      if (target.clan_id && target.is_clan_head) {
        await client.query(
          'UPDATE public.clans SET head_profile_id = NULL WHERE id = $1 AND head_profile_id = $2',
          [target.clan_id, target.id]
        );
        await client.query(
          `INSERT INTO public.clan_head_history (
            clan_id, clan_name, previous_head_id, previous_head_username, previous_head_display_name,
            new_head_id, new_head_username, new_head_display_name, changed_by_username, note
          ) VALUES ($1, $2, $3, $4, $5, NULL, '', '', $6, $7)`,
          [
            target.clan_id,
            target.clan_name || target.clan_id,
            target.id,
            target.username,
            target.display_name || target.username,
            req.user?.username || 'Quản Trị Viên',
            'Thu hồi tài khoản gia chủ khỏi hệ thống',
          ]
        );
      }

      await client.query('DELETE FROM public.profiles WHERE id = $1', [id]);

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user?.username || 'Quản Trị Viên',
          req.user?.role || 'quan-tri-vien',
          req.user?.rank_title || 'Quản Trị Viên',
          'Duyệt / Cấp tài khoản',
          `Thu hồi ấn tín & xóa tài khoản "${target.username}" (${target.display_name || target.username})`,
        ]
      );

      return target;
    });

    return res.json({ deleted: true, id: deletedUser.id });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

async function listActivityLogs(req, res) {
  try {
    const resDb = await pgQuery(
      'SELECT * FROM public.admin_activity_logs ORDER BY created_at DESC LIMIT 200'
    );
    return res.json({ logs: resDb.rows || [] });
  } catch (err) {
    if (getDbStatus() === 'connected') {
      try {
        const rows = await supabaseRequest('admin_activity_logs', {
          method: 'GET',
          query: 'select=*&order=created_at.desc&limit=200',
        });
        return res.json({ logs: rows || [] });
      } catch (e) {
        return res.status(500).json({ error: e.message });
      }
    }
    return res.status(500).json({ error: err.message });
  }
}

async function createActivityLog(req, res) {
  const { actor_username, actor_role, actor_title, action_type, action_detail } = req.body || {};
  if (!actor_username || !action_type || !action_detail) {
    return res.status(400).json({ error: 'Thiếu thông tin hoạt động cần ghi nhận' });
  }

  try {
    const resDb = await pgQuery(
      `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        actor_username,
        actor_role || 'quan-tri-vien',
        actor_title || actor_username,
        action_type,
        action_detail,
      ]
    );
    return res.status(201).json({ log: resDb.rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function listUserActivityLogs(req, res) {
  try {
    const resDb = await pgQuery(
      'SELECT * FROM public.user_activity_logs ORDER BY created_at DESC LIMIT 200'
    );
    return res.json({ logs: resDb.rows || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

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
    const resDb = await pgQuery(
      `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        username,
        display_name || username,
        role_id || 'khach-quan',
        role_title || 'Khách Quan Ghé Thăm',
        category,
        category_label || category,
        action_detail,
        amount_change || '',
      ]
    );
    return res.status(201).json({ log: resDb.rows[0] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function clearAllActivityLogs(req, res) {
  const { target = 'all' } = req.body || {};
  const isQuanTriVien = req.user && req.user.role === 'quan-tri-vien';

  if (!isQuanTriVien) {
    return res.status(403).json({
      error: 'Chỉ có Quản Trị Viên mới có quyền xóa toàn bộ lịch sử làm sạch dữ liệu.',
    });
  }

  try {
    await withTransaction(async (client) => {
      if (target === 'admin' || target === 'all') {
        await client.query('DELETE FROM public.admin_activity_logs');
      }
      if (target === 'user' || target === 'all') {
        await client.query('DELETE FROM public.user_activity_logs');
      }
    });
    return res.json({ cleared: true, target });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  login,
  getMe,
  listProfiles,
  createProfile,
  deleteProfile,
  listActivityLogs,
  createActivityLog,
  listUserActivityLogs,
  createUserActivityLog,
  clearAllActivityLogs,
  isRoleCompatibleWithLoginCard,
};
