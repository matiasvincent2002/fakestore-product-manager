import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { AppError } from '../src/utils/app-error.js';

const jwtSecret = 'test-secret-with-more-than-thirty-two-characters';

async function withServer(app, run) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test('health endpoint is available without Firebase credentials', async () => {
  const app = createApp({ productService: {} });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  });
});

test('product routes require a valid Bearer token', async () => {
  process.env.JWT_SECRET = jwtSecret;
  const app = createApp({ productService: {} });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/products`);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.code, 'UNAUTHORIZED');
  });
});

test('login issues a token and product listing uses the injected service', async () => {
  process.env.JWT_SECRET = jwtSecret;
  process.env.ADMIN_EMAIL = 'admin@example.com';
  process.env.ADMIN_PASSWORD = 'a-test-password';
  const app = createApp({
    productService: {
      getAllProducts: async () => [{ id: 'p1', name: 'Test product' }]
    }
  });

  await withServer(app, async (baseUrl) => {
    const login = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
    });
    assert.equal(login.status, 200);
    const { data } = await login.json();
    assert.equal(data.tokenType, 'Bearer');
    assert.ok(data.accessToken);

    const invalidLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: 'wrong-password' })
    });
    assert.equal(invalidLogin.status, 401);

    const products = await fetch(`${baseUrl}/api/products`, {
      headers: { authorization: `Bearer ${data.accessToken}` }
    });
    assert.equal(products.status, 200);
    assert.deepEqual(await products.json(), {
      data: [{ id: 'p1', name: 'Test product' }]
    });
  });
});

test('authorization and internal errors return 403 and a sanitized 500', async () => {
  process.env.JWT_SECRET = jwtSecret;
  const app = createApp({
    productService: {
      getAllProducts: async () => {
        throw new Error('private database details');
      }
    }
  });
  const tokenModule = await import('jsonwebtoken');
  const viewerToken = tokenModule.default.sign({ role: 'viewer' }, jwtSecret, { subject: 'viewer@example.com' });
  const adminToken = tokenModule.default.sign({ role: 'admin' }, jwtSecret, { subject: 'admin@example.com' });

  await withServer(app, async (baseUrl) => {
    const forbidden = await fetch(`${baseUrl}/api/products`, {
      headers: { authorization: `Bearer ${viewerToken}` }
    });
    assert.equal(forbidden.status, 403);
    assert.equal((await forbidden.json()).error.code, 'FORBIDDEN');

    const internalError = await fetch(`${baseUrl}/api/products`, {
      headers: { authorization: `Bearer ${adminToken}` }
    });
    assert.equal(internalError.status, 500);
    const body = await internalError.json();
    assert.equal(body.error.code, 'INTERNAL_SERVER_ERROR');
    assert.ok(!JSON.stringify(body).includes('private database details'));
  });
});

test('product creation rejects incomplete input before reaching the service', async () => {
  process.env.JWT_SECRET = jwtSecret;
  const app = createApp({ productService: {} });
  const tokenModule = await import('jsonwebtoken');
  const token = tokenModule.default.sign({ role: 'admin' }, jwtSecret, { subject: 'admin@example.com' });

  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/products/create`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ name: 'Incomplete product' })
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'MISSING_FIELDS');
  });
});

test('malformed JSON returns a sanitized 400 response', async () => {
  const app = createApp({ productService: {} });
  await withServer(app, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{invalid'
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: {
        code: 'INVALID_JSON',
        message: 'El cuerpo de la solicitud no contiene JSON válido.'
      }
    });
  });
});

test('Firestore routes report missing configuration without simulating a connection', async () => {
  process.env.JWT_SECRET = jwtSecret;
  const firebaseVariables = [
    'FIREBASE_PROJECT_ID',
    'FIREBASE_CLIENT_EMAIL',
    'FIREBASE_PRIVATE_KEY',
    'GOOGLE_APPLICATION_CREDENTIALS'
  ];
  const previousValues = Object.fromEntries(
    firebaseVariables.map((key) => [key, process.env[key]])
  );
  firebaseVariables.forEach((key) => delete process.env[key]);

  const app = createApp();
  const tokenModule = await import('jsonwebtoken');
  const token = tokenModule.default.sign({ role: 'admin' }, jwtSecret, { subject: 'admin@example.com' });

  try {
    await withServer(app, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/products`, {
        headers: { authorization: `Bearer ${token}` }
      });
      assert.equal(response.status, 503);
      assert.equal((await response.json()).error.code, 'FIREBASE_NOT_CONFIGURED');
    });
  } finally {
    for (const [key, value] of Object.entries(previousValues)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('authenticated product routes support create, read, replace, patch and delete', async () => {
  process.env.JWT_SECRET = jwtSecret;
  const products = new Map();
  let nextId = 1;
  const productService = {
    getAllProducts: async () => [...products.values()],
    getProductById: async (id) => {
      const product = products.get(id);
      if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'No se encontró el producto solicitado.');
      return product;
    },
    createProduct: async (input) => {
      const product = { id: `p${nextId++}`, ...input };
      products.set(product.id, product);
      return product;
    },
    updateProduct: async (id, input) => {
      const existing = await productService.getProductById(id);
      const product = { ...existing, ...input };
      products.set(id, product);
      return product;
    },
    patchProduct: async (id, input) => {
      const existing = await productService.getProductById(id);
      const product = { ...existing, ...input };
      products.set(id, product);
      return product;
    },
    deleteProduct: async (id) => {
      await productService.getProductById(id);
      products.delete(id);
    }
  };
  const app = createApp({ productService });
  const tokenModule = await import('jsonwebtoken');
  const token = tokenModule.default.sign({ role: 'admin' }, jwtSecret, { subject: 'admin@example.com' });
  const headers = {
    authorization: `Bearer ${token}`,
    'content-type': 'application/json'
  };
  const initialProduct = {
    name: 'Teclado',
    description: 'USB',
    price: 25.5,
    stock: 5,
    category: 'Periféricos'
  };

  await withServer(app, async (baseUrl) => {
    const createdResponse = await fetch(`${baseUrl}/api/products/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify(initialProduct)
    });
    assert.equal(createdResponse.status, 201);
    const created = (await createdResponse.json()).data;
    assert.equal(created.id, 'p1');

    const getResponse = await fetch(`${baseUrl}/api/products/${created.id}`, { headers });
    assert.equal(getResponse.status, 200);
    assert.deepEqual((await getResponse.json()).data, created);

    const replacement = { ...initialProduct, name: 'Teclado actualizado' };
    const putResponse = await fetch(`${baseUrl}/api/products/${created.id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(replacement)
    });
    assert.equal(putResponse.status, 200);
    assert.equal((await putResponse.json()).data.name, replacement.name);

    const patchResponse = await fetch(`${baseUrl}/api/products/${created.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ stock: 2 })
    });
    assert.equal(patchResponse.status, 200);
    const patched = (await patchResponse.json()).data;
    assert.equal(patched.name, replacement.name);
    assert.equal(patched.stock, 2);

    const deleteResponse = await fetch(`${baseUrl}/api/products/${created.id}`, {
      method: 'DELETE',
      headers
    });
    assert.equal(deleteResponse.status, 204);

    const missingResponse = await fetch(`${baseUrl}/api/products/${created.id}`, { headers });
    assert.equal(missingResponse.status, 404);
    assert.equal((await missingResponse.json()).error.code, 'PRODUCT_NOT_FOUND');
  });
});
