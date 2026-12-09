const express = require("express");
const crearRutasPedidos = require("../../src/contextos/pedidos/http/rutasPedidos");
const { ErrorNoAutorizado } = require("../../src/compartido/dominio/errores");

const USUARIO = { id: 8, rol: "cliente" };

const levantarServidor = (pedidoService) => new Promise((resolver) => {
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        req.usuario = USUARIO;
        next();
    });
    app.use(crearRutasPedidos({ pedidoService, generadorBoleta: {} }));
    const servidor = app.listen(0, "127.0.0.1", () => {
        resolver({ servidor, url: `http://127.0.0.1:${servidor.address().port}` });
    });
});

describe("rutasPedidos anular pedido", () => {
    let pedidoService;
    let servidor;
    let url;

    beforeEach(async () => {
        pedidoService = { anular: jest.fn() };
        ({ servidor, url } = await levantarServidor(pedidoService));
    });

    afterEach(() => new Promise((resolver) => servidor.close(resolver)));

    test("pasa el usuario autenticado al servicio", async () => {
        pedidoService.anular.mockResolvedValue({ ok: true, mensaje: "Pedido eliminado correctamente", devuelto_al_saldo: 0 });

        const respuesta = await fetch(`${url}/pedido/eliminar/4`, { method: "DELETE" });

        expect(respuesta.status).toBe(200);
        expect(pedidoService.anular).toHaveBeenCalledWith("4", USUARIO);
    });

    test("responde 403 si el pedido es de otro cliente", async () => {
        pedidoService.anular.mockRejectedValue(new ErrorNoAutorizado("No puedes anular un pedido de otro cliente"));

        const respuesta = await fetch(`${url}/pedido/eliminar/4`, { method: "DELETE" });

        expect(respuesta.status).toBe(403);
        expect(await respuesta.json()).toEqual({ error: "No puedes anular un pedido de otro cliente" });
    });
});

