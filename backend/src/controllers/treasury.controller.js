const { pgQuery, withTransaction } = require('../config/db');
const {
  TAX_VAULT_ACCOUNT_USERNAME,
  CATEGORY_DON_RUT,
  ADMIN_ROLES,
  NON_PAYING_ROLES,
  isEmperorProfile,
  getEffectiveRoleId,
  getCurrentMonthKey,
  getPreviousMonthKey,
  getDayOfMonthInTimezone,
  computeTaxMultiplier,
  isWithinTaxOpenWindow,
  parsePositiveInt,
  loadEconomyConfig,
  getRoleRuleFromConfig,
} = require('../config/economy');

function getRoleDisplayTitle(config, profile) {
  const rule = getRoleRuleFromConfig(config, profile);
  return rule?.title || profile?.role || 'Thần Dân';
}

async function resolveCurrentTaxState(client, profile, economyConfig, monthKey) {
  const exec = client ? client.query.bind(client) : pgQuery;
  const effRole = getEffectiveRoleId(profile);
  const roleRule = getRoleRuleFromConfig(economyConfig, profile);
  const baseTax = Math.max(0, Number(roleRule?.taxAmount) || 0);

  const curRes = await exec(
    'SELECT * FROM public.tax_records WHERE profile_id = $1 AND month_key = $2',
    [profile.id, monthKey]
  );

  if (curRes.rows.length > 0) {
    const rec = curRes.rows[0];
    const multiplier = computeTaxMultiplier(rec.overdue_count, economyConfig.taxPenaltyRules);
    return {
      monthKey,
      status: rec.status,
      overdueCount: Number(rec.overdue_count) || 0,
      isOverdue: (Number(rec.overdue_count) || 0) > 0 && rec.status !== 'paid',
      multiplier,
      baseTax,
      currentDueTax: baseTax * multiplier,
      paidAmount: Number(rec.paid_amount) || 0,
      paidAt: rec.paid_at,
    };
  }

  // Kiểm tra kỳ trước: nếu có bản ghi kỳ trước mà chưa nộp -> kỳ này tự nhân hệ số phạt
  const prevMonthKey = getPreviousMonthKey(monthKey);
  let overdueCount = 0;
  if (prevMonthKey) {
    const prevRes = await exec(
      'SELECT status, overdue_count FROM public.tax_records WHERE profile_id = $1 AND month_key = $2',
      [profile.id, prevMonthKey]
    );
    if (prevRes.rows.length > 0 && prevRes.rows[0].status !== 'paid') {
      const prevOverdue = Number(prevRes.rows[0].overdue_count) || 0;
      overdueCount = prevOverdue >= 3 ? 3 : prevOverdue + 1;
    }
  }

  const multiplier = computeTaxMultiplier(overdueCount, economyConfig.taxPenaltyRules);
  return {
    monthKey,
    status: 'unpaid',
    overdueCount,
    isOverdue: overdueCount > 0,
    multiplier,
    baseTax,
    currentDueTax: baseTax * multiplier,
    paidAmount: 0,
    paidAt: null,
  };
}

