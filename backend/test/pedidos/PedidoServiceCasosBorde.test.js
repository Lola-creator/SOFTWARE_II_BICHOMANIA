// COV · Casos borde de PedidoService (FIX-08: pedido y carrito propios) que faltaban para 100% en código nuevo
const PedidoService = require("../../src/contextos/pedidos/aplicacion/PedidoService");
const Pedido = require("../../src/contextos/pedidos/dominio/Pedido");
const { ErrorValidacion, ErrorNoAutorizado } = require("../../src/compartido/dominio/errores");

describe("PedidoService · casos borde de propiedad", () => {
    let pedidos, carritos, servicio;
    const DUENIO = { id: 8, rol: "cliente" };

    beforeEach(() => {
        pedidos = {
            guardarYCerrarCarrito: jest.fn().mockResolvedValue({ idPedido: 11, idNuevoCarrito: 21 }),
            obtenerPorId: jest.fn().mockResolvedValue(new Pedido({ id: 1, idCarrito: 3, idCliente: 8, total: 100 })),
            calcularTotalCarrito: jest.fn().mockResolvedValue(40),
            listarResumenPorCliente: jest.fn(),
            obtenerLineasBoleta: jest.fn(),
        };
        carritos = { cerrarYAbrirNuevo: jest.fn(), idClienteDe: jest.fn().mockResolvedValue(8) };
        servicio = new PedidoService({
            repositorioPedidos: pedidos, gestorCarritos: carritos, monederoClientes: { abonar: jest.fn() },
            obtenerFechaActual: () => new Date(2026, 11, 9, 12, 0),
        });
    });

    test("crearDesdeCarrito sin id_carrito no consulta al dueño y falla por datos incompletos", async () => {
        await expect(servicio.crearDesdeCarrito({ id_direccion: 2 }, DUENIO)).rejects.toBeInstanceOf(ErrorValidacion);
        expect(carritos.idClienteDe).not.toHaveBeenCalled();
    });

    test("crearDesdeCarrito sin argumentos usa los valores por defecto y falla por datos incompletos", async () => {
        await expect(servicio.crearDesdeCarrito()).rejects.toBeInstanceOf(ErrorValidacion);
    });

    test("crearDesdeCarrito sin usuario autenticado se rechaza", async () => {
        await expect(servicio.crearDesdeCarrito({ id_carrito: 5, id_direccion: 2 })).rejects.toThrow(ErrorNoAutorizado);
        expect(pedidos.guardarYCerrarCarrito).not.toHaveBeenCalled();
    });

    test("un carrito cuyo dueño es undefined se trata como ajeno", async () => {
        carritos.idClienteDe.mockResolvedValue(undefined);
        await expect(servicio.deudaDeCarrito(5, DUENIO)).rejects.toThrow("No puedes usar el carrito de otro cliente");
    });

    test("el id del usuario se compara como texto (\"8\" del token = 8 de la BD)", async () => {
        await expect(servicio.deudaDeCarrito(5, { id: "8", rol: "cliente" })).resolves.toEqual({ deuda: 40 });
    });

    test("crearDesdeCarrito con fecha explícita la respeta", async () => {
        await servicio.crearDesdeCarrito({ id_carrito: 5, id_direccion: 2, fecha_pedido: "2026-12-01" }, DUENIO);
        expect(pedidos.guardarYCerrarCarrito.mock.calls[0][0].fechaPedido).toBe("2026-12-01");
    });

    test("deudaDePedido sin usuario se rechaza (usuario?.id es undefined)", async () => {
        await expect(servicio.deudaDePedido(1, null)).rejects.toThrow("No puedes acceder a un pedido de otro cliente");
    });

    test("obtenerBoleta sin usuario no lee las líneas", async () => {
        await expect(servicio.obtenerBoleta(1)).rejects.toBeInstanceOf(ErrorNoAutorizado);
        expect(pedidos.obtenerLineasBoleta).not.toHaveBeenCalled();
    });

    test.each([["listarDeudas"], ["listarCompras"]])("%s devuelve [] si el repositorio no trae nada", async (metodo) => {
        pedidos.listarResumenPorCliente.mockResolvedValue(null);
        await expect(servicio[metodo](8)).resolves.toEqual([]);
    });
});
