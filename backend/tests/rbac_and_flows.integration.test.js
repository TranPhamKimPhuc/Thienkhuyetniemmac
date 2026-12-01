require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const { createApp } = require('../src/app');
const { ensurePgPool, pgQuery, getPgPool } = require('../src/config/db');

let server = null;
let baseUrl = '';

async function reqJson(path, { method = 'GET', token = null, body = undefined } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

test('Full RBAC, Emperor tax/salary, 8 Clans Tư Khố & concurrency integration', async (t) => {
  const pool = await ensurePgPool();
  if (!pool) {
    if (process.env.ALLOW_SKIP_DB_TESTS === '1') {
      t.skip('Postgres pool unavailable in offline mode');
      return;
    }
    assert.fail('Postgres pool unavailable — ensure Postgres connectivity or set ALLOW_SKIP_DB_TESTS=1');
  }

  const app = createApp([]);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}/api`;

  const ts = Date.now();
  const createdProfileIds = [];
  const createdUsernames = [];
  const testTag = `QA_${ts}`;

  // Snapshot clan balances & existing core profiles so we restore cleanly in finally
  const initialClansRes = await pgQuery('SELECT id, treasury_balance FROM public.clans ORDER BY sort_order');
  const initialClanBalances = new Map(
    (initialClansRes.rows || []).map((c) => [c.id, Number(c.treasury_balance) || 0])
  );
  const niemBeforeRes = await pgQuery(
    "SELECT id, username, role, silver_balance, clan_id, is_clan_head FROM public.profiles WHERE username = 'NiemQuan' LIMIT 1"
  );
  const niemBefore = niemBeforeRes.rows[0] || null;
  const testStartIso = new Date().toISOString();

  try {
    // 1. Admin login
    const adminLogin = await reqJson('/auth/login', {
      method: 'POST',
      body: { username: 'Quản Trị Viên', password: '123456', role_id: 'quan-tri-vien' },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.data?.token;
    assert.ok(adminToken, 'Admin login must return JWT token');

    // Verify 8 seeded clans exist (data-driven)
    const clansListRes = await reqJson('/clans', { token: adminToken });
    assert.equal(clansListRes.status, 200);
    const clanIds = clansListRes.data.clans.map((c) => c.id);
    for (const expectedId of ['minh-gia', 'co-gia', 'on-gia', 'lu-gia', 'pho-gia', 'tran-gia', 'luc-gia', 'vuong-gia']) {
      assert.ok(clanIds.includes(expectedId), `Missing seeded clan ${expectedId}`);
    }

    // Reset minh-gia / vuong-gia balance snapshot awareness (note: test clans might already have 0)
    const createTestUser = async (payload) => {
      const res = await reqJson('/auth/profiles', {
        method: 'POST',
        token: adminToken,
        body: payload,
      });
      if (res.status === 201 && res.data?.profile?.id) {
        createdProfileIds.push(res.data.profile.id);
        createdUsernames.push(res.data.profile.username);
      }
      return res;
    };

    const loginTestUser = async (username, password = '123456', role_id = undefined) => {
      const res = await reqJson('/auth/login', {
        method: 'POST',
        body: { username, password, ...(role_id ? { role_id } : {}) },
      });
      assert.equal(res.status, 200, `Login failed for ${username}: ${JSON.stringify(res.data)}`);
      return res.data.token;
    };

    // Validation checks on profile creation
    const badGuestClan = await createTestUser({
      username: `qa_badguest_${ts}`,
      password: '123456',
      role: 'khach-quan',
      clan_id: 'minh-gia',
    });
    assert.equal(badGuestClan.status, 400);

    const badNoClanHead = await createTestUser({
      username: `qa_badhead_${ts}`,
      password: '123456',
      role: 'the-gia',
      clan_id: null,
      is_clan_head: true,
    });
    assert.equal(badNoClanHead.status, 400);

    // 2. Create Emperor (hoang-de) who is ALSO a member of Vương Gia (cross-role test)
    const empCreate = await createTestUser({
      username: `qa_emp_${ts}`,
      password: '123456',
      role: 'hoang-de',
      display_name: 'Thiên Tử QA',
      clan_id: 'vuong-gia',
      is_clan_head: false,
    });
    assert.equal(empCreate.status, 201);
    assert.equal(empCreate.data.profile.role, 'hoang-de');
    assert.equal(empCreate.data.profile.silver_balance, 50000);
    assert.equal(empCreate.data.profile.clan_id, 'vuong-gia');
    const empId = empCreate.data.profile.id;
    const empToken = await loginTestUser(`qa_emp_${ts}`, '123456', 'hoang-de');

    // Emperor overview should show baseTax 5000 & Hoàng Đế role + Vương Gia clan
    const empOverview = await reqJson('/treasury/overview', { token: empToken });
    assert.equal(empOverview.status, 200);
    assert.equal(empOverview.data.isEmperor, true);
    assert.equal(empOverview.data.taxRecord.baseTax, 5000);
    assert.equal(empOverview.data.taxRecord.currentDueTax, 5000);
    assert.equal(empOverview.data.profile.clan_id, 'vuong-gia');

    const empClanView = await reqJson('/clans/my-treasury', { token: empToken });
    assert.equal(empClanView.status, 200);
    assert.equal(empClanView.data.clan.id, 'vuong-gia');
    assert.equal(empClanView.data.canWithdraw, false);

    // Admin grants monthly salary (+20.000) to Emperor through normal flow
    const empSalaryRes = await reqJson('/treasury/grant-monthly-salary', {
      method: 'POST',
      token: adminToken,
      body: { mode: 'single', profile_id: empId },
    });
    assert.equal(empSalaryRes.status, 200);
    assert.equal(empSalaryRes.data.totalGranted, 20000);
    assert.equal(empSalaryRes.data.grantedItems[0].newSilverBalance, 70000);

    // Duplicate salary grant same month must be rejected (409)
    const empSalaryDup = await reqJson('/treasury/grant-monthly-salary', {
      method: 'POST',
      token: adminToken,
      body: { mode: 'single', profile_id: empId },
    });
    assert.equal(empSalaryDup.status, 409);

    // Emperor pays tax (5.000) through normal flow -> balance 65.000
    const empTaxRes = await reqJson('/treasury/pay-tax', {
      method: 'POST',
      token: empToken,
    });
    assert.equal(empTaxRes.status, 200);
    assert.equal(empTaxRes.data.paidAmount, 5000);
    assert.equal(empTaxRes.data.newSilverBalance, 65000);

    // Duplicate tax payment same month -> 409
    const empTaxDup = await reqJson('/treasury/pay-tax', {
      method: 'POST',
      token: empToken,
    });
    assert.equal(empTaxDup.status, 409);

    // Verify treasury_logs recorded BOTH Emperor salary (+20000) and tax (-5000)
    const empLogsRes = await pgQuery(
      'SELECT action_type, amount, balance_after FROM public.treasury_logs WHERE profile_id = $1 ORDER BY created_at ASC',
      [empId]
    );
    assert.equal(empLogsRes.rows.length, 2);
    assert.equal(empLogsRes.rows[0].action_type, 'monthly_salary');
    assert.equal(Number(empLogsRes.rows[0].amount), 20000);
    assert.equal(Number(empLogsRes.rows[0].balance_after), 70000);
    assert.equal(empLogsRes.rows[1].action_type, 'pay_tax');
    assert.equal(Number(empLogsRes.rows[1].amount), -5000);
    assert.equal(Number(empLogsRes.rows[1].balance_after), 65000);

    // Insufficient balance for Emperor tax -> error 400 and NO negative balance
    const poorEmpCreate = await createTestUser({
      username: `qa_pooremp_${ts}`,
      password: '123456',
      role: 'hoang-de',
      display_name: 'Poor Emperor QA',
    });
    assert.equal(poorEmpCreate.status, 201);
    const poorEmpId = poorEmpCreate.data.profile.id;
    const takeRes = await reqJson('/treasury/admin-adjust', {
      method: 'POST',
      token: adminToken,
      body: { profile_id: poorEmpId, action: 'take', amount: 46000, reason: `${testTag} reduce for insufficient tax test` },
    });
    assert.equal(takeRes.status, 200);
    assert.equal(takeRes.data.newSilverBalance, 4000);

    // Cannot over-deduct via admin adjust
    const overTake = await reqJson('/treasury/admin-adjust', {
      method: 'POST',
      token: adminToken,
      body: { profile_id: poorEmpId, action: 'take', amount: 5000, reason: `${testTag} over take` },
    });
    assert.equal(overTake.status, 400);

    const poorEmpToken = await loginTestUser(`qa_pooremp_${ts}`, '123456', 'hoang-de');
    const poorEmpTax = await reqJson('/treasury/pay-tax', { method: 'POST', token: poorEmpToken });
    assert.equal(poorEmpTax.status, 400);
    assert.match(poorEmpTax.data.error, /không đủ để đóng tô thuế/i);
    const poorEmpDb = await pgQuery('SELECT silver_balance FROM public.profiles WHERE id = $1', [poorEmpId]);
    assert.equal(Number(poorEmpDb.rows[0].silver_balance), 4000);

    // 3. Create Minh Gia head, slave, child, Co Gia outsider, no-clan outsider, and guest
    const head1Res = await createTestUser({
      username: `qa_minh_head1_${ts}`,
      password: '123456',
      role: 'the-gia-quan-lai',
      display_name: 'Minh Gia Chủ 1',
      clan_id: 'minh-gia',
      is_clan_head: true,
    });
    assert.equal(head1Res.status, 201);
    const head1Id = head1Res.data.profile.id;
    const head1Token = await loginTestUser(`qa_minh_head1_${ts}`);

    // Second head in Minh Gia without replace_existing_head must fail with 409
    const headDupRes = await createTestUser({
      username: `qa_minh_head2_${ts}`,
      password: '123456',
      role: 'the-gia',
      clan_id: 'minh-gia',
      is_clan_head: true,
      replace_existing_head: false,
    });
    assert.equal(headDupRes.status, 409);

    const slaveRes = await createTestUser({
      username: `qa_minh_slave_${ts}`,
      password: '123456',
      role: 'nguoi-dan',
      display_name: 'Minh Gia Nô',
      clan_id: 'minh-gia',
      is_clan_head: false,
    });
    assert.equal(slaveRes.status, 201);
    const slaveId = slaveRes.data.profile.id;
    const slaveToken = await loginTestUser(`qa_minh_slave_${ts}`);

    const childRes = await createTestUser({
      username: `qa_minh_child_${ts}`,
      password: '123456',
      role: 'the-gia',
      display_name: 'Minh Gia Công Tử',
      clan_id: 'minh-gia',
      is_clan_head: false,
    });
    assert.equal(childRes.status, 201);
    const childId = childRes.data.profile.id;
    const childToken = await loginTestUser(`qa_minh_child_${ts}`);

    const coRes = await createTestUser({
      username: `qa_co_member_${ts}`,
      password: '123456',
      role: 'the-gia',
      display_name: 'Cố Gia Thành Viên',
      clan_id: 'co-gia',
      is_clan_head: false,
    });
    assert.equal(coRes.status, 201);
    const coId = coRes.data.profile.id;
    const coToken = await loginTestUser(`qa_co_member_${ts}`);

    const outsiderRes = await createTestUser({
      username: `qa_outsider_${ts}`,
      password: '123456',
      role: 'nguoi-dan',
      clan_id: null,
    });
    assert.equal(outsiderRes.status, 201);
    const outsiderToken = await loginTestUser(`qa_outsider_${ts}`);

    const guestRes = await createTestUser({
      username: `qa_guest_${ts}`,
      password: '123456',
      role: 'khach-quan',
      clan_id: null,
    });
    assert.equal(guestRes.status, 201);
    const guestToken = await loginTestUser(`qa_guest_${ts}`);

    // 4. Cross-clan & role RBAC on Tư Khố
    assert.equal((await reqJson('/clans/minh-gia/treasury', { token: coToken })).status, 403);
    assert.equal((await reqJson('/clans/minh-gia/treasury', { token: outsiderToken })).status, 403);
    const outsiderMy = await reqJson('/clans/my-treasury', { token: outsiderToken });
    assert.equal(outsiderMy.status, 200);
    assert.equal(outsiderMy.data.hasClan, false);
    assert.equal(outsiderMy.data.clan, null);
    assert.equal(outsiderMy.data.canDeposit, false);
    assert.equal(outsiderMy.data.canWithdraw, false);
    assert.equal(outsiderMy.data.logs.length, 0);
    assert.equal((await reqJson('/clans/my-treasury', { token: guestToken })).status, 403);
    assert.equal(
      (await reqJson('/clans/minh-gia/treasury/deposit', { method: 'POST', token: coToken, body: { amount: 100 } })).status,
      403
    );

    // Cross-role: Emperor deposits to Vương Gia, but CANNOT view Minh Gia
    assert.equal((await reqJson('/clans/minh-gia/treasury', { token: empToken })).status, 403);
    const empVgDeposit = await reqJson('/clans/vuong-gia/treasury/deposit', {
      method: 'POST',
      token: empToken,
      body: { amount: 2000, note: `${testTag} emperor deposit vuong-gia` },
    });
    assert.equal(empVgDeposit.status, 200);
    assert.equal(empVgDeposit.data.newSilverBalance, 63000);
    assert.equal(
      empVgDeposit.data.newClanBalance,
      (initialClanBalances.get('vuong-gia') || 0) + 2000
    );

    // Minh Gia deposits & RBAC checks
    const startMinhBal = initialClanBalances.get('minh-gia') || 0;
    const slaveDep = await reqJson('/clans/minh-gia/treasury/deposit', {
      method: 'POST',
      token: slaveToken,
      body: { amount: 1000, note: `${testTag} slave deposit` },
    });
    assert.equal(slaveDep.status, 200);
    assert.equal(slaveDep.data.newSilverBalance, 4000);
    assert.equal(slaveDep.data.newClanBalance, startMinhBal + 1000);

    const headDep = await reqJson('/clans/minh-gia/treasury/deposit', {
      method: 'POST',
      token: head1Token,
      body: { amount: 3000, note: `${testTag} head deposit` },
    });
    assert.equal(headDep.status, 200);
    assert.equal(headDep.data.newSilverBalance, 7000);
    assert.equal(headDep.data.newClanBalance, startMinhBal + 4000);

    // Non-head member & Admin CANNOT withdraw or deposit to Tư Khố
    assert.equal(
      (
        await reqJson('/clans/minh-gia/treasury/withdraw', {
          method: 'POST',
          token: slaveToken,
          body: { amount: 500, spend_purpose: 'cap_con_cai', target_profile_id: childId },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await reqJson('/clans/minh-gia/treasury/deposit', {
          method: 'POST',
          token: adminToken,
          body: { amount: 500 },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await reqJson('/clans/minh-gia/treasury/withdraw', {
          method: 'POST',
          token: adminToken,
          body: { amount: 500, spend_purpose: 'tra_gia_no', target_profile_id: slaveId },
        })
      ).status,
      403
    );

    // Non-admin CANNOT read all-clans admin treasury-logs endpoint
    assert.equal((await reqJson('/clans/treasury-logs', { token: head1Token })).status, 403);

    // Invalid spend_purpose / self / wrong-clan target / over-balance
    assert.equal(
      (
        await reqJson('/clans/minh-gia/treasury/withdraw', {
          method: 'POST',
          token: head1Token,
          body: { amount: 500, spend_purpose: 'mua_do', target_profile_id: slaveId },
        })
      ).status,
      400
    );
    assert.equal(
      (
        await reqJson('/clans/minh-gia/treasury/withdraw', {
          method: 'POST',
          token: head1Token,
          body: { amount: 500, spend_purpose: 'cap_con_cai', target_profile_id: head1Id },
        })
      ).status,
      400
    );
    assert.equal(
      (
        await reqJson('/clans/minh-gia/treasury/withdraw', {
          method: 'POST',
          token: head1Token,
          body: { amount: 500, spend_purpose: 'tra_gia_no', target_profile_id: coId },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await reqJson('/clans/minh-gia/treasury/withdraw', {
          method: 'POST',
          token: head1Token,
          body: { amount: startMinhBal + 999999, spend_purpose: 'tra_gia_no', target_profile_id: slaveId },
        })
      ).status,
      400
    );

    // Valid withdrawals: tra_gia_no + cap_con_cai
    const w1 = await reqJson('/clans/minh-gia/treasury/withdraw', {
      method: 'POST',
      token: head1Token,
      body: {
        amount: 1500,
        spend_purpose: 'tra_gia_no',
        target_profile_id: slaveId,
        note: `${testTag} pay slave`,
      },
    });
    assert.equal(w1.status, 200);
    assert.equal(w1.data.newClanBalance, startMinhBal + 2500);
    assert.equal(w1.data.targetNewSilverBalance, 5500);

    const w2 = await reqJson('/clans/minh-gia/treasury/withdraw', {
      method: 'POST',
      token: head1Token,
      body: {
        amount: 1000,
        spend_purpose: 'cap_con_cai',
        target_profile_id: childId,
        note: `${testTag} allow child`,
      },
    });
    assert.equal(w2.status, 200);
    assert.equal(w2.data.newClanBalance, startMinhBal + 1500);
    assert.equal(w2.data.targetNewSilverBalance, 11000);

    // 5. Race condition test: if startMinhBal === 0, balance is now 1500. Try two concurrent 1000 withdrawals.
    const withdrawAmtRace = Math.floor((startMinhBal + 1500) * 0.7);
    const [rA, rB] = await Promise.all([
      reqJson('/clans/minh-gia/treasury/withdraw', {
        method: 'POST',
        token: head1Token,
        body: { amount: withdrawAmtRace, spend_purpose: 'cap_con_cai', target_profile_id: childId, note: `${testTag} race A` },
      }),
      reqJson('/clans/minh-gia/treasury/withdraw', {
        method: 'POST',
        token: head1Token,
        body: { amount: withdrawAmtRace, spend_purpose: 'cap_con_cai', target_profile_id: childId, note: `${testTag} race B` },
      }),
    ]);
    const statuses = [rA.status, rB.status].sort();
    assert.deepEqual(statuses, [200, 400], `Expected exactly one 200 and one 400 under race, got ${statuses}`);

    const afterRaceClan = await pgQuery("SELECT treasury_balance FROM public.clans WHERE id = 'minh-gia'");
    assert.ok(Number(afterRaceClan.rows[0].treasury_balance) >= 0, 'Clan balance must never go negative');

    // 6. Change clan head -> history log & old head immediately loses permission
    const changeHeadRes = await reqJson('/clans/minh-gia/head', {
      method: 'PUT',
      token: adminToken,
      body: { new_head_profile_id: childId, note: `${testTag} handoff head` },
    });
    assert.equal(changeHeadRes.status, 200);

    // Verify head history recorded
    const headHistRes = await reqJson('/clans/head-history?clan_id=minh-gia', { token: adminToken });
    assert.equal(headHistRes.status, 200);
    assert.ok(
      headHistRes.data.history.some(
        (h) => h.new_head_id === childId && h.previous_head_id === head1Id
      )
    );

    // Old head must now receive 403
    const revokedAttempt = await reqJson('/clans/minh-gia/treasury/withdraw', {
      method: 'POST',
      token: head1Token,
      body: { amount: 100, spend_purpose: 'tra_gia_no', target_profile_id: slaveId },
    });
    assert.equal(revokedAttempt.status, 403);

    // Admin read-only clan logs must contain our entries
    const adminClanLogs = await reqJson('/clans/treasury-logs?clan_id=minh-gia', { token: adminToken });
    assert.equal(adminClanLogs.status, 200);
    assert.equal(adminClanLogs.data.readOnly, true);
    assert.ok(adminClanLogs.data.logs.some((l) => l.note && l.note.includes(testTag)));

    // Confirm NiemQuan untouched
    if (niemBefore) {
      const niemAfterRes = await pgQuery(
        "SELECT id, username, role, silver_balance, clan_id, is_clan_head FROM public.profiles WHERE id = $1",
        [niemBefore.id]
      );
      assert.deepEqual(niemAfterRes.rows[0], niemBefore);
    }
  } finally {
    // Cleanup all test artifacts and restore clan balances so production DB remains spotless
    try {
      if (createdProfileIds.length > 0) {
        await pgQuery('DELETE FROM public.tax_records WHERE profile_id = ANY($1::uuid[])', [createdProfileIds]);
        await pgQuery('DELETE FROM public.monthly_salary_grants WHERE profile_id = ANY($1::uuid[])', [createdProfileIds]);
        await pgQuery('DELETE FROM public.treasury_logs WHERE profile_id = ANY($1::uuid[])', [createdProfileIds]);
        await pgQuery(
          'DELETE FROM public.clan_treasury_logs WHERE actor_profile_id = ANY($1::uuid[]) OR target_profile_id = ANY($1::uuid[])',
          [createdProfileIds]
        );
        await pgQuery(
          'DELETE FROM public.clan_head_history WHERE new_head_id = ANY($1::uuid[]) OR previous_head_id = ANY($1::uuid[])',
          [createdProfileIds]
        );
      }
      if (createdUsernames.length > 0) {
        await pgQuery('DELETE FROM public.user_activity_logs WHERE username = ANY($1::text[])', [createdUsernames]);
      }
      await pgQuery('DELETE FROM public.admin_activity_logs WHERE created_at >= $1 AND action_detail LIKE $2', [
        testStartIso,
        `%qa_%`,
      ]);
      await pgQuery('DELETE FROM public.admin_activity_logs WHERE created_at >= $1 AND action_detail LIKE $2', [
        testStartIso,
        `%${testTag}%`,
      ]);
      if (createdProfileIds.length > 0) {
        await pgQuery('DELETE FROM public.profiles WHERE id = ANY($1::uuid[])', [createdProfileIds]);
      }
      for (const [cid, origBal] of initialClanBalances.entries()) {
        await pgQuery('UPDATE public.clans SET treasury_balance = $1 WHERE id = $2', [origBal, cid]);
      }
    } catch (cleanupErr) {
      console.error('[Test Cleanup Error]', cleanupErr.message);
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    const currentPool = getPgPool();
    if (currentPool) {
      await currentPool.end().catch(() => {});
    }
  }
});