async function getConfig(req, res) {
  try {
    const economyConfig = await loadEconomyConfig();
    const tz = economyConfig.taxPenaltyRules.timezone || 'Asia/Ho_Chi_Minh';
    return res.json({
      ...economyConfig,
      currentMonthKey: getCurrentMonthKey(tz),
      dayOfMonth: getDayOfMonthInTimezone(tz),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function getUserOverview(req, res) {
  try {
    const economyConfig = await loadEconomyConfig();
    const tz = economyConfig.taxPenaltyRules.timezone || 'Asia/Ho_Chi_Minh';
    const monthKey = getCurrentMonthKey(tz);
    const dayOfMonth = getDayOfMonthInTimezone(tz);
    const isEmperor = isEmperorProfile(req.user);

    const [
      taxState,
      salaryRes,
      citizensRes,
      logsRes,
      treasuryLogsRes,
      vaultRes,
      petitionsRes,
    ] = await Promise.all([
      resolveCurrentTaxState(null, req.user, economyConfig, monthKey),
      pgQuery(
        'SELECT amount, created_at FROM public.monthly_salary_grants WHERE profile_id = $1 AND month_key = $2',
        [req.user.id, monthKey]
      ),
      pgQuery(
        `SELECT id, username, display_name, role, rank_title, silver_balance, clan_id, is_clan_head
         FROM public.profiles
         WHERE role NOT IN ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')
         ORDER BY silver_balance DESC`
      ),
      pgQuery(
        `SELECT * FROM public.user_activity_logs
         WHERE category IN ('trao-doi-tien-bac', 'mua-sam', 'luu-tru-su-dung')
           AND coalesce(action_detail, '') NOT ILIKE '%tư khố%'
           AND coalesce(action_detail, '') NOT ILIKE '%Hộ Tịch Tứ Mục%'
         ORDER BY created_at DESC LIMIT 120`
      ),
      pgQuery(
        `SELECT * FROM public.treasury_logs
         WHERE profile_id = $1 OR lower(actor_username) = lower($2)
         ORDER BY created_at DESC LIMIT 60`,
        [req.user.id, req.user.username]
      ),
      isEmperor
        ? pgQuery('SELECT silver_balance FROM public.profiles WHERE username = $1 LIMIT 1', [
            TAX_VAULT_ACCOUNT_USERNAME,
          ])
        : Promise.resolve({ rows: [] }),
      isEmperor
        ? pgQuery(
            'SELECT * FROM public.posts WHERE category = $1 ORDER BY created_at DESC LIMIT 50',
            [CATEGORY_DON_RUT]
          )
        : Promise.resolve({ rows: [] }),
    ]);

    const citizens = (citizensRes.rows || []).map((u) => ({
      ...u,
      silver_balance: Number(u.silver_balance) || 0,
      is_clan_head: Boolean(u.is_clan_head),
    }));

    const topFourRichest = citizens.slice(0, 4);
    const myUname = String(req.user.username || '').toLowerCase();
    const availableRecipients = citizens.filter(
      (u) => String(u.username || '').toLowerCase() !== myUname
    );

    const emperorPetitions = isEmperor
      ? (petitionsRes.rows || []).filter((r) => {
          try {
            const c = JSON.parse(r.content);
            return (
              String(c.emperor_username || '').toLowerCase() === myUname ||
              String(r.author_name || '').toLowerCase() === myUname
            );
          } catch {
            return String(r.author_name || '').toLowerCase() === myUname;
          }
        })
      : [];

    const taxOpenDays = Number(economyConfig.taxPenaltyRules?.taxOpenDays) || 14;
    return res.json({
      profile: req.user,
      monthKey,
      dayOfMonth,
      timezone: tz,
      taxOpenDays,
      isTaxWindowOpen: isWithinTaxOpenWindow(dayOfMonth, economyConfig.taxPenaltyRules),
      isEmperor,
      taxRecord: taxState,
      monthlySalaryGrant: salaryRes.rows[0]
        ? {
            granted: true,
            amount: Number(salaryRes.rows[0].amount) || 0,
            grantedAt: salaryRes.rows[0].created_at,
          }
        : { granted: false, amount: 0, grantedAt: null },
      taxVaultBalance: isEmperor ? Math.max(0, Number(vaultRes.rows[0]?.silver_balance) || 0) : 0,
      emperorPetitions,
      topFourRichest,
      availableRecipients,
      userActivityLogs: logsRes.rows || [],
      treasuryLogs: treasuryLogsRes.rows || [],
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

/**
 * Thu thuế định kỳ (Hoàng Đế cũng đi qua đúng luồng này: 5.000 * hệ số, ghi vào treasury_logs)
 */
async function payTax(req, res) {
  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const tz = economyConfig.taxPenaltyRules.timezone || 'Asia/Ho_Chi_Minh';
      const monthKey = getCurrentMonthKey(tz);
      const dayOfMonth = getDayOfMonthInTimezone(tz);
      const openDays = Number(economyConfig.taxPenaltyRules?.taxOpenDays) || 14;

      const profRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = $1 FOR UPDATE',
        [req.user.id]
      );
      const actor = profRes.rows[0];
      if (!actor || NON_PAYING_ROLES.has(actor.role)) {
        const err = new Error('Tài khoản này không thuộc diện nộp tô thuế công dân.');
        err.statusCode = 403;
        throw err;
      }

      const taxState = await resolveCurrentTaxState(client, actor, economyConfig, monthKey);
      if (taxState.status === 'paid') {
        const err = new Error(`Ngươi đã hoàn tất nộp tô thuế kỳ ${monthKey} rồi.`);
        err.statusCode = 409;
        throw err;
      }

      if (!taxState.isOverdue && !isWithinTaxOpenWindow(dayOfMonth, economyConfig.taxPenaltyRules)) {
        const err = new Error(
          `Sổ tô thuế kỳ ${monthKey} chỉ mở trong ${openDays} ngày đầu tháng (ngày 01 – ${String(openDays).padStart(2, '0')}). Vui lòng quay lại vào kỳ mở sổ kế tiếp.`
        );
        err.statusCode = 400;
        throw err;
      }

      const taxToPay = taxState.currentDueTax;
      if (taxToPay <= 0) {
        const err = new Error('Định mức thuế của thân phận này chưa được cấu hình hợp lệ.');
        err.statusCode = 400;
        throw err;
      }

      const currentSilver = Number(actor.silver_balance) || 0;
      if (currentSilver < taxToPay) {
        const err = new Error(
          `Số dư trong tài khoản không đủ để đóng tô thuế (${taxToPay.toLocaleString()} lượng · Hệ số x${taxState.multiplier}). Hiện chỉ có ${currentSilver.toLocaleString()} lượng.`
        );
        err.statusCode = 400;
        throw err;
      }

      const newSilver = currentSilver - taxToPay;
      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        newSilver,
        actor.id,
      ]);

      await client.query(
        `INSERT INTO public.tax_records (
          profile_id, username, month_key, status, overdue_count, multiplier, base_tax, paid_amount, paid_at, updated_at
        ) VALUES ($1, $2, $3, 'paid', $4, $5, $6, $7, now(), now())
        ON CONFLICT (profile_id, month_key) DO UPDATE SET
          status = 'paid',
          overdue_count = excluded.overdue_count,
          multiplier = excluded.multiplier,
          base_tax = excluded.base_tax,
          paid_amount = excluded.paid_amount,
          paid_at = now(),
          updated_at = now()`,
        [
          actor.id,
          actor.username,
          monthKey,
          taxState.overdueCount,
          taxState.multiplier,
          taxState.baseTax,
          taxToPay,
        ]
      );

      const effRole = getEffectiveRoleId(actor);
      const roleTitle = getRoleDisplayTitle(economyConfig, actor);

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, 'pay_tax', $4, $5, $6, $7)`,
        [
          actor.id,
          actor.username,
          effRole,
          -taxToPay,
          newSilver,
          monthKey,
          `Đóng tô thuế kỳ ${monthKey} (Thuế gốc ${taxState.baseTax.toLocaleString()} · Hệ số x${taxState.multiplier})`,
        ]
      );

      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, $3, $4, 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $5, $6)`,
        [
          actor.username,
          actor.display_name || actor.username,
          effRole,
          roleTitle,
          `Hoàn tất đóng xu thuế đầu tháng ${taxToPay.toLocaleString()} lượng (Thuế gốc: ${taxState.baseTax.toLocaleString()} lượng · Hệ số x${taxState.multiplier})`,
          `-${taxToPay.toLocaleString()} Lượng`,
        ]
      );

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, $3, 'Duyệt tiền ngân khố', $4)`,
        [
          actor.username,
          effRole,
          roleTitle,
          `Thành viên "${actor.username}" (${roleTitle}) đã đóng ${taxToPay.toLocaleString()} lượng xu thuế đầu tháng (Hệ số x${taxState.multiplier})`,
        ]
      );

      return {
        newSilverBalance: newSilver,
        paidAmount: taxToPay,
        multiplier: taxState.multiplier,
        monthKey,
        taxRecord: {
          ...taxState,
          status: 'paid',
          paidAmount: taxToPay,
          paidAt: new Date().toISOString(),
        },
      };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Cấp lương hàng tháng (Admin) — Hoàng Đế đi qua đúng luồng này (+20.000/tháng)
 */
async function grantMonthlySalary(req, res) {
  const mode = req.body?.mode === 'all' ? 'all' : 'single';
  const profileId = req.body?.profile_id ? String(req.body.profile_id).trim() : null;

  if (mode === 'single' && !profileId) {
    return res.status(400).json({ error: 'Thiếu ID thành viên cần phát bổng lộc tháng.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const tz = economyConfig.taxPenaltyRules.timezone || 'Asia/Ho_Chi_Minh';
      const monthKey = getCurrentMonthKey(tz);

      const profilesRes =
        mode === 'single'
          ? await client.query('SELECT * FROM public.profiles WHERE id = $1 FOR UPDATE', [profileId])
          : await client.query(
              `SELECT * FROM public.profiles
               WHERE role NOT IN ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')
               ORDER BY id FOR UPDATE`
            );

      if (mode === 'single' && profilesRes.rows.length === 0) {
        const err = new Error('Không tìm thấy tài khoản thành viên cần cấp bổng lộc.');
        err.statusCode = 404;
        throw err;
      }

      const grantsRes = await client.query(
        'SELECT profile_id FROM public.monthly_salary_grants WHERE month_key = $1',
        [monthKey]
      );
      const grantedSet = new Set(grantsRes.rows.map((r) => r.profile_id));

      const grantedItems = [];
      let totalGranted = 0;

      for (const member of profilesRes.rows) {
        if (NON_PAYING_ROLES.has(member.role)) continue;
        if (grantedSet.has(member.id)) {
          if (mode === 'single') {
            const err = new Error(
              `Tài khoản "${member.display_name || member.username}" đã nhận bổng lộc tháng ${monthKey} rồi.`
            );
            err.statusCode = 409;
            throw err;
          }
          continue;
        }

        const roleRule = getRoleRuleFromConfig(economyConfig, member);
        const salary =
          (Number(roleRule?.monthlySalary) || 0) + (Number(roleRule?.officialMonthlyBonus) || 0);
        if (salary <= 0) continue;

        const nextSilver = (Number(member.silver_balance) || 0) + salary;
        await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
          nextSilver,
          member.id,
        ]);

        await client.query(
          `INSERT INTO public.monthly_salary_grants (profile_id, username, month_key, amount, granted_by)
           VALUES ($1, $2, $3, $4, $5)`,
          [member.id, member.username, monthKey, salary, req.user.username]
        );

        const effRole = getEffectiveRoleId(member);
        const roleTitle = getRoleDisplayTitle(economyConfig, member);

        await client.query(
          `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
           VALUES ($1, $2, $3, 'monthly_salary', $4, $5, $6, $7)`,
          [
            member.id,
            member.username,
            effRole,
            salary,
            nextSilver,
            monthKey,
            `Phát bổng lộc tháng ${monthKey} bởi ${req.user.username}`,
          ]
        );

        await client.query(
          `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
           VALUES ($1, $2, $3, $4, 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $5, $6)`,
          [
            member.username,
            member.display_name || member.username,
            effRole,
            roleTitle,
            `[Cấp Tiền Theo Tháng] Đài Quản Trị phát bổng lộc tháng +${salary.toLocaleString()} lượng cho "${member.display_name || member.username}" (${roleTitle})`,
            `+${salary.toLocaleString()} Lượng`,
          ]
        );

        totalGranted += salary;
        grantedItems.push({
          profile_id: member.id,
          username: member.username,
          amount: salary,
          newSilverBalance: nextSilver,
        });
      }

      if (grantedItems.length === 0) {
        const err = new Error(`Không có thành viên nào đủ điều kiện nhận bổng lộc tháng ${monthKey}.`);
        err.statusCode = 409;
        throw err;
      }

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, $3, 'Duyệt tiền ngân khố', $4)`,
        [
          req.user.username,
          req.user.role,
          req.user.rank_title || 'Quản Trị Viên',
          mode === 'all'
            ? `Phát bổng lộc tháng ${monthKey} đồng loạt cho ${grantedItems.length} tài khoản (Tổng cộng: +${totalGranted.toLocaleString()} lượng)`
            : `Cung cấp tiền theo tháng ${monthKey} +${totalGranted.toLocaleString()} lượng cho "${grantedItems[0].username}" (Số dư mới: ${grantedItems[0].newSilverBalance.toLocaleString()} lượng)`,
        ]
      );

      return { monthKey, totalGranted, grantedItems };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Chuyển tiền giữa các tài khoản (User -> User) trong Postgres transaction
 */
async function transferSilver(req, res) {
  const targetUsername = String(req.body?.recipient_username || '').trim();
  const amount = parsePositiveInt(req.body?.amount);
  const note = String(req.body?.note || '').trim();

  if (!targetUsername) {
    return res.status(400).json({ error: 'Vui lòng chọn tài khoản người nhận.' });
  }
  if (!amount) {
    return res.status(400).json({ error: 'Số lượng chuyển giao phải là số nguyên dương lớn hơn 0.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const recLookup = await client.query(
        'SELECT id FROM public.profiles WHERE lower(username) = lower($1) LIMIT 1',
        [targetUsername]
      );
      if (recLookup.rows.length === 0) {
        const err = new Error(`Không tìm thấy tài khoản "${targetUsername}" trong sổ tịch triều đình.`);
        err.statusCode = 404;
        throw err;
      }
      const recipientId = recLookup.rows[0].id;
      if (recipientId === req.user.id) {
        const err = new Error('Không thể tự chuyển giao ngân lượng cho chính mình.');
        err.statusCode = 400;
        throw err;
      }

      // Khóa 2 hàng theo thứ tự UUID tăng dần để chống deadlock
      const lockedIds = [req.user.id, recipientId].sort();
      const lockedRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE',
        [lockedIds]
      );
      const sender = lockedRes.rows.find((r) => r.id === req.user.id);
      const recipient = lockedRes.rows.find((r) => r.id === recipientId);

      if (!recipient || NON_PAYING_ROLES.has(recipient.role)) {
        const err = new Error('Không thể chuyển ngân lượng tới tài khoản quản trị hoặc khách quan.');
        err.statusCode = 400;
        throw err;
      }

      const senderBal = Number(sender.silver_balance) || 0;
      if (senderBal < amount) {
        const err = new Error(`Ngân lượng không đủ (hiện có: ${senderBal.toLocaleString()} lượng).`);
        err.statusCode = 400;
        throw err;
      }

      const nextSenderBal = senderBal - amount;
      const nextRecBal = (Number(recipient.silver_balance) || 0) + amount;

      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextSenderBal,
        sender.id,
      ]);
      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextRecBal,
        recipient.id,
      ]);

      const senderEffRole = getEffectiveRoleId(sender);
      const senderTitle = getRoleDisplayTitle(economyConfig, sender);
      const recEffRole = getEffectiveRoleId(recipient);

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, 'transfer_out', $4, $5, $6, $7),
                ($8, $9, $10, 'transfer_in', $11, $12, $6, $13)`,
        [
          sender.id,
          sender.username,
          senderEffRole,
          -amount,
          nextSenderBal,
          monthKey,
          `Chuyển tới @${recipient.username}${note ? `: ${note}` : ''}`,
          recipient.id,
          recipient.username,
          recEffRole,
          amount,
          nextRecBal,
          `Nhận từ @${sender.username}${note ? `: ${note}` : ''}`,
        ]
      );

      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, $3, $4, 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $5, $6)`,
        [
          sender.username,
          sender.display_name || sender.username,
          senderEffRole,
          senderTitle,
          `Chuyển ${amount.toLocaleString()} lượng bạc cho "${recipient.display_name || recipient.username}" (@${recipient.username}). Lời nhắn: ${note || 'Không có'}`,
          `-${amount.toLocaleString()} lượng bạc`,
        ]
      );

      return {
        newSilverBalance: nextSenderBal,
        recipient: {
          id: recipient.id,
          username: recipient.username,
          display_name: recipient.display_name || recipient.username,
        },
        amount,
      };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Admin cấp hoặc thu hồi tiền thành viên trong transaction
 */
