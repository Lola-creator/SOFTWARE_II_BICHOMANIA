# Issues de @ekials

Rama sugerida: `feature/pruebas-catalogo-pedidos` (sale de `development`). Copia cada bloque como un issue en GitHub Projects.

## Resumen (en este orden)

| # | ID | Título | Esperar a |
|---|---|---|---|
| 1 | TEST-B03 | Unitarias backend: ubicaciones y validaciones compartidas | Nada, se puede empezar ya |
| 2 | TEST-B06 | Unitarias backend: ItemCarrito, Carrito y CarritoService | Nada, se puede empezar ya |
| 3 | TEST-B07 | Unitarias backend: Boleta y Pago | Nada, se puede empezar ya |
| 4 | FIX-02 | Catálogo vacío hasta pulsar 'Buscar' y búsqueda al escribir con el texto anterior | Nada, se puede empezar ya |
| 5 | FIX-04 | Pagar sin método de pago creaba un pedido huérfano | Nada, se puede empezar ya |
| 6 | FIX-05 | Al terminar de pagar una deuda no aparecía en 'Mis Compras' hasta recargar | Nada, se puede empezar ya |
| 7 | TEST-F02 | Unitarias frontend: Productos, Detalles y Carrito | FIX-02 (tú) |
| 8 | TEST-F03 | Unitarias frontend: Deuda, PagosPedido, FormularioTarjeta y MetodoPago del checkout | FIX-04 (tú), FIX-05 (tú) |
| 9 | FUN-06 | Funcionales: Catálogo (listado, filtros, búsqueda, detalle) | TEST-01 (@lola-creator), FIX-02 (tú) |
| 10 | FUN-07 | Funcionales: Carrito | TEST-01 (@lola-creator) |
| 11 | FIX-08 | IDOR en pedidos: pagar / ver pagos / deuda / boleta / crear pedido de OTRO cliente | TEST-01 (@lola-creator) |
| 12 | FUN-08 | Funcionales: Checkout y pago | FUN-07 (tú), FIX-04 (tú) |
| 13 | FUN-09 | Funcionales: Deudas, compras, pagos y boleta | FUN-08 (tú), FIX-05 (tú) |

## Detalle

### TEST-B03 · Unitarias backend: ubicaciones y validaciones compartidas

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, unit, backend, ubicaciones | 1.5 h | Nada, se puede empezar ya | — |

**Problema / objetivo.** Direcciones (que usa el checkout) y validadores comunes (ids, cantidades, montos) sin pruebas.

**Cómo implementarlo**

1. `test/ubicaciones/UbicacionService.test.js` (14): País/Ciudad/Dirección obligatorios, servicio con mocks (agregarDireccion, listarCiudades sin país, actualizarPais inexistente).
2. `test/compartido/validaciones.test.js` (20): identificadores válidos/ inválidos (incluye `'1; DROP TABLE'`), cantidades, redondeo, textoObligatorio/montoPositivo.

**Archivos**

- `backend/test/ubicaciones/UbicacionService.test.js`
- `backend/test/compartido/validaciones.test.js`

**Cómo comprobarlo:** `cd backend && npx jest test/ubicaciones test/compartido/validaciones`

**Criterios de aceptación**

- [ ] 34 tests nuevos en verde

**Commit sugerido:** `TEST-B03: Unitarias backend: ubicaciones y validaciones compartidas` · en el PR escribir `Fix #<número del issue>`

---

### TEST-B06 · Unitarias backend: ItemCarrito, Carrito y CarritoService

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, unit, backend, carrito | 2.5 h | Nada, se puede empezar ya | — |

**Problema / objetivo.** El carrito solo tenía la prueba de IDOR de rutas.

**Cómo implementarlo**

1. `ItemCarrito.test.js` (14): cantidades, subtotal, precio inválido, precio 0.
2. `Carrito.test.js` (13): agregar suma cantidades, no duplica al cargar, items es copia, cambiar a 0 elimina, total redondeado.
3. `CarritoService.test.js` (13): usa el repositorio EN MEMORIA real (`crearPersistenciaMemoria`) → rápido y sin MySQL; carritos por cliente; ErrorPersistencia con repo roto (mock).

**Archivos**

- `backend/test/carrito/ItemCarrito.test.js`
- `backend/test/carrito/Carrito.test.js`
- `backend/test/carrito/CarritoService.test.js`

**Cómo comprobarlo:** `cd backend && npx jest test/carrito`

**Criterios de aceptación**

- [ ] 40 tests nuevos en verde

**Commit sugerido:** `TEST-B06: Unitarias backend: ItemCarrito, Carrito y CarritoService` · en el PR escribir `Fix #<número del issue>`

