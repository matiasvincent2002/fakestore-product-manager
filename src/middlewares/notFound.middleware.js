import { AppError } from '../utils/app-error.js';

export function notFoundMiddleware(req, _res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `No existe la ruta ${req.method} ${req.path}.`));
}
