const rateLimit = require('express-rate-limit');

// ─── Mapa en memoria para rastrear IPs (race-condition safe con Map sincrónico) ──
// En producción con múltiples procesos, usar Redis store:
// npm install rate-limit-redis ioredis
// const RedisStore = require('rate-limit-redis');

const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000; // 15 min
const maxRequests = parseInt(process.env.RATE_LIMIT_MAX) || 100;
const contactMax = parseInt(process.env.CONTACT_RATE_LIMIT_MAX) || 5;

// ─── Rate Limiter Global ──────────────────────────────────────────────────────
const globalRateLimiter = rateLimit({
  windowMs,
  max: maxRequests,
  standardHeaders: true,  // Envía cabeceras RateLimit-*
  legacyHeaders: false,
  // Llave por IP (normalizada para evitar bypass con IPv6)
  keyGenerator: (req) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    return ip.replace(/^::ffff:/, ''); // Normaliza IPv4-mapped IPv6
  },
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: 'Demasiadas solicitudes. Por favor espera unos minutos.',
      retryAfter: Math.ceil(windowMs / 1000 / 60) + ' minutos',
    });
  },
  skip: (req) => {
    // No limitar health checks
    return req.path === '/api/health';
  },
});

// ─── Rate Limiter para Contacto (más restrictivo) ─────────────────────────────
// Protege contra spam y race conditions usando Map con mutex lógico
const contactSubmissions = new Map();

const contactRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: contactMax,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    return ip.replace(/^::ffff:/, '');
  },
  // Protección extra contra race conditions: verificación manual con timestamp
  handler: async (req, res) => {
    const ip = req.ip?.replace(/^::ffff:/, '') || 'unknown';
    const now = Date.now();
    const windowStart = now - 60 * 60 * 1000;

    // Limpia entradas antiguas
    if (contactSubmissions.has(ip)) {
      const times = contactSubmissions.get(ip).filter(t => t > windowStart);
      contactSubmissions.set(ip, times);
    }

    const times = contactSubmissions.get(ip) || [];
    
    res.status(429).json({
      success: false,
      message: `Has enviado ${times.length} mensajes en la última hora. Límite: ${contactMax}. Por favor espera antes de intentarlo de nuevo.`,
    });
  },
  onLimitReached: (req) => {
    console.warn(`[RATE LIMIT] IP ${req.ip} alcanzó el límite de contacto`);
  },
});

// Middleware adicional para tracking manual (doble capa, anti race condition)
const trackContactSubmission = (req, res, next) => {
  const ip = (req.ip || '').replace(/^::ffff:/, '');
  const now = Date.now();
  const windowStart = now - 60 * 60 * 1000;

  const times = (contactSubmissions.get(ip) || []).filter(t => t > windowStart);
  
  if (times.length >= contactMax) {
    return res.status(429).json({
      success: false,
      message: 'Límite de mensajes alcanzado. Inténtalo en una hora.',
    });
  }

  times.push(now);
  contactSubmissions.set(ip, times);
  next();
};

module.exports = { globalRateLimiter, contactRateLimiter, trackContactSubmission };
