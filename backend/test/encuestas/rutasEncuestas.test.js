// FIX-03 – Las rutas de encuestas usan el usuario del token, no ids enviados por el cliente (IDOR)
const express = require("express");
const crearRutasEncuestas = require("../../src/contextos/encuestas/http/rutasEncuestas");

const levantar = async (usuario, encuestaService) => {
    const app = express();
    app.use(express.json());
    // Simula politicaAcceso: el token ya fue validado y trae al usuario
    app.use((req, res, next) => { req.usuario = usuario; next(); });
    app.use(crearRutasEncuestas({ encuestaService }));
    let servidor;
    await new Promise((listo) => { servidor = app.listen(0, listo); });
    return { servidor, url: `http://localhost:${servidor.address().port}` };
};

const post = (url, cuerpo) => fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
});

describe("rutasEncuestas (IDOR)", () => {
    let servidor, url, encuestaService;

    const crearServicio = () => ({
        votar: jest.fn().mockResolvedValue("Voto registrado"),
        yaVoto: jest.fn().mockResolvedValue({ yaVoto: false }),
        crearEncuesta: jest.fn().mockResolvedValue("Encuesta creada correctamente"),
        listarPorEmpleado: jest.fn().mockResolvedValue([]),
    });

    afterEach(() => new Promise((listo) => servidor.close(listo)));

    describe("como cliente 7", () => {
        beforeEach(async () => {
            encuestaService = crearServicio();
            ({ servidor, url } = await levantar({ id: 7, rol: "cliente" }, encuestaService));
        });

        test("POST /votar ignora el idCliente del body y vota como el cliente del token", async () => {
            // Act: el atacante intenta votar en nombre del cliente 99
            await post(`${url}/votar`, { idCliente: 99, idEncuesta: 3, idDetalle: 5 });
            // Assert
            expect(encuestaService.votar).toHaveBeenCalledWith(7, 3, 5);
        });

        test("GET /ya-voto/:idCliente/:idEncuesta consulta al cliente del token", async () => {
            await fetch(`${url}/ya-voto/99/3`);
            expect(encuestaService.yaVoto).toHaveBeenCalledWith(7, "3");
        });
    });

    describe("como empleado 2", () => {
        beforeEach(async () => {
            encuestaService = crearServicio();
            ({ servidor, url } = await levantar({ id: 2, rol: "empleado" }, encuestaService));
        });

        test("POST /crear_encuesta usa el empleado del token como autor", async () => {
            await post(`${url}/crear_encuesta`, { descripcion: "Mejor camiseta", id_empleado: 99, opciones: [] });
            expect(encuestaService.crearEncuesta).toHaveBeenCalledWith(
                expect.objectContaining({ descripcion: "Mejor camiseta", id_empleado: 2 }));
        });

        test("GET /encuestas lista solo las del empleado del token", async () => {
            await fetch(`${url}/encuestas?id_empleado=99`);
            expect(encuestaService.listarPorEmpleado).toHaveBeenCalledWith(2);
        });

        test("un empleado no puede votar (acción solo para clientes)", async () => {
            const respuesta = await post(`${url}/votar`, { idCliente: 7, idEncuesta: 3, idDetalle: 5 });
            expect(respuesta.status).toBe(403);
            expect(encuestaService.votar).not.toHaveBeenCalled();
        });
    });
});
