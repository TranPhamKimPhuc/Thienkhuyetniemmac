const { pgQuery } = require('./db');

const TAX_VAULT_ACCOUNT_USERNAME = 'Quản Trị Viên';
const CATEGORY_DON_RUT = 'don-rut-thue-dan';

const DEFAULT_ROLE_FINANCIAL_RULES = {
  'hoang-de': {
    id: 'hoang-de',
    order: '00',
    title: 'Vua (Hoàng Đế)',
    initialSilver: 50000,
    monthlySalary: 20000,
    officialMonthlyBonus: 0,
    monthlyIncomeText: '20.000 lượng / tháng',
    taxAmount: 5000,
    taxNote: 'Tô thuế định kỳ 5.000 lượng / tháng',
    landAcres: 100,
    landLabel: '100 mẫu hoàng gia',
    weeklyLandYield: 1000,
    isEmperor: true,
    desc: 'Vua (Hoàng Đế): Khởi tạo 50.000 lượng · Nguyệt bổng 20.000 lượng/tháng · Tô thuế 5.000 lượng/tháng · Đất 100 mẫu (+1.000 lượng/tuần) · Quản lý Quỹ Thuế Dân.',
  },
  'hoang-that': {
    id: 'hoang-that',
    order: '01',
    title: 'Hoàng Thất',
    initialSilver: 20000,
    monthlySalary: 10000,
    officialMonthlyBonus: 0,
    monthlyIncomeText: '10.000 lượng / tháng',
    taxAmount: 3500,
    taxNote: 'Thuế nhà nước 3.500 lượng (đã gồm phí nuôi binh & nô gia)',
    landAcres: 50,
    landLabel: '50 mẫu hoàng tộc',
    weeklyLandYield: 500,
    isEmperor: false,
    desc: 'Hoàng thất: Khởi tạo 20.000 lượng · Thu nhập tháng 10.000 lượng · Thuế nhà nước 3.500 lượng (đã gồm phí nuôi binh và phí nô gia) · Đất 50 mẫu (+500 lượng/tuần).',
  },
  'quan-trieu-dinh': {
    id: 'quan-trieu-dinh',
    order: '02',
    title: 'Quan Lại (Không thuộc Thế gia)',
    initialSilver: 10000,
    monthlySalary: 5000,
    officialMonthlyBonus: 0,
    monthlyIncomeText: '5.000 lượng / tháng',
    taxAmount: 1500,
    taxNote: 'Tô thuế định kỳ 1.500 lượng / tháng',
    landAcres: 20,
    landLabel: '20 mẫu quan điền',
    weeklyLandYield: 200,
    isEmperor: false,
    desc: 'Quan lại (không thuộc thế gia): Khởi tạo 10.000 lượng · Thu nhập tháng 5.000 lượng · Tô thuế 1.500 lượng · Đất 20 mẫu (+200 lượng/tuần).',
  },
  'the-gia': {
    id: 'the-gia',
    order: '03',
    title: 'Thế Gia',
    initialSilver: 10000,
    monthlySalary: 5000,
    officialMonthlyBonus: 0,
    monthlyIncomeText: '5.000 lượng / tháng',
    taxAmount: 1500,
    taxNote: 'Tô thuế định kỳ 1.500 lượng / tháng',
    landAcres: 20,
    landLabel: '20 mẫu tư điền thế gia',
    weeklyLandYield: 200,
    isEmperor: false,
    desc: 'Thế gia: Khởi tạo 10.000 lượng · Thu nhập tháng 5.000 lượng · Tô thuế 1.500 lượng · Đất 20 mẫu (+200 lượng/tuần) · Tham gia Tư Khố gia tộc.',
  },
  'the-gia-quan-lai': {
    id: 'the-gia-quan-lai',
    order: '03b',
    title: 'Quan Lại Thuộc Thế Gia',
    initialSilver: 10000,
    monthlySalary: 5000,
    officialMonthlyBonus: 2000,
    monthlyIncomeText: '5.000 lượng (+2.000 lượng thưởng quan lại)',
    taxAmount: 1500,
    taxNote: 'Tô thuế định kỳ 1.500 lượng / tháng',
    landAcres: 20,
    landLabel: '20 mẫu tư điền thế gia',
    weeklyLandYield: 200,
    isEmperor: false,
    desc: 'Quan lại thuộc thế gia: Khởi tạo 10.000 lượng · Thu nhập tháng 5.000 lượng (+2.000 lượng thưởng quan lại) · Tô thuế 1.500 lượng · Đất 20 mẫu (+200 lượng/tuần) · Tham gia Tư Khố gia tộc.',
  },
  'nguoi-dan': {
    id: 'nguoi-dan',
    order: '04',
    title: 'Dân Buôn / Dân Thường',
    initialSilver: 5000,
    monthlySalary: 2500,
    officialMonthlyBonus: 0,
    monthlyIncomeText: '2.500 lượng / tháng',
    taxAmount: 300,
    taxNote: 'Tô thuế định kỳ 300 lượng / tháng',
    landAcres: 2,
    landLabel: '2 mẫu dân điền',
    weeklyLandYield: 20,
    isEmperor: false,
    desc: 'Dân buôn / Dân thường: Khởi tạo 5.000 lượng · Thu nhập tháng 2.500 lượng · Tô thuế 300 lượng · Đất 2 mẫu (+20 lượng/tuần).',
  },
  'khach-quan': {
    id: 'khach-quan',
    order: '05',
    title: 'Khách Quan Ghé Thăm',
    initialSilver: 0,
    monthlySalary: 0,
    officialMonthlyBonus: 0,
    monthlyIncomeText: '0 lượng / tháng',
    taxAmount: 0,
    taxNote: 'Không áp dụng tô thuế',
    landAcres: 0,
    landLabel: 'Không có điền sản',
    weeklyLandYield: 0,
    isEmperor: false,
    desc: 'Khách quan ghé thăm kinh thành.',
  },
};

