const v = require("../../src/compartido/dominio/validaciones");

describe("validaciones compartidas", () => {
    test.each([1, "1", 25, "300"])("identificador %p válido", (id) => {
        expect(() => v.validarIdentificador(id, "producto")).not.toThrow();
    });

    test.each([0, -1, 1.5, "01", "abc", "", null, undefined, "1; DROP TABLE"])("identificador %p inválido", (id) => {
        expect(() => v.validarIdentificador(id, "producto")).toThrow("El identificador de producto no es válido");
    });

    test.each([0, -2, 1.5, "2"])("cantidad positiva rechaza %p", (c) => {
        expect(() => v.validarCantidadPositiva(c)).toThrow();
    });

    test("cantidad no negativa acepta 0 y rechaza negativos y decimales", () => {
        expect(() => v.validarCantidadNoNegativa(0)).not.toThrow();
        expect(() => v.validarCantidadNoNegativa(-1)).toThrow("La cantidad no puede ser negativa");
        expect(() => v.validarCantidadNoNegativa(1.5)).toThrow("La cantidad debe ser un número entero");
    });

    test("redondearMonto deja 2 decimales", () => {
        expect(v.redondearMonto(0.1 + 0.2)).toBe(0.3);
        expect(v.redondearMonto(199.999)).toBe(200);
    });

    test("textoObligatorio / textoOpcional / montoPositivo", () => {
        expect(v.textoObligatorio("  a ", "x")).toBe("a");
        expect(() => v.textoObligatorio("  ", "Falta")).toThrow("Falta");
        expect(v.textoOpcional("  ")).toBeNull();
        expect(v.montoPositivo("10.005")).toBe(10.01);
        expect(() => v.montoPositivo(0)).toThrow("El monto debe ser mayor que 0");
    });
});
