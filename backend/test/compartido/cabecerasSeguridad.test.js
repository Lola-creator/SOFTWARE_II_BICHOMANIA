const express = require("express");
const { cabecerasSeguridad } = require("../../src/compartido/http/cabecerasSeguridad");

const levantar = () => new Promise((resolver) => {
    const app = express();
    app.use(cabecerasSeguridad());
    app.get("/datos", (req, res) => res.json({ ok: true }));
    app.get("/uploads/foto.png", (req, res) => res.send("imagen"));
    const servidor = app.listen(0, "127.0.0.1", () => {
        resolver({ servidor, url: `http://127.0.0.1:${servidor.address().port}` });
    });
});

describe("cabecerasSeguridad", () => {
    let servidor;
    let url;

    beforeEach(async () => {
        ({ servidor, url } = await levantar());
    });

    afterEach(() => new Promise((resolver) => servidor.close(resolver)));

    test("evita que el navegador adivine el tipo de contenido", async () => {
        const respuesta = await fetch(`${url}/datos`);

        expect(respuesta.headers.get("x-content-type-options")).toBe("nosniff");
    });

    test("no permite mostrar las respuestas dentro de un iframe", async () => {
        const respuesta = await fetch(`${url}/datos`);

        expect(respuesta.headers.get("x-frame-options")).toBe("DENY");
    });

    test("limita la informacion del referer", async () => {
        const respuesta = await fetch(`${url}/datos`);

        expect(respuesta.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    });

    test("no guarda en cache las respuestas con datos", async () => {
        const respuesta = await fetch(`${url}/datos`);

        expect(respuesta.headers.get("cache-control")).toBe("no-store");
    });

    test("las imagenes subidas si se pueden guardar en cache", async () => {
        const respuesta = await fetch(`${url}/uploads/foto.png`);

        expect(respuesta.headers.get("cache-control")).not.toBe("no-store");
        expect(respuesta.headers.get("x-content-type-options")).toBe("nosniff");
    });

    test("envia la politica de contenido en modo solo reporte", async () => {
        const respuesta = await fetch(`${url}/datos`);

        expect(respuesta.headers.get("content-security-policy-report-only")).toContain("default-src 'none'");
        expect(respuesta.headers.get("content-security-policy-report-only")).toContain("frame-ancestors 'none'");
        expect(respuesta.headers.get("content-security-policy")).toBeNull();
    });
});
