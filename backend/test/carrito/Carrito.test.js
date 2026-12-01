const Carrito = require("../../src/contextos/carrito/dominio/Carrito");
const ItemCarrito = require("../../src/contextos/carrito/dominio/ItemCarrito");
const { ErrorValidacion, ErrorNoEncontrado } = require("../../src/compartido/dominio/errores");

const item = (idProducto, cantidad = 1, precio = 10) => new ItemCarrito({ idProducto, cantidad, precio });
const carrito = (items = []) => new Carrito({ id: 1, idCliente: 5, items });

describe("Carrito", () => {
    test("exige un cliente válido", () => {
        expect(() => new Carrito({ idCliente: 0 })).toThrow("El identificador de cliente no es válido");
    });

    test("un carrito nuevo está vacío y su total es 0", () => {
        const c = carrito();
        expect(c.estaVacio()).toBe(true);
        expect(c.calcularTotal()).toBe(0);
    });

    test("agregarItem de un producto nuevo lo incorpora", () => {
        const c = carrito();
        const { esNuevo } = c.agregarItem(item(1, 2));
        expect(esNuevo).toBe(true);
        expect(c.items).toHaveLength(1);
    });

    test("agregarItem de un producto repetido suma la cantidad", () => {
        const c = carrito([item(1, 2)]);
        const { item: resultado, esNuevo } = c.agregarItem(item(1, 3));
        expect(esNuevo).toBe(false);
        expect(resultado.cantidad).toBe(5);
        expect(c.items).toHaveLength(1);
    });

    test("incorporarItem no permite duplicados (carga desde la BD)", () => {
        expect(() => carrito([item(1), item(1)])).toThrow("El producto ya está en el carrito");
    });

    test("solo acepta ItemCarrito", () => {
        expect(() => carrito().agregarItem({ idProducto: 1, cantidad: 1 })).toThrow("El item del carrito no es válido");
    });

    test("items devuelve una copia (no se puede modificar desde fuera)", () => {
        const c = carrito([item(1)]);
        c.items.push(item(2));
        expect(c.items).toHaveLength(1);
    });

    test("cambiar cantidad a 0 elimina el producto", () => {
        const c = carrito([item(1, 2)]);
        expect(c.cambiarCantidadProducto(1, 0)).toEqual({ eliminado: true, item: null });
        expect(c.estaVacio()).toBe(true);
    });

    test("cambiar cantidad de un producto que no está → ErrorNoEncontrado", () => {
        expect(() => carrito().cambiarCantidadProducto(9, 2)).toThrow(ErrorNoEncontrado);
    });

    test("cambiar a cantidad negativa → ErrorValidacion", () => {
        expect(() => carrito([item(1)]).cambiarCantidadProducto(1, -1)).toThrow(ErrorValidacion);
    });

    test("eliminarProducto dice si había algo que eliminar", () => {
        const c = carrito([item(1)]);
        expect(c.eliminarProducto(2)).toBe(false);
        expect(c.eliminarProducto(1)).toBe(true);
    });

    test("calcularTotal suma subtotales redondeando", () => {
        expect(carrito([item(1, 3, 0.1), item(2, 1, 199.9)]).calcularTotal()).toBe(200.2);
    });

    test("vaciar deja el carrito sin items", () => {
        const c = carrito([item(1), item(2)]);
        c.vaciar();
        expect(c.estaVacio()).toBe(true);
    });
});
