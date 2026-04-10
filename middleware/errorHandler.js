const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Error interno del servidor';

  // Errores de CORS
  if (err.message && err.message.includes('CORS')) {
    statusCode = 403;
    message = 'Origen no permitido.';
  }

  // No exponer detalles internos en producción
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'Ocurrió un error. Por favor inténtalo de nuevo.';
  }

  console.error(`[ERROR] ${statusCode} - ${err.message} | ${req.method} ${req.path}`);

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
