// TEST-B04 · ProductoService con repositorio y almacén de imágenes simulados (mocks). Responsable: paoloavalos
const ProductoService = require("../../src/contextos/catalogo/aplicacion/ProductoService");
const Producto = require("../../src/contextos/catalogo/dominio/Producto");
const { ErrorNoEncontrado, ErrorValidacion } = require("../../src/compartido/dominio/errores");

const DATOS = { nombre: " Camiseta ", caracteristica: "M", precio: "120", idCategoria: 1, idCompetencia: 1, idMarca: 2, idEquipo: 1, imagen: "/uploads/nueva.png" };

describe("ProductoService", () => {
    let repositorio, almacen, servicio;

    beforeEach(() => {
        repositorio = {
            crear: jest.fn().mockResolvedValue(15),
            buscarPorId: jest.fn().mockResolvedValue(new Producto({ id: 15, nombre: "Camiseta", precio: 100, imagen: "/uploads/vieja.png" })),
            actualizar: jest.fn().mockResolvedValue(1),
            eliminar: jest.fn().mockResolvedValue(1),
            listar: jest.fn().mockResolvedValue([]),
            buscarDetalle: jest.fn().mockResolvedValue({ id_producto: 15, nombre_producto: "Camiseta" }),
        };
        almacen = { eliminar: jest.fn() };
        servicio = new ProductoService(repositorio, almacen);
    });

    describe("agregar", () => {
        test("crea el producto con el nombre recortado", async () => {
            const respuesta = await servicio.agregar(DATOS);

            expect(respuesta).toEqual({ message: "Producto registrado correctamente", id_producto: 15 });
            const guardado = repositorio.crear.mock.calls[0][0];
            expect(guardado).toBeInstanceOf(Producto);
            expect(guardado.nombre).toBe("Camiseta");
        });

        test("si los datos son inválidos borra la imagen subida y no guarda", async () => {
            await expect(servicio.agregar({ ...DATOS, precio: "0" })).rejects.toBeInstanceOf(ErrorValidacion);

            expect(almacen.eliminar).toHaveBeenCalledWith("/uploads/nueva.png");
            expect(repositorio.crear).not.toHaveBeenCalled();
        });
    });

    describe("editar", () => {
        test("con imagen nueva guarda y borra la imagen anterior", async () => {
            await servicio.editar(15, { nombre: "Camiseta 2", precio: 150 }, "/uploads/nueva.png");

            const actualizado = repositorio.actualizar.mock.calls[0][0];
            expect(actualizado.imagen).toBe("/uploads/nueva.png");
            expect(actualizado.precio).toBe(150);
            expect(almacen.eliminar).toHaveBeenCalledWith("/uploads/vieja.png");
        });

        test("sin imagen nueva conserva la anterior y no borra nada", async () => {
            await servicio.editar(15, { nombre: "Camiseta 2", precio: 150 }, null);

            expect(repositorio.actualizar.mock.calls[0][0].imagen).toBe("/uploads/vieja.png");
            expect(almacen.eliminar).not.toHaveBeenCalled();
        });

        test("si el producto no existe borra la imagen recién subida", async () => {
            repositorio.buscarPorId.mockResolvedValue(null);

            await expect(servicio.editar(99, { nombre: "X", precio: 1 }, "/uploads/nueva.png")).rejects.toBeInstanceOf(ErrorNoEncontrado);
            expect(almacen.eliminar).toHaveBeenCalledWith("/uploads/nueva.png");
        });

        test("devuelve el detalle actualizado", async () => {
            const detalle = await servicio.editar(15, { nombre: "Camiseta", precio: 100 }, null);
            expect(detalle).toEqual({ id_producto: 15, nombre_producto: "Camiseta" });
        });
    });

    describe("eliminar", () => {
        test("elimina el producto y su imagen", async () => {
            const respuesta = await servicio.eliminar(15);

            expect(respuesta).toEqual({ message: "Producto eliminado correctamente" });
            expect(repositorio.eliminar).toHaveBeenCalledWith(15);
            expect(almacen.eliminar).toHaveBeenCalledWith("/uploads/vieja.png");
        });

        test("si no existe → ErrorNoEncontrado", async () => {
            repositorio.buscarPorId.mockResolvedValue(null);
            await expect(servicio.eliminar(99)).rejects.toThrow("Producto no encontrado");
        });
    });

    test("obtenerDetalle de un producto inexistente → ErrorNoEncontrado", async () => {
        repositorio.buscarDetalle.mockResolvedValue(null);
        await expect(servicio.obtenerDetalle(99)).rejects.toBeInstanceOf(ErrorNoEncontrado);
    });

    test("listar delega los filtros (y la paginación de REN-03) al repositorio", async () => {
        await servicio.listar({ categoria: "1" });
        expect(repositorio.listar).toHaveBeenCalledWith({ categoria: "1" }, expect.objectContaining({ pagina: 1 }));
    });
});
