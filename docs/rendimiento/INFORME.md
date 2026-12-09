# Informe de rendimiento · Bichomanía

**Responsable:** @paoloavalos

Este informe resume qué se midió, contra qué umbrales y qué se corrigió en el backend a partir de los resultados.

## 1. Herramientas

| Elemento | Valor |
|---|---|
| Herramienta de carga | Apache JMeter 5.6.3 (modo consola) |
| Plan de carga | `pruebas-rendimiento/bichomania.jmx` |
| Verificador de umbrales | `pruebas-rendimiento/verificar-umbrales.js` |
| Integración continua | Jenkins, etapa *Pruebas de rendimiento (JMeter)* |
| Base de datos | En Jenkins, persistencia en memoria. Para las correcciones, MySQL local de pruebas |

JMeter, el backend y MySQL corrieron en la misma PC.

## 2. Usuarios simulados (REN-01)

El plan tiene 3 grupos que corren en paralelo. Cada hilo es un usuario virtual que repite su recorrido durante toda la prueba.

| Grupo | Qué hace cada usuario |
|---|---|
| Visitantes | Catálogo, listas, filtro por categoría, detalle y reseñas |
| Clientes | Registro, login y dirección una vez; luego carrito → pedido → pago → compras → perfil |
| Empleados | Login una vez; luego clientes, crear/borrar categoría, crear y listar encuestas |

Carga normal (la de Jenkins): 10 visitantes, 5 clientes y 2 empleados durante 60 s, con 300 ms de pausa entre peticiones.

Al armar el plan se corrigió que `GET /encuestas` y `POST /crear_encuesta` respondían 400 porque el backend exige `id_empleado`; ahora se toma del login.

**Resultado:** 0 % de errores en todos los endpoints.

## 3. Umbrales de aceptación (REN-02)

`verificar-umbrales.js` lee los resultados de JMeter, calcula por endpoint el promedio, el p95 (el 95 % de las peticiones responde en menos de ese tiempo) y el % de errores, y hace fallar el build si algo se pasa.

| Endpoint | p95 máximo |
|---|---|
| Todos (global) | 1000 ms |
| `POST /login/*`, `POST /registrar` | 2000 ms (bcrypt es lento a propósito) |
| `GET /productos` | 500 ms |
| `GET /producto/:id` | 300 ms |
| Errores (global) | 1 % |

El verificador tiene 7 pruebas unitarias.

## 4. Corrección 1: pool de conexiones a MySQL (REN-03)

**Problema:** el pool tenía solo 2 conexiones. Con muchos usuarios a la vez, las consultas hacían cola.

Con carga normal no se notaba (p95 total de 39 ms). Con estrés (200 visitantes, 25 clientes y 5 empleados, sin pausa) sí: consultas simples como `GET /listas` subían de 8 ms a unos 350 ms porque esperaban una conexión libre.

**Corrección:** el tamaño del pool se configura con `DB_POOL_MAX` (por defecto 10). Se hizo con TDD: primero la prueba `conexion.test.js` (en rojo) y después el código (7/7 en verde).

| Estrés, 60 s | Pool de 2 | Pool de 10 | Cambio |
|---|---|---|---|
| Peticiones atendidas | 34 385 | 44 494 | +29 % |
| Promedio total | 371 ms | 286 ms | −23 % |
| p95 total | 705 ms | 507 ms | −28 % |
| Endpoints fuera de umbral | 7 | 3 | −4 |
| Errores | 0 % | 0 % | — |

## 5. Corrección 2: paginación de `GET /productos` (REN-05)

**Problema:** `GET /productos` devolvía todo el catálogo. Con 10 003 productos en la base de pruebas, toda la API se volvía lenta, no solo ese endpoint: Node atiende con un solo hilo y, mientras arma esa respuesta gigante, no atiende a nadie más.

| Sin paginación, 10 003 productos | Resultado |
|---|---|
| `GET /productos` p95 | 1028 ms (umbral 500 ms) |
| `GET /listas` promedio | 312 ms (8 ms con catálogo pequeño) |
| p95 total de la API | 1203 ms |
| APDEX total | 0.726 |

**Corrección:** `GET /productos?pagina=&limite=` devuelve solo la página pedida. Sin parámetros devuelve los primeros 100, así que el frontend no tuvo que cambiar. Se hizo con TDD: primero las pruebas (en rojo) y después el código (57/57 pruebas del catálogo en verde).

## 6. Pendientes

- Botón "Ver más" en el catálogo del frontend para pedir la página siguiente cuando haya más de 100 productos.
- `POST /carrito/agregar` y `POST /pagos/registrar` siguen cerca de 1.3 s de p95 con estrés; con carga normal están dentro de umbral.
- `GET /encuestas` y `POST /crear_encuesta` reciben `id_empleado` en la petición en vez de tomarlo del token (avisado a seguridad).

## 7. Cómo repetir las pruebas

Ver `pruebas-rendimiento/README.md`. Resumen:

```powershell
# Backend en memoria (igual que Jenkins), dentro de backend/
$env:PERSISTENCIA="memoria"; $env:LOGIN_MAX_INTENTOS="100000"; $env:TOKEN_SECRETO="secreto-solo-para-pruebas-jenkins-local"; node index.js

# JMeter y verificador, dentro de pruebas-rendimiento/
mkdir resultados, reporte -Force
C:\apache-jmeter-5.6.3\bin\jmeter.bat -n -t bichomania.jmx -l resultados\bichomania.jtl -e -o reporte\bichomania -JHILOS=10 -JDURACION=60
node verificar-umbrales.js resultados umbrales.json
```
