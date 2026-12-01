const { pgQuery, withTransaction } = require('../config/db');
const {
  ADMIN_ROLES,
  NON_PAYING_ROLES,
  loadEconomyConfig,
  parsePositiveInt,
  getEffectiveRoleId,
  getCurrentMonthKey,
} = require('../config/economy');

function formatClanSummary(row) {
  return {
    id: row.id,
    name: row.name,
    is_royal: Boolean(row.is_royal),
    treasury_balance: Number(row.treasury_balance) || 0,
    head_profile_id: row.head_profile_id || null,
    head_username: row.head_username || '',
    head_display_name: row.head_display_name || '',
    member_count: Number(row.member_count) || 0,
    sort_order: Number(row.sort_order) || 0,
    is_active: Boolean(row.is_active),
  };
}

/**
 * Admin: Lấy danh sách toàn bộ thế gia (dạng dữ liệu động, không hard-code số lượng)
 */
async function listClans(req, res) {
  try {
    const resDb = await pgQuery(
      `SELECT c.*,
              h.username AS head_username,
              h.display_name AS head_display_name,
              (SELECT count(*) FROM public.profiles m WHERE m.clan_id = c.id AND m.role NOT IN ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')) AS member_count
       FROM public.clans c
       LEFT JOIN public.profiles h ON h.id = c.head_profile_id
       WHERE c.is_active = true
       ORDER BY c.sort_order ASC, c.name ASC`
    );
    return res.json({ clans: (resDb.rows || []).map(formatClanSummary) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function fetchClanTreasuryPayload(clanId, actor) {
  const isAdmin = ADMIN_ROLES.has(actor.role);
  const [clanRes, membersRes, logsRes, economyConfig] = await Promise.all([
    pgQuery(
      `SELECT c.*,
              h.id AS head_profile_id,
              h.username AS head_username,
              h.display_name AS head_display_name
       FROM public.clans c
       LEFT JOIN public.profiles h ON h.clan_id = c.id AND h.is_clan_head = true
       WHERE c.id = $1 AND c.is_active = true
       LIMIT 1`,
      [clanId]
    ),
    pgQuery(
      `SELECT id, username, display_name, role, rank_title, is_clan_head, clan_id
       FROM public.profiles
       WHERE clan_id = $1
         AND role NOT IN ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')
       ORDER BY is_clan_head DESC, created_at ASC`,
      [clanId]
    ),
    pgQuery(
      `SELECT *
       FROM public.clan_treasury_logs
       WHERE clan_id = $1
       ORDER BY created_at DESC
       LIMIT 200`,
      [clanId]
    ),
    loadEconomyConfig(),
  ]);

  if (clanRes.rows.length === 0) {
    const err = new Error('Không tìm thấy thế gia yêu cầu.');
    err.statusCode = 404;
    throw err;
  }

  const clanRow = clanRes.rows[0];
  const clan = formatClanSummary({
    ...clanRow,
    member_count: membersRes.rows.length,
  });

  const canWithdraw =
    !isAdmin &&
    actor.clan_id === clan.id &&
    Boolean(actor.is_clan_head) &&
    clan.head_profile_id === actor.id;

  const canDeposit =
    !isAdmin &&
    !NON_PAYING_ROLES.has(actor.role) &&
    actor.clan_id === clan.id;

  return {
    hasClan: true,
    readOnly: isAdmin,
    canDeposit,
    canWithdraw,
    clan,
    members: membersRes.rows.map((m) => ({
      ...m,
      is_clan_head: Boolean(m.is_clan_head),
    })),
    logs: logsRes.rows.map((l) => ({
      ...l,
      amount: Number(l.amount) || 0,
      balance_after: Number(l.balance_after) || 0,
    })),
    spendPurposes: economyConfig.clanSpendPurposes,
  };
}

/**
 * User: Xem Tư khố của chính thế gia mình đang thuộc về
 */
async function getMyClanTreasury(req, res) {
  try {
    if (!req.user.clan_id) {
      return res.json({
        hasClan: false,
        readOnly: true,
        canDeposit: false,
        canWithdraw: false,
        clan: null,
        members: [],
        logs: [],
        spendPurposes: [],
      });
    }
    const payload = await fetchClanTreasuryPayload(req.user.clan_id, req.user);
    return res.json(payload);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Xem Tư khố của một gia tộc cụ thể:
 * - Admin: xem (chỉ đọc) mọi gia
 * - Thành viên: CHỈ xem được đúng gia tộc của mình (403 nếu cố truy cập gia khác)
 */
async function getClanTreasury(req, res) {
  const { clanId } = req.params;
  const isAdmin = ADMIN_ROLES.has(req.user.role);

  if (!isAdmin) {
    if (NON_PAYING_ROLES.has(req.user.role) || req.user.clan_id !== clanId) {
      return res.status(403).json({
        error: 'Bạn không thuộc thế gia này, không có quyền xem hoặc thao tác Tư khố của gia khác.',
      });
    }
  }

  try {
    const payload = await fetchClanTreasuryPayload(clanId, req.user);
    return res.json(payload);
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Nộp tiền vào Tư khố (thành viên đúng gia đó & gia chủ đều nộp được)
 */
async function depositToClanTreasury(req, res) {
  const { clanId } = req.params;
  const amount = parsePositiveInt(req.body?.amount);
  const note = String(req.body?.note || '').trim();

  if (ADMIN_ROLES.has(req.user.role) || NON_PAYING_ROLES.has(req.user.role)) {
    return res.status(403).json({
      error: 'Tài khoản quản trị hoặc khách quan không thể tự nộp tiền vào Tư khố thế gia.',
    });
  }

  if (!req.user.clan_id || req.user.clan_id !== clanId) {
    return res.status(403).json({
      error: 'Bạn không thuộc thế gia này, không thể nộp tiền vào Tư khố của gia khác.',
    });
  }

  if (!amount) {
    return res.status(400).json({
      error: 'Số lượng ngân lượng nộp vào Tư khố phải là số nguyên dương lớn hơn 0.',
    });
  }

  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      // Khóa theo thứ tự nhất quán: clans trước, profiles sau để chống deadlock
      const clanRes = await client.query(
        'SELECT * FROM public.clans WHERE id = $1 AND is_active = true FOR UPDATE',
        [clanId]
      );
      if (clanRes.rows.length === 0) {
        const err = new Error('Không tìm thấy thế gia này.');
        err.statusCode = 404;
        throw err;
      }
      const clan = clanRes.rows[0];

      const actorRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = $1 FOR UPDATE',
        [req.user.id]
      );
      const actor = actorRes.rows[0];
      if (!actor || actor.clan_id !== clanId || NON_PAYING_ROLES.has(actor.role)) {
        const err = new Error('Bạn không thuộc thế gia này, không thể nộp tiền vào Tư khố.');
        err.statusCode = 403;
        throw err;
      }

      const actorSilver = Number(actor.silver_balance) || 0;
      if (actorSilver < amount) {
        const err = new Error(
          `Số dư cá nhân (${actorSilver.toLocaleString()} lượng) không đủ để nộp ${amount.toLocaleString()} lượng vào Tư khố ${clan.name}.`
        );
        err.statusCode = 400;
        throw err;
      }

      const nextActorSilver = actorSilver - amount;
      const nextClanBalance = (Number(clan.treasury_balance) || 0) + amount;

      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextActorSilver,
        actor.id,
      ]);
      await client.query('UPDATE public.clans SET treasury_balance = $1 WHERE id = $2', [
        nextClanBalance,
        clan.id,
      ]);

      const logRes = await client.query(
        `INSERT INTO public.clan_treasury_logs (
          clan_id, action_type, spend_purpose, actor_profile_id, actor_username, actor_display_name,
          target_profile_id, target_username, target_display_name, amount, balance_after, note
        ) VALUES ($1, 'deposit', NULL, $2, $3, $4, NULL, '', '', $5, $6, $7)
        RETURNING *`,
        [
          clan.id,
          actor.id,
          actor.username,
          actor.display_name || actor.username,
          amount,
          nextClanBalance,
          note || `Nộp ngân lượng vào Tư khố ${clan.name}`,
        ]
      );

      const effRole = getEffectiveRoleId(actor);
      const roleRule = economyConfig.roleFinancialRules[effRole] || {};
      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, $3, $4, 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $5, $6)`,
        [
          actor.username,
          actor.display_name || actor.username,
          effRole,
          roleRule.title || actor.role,
          `[Tư Khố ${clan.name}] ${actor.display_name || actor.username} nộp +${amount.toLocaleString()} lượng vào Tư khố gia tộc (Số dư Tư khố: ${nextClanBalance.toLocaleString()} lượng)${note ? `. Ghi chú: ${note}` : ''}`,
          `-${amount.toLocaleString()} Lượng`,
        ]
      );

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, 'clan_deposit', $4, $5, $6, $7)`,
        [
          actor.id,
          actor.username,
          effRole,
          -amount,
          nextActorSilver,
          monthKey,
          `Nộp Tư khố ${clan.name}${note ? `: ${note}` : ''}`,
        ]
      );

      return {
        newSilverBalance: nextActorSilver,
        newClanBalance: nextClanBalance,
        log: logRes.rows[0],
      };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Rút tiền từ Tư khố:
 * - CHỈ GIA CHỦ của đúng gia tộc đó được rút
 * - Chỉ chi cho 2 mục đích: 'tra_gia_no' hoặc 'cap_con_cai'
 * - Đối tượng nhận PHẢI thuộc đúng gia tộc đó (không được tự rút cho chính gia chủ)
 * - Không cho rút quá số dư
 */
async function withdrawFromClanTreasury(req, res) {
  const { clanId } = req.params;
  const amount = parsePositiveInt(req.body?.amount);
  const spendPurpose = String(req.body?.spend_purpose || '').trim();
  const targetProfileId = String(req.body?.target_profile_id || '').trim();
  const note = String(req.body?.note || '').trim();

  if (ADMIN_ROLES.has(req.user.role) || NON_PAYING_ROLES.has(req.user.role)) {
    return res.status(403).json({
      error: 'Chỉ Gia Chủ của thế gia mới được quyền rút tiền khỏi Tư khố.',
    });
  }

  if (!req.user.clan_id || req.user.clan_id !== clanId) {
    return res.status(403).json({
      error: 'Bạn không thuộc thế gia này, không thể thao tác Tư khố của gia khác.',
    });
  }

  if (!req.user.is_clan_head) {
    return res.status(403).json({
      error: 'Chỉ Gia Chủ mới có quyền rút và chi tiêu tiền từ Tư khố.',
    });
  }

  if (!amount) {
    return res.status(400).json({
      error: 'Số lượng rút khỏi Tư khố phải là số nguyên dương lớn hơn 0.',
    });
  }

  if (!targetProfileId) {
    return res.status(400).json({
      error: 'Vui lòng chọn đối tượng nhận tiền trong gia tộc.',
    });
  }

  if (targetProfileId === req.user.id) {
    return res.status(400).json({
      error: 'Gia chủ không thể tự nhận tiền chi từ Tư khố cho chính mình; tiền Tư khố chỉ dùng để trả gia nô hoặc cấp cho con cái trong gia.',
    });
  }

  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const validPurpose = economyConfig.clanSpendPurposes.find((p) => p.id === spendPurpose);
      if (!validPurpose) {
        const err = new Error(
          'Mục đích chi Tư khố không hợp lệ. Chỉ được chi để trả gia nô trong gia đình hoặc cấp cho con cái thế gia.'
        );
        err.statusCode = 400;
        throw err;
      }

      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      // Khóa clans trước, rồi khóa 2 profiles theo thứ tự UUID tăng dần để tránh deadlock
      const clanRes = await client.query(
        'SELECT * FROM public.clans WHERE id = $1 AND is_active = true FOR UPDATE',
        [clanId]
      );
      if (clanRes.rows.length === 0) {
        const err = new Error('Không tìm thấy thế gia này.');
        err.statusCode = 404;
        throw err;
      }
      const clan = clanRes.rows[0];

      const lockedIds = [req.user.id, targetProfileId].sort();
      const profRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE',
        [lockedIds]
      );

      const actor = profRes.rows.find((r) => r.id === req.user.id);
      const target = profRes.rows.find((r) => r.id === targetProfileId);

      if (!actor || actor.clan_id !== clanId || !actor.is_clan_head || clan.head_profile_id !== actor.id) {
        const err = new Error('Chỉ Gia Chủ đương nhiệm của thế gia này mới có quyền rút tiền khỏi Tư khố.');
        err.statusCode = 403;
        throw err;
      }

      if (!target) {
        const err = new Error('Không tìm thấy tài khoản đối tượng nhận tiền.');
        err.statusCode = 404;
        throw err;
      }

      if (target.clan_id !== clanId || NON_PAYING_ROLES.has(target.role)) {
        const err = new Error(
          `Đối tượng nhận "${target.display_name || target.username}" không thuộc ${clan.name}. Tiền Tư khố chỉ được chi cho người thuộc đúng gia tộc.`
        );
        err.statusCode = 403;
        throw err;
      }

      const curClanBalance = Number(clan.treasury_balance) || 0;
      if (curClanBalance < amount) {
        const err = new Error(
          `Số dư Tư khố ${clan.name} hiện chỉ còn ${curClanBalance.toLocaleString()} lượng, không đủ để rút ${amount.toLocaleString()} lượng.`
        );
        err.statusCode = 400;
        throw err;
      }

      const nextClanBalance = curClanBalance - amount;
      const nextTargetSilver = (Number(target.silver_balance) || 0) + amount;

      await client.query('UPDATE public.clans SET treasury_balance = $1 WHERE id = $2', [
        nextClanBalance,
        clan.id,
      ]);
      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextTargetSilver,
        target.id,
      ]);

      const logRes = await client.query(
        `INSERT INTO public.clan_treasury_logs (
          clan_id, action_type, spend_purpose, actor_profile_id, actor_username, actor_display_name,
          target_profile_id, target_username, target_display_name, amount, balance_after, note
        ) VALUES ($1, 'withdraw', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *`,
        [
          clan.id,
          validPurpose.id,
          actor.id,
          actor.username,
          actor.display_name || actor.username,
          target.id,
          target.username,
          target.display_name || target.username,
          amount,
          nextClanBalance,
          note || validPurpose.label,
        ]
      );

      const targetEffRole = getEffectiveRoleId(target);
      const targetRule = economyConfig.roleFinancialRules[targetEffRole] || {};
      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, $3, $4, 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $5, $6)`,
        [
          target.username,
          target.display_name || target.username,
          targetEffRole,
          targetRule.title || target.role,
          `[Tư Khố ${clan.name} · ${validPurpose.label}] Gia chủ "${actor.display_name || actor.username}" chi +${amount.toLocaleString()} lượng cho "${target.display_name || target.username}" (@${target.username}). Số dư Tư khố còn: ${nextClanBalance.toLocaleString()} lượng${note ? `. Ghi chú: ${note}` : ''}`,
          `+${amount.toLocaleString()} Lượng`,
        ]
      );

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, 'clan_withdraw_receive', $4, $5, $6, $7)`,
        [
          target.id,
          target.username,
          targetEffRole,
          amount,
          nextTargetSilver,
          monthKey,
          `Nhận chi Tư khố ${clan.name} (${validPurpose.label}) từ @${actor.username}${note ? `: ${note}` : ''}`,
        ]
      );

      return {
        newClanBalance: nextClanBalance,
        targetNewSilverBalance: nextTargetSilver,
        log: logRes.rows[0],
      };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Admin: Đổi Gia Chủ cho một Thế Gia (đảm bảo chỉ 1 gia chủ/gia và ghi lịch sử đổi)
 */
