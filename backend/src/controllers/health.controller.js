const { getDbStatus } = require('../config/db');

function getHealth(req, res) {
  res.json({
    status: 'ok',
    message: 'Backend kết nối thành công!',
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
}

module.exports = { getHealth };