const DEFAULT_TAX_PENALTY_RULES = {
  normalMultiplier: 1,
  overdueOnceMultiplier: 2,
  overdueThreeTimesMultiplier: 3,
  taxOpenDays: 14, // Mở sổ tô thuế trong 2 tuần đầu mỗi tháng (ngày 01 - 14)
  timezone: 'Asia/Ho_Chi_Minh',
};

const DEFAULT_MARKET_RULES = {
  choDienFeeRate: 0.3,
  landCycleSeconds: 604800,
};

const DEFAULT_CLAN_SPEND_PURPOSES = [
  {
    id: 'tra_gia_no',
    label: 'Trả gia nô trong gia đình',
    description: 'Chi trả thù lao/bổng lộc cho gia nô thuộc thế gia',
  },
  {
    id: 'cap_con_cai',
    label: 'Cấp cho con cái thế gia',
    description: 'Cấp phát chi phí/bổng lộc cho con cái trong thế gia',
  },
];

const NON_PAYING_ROLES = new Set(['khach-quan', 'quan-tri-vien', 'kiem-duyet-vien']);
const ADMIN_ROLES = new Set(['quan-tri-vien', 'kiem-duyet-vien']);

function isEmperorProfile(p) {
  if (!p) return false;
  const role = String(p.role || p.role_id || '').toLowerCase();
  if (role === 'hoang-de') return true;
  if (role === 'hoang-that') {
    const rank = String(p.rank_title || '').toLowerCase();
    if (/thiên tử|hoàng đế|cửu ngũ/.test(rank)) return true;
  }
  return false;
}

function getEffectiveRoleId(profile) {
  if (!profile) return 'nguoi-dan';
  if (isEmperorProfile(profile)) return 'hoang-de';
  return profile.role || 'nguoi-dan';
}