async function changeClanHead(req, res) {
  const { clanId } = req.params;
  const newHeadId = String(req.body?.new_head_profile_id || '').trim();
  const note = String(req.body?.note || '').trim();

  if (!newHeadId) {
    return res.status(400).json({ error: 'Vui lòng chọn thành viên làm Gia Chủ mới.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const clanRes = await client.query(
        'SELECT * FROM public.clans WHERE id = $1 AND is_active = true FOR UPDATE',
        [clanId]
      );
      if (clanRes.rows.length === 0) {
        const err = new Error('Không tìm thấy thế gia này.');
        err.statusCode = 404;
        throw err;
      }
      const clan = clanRes.rows[0];

      const targetRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = $1 FOR UPDATE',
        [newHeadId]
      );
      if (targetRes.rows.length === 0) {
        const err = new Error('Không tìm thấy tài khoản thành viên được chọn.');
        err.statusCode = 404;
        throw err;
      }
      const newHead = targetRes.rows[0];

      if (ADMIN_ROLES.has(newHead.role) || newHead.role === 'khach-quan') {
        const err = new Error('Tài khoản quản trị hoặc khách quan không thể làm Gia Chủ thế gia.');
        err.statusCode = 400;
        throw err;
      }

      if (newHead.clan_id !== clanId) {
        const err = new Error(
          `Tài khoản "${newHead.display_name || newHead.username}" hiện không thuộc ${clan.name}. Hãy gán tài khoản vào ${clan.name} trước khi bổ nhiệm Gia Chủ.`
        );
        err.statusCode = 400;
        throw err;
      }

      if (clan.head_profile_id === newHead.id && newHead.is_clan_head) {
        const err = new Error(`"${newHead.display_name || newHead.username}" hiện đã là Gia Chủ của ${clan.name}.`);
        err.statusCode = 400;
        throw err;
      }

      let previousHead = null;
      if (clan.head_profile_id && clan.head_profile_id !== newHead.id) {
        const prevRes = await client.query(
          'SELECT id, username, display_name FROM public.profiles WHERE id = $1 FOR UPDATE',
          [clan.head_profile_id]
        );
        previousHead = prevRes.rows[0] || null;
      }

      await client.query(
        'UPDATE public.profiles SET is_clan_head = false WHERE clan_id = $1 AND is_clan_head = true',
        [clanId]
      );
      await client.query('UPDATE public.profiles SET is_clan_head = true WHERE id = $1', [newHead.id]);
      await client.query('UPDATE public.clans SET head_profile_id = $1 WHERE id = $2', [
        newHead.id,
        clanId,
      ]);

      const histRes = await client.query(
        `INSERT INTO public.clan_head_history (
          clan_id, clan_name, previous_head_id, previous_head_username, previous_head_display_name,
          new_head_id, new_head_username, new_head_display_name, changed_by_username, note
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
          clan.id,
          clan.name,
          previousHead ? previousHead.id : null,
          previousHead ? previousHead.username : '',
          previousHead ? previousHead.display_name || previousHead.username : '',
          newHead.id,
          newHead.username,
          newHead.display_name || newHead.username,
          req.user.username,
          note || 'Admin thay đổi Gia Chủ thế gia',
        ]
      );

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, $3, 'Duyệt / Cấp tài khoản', $4)`,
        [
          req.user.username,
          req.user.role,
          req.user.rank_title || 'Quản Trị Viên',
          `Đổi Gia Chủ ${clan.name}: ${previousHead ? `@${previousHead.username} → ` : ''
          }@${newHead.username} (${newHead.display_name || newHead.username})${note ? `. Ghi chú: ${note}` : ''}`,
        ]
      );

      return { history: histRes.rows[0] };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Admin: Gán / Chuyển thế gia cho một tài khoản thành viên đã có
 */
async function assignMemberClan(req, res) {
  const profileId = String(req.body?.profile_id || '').trim();
  const clanId = req.body?.clan_id ? String(req.body.clan_id).trim() : null;
  const note = String(req.body?.note || '').trim();

  if (!profileId) {
    return res.status(400).json({ error: 'Thiếu ID tài khoản thành viên.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const profRes = await client.query(
        `SELECT p.*, c.name AS old_clan_name
         FROM public.profiles p
         LEFT JOIN public.clans c ON c.id = p.clan_id
         WHERE p.id = $1 FOR UPDATE`,
        [profileId]
      );
      if (profRes.rows.length === 0) {
        const err = new Error('Không tìm thấy tài khoản thành viên.');
        err.statusCode = 404;
        throw err;
      }
      const member = profRes.rows[0];
      if (ADMIN_ROLES.has(member.role) || member.role === 'khach-quan') {
        const err = new Error('Tài khoản quản trị hoặc khách quan không thể gán vào thế gia.');
        err.statusCode = 400;
        throw err;
      }

      let targetClan = null;
      if (clanId) {
        const cRes = await client.query(
          'SELECT * FROM public.clans WHERE id = $1 AND is_active = true FOR UPDATE',
          [clanId]
        );
        if (cRes.rows.length === 0) {
          const err = new Error('Thế gia được chọn không tồn tại.');
          err.statusCode = 400;
          throw err;
        }
        targetClan = cRes.rows[0];
      }

      if (member.clan_id && member.clan_id !== clanId && member.is_clan_head) {
        await client.query(
          'UPDATE public.clans SET head_profile_id = NULL WHERE id = $1 AND head_profile_id = $2',
          [member.clan_id, member.id]
        );
        await client.query(
          `INSERT INTO public.clan_head_history (
            clan_id, clan_name, previous_head_id, previous_head_username, previous_head_display_name,
            new_head_id, new_head_username, new_head_display_name, changed_by_username, note
          ) VALUES ($1, $2, $3, $4, $5, NULL, '', '', $6, $7)`,
          [
            member.clan_id,
            member.old_clan_name || member.clan_id,
            member.id,
            member.username,
            member.display_name || member.username,
            req.user.username,
            `Chuyển gia chủ @${member.username} sang ${targetClan ? targetClan.name : 'Không thuộc thế gia'}`,
          ]
        );
      }

      const nextIsHead = member.clan_id === clanId ? Boolean(member.is_clan_head) : false;
      await client.query(
        'UPDATE public.profiles SET clan_id = $1, is_clan_head = $2 WHERE id = $3',
        [clanId, nextIsHead, member.id]
      );

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, $3, 'Duyệt / Cấp tài khoản', $4)`,
        [
          req.user.username,
          req.user.role,
          req.user.rank_title || 'Quản Trị Viên',
          `Cập nhật thế gia cho @${member.username}: ${member.old_clan_name || 'Không thuộc thế gia'} → ${targetClan ? targetClan.name : 'Không thuộc thế gia'
          }${note ? ` (${note})` : ''}`,
        ]
      );

      return {
        profile_id: member.id,
        clan_id: clanId,
        clan_name: targetClan ? targetClan.name : null,
        is_clan_head: nextIsHead,
      };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Admin: Xem lịch sử thay đổi gia chủ của mọi gia
 */
async function listClanHeadHistory(req, res) {
  const clanId = req.query?.clan_id ? String(req.query.clan_id).trim() : null;
  try {
    const resDb = clanId
      ? await pgQuery(
        'SELECT * FROM public.clan_head_history WHERE clan_id = $1 ORDER BY created_at DESC LIMIT 200',
        [clanId]
      )
      : await pgQuery('SELECT * FROM public.clan_head_history ORDER BY created_at DESC LIMIT 200');
    return res.json({ history: resDb.rows || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * Admin (chỉ đọc): Xem lịch sử Tư khố của mọi gia để kiểm tra
 */
async function listAllClanTreasuryLogs(req, res) {
  const clanId = req.query?.clan_id ? String(req.query.clan_id).trim() : null;
  try {
    const resDb = clanId
      ? await pgQuery(
        `SELECT l.*, c.name AS clan_name
           FROM public.clan_treasury_logs l
           JOIN public.clans c ON c.id = l.clan_id
           WHERE l.clan_id = $1
           ORDER BY l.created_at DESC
           LIMIT 300`,
        [clanId]
      )
      : await pgQuery(
        `SELECT l.*, c.name AS clan_name
           FROM public.clan_treasury_logs l
           JOIN public.clans c ON c.id = l.clan_id
           ORDER BY l.created_at DESC
           LIMIT 300`
      );

    return res.json({
      readOnly: true,
      logs: (resDb.rows || []).map((l) => ({
        ...l,
        amount: Number(l.amount) || 0,
        balance_after: Number(l.balance_after) || 0,
      })),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  listClans,
  getMyClanTreasury,
  getClanTreasury,
  depositToClanTreasury,
  withdrawFromClanTreasury,
  changeClanHead,
  assignMemberClan,
  listClanHeadHistory,
  listAllClanTreasuryLogs,
};
