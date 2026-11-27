import * as productModel from '../models/product.model.js';
import { AppError } from '../utils/app-error.js';

export const getAllProducts = () => productModel.getAllProducts();

export async function getProductById(id) {
  const product = await productModel.getProductById(id);
  if (!product) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No se encontró el producto solicitado.');
  }
  return product;
}

export const createProduct = (product) => productModel.createProduct(product);

export async function updateProduct(id, product) {
  await getProductById(id);
  const updatedProduct = await productModel.updateProduct(id, product);
  if (!updatedProduct) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No se encontró el producto solicitado.');
  }
  return updatedProduct;
}

export async function patchProduct(id, partialProduct) {
  const existing = await getProductById(id);
  const product = {
    name: partialProduct.name ?? existing.name,
    description: partialProduct.description ?? existing.description,
    price: partialProduct.price ?? existing.price,
    stock: partialProduct.stock ?? existing.stock,
    category: partialProduct.category ?? existing.category
  };
  const updatedProduct = await productModel.updateProduct(id, product);
  if (!updatedProduct) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No se encontró el producto solicitado.');
  }
  return updatedProduct;
}

export async function deleteProduct(id) {
  await getProductById(id);
  await productModel.deleteProduct(id);
}
