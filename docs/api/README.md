# Documentación de la API REST

La API del backend está descrita con OpenAPI 3.0 en [backend/docs/openapi.yaml](../../backend/docs/openapi.yaml) y se puede explorar con Swagger UI.

## Cómo abrir Swagger

1. Levantar el backend (en memoria no necesita MySQL):

   ```bat
   cd backend
   npm install
   set PERSISTENCIA=memoria&& set TOKEN_SECRETO=secreto-local-pruebas-bichomania-2026&& node index.js
   ```

2. Abrir en el navegador:
   - Swagger UI: http://localhost:3001/api-docs
   - Especificación en JSON: http://localhost:3001/api-docs.json

3. Probar una ruta protegida:
   1. En **Identidad**, abrir `POST /login/user`, pulsar **Try it out** y ejecutar con el ejemplo (`cliente@gmail.com` / `Cliente123`). Para rutas de empleado usar `POST /login/employee` con `admin@bichomania.com` / `Admin1234`.
   2. Copiar el valor de `token` de la respuesta.
   3. Pulsar **Authorize**, pegar el token y confirmar.
   4. Ejecutar cualquier ruta con candado, por ejemplo `GET /profile` o `GET /carrito`.

Las rutas sin candado son públicas. Las rutas protegidas responden 401 sin token y las rutas solo para empleados responden 403 con un token de cliente.

## Módulos

### Identidad

**Propósito:** registro e inicio de sesión de clientes y empleados, perfil del cliente y listado de clientes.

| Método | URL | Parámetros | Acceso |
|---|---|---|---|
| POST | `/registrar` | body: `nombre`, `apellido_paterno`, `telefono`, `correo_electronico`, `dni`, `contrasena` | público |
| POST | `/login/user` | body: `correo`, `password` | público |
| POST | `/login/employee` | body: `correo`, `password` | público |
| GET | `/profile` | | cliente |
| GET | `/clientes` | | empleado |

**Modelos:** `Cliente` (entidad con nombre, apellidos, teléfono, correo, DNI y saldo), `Empleado` (entidad con cargo), `CorreoElectronico` (valor objeto), sesión con token (`SesionCliente`, `SesionEmpleado`).

### Catálogo

**Propósito:** productos con filtros y paginación, y sus clasificaciones (categorías, marcas, equipos y competencias).

| Método | URL | Parámetros | Acceso |
|---|---|---|---|
| GET | `/productos` | query: `pagina`, `limite` (máx. 100), `categoria`, `marca`, `equipo`, `competencia`, `nombre` | público |
| GET | `/producto/{id}` | path: `id` | público |
| POST | `/productos/agregar` | multipart: `nombre`, `precio`, `caracteristica`, `id_categoria`, `id_competencia`, `id_marca`, `id_equipo`, `imagen` | empleado |
| PUT | `/productos/editar/{id}` | path: `id`; multipart: mismos campos, `imagen` opcional | empleado |
| DELETE | `/productos/eliminar/{id}` | path: `id` | empleado |
| GET | `/listas` | | público |
| GET | `/categorias`, `/marcas`, `/equipos`, `/competencias` | | público |
| POST | `/categorias`, `/marcas`, `/equipos`, `/competencias` | body: `nombre`, `pais` (marcas y equipos) | empleado |
| DELETE | `/categorias/{id}`, `/marcas/{id}`, `/equipos/{id}`, `/competencias/{id}` | path: `id` | empleado |

**Modelos:** `Producto` (entidad), `Clasificacion` (valor objeto de categoría, marca, equipo o competencia), `Paginacion` (valor objeto con página y límite).

### Carrito

**Propósito:** carrito activo del cliente autenticado y sus productos.

| Método | URL | Parámetros | Acceso |
|---|---|---|---|
| GET | `/carrito` | | cliente |
| POST | `/carrito/agregar` | body: `id_producto`, `cantidad` | cliente |
| PUT | `/carrito/actualizar` | body: `id_producto`, `cantidad` (0 lo quita) | cliente |
| DELETE | `/carrito/eliminar-item` | body: `id_producto` | cliente |
| DELETE | `/carrito/vaciar` | | cliente |
| GET | `/carrito/total` | | cliente |

**Modelos:** `Carrito` (agregado raíz), `ItemCarrito` (producto con cantidad y precio dentro del carrito).

### Pedidos

**Propósito:** pedidos creados desde el carrito, pagos, deudas, compras y boleta en PDF. Cada cliente solo puede operar sobre sus propios pedidos y carritos (403 si no).

