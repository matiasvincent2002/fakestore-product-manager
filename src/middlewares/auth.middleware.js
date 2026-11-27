import jwt from 'jsonwebtoken';
import { AppError } from '../utils/app-error.js';

export function authMiddleware(req, _res, next) {
  const authorization = req.get('authorization');
  const match = authorization?.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Se requiere un token Bearer válido.'));
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    return next(new AppError(503, 'AUTH_NOT_CONFIGURED', 'La autenticación no está configurada.'));
  }

  try {
    const payload = jwt.verify(match[1], process.env.JWT_SECRET);
    if (typeof payload === 'string' || !payload.sub) {
      return next(new AppError(401, 'INVALID_TOKEN', 'El token no es válido.'));
    }
    if (payload.role !== 'admin') {
      return next(new AppError(403, 'FORBIDDEN', 'No tienes permisos para acceder a este recurso.'));
    }

    req.user = { id: payload.sub, email: payload.email, role: payload.role };
    return next();
  } catch {
    return next(new AppError(401, 'INVALID_TOKEN', 'El token es inválido o ha expirado.'));
  }
}