---

### TEST-B07 · Unitarias backend: Boleta y Pago

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, unit, backend, pedidos | 1 h | Nada, se puede empezar ya | — |

**Problema / objetivo.** La boleta arma productos/pagos desde filas producto×pago y nadie probaba que no duplique.

**Cómo implementarlo**

1. `test/pedidos/Boleta.test.js` (10): quita duplicados, total = Σ precio×cantidad, fecha del pedido, inmutable, sin pagos; Pago redondea y valida monto/método.

**Archivos**

- `backend/test/pedidos/Boleta.test.js`

**Cómo comprobarlo:** `cd backend && npx jest test/pedidos/Boleta`

**Criterios de aceptación**

- [ ] 10 tests nuevos en verde

**Commit sugerido:** `TEST-B07: Unitarias backend: Boleta y Pago` · en el PR escribir `Fix #<número del issue>`

---

### FIX-02 · Catálogo vacío hasta pulsar 'Buscar' y búsqueda al escribir con el texto anterior

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | bug, frontend, catalogo | 1 h | Nada, se puede empezar ya | TEST-F02, FUN-06 |

**Problema / objetivo.** Al entrar a /productos no salía nada. Además `onChange` llamaba a `buscarProductos()` con el estado viejo (React aún no actualizó `filtros`), así que buscaba con una letra menos.

**Cómo implementarlo**

1. `Productos.js`: `useEffect(() => { buscarProductos(); }, [])` al montar.
2. `buscarProductos(filtrosABuscar = filtros)` y en `onChange` pasar los filtros nuevos; el botón usa `onClick={() => buscarProductos()}` (si no, recibe el evento como filtros).

**Archivos**

- `frontend/src/modulos/catalogo/ui/productos/Productos.js`

**Cómo comprobarlo:** `mvn test -Dtest=CatalogoTest`

**Criterios de aceptación**

- [ ] CatalogoTest 11/11 y Productos.test.js verdes

**Commit sugerido:** `FIX-02: Catálogo vacío hasta pulsar 'Buscar' y búsqueda al escribir ` · en el PR escribir `Fix #<número del issue>`

---

### FIX-04 · Pagar sin método de pago creaba un pedido huérfano

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | bug, frontend, pedidos | 1 h | Nada, se puede empezar ya | TEST-F03, FUN-08 |

**Problema / objetivo.** Sin elegir PayPal/Tarjeta, el checkout creaba el pedido y luego el pago fallaba con 'Faltan datos': quedaba una deuda que el cliente no pidió.

**Cómo implementarlo**

1. `validarPago.js`: si `metodo` no es `paypal` ni `tarjeta` → `errores.metodo = 'Seleccione un método de pago'` (antes de crear nada).
2. Mostrar `errores.metodo` en los dos `MetodoPago.js` (checkout y deudas).
3. Pruebas: 5 nuevas en `validarPago.test.js`, `MetodoPagoCheckout.test.js` y `CheckoutTest#sinMetodoDePago`.

**Archivos**

- `frontend/src/modulos/pedidos/dominio/validarPago.js`
- `frontend/src/modulos/pedidos/dominio/validarPago.test.js`
- `frontend/src/modulos/pedidos/ui/checkout/MetodoPago.js`
- `frontend/src/modulos/pedidos/ui/deudas/MetodoPago.js`

**Cómo comprobarlo:** `mvn test -Dtest=CheckoutTest`

**Criterios de aceptación**

- [ ] No se crea pedido sin método
- [ ] validarPago 17/17

**Commit sugerido:** `FIX-04: Pagar sin método de pago creaba un pedido huérfano` · en el PR escribir `Fix #<número del issue>`

---

### FIX-05 · Al terminar de pagar una deuda no aparecía en 'Mis Compras' hasta recargar

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | bug, frontend, pedidos | 0.5 h | Nada, se puede empezar ya | TEST-F03, FUN-09 |

**Problema / objetivo.** `onPagoExitoso` solo recargaba deudas.

**Cómo implementarlo**

1. `Deuda.js`: `onPagoExitoso={() => { cargarDeudas(); cargarCompras(); }}`.

**Archivos**

- `frontend/src/modulos/pedidos/ui/deudas/Deuda.js`

**Cómo comprobarlo:** `mvn test -Dtest=DeudasTest`

**Criterios de aceptación**

- [ ] DeudasTest#pagarDeuda y Deuda.test.js (FIX-05) verdes

**Commit sugerido:** `FIX-05: Al terminar de pagar una deuda no aparecía en 'Mis Compras' ` · en el PR escribir `Fix #<número del issue>`

