# Pruebas de rendimiento (JMeter) · responsable: paoloavalos

Carga sobre el **backend en memoria** (los mismos datos semilla de las pruebas funcionales: admin@bichomania.com y el producto 1).

| Archivo | Para qué |
|---|---|
| `bichomania.jmx` | Plan de JMeter 5.6 con 3 grupos que corren a la vez: **Visitantes** (catálogo público), **Clientes** (registro → login → dirección y, en cada vuelta, carrito → pedido → pago) y **Empleados** (clientes, categorías, encuestas). |
| `umbrales.json` | Límites de aceptación: p95 y % de errores, globales y por endpoint. |
| `verificar-umbrales.js` | Lee los `.jtl` y termina con error si algún endpoint se pasa del límite. Jenkins falla el build con eso. |
| `verificar-umbrales.test.js` | Pruebas del verificador: `node --test verificar-umbrales.test.js` |

Jenkins corre **todos** los `.jmx` de esta carpeta. Si quieres separar escenarios, crea otro `.jmx` y se ejecuta solo.

## Instalar JMeter (una vez, en la PC de Jenkins y en la tuya)

1. Bajar el `.zip` de https://jmeter.apache.org/download_jmeter.cgi (5.6.3) y descomprimir en `C:\apache-jmeter-5.6.3`.
2. Necesita Java 8+ (ya está el jdk17 de Jenkins).
3. En Jenkins el parámetro `JMETER_HOME` ya apunta a `C:\apache-jmeter-5.6.3`.

## Correrlo en tu PC

```bat
:: 1) backend en memoria (otra consola) — LOGIN_MAX_INTENTOS alto o el límite de 5 logins/min da errores falsos
cd backend
set PERSISTENCIA=memoria&& set LOGIN_MAX_INTENTOS=100000&& set TOKEN_SECRETO=secreto-solo-para-pruebas-jenkins-local&& node index.js

:: 2) carga (en pruebas-rendimiento)
cd pruebas-rendimiento
rmdir /s /q resultados reporte 2>nul & mkdir resultados
C:\apache-jmeter-5.6.3\bin\jmeter.bat -n -t bichomania.jmx -l resultados\bichomania.jtl -e -o reporte\bichomania -JHILOS=10 -JDURACION=60
node verificar-umbrales.js resultados umbrales.json
:: abrir reporte\bichomania\index.html
```

Parámetros (`-JNOMBRE=valor`): `HOST`, `PUERTO`, `HILOS` (visitantes, 10), `HILOS_CLIENTES` (5), `HILOS_EMPLEADOS` (2), `DURACION` (60 s), `RAMPA` (10 s), `PAUSA_MS` (300).

Para editar el plan con ventana: `C:\apache-jmeter-5.6.3\bin\jmeter.bat` → File → Open → `bichomania.jmx`. Para depurar, agrega un *View Results Tree* y córrelo con 1 hilo.

## Si algo sale fuera de umbral

Mira en `reporte/.../index.html` qué endpoint y desde qué número de usuarios empieza a subir. Los sospechosos están en `docs/pruebas/ISSUES_paoloavalos_fase2.md` (REN-03).
