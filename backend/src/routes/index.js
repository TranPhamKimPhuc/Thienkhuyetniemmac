const { Router } = require('express');
const healthRoute = require('./health.route');
const authRoute = require('./auth.route');
const clanRoute = require('./clan.route');
const treasuryRoute = require('./treasury.route');

const router = Router();

router.use('/health', healthRoute);
router.use('/auth', authRoute);
router.use('/clans', clanRoute);
router.use('/treasury', treasuryRoute);

module.exports = router;
