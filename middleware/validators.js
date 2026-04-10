const { body, validationResult } = require('express-validator');

// ─── Sanitizador de texto genérico ───────────────────────────────────────────
const sanitizeText = (value) => {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .replace(/[<>]/g, '')          // Elimina tags HTML básicos
    .replace(/javascript:/gi, '')  // Previene javascript: URIs
    .replace(/on\w+\s*=/gi, '')    // Elimina event handlers inline
    .substring(0, 2000);           // Limita longitud
};

// ─── Validaciones del formulario de contacto ──────────────────────────────────
const contactValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('El nombre es obligatorio.')
    .isLength({ min: 2, max: 100 }).withMessage('El nombre debe tener entre 2 y 100 caracteres.')
    .matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/).withMessage('El nombre solo puede contener letras.')
    .customSanitizer(sanitizeText),

  body('email')
    .trim()
    .notEmpty().withMessage('El correo electrónico es obligatorio.')
    .isEmail().withMessage('Ingresa un correo electrónico válido.')
    .normalizeEmail()
    .isLength({ max: 254 }).withMessage('Correo demasiado largo.'),

  body('phone')
    .optional({ checkFalsy: true })
    .trim()
    .matches(/^[\d\s\+\-\(\)]{7,20}$/).withMessage('Formato de teléfono inválido.')
    .isLength({ max: 20 }),

  body('tour')
    .optional({ checkFalsy: true })
    .trim()
    .isIn([
      '', 'cenotes', 'chichen-itza', 'uxmal', 'muyil', 'celestun',
      'izamal', 'bacalar', 'holbox', 'coba', 'merida-city',
    ]).withMessage('Tour seleccionado no válido.'),

  body('message')
    .trim()
    .notEmpty().withMessage('El mensaje es obligatorio.')
    .isLength({ min: 10, max: 1000 }).withMessage('El mensaje debe tener entre 10 y 1000 caracteres.')
    .customSanitizer(sanitizeText),

  body('honeypot')
    .custom((value) => {
      if (value && value.trim() !== '') {
        throw new Error('Bot detectado.');
      }
      return true;
    }),

  // Middleware que maneja los errores de validación
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        success: false,
        message: 'Por favor corrige los errores en el formulario.',
        errors: errors.array().map(e => ({ field: e.path, message: e.msg })),
      });
    }
    next();
  },
];

module.exports = { contactValidator };
