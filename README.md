# Bichomania · Proyecto Final Ingeniería de Software II

Aplicación web de una tienda de artículos deportivos (camisetas, accesorios y productos de equipos y competencias), evolucionada con un pipeline de integración y despliegue continuo (CI/CD) en Jenkins.

## Índice

1. [Equipo de trabajo](#1-equipo-de-trabajo)
2. [Propósito del proyecto](#2-propósito-del-proyecto)
3. [Funcionalidades](#3-funcionalidades)
4. [Modelo de dominio](#4-modelo-de-dominio)
5. [Visión general de arquitectura](#5-visión-general-de-arquitectura)
6. [Módulos y servicios REST](#6-módulos-y-servicios-rest)
7. [Pipeline CI/CD](#7-pipeline-cicd)
8. [Gestión de issues y tareas](#8-gestión-de-issues-y-tareas)
9. [Cómo ejecutar el proyecto](#9-cómo-ejecutar-el-proyecto)

## 1. Equipo de trabajo

**Equipo:** Bichomania

| Integrante | Usuario GitHub |
|---|---|
| Sabrina Isabel Flores Perez | [@Lola-creator](https://github.com/Lola-creator) |
| Alice Gabriela Sucasaca Ilasaca | [@ekials](https://github.com/ekials) |
| Paolo Renato Avalos Nieto | [@PaoloAvalos](https://github.com/PaoloAvalos) |

## 2. Propósito del proyecto

Bichomania permite a los clientes ver un catálogo de artículos deportivos, agregarlos a un carrito, generar pedidos, pagarlos total o parcialmente (PayPal o tarjeta), descargar su boleta, dejar reseñas y votar en encuestas. Los empleados administran productos, clasificaciones, ubicaciones, clientes y encuestas.

El objetivo del curso fue evolucionar esta aplicación aplicando modularidad (DDD), pruebas automatizadas funcionales y no funcionales, y un pipeline CI/CD en Jenkins.

## 3. Funcionalidades

```mermaid
flowchart LR
    V([Visitante])
    C([Cliente])
    E([Empleado])

    V --> UC1[Ver catálogo y detalle]
    V --> UC2[Registrarse]
    C --> UC3[Iniciar sesión]
    C --> UC4[Gestionar carrito]
    C --> UC5[Crear pedido y pagar]
    C --> UC6[Ver deudas, compras y boleta]
    C --> UC7[Gestionar direcciones]
    C --> UC8[Publicar reseñas]
    C --> UC9[Votar en encuestas]
    E --> UC3
    E --> UC10[Gestionar productos]
    E --> UC11[Gestionar clasificaciones]
    E --> UC12[Gestionar países y ciudades]
    E --> UC13[Ver clientes]
    E --> UC14[Crear y cerrar encuestas]
```

## 4. Modelo de dominio

```mermaid
classDiagram
    class Cliente
    class Empleado
    class Producto
    class Clasificacion
    class Carrito
    class ItemCarrito
    class Pedido
    class Pago
    class Boleta
    class Direccion
    class Resena
    class Encuesta
    class OpcionEncuesta

    Cliente "1" --> "*" Carrito
    Carrito "1" *-- "*" ItemCarrito
    ItemCarrito "*" --> "1" Producto
    Producto "*" --> "*" Clasificacion
    Cliente "1" --> "*" Pedido
    Pedido "1" --> "1" Carrito
    Pedido "1" *-- "*" Pago
    Pedido "1" --> "1" Boleta
    Pedido "*" --> "1" Direccion
    Cliente "1" --> "*" Direccion
    Cliente "1" --> "*" Resena
    Resena "*" --> "1" Producto
    Empleado "1" --> "*" Encuesta
    Encuesta "1" *-- "*" OpcionEncuesta
```

| Módulo (contexto) | Entidades y agregados |
|---|---|
| Identidad | Cliente, Empleado, CorreoElectronico, PoliticaContrasena |
| Catálogo | Producto, Clasificacion, ReglasProducto, Paginacion |
| Carrito | Carrito (agregado), ItemCarrito |
| Pedidos | Pedido (agregado), Pago, Boleta |
| Ubicaciones | País, Ciudad, Dirección |
| Reseñas | Resena |
| Encuestas | Encuesta (agregado), OpcionEncuesta |

## 5. Visión general de arquitectura

- **Frontend:** React 19 (HTML + JS + CSS), organizado por módulos en `frontend/src/modulos/<modulo>/{dominio,infraestructura,ui}`.
- **Backend:** Node.js + Express 5 con MySQL (`mysql2`) y modo en memoria para pruebas.
- **Arquitectura:** Domain-Driven Design con Arquitectura Limpia. Cada contexto acotado tiene sus capas: `dominio` (entidades y reglas), `aplicacion` (servicios / casos de uso), `infraestructura` (repositorios MySQL y memoria) y `http` (rutas Express).

```mermaid
flowchart TB
    subgraph Frontend [Frontend React]
        UI[ui] --> DOMF[dominio] 
        UI --> INF[infraestructura *Api.js]
    end
    INF -- HTTP / JSON + token --> RUTAS

    subgraph Backend [Backend Express]
        ARR[arranque: app.js, persistencia] --> RUTAS
        subgraph Contexto [contextos: identidad, catalogo, carrito, pedidos, ubicaciones, resenas, encuestas]
            RUTAS[http: rutas] --> APP[aplicacion: servicios]
            APP --> DOM[dominio: entidades y reglas]
            APP --> PUERTOS[puertos / repositorios]
            REPO[infraestructura: MySQL y memoria] -.implementa.-> PUERTOS
        end
        COMP[compartido: token, acceso, cabeceras de seguridad, errores] --> RUTAS
    end
    REPO --> DB[(MySQL)]
```

```
backend/src/
├── arranque/        app.js, persistencia en MySQL o en memoria
├── compartido/      http (token, politica de acceso, cabeceras de seguridad), dominio, infraestructura
└── contextos/
    ├── identidad/   dominio · aplicacion · infraestructura · http
    ├── catalogo/
    ├── carrito/
    ├── pedidos/
    ├── ubicaciones/
    ├── resenas/
    └── encuestas/
```

## 6. Módulos y servicios REST

La API está documentada con el formato estándar **OpenAPI 3.0** y la herramienta **Swagger**:

- Especificación: [`backend/docs/openapi.yaml`](backend/docs/openapi.yaml)
- Swagger UI (con el backend levantado): <http://localhost:3001/api-docs>
- Spec en JSON: <http://localhost:3001/api-docs.json>
- Guía por módulo (propósito, operaciones y modelos): [`docs/api/README.md`](docs/api/README.md)

| Módulo | Propósito | Operaciones principales |
|---|---|---|
| Identidad | Registro, login, perfil y clientes | `POST /registrar`, `POST /login/user`, `POST /login/employee`, `GET /profile`, `GET /clientes` |
| Catálogo | Productos y clasificaciones | `GET /productos`, `GET /producto/{id}`, `POST /productos/agregar`, `PUT /productos/editar/{id}`, `DELETE /productos/eliminar/{id}`, `GET/POST/DELETE /categorias`, `/marcas`, `/equipos`, `/competencias` |
| Carrito | Carrito activo del cliente | `GET /carrito`, `POST /carrito/agregar`, `PUT /carrito/actualizar`, `DELETE /carrito/eliminar-item`, `DELETE /carrito/vaciar`, `GET /carrito/total` |
| Pedidos | Pedidos, pagos, deudas y boleta | `POST /pedido/crear`, `DELETE /pedido/eliminar/{id}`, `POST /pagos/registrar`, `GET /pagos/{id}`, `GET /deudas/{id}`, `GET /compras/{id}`, `GET /boleta/{id}` |
| Ubicaciones | Países, ciudades y direcciones | `GET/POST/PUT /paises`, `GET/POST/PUT /ciudades`, `GET /direccion`, `POST /direccionAgregar` |
| Reseñas | Reseñas de productos | `POST /resenas`, `GET/PUT/DELETE /resenas/{id}` |
| Encuestas | Encuestas y votos | `POST /crear_encuesta`, `GET /encuestas-activas`, `POST /votar`, `GET /encuesta_ganadora/{id}` |

Las rutas protegidas usan `Authorization: Bearer <token>` (token del login).

## 7. Pipeline CI/CD

El pipeline está en el [`Jenkinsfile`](Jenkinsfile) y se dispara automáticamente con cada commit (`pollSCM`).

```mermaid
flowchart LR
    A[Checkout] --> B[Pruebas unitarias<br/>Jest backend y frontend]
    B --> C[Levantar app de pruebas]
    C --> D[Pruebas funcionales<br/>Selenium + Maven]
    D --> E[Pruebas de rendimiento<br/>JMeter]
    E --> F[Pruebas de seguridad<br/>npm audit + OWASP ZAP]
    F --> G[Apagar app de pruebas]
    G --> H[Análisis estático<br/>SonarQube]
    H --> I[Quality Gate]
    I --> J[Despliegue<br/>Docker Compose]
```

| Etapa | Herramienta | Detalle |
|---|---|---|
| Construcción automática | npm (`npm ci`, `npm run build`), Maven | Compilación, gestión de dependencias y empaquetado del frontend |
| Análisis estático | SonarQube + Quality Gate | Integrado con Jenkins; el build espera el resultado del Quality Gate |
| Pruebas unitarias | Jest (xUnit) con mocks | Backend y frontend, reportes JUnit y cobertura (lcov) para Sonar |
| Pruebas funcionales | Selenium + JUnit 5 (Maven) | Carpeta [`pruebas-funcionales/`](pruebas-funcionales) |
| Pruebas de API | Pruebas de rutas (Jest) y `PedidosIdorApiTest` | Verifican códigos HTTP y valores de negocio; contrato en OpenAPI |
| Pruebas de rendimiento | JMeter + verificador de umbrales | Carpeta [`pruebas-rendimiento/`](pruebas-rendimiento), informe en [`docs/rendimiento/INFORME.md`](docs/rendimiento/INFORME.md) |
| Pruebas de seguridad | npm audit + OWASP ZAP | Carpeta [`pruebas-seguridad/`](pruebas-seguridad), informe en [`docs/seguridad/INFORME.md`](docs/seguridad/INFORME.md) |
| Gestión de issues | GitHub Projects → Issues | Cada commit enlaza su issue con `Fix #n` |
| Gestión de entrega | Docker / Docker Compose | Etapa "Despliegue (Docker)" del pipeline |

## 8. Gestión de issues y tareas

- Tablero Kanban en **GitHub Projects** con las columnas TO-DO, CURRENT, ITERATION, IN PROGRESS, FIX VALIDATION y DONE.
- Tipos de tarea con etiquetas: `enhancement` (requisitos y tareas técnicas), `code smell` (mejoras / refactorizaciones), `bug` y `vulnerability` (correcciones).
- Estrategia de ramas GitFlow: `main` ← `development` ← `feature/*`, integrando con pull requests.
- Trazabilidad: GitHub Project → Issues → Commits (`Fix #n`) → GitHub Release.

## 9. Cómo ejecutar el proyecto

```bat
:: Backend (en memoria, con usuarios demo)
cd backend
npm ci
set PERSISTENCIA=memoria&& set TOKEN_SECRETO=secreto-local-pruebas-bichomania-2026&& node index.js

:: Frontend (otra consola)
cd frontend
npm ci
npm start
```

- App: <http://localhost:3000>
- API: <http://localhost:3001> · Swagger: <http://localhost:3001/api-docs>
- Usuarios demo: `cliente@gmail.com` / `Cliente123` y `admin@bichomania.com` / `Admin1234`
