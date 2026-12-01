const { Router } = require('express');
const {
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
} = require('../controllers/treasury.controller');
const { requireAuth, requireAdmin, requireActiveCitizen } = require('../middlewares/auth.middleware');

const router = Router();

router.get('/config', getConfig);
router.get('/overview', requireAuth, requireActiveCitizen, getUserOverview);

// Luồng giao dịch công dân (bao gồm cả Hoàng Đế cho thuế 5.000 & lương 20.000)
router.post('/pay-tax', requireAuth, requireActiveCitizen, payTax);
router.post('/transfer', requireAuth, requireActiveCitizen, transferSilver);
router.post('/land-yield', requireAuth, requireActiveCitizen, claimLandYield);
router.post('/market/cho-dien', requireAuth, requireActiveCitizen, buyChoDienItem);
router.post('/market/night-trade', requireAuth, requireActiveCitizen, nightMarketTrade);
router.post('/vault/petition', requireAuth, requireActiveCitizen, submitVaultPetition);

// Luồng quản trị Admin
router.get('/admin-overview', requireAuth, requireAdmin, getAdminOverview);
router.post('/grant-monthly-salary', requireAuth, requireAdmin, grantMonthlySalary);
router.post('/admin-adjust', requireAuth, requireAdmin, adminAdjustSilver);
router.post('/deposit-collected-tax', requireAuth, requireAdmin, depositCollectedTaxToVault);
router.post('/vault/petitions/:id/approve', requireAuth, requireAdmin, approveVaultPetition);
router.post('/vault/petitions/:id/reject', requireAuth, requireAdmin, rejectVaultPetition);

module.exports = router;
