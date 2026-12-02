require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const { ensurePgPool, pgQuery, getPgPool } = require('../src/config/db');

const SUPABASE_URL = (process.env.SUPABASE_URL || 'https://qnwluswhjevtcejvdunh.supabase.co').replace(/\/+$/, '');
const ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_HLDHXjRr4mv12VUqIwHbqw_TxMXLkOf';

async function callRpc(action, token = null, payload = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/hsqlq_rpc`, {
    method: 'POST',
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_action: action,
      p_token: token,
      p_payload: payload,
    }),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  if (!res.ok) {
    const rawMsg = data?.message || data?.error || `HTTP ${res.status}`;
    const m = String(rawMsg).match(/^HTTP_(\d{3}):([\s\S]+)$/);
    return {
      ok: false,
      status: m ? Number(m[1]) : res.status,
      error: m ? m[2].trim() : rawMsg,
    };
  }
  return { ok: true, status: 200, data };
}

test('Live Supabase PostgREST hsqlq_rpc gateway (Vercel static fallback) end-to-end', async (t) => {
  const pool = await ensurePgPool();
  if (!pool) {
    if (process.env.ALLOW_SKIP_DB_TESTS === '1') {
      t.skip('Offline mode');
      return;
    }
    assert.fail('Postgres unavailable');
  }

  const ts = Date.now();
  const createdIds = [];
  const createdUsernames = [];
  const testTag = `RPC_QA_${ts}`;
  const testStartIso = new Date().toISOString();
  const clansBefore = await pgQuery('SELECT id, treasury_balance FROM public.clans');
  const clanBalMap = new Map((clansBefore.rows || []).map((c) => [c.id, Number(c.treasury_balance) || 0]));

  try {
    // 1. Public config
    const cfgRes = await callRpc('treasury.config');
    assert.equal(cfgRes.ok, true, JSON.stringify(cfgRes));
    assert.equal(cfgRes.data.roleFinancialRules['hoang-de'].taxAmount, 5000);
    assert.equal(cfgRes.data.roleFinancialRules['hoang-de'].monthlySalary, 20000);

    // 2. Reject forged/missing token
    const unauth = await callRpc('auth.list_profiles', 'forged.token.sig');
    assert.equal(unauth.ok, false);
    assert.equal(unauth.status, 401);

    // 3. Admin login
    const adminLogin = await callRpc('auth.login', null, {
      username: 'Quản Trị Viên',
      password: '123456',
      role_id: 'quan-tri-vien',
    });
    assert.equal(adminLogin.ok, true, JSON.stringify(adminLogin));
    const adminToken = adminLogin.data.token;
    assert.ok(adminToken);

    // 4. Admin creates Emperor + Minh Gia head + Minh Gia slave
    const empCreate = await callRpc('auth.create_profile', adminToken, {
      username: `rpc_emp_${ts}`,
      password: '123456',
      role: 'hoang-de',
      clan_id: 'vuong-gia',
    });
    assert.equal(empCreate.ok, true, JSON.stringify(empCreate));
    const empId = empCreate.data.profile.id;
    createdIds.push(empId);
    createdUsernames.push(`rpc_emp_${ts}`);

    const headCreate = await callRpc('auth.create_profile', adminToken, {
      username: `rpc_head_${ts}`,
      password: '123456',
      role: 'the-gia-quan-lai',
      clan_id: 'minh-gia',
      is_clan_head: true,
    });
    assert.equal(headCreate.ok, true, JSON.stringify(headCreate));
    const headId = headCreate.data.profile.id;
    createdIds.push(headId);
    createdUsernames.push(`rpc_head_${ts}`);

    const slaveCreate = await callRpc('auth.create_profile', adminToken, {
      username: `rpc_slave_${ts}`,
      password: '123456',
      role: 'nguoi-dan',
      clan_id: 'minh-gia',
      is_clan_head: false,
    });
    assert.equal(slaveCreate.ok, true, JSON.stringify(slaveCreate));
    const slaveId = slaveCreate.data.profile.id;
    createdIds.push(slaveId);
    createdUsernames.push(`rpc_slave_${ts}`);

    const empLogin = await callRpc('auth.login', null, { username: `rpc_emp_${ts}`, password: '123456' });
    const headLogin = await callRpc('auth.login', null, { username: `rpc_head_${ts}`, password: '123456' });
    const slaveLogin = await callRpc('auth.login', null, { username: `rpc_slave_${ts}`, password: '123456' });
    assert.equal(empLogin.ok && headLogin.ok && slaveLogin.ok, true);

    // Non-admin blocked from admin_overview
    const nonAdminOverview = await callRpc('treasury.admin_overview', headLogin.data.token);
    assert.equal(nonAdminOverview.ok, false);
    assert.equal(nonAdminOverview.status, 403);

    // Admin overview works
    const adminOverview = await callRpc('treasury.admin_overview', adminToken);
    assert.equal(adminOverview.ok, true, JSON.stringify(adminOverview));

    // Emperor salary (+20.000) & tax (-5.000)
    const salRes = await callRpc('treasury.grant_monthly_salary', adminToken, {
      mode: 'single',
      profile_id: empId,
    });
    assert.equal(salRes.ok, true, JSON.stringify(salRes));
    assert.equal(salRes.data.totalGranted, 20000);

    const taxRes = await callRpc('treasury.pay_tax', empLogin.data.token);
    assert.equal(taxRes.ok, true, JSON.stringify(taxRes));
    assert.equal(taxRes.data.paidAmount, 5000);
    assert.equal(taxRes.data.newSilverBalance, 65000);

    // Tư Khố deposit & withdraw + RBAC check
    const depRes = await callRpc('clans.deposit', slaveLogin.data.token, {
      clan_id: 'minh-gia',
      amount: 1000,
      note: `${testTag} dep`,
    });
    assert.equal(depRes.ok, true, JSON.stringify(depRes));

    const slaveWit = await callRpc('clans.withdraw', slaveLogin.data.token, {
      clan_id: 'minh-gia',
      amount: 200,
      spend_purpose: 'cap_con_cai',
      target_profile_id: headId,
    });
    assert.equal(slaveWit.ok, false);
    assert.equal(slaveWit.status, 403);

    const headWit = await callRpc('clans.withdraw', headLogin.data.token, {
      clan_id: 'minh-gia',
      amount: 600,
      spend_purpose: 'tra_gia_no',
      target_profile_id: slaveId,
      note: `${testTag} wit`,
    });
    assert.equal(headWit.ok, true, JSON.stringify(headWit));
    assert.equal(headWit.data.targetNewSilverBalance, 4600);

    // Admin read-only clan logs
    const admClanLogs = await callRpc('clans.treasury_logs', adminToken, { clan_id: 'minh-gia' });
    assert.equal(admClanLogs.ok, true);
    assert.equal(admClanLogs.data.readOnly, true);
    assert.ok(admClanLogs.data.logs.some((l) => l.note && l.note.includes(testTag)));

    // Verify private clan treasury details are NOT leaked in personal treasuryLogs or public activityLogs
    const slaveOverview = await callRpc('treasury.user_overview', slaveLogin.data.token, {});
    assert.equal(slaveOverview.ok, true);
    assert.ok(Array.isArray(slaveOverview.data.userActivityLogs), 'userActivityLogs must be an array');
    const leakedTreasuryNote = (slaveOverview.data.treasuryLogs || []).some((l) =>
      /tư khố/i.test(String(l.note || ''))
    );
    const leakedActivity = slaveOverview.data.userActivityLogs.some((l) =>
      /tư khố/i.test(String(l.action_detail || ''))
    );
    assert.equal(leakedTreasuryNote, false, 'treasury_logs must not leak private clan treasury');
    assert.equal(leakedActivity, false, 'public user_activity_logs must not leak private clan treasury');
  } finally {
    try {
      if (createdIds.length > 0) {
        await pgQuery('DELETE FROM public.tax_records WHERE profile_id = ANY($1::uuid[])', [createdIds]);
        await pgQuery('DELETE FROM public.monthly_salary_grants WHERE profile_id = ANY($1::uuid[])', [createdIds]);
        await pgQuery('DELETE FROM public.treasury_logs WHERE profile_id = ANY($1::uuid[])', [createdIds]);
        await pgQuery(
          'DELETE FROM public.clan_treasury_logs WHERE actor_profile_id = ANY($1::uuid[]) OR target_profile_id = ANY($1::uuid[])',
          [createdIds]
        );
        await pgQuery(
          'DELETE FROM public.clan_head_history WHERE new_head_id = ANY($1::uuid[]) OR previous_head_id = ANY($1::uuid[])',
          [createdIds]
        );
      }
      if (createdUsernames.length > 0) {
        await pgQuery('DELETE FROM public.user_activity_logs WHERE username = ANY($1::text[])', [createdUsernames]);
      }
      await pgQuery('DELETE FROM public.admin_activity_logs WHERE created_at >= $1 AND action_detail LIKE $2', [
        testStartIso,
        `%rpc_%`,
      ]);
      if (createdIds.length > 0) {
        await pgQuery('DELETE FROM public.profiles WHERE id = ANY($1::uuid[])', [createdIds]);
      }
      for (const [cid, bal] of clanBalMap.entries()) {
        await pgQuery('UPDATE public.clans SET treasury_balance = $1 WHERE id = $2', [bal, cid]);
      }
    } catch (e) {
      console.error('[RPC Test Cleanup Error]', e.message);
    }
    const poolEnd = getPgPool();
    if (poolEnd) await poolEnd.end().catch(() => {});
  }
});
