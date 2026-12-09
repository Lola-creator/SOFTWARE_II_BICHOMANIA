// TEST-B05 · Entidad Clasificacion. Responsable: paoloavalos
const Clasificacion = require("../../src/contextos/catalogo/dominio/Clasificacion");
const { ErrorValidacion } = require("../../src/compartido/dominio/errores");

describe("Clasificacion", () => {
    test("una categoría guarda el nombre recortado y nunca país", () => {
        const c = new Clasificacion({ tipo: "categorias", nombre: "  Polos ", pais: "Perú" });
        expect(c.nombre).toBe("Polos");
        expect(c.pais).toBeNull();
    });

    test.each(["marcas", "equipos"])("%s exige país", (tipo) => {
        expect(() => new Clasificacion({ tipo, nombre: "Puma" })).toThrow("Falta nombre o país.");
        expect(new Clasificacion({ tipo, nombre: "Puma", pais: " Alemania " }).pais).toBe("Alemania");
    });

    test.each([["categorias", "Falta el nombre."], ["competencias", "Falta nombre."]])("%s sin nombre", (tipo, mensaje) => {
        expect(() => new Clasificacion({ tipo, nombre: "   " })).toThrow(mensaje);
    });

    test("tipo desconocido", () => {
        expect(() => new Clasificacion({ tipo: "colores", nombre: "Rojo" })).toThrow(ErrorValidacion);
        expect(() => Clasificacion.definicionDe("colores")).toThrow("Tipo de clasificación desconocido: colores");
    });

    test("cada tipo tiene sus mensajes", () => {
        expect(Clasificacion.definicionDe("equipos").agregado).toBe("Equipo agregado");
        expect(Object.keys(Clasificacion.TIPOS)).toEqual(["categorias", "marcas", "equipos", "competencias"]);
    });
});