async function adminAdjustSilver(req, res) {
  const profileId = String(req.body?.profile_id || '').trim();
  const action = req.body?.action === 'take' ? 'take' : 'give';
  const amount = parsePositiveInt(req.body?.amount);
  const reason = String(req.body?.reason || '').trim();

  if (!profileId) {
    return res.status(400).json({ error: 'Thiếu tài khoản thành viên cần điều phối.' });
  }
  if (!amount) {
    return res.status(400).json({ error: 'Số lượng tiền điều phối phải là số nguyên dương lớn hơn 0.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const profRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = $1 FOR UPDATE',
        [profileId]
      );
      if (profRes.rows.length === 0) {
        const err = new Error('Không tìm thấy tài khoản thành viên.');
        err.statusCode = 404;
        throw err;
      }
      const target = profRes.rows[0];
      if (ADMIN_ROLES.has(target.role) || target.role === 'khach-quan') {
        const err = new Error('Không áp dụng điều phối ngân lượng trực tiếp lên tài khoản quản trị hoặc khách quan.');
        err.statusCode = 400;
        throw err;
      }

      const currentBal = Number(target.silver_balance) || 0;
      if (action === 'take' && amount > currentBal) {
        const err = new Error(
          `Tài khoản "${target.username}" hiện chỉ có ${currentBal.toLocaleString()} lượng, không đủ để thu hồi ${amount.toLocaleString()} lượng.`
        );
        err.statusCode = 400;
        throw err;
      }

      const nextBal = action === 'give' ? currentBal + amount : currentBal - amount;
      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextBal,
        target.id,
      ]);

      const actionVerb = action === 'give' ? 'Chuyển cấp' : 'Thu hồi';
      const delta = action === 'give' ? amount : -amount;
      const cleanReason =
        reason ||
        (action === 'give'
          ? 'Đài Quản Trị ban cấp ngân lượng'
          : 'Đài Quản Trị thu hồi ngân lượng về Quốc Khố');

      const effRole = getEffectiveRoleId(target);
      const roleTitle = getRoleDisplayTitle(economyConfig, target);

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          target.id,
          target.username,
          effRole,
          action === 'give' ? 'admin_give' : 'admin_take',
          delta,
          nextBal,
          monthKey,
          `[Đài Quản Trị ${actionVerb}] ${cleanReason}`,
        ]
      );

      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, $3, $4, 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $5, $6)`,
        [
          target.username,
          target.display_name || target.username,
          effRole,
          roleTitle,
          `[Đài Quản Trị ${actionVerb}] ${actionVerb} ${amount.toLocaleString()} Ngân Lượng (Lượng bạc) ${
            action === 'give' ? 'vào' : 'từ'
          } tài khoản "${target.display_name || target.username}". Châu phê: ${cleanReason}`,
          `${delta > 0 ? `+${amount}` : `-${amount}`} lượng bạc`,
        ]
      );

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, $3, 'Duyệt tiền ngân khố', $4)`,
        [
          req.user.username,
          req.user.role,
          req.user.rank_title || 'Quản Trị Viên',
          `${actionVerb} ${amount.toLocaleString()} lượng ${action === 'give' ? 'cho' : 'từ'} "${target.username}" (Số dư mới: ${nextBal.toLocaleString()}). Lý do: ${cleanReason}`,
        ]
      );

      return { profile_id: target.id, newSilverBalance: nextBal };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Gửi toàn bộ xu thuế thực thu kỳ này vào Quỹ Thuế Dân (giữ nguyên logic kho đã có)
 */
