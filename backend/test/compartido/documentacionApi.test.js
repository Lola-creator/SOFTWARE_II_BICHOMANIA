const fs = require("node:fs");
const path = require("node:path");
const yaml = require("js-yaml");
const crearApp = require("../../src/arranque/app");
const { crearContenedor } = require("../../src/arranque/contenedor");
const { crearPersistenciaMemoria } = require("../../src/arranque/persistenciaMemoria");

const RUTA_SPEC = path.join(__dirname, "../../docs/openapi.yaml");
const METODOS = ["get", "post", "put", "delete", "patch"];

const crearAppDePrueba = () => crearApp(crearContenedor({
    entorno: { TOKEN_SECRETO: "secreto-de-prueba-con-mas-de-32-caracteres" },
    persistencia: crearPersistenciaMemoria(),
}));

const sinNombresDeParametros = (ruta) => ruta.replace(/:\w+/g, "{}").replace(/\{[^}]+\}/g, "{}");

const operacionesDeCapa = (capa) => {
    if (capa.route) {
        return Object.keys(capa.route.methods).map((metodo) => `${metodo.toUpperCase()} ${sinNombresDeParametros(capa.route.path)}`);
    }
    if (capa.handle?.stack) return capa.handle.stack.flatMap(operacionesDeCapa);
    return [];
};

const operacionesRegistradas = (app) => [...new Set(app.router.stack.flatMap(operacionesDeCapa))]
    .filter((operacion) => !operacion.split(" ")[1].startsWith("/api-docs"));

const operacionesDocumentadas = (spec) => Object.entries(spec.paths).flatMap(([ruta, operaciones]) =>
    Object.keys(operaciones).filter((clave) => METODOS.includes(clave)).map((metodo) => `${metodo.toUpperCase()} ${sinNombresDeParametros(ruta)}`));

describe("documentacion de la API", () => {
    let servidor;
    let url;
    let spec;

    beforeAll(() => {
        spec = yaml.load(fs.readFileSync(RUTA_SPEC, "utf8"));
    });

    beforeEach(async () => {
        await new Promise((resolver) => {
            servidor = crearAppDePrueba().listen(0, "127.0.0.1", resolver);
        });
        url = `http://127.0.0.1:${servidor.address().port}`;
    });

    afterEach(() => new Promise((resolver) => servidor.close(resolver)));

    test("GET /api-docs/ responde Swagger UI sin token", async () => {
        const respuesta = await fetch(`${url}/api-docs/`);

        expect(respuesta.status).toBe(200);
        expect(respuesta.headers.get("content-type")).toMatch(/text\/html/);
        expect(await respuesta.text()).toMatch(/swagger-ui/i);
    });

    test("los archivos de Swagger UI son publicos", async () => {
        const respuesta = await fetch(`${url}/api-docs/swagger-ui-init.js`);

        expect(respuesta.status).toBe(200);
    });

    test("GET /api-docs.json responde el spec sin token", async () => {
        const respuesta = await fetch(`${url}/api-docs.json`);

        expect(respuesta.status).toBe(200);
        expect(respuesta.headers.get("content-type")).toMatch(/application\/json/);
        expect(await respuesta.json()).toEqual(spec);
    });

    test("Swagger UI mantiene las cabeceras de seguridad", async () => {
        const respuesta = await fetch(`${url}/api-docs/`);

        expect(respuesta.headers.get("x-content-type-options")).toBe("nosniff");
        expect(respuesta.headers.get("x-powered-by")).toBeNull();
    });

    test("Swagger UI tiene una CSP en solo reporte que permite sus propios recursos", async () => {
        const respuesta = await fetch(`${url}/api-docs/`);
        const politica = respuesta.headers.get("content-security-policy-report-only");

        expect(politica).toMatch(/script-src 'self'/);
        expect(politica).toMatch(/connect-src 'self'/);
        expect(politica).toMatch(/frame-ancestors 'none'/);
        expect(respuesta.headers.get("content-security-policy")).toBeNull();
    });

    test("las rutas de la API mantienen la CSP estricta", async () => {
        const respuesta = await fetch(`${url}/productos`);

        expect(respuesta.headers.get("content-security-policy-report-only")).toMatch(/default-src 'none'/);
    });

    test.each([
        ["GET", "/carrito"],
        ["POST", "/pedido/crear"],
        ["GET", "/clientes"],
        ["GET", "/api-docs-falso"],
    ])("%s %s sigue pidiendo token", async (metodo, ruta) => {
        const respuesta = await fetch(`${url}${ruta}`, { method: metodo });

        expect(respuesta.status).toBe(401);
        expect(await respuesta.json()).toEqual({ error: "Token requerido" });
    });

    test("todas las rutas registradas en express estan documentadas", () => {
        const documentadas = operacionesDocumentadas(spec);
        const faltantes = operacionesRegistradas(crearAppDePrueba()).filter((operacion) => !documentadas.includes(operacion));

        expect(faltantes).toEqual([]);
    });

    test("no se documentan rutas que no existen", () => {
        const registradas = operacionesRegistradas(crearAppDePrueba());
        const inventadas = operacionesDocumentadas(spec).filter((operacion) => !registradas.includes(operacion));

        expect(inventadas).toEqual([]);
    });

    test("las rutas publicas no piden seguridad y las protegidas usan bearerAuth", () => {
        const { RUTAS_PUBLICAS } = require("../../src/arranque/reglasAcceso");
        const publicas = RUTAS_PUBLICAS.map((regla) => {
            const [metodo, ruta] = regla.split(" ");
            return `${metodo} ${sinNombresDeParametros(ruta)}`;
        });
        const errores = Object.entries(spec.paths).flatMap(([ruta, operaciones]) =>
            Object.entries(operaciones).filter(([clave]) => METODOS.includes(clave)).flatMap(([metodo, operacion]) => {
                const nombre = `${metodo.toUpperCase()} ${sinNombresDeParametros(ruta)}`;
                const seguridad = operacion.security ?? spec.security ?? [];
                const esPublica = publicas.includes(nombre);
                const usaBearer = seguridad.some((requisito) => "bearerAuth" in requisito);
                return esPublica === !usaBearer ? [] : [nombre];
            }));

        expect(errores).toEqual([]);
    });
});