---

### TEST-F02 · Unitarias frontend: Productos, Detalles y Carrito

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, unit, frontend, catalogo, carrito | 3 h | FIX-02 (tú) | — |

**Problema / objetivo.** Catálogo público y carrito sin pruebas de componente.

**Cómo implementarlo**

1. `src/test/catalogo/Productos.test.js` (7): carga al montar (FIX-02), filtros, Buscar con categoría, búsqueda al escribir (FIX-02), Más detalles, sin sesión → login, con sesión agrega.
2. `src/test/catalogo/Detalles.test.js` (5): id de la URL, datos, sección reseñas, agregar con/sin sesión.
3. `src/test/carrito/Carrito.test.js` (7): lista, vacío, +, −, Eliminar, error del backend, Generar Pedido pasa `idCarrito` en el state.
4. Mockear `supabaseClient` igual que `EliminarProducto.test.js` (supabase-js se inicializa al importar).

**Archivos**

- `frontend/src/test/catalogo/Productos.test.js`
- `frontend/src/test/catalogo/Detalles.test.js`
- `frontend/src/test/carrito/Carrito.test.js`

**Cómo comprobarlo:** `cd frontend && npx react-scripts test --watchAll=false src/test/catalogo/Productos src/test/catalogo/Detalles src/test/carrito`

**Criterios de aceptación**

- [ ] 19 tests en verde (2 de Productos fallan sin FIX-02)

**Commit sugerido:** `TEST-F02: Unitarias frontend: Productos, Detalles y Carrito` · en el PR escribir `Fix #<número del issue>`

---

### TEST-F03 · Unitarias frontend: Deuda, PagosPedido, FormularioTarjeta y MetodoPago del checkout

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, unit, frontend, pedidos | 3 h | FIX-04 (tú), FIX-05 (tú) | — |

**Problema / objetivo.** Pagos y deudas sin pruebas de componente (solo existía la del espacio del radio).

**Cómo implementarlo**

1. `Deuda.test.js` (8): listas, vacíos, Pagar deuda, FIX-05 (recarga compras), eliminar con/sin confirmación, boleta (window.open) y error de boleta.
2. `PagosPedido.test.js` (2), `FormularioTarjeta.test.js` (3).
3. `MetodoPagoCheckout.test.js` (6): FIX-04 (sin método no crea pedido), monto mayor, pago parcial, segundo pago reutiliza el pedido, error al crear.

**Archivos**

- `frontend/src/test/pedidos/Deuda.test.js`
- `frontend/src/test/pedidos/PagosPedido.test.js`
- `frontend/src/test/pedidos/FormularioTarjeta.test.js`
- `frontend/src/test/pedidos/MetodoPagoCheckout.test.js`

**Cómo comprobarlo:** `cd frontend && npx react-scripts test --watchAll=false src/test/pedidos`

**Criterios de aceptación**

- [ ] 19 tests nuevos en verde

**Commit sugerido:** `TEST-F03: Unitarias frontend: Deuda, PagosPedido, FormularioTarjeta y ` · en el PR escribir `Fix #<número del issue>`

---

### FUN-06 · Funcionales: Catálogo (listado, filtros, búsqueda, detalle)

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, selenium, catalogo | 2 h | TEST-01 (@lola-creator), FIX-02 (tú) | — |

**Problema / objetivo.** Lo que ve cualquier visitante.

**Cómo implementarlo**

1. `catalogo/CatalogoTest` (11): lista al entrar (FIX-02), tarjeta completa, filtros cargados, filtro por categoría, filtros combinados, buscar con botón y al escribir (FIX-02), sin resultados, Más detalles, agregar sin sesión, catálogo público.
2. Los productos de prueba se crean por API con nombre único (`ClienteDePrueba.unico`).

**Archivos**

- `pruebas-funcionales/.../catalogo/CatalogoTest.java`

**Cómo comprobarlo:** `mvn test -Dtest=CatalogoTest`

**Criterios de aceptación**

- [ ] 11/11

**Commit sugerido:** `FUN-06: Funcionales: Catálogo (listado, filtros, búsqueda, detalle)` · en el PR escribir `Fix #<número del issue>`

---

### FUN-07 · Funcionales: Carrito

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, selenium, carrito | 1.5 h | TEST-01 (@lola-creator) | FUN-08 |

**Problema / objetivo.** Agregar, cantidades, eliminar, carrito por cliente.

**Cómo implementarlo**

1. `carrito/CarritoTest` (9): vacío, agregar desde catálogo y desde la ficha, repetido suma cantidad, + y −, bajar a 0, Eliminar, carritos separados por cliente, Generar Pedido.

