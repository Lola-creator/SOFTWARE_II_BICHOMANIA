// COV · Líneas nuevas del catálogo (REN-03 paginación) que no tenían prueba
const ProductoService = require("../../src/contextos/catalogo/aplicacion/ProductoService");
const { ProductoRepositoryMemoria } = require("../../src/contextos/catalogo/infraestructura/memoria/CatalogoMemoria");
const { BaseDatosMemoria } = require("../../src/compartido/infraestructura/memoria/BaseDatosMemoria");
const Paginacion = require("../../src/contextos/catalogo/dominio/Paginacion");

const NUEVO = { nombre: "  Camiseta  ", caracteristica: "M", precio: "120", idCategoria: 1, idCompetencia: 1, idMarca: 2, idEquipo: 1, imagen: "/uploads/a.png" };

describe("ProductoService", () => {
    test("agregar devuelve el mensaje y el id del producto creado", async () => {
        const repositorio = { crear: jest.fn().mockResolvedValue(15) };

        const respuesta = await new ProductoService(repositorio, { eliminar: jest.fn() }).agregar(NUEVO);

        expect(respuesta).toEqual({ message: "Producto registrado correctamente", id_producto: 15 });
        expect(repositorio.crear.mock.calls[0][0].nombre).toBe("Camiseta");
    });

    test("listar() sin argumentos pagina con los valores por defecto", async () => {
        const repositorio = { listar: jest.fn().mockResolvedValue([]) };

        await new ProductoService(repositorio, {}).listar();

        expect(repositorio.listar).toHaveBeenCalledWith({}, expect.objectContaining({ pagina: 1, limite: Paginacion.LIMITE_POR_DEFECTO }));
    });
});

describe("ProductoRepositoryMemoria.listar", () => {
    let repositorio;

    beforeEach(() => {
        const bd = new BaseDatosMemoria();
        const fila = (nombre, idCategoria, idCompetencia, idMarca, idEquipo) => bd.insertar("productos", "id_producto", {
            nombre, caracteristica: "M", precio: 10, imagen: null,
            id_categoria: idCategoria, id_competencia: idCompetencia, id_marca: idMarca, id_equipo: idEquipo,
        });
        fila("Camiseta Alianza", 1, 1, 2, 1);
        fila("Short Real Madrid", 2, 2, 1, 2);
        fila("Gorra Alianza", 3, 1, 2, 1);
        repositorio = new ProductoRepositoryMemoria(bd);
    });

    test("sin filtros ni paginación devuelve todo", async () => {
        expect(await repositorio.listar()).toHaveLength(3);
    });

    test("aplica cada filtro (categoría, competencia, marca, equipo y nombre sin mayúsculas)", async () => {
        const nombres = async (filtros) => (await repositorio.listar(filtros)).map((p) => p.nombre_producto);

        expect(await nombres({ categoria: "2" })).toEqual(["Short Real Madrid"]);
        expect(await nombres({ competencia: 1 })).toEqual(["Camiseta Alianza", "Gorra Alianza"]);
        expect(await nombres({ marca: "1" })).toEqual(["Short Real Madrid"]);
        expect(await nombres({ equipo: 1, nombre: "GORRA" })).toEqual(["Gorra Alianza"]);
    });

    test("con paginación devuelve solo la página pedida", async () => {
        const pagina = await repositorio.listar({}, Paginacion.desde({ pagina: 2, limite: 2 }));
        expect(pagina.map((p) => p.nombre_producto)).toEqual(["Gorra Alianza"]);
    });
});
