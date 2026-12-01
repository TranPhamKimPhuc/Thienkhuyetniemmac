const jwt = require('jsonwebtoken');
const { pgQuery } = require('../config/db');
const { ADMIN_ROLES, NON_PAYING_ROLES, getEffectiveRoleId } = require('../config/economy');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'thien_khuyet_dev_secret_key_change_in_prod';
}

function signAuthToken(profile) {
  return jwt.sign(
    {
      sub: profile.id,
      username: profile.username,
      role: profile.role,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/**
 * Xác thực JWT từ header Authorization: Bearer <token>
 * Luôn tải lại hồ sơ mới nhất từ DB để quyền hạn (gia tộc, gia chủ, chức vụ) luôn chính xác theo thời gian thực.
 */
async function requireAuth(req, res, next) {
  try {
    const authHeader = String(req.headers.authorization || '');
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để thực hiện thao tác này.' });
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch {
      return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.' });
    }

    const result = await pgQuery(
      `SELECT p.id, p.username, p.display_name, p.role, p.rank_title, p.residence,
              p.courtesy_name, p.age_years, p.user_quote, p.avatar_url, p.cover_url,
              p.circle_images, p.bio, p.silver_balance, p.gold_balance,
              p.clan_id, p.is_clan_head, p.created_at,
              c.name AS clan_name, c.is_royal AS clan_is_royal
       FROM public.profiles p
       LEFT JOIN public.clans c ON c.id = p.clan_id
       WHERE p.id = $1`,
      [payload.sub]
    );

    if (!result.rows || result.rows.length === 0) {
      return res.status(401).json({ error: 'Tài khoản không tồn tại hoặc đã bị thu hồi.' });
    }

    const user = result.rows[0];
    user.silver_balance = Number(user.silver_balance) || 0;
    user.gold_balance = Number(user.gold_balance) || 0;
    user.is_clan_head = Boolean(user.is_clan_head);
    user.effectiveRole = getEffectiveRoleId(user);
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
    return res.status(403).json({
      error: 'Chỉ Quản Trị Viên hoặc Kiểm Duyệt Viên mới có quyền thực hiện thao tác này.',
    });
  }
  return next();
}

function requireSuperAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'quan-tri-vien') {
    return res.status(403).json({
      error: 'Chỉ Quản Trị Viên mới có quyền thực hiện thao tác này.',
    });
  }
  return next();
}

function requireActiveCitizen(req, res, next) {
  if (!req.user || NON_PAYING_ROLES.has(req.user.role) || NON_PAYING_ROLES.has(req.user.effectiveRole)) {
    return res.status(403).json({
      error: 'Tài khoản khách hoặc quản trị viên không thể thực hiện giao dịch công dân này.',
    });
  }
  return next();
}

module.exports = {
  signAuthToken,
  verifyAuthToken,
  requireAuth,
  requireAdmin,
  requireSuperAdmin,
  requireActiveCitizen,
};
