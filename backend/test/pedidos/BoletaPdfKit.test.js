// COV · BoletaPdfKit dibuja la boleta como PDF en cualquier stream de salida
const { PassThrough } = require("node:stream");
const BoletaPdfKit = require("../../src/contextos/pedidos/infraestructura/BoletaPdfKit");

const generarPdf = (boleta) => new Promise((listo, fallo) => {
    const destino = new PassThrough();
    const partes = [];
    destino.on("data", (p) => partes.push(Buffer.from(p)));
    destino.on("end", () => listo(Buffer.concat(partes)));
    destino.on("error", fallo);
    new BoletaPdfKit().generar(boleta, destino);
});

describe("BoletaPdfKit", () => {
    test("genera un PDF con productos completos, productos sin datos opcionales y pagos", async () => {
        const pdf = await generarPdf({
            idPedido: 7, fechaEmision: "2026-12-09", fechaPedido: "2026-12-01", total: 279.9,
            productos: [
                { nombre: "Camiseta", categoria: "Camisetas", caracteristica: "M", precio: 199.9, cantidad: 1,
                  competencia: "Liga 1", equipo: "Alianza Lima", paisEquipo: "Perú" },
                { nombre: "Short", precio: 40, cantidad: 2 },
            ],
            pagos: [{ metodo: "paypal", monto: 100, fecha: "2026-12-01" }, { metodo: "tarjeta", monto: 179.9, fecha: "2026-12-02" }],
        });

        expect(pdf.length).toBeGreaterThan(0);
        expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    });

    test("una boleta sin productos ni pagos también se genera", async () => {
        const pdf = await generarPdf({ idPedido: 8, fechaEmision: "2026-12-09", fechaPedido: "2026-12-09", total: 0, productos: [], pagos: [] });
        expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    });
});
