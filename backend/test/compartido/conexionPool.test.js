// COV · conexion.js (REN-03 pool configurable): SSL, puerto y creación del pool
const mysql = require("mysql2");
const { crearPoolMySQL, opcionesPool } = require("../../src/compartido/infraestructura/mysql/conexion");

describe("conexion MySQL", () => {
    afterEach(() => jest.restoreAllMocks());

    test("DB_SSL=false desactiva SSL (MySQL local)", () => {
        expect(opcionesPool({ DB_SSL: "false" }).ssl).toBeUndefined();
    });

    test("cualquier otro valor usa SSL (base en la nube)", () => {
        expect(opcionesPool({}).ssl).toEqual({ rejectUnauthorized: false });
    });

    test("respeta DB_PORT y usa 3306 si no viene", () => {
        expect(opcionesPool({ DB_PORT: "3307" }).port).toBe(3307);
        expect(opcionesPool({}).port).toBe(3306);
    });

    test("crearPoolMySQL arma el pool con esas opciones y devuelve la versión con promesas (sin conectarse)", () => {
        const conPromesas = { query: jest.fn() };
        const createPool = jest.spyOn(mysql, "createPool").mockReturnValue({ promise: () => conPromesas });

        const pool = crearPoolMySQL({ DB_HOST: "localhost", DB_POOL_MAX: "4", DB_SSL: "false" });

        expect(createPool).toHaveBeenCalledWith(expect.objectContaining({ host: "localhost", connectionLimit: 4, ssl: undefined }));
        expect(pool).toBe(conPromesas);
    });
});
