const { Router } = require('express');
const {
  listClans,
  getMyClanTreasury,
  getClanTreasury,
  depositToClanTreasury,
  withdrawFromClanTreasury,
  changeClanHead,
  assignMemberClan,
  listClanHeadHistory,
  listAllClanTreasuryLogs,
} = require('../controllers/clan.controller');
const { requireAuth, requireAdmin, requireActiveCitizen } = require('../middlewares/auth.middleware');

const router = Router();

// Admin quản lý & kiểm tra (chỉ đọc Tư khố mọi gia)
router.get('/', requireAuth, requireAdmin, listClans);
router.get('/head-history', requireAuth, requireAdmin, listClanHeadHistory);
router.get('/treasury-logs', requireAuth, requireAdmin, listAllClanTreasuryLogs);
router.put('/assign-member', requireAuth, requireAdmin, assignMemberClan);
router.put('/:clanId/head', requireAuth, requireAdmin, changeClanHead);

// Thành viên thế gia xem & thao tác đúng Tư khố của gia mình
router.get('/my-treasury', requireAuth, requireActiveCitizen, getMyClanTreasury);
router.get('/:clanId/treasury', requireAuth, getClanTreasury);
router.post('/:clanId/treasury/deposit', requireAuth, requireActiveCitizen, depositToClanTreasury);
router.post('/:clanId/treasury/withdraw', requireAuth, requireActiveCitizen, withdrawFromClanTreasury);

module.exports = router;
