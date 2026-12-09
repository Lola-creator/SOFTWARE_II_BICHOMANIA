const Paginacion = require("../../src/contextos/catalogo/dominio/Paginacion");
const { ErrorValidacion } = require("../../src/compartido/dominio/errores");

describe("Paginacion", () => {
    test("sin parámetros usa la página 1 y el límite por defecto", () => {
        const p = Paginacion.desde({});
        expect(p.pagina).toBe(1);
        expect(p.limite).toBe(Paginacion.LIMITE_POR_DEFECTO);
        expect(p.desplazamiento).toBe(0);
    });

    test("trata los valores vacíos como no enviados", () => {
        const p = Paginacion.desde({ pagina: "", limite: "  " });
        expect(p.pagina).toBe(1);
        expect(p.limite).toBe(Paginacion.LIMITE_POR_DEFECTO);
    });

    test("calcula el desplazamiento a partir de página y límite (vienen como texto en la URL)", () => {
        const p = Paginacion.desde({ pagina: "3", limite: "20" });
        expect(p.pagina).toBe(3);
        expect(p.limite).toBe(20);
        expect(p.desplazamiento).toBe(40);
    });

    test("recorta un límite demasiado grande al máximo", () => {
        expect(Paginacion.desde({ limite: "100000" }).limite).toBe(Paginacion.LIMITE_MAXIMO);
    });

    test.each([
        ["pagina", "abc"],
        ["pagina", "0"],
        ["pagina", "-1"],
        ["limite", "2.5"],
        ["limite", "0"],
    ])("rechaza %s=%s con ErrorValidacion", (campo, valor) => {
        expect(() => Paginacion.desde({ [campo]: valor })).toThrow(ErrorValidacion);
    });
});
