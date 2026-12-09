# Pruebas de seguridad (npm audit + OWASP ZAP, sin Docker)

| Archivo | Para qué |
|---|---|
| `auditar-dependencias.js` | `npm audit` (solo producción) de backend y frontend. Guarda `reportes/npm-audit-*.json`. En Jenkins deja el build **INESTABLE** si hay vulnerabilidades altas/críticas. |
| `obtener-token.js` | Hace login con los usuarios semilla y escribe solo el token. Jenkins se lo pasa a ZAP. |
| `zap-publico.yaml` | Spider + escaneo pasivo del frontend (3000) y escaneo activo de la API pública (3001), sin sesión. |
| `zap-cliente.yaml` | Escaneo activo de la API **con token de cliente** (carrito, direcciones, pedidos, pagos, reseñas, encuestas). |
| `zap-empleado.yaml` | Escaneo activo de la API **con token de empleado** (clientes, clasificaciones, encuestas, productos). |

Jenkins corre **todos** los `zap-*.yaml` de esta carpeta contra la app levantada en memoria. Cada plan termina con
`exitStatus`: si hay alertas de riesgo **Alto** el build falla (o queda inestable si desmarcas `ZAP_FALLA_BUILD`).
Los reportes HTML/JSON quedan como artefactos del build en `pruebas-seguridad/reportes/`.

## Cómo se usa el token en ZAP

`zap-cliente.yaml` y `zap-empleado.yaml` empiezan con un job `script` que agrega un script *httpsender* (Graal.js).
Ese script lee `ZAP_TOKEN_CLIENTE` o `ZAP_TOKEN_EMPLEADO` con `System.getenv` y pone `Authorization: Bearer <token>`
en cada petición a `http://localhost:3001`. Se hace así porque el job `replacer` no reemplaza `${ZAP_TOKEN_...}`
y las peticiones salían sin sesión. La primera petición de cada plan pide `responseCode: 200`: si el token no
llega, el plan termina con advertencias.

## Instalar ZAP (una vez, en la PC de Jenkins y en la tuya)

1. Bajar el instalador de Windows de https://www.zaproxy.org/download/ (2.16 o superior: el job `exitStatus` necesita 2.15+).
2. Instalar en la ruta por defecto: `C:\Program Files\ZAP\Zed Attack Proxy` (el parámetro `ZAP_HOME` de Jenkins ya apunta ahí).
3. Abrir ZAP una vez con ventana, aceptar la licencia y en *Help → Check for Updates* actualizar los add-ons. Cerrar.
4. **Puerto 8090**: el 8080 lo usa Jenkins; por eso se lanza con `-port 8090`.

## Memoria de ZAP

`zap.bat` arranca Java con `-Xmx512m` si no encuentra `%USERPROFILE%\ZAP\.ZAP_JVM.properties`, y con 512 MB el
escaneo activo puede terminar con el reporte vacío. En tu PC crea ese archivo con una sola línea:

```
-Xmx2g
```

Otra opción es `set _JAVA_OPTIONS=-Xmx2g` antes de llamar a `zap.bat`.

En la PC de Jenkins el archivo va en la carpeta `ZAP` del perfil del usuario con el que corre el servicio de Jenkins.

## Correrlo en tu PC

```bat
:: backend + frontend levantados (ver docs/pruebas/LEEME_*.md), luego:
cd pruebas-seguridad
node auditar-dependencias.js

for /f %t in ('node obtener-token.js cliente') do set ZAP_TOKEN_CLIENTE=%t
for /f %t in ('node obtener-token.js empleado') do set ZAP_TOKEN_EMPLEADO=%t
set ZAP_REPORTES=%cd%\reportes

pushd "C:\Program Files\ZAP\Zed Attack Proxy"
zap.bat -cmd -port 8090 -autorun "%ZAP_REPORTES%\..\zap-cliente.yaml"
popd
:: abrir reportes\zap-cliente.html
```

Para ver/editar un plan con ventana: ZAP → pestaña *Automation* → *Load plan*.

## Falsos positivos

Si una alerta no aplica (por ejemplo, algo que solo pasa porque las pruebas corren en `http://localhost`), no se borra el plan:
se agrega un job `alertFilter` al inicio del `.yaml` con el `ruleId` de la alerta, `newRisk: "False Positive"` y una línea
de comentario que explique por qué. Eso queda documentado en el informe.