async function depositCollectedTaxToVault(req, res) {
  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const collectedRes = await client.query(
        `SELECT coalesce(sum(paid_amount), 0) AS total_paid
         FROM public.tax_records
         WHERE month_key = $1 AND status = 'paid'`,
        [monthKey]
      );
      const totalPaid = Number(collectedRes.rows[0]?.total_paid) || 0;

      const depositedRes = await client.query(
        `SELECT coalesce(sum(amount), 0) AS total_deposited
         FROM public.tax_vault_deposits
         WHERE month_key = $1`,
        [monthKey]
      );
      const alreadyDeposited = Number(depositedRes.rows[0]?.total_deposited) || 0;
      const pendingAmount = Math.max(0, totalPaid - alreadyDeposited);

      if (pendingAmount <= 0) {
        const err = new Error('Không còn xu thuế chưa nhập kho nào trong kỳ này.');
        err.statusCode = 409;
        throw err;
      }

      const vaultRes = await client.query(
        'SELECT * FROM public.profiles WHERE username = $1 FOR UPDATE',
        [TAX_VAULT_ACCOUNT_USERNAME]
      );
      if (vaultRes.rows.length === 0) {
        const err = new Error('Không tìm thấy tài khoản giữ Quỹ Thuế Dân (Quản Trị Viên).');
        err.statusCode = 500;
        throw err;
      }
      const vaultRow = vaultRes.rows[0];
      const nextVault = Math.max(0, Number(vaultRow.silver_balance) || 0) + pendingAmount;

      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextVault,
        vaultRow.id,
      ]);

      await client.query(
        `INSERT INTO public.tax_vault_deposits (month_key, amount, deposited_by, vault_balance_after, note)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          monthKey,
          pendingAmount,
          req.user.username,
          nextVault,
          `Nhập thuế dân kỳ ${monthKey} vào Quỹ Thuế Dân`,
        ]
      );

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, 'tax_vault_deposit', $4, $5, $6, $7)`,
        [
          vaultRow.id,
          req.user.username,
          req.user.role,
          pendingAmount,
          nextVault,
          monthKey,
          `Gửi ${pendingAmount.toLocaleString()} lượng xu thuế kỳ ${monthKey} vào Quỹ Thuế Dân`,
        ]
      );

      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, 'quan-tri-vien', 'Hộ Bộ Quốc Khố', 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $3, $4)`,
        [
          req.user.username,
          req.user.display_name || req.user.username,
          `[Gửi Thuế Vào Quỹ Thuế Dân] Đã chuyển toàn bộ +${pendingAmount.toLocaleString()} lượng xu thuế thu được kỳ này vào Quỹ Thuế Dân. Số dư Quỹ Thuế Dân mới: ${nextVault.toLocaleString()} lượng.`,
          `+${pendingAmount.toLocaleString()} Lượng (Thuế Dân)`,
        ]
      );

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, $3, 'Duyệt tiền ngân khố', $4)`,
        [
          req.user.username,
          req.user.role,
          req.user.rank_title || 'Chưởng quản Quốc Khố',
          `Chuyển toàn bộ +${pendingAmount.toLocaleString()} lượng xu thuế kỳ ${monthKey} vào Quỹ Thuế Dân. Số dư mới: ${nextVault.toLocaleString()} lượng.`,
        ]
      );

      return { depositedAmount: pendingAmount, newVaultBalance: nextVault, monthKey };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Hoàng Đế làm đơn xin rút Quỹ Thuế Dân (transaction, khấu trừ ngay vào quỹ)
 */
