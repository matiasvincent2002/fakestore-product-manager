export function errorMiddleware(error, _req, res, _next) {
  if (res.headersSent) return;

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'El cuerpo de la solicitud no contiene JSON válido.' }
    });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'El cuerpo de la solicitud supera el tamaño permitido.' }
    });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  const code = error.code || 'INTERNAL_SERVER_ERROR';
  const message = status < 500 ? error.message : 'Ocurrió un error interno del servidor.';

  if (status >= 500) {
    console.error('Error de API:', error);
  }

  res.status(status).json({ error: { code, message } });
}
