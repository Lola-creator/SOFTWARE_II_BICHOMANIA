// TEST-B02 · Entidad Resena. Responsable: paoloavalos
const Resena = require("../../src/contextos/resenas/dominio/Resena");
const { ErrorValidacion, ErrorNoAutorizado } = require("../../src/compartido/dominio/errores");

const escribir = (cambios = {}) => Resena.escribir({
    calificacion: "Buena tela", puntuacion: 4, idCliente: 3, idProducto: 7, hoy: new Date(2026, 10, 30), ...cambios,
});

describe("Resena", () => {
    test("escribir guarda la fecha local en formato ISO", () => {
        const resena = escribir();
        expect(resena.fecha).toBe("2026-11-30");
        expect(resena.puntuacion).toBe(4);
    });

    test.each([0, 6, 2.5, "a", undefined])("puntuación %p inválida", (puntuacion) => {
        expect(() => escribir({ puntuacion })).toThrow("La puntuación debe ser un número entero entre 1 y 5");
    });

    test("el comentario vacío se guarda como null", () => {
        expect(escribir({ calificacion: "   " }).calificacion).toBeNull();
    });

    test.each([["idCliente", 0], ["idProducto", "x"]])("%s inválido", (campo, valor) => {
        expect(() => escribir({ [campo]: valor })).toThrow(ErrorValidacion);
    });

    test("solo el autor puede editar", () => {
        const resena = escribir();
        resena.editar("3", { calificacion: "Mejor de lo esperado", puntuacion: 5 });
        expect(resena.puntuacion).toBe(5);
        expect(() => resena.editar(9, { calificacion: "x", puntuacion: 1 })).toThrow("No puedes editar una reseña que no es tuya");
    });

    test("verificarAutor lanza ErrorNoAutorizado con la acción", () => {
        expect(() => escribir().verificarAutor(8, "eliminar")).toThrow(ErrorNoAutorizado);
        expect(() => escribir().verificarAutor(8, "eliminar")).toThrow("No puedes eliminar una reseña que no es tuya");
    });
});
