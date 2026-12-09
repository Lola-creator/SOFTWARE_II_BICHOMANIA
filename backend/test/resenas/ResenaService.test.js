// TEST-B02 · ResenaService con repositorio simulado. Responsable: paoloavalos
const ResenaService = require("../../src/contextos/resenas/aplicacion/ResenaService");
const Resena = require("../../src/contextos/resenas/dominio/Resena");
const { ErrorNoEncontrado, ErrorNoAutorizado, ErrorValidacion } = require("../../src/compartido/dominio/errores");
const ErrorPersistencia = require("../../src/compartido/aplicacion/ErrorPersistencia");

describe("ResenaService", () => {
    let repositorio, servicio;
    const existente = () => new Resena({ id: 10, calificacion: "Ok", puntuacion: 3, fecha: "2026-11-01", idCliente: 3, idProducto: 7 });

    beforeEach(() => {
        repositorio = {
            guardar: jest.fn().mockResolvedValue(10),
            listarPorProducto: jest.fn().mockResolvedValue([]),
            buscarPorId: jest.fn().mockResolvedValue(existente()),
            actualizar: jest.fn().mockResolvedValue(1),
            eliminar: jest.fn().mockResolvedValue(1),
        };
        servicio = new ResenaService(repositorio, () => new Date(2026, 10, 30));
    });

    test("crear guarda la reseña con la fecha del reloj inyectado", async () => {
        const respuesta = await servicio.crear({ calificacion: "Linda", puntuacion: 5, id_cliente: 3, id_producto: 7 });

        expect(respuesta).toEqual({ mensaje: "Reseña creada", id_resena: 10 });
        expect(repositorio.guardar.mock.calls[0][0].fecha).toBe("2026-11-30");
    });

    test("crear sin estrellas no llega al repositorio", async () => {
        await expect(servicio.crear({ calificacion: "x", puntuacion: 0, id_cliente: 3, id_producto: 7 })).rejects.toBeInstanceOf(ErrorValidacion);
        expect(repositorio.guardar).not.toHaveBeenCalled();
    });

    test("listarPorProducto valida el id", () => {
        expect(() => servicio.listarPorProducto("abc")).toThrow(ErrorValidacion);
    });

    test("si la base de datos falla al listar → ErrorPersistencia", async () => {
        repositorio.listarPorProducto.mockRejectedValue(new Error("caída"));
        await expect(servicio.listarPorProducto(7)).rejects.toBeInstanceOf(ErrorPersistencia);
    });

    test("editar mi reseña la actualiza", async () => {
        await servicio.editar(10, { calificacion: "Mejor", puntuacion: 5, id_cliente: 3 });

        expect(repositorio.actualizar.mock.calls[0][0].puntuacion).toBe(5);
    });

    test("editar una reseña ajena → ErrorNoAutorizado y no actualiza", async () => {
        await expect(servicio.editar(10, { calificacion: "x", puntuacion: 1, id_cliente: 99 })).rejects.toBeInstanceOf(ErrorNoAutorizado);
        expect(repositorio.actualizar).not.toHaveBeenCalled();
    });

    test("eliminar una reseña ajena → ErrorNoAutorizado y no elimina", async () => {
        await expect(servicio.eliminar(10, 99)).rejects.toBeInstanceOf(ErrorNoAutorizado);
        expect(repositorio.eliminar).not.toHaveBeenCalled();
    });

    test("eliminar mi reseña", async () => {
        expect(await servicio.eliminar(10, 3)).toEqual({ mensaje: "Reseña eliminada" });
        expect(repositorio.eliminar).toHaveBeenCalledWith(10);
    });

    test("reseña inexistente → ErrorNoEncontrado", async () => {
        repositorio.buscarPorId.mockResolvedValue(null);
        await expect(servicio.eliminar(55, 3)).rejects.toThrow(ErrorNoEncontrado);
    });
});
