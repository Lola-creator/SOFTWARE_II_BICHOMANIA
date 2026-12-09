// TEST-B05 · ClasificacionService (+ FIX-06: no borrar clasificaciones que usan productos)
const ClasificacionService = require("../../src/contextos/catalogo/aplicacion/ClasificacionService");
const { ErrorValidacion, ErrorNoEncontrado } = require("../../src/compartido/dominio/errores");
const ErrorPersistencia = require("../../src/compartido/aplicacion/ErrorPersistencia");

const crearRepositorio = (cambios = {}) => ({
    listar: jest.fn().mockResolvedValue([]),
    agregar: jest.fn().mockResolvedValue(10),
    eliminar: jest.fn().mockResolvedValue(1),
    estaEnUso: jest.fn().mockResolvedValue(false),
    ...cambios,
});

describe("ClasificacionService", () => {
    describe("listarTodas", () => {
        test("devuelve las cuatro listas por tipo", async () => {
            // Arrange
            const repositorio = crearRepositorio({ listar: jest.fn((tipo) => Promise.resolve([{ nombre: tipo }])) });
            const servicio = new ClasificacionService(repositorio);
            // Act
            const listas = await servicio.listarTodas();
            // Assert
            expect(Object.keys(listas).sort()).toEqual(["categorias", "competencias", "equipos", "marcas"]);
            expect(listas.marcas).toEqual([{ nombre: "marcas" }]);
        });

        test("si la base de datos falla lanza ErrorPersistencia", async () => {
            const servicio = new ClasificacionService(crearRepositorio({ listar: jest.fn().mockRejectedValue(new Error("caída")) }));
            await expect(servicio.listarTodas()).rejects.toBeInstanceOf(ErrorPersistencia);
        });
    });

    describe("agregar", () => {
        test("una categoría solo necesita nombre", async () => {
            const repositorio = crearRepositorio();
            const respuesta = await new ClasificacionService(repositorio).agregar("categorias", { nombre: "Polos" });
            expect(respuesta).toEqual({ message: "Categoría agregada", id: 10 });
            expect(repositorio.agregar).toHaveBeenCalledTimes(1);
        });

        test("una marca sin país es inválida y no se guarda", async () => {
            const repositorio = crearRepositorio();
            await expect(new ClasificacionService(repositorio).agregar("marcas", { nombre: "Puma" }))
                .rejects.toBeInstanceOf(ErrorValidacion);
            expect(repositorio.agregar).not.toHaveBeenCalled();
        });

        test("un tipo desconocido es inválido", async () => {
            await expect(new ClasificacionService(crearRepositorio()).agregar("colores", { nombre: "Rojo" }))
                .rejects.toBeInstanceOf(ErrorValidacion);
        });
    });

    describe("eliminar", () => {
        test("elimina una competencia sin productos", async () => {
            const repositorio = crearRepositorio();
            const respuesta = await new ClasificacionService(repositorio).eliminar("competencias", 3);
            expect(respuesta).toEqual({ message: "Competencia eliminada" });
            expect(repositorio.eliminar).toHaveBeenCalledWith("competencias", 3);
        });

        test("si no existe lanza ErrorNoEncontrado", async () => {
            const repositorio = crearRepositorio({ eliminar: jest.fn().mockResolvedValue(0) });
            await expect(new ClasificacionService(repositorio).eliminar("equipos", 99))
                .rejects.toBeInstanceOf(ErrorNoEncontrado);
        });

        test("FIX-06 · no elimina una categoría que usan productos", async () => {
            // Arrange
            const repositorio = crearRepositorio({ estaEnUso: jest.fn().mockResolvedValue(true) });
            // Act + Assert
            await expect(new ClasificacionService(repositorio).eliminar("categorias", 1))
                .rejects.toThrow("No se puede eliminar: hay productos que la usan");
            expect(repositorio.estaEnUso).toHaveBeenCalledWith("categorias", 1);
            expect(repositorio.eliminar).not.toHaveBeenCalled();
        });
    });
});