**Archivos**

- `pruebas-funcionales/.../carrito/CarritoTest.java`

**Cómo comprobarlo:** `mvn test -Dtest=CarritoTest`

**Criterios de aceptación**

- [ ] 9/9

**Commit sugerido:** `FUN-07: Funcionales: Carrito` · en el PR escribir `Fix #<número del issue>`

---

### FIX-08 · IDOR en pedidos: pagar / ver pagos / deuda / boleta / crear pedido de OTRO cliente

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | bug, seguridad, backend, pedidos, pendiente | 3 h | TEST-01 (@lola-creator) | — |

**Problema / objetivo.** Con cualquier token de cliente se puede pagar el pedido de otro, ver sus pagos, su deuda, bajar su boleta o crear un pedido con su carrito. Las 4 pruebas de `seguridad/PedidosIdorApiTest` lo demuestran (están `@Disabled` para no romper Jenkins).

**Cómo implementarlo**

1. Rojo: quitar los `@Disabled` de `PedidosIdorApiTest` y verlos fallar.
2. `rutasPedidos.js`: pasar `req.usuario` a `registrarPago`, `listarPagos`, `deudaDePedido`, `obtenerBoleta` y `crearDesdeCarrito`.
3. `PedidoService`: obtener el pedido y llamar `pedido.verificarPropietario(usuario.id)` (ya existe; devuelve 403). Para `crearDesdeCarrito` y `deudaDeCarrito` verificar que el carrito sea del cliente (agregar método al GestorCarritos).
4. Actualizar `test/pedidos/PedidoService.test.js` y `rutasPedidos.test.js` (hoy llaman sin usuario) y añadir los casos 'cliente ajeno → 403'.

**Archivos**

- `backend/src/contextos/pedidos/http/rutasPedidos.js`
- `backend/src/contextos/pedidos/aplicacion/PedidoService.js`
- `pruebas-funcionales/.../seguridad/PedidosIdorApiTest.java`

**Cómo comprobarlo:** `mvn test -Dtest=PedidosIdorApiTest`

**Criterios de aceptación**

- [ ] 5/5 verdes sin @Disabled
- [ ] Las pruebas de pedidos del equipo siguen verdes

**Commit sugerido:** `FIX-08: IDOR en pedidos: pagar / ver pagos / deuda / boleta / crear ` · en el PR escribir `Fix #<número del issue>`

---

### FUN-08 · Funcionales: Checkout y pago

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, selenium, pedidos | 2.5 h | FUN-07 (tú), FIX-04 (tú) | FUN-09 |

**Problema / objetivo.** Carrito → dirección → pago total/parcial, PayPal/tarjeta, validaciones.

**Cómo implementarlo**

1. `pedidos/CheckoutTest` (9): pago requiere dirección, agregar dirección en el checkout, pago total PayPal (vuelve al catálogo, pedido en compras, carrito vacío), pago parcial, tarjeta válida, tarjeta inválida (5 errores), monto 0, monto mayor, FIX-04.

**Archivos**

- `pruebas-funcionales/.../pedidos/CheckoutTest.java`

**Cómo comprobarlo:** `mvn test -Dtest=CheckoutTest`

**Criterios de aceptación**

- [ ] 9/9

**Commit sugerido:** `FUN-08: Funcionales: Checkout y pago` · en el PR escribir `Fix #<número del issue>`

---

### FUN-09 · Funcionales: Deudas, compras, pagos y boleta

| Responsable | Etiquetas | Estimación | Depende de (esperar) | Bloquea a |
|---|---|---|---|---|
| @ekials | testing, selenium, pedidos | 2 h | FUN-08 (tú), FIX-05 (tú) | — |

**Problema / objetivo.** Pantalla /deudas.

**Cómo implementarlo**

1. `pedidos/DeudasTest` (9): vacío, deuda parcial con montos, pagar deuda → compras (FIX-05), abono mayor, ver/ocultar pagos, cancelar eliminación, eliminar devuelve saldo al perfil, boleta (intercepta window.open → blob:), pedidos por cliente.
2. Usa `api.crearPedidoPendiente(cliente)` para preparar el pedido rápido.

**Archivos**

- `pruebas-funcionales/.../pedidos/DeudasTest.java`

**Cómo comprobarlo:** `mvn test -Dtest=DeudasTest`

**Criterios de aceptación**

- [ ] 9/9

**Commit sugerido:** `FUN-09: Funcionales: Deudas, compras, pagos y boleta` · en el PR escribir `Fix #<número del issue>`

---
