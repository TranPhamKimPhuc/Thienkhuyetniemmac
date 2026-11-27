function notFoundHandler(req, res) {
  res.status(404).json({
    status: 'error',
    message: `Không tìm thấy đường dẫn: ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  console.error('[Backend Error]', err.stack || err.message);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    message: err.message || 'Lỗi máy chủ nội bộ',
  });
}

module.exports = { notFoundHandler, errorHandler };
