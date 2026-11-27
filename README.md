# Products REST API

API REST modular para administrar productos mediante **Node.js, Express, Firebase Firestore y JWT**.

El proyecto permite realizar operaciones CRUD sobre productos almacenados en Cloud Firestore. También incorpora autenticación mediante JSON Web Token (JWT), validaciones de datos y manejo centralizado de errores HTTP.

## Tecnologías utilizadas

- Node.js 20 o superior.
- Express.
- JavaScript con ESModules.
- Firebase Admin SDK.
- Cloud Firestore.
- JSON Web Token (`jsonwebtoken`).
- CORS.
- Body-parser.
- Dotenv.
- Node.js Test Runner (`node:test`).

## Estructura del proyecto

```text
fakestore-product-manager/
│
├── src/
│   ├── config/
│   │   └── firebase.js
│   │
│   ├── controllers/
│   │
│   ├── middlewares/
│   │
│   ├── models/
│   │   └── product.model.js
│   │
│   ├── routes/
│   │
│   ├── services/
│   │
│   └── utils/
│
├── test/
│   └── api.test.js
│
├── postman/
│   └── Products-API.postman_collection.json
│
├── .env.example
├── .gitignore
├── index.js
├── package.json
└── README.md
```

La aplicación utiliza una arquitectura modular que separa las responsabilidades:

- **Routes:** definen los endpoints de la API.
- **Controllers:** reciben las solicitudes HTTP y gestionan las respuestas.
- **Services:** contienen la lógica de negocio.
- **Models:** gestionan el acceso a los documentos de productos en Firestore.
- **Middlewares:** procesan la autenticación y otras operaciones intermedias.
- **Config:** contiene la configuración de conexión con Firebase.

## Instalación

Clonar el repositorio:

```bash
git clone https://github.com/matiasvincent2002/fakestore-product-manager.git
```

Ingresar al directorio:

```bash
cd fakestore-product-manager
```

Instalar las dependencias:

```bash
npm install
```

## Configuración de variables de entorno

Crear un archivo `.env` en la raíz del proyecto, tomando como referencia `.env.example`.

Configurar las siguientes variables:

```env
PORT=3000
CORS_ORIGIN=*

JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
JWT_EXPIRES_IN=1h

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your-admin-password

FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=your-firebase-service-account-email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"
```

### Configuración de Firebase

Para conectar la API con Firestore:

1. Crear un proyecto en Firebase Console.
2. Habilitar Cloud Firestore.
3. Generar una cuenta de servicio desde la configuración del proyecto.
4. Obtener las credenciales correspondientes.
5. Completar las variables de Firebase en el archivo `.env`.

También se puede utilizar un archivo JSON de cuenta de servicio mediante la variable `GOOGLE_APPLICATION_CREDENTIALS`, siguiendo la configuración de Firebase Admin SDK.

La colección utilizada por la aplicación es:

```text
products
```

Los documentos de productos se almacenan en esa colección y Firestore genera sus identificadores.

**Importante:** el archivo `.env` y las credenciales privadas no deben subirse al repositorio.

## Ejecución del servidor

Iniciar la aplicación:

```bash
npm run start
```

Para desarrollo:

```bash
npm run dev
```

Por defecto, el servidor utiliza el puerto `3000`.

### Comprobación del servidor

Endpoint:

```http
GET http://localhost:3000/health
```

Respuesta esperada:

```json
{
  "status": "ok"
}
```

Este endpoint verifica que el servidor Express esté funcionando.

## Autenticación JWT

La API utiliza JSON Web Token para autenticar las solicitudes.

El inicio de sesión se realiza mediante:

```http
POST /auth/login
```

### Datos de acceso

Enviar un objeto JSON con las credenciales configuradas en `.env`:

```json
{
  "email": "admin@example.com",
  "password": "your-admin-password"
}
```

### Respuesta exitosa

Código HTTP: `200 OK`

```json
{
  "data": {
    "accessToken": "<JWT>",
    "tokenType": "Bearer",
    "expiresIn": "1h"
  }
}
```

El token obtenido debe enviarse en el encabezado `Authorization` para acceder a los endpoints de productos:

