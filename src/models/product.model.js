import { getDb } from '../config/firebase.js';

const COLLECTION = 'products';

function serializeProduct(document) {
  return { ...document.data(), id: document.id };
}

export async function getAllProducts() {
  const snapshot = await getDb().collection(COLLECTION).get();
  return snapshot.docs.map(serializeProduct);
}

export async function getProductById(id) {
  const document = await getDb().collection(COLLECTION).doc(id).get();
  return document.exists ? serializeProduct(document) : null;
}

export async function createProduct(product) {
  const now = new Date().toISOString();
  const document = await getDb().collection(COLLECTION).add({
    ...product,
    createdAt: now,
    updatedAt: now
  });
  return { id: document.id, ...product, createdAt: now, updatedAt: now };
}

export async function updateProduct(id, product) {
  const updatedAt = new Date().toISOString();
  await getDb().collection(COLLECTION).doc(id).update({ ...product, updatedAt });
  return getProductById(id);
}

export async function deleteProduct(id) {
  await getDb().collection(COLLECTION).doc(id).delete();
}
