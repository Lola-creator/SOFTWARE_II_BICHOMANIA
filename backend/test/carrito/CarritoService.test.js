const CarritoService = require("../../src/contextos/carrito/aplicacion/CarritoService");
const { crearPersistenciaMemoria } = require("../../src/arranque/persistenciaMemoria");
const { ErrorValidacion, ErrorNoEncontrado } = require("../../src/compartido/dominio/errores");
const ErrorPersistencia = require("../../src/compartido/aplicacion/ErrorPersistencia");

const HOY = new Date("2026-11-30T12:00:00Z");

const prepararServicio = () => {
    const persistencia = crearPersistenciaMemoria();
    persistencia.bd.insertar("productos", "id_producto", { nombre: "Camiseta", precio: 199.9 });
    persistencia.bd.insertar("productos", "id_producto", { nombre: "Short", precio: 80 });
    return new CarritoService(persistencia.carritos, () => HOY);
};

describe("CarritoService (memoria)", () => {
    let servicio;
    beforeEach(() => { servicio = prepararServicio(); });

    test("un cliente sin carrito recibe 'No hay carrito creado'", async () => {
        expect(await servicio.obtenerCarrito(5)).toEqual({ mensaje: "No hay carrito creado" });
    });

    test("agregar crea el carrito y el item", async () => {
        const respuesta = await servicio.agregarProducto(5, 1, 2);

        expect(respuesta.mensaje).toBe("Producto agregado al carrito");
        const carrito = await servicio.obtenerCarrito(5);
        expect(carrito.productos).toEqual([expect.objectContaining({ id_producto: 1, cantidad: 2 })]);
    });

    test("agregar el mismo producto otra vez suma la cantidad", async () => {
        await servicio.agregarProducto(5, 1, 1);
        const respuesta = await servicio.agregarProducto(5, 1, 2);

        expect(respuesta).toMatchObject({ mensaje: "Cantidad actualizada", nuevaCantidad: 3 });
    });

    test("cada cliente tiene su propio carrito", async () => {
        await servicio.agregarProducto(5, 1, 1);
        expect(await servicio.obtenerCarrito(6)).toEqual({ mensaje: "No hay carrito creado" });
    });

    test.each([[null, 1, 1], [5, null, 1], [5, 1, 0]])("agregar con datos faltantes %p → 'Faltan datos'", async (cliente, producto, cantidad) => {
        await expect(servicio.agregarProducto(cliente, producto, cantidad)).rejects.toThrow("Faltan datos");
    });

    test("actualizar cantidad y bajar a 0 elimina el producto", async () => {
        await servicio.agregarProducto(5, 1, 1);
        await servicio.agregarProducto(5, 2, 1);

        expect(await servicio.actualizarCantidad(5, 1, 4)).toMatchObject({ mensaje: "Cantidad actualizada", cantidad: 4 });
        expect(await servicio.actualizarCantidad(5, 2, 0)).toMatchObject({ mensaje: "Producto eliminado del carrito" });
        const { productos } = await servicio.obtenerCarrito(5);
        expect(productos).toHaveLength(1);
    });

    test("actualizar sin carrito activo → ErrorNoEncontrado", async () => {
        await expect(servicio.actualizarCantidad(5, 1, 2)).rejects.toBeInstanceOf(ErrorNoEncontrado);
    });

    test("actualizar a cantidad negativa → ErrorValidacion", async () => {
        await servicio.agregarProducto(5, 1, 1);
        await expect(servicio.actualizarCantidad(5, 1, -2)).rejects.toBeInstanceOf(ErrorValidacion);
    });

    test("eliminarProducto quita el item", async () => {
        await servicio.agregarProducto(5, 1, 1);
        await servicio.eliminarProducto(5, 1);
        expect((await servicio.obtenerCarrito(5)).productos).toEqual([]);
    });

    test("vaciar deja el carrito sin productos", async () => {
        await servicio.agregarProducto(5, 1, 1);
        await servicio.agregarProducto(5, 2, 3);

        expect(await servicio.vaciar(5)).toMatchObject({ mensaje: "Carrito vaciado correctamente" });
        expect((await servicio.obtenerCarrito(5)).productos).toEqual([]);
    });

    test("si el repositorio falla → ErrorPersistencia (no se filtra el error interno)", async () => {
        const roto = new CarritoService({ buscarActivoPorCliente: jest.fn().mockRejectedValue(new Error("ECONNREFUSED")) });
        await expect(roto.obtenerCarrito(5)).rejects.toBeInstanceOf(ErrorPersistencia);
    });
});