async function submitVaultPetition(req, res) {
  if (!isEmperorProfile(req.user)) {
    return res.status(403).json({ error: 'Chỉ Hoàng Đế mới có quyền dâng đơn trích rút Quỹ Thuế Dân.' });
  }

  const amount = parsePositiveInt(req.body?.amount);
  const reason = String(req.body?.reason || '').trim();
  if (!amount) {
    return res.status(400).json({ error: 'Số lượng ngân lượng muốn rút phải là số nguyên dương lớn hơn 0.' });
  }
  if (!reason) {
    return res.status(400).json({ error: 'Vui lòng ghi rõ lý do trình bày xin trích rút ngân khố.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const vaultRes = await client.query(
        'SELECT * FROM public.profiles WHERE username = $1 FOR UPDATE',
        [TAX_VAULT_ACCOUNT_USERNAME]
      );
      if (vaultRes.rows.length === 0) {
        const err = new Error('Không tìm thấy tài khoản giữ Quỹ Thuế Dân.');
        err.statusCode = 500;
        throw err;
      }
      const vaultRow = vaultRes.rows[0];
      const currentVault = Math.max(0, Number(vaultRow.silver_balance) || 0);

      if (amount > currentVault) {
        const err = new Error(
          `Số dư Quỹ Thuế Dân hiện chỉ còn ${currentVault.toLocaleString()} lượng, không đủ để trích rút ${amount.toLocaleString()} lượng!`
        );
        err.statusCode = 400;
        throw err;
      }

      const nextVault = currentVault - amount;
      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextVault,
        vaultRow.id,
      ]);

      const petitionPayload = {
        amount,
        reason,
        emperor_username: req.user.username,
        emperor_display_name: req.user.display_name || req.user.username,
        created_at: new Date().toISOString(),
      };

      const postRes = await client.query(
        `INSERT INTO public.posts (author_id, author_name, category, title, summary, content, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending') RETURNING *`,
        [
          req.user.id,
          req.user.display_name || req.user.username,
          CATEGORY_DON_RUT,
          `Đơn xin trích rút ${amount.toLocaleString()} lượng từ Thuế Dân`,
          reason,
          JSON.stringify(petitionPayload),
        ]
      );

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, 'hoang-de', 'vault_petition_hold', $3, $4, $5, $6)`,
        [
          vaultRow.id,
          req.user.username,
          -amount,
          nextVault,
          monthKey,
          `Hoàng Đế dâng đơn rút Quỹ Thuế Dân: ${reason}`,
        ]
      );

      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, 'hoang-de', 'Vua (Hoàng Đế)', 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $3, $4)`,
        [
          req.user.username,
          req.user.display_name || req.user.username,
          `[Tấu Trình Trích Thuế Dân] Hoàng Đế làm đơn xin trích ${amount.toLocaleString()} lượng từ Quỹ Thuế Dân (Lý do: "${reason}"). Hệ thống đã tự động khấu trừ khỏi quỹ Thuế Dân, chờ Admin phê chuẩn.`,
          `-${amount.toLocaleString()} Lượng (Thuế Dân)`,
        ]
      );

      return { newVaultBalance: nextVault, petition: postRes.rows[0] };
    });

    return res.status(201).json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

function parsePetitionAmountAndInfo(pet) {
  let amount = 0;
  let reason = pet.summary || '';
  let emperorUsername = '';
  try {
    const parsed = JSON.parse(pet.content);
    amount = Number(parsed.amount) || 0;
    if (parsed.reason) reason = parsed.reason;
    if (parsed.emperor_username) emperorUsername = parsed.emperor_username;
  } catch {
    const match = String(pet.title || '').match(/(\d[\d.,]*)/);
    amount = match ? parseInt(match[1].replace(/[.,]/g, ''), 10) : 0;
  }
  return { amount, reason, emperorUsername };
}

/**
 * Admin phê chuẩn đơn rút Thuế Dân của Hoàng Đế (atomic transaction)
 */
