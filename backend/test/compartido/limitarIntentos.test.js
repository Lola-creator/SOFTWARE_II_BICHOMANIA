const express = require("express");
const limitarIntentos = require("../../src/compartido/http/limitarIntentos");

const esperar = (milisegundos) => new Promise((resolver) => setTimeout(resolver, milisegundos));

const levantarServidor = (middleware) => new Promise((resolver) => {
    const app = express();
    app.post("/login", middleware, (req, res) => res.send("ok"));
    const servidor = app.listen(0, "127.0.0.1", () => {
        resolver({ servidor, url: `http://127.0.0.1:${servidor.address().port}/login` });
    });
});

describe("limitarIntentos", () => {
    let servidor;

    afterEach(async () => {
        await new Promise((resolver) => servidor.close(resolver));
    });

    test("por defecto permite 5 intentos y bloquea el sexto", async () => {
        let url;
        ({ servidor, url } = await levantarServidor(limitarIntentos()));
        const estados = [];

        for (let intento = 0; intento < 6; intento++) {
            estados.push((await fetch(url, { method: "POST" })).status);
        }

        expect(estados).toEqual([200, 200, 200, 200, 200, 429]);
    });

    test("vuelve a permitir intentos cuando pasa la ventana de tiempo", async () => {
        let url;
        ({ servidor, url } = await levantarServidor(limitarIntentos({ maximo: 2, ventanaMs: 200 })));
        await fetch(url, { method: "POST" });
        await fetch(url, { method: "POST" });
        const bloqueado = await fetch(url, { method: "POST" });

        await esperar(300);
        const permitido = await fetch(url, { method: "POST" });

        expect(bloqueado.status).toBe(429);
        expect(permitido.status).toBe(200);
    });
});

// FIX-00 · el límite de logins se puede subir por variable de entorno (Jenkins / Selenium)
describe("maximoDesdeEntorno (LOGIN_MAX_INTENTOS)", () => {
    const { maximoDesdeEntorno } = limitarIntentos;

    test("sin variable usa 5", () => {
        expect(maximoDesdeEntorno(undefined)).toBe(5);
    });

    test("usa el número de la variable cuando es un entero positivo", () => {
        expect(maximoDesdeEntorno("1000")).toBe(1000);
    });

    test.each(["0", "-3", "abc", "2.5", ""])("ignora el valor inválido %p y vuelve a 5", (valor) => {
        expect(maximoDesdeEntorno(valor)).toBe(5);
    });
});
