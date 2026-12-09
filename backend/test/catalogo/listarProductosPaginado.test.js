const ProductoService = require("../../src/contextos/catalogo/aplicacion/ProductoService");
const ProductoRepositoryMySQL = require("../../src/contextos/catalogo/infraestructura/mysql/ProductoRepositoryMySQL");
const { ProductoRepositoryMemoria } = require("../../src/contextos/catalogo/infraestructura/memoria/CatalogoMemoria");
const { BaseDatosMemoria } = require("../../src/compartido/infraestructura/memoria/BaseDatosMemoria");
const Paginacion = require("../../src/contextos/catalogo/dominio/Paginacion");
const { ErrorValidacion } = require("../../src/compartido/dominio/errores");

const normalizarSql = (sql) => sql.replace(/\s+/g, " ").trim();

describe("GET /productos paginado (REN-03)", () => {
    describe("ProductoService.listar", () => {
        test("separa pagina/limite de los filtros y pasa la paginación al repositorio", async () => {
            const repositorio = { listar: jest.fn().mockResolvedValue([]) };
            const servicio = new ProductoService(repositorio, {});

            await servicio.listar({ categoria: "2", pagina: "2", limite: "10" });

            const [filtros, paginacion] = repositorio.listar.mock.calls[0];
            expect(filtros).toEqual({ categoria: "2" });
            expect(paginacion).toMatchObject({ pagina: 2, limite: 10, desplazamiento: 10 });
        });

        test("sin parámetros aplica igual el límite por defecto (el frontend no cambia)", async () => {
            const repositorio = { listar: jest.fn().mockResolvedValue([]) };
            await new ProductoService(repositorio, {}).listar({});

            const [, paginacion] = repositorio.listar.mock.calls[0];
            expect(paginacion.limite).toBe(Paginacion.LIMITE_POR_DEFECTO);
        });

        test("rechaza una página inválida", async () => {
            const repositorio = { listar: jest.fn() };
            await expect(new ProductoService(repositorio, {}).listar({ pagina: "x" }))
                .rejects.toThrow(ErrorValidacion);
            expect(repositorio.listar).not.toHaveBeenCalled();
        });
    });

    describe("ProductoRepositoryMySQL.listar", () => {
        test("agrega ORDER BY, LIMIT y OFFSET después de los filtros", async () => {
            const conexion = { query: jest.fn().mockResolvedValue([[], []]) };
            const repositorio = new ProductoRepositoryMySQL(conexion);

            await repositorio.listar({ categoria: 2 }, Paginacion.desde({ pagina: "3", limite: "20" }));

            const [sql, parametros] = conexion.query.mock.calls[0];
            expect(normalizarSql(sql)).toMatch(/AND p\.id_categoria = \? ORDER BY p\.id_producto LIMIT \? OFFSET \?$/);
            expect(parametros).toEqual([2, 20, 40]);
        });
    });

    describe("ProductoRepositoryMemoria.listar", () => {
        const crearRepositorio = (cantidad) => {
            const bd = new BaseDatosMemoria();
            for (let i = 1; i <= cantidad; i++) {
                bd.insertar("productos", "id_producto", { nombre: `Producto ${i}`, precio: 10 });
            }
            return new ProductoRepositoryMemoria(bd);
        };

        test("devuelve solo la página pedida", async () => {
            const repositorio = crearRepositorio(25);

            const resultado = await repositorio.listar({}, Paginacion.desde({ pagina: "2", limite: "10" }));

            expect(resultado.map((p) => p.id_producto)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
        });

        test("una página fuera de rango devuelve una lista vacía", async () => {
            const repositorio = crearRepositorio(5);
            const resultado = await repositorio.listar({}, Paginacion.desde({ pagina: "9", limite: "10" }));
            expect(resultado).toEqual([]);
        });
    });
});
