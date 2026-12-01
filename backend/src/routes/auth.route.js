const { Router } = require('express');
const {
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
} = require('../controllers/auth.controller');
const { requireAuth, requireAdmin, requireSuperAdmin } = require('../middlewares/auth.middleware');

const router = Router();

router.post('/login', login);
router.get('/me', requireAuth, getMe);
router.get('/profiles', requireAuth, requireAdmin, listProfiles);
router.post('/profiles', requireAuth, requireAdmin, createProfile);
router.delete('/profiles/:id', requireAuth, requireAdmin, deleteProfile);
router.get('/activity-logs', requireAuth, requireAdmin, listActivityLogs);
router.post('/activity-logs', requireAuth, requireAdmin, createActivityLog);
router.get('/user-activity-logs', requireAuth, requireAdmin, listUserActivityLogs);
router.post('/user-activity-logs', createUserActivityLog);
router.delete('/activity-logs', requireAuth, requireSuperAdmin, clearAllActivityLogs);

module.exports = router;
