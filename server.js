require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const path = require('path');

const { globalRateLimiter, contactRateLimiter } = require('./middleware/rateLimiter');
const { contactValidator } = require('./middleware/validators');
const contactController = require('./controllers/contactController');
const toursRouter = require('./routes/tours');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── SEGURIDAD: Cabeceras HTTP ─────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// ─── CORS ───────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',');
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
  credentials: false,
}));

// ─── COMPRESIÓN & PARSEO ─────────────────────────────────────────────────────
app.use(compression());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ─── SANITIZACIÓN ────────────────────────────────────────────────────────────
app.use(mongoSanitize());  // Previene inyección NoSQL
app.use(hpp());            // Previene contaminación de parámetros HTTP

// ─── RATE LIMITING GLOBAL ────────────────────────────────────────────────────
app.use(globalRateLimiter);

// ─── LOGGER ──────────────────────────────────────────────────────────────────
app.use(requestLogger);

// ─── ARCHIVOS ESTÁTICOS ──────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '7d' : '0',
  etag: true,
}));

// ─── RUTAS ───────────────────────────────────────────────────────────────────
app.use('/api/tours', toursRouter);

// Contacto con rate limit específico + validación
app.post(
  '/api/contact',
  contactRateLimiter,
  contactValidator,
  contactController.send
);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Ruta 404 para API
app.all('/api/*', (req, res) => {
  res.status(404).json({ success: false, message: 'Ruta no encontrada' });
});

// SPA fallback — sirve index.html para cualquier ruta desconocida
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── MANEJO DE ERRORES ───────────────────────────────────────────────────────
app.use(errorHandler);

// ─── ARRANQUE ────────────────────────────────────────────────────────────────
const server = app.listen(PORT, () => {
  console.log(`\n🌴 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`   Entorno: ${process.env.NODE_ENV || 'development'}\n`);
});

// Cierre graceful
process.on('SIGTERM', () => {
  console.log('SIGTERM recibido. Cerrando servidor...');
  server.close(() => {
    console.log('Servidor cerrado.');
    process.exit(0);
  });
});

process.on('unhandledRejection', (err) => {
  console.error('Error no manejado:', err.message);
  server.close(() => process.exit(1));
});

module.exports = app;
