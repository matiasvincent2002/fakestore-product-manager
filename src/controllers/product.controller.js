import * as defaultProductService from '../services/product.service.js';
import { validateId, validateProductInput } from '../utils/validators.js';

export function createProductController(productService = defaultProductService) {
  return {
    list: async (_req, res) => {
      const products = await productService.getAllProducts();
      res.status(200).json({ data: products });
    },

    get: async (req, res) => {
      const id = validateId(req.params.id);
      const product = await productService.getProductById(id);
      res.status(200).json({ data: product });
    },

    create: async (req, res) => {
      const productInput = validateProductInput(req.body);
      const product = await productService.createProduct(productInput);
      res.status(201).json({ data: product });
    },

    replace: async (req, res) => {
      const id = validateId(req.params.id);
      const productInput = validateProductInput(req.body);
      const product = await productService.updateProduct(id, productInput);
      res.status(200).json({ data: product });
    },

    patch: async (req, res) => {
      const id = validateId(req.params.id);
      const productInput = validateProductInput(req.body, { partial: true });
      const product = await productService.patchProduct(id, productInput);
      res.status(200).json({ data: product });
    },

    delete: async (req, res) => {
      const id = validateId(req.params.id);
      await productService.deleteProduct(id);
      res.status(204).end();
    }
  };
}
