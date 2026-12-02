const test = require('node:test');
const assert = require('node:assert/strict');

const {
  DEFAULT_ROLE_FINANCIAL_RULES,
  DEFAULT_TAX_PENALTY_RULES,
  DEFAULT_CLAN_SPEND_PURPOSES,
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
} = require('../src/config/economy');

test('Centralized economy config: Emperor tax 5000 & monthly salary 20000', () => {
  const emperorRule = DEFAULT_ROLE_FINANCIAL_RULES['hoang-de'];
  assert.ok(emperorRule, 'hoang-de rule must exist');
  assert.equal(emperorRule.taxAmount, 5000);
  assert.equal(emperorRule.monthlySalary, 20000);
  assert.equal(emperorRule.officialMonthlyBonus, 0);
  assert.equal(emperorRule.isEmperor, true);

  assert.equal(DEFAULT_ROLE_FINANCIAL_RULES['hoang-that'].taxAmount, 3500);
  assert.equal(DEFAULT_ROLE_FINANCIAL_RULES['hoang-that'].monthlySalary, 10000);
  assert.equal(DEFAULT_ROLE_FINANCIAL_RULES['the-gia-quan-lai'].monthlySalary, 5000);
  assert.equal(DEFAULT_ROLE_FINANCIAL_RULES['the-gia-quan-lai'].officialMonthlyBonus, 2000);
  assert.equal(DEFAULT_ROLE_FINANCIAL_RULES['nguoi-dan'].taxAmount, 300);
  assert.equal(DEFAULT_ROLE_FINANCIAL_RULES['nguoi-dan'].monthlySalary, 2500);

  const purposeIds = DEFAULT_CLAN_SPEND_PURPOSES.map((p) => p.id);
  assert.deepEqual(purposeIds, ['tra_gia_no', 'cap_con_cai']);
});

test('isEmperorProfile strictly avoids username/display_name false positives', () => {
  assert.equal(isEmperorProfile({ role: 'hoang-de', username: 'thientu' }), true);
  assert.equal(
    isEmperorProfile({ role: 'hoang-that', username: 'legacyEmp', rank_title: 'Cửu Ngũ Chí Tôn · Hoàng Đế' }),
    true
  );

  // Old buggy heuristic matched substring 'admin' or 'vua' in username/display_name
  assert.equal(isEmperorProfile({ role: 'nguoi-dan', username: 'VuAn', display_name: 'Vua Buôn' }), false);
  assert.equal(isEmperorProfile({ role: 'the-gia', username: 'admin_fan', display_name: 'Minh Gia' }), false);
  assert.equal(isEmperorProfile({ role: 'quan-tri-vien', username: 'Quản Trị Viên' }), false);
  assert.equal(isEmperorProfile({ role: 'hoang-that', username: 'NiemQuan', rank_title: 'Quận Vương' }), false);

  assert.equal(getEffectiveRoleId({ role: 'hoang-de' }), 'hoang-de');
  assert.equal(getEffectiveRoleId({ role: 'the-gia' }), 'the-gia');
});

test('Asia/Ho_Chi_Minh timezone boundary and previous month calculation', () => {
  // 2026-04-30 17:30 UTC == 2026-05-01 00:30 UTC+7 (already May in Vietnam)
  const utcBoundary = new Date('2026-04-30T17:30:00.000Z');
  assert.equal(getCurrentMonthKey('Asia/Ho_Chi_Minh', utcBoundary), '2026-05');
  assert.equal(getDayOfMonthInTimezone('Asia/Ho_Chi_Minh', utcBoundary), 1);

  assert.equal(getPreviousMonthKey('2026-01'), '2025-12');
  assert.equal(getPreviousMonthKey('2026-05'), '2026-04');
  assert.equal(getPreviousMonthKey('invalid'), '');
});

test('Tax penalty multipliers, 2-week open window (days 1-14), and positive integer validation', () => {
  assert.equal(DEFAULT_TAX_PENALTY_RULES.taxOpenDays, 14);
  assert.equal(isWithinTaxOpenWindow(1, DEFAULT_TAX_PENALTY_RULES), true);
  assert.equal(isWithinTaxOpenWindow(2, DEFAULT_TAX_PENALTY_RULES), true);
  assert.equal(isWithinTaxOpenWindow(14, DEFAULT_TAX_PENALTY_RULES), true);
  assert.equal(isWithinTaxOpenWindow(15, DEFAULT_TAX_PENALTY_RULES), false);
  assert.equal(isWithinTaxOpenWindow(31, DEFAULT_TAX_PENALTY_RULES), false);

  assert.equal(computeTaxMultiplier(0, DEFAULT_TAX_PENALTY_RULES), 1);
  assert.equal(computeTaxMultiplier(1, DEFAULT_TAX_PENALTY_RULES), 2);
  assert.equal(computeTaxMultiplier(2, DEFAULT_TAX_PENALTY_RULES), 2);
  assert.equal(computeTaxMultiplier(3, DEFAULT_TAX_PENALTY_RULES), 3);
  assert.equal(computeTaxMultiplier(5, DEFAULT_TAX_PENALTY_RULES), 3);

  assert.equal(parsePositiveInt(5000), 5000);
  assert.equal(parsePositiveInt('20000'), 20000);
  assert.equal(parsePositiveInt(0), null);
  assert.equal(parsePositiveInt(-500), null);
  assert.equal(parsePositiveInt(12.5), null);
  assert.equal(parsePositiveInt('12.5'), null);
  assert.equal(parsePositiveInt('100abc'), null);
  assert.equal(parsePositiveInt(''), null);
  assert.equal(parsePositiveInt(null), null);
  assert.equal(parsePositiveInt(NaN), null);
  assert.equal(parsePositiveInt(Infinity), null);
});

test('loadEconomyConfig merges DB overrides dynamically and falls back safely', async () => {
  const mockClient = {
    async query() {
      return {
        rows: [
          {
            config_key: 'role_financial_rules',
            config_value: {
              'hoang-de': { taxAmount: 5000, monthlySalary: 20000 },
            },
          },
          {
            config_key: 'tax_penalty_rules',
            config_value: { timezone: 'Asia/Ho_Chi_Minh', paymentDeadlineDay: 10 },
          },
        ],
      };
    },
  };

  const cfg = await loadEconomyConfig(mockClient);
  assert.equal(cfg.taxPenaltyRules.paymentDeadlineDay, 10);
  assert.equal(getRoleRuleFromConfig(cfg, { role: 'hoang-de' }).taxAmount, 5000);
  assert.equal(getRoleRuleFromConfig(cfg, { role: 'hoang-de' }).monthlySalary, 20000);

  const failingClient = {
    async query() {
      throw new Error('DB down');
    },
  };
  const fallbackCfg = await loadEconomyConfig(failingClient);
  assert.equal(fallbackCfg.roleFinancialRules['hoang-de'].monthlySalary, 20000);
  assert.equal(fallbackCfg.clanSpendPurposes.length, 2);
});
