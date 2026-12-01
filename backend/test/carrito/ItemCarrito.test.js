const ItemCarrito = require("../../src/contextos/carrito/dominio/ItemCarrito");
const { ErrorValidacion } = require("../../src/compartido/dominio/errores");

describe("ItemCarrito", () => {
    test.each([0, -1, 1.5, "2"])("cantidad %p inválida al crear", (cantidad) => {
        expect(() => new ItemCarrito({ idProducto: 1, cantidad })).toThrow("La cantidad debe ser un número entero mayor que cero");
    });

    test("idProducto inválido", () => {
        expect(() => new ItemCarrito({ idProducto: "x", cantidad: 1 })).toThrow("El identificador de producto no es válido");
    });

    test("correspondeAProducto compara número y texto", () => {
        const item = new ItemCarrito({ idProducto: 7, cantidad: 1 });
        expect(item.correspondeAProducto("7")).toBe(true);
        expect(item.correspondeAProducto(8)).toBe(false);
    });

    test("aumentar y cambiar cantidad validan", () => {
        const item = new ItemCarrito({ idProducto: 7, cantidad: 1 });
        item.aumentarCantidad(2);
        expect(item.cantidad).toBe(3);
        item.cambiarCantidad(5);
        expect(item.cantidad).toBe(5);
        expect(() => item.cambiarCantidad(0)).toThrow(ErrorValidacion);
        expect(() => item.aumentarCantidad(-1)).toThrow(ErrorValidacion);
    });

    test("subtotal = precio × cantidad, redondeado", () => {
        expect(new ItemCarrito({ idProducto: 1, cantidad: 3, precio: "19.99" }).calcularSubtotal()).toBe(59.97);
    });

    test.each([undefined, null, "", "abc", -1])("precio %p no permite calcular subtotal", (precio) => {
        expect(() => new ItemCarrito({ idProducto: 1, cantidad: 1, precio }).calcularSubtotal())
            .toThrow("El precio del producto no es válido");
    });

    test("precio 0 es válido (producto regalo)", () => {
        expect(new ItemCarrito({ idProducto: 1, cantidad: 2, precio: 0 }).calcularSubtotal()).toBe(0);
    });
});
