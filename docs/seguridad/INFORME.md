# Informe de seguridad

Pruebas de seguridad sobre el backend (API en `localhost:3001`) y el frontend servido ya compilado (`npm run build` + `npx serve -s build -l 3000`), con persistencia en memoria. Herramientas: OWASP ZAP 2.17 (planes `zap-publico.yaml`, `zap-cliente.yaml`, `zap-empleado.yaml`, ZAP con 2 GB de memoria) y `npm audit --omit=dev` (`auditar-dependencias.js`). El detalle de como correrlo esta en [pruebas-seguridad/README.md](../../pruebas-seguridad/README.md).

## Resultados antes y despues

### OWASP ZAP (alertas por sitio)

| Plan | Antes (Altas / Medias / Bajas / Informativas) | Despues (Altas / Medias / Bajas / Informativas) |
|---|---|---|
| Publico (frontend + API sin sesion) | 0 / 4 / 4 / 3 | 0 / 1 / 1 / 5 |
| API con sesion de cliente | 0 / 0 / 2 / 1 | 0 / 0 / 1 / 1 |
| API con sesion de empleado | 0 / 1 / 2 / 1 | 0 / 1 / 0 / 2 |

Las dos mediciones se hicieron en la misma maquina y con el mismo procedimiento. Las alertas informativas suben porque ZAP ahora reporta que encontro la cabecera CSP en modo solo reporte, que es la politica nueva.

| Alerta | Antes | Despues |
|---|---|---|
| Falta de cabecera anti-clickjacking (Media) | 3000 y 3001 | corregida |
| Cabecera Content Security Policy (CSP) no configurada (Media) | 3000 y 3001 | queda en modo solo reporte (ver riesgos) |
| Falta encabezado X-Content-Type-Options (Baja) | 3000 y 3001 | corregida |
| El servidor divulga informacion en el encabezado X-Powered-By (Baja) | 3001 en los tres planes | corregida |
| Divulgacion de marcas de tiempo Unix (Baja) | 3000 | se mantiene (falso positivo en el paquete JavaScript de React) |
| XSS persistente en respuesta JSON (Baja) | 3001, cliente | se mantiene (ver riesgos) |

Capturas del estado inicial:

![npm audit antes](img/npm-audit-antes.png)
![ZAP publico antes](img/zap-publico-antes.png)
![ZAP cliente antes](img/zap-cliente-antes.png)
![ZAP empleado antes](img/zap-empleado-antes.png)

### npm audit (`--omit=dev`)

| Proyecto | Antes (Criticas / Altas / Moderadas / Bajas) | Despues (Criticas / Altas / Moderadas / Bajas) |
|---|---|---|
| backend | 1 / 9 / 7 / 0 | 0 / 2 / 6 / 0 |
| frontend | 5 / 38 / 49 / 6 | 1 / 21 / 39 / 4 |

La captura inicial muestra 1 / 7 / 3 en el backend porque se tomo dias antes; la base de avisos de npm se actualizo y el mismo `package-lock.json` dio 1 / 9 / 7 al repetir la medicion.

## Que se corrigio

- Funcion intermedia de Express `backend/src/compartido/http/cabecerasSeguridad.js`, montada antes de CORS y de la politica de acceso para que tambien las respuestas 401 y 403 lleven las cabeceras:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Cache-Control: no-store` en las respuestas de datos (no en `/uploads`, que son imagenes publicas)
  - `Content-Security-Policy-Report-Only: default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`
- `app.disable("x-powered-by")` en Express.
- `frontend/public/serve.json` con las mismas cabeceras para la version compilada que se sirve con `serve` y `Cache-Control: no-store` en `index.html`.
- `npm audit fix` (sin `--force`) en backend y frontend. Las pruebas unitarias siguen en verde despues del cambio. En el frontend se rehizo el `package-lock.json`, lo que ademas arregla `npm ci` (antes fallaba sin `--legacy-peer-deps`).
- Pruebas nuevas: `backend/test/compartido/cabecerasSeguridad.test.js` y `backend/test/compartido/appCabeceras.test.js`.

## Riesgos aceptados

| Riesgo | Motivo |
|---|---|
| CSP en modo solo reporte (`Report-Only`) | Se deja en observacion para no romper el frontend (fuentes de Google, imagenes de Supabase) antes de la presentacion. ZAP sigue marcando "Cabecera CSP no configurada" porque solo cuenta una politica que se aplica. El paso siguiente es cambiarla a `Content-Security-Policy`. |
| exceljs y su cadena (uuid, unzipper, archiver, glob, rimraf, zip-stream) en el backend | El arreglo pide `--force` con cambio de version mayor. Ademas `exceljs` esta declarado en `package.json` pero ningun archivo del backend lo usa, asi que no se ejecuta. |
| xlsx en el frontend | No hay version corregida en npm. Solo se usa para exportar encuestas a Excel (`json_to_sheet` y `writeFile`); las vulnerabilidades (contaminacion de prototipos y denegacion de servicio por expresiones regulares) estan en la lectura de archivos, que la aplicacion no hace. |
| Dependencias de react-scripts (webpack-dev-server, svgo, postcss, serialize-javascript, websocket-driver, nth-check, etc.) | Solo participan en la compilacion y en el servidor de desarrollo, no llegan al codigo que se sirve. `npm audit fix --force` propone instalar `react-scripts@0.0.0`, que rompe el proyecto. |
| firebase (via @grpc/grpc-js) | Esta declarado pero no se importa en `src`, asi que no entra al codigo compilado. El arreglo propuesto baja a `firebase@9.14.0`. |
| XSS persistente en `/direccion` (alerta Baja de ZAP) | La API responde JSON, React escapa el texto al pintarlo, y `nosniff` mas la CSP impiden que el navegador lo interprete como HTML o script. |
| Divulgacion de marcas de tiempo en el frontend | Es un numero dentro del codigo minificado de React, no una fecha del servidor. |

## IDOR en pedidos (FIX-08, issue #46)

Antes, un cliente con sesion podia consultar la deuda, registrar pagos, ver los pagos o descargar la boleta de un pedido de otro cliente, y crear un pedido desde un carrito ajeno, solo cambiando el id en la URL o en el cuerpo. La correccion (pull request #57) verifica que el pedido o carrito pertenezca al usuario del token y responde 403 si no.

ZAP no detecta este tipo de fallo: cada plan escanea con un solo usuario y no sabe que pedido pertenece a quien, asi que una respuesta 200 con datos ajenos le parece normal. Por eso hay pruebas propias, incluidas en el pull request #57:

- Unitarias en `backend/test/pedidos/PedidoService.test.js` y `backend/test/pedidos/rutasPedidos.test.js` (cliente ajeno recibe 403).
- Prueba de API `pruebas-funcionales/.../seguridad/PedidosIdorApiTest.java`, que registra dos clientes por la API y comprueba que uno no puede pagar, ver pagos, descargar la boleta ni usar el carrito del otro (403), y que el duenio si puede.
