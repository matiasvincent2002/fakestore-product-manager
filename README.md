# Products REST API

API REST modular para consultar y administrar productos en Cloud Firestore. Usa Node.js con ESModules, Express, Firebase Admin SDK y JWT. Todos los endpoints de productos requieren el rol `admin`; `POST /auth/login` emite el token.

## Tecnologías

- Node.js 20 o superior y ESModules.
- Express, CORS y body-parser.
- Firebase Admin SDK / Cloud Firestore.
- JSON Web Tokens (`jsonwebtoken`).
- Pruebas nativas con `node:test`.

Firebase Admin SDK es el único SDK de Firebase requerido en el servidor: el SDK cliente `firebase` no se usa en un backend de servicio y no debe exponerse al cliente.

## Estructura

```text
src/
  config/firebase.js
  controllers/
  middlewares/
  models/product.model.js
  routes/
  services/
  utils/
index.js
test/api.test.js
postman/Products-API.postman_collection.json
```

## Instalación y configuración

1. Instala Node.js 20+.
2. Desde la raíz del proyecto ejecuta `npm install`.
3. Copia `.env.example` a `.env` y sustituye los valores de ejemplo por valores reales. No compartas ni subas `.env`.
4. En Firebase Console, crea un proyecto, habilita Firestore y crea una cuenta de servicio con los permisos mínimos necesarios para acceder a la base de datos.
5. Completa `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` y `FIREBASE_PRIVATE_KEY` con los datos de la cuenta de servicio. Conserva los saltos de línea de la clave privada como `\n` dentro del valor entre comillas. Alternativamente, configura `GOOGLE_APPLICATION_CREDENTIALS` con una ruta local segura a las credenciales de Application Default Credentials.
6. Define un `JWT_SECRET` aleatorio y privado de al menos 32 caracteres, además de `ADMIN_EMAIL` y `ADMIN_PASSWORD`.

Las variables de Firebase Admin solo se evalúan al acceder a Firestore, por lo que el servidor y `/health` pueden arrancar sin credenciales. Las operaciones de productos responderán `503 FIREBASE_NOT_CONFIGURED` hasta configurarlas. `ADMIN_PASSWORD` es un secreto de entorno, no un usuario persistido; usa una contraseña robusta y un gestor de secretos en producción. Este mecanismo no tiene rotación ni gestión de múltiples usuarios.

## Iniciar y probar

```bash
npm run start
```

Para desarrollo con reinicio ante cambios:

```bash
npm run dev
```

Ejecuta las pruebas automatizadas:

```bash
npm test
```

Comprueba `GET http://localhost:3000/health`; debe responder `200` con `{"status":"ok"}`. Las pruebas automatizadas inyectan un servicio de productos en memoria; no prueban conectividad real con Firebase.

## Autenticación

Envía `POST /auth/login` con:

```json
{
  "email": "admin@example.com",
  "password": "la contraseña definida en ADMIN_PASSWORD"
}
```

Respuesta `200`:

```json
{
  "data": {
    "accessToken": "<JWT>",
    "tokenType": "Bearer",
    "expiresIn": "1h"
  }
}
```

Usa el token en los endpoints protegidos:

```http
Authorization: Bearer <JWT>
```

La duración se define con `JWT_EXPIRES_IN` (por ejemplo, `1h` o `15m`). Protege `JWT_SECRET`, no incluyas el token en logs ni lo guardes en código fuente.

## Endpoints

Todos los endpoints de productos requieren autenticación Bearer.

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado del proceso, sin consultar Firebase |
| POST | `/auth/login` | Inicia sesión de administrador |
| GET | `/api/products` | Lista productos |
| GET | `/api/products/:id` | Obtiene un producto |
| POST | `/api/products/create` | Crea un producto |
| PUT | `/api/products/:id` | Reemplaza los campos editables |
| PATCH | `/api/products/:id` | Actualiza campos enviados |
| DELETE | `/api/products/:id` | Elimina un producto |

El producto requiere `name`, `description`, `price`, `stock` y `category`. Los campos textuales deben ser strings (`description` puede estar vacío); `price` es un número finito no negativo y `stock` un entero no negativo. Los campos adicionales no están permitidos. Firestore guarda los documentos en la colección `products`; sus IDs son generados por Firestore.

Ejemplo para crear:

```json
{
  "name": "Teclado mecánico",
  "description": "Teclado USB",
  "price": 59.99,
  "stock": 12,
  "category": "Periféricos"
}
```

Las respuestas de recursos usan `{ "data": ... }`. La creación devuelve `201`, las consultas/actualizaciones `200` y el borrado `204` sin cuerpo.

## Postman

Importa `postman/Products-API.postman_collection.json`. Configura las variables `baseUrl`, `email` y `password`; ejecuta `Login`, que guarda automáticamente el token en la colección. Para consultar, actualizar o borrar, establece `productId` con el ID retornado al crear un producto. La colección incluye los ejemplos JSON.

## Errores

Las respuestas de error tienen la forma:

```json
{
  "error": {
    "code": "INVALID_TOKEN",
    "message": "El token es inválido o ha expirado."
  }
}
```

- `400`: entrada inválida, incompleta o ID no válido.
- `401`: credenciales o token inválidos/ausentes.
- `403`: token autenticado sin rol `admin`.
- `404`: recurso o ruta inexistente.
- `503`: configuración de autenticación o Firebase ausente.
- `500`: error interno; los detalles no se exponen al cliente.

## Intervención manual pendiente

- Completar `.env` con secretos propios y configurar el proyecto/cuenta de servicio Firestore.
- Instalar dependencias con `npm install`.
- Probar las operaciones de productos contra el Firestore real una vez configuradas las credenciales.
- Restringir `CORS_ORIGIN` al dominio del cliente antes de desplegar. Para producción, almacena los secretos en un gestor de secretos y considera sustituir el administrador único por un proveedor de identidad/usuarios con contraseñas cifradas.
