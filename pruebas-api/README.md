# Pruebas de API

Pruebas de caja negra contra el backend ya levantado (por defecto `http://localhost:3001`).
En cada petición se verifica:

- **Código HTTP** esperado (200, 400, 401, 403, 404).
- **Tiempo de respuesta** menor a `LIMITE_MS` (por defecto 1000 ms).
- **Valores de negocio** (precio del producto, total del carrito 2 × 199.90 = 399.80 y 3 × 199.90 = 599.70, que el perfil no devuelva la contraseña, etc.).

| Grupo  | Qué prueba |
|--------|------------|
| API-01 | Servidor, cabeceras de seguridad, rutas privadas sin token (401) e inexistentes (404) |
| API-02 | Login de cliente y empleado, registro inválido, perfil, permisos de roles |
| API-03 | Catálogo: lista, detalle, 404, clasificaciones, permisos de empleado |
| API-04 | Carrito: agregar, cambiar cantidad, total correcto, cantidad negativa, vaciar |
| API-05 | Países y ciudades |
| API-06 | Reseñas: crear, listar, eliminar, puntuación inválida, 404 |
| API-07 | Encuestas activas |

## Correr en local

Con el backend levantado en memoria (`PERSISTENCIA=memoria`, usuarios demo):

```
node --test pruebas-api/api.test.js
```

Variables opcionales: `URL_API` (otra dirección) y `LIMITE_MS` (otro tiempo máximo).

## En Jenkins

La etapa **"Pruebas de API"** las corre después de levantar la app y publica el reporte JUnit
(`pruebas-api/reportes/junit-api.xml`), que se ve en la pestaña *Test Result* del build.
