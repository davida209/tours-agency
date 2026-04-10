const nodemailer = require('nodemailer');
const { v4: uuidv4 } = require('uuid');

// Crear transportador de email
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production',
    },
  });
};

// Plantilla HTML del email recibido
const buildAdminEmail = (data, refId) => `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Nuevo Contacto</title></head>
<body style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a3a2a; padding: 20px; text-align: center;">
    <h1 style="color: #e8c06a; margin: 0;">Nueva Consulta de Tour</h1>
    <p style="color: #9fd4b0; margin: 5px 0;">Ref: ${refId}</p>
  </div>
  <div style="padding: 24px; border: 1px solid #ddd; border-top: none;">
    <table style="width: 100%; border-collapse: collapse;">
      <tr><td style="padding: 8px; color: #666; width: 140px;"><strong>Nombre:</strong></td><td style="padding: 8px;">${data.name}</td></tr>
      <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;"><strong>Email:</strong></td><td style="padding: 8px;"><a href="mailto:${data.email}">${data.email}</a></td></tr>
      <tr><td style="padding: 8px; color: #666;"><strong>Teléfono:</strong></td><td style="padding: 8px;">${data.phone || 'No proporcionado'}</td></tr>
      <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;"><strong>Tour:</strong></td><td style="padding: 8px;">${data.tour || 'Sin especificar'}</td></tr>
      <tr><td colspan="2" style="padding: 8px; color: #666;"><strong>Mensaje:</strong><br><div style="background:#f5f5f5; padding: 12px; border-radius: 4px; margin-top: 8px; white-space: pre-wrap;">${data.message}</div></td></tr>
    </table>
  </div>
  <div style="padding: 12px 24px; background: #f0f0f0; font-size: 12px; color: #999;">
    Recibido el ${new Date().toLocaleString('es-MX', { timeZone: 'America/Merida' })} | IP registrada en logs
  </div>
</body>
</html>`;

// Email de confirmación al cliente
const buildClientEmail = (name, refId) => `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Hemos recibido tu mensaje</title></head>
<body style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a3a2a; padding: 30px; text-align: center;">
    <h1 style="color: #e8c06a; margin: 0;">¡Gracias, ${name}!</h1>
    <p style="color: #9fd4b0;">Recibimos tu mensaje con éxito</p>
  </div>
  <div style="padding: 24px;">
    <p>Hemos registrado tu consulta con el número de referencia <strong>${refId}</strong>.</p>
    <p>Nuestro equipo te contactará en un plazo de <strong>24 horas hábiles</strong> para brindarte toda la información que necesitas sobre tu experiencia en Yucatán.</p>
    <div style="background: #f5f9f7; border-left: 4px solid #2d7a4f; padding: 16px; margin: 20px 0; border-radius: 0 8px 8px 0;">
      <p style="margin:0; color: #2d7a4f;"><strong>¿Necesitas respuesta urgente?</strong><br>
      Escríbenos por WhatsApp al <a href="https://wa.me/529991234567" style="color: #2d7a4f;">+52 999 123 4567</a></p>
    </div>
    <p style="color: #999; font-size: 13px;">Si no solicitaste este mensaje, ignóralo.</p>
  </div>
  <div style="background: #1a3a2a; padding: 16px; text-align: center;">
    <p style="color: #9fd4b0; margin: 0; font-size: 13px;">Yucatán Explorer Tours — Mérida, Yucatán, México</p>
  </div>
</body>
</html>`;

// Controlador principal
const send = async (req, res, next) => {
  const refId = `YET-${uuidv4().substring(0, 8).toUpperCase()}`;

  try {
    const { name, email, phone, tour, message } = req.body;

    // Logging (sin datos sensibles completos en producción)
    console.log(`[CONTACT] Nueva consulta ref:${refId} from ${email.substring(0,3)}***`);

    // Si no hay credenciales de email configuradas, simular éxito (dev mode)
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.log(`[CONTACT DEV] Email no configurado. Datos recibidos:`, { name, email, tour, refId });
      return res.json({
        success: true,
        message: '¡Mensaje recibido! Te contactaremos pronto.',
        refId,
      });
    }

    const transporter = createTransporter();

    // Enviar emails en paralelo
    await Promise.all([
      // Email al administrador
      transporter.sendMail({
        from: `"Yucatán Explorer Web" <${process.env.EMAIL_USER}>`,
        to: process.env.EMAIL_TO || process.env.EMAIL_USER,
        subject: `[YET] Nueva consulta de ${name} — Ref:${refId}`,
        html: buildAdminEmail({ name, email, phone, tour, message }, refId),
        replyTo: email,
      }),
      // Confirmación al cliente
      transporter.sendMail({
        from: `"Yucatán Explorer Tours" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: `Recibimos tu mensaje — Ref:${refId}`,
        html: buildClientEmail(name, refId),
      }),
    ]);

    res.json({
      success: true,
      message: '¡Mensaje enviado! Revisa tu correo. Te contactaremos en menos de 24 horas.',
      refId,
    });

  } catch (error) {
    console.error(`[CONTACT ERROR] ref:${refId}`, error.message);
    next(error);
  }
};

module.exports = { send };