async function approveVaultPetition(req, res) {
  const { id } = req.params;
  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const postRes = await client.query('SELECT * FROM public.posts WHERE id = $1 FOR UPDATE', [id]);
      if (postRes.rows.length === 0) {
        const err = new Error('Không tìm thấy đơn xin rút.');
        err.statusCode = 404;
        throw err;
      }
      const petition = postRes.rows[0];
      if (petition.status !== 'pending' || petition.category !== CATEGORY_DON_RUT) {
        const err = new Error('Đơn này không ở trạng thái chờ duyệt.');
        err.statusCode = 409;
        throw err;
      }

      const { amount, reason, emperorUsername } = parsePetitionAmountAndInfo(petition);
      if (amount <= 0) {
        const err = new Error('Không xác định được số lượng ngân lượng của đơn này.');
        err.statusCode = 400;
        throw err;
      }

      let empRes = null;
      if (petition.author_id) {
        empRes = await client.query('SELECT * FROM public.profiles WHERE id = $1 FOR UPDATE', [
          petition.author_id,
        ]);
      }
      if (!empRes || empRes.rows.length === 0) {
        const lookupName = emperorUsername || petition.author_name;
        empRes = await client.query(
          'SELECT * FROM public.profiles WHERE lower(username) = lower($1) OR role = $2 LIMIT 1 FOR UPDATE',
          [lookupName, 'hoang-de']
        );
      }
      if (!empRes || empRes.rows.length === 0) {
        const err = new Error('Không tìm thấy tài khoản Hoàng Đế để chuyển tiền.');
        err.statusCode = 404;
        throw err;
      }

      const targetEmp = empRes.rows[0];
      const nextSilver = (Number(targetEmp.silver_balance) || 0) + amount;

      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextSilver,
        targetEmp.id,
      ]);
      await client.query("UPDATE public.posts SET status = 'approved' WHERE id = $1", [petition.id]);

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, 'hoang-de', 'vault_petition_approved', $3, $4, $5, $6)`,
        [
          targetEmp.id,
          targetEmp.username,
          amount,
          nextSilver,
          monthKey,
          `Giải ngân đơn rút Quỹ Thuế Dân (${reason})`,
        ]
      );

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, 'Chưởng quản Quốc Khố', 'Duyệt tiền ngân khố', $3)`,
        [
          req.user.username,
          req.user.role,
          `Phê chuẩn đơn xin trích Thuế Dân (${amount.toLocaleString()} lượng) của Hoàng Đế (${targetEmp.display_name || targetEmp.username}). Số dư mới: ${nextSilver.toLocaleString()} lượng.`,
        ]
      );

      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, 'hoang-de', 'Vua (Hoàng Đế)', 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $3, $4)`,
        [
          targetEmp.username,
          targetEmp.display_name || targetEmp.username,
          `[Phê Chuẩn Trích Thuế Dân] Đài Quản Trị đã duyệt đơn tấu trình: Chuyển thẳng +${amount.toLocaleString()} lượng từ Quỹ Thuế Dân vào tài khoản bệ hạ (Lý do: "${reason}").`,
          `+${amount.toLocaleString()} Lượng`,
        ]
      );

      return { grantedAmount: amount, nextSilver, emperorUsername: targetEmp.username };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Admin bác bỏ đơn rút Thuế Dân (hoàn trả vào Quỹ Thuế Dân trong transaction)
 */
async function rejectVaultPetition(req, res) {
  const { id } = req.params;
  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const postRes = await client.query('SELECT * FROM public.posts WHERE id = $1 FOR UPDATE', [id]);
      if (postRes.rows.length === 0) {
        const err = new Error('Không tìm thấy đơn xin rút.');
        err.statusCode = 404;
        throw err;
      }
      const petition = postRes.rows[0];
      if (petition.status !== 'pending' || petition.category !== CATEGORY_DON_RUT) {
        const err = new Error('Đơn này không ở trạng thái chờ duyệt.');
        err.statusCode = 409;
        throw err;
      }

      const { amount, reason } = parsePetitionAmountAndInfo(petition);
      const vaultRes = await client.query(
        'SELECT * FROM public.profiles WHERE username = $1 FOR UPDATE',
        [TAX_VAULT_ACCOUNT_USERNAME]
      );
      const vaultRow = vaultRes.rows[0];
      const nextVault = Math.max(0, Number(vaultRow?.silver_balance) || 0) + Math.max(0, amount);

      if (vaultRow && amount > 0) {
        await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
          nextVault,
          vaultRow.id,
        ]);
      }

      await client.query("UPDATE public.posts SET status = 'rejected' WHERE id = $1", [petition.id]);

      if (vaultRow && amount > 0) {
        await client.query(
          `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
           VALUES ($1, $2, $3, 'vault_petition_refund', $4, $5, $6, $7)`,
          [
            vaultRow.id,
            req.user.username,
            req.user.role,
            amount,
            nextVault,
            monthKey,
            `Hoàn trả Quỹ Thuế Dân do bác bỏ đơn (${reason})`,
          ]
        );
      }

      await client.query(
        `INSERT INTO public.admin_activity_logs (actor_username, actor_role, actor_title, action_type, action_detail)
         VALUES ($1, $2, 'Chưởng quản Quốc Khố', 'Duyệt tiền ngân khố', $3)`,
        [
          req.user.username,
          req.user.role,
          `Bác bỏ đơn xin trích Thuế Dân (${amount.toLocaleString()} lượng). Hoàn trả lại +${amount.toLocaleString()} lượng vào Quỹ Thuế Dân (Số dư mới: ${nextVault.toLocaleString()} lượng).`,
        ]
      );

      return { refundedAmount: amount, nextVault };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Nhận hoa lợi Điền Sản tuần (atomic transaction)
 */
async function claimLandYield(req, res) {
  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const profRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = $1 FOR UPDATE',
        [req.user.id]
      );
      const actor = profRes.rows[0];
      if (!actor || NON_PAYING_ROLES.has(actor.role)) {
        const err = new Error('Tài khoản không có điền sản.');
        err.statusCode = 403;
        throw err;
      }

      const roleRule = getRoleRuleFromConfig(economyConfig, actor);
      const yieldAmount = Math.max(0, Number(roleRule?.weeklyLandYield) || 0);
      if (yieldAmount <= 0) {
        return { newSilverBalance: Number(actor.silver_balance) || 0, yieldAmount: 0 };
      }

      const nextSilver = (Number(actor.silver_balance) || 0) + yieldAmount;
      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextSilver,
        actor.id,
      ]);

      const effRole = getEffectiveRoleId(actor);
      const roleTitle = getRoleDisplayTitle(economyConfig, actor);

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, 'land_yield', $4, $5, $6, $7)`,
        [
          actor.id,
          actor.username,
          effRole,
          yieldAmount,
          nextSilver,
          monthKey,
          `Hoa lợi ${roleRule.landAcres} mẫu điền sản`,
        ]
      );

      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, $3, $4, 'trao-doi-tien-bac', 'Trao đổi tiền bạc', $5, $6)`,
        [
          actor.username,
          actor.display_name || actor.username,
          effRole,
          roleTitle,
          `[Điền Sản Chu Kỳ] Bộ đếm điền sản về 0 · Tự động cấp +${yieldAmount} lượng từ ${roleRule.landAcres} mẫu đất (${roleTitle})`,
          `+${yieldAmount} Lượng`,
        ]
      );

      return { newSilverBalance: nextSilver, yieldAmount };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Chợ Điền: Mua vật phẩm (phí 30% nộp Quốc Khố, 70% về người bán nếu không phải NPC) trong transaction
 */
async function buyChoDienItem(req, res) {
  const itemName = String(req.body?.name || '').trim();
  const sellerUsername = String(req.body?.seller || '').trim();
  const sellerDisplay = String(req.body?.sellerDisplay || sellerUsername).trim();
  const price = parsePositiveInt(req.body?.price);
  const iconId = String(req.body?.iconId || 'ngoc-boi').trim();
  const desc = String(req.body?.desc || '').trim();

  if (!itemName || !price) {
    return res.status(400).json({ error: 'Thông tin vật phẩm hoặc giá mua không hợp lệ.' });
  }

  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const feeRate = Number(economyConfig.marketRules?.choDienFeeRate) || 0.3;
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const feeToTreasury = Math.round(price * feeRate);
      const sellerNetReceive = price - feeToTreasury;

      const sellerLookup = sellerUsername
        ? await client.query(
            'SELECT id FROM public.profiles WHERE lower(username) = lower($1) LIMIT 1',
            [sellerUsername]
          )
        : { rows: [] };
      const sellerId =
        sellerLookup.rows[0] && sellerLookup.rows[0].id !== req.user.id
          ? sellerLookup.rows[0].id
          : null;

      const lockIds = sellerId ? [req.user.id, sellerId].sort() : [req.user.id];
      const profRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE',
        [lockIds]
      );
      const buyer = profRes.rows.find((r) => r.id === req.user.id);
      const seller = sellerId ? profRes.rows.find((r) => r.id === sellerId) : null;

      const buyerBal = Number(buyer.silver_balance) || 0;
      if (buyerBal < price) {
        const err = new Error(
          `Ngân lượng không đủ để mua "${itemName}" (Cần ${price.toLocaleString()} lượng, hiện có ${buyerBal.toLocaleString()} lượng).`
        );
        err.statusCode = 400;
        throw err;
      }

      const nextBuyerBal = buyerBal - price;
      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextBuyerBal,
        buyer.id,
      ]);

      if (seller && !NON_PAYING_ROLES.has(seller.role)) {
        const nextSellerBal = (Number(seller.silver_balance) || 0) + sellerNetReceive;
        await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
          nextSellerBal,
          seller.id,
        ]);
      }

      const effRole = getEffectiveRoleId(buyer);
      const roleTitle = getRoleDisplayTitle(economyConfig, buyer);

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, 'market_buy', $4, $5, $6, $7)`,
        [
          buyer.id,
          buyer.username,
          effRole,
          -price,
          nextBuyerBal,
          monthKey,
          `Mua "${itemName}" tại Chợ Điền (Phí 30%: ${feeToTreasury.toLocaleString()} lượng)`,
        ]
      );

      const boughtBagItem = {
        id: `bag-buy-${Date.now()}`,
        itemName,
        iconId,
        imageUrl: '',
        senderUsername: sellerUsername,
        senderDisplayName: sellerDisplay || sellerUsername,
        recipientUsername: buyer.username,
        recipientDisplayName: buyer.display_name || buyer.username,
        sourceType: `Mua Tại Chợ Điền (${price.toLocaleString()} lượng)`,
        description: `${desc} — Đã mua từ chủ sạp "${sellerDisplay || sellerUsername}" tại Chợ Điền với giá ${price.toLocaleString()} lượng (Phí Quốc Khố 30%: ${feeToTreasury.toLocaleString()} lượng).`,
        createdAt: new Date().toISOString(),
      };

      const humanSummary = `[Chợ Điền - Phí 30%] Mua vật phẩm "${itemName}" giá ${price} lượng (Nộp Quốc Khố 30% = ${feeToTreasury} lượng, Người bán nhận 70% = ${sellerNetReceive} lượng) & lưu vào Túi Đồ`;
      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, $3, $4, 'luu-tru-su-dung', 'Lưu trữ & Sử dụng', $5, '+1 Vật Phẩm Túi Đồ')`,
        [
          buyer.username,
          buyer.display_name || buyer.username,
          effRole,
          roleTitle,
          `${humanSummary} ||TUIDO||${JSON.stringify(boughtBagItem)}`,
        ]
      );

      return { newSilverBalance: nextBuyerBal, feeToTreasury, sellerNetReceive };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Chợ Đêm / Chợ Đen: Giao dịch ngầm 0% phí trong transaction
 */
async function nightMarketTrade(req, res) {
  const partnerUsername = String(req.body?.partner_username || '').trim();
  const itemName = String(req.body?.item_name || '').trim();
  const roleText = String(req.body?.role_text || '').trim();
  const amount = parsePositiveInt(req.body?.amount);

  if (!partnerUsername || !itemName || !amount) {
    return res.status(400).json({
      error: 'Vui lòng nhập đầy đủ Tài khoản đối tác, Tên món đồ và Số lượng (> 0).',
    });
  }
  if (roleText.length < 15) {
    return res.status(400).json({
      error: 'Theo Quy Chế Chợ Đen: bắt buộc đính kèm bài role ngắn mô tả quá trình giao dịch (tối thiểu 15 ký tự).',
    });
  }

  try {
    const result = await withTransaction(async (client) => {
      const economyConfig = await loadEconomyConfig(client);
      const monthKey = getCurrentMonthKey(economyConfig.taxPenaltyRules.timezone);

      const recLookup = await client.query(
        'SELECT id FROM public.profiles WHERE lower(username) = lower($1) LIMIT 1',
        [partnerUsername]
      );
      if (recLookup.rows.length === 0) {
        const err = new Error(`Không tìm thấy tài khoản đối tác "${partnerUsername}" trong sổ bộ.`);
        err.statusCode = 404;
        throw err;
      }
      const recipientId = recLookup.rows[0].id;
      if (recipientId === req.user.id) {
        const err = new Error('Không thể tự giao dịch Chợ Đêm với chính mình.');
        err.statusCode = 400;
        throw err;
      }

      const lockedIds = [req.user.id, recipientId].sort();
      const profRes = await client.query(
        'SELECT * FROM public.profiles WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE',
        [lockedIds]
      );
      const buyer = profRes.rows.find((r) => r.id === req.user.id);
      const recipient = profRes.rows.find((r) => r.id === recipientId);

      if (!recipient || NON_PAYING_ROLES.has(recipient.role)) {
        const err = new Error('Đối tác giao dịch không hợp lệ.');
        err.statusCode = 400;
        throw err;
      }

      const buyerBal = Number(buyer.silver_balance) || 0;
      if (buyerBal < amount) {
        const err = new Error(
          `Ngân lượng không đủ để chuyển khoản Chợ Đêm (Cần ${amount.toLocaleString()} lượng, hiện có ${buyerBal.toLocaleString()} lượng).`
        );
        err.statusCode = 400;
        throw err;
      }

      const nextBuyerBal = buyerBal - amount;
      const nextRecBal = (Number(recipient.silver_balance) || 0) + amount;

      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextBuyerBal,
        buyer.id,
      ]);
      await client.query('UPDATE public.profiles SET silver_balance = $1 WHERE id = $2', [
        nextRecBal,
        recipient.id,
      ]);

      const effRole = getEffectiveRoleId(buyer);
      const roleTitle = getRoleDisplayTitle(economyConfig, buyer);

      await client.query(
        `INSERT INTO public.treasury_logs (profile_id, actor_username, actor_role, action_type, amount, balance_after, month_key, note)
         VALUES ($1, $2, $3, 'night_market_out', $4, $5, $6, $7),
                ($8, $9, $10, 'night_market_in', $11, $12, $6, $13)`,
        [
          buyer.id,
          buyer.username,
          effRole,
          -amount,
          nextBuyerBal,
          monthKey,
          `Chợ Đêm: mua "${itemName}" từ @${recipient.username}`,
          recipient.id,
          recipient.username,
          getEffectiveRoleId(recipient),
          amount,
          nextRecBal,
          `Chợ Đêm: bán "${itemName}" cho @${buyer.username}`,
        ]
      );

      const nightBagPayload = {
        id: `bag-night-${Date.now()}`,
        itemName,
        iconId: 'bao-kiem',
        imageUrl: '',
        senderUsername: recipient.username,
        senderDisplayName: recipient.display_name || recipient.username,
        recipientUsername: buyer.username,
        recipientDisplayName: buyer.display_name || buyer.username,
        sourceType: `Giao Dịch Chợ Đêm (${amount.toLocaleString()} lượng · Phí 0%)`,
        description: `Bài role quá trình giao dịch giữa ${buyer.display_name || buyer.username} và ${recipient.display_name || recipient.username}: “${roleText}”`,
        createdAt: new Date().toISOString(),
      };

      const humanSummary = `[Chợ Đêm / Chợ Đen - Phí 0%] Chuyển khoản ${amount} lượng cho "${recipient.username}" mua "${itemName}". Bài role giao dịch: "${roleText.slice(0, 120)}..."`;
      await client.query(
        `INSERT INTO public.user_activity_logs (username, display_name, role_id, role_title, category, category_label, action_detail, amount_change)
         VALUES ($1, $2, $3, $4, 'luu-tru-su-dung', 'Lưu trữ & Sử dụng', $5, '+1 Vật Phẩm Túi Đồ')`,
        [
          buyer.username,
          buyer.display_name || buyer.username,
          effRole,
          roleTitle,
          `${humanSummary} ||TUIDO||${JSON.stringify(nightBagPayload)}`,
        ]
      );

      return { newSilverBalance: nextBuyerBal, recipientName: recipient.display_name || recipient.username };
    });

    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message });
  }
}

/**
 * Admin: Lấy toàn bộ dữ liệu Quản lý Ngân Khố (bao gồm Hoàng Đế trong thuế & lương tháng, và lịch sử treasury_logs)
 */
async function getAdminOverview(req, res) {
  try {
    const economyConfig = await loadEconomyConfig();
    const tz = economyConfig.taxPenaltyRules.timezone || 'Asia/Ho_Chi_Minh';
    const monthKey = getCurrentMonthKey(tz);
    const prevMonthKey = getPreviousMonthKey(monthKey);

    const [
      profRes,
      taxRecRes,
      grantsRes,
      vaultRes,
      depositsRes,
      petitionsRes,
      userLogsRes,
      treasuryLogsRes,
    ] = await Promise.all([
      pgQuery(
        `SELECT p.*, c.name AS clan_name, c.is_royal AS clan_is_royal
         FROM public.profiles p
         LEFT JOIN public.clans c ON c.id = p.clan_id
         WHERE p.role NOT IN ('quan-tri-vien', 'kiem-duyet-vien', 'khach-quan')
         ORDER BY p.silver_balance DESC`
      ),
      pgQuery('SELECT * FROM public.tax_records WHERE month_key = ANY($1::text[])', [
        prevMonthKey ? [monthKey, prevMonthKey] : [monthKey],
      ]),
      pgQuery('SELECT * FROM public.monthly_salary_grants WHERE month_key = $1', [monthKey]),
      pgQuery('SELECT silver_balance FROM public.profiles WHERE username = $1 LIMIT 1', [
        TAX_VAULT_ACCOUNT_USERNAME,
      ]),
      pgQuery('SELECT coalesce(sum(amount), 0) AS total_deposited FROM public.tax_vault_deposits WHERE month_key = $1', [
        monthKey,
      ]),
      pgQuery('SELECT * FROM public.posts WHERE category = $1 ORDER BY created_at DESC LIMIT 100', [
        CATEGORY_DON_RUT,
      ]),
      pgQuery(
        `SELECT * FROM public.user_activity_logs
         WHERE category IN ('trao-doi-tien-bac', 'mua-sam', 'luu-tru-su-dung')
           AND coalesce(action_detail, '') NOT ILIKE '%tư khố%'
           AND coalesce(action_detail, '') NOT ILIKE '%Hộ Tịch Tứ Mục%'
         ORDER BY created_at DESC LIMIT 120`
      ),
      pgQuery('SELECT * FROM public.treasury_logs ORDER BY created_at DESC LIMIT 120'),
    ]);

    const curTaxByProfile = new Map();
    const prevTaxByProfile = new Map();
    for (const r of taxRecRes.rows || []) {
      if (r.month_key === monthKey) curTaxByProfile.set(r.profile_id, r);
      else if (prevMonthKey && r.month_key === prevMonthKey) prevTaxByProfile.set(r.profile_id, r);
    }
    const grantByProfile = new Map();
    for (const g of grantsRes.rows || []) {
      grantByProfile.set(g.profile_id, g);
    }

    const profiles = (profRes.rows || []).map((p) => {
      const taxRec = curTaxByProfile.get(p.id);
      const prevTaxRec = prevTaxByProfile.get(p.id);
      const grantRec = grantByProfile.get(p.id);
      const roleRule = getRoleRuleFromConfig(economyConfig, p);
      const effRole = getEffectiveRoleId(p);

      let overdueCount = 0;
      if (taxRec) {
        overdueCount = Number(taxRec.overdue_count) || 0;
      } else if (prevTaxRec && prevTaxRec.status !== 'paid') {
        const prevOverdue = Number(prevTaxRec.overdue_count) || 0;
        overdueCount = prevOverdue >= 3 ? 3 : prevOverdue + 1;
      }
      const multiplier = taxRec
        ? Number(taxRec.multiplier) || computeTaxMultiplier(overdueCount, economyConfig.taxPenaltyRules)
        : computeTaxMultiplier(overdueCount, economyConfig.taxPenaltyRules);

      return {
        ...p,
        silver_balance: Number(p.silver_balance) || 0,
        gold_balance: Number(p.gold_balance) || 0,
        is_clan_head: Boolean(p.is_clan_head),
        effectiveRole: effRole,
        monthlyGrantAmount:
          (Number(roleRule?.monthlySalary) || 0) + (Number(roleRule?.officialMonthlyBonus) || 0),
        baseTaxAmount: Number(roleRule?.taxAmount) || 0,
        taxStatus: taxRec
          ? {
              isPaid: taxRec.status === 'paid',
              paidAmount: Number(taxRec.paid_amount) || 0,
              multiplier,
              overdueCount,
              paidAt: taxRec.paid_at,
            }
          : { isPaid: false, paidAmount: 0, multiplier, overdueCount, paidAt: null },
        monthlyGranted: Boolean(grantRec),
      };
    });

    const actuallyCollectedTaxTotal = (taxRecRes.rows || [])
      .filter((r) => r.month_key === monthKey && r.status === 'paid')
      .reduce((sum, r) => sum + (Number(r.paid_amount) || 0), 0);

    const paidMembersCount = (taxRecRes.rows || []).filter(
      (r) => r.month_key === monthKey && r.status === 'paid'
    ).length;
    const alreadyDepositedTaxTotal = Number(depositsRes.rows[0]?.total_deposited) || 0;
    const pendingTaxToDeposit = Math.max(0, actuallyCollectedTaxTotal - alreadyDepositedTaxTotal);

    return res.json({
      monthKey,
      timezone: tz,
      profiles,
      taxVaultBalance: Math.max(0, Number(vaultRes.rows[0]?.silver_balance) || 0),
      withdrawalPetitions: petitionsRes.rows || [],
      actuallyCollectedTaxTotal,
      paidMembersCount,
      alreadyDepositedTaxTotal,
      pendingTaxToDeposit,
      userTreasuryLogs: userLogsRes.rows || [],
      treasuryLogs: treasuryLogsRes.rows || [],
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getConfig,
  getUserOverview,
  payTax,
  grantMonthlySalary,
  transferSilver,
  adminAdjustSilver,
  depositCollectedTaxToVault,
  submitVaultPetition,
  approveVaultPetition,
  rejectVaultPetition,
  claimLandYield,
  buyChoDienItem,
  nightMarketTrade,
  getAdminOverview,
  resolveCurrentTaxState,
};