function getCurrentMonthKey(timezone = 'Asia/Ho_Chi_Minh', date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
    }).formatToParts(date);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    if (year && month) return `${year}-${month}`;
  } catch {
    // fallback below
  }
  const d = new Date(date.getTime() + 7 * 3600 * 1000);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getPreviousMonthKey(monthKey) {
  const match = String(monthKey || '').match(/^(\d{4})-(\d{2})$/);
  if (!match) return '';
  let year = Number(match[1]);
  let month = Number(match[2]) - 1;
  if (month <= 0) {
    month = 12;
    year -= 1;
  }
  return `${year}-${String(month).padStart(2, '0')}`;
}

function getDayOfMonthInTimezone(timezone = 'Asia/Ho_Chi_Minh', date = new Date()) {
  try {
    const dayStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      day: '2-digit',
    }).format(date);
    return Number(dayStr) || 1;
  } catch {
    return new Date(date.getTime() + 7 * 3600 * 1000).getUTCDate();
  }
}

function computeTaxMultiplier(overdueCount, penaltyRules = DEFAULT_TAX_PENALTY_RULES) {
  const count = Number(overdueCount) || 0;
  if (count >= 3) return Number(penaltyRules.overdueThreeTimesMultiplier) || 3;
  if (count >= 1) return Number(penaltyRules.overdueOnceMultiplier) || 2;
  return Number(penaltyRules.normalMultiplier) || 1;
}

function isWithinTaxOpenWindow(dayOfMonth, penaltyRules = DEFAULT_TAX_PENALTY_RULES) {
  const day = Number(dayOfMonth) || 1;
  const openDays = Number(penaltyRules?.taxOpenDays) || 14;
  return day >= 1 && day <= openDays;
}

function parsePositiveInt(val) {
  if (typeof val === 'number') {
    return Number.isSafeInteger(val) && val > 0 ? val : null;
  }
  const str = String(val ?? '').trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

/**
 * Tải cấu hình kinh tế từ bảng economy_config (fallback an toàn về mặc định nếu chưa có trong DB)
 */
async function loadEconomyConfig(client = null) {
  const merged = {
    roleFinancialRules: structuredClone(DEFAULT_ROLE_FINANCIAL_RULES),
    taxPenaltyRules: { ...DEFAULT_TAX_PENALTY_RULES },
    marketRules: { ...DEFAULT_MARKET_RULES },
    clanSpendPurposes: [...DEFAULT_CLAN_SPEND_PURPOSES],
  };

  try {
    const exec = client ? client.query.bind(client) : pgQuery;
    const res = await exec('SELECT config_key, config_value FROM public.economy_config');
    for (const row of res.rows || []) {
      if (row.config_key === 'role_financial_rules' && row.config_value && typeof row.config_value === 'object') {
        for (const [k, v] of Object.entries(row.config_value)) {
          merged.roleFinancialRules[k] = {
            ...(merged.roleFinancialRules[k] || {}),
            ...v,
          };
        }
      } else if (row.config_key === 'tax_penalty_rules' && row.config_value) {
        merged.taxPenaltyRules = { ...merged.taxPenaltyRules, ...row.config_value };
      } else if (row.config_key === 'market_rules' && row.config_value) {
        merged.marketRules = { ...merged.marketRules, ...row.config_value };
      } else if (row.config_key === 'clan_spend_purposes' && Array.isArray(row.config_value)) {
        merged.clanSpendPurposes = row.config_value;
      }
    }
  } catch {
    // fallback cleanly to defaults if table unavailable in isolated unit test
  }

  return merged;
}

function getRoleRuleFromConfig(config, profile) {
  const effRole = getEffectiveRoleId(profile);
  const rules = config?.roleFinancialRules || DEFAULT_ROLE_FINANCIAL_RULES;
  return rules[effRole] || rules['nguoi-dan'] || DEFAULT_ROLE_FINANCIAL_RULES['nguoi-dan'];
}

module.exports = {
  TAX_VAULT_ACCOUNT_USERNAME,
  CATEGORY_DON_RUT,
  DEFAULT_ROLE_FINANCIAL_RULES,
  DEFAULT_TAX_PENALTY_RULES,
  DEFAULT_MARKET_RULES,
  DEFAULT_CLAN_SPEND_PURPOSES,
  NON_PAYING_ROLES,
  ADMIN_ROLES,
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
};
