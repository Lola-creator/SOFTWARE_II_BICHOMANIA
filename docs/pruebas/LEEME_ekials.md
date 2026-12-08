# Paquete de @ekials

Descomprime este zip **en la raíz del repo** (donde están `backend/`, `frontend/` y el `Jenkinsfile`): cada archivo cae en su carpeta.

```bat
git checkout development
git pull
git checkout -b feature/pruebas-catalogo-pedidos
:: descomprimir aquí el zip
git status
```

Haz **un commit por issue** (los archivos de cada issue están en `docs/pruebas/ISSUES_ekials.md`) y abre el PR a `development`. Nunca `git push --force`.

## Archivos nuevos (18)

- `backend/test/carrito/ItemCarrito.test.js`
- `backend/test/carrito/Carrito.test.js`
- `backend/test/carrito/CarritoService.test.js`
- `backend/test/pedidos/Boleta.test.js`
- `backend/test/ubicaciones/UbicacionService.test.js`
- `backend/test/compartido/validaciones.test.js`
- `frontend/src/test/catalogo/Productos.test.js`
- `frontend/src/test/catalogo/Detalles.test.js`
- `frontend/src/test/carrito/Carrito.test.js`
- `frontend/src/test/pedidos/Deuda.test.js`
- `frontend/src/test/pedidos/PagosPedido.test.js`
- `frontend/src/test/pedidos/FormularioTarjeta.test.js`
- `frontend/src/test/pedidos/MetodoPagoCheckout.test.js`
- `pruebas-funcionales/src/test/java/bichomania/funcional/catalogo/CatalogoTest.java`
- `pruebas-funcionales/src/test/java/bichomania/funcional/carrito/CarritoTest.java`
- `pruebas-funcionales/src/test/java/bichomania/funcional/pedidos/CheckoutTest.java`
- `pruebas-funcionales/src/test/java/bichomania/funcional/pedidos/DeudasTest.java`
- `pruebas-funcionales/src/test/java/bichomania/funcional/seguridad/PedidosIdorApiTest.java`

## Archivos que reemplazan a uno existente (6)

- `frontend/src/modulos/catalogo/ui/productos/Productos.js`
- `frontend/src/modulos/pedidos/dominio/validarPago.js`
- `frontend/src/modulos/pedidos/dominio/validarPago.test.js`
- `frontend/src/modulos/pedidos/ui/checkout/MetodoPago.js`
- `frontend/src/modulos/pedidos/ui/deudas/MetodoPago.js`
- `frontend/src/modulos/pedidos/ui/deudas/Deuda.js`

## Antes de subir, espera a…

- **TEST-01** de @lola-creator (Proyecto Maven de pruebas funcionales (Selenium + JUnit 5) y clases de soporte) — tus issues: FIX-08, FUN-06, FUN-07

Lo que no depende de nadie (unitarias y FIX) puedes subirlo ya.

## Cómo correr todo en tu máquina (Windows, cmd)

```bat
:: 1) Backend EN MEMORIA (no toca MySQL; trae admin@bichomania.com / Admin1234 y cliente@gmail.com / Cliente123)
cd backend
set PERSISTENCIA=memoria&& set LOGIN_MAX_INTENTOS=1000&& set TOKEN_SECRETO=secreto-local-pruebas-bichomania-2026&& node index.js

:: 2) Frontend (otra consola)
cd frontend
npm start

:: 3) Pruebas (otra consola)
cd backend && npx jest                                   & :: unitarias backend
cd frontend && npx react-scripts test --watchAll=false   & :: unitarias frontend
cd pruebas-funcionales && mvn test                       & :: Selenium (se ve el Chrome)
cd pruebas-funcionales && mvn test -Dheadless=true -Dtest=LoginTest   & :: una sola clase, sin ventana
```

Reglas de la suite Selenium: la API (`ApiPruebas`) solo prepara datos; lo que se prueba se hace por la pantalla.
Cada prueba crea su propio cliente/producto con nombre único, así no importa el orden ni si el backend ya tiene datos.
Nunca `Thread.sleep`: usa `visible(...)`, `esperarRuta(...)`, `aceptarAlerta()` de `PruebaBase`.
