const crearApp = require("../../src/arranque/app");
const { crearContenedor } = require("../../src/arranque/contenedor");
const { crearPersistenciaMemoria } = require("../../src/arranque/persistenciaMemoria");

describe("app con cabeceras de seguridad", () => {
    let servidor;
    let url;

    beforeEach(async () => {
        const contenedor = crearContenedor({
            entorno: { TOKEN_SECRETO: "secreto-de-prueba-con-mas-de-32-caracteres" },
            persistencia: crearPersistenciaMemoria(),
        });
        const app = crearApp(contenedor);
        await new Promise((resolver) => {
            servidor = app.listen(0, "127.0.0.1", resolver);
        });
        url = `http://127.0.0.1:${servidor.address().port}`;
    });

    afterEach(() => new Promise((resolver) => servidor.close(resolver)));

    test("no revela que el servidor usa express", async () => {
        const respuesta = await fetch(`${url}/productos`);

        expect(respuesta.headers.get("x-powered-by")).toBeNull();
    });

    test("las rutas publicas responden con las cabeceras de seguridad", async () => {
        const respuesta = await fetch(`${url}/productos`);

        expect(respuesta.headers.get("x-content-type-options")).toBe("nosniff");
        expect(respuesta.headers.get("x-frame-options")).toBe("DENY");
        expect(respuesta.headers.get("cache-control")).toBe("no-store");
    });

    test("las respuestas de error tambien llevan las cabeceras", async () => {
        const respuesta = await fetch(`${url}/carrito`);

        expect(respuesta.status).toBe(401);
        expect(respuesta.headers.get("x-content-type-options")).toBe("nosniff");
        expect(respuesta.headers.get("x-powered-by")).toBeNull();
    });
});