```http
Authorization: Bearer <JWT>
```

Todos los endpoints de productos requieren autenticación y el rol `admin`.

## Endpoints de la API

Base URL:

```text
http://localhost:3000
```

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/health` | Verifica el estado del servidor |
| POST | `/auth/login` | Inicia sesión y genera un JWT |
| GET | `/api/products` | Obtiene todos los productos |
| GET | `/api/products/:id` | Obtiene un producto por ID |
| POST | `/api/products/create` | Crea un producto |
| PUT | `/api/products/:id` | Reemplaza los campos editables de un producto |
| PATCH | `/api/products/:id` | Actualiza parcialmente un producto |
| DELETE | `/api/products/:id` | Elimina un producto |

### Crear un producto

```http
POST /api/products/create
```

Ejemplo de cuerpo JSON:

```json
{
  "name": "Teclado mecánico",
  "description": "Teclado USB",
  "price": 59.99,
  "stock": 12,
  "category": "Periféricos"
}
```

### Consultar todos los productos

```http
GET /api/products
```

### Consultar un producto por ID

```http
GET /api/products/:id
```

Ejemplo:

```http
GET /api/products/PRODUCT_ID
```

### Actualizar un producto

Mediante PUT:

```http
PUT /api/products/:id
```

Mediante PATCH:

```http
PATCH /api/products/:id
```

### Eliminar un producto

```http
DELETE /api/products/:id
```

### Validaciones de productos

Los productos deben contener los siguientes campos:

| Campo | Tipo | Validación |
|---|---|---|
| name | String | Obligatorio |
| description | String | Obligatorio, puede estar vacío |
| price | Number | Número finito no negativo |
| stock | Number | Entero no negativo |
| category | String | Obligatorio |

No se permiten campos adicionales en el objeto del producto.

## Manejo de errores HTTP

La API implementa respuestas de error para diferentes situaciones:

| Código HTTP | Descripción |
|---|---|
| 400 | Solicitud incorrecta o datos inválidos |
| 401 | Credenciales inválidas o token ausente, inválido o vencido |
| 403 | Usuario autenticado sin permisos suficientes |
| 404 | Ruta o producto inexistente |
| 500 | Error interno del servidor |
| 503 | Servicio no disponible por falta de configuración necesaria |

### Ejemplo de respuesta de error

```json
{
  "error": {
    "code": "INVALID_TOKEN",
    "message": "El token es inválido o ha expirado."
  }
}
```

Las respuestas de error mantienen una estructura uniforme para facilitar su interpretación por parte del cliente.

## Pruebas

El proyecto incorpora pruebas automatizadas utilizando el módulo `node:test` de Node.js.

Ejecutar:

```bash
npm test
```

Las pruebas automatizadas permiten verificar el comportamiento de la API y sus respuestas HTTP utilizando un servicio de productos en memoria.

La integración real con Firebase también puede comprobarse iniciando el servidor con las credenciales configuradas y ejecutando las operaciones desde Postman.

## Pruebas con Postman

El repositorio incluye una colección de Postman:

```text
postman/Products-API.postman_collection.json
```

Para utilizarla:

1. Abrir Postman.
2. Importar el archivo de la colección.
3. Configurar las variables `baseUrl`, `email` y `password`.
4. Ejecutar la solicitud `Login`.
5. Utilizar el token generado para acceder a los endpoints protegidos.
6. Crear un producto y utilizar su ID para consultar, modificar y eliminar el recurso.

La colección permite probar el flujo completo de autenticación y administración de productos.

## Objetivo académico

Este proyecto fue desarrollado con fines educativos para aplicar conocimientos de:

- Desarrollo de APIs REST.
- Programación backend con Node.js y Express.
- Arquitectura modular y separación de responsabilidades.
- Operaciones CRUD.
- Integración con Firebase Firestore.
- Autenticación mediante JWT.
- Middleware de Express.
- Validación de datos.
- Manejo de errores HTTP.
- Pruebas de endpoints mediante Postman y pruebas automatizadas.

## Autor

Matias Vincent

Repositorio: https://github.com/matiasvincent2002/fakestore-product-manager