describe("rutasPedidos cliente ajeno → 403", () => {
    let pedidoService;
    let generadorBoleta;
    let servidor;
    let url;
    const ajeno = () => new ErrorNoAutorizado("No puedes acceder a un pedido de otro cliente");

    beforeEach(async () => {
        pedidoService = {
            registrarPago: jest.fn(), listarPagos: jest.fn(), deudaDePedido: jest.fn(),
            obtenerBoleta: jest.fn(), crearDesdeCarrito: jest.fn(), deudaDeCarrito: jest.fn(),
        };
        generadorBoleta = { generar: jest.fn((boleta, res) => res.end()) };
        const app = express();
        app.use(express.json());
        app.use((req, res, next) => {
            req.usuario = USUARIO;
            next();
        });
        app.use(crearRutasPedidos({ pedidoService, generadorBoleta }));
        await new Promise((resolver) => {
            servidor = app.listen(0, "127.0.0.1", resolver);
        });
        url = `http://127.0.0.1:${servidor.address().port}`;
    });

    afterEach(() => new Promise((resolver) => servidor.close(resolver)));

    const postJson = (ruta, cuerpo) => fetch(`${url}${ruta}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo),
    });

    test("registrarPago recibe el usuario autenticado", async () => {
        pedidoService.registrarPago.mockResolvedValue({ ok: true, deudaRestante: 0 });
        const cuerpo = { id_pedido: 4, metodo_pago: "paypal", monto: 10 };

        const respuesta = await postJson("/pagos/registrar", cuerpo);

        expect(respuesta.status).toBe(200);
        expect(pedidoService.registrarPago).toHaveBeenCalledWith(cuerpo, USUARIO);
    });

    test("registrarPago responde 403 si el pedido es de otro cliente", async () => {
        pedidoService.registrarPago.mockRejectedValue(ajeno());

        const respuesta = await postJson("/pagos/registrar", { id_pedido: 4, metodo_pago: "paypal", monto: 10 });

        expect(respuesta.status).toBe(403);
    });

    test("listarPagos recibe el usuario autenticado", async () => {
        pedidoService.listarPagos.mockResolvedValue([]);

        const respuesta = await fetch(`${url}/pagos/4`);

        expect(respuesta.status).toBe(200);
        expect(pedidoService.listarPagos).toHaveBeenCalledWith("4", USUARIO);
    });

    test("listarPagos responde 403 si el pedido es de otro cliente", async () => {
        pedidoService.listarPagos.mockRejectedValue(ajeno());

        expect((await fetch(`${url}/pagos/4`)).status).toBe(403);
    });

    test("deudaDePedido recibe el usuario autenticado", async () => {
        pedidoService.deudaDePedido.mockResolvedValue({ deuda: 0 });

        const respuesta = await fetch(`${url}/pagos/deuda/4`);

        expect(respuesta.status).toBe(200);
        expect(pedidoService.deudaDePedido).toHaveBeenCalledWith("4", USUARIO);
    });

    test("deudaDePedido responde 403 si el pedido es de otro cliente", async () => {
        pedidoService.deudaDePedido.mockRejectedValue(ajeno());

        expect((await fetch(`${url}/pagos/deuda/4`)).status).toBe(403);
    });

    test("obtenerBoleta recibe el usuario autenticado", async () => {
        pedidoService.obtenerBoleta.mockResolvedValue({ idPedido: 4 });

        const respuesta = await fetch(`${url}/boleta/4`);

        expect(respuesta.status).toBe(200);
        expect(pedidoService.obtenerBoleta).toHaveBeenCalledWith("4", USUARIO);
    });

    test("obtenerBoleta envia el pdf completo aunque el generador escriba de forma asincrona", async () => {
        pedidoService.obtenerBoleta.mockResolvedValue({ idPedido: 4 });
        generadorBoleta.generar.mockImplementation((boleta, res) => {
            setImmediate(() => {
                res.write("%PDF-boleta");
                res.end();
            });
        });

        const respuesta = await fetch(`${url}/boleta/4`);

        expect(respuesta.status).toBe(200);
        expect(respuesta.headers.get("content-type")).toBe("application/pdf");
        expect(await respuesta.text()).toBe("%PDF-boleta");
    });

    test("obtenerBoleta responde 403 sin generar el pdf si el pedido es de otro cliente", async () => {
        pedidoService.obtenerBoleta.mockRejectedValue(ajeno());

        const respuesta = await fetch(`${url}/boleta/4`);

        expect(respuesta.status).toBe(403);
        expect(generadorBoleta.generar).not.toHaveBeenCalled();
    });

    test("crearDesdeCarrito recibe el usuario autenticado", async () => {
        pedidoService.crearDesdeCarrito.mockResolvedValue({ ok: true, id_pedido: 1, nuevo_carrito: 2 });
        const cuerpo = { id_carrito: 5, id_direccion: 2 };

        const respuesta = await postJson("/pedido/crear", cuerpo);

        expect(respuesta.status).toBe(200);
        expect(pedidoService.crearDesdeCarrito).toHaveBeenCalledWith(cuerpo, USUARIO);
    });

    test("crearDesdeCarrito responde 403 con el carrito de otro cliente", async () => {
        pedidoService.crearDesdeCarrito.mockRejectedValue(ajeno());

        expect((await postJson("/pedido/crear", { id_carrito: 5, id_direccion: 2 })).status).toBe(403);
    });

    test("deudaDeCarrito recibe el usuario autenticado", async () => {
        pedidoService.deudaDeCarrito.mockResolvedValue({ deuda: 0 });

        const respuesta = await fetch(`${url}/deuda?id_carrito=5`);

        expect(respuesta.status).toBe(200);
        expect(pedidoService.deudaDeCarrito).toHaveBeenCalledWith("5", USUARIO);
    });

    test("deudaDeCarrito responde 403 con el carrito de otro cliente", async () => {
        pedidoService.deudaDeCarrito.mockRejectedValue(ajeno());

        expect((await fetch(`${url}/deuda?id_carrito=5`)).status).toBe(403);
    });
});