| Método | URL | Parámetros | Acceso |
|---|---|---|---|
| POST | `/pedido/crear` | body: `id_carrito`, `id_direccion`, `fecha_pedido` (opcional) | con token |
| DELETE | `/pedido/eliminar/{id_pedido}` | path: `id_pedido` | con token |
| GET | `/deuda` | query: `id_carrito` | con token |
| GET | `/deudas/{id_cliente}` | path: `id_cliente` (se usa el cliente del token) | cliente |
| GET | `/compras/{id_cliente}` | path: `id_cliente` (se usa el cliente del token) | cliente |
| POST | `/pagos/registrar` | body: `id_pedido`, `metodo_pago`, `monto` | con token |
| GET | `/pagos/deuda/{id_pedido}` | path: `id_pedido` | con token |
| GET | `/pagos/{id_pedido}` | path: `id_pedido` | con token |
| GET | `/boleta/{id_pedido}` | path: `id_pedido`; responde un PDF | con token |

**Modelos:** `Pedido` (agregado raíz con total, pagado y deuda; estado 4 pendiente y 5 pagado), `Pago` (valor objeto), `Boleta` (datos del PDF: productos, pagos y total).

### Ubicaciones

**Propósito:** países, ciudades y direcciones de entrega del cliente.

| Método | URL | Parámetros | Acceso |
|---|---|---|---|
| GET | `/paises` | | público |
| POST | `/paises` | body: `nombre` | empleado |
| PUT | `/paises/{id}` | path: `id`; body: `nombre` | empleado |
| GET | `/ciudades` | query: `id_pais` | público |
| POST | `/ciudades` | body: `nombre`, `id_pais` | empleado |
| PUT | `/ciudades/{id}` | path: `id`; body: `nombre`, `id_pais` | empleado |
| GET | `/direccion` | | cliente |
| POST | `/direccionAgregar` | body: `distrito`, `calle`, `referencia`, `codigo_postal`, `id_ciudad` | cliente |

**Modelos:** `Pais`, `Ciudad` y `Direccion` (entidad con distrito, calle, referencia, código postal y ciudad).

### Reseñas

**Propósito:** reseñas y puntuaciones de los clientes sobre los productos. Solo el autor puede editar o eliminar su reseña.

| Método | URL | Parámetros | Acceso |
|---|---|---|---|
| POST | `/resenas` | body: `id_producto`, `puntuacion` (1 a 5), `calificacion` | cliente |
| GET | `/resenas/{id}` | path: `id` del producto | público |
| PUT | `/resenas/{id}` | path: `id` de la reseña; body: `puntuacion`, `calificacion` | cliente |
| DELETE | `/resenas/{id}` | path: `id` de la reseña | cliente |

**Modelos:** `Resena` (entidad con puntuación, comentario, fecha, cliente y producto).

### Encuestas

**Propósito:** encuestas creadas por empleados, votos de los clientes y opción ganadora.

| Método | URL | Parámetros | Acceso |
|---|---|---|---|
| POST | `/crear_encuesta` | body: `fecha_inicio`, `fecha_fin`, `descripcion`, `id_empleado`, `opciones` (mínimo 2) | empleado |
| DELETE | `/eliminar_encuesta/{id}` | path: `id` | empleado |
| PUT | `/cerrar_encuesta/{id}` | path: `id` | empleado |
| GET | `/encuestas-activas` | | público |
| GET | `/encuestas` | query: `id_empleado` | empleado |
| POST | `/votar` | body: `idCliente`, `idEncuesta`, `idDetalle` | con token |
| GET | `/ya-voto/{idCliente}/{idEncuesta}` | path: `idCliente`, `idEncuesta` | con token |
| GET | `/detalles-encuesta/{id}` | path: `id` | público |
| GET | `/encuesta_ganadora/{id_encuesta}` | path: `id_encuesta` | público |

**Modelos:** `Encuesta` (agregado raíz con fechas, descripción y estado), `OpcionEncuesta` (equipo, liga o categoría con sus votos).

### Sistema

| Método | URL | Parámetros | Acceso |
|---|---|---|---|
| GET | `/` | | público |
| GET | `/test-db` | | con token |

## Errores

Las rutas protegidas responden `{"error": "Token requerido"}` (401) sin token, `{"error": "Token inválido o expirado"}` (401) con un token vencido y `{"error": "Acceso solo para empleados"}` (403) con un token de cliente en rutas de empleado. Los errores de cada caso de uso se documentan en cada operación de Swagger; según la ruta llegan como JSON (`{"error": ...}` o `{"message": ...}`) o como texto.

## Pruebas

`backend/test/compartido/documentacionApi.test.js` comprueba que Swagger UI y `/api-docs.json` son públicos, que las rutas protegidas siguen pidiendo token, que todas las rutas registradas en Express están documentadas en `openapi.yaml` (y que no hay rutas documentadas que no existan) y que la seguridad de cada operación coincide con las reglas de acceso.
