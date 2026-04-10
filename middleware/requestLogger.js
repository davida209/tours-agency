const requestLogger = (req, res, next) => {
  if (process.env.NODE_ENV === 'production') return next();

  const start = Date.now();
  const { method, path, ip } = req;

  res.on('finish', () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    const color = status >= 500 ? '\x1b[31m'
      : status >= 400 ? '\x1b[33m'
      : status >= 300 ? '\x1b[36m'
      : '\x1b[32m';
    console.log(`${color}[${method}] ${path} → ${status} (${duration}ms)\x1b[0m`);
  });

  next();
};

module.exports = requestLogger;
