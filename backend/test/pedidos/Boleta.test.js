const Boleta = require("../../src/contextos/pedidos/dominio/Boleta");
const Pago = require("../../src/contextos/pedidos/dominio/Pago");
const { ErrorValidacion } = require("../../src/compartido/dominio/errores");

const linea = (producto, cantidad, precio, metodo, fecha, monto) => ({
    fecha_pedido: "2026-11-20", producto_nombre: producto, cantidad, precio, caracteristica: "M",
    categoria: "Camisetas", competencia: "Liga 1", equipo: "Alianza Lima", pais_equipo: "Perú",
    metodo_pago: metodo, fecha_pago: fecha, pago_monto: monto,
});
const LINEAS = [
    linea("Camiseta", 1, "199.90", "paypal", "2026-11-20", 100),
    linea("Camiseta", 1, "199.90", "tarjeta", "2026-11-21", 179.9),
    linea("Short", 2, "40.00", "paypal", "2026-11-20", 100),
    linea("Short", 2, "40.00", "tarjeta", "2026-11-21", 179.9),
];

describe("Boleta.desdeLineas", () => {
    test("elimina duplicados de productos y pagos", () => {
        const boleta = Boleta.desdeLineas(9, LINEAS, new Date(2026, 10, 30));

        expect(boleta.productos.map((p) => p.nombre)).toEqual(["Camiseta", "Short"]);
        expect(boleta.pagos).toEqual([
            { metodo: "paypal", fecha: "2026-11-20", monto: 100 },
            { metodo: "tarjeta", fecha: "2026-11-21", monto: 179.9 },
        ]);
    });

    test("total = Σ precio × cantidad", () => {
        expect(Boleta.desdeLineas(9, LINEAS).total).toBe(279.9);
    });

    test("toma la fecha del pedido de las líneas y es inmutable", () => {
        const boleta = Boleta.desdeLineas(9, LINEAS);
        expect(boleta.fechaPedido).toBe("2026-11-20");
        expect(Object.isFrozen(boleta)).toBe(true);
    });

    test("un pedido sin pagos tiene lista de pagos vacía", () => {
        const sinPago = [{ ...LINEAS[0], metodo_pago: null }];
        expect(Boleta.desdeLineas(9, sinPago).pagos).toEqual([]);
    });
});

describe("Pago", () => {
    test("redondea el monto y es inmutable", () => {
        const pago = new Pago({ metodoPago: "paypal", monto: "10.555", fecha: "2026-11-30" });
        expect(pago.monto).toBe(10.56);
        expect(Object.isFrozen(pago)).toBe(true);
    });

    test.each([0, -5, "abc", null])("monto %p inválido", (monto) => {
        expect(() => new Pago({ metodoPago: "paypal", monto })).toThrow("El monto debe ser mayor que 0");
    });

    test("sin método → 'Faltan datos'", () => {
        expect(() => new Pago({ metodoPago: " ", monto: 10 })).toThrow(ErrorValidacion);
    });
});
