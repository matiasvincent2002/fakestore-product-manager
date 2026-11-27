import { Router } from 'express';
import { createProductController } from '../controllers/product.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';

export function createProductRouter(productService) {
  const router = Router();
  const controller = createProductController(productService);

  router.use(authMiddleware);
  router.get('/', asyncHandler(controller.list));
  router.get('/:id', asyncHandler(controller.get));
  router.post('/create', asyncHandler(controller.create));
  router.put('/:id', asyncHandler(controller.replace));
  router.patch('/:id', asyncHandler(controller.patch));
  router.delete('/:id', asyncHandler(controller.delete));

  return router;
}
