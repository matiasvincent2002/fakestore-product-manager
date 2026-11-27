import { createHash, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/app-error.js';

function sameSecret(left, right) {
  const leftHash = createHash('sha256').update(left).digest();
  const rightHash = createHash('sha256').update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

export function login({ email, password }) {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !JWT_SECRET || JWT_SECRET.length < 32) {
    throw new AppError(
      503,
      'AUTH_NOT_CONFIGURED',
      'La autenticación no está configurada. Revisa las variables ADMIN_EMAIL, ADMIN_PASSWORD y JWT_SECRET (mínimo 32 caracteres).'
    );
  }

  const emailMatches = email === ADMIN_EMAIL;
  const passwordMatches = sameSecret(password, ADMIN_PASSWORD);
  if (!emailMatches || !passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email o contraseña incorrectos.');
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '1h';
  const accessToken = jwt.sign(
    { email: ADMIN_EMAIL, role: 'admin' },
    JWT_SECRET,
    { subject: ADMIN_EMAIL, expiresIn }
  );

  return { accessToken, tokenType: 'Bearer', expiresIn };
}
