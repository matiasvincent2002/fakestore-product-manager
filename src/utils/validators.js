import { AppError } from './app-error.js';

const PRODUCT_FIELDS = ['name', 'description', 'price', 'stock', 'category'];

function requireObjectBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'INVALID_BODY', 'El cuerpo debe ser un objeto JSON.');
  }
}

export function validateLoginInput(body) {
  requireObjectBody(body);
  const { email, password } = body;
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, 'INVALID_EMAIL', 'Debes proporcionar un email válido.');
  }
  if (typeof password !== 'string' || password.length === 0) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Debes proporcionar una contraseña.');
  }
  return { email, password };
}

export function validateId(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    throw new AppError(400, 'INVALID_ID', 'El ID del producto no es válido.');
  }
  return id;
}

export function validateProductInput(body, { partial = false } = {}) {
  requireObjectBody(body);
  const keys = Object.keys(body);

  if (keys.length === 0) {
    throw new AppError(400, 'EMPTY_BODY', 'El cuerpo de la solicitud no puede estar vacío.');
  }
  const unknownFields = keys.filter((key) => !PRODUCT_FIELDS.includes(key));
  if (unknownFields.length > 0) {
    throw new AppError(400, 'UNKNOWN_FIELDS', `Campos no permitidos: ${unknownFields.join(', ')}.`);
  }

  if (!partial) {
    const missingFields = PRODUCT_FIELDS.filter((field) => !(field in body));
    if (missingFields.length > 0) {
      throw new AppError(400, 'MISSING_FIELDS', `Faltan campos obligatorios: ${missingFields.join(', ')}.`);
    }
  }

  const product = {};
  for (const field of keys) {
    const value = body[field];
    if (field === 'price') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new AppError(400, 'INVALID_PRICE', 'price debe ser un número finito mayor o igual a 0.');
      }
      product.price = value;
    } else if (field === 'stock') {
      if (!Number.isInteger(value) || value < 0) {
        throw new AppError(400, 'INVALID_STOCK', 'stock debe ser un entero mayor o igual a 0.');
      }
      product.stock = value;
    } else {
      if (typeof value !== 'string' || (field !== 'description' && value.trim().length === 0)) {
        throw new AppError(400, 'INVALID_PRODUCT_FIELD', `${field} debe ser un texto válido.`);
      }
      product[field] = value.trim();
    }
  }

  return product;
}
