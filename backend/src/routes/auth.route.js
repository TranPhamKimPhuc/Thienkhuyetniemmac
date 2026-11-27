const { Router } = require('express');
const {
  login,
  listProfiles,
  createProfile,
  deleteProfile,
  listActivityLogs,
  createActivityLog,
  listUserActivityLogs,
  createUserActivityLog,
  clearAllActivityLogs,
} = require('../controllers/auth.controller');

const router = Router();

router.post('/login', login);
router.get('/profiles', listProfiles);
router.post('/profiles', createProfile);
router.delete('/profiles/:id', deleteProfile);
router.get('/activity-logs', listActivityLogs);
router.post('/activity-logs', createActivityLog);
router.get('/user-activity-logs', listUserActivityLogs);
router.post('/user-activity-logs', createUserActivityLog);
router.delete('/activity-logs', clearAllActivityLogs);

module.exports = router;
