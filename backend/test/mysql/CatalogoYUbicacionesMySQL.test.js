// COV · Repositorios MySQL de clasificaciones, reseñas y ubicaciones con conexión falsa
const ClasificacionRepositoryMySQL = require("../../src/contextos/catalogo/infraestructura/mysql/ClasificacionRepositoryMySQL");
const ResenaRepositoryMySQL = require("../../src/contextos/resenas/infraestructura/mysql/ResenaRepositoryMySQL");
const UbicacionRepositoryMySQL = require("../../src/contextos/ubicaciones/infraestructura/mysql/UbicacionRepositoryMySQL");
const Resena = require("../../src/contextos/resenas/dominio/Resena");
const { conexionFalsa, sql } = require("./apoyoMySQL");

describe("ClasificacionRepositoryMySQL", () => {
    test("listar usa la tabla del tipo", async () => {
        const conexion = conexionFalsa([[{ id_categoria: 1, nombre: "Camisetas" }]]);
        await expect(new ClasificacionRepositoryMySQL(conexion).listar("categorias")).resolves.toEqual([{ id_categoria: 1, nombre: "Camisetas" }]);
        expect(conexion.llamadas()[0][0]).toBe("SELECT * FROM categoria");
    });

    test("agregar con país (marcas/equipos) y sin país (categorías/competencias)", async () => {
        const conexion = conexionFalsa([{ insertId: 3 }], [{ insertId: 4 }]);
        const repo = new ClasificacionRepositoryMySQL(conexion);

        await expect(repo.agregar({ tipo: "marcas", nombre: "Puma", pais: "Alemania" })).resolves.toBe(3);
        await expect(repo.agregar({ tipo: "competencias", nombre: "Recopa", pais: null })).resolves.toBe(4);
        expect(conexion.llamadas()[0]).toEqual(["INSERT INTO marcas (nombre, pais) VALUES (?, ?)", ["Puma", "Alemania"]]);
        expect(conexion.llamadas()[1]).toEqual(["INSERT INTO competencias (nombre) VALUES (?)", ["Recopa"]]);
    });

    test("eliminar devuelve las filas afectadas", async () => {
        const conexion = conexionFalsa([{ affectedRows: 1 }]);
        await expect(new ClasificacionRepositoryMySQL(conexion).eliminar("equipos", 2)).resolves.toBe(1);
        expect(conexion.llamadas()[0]).toEqual(["DELETE FROM equipos WHERE id_equipo = ?", [2]]);
    });

    test("FIX-06 · estaEnUso busca productos que usen la clasificación", async () => {
        const conexion = conexionFalsa([[{ 1: 1 }]], [[]]);
        const repo = new ClasificacionRepositoryMySQL(conexion);

        await expect(repo.estaEnUso("categorias", 1)).resolves.toBe(true);
        await expect(repo.estaEnUso("marcas", 2)).resolves.toBe(false);
        expect(conexion.llamadas()[0]).toEqual(["SELECT 1 FROM productos WHERE id_categoria = ? LIMIT 1", [1]]);
        expect(conexion.llamadas()[1]).toEqual(["SELECT 1 FROM marcas_productos WHERE id_marca = ? LIMIT 1", [2]]);
    });
});

describe("ResenaRepositoryMySQL", () => {
    const resena = new Resena({ id: 5, calificacion: "Buena", puntuacion: 4, fecha: "2026-12-09", idCliente: 3, idProducto: 1 });

    test("guardar, actualizar y eliminar", async () => {
        const conexion = conexionFalsa([{ insertId: 5 }], [{}], [{}]);
        const repo = new ResenaRepositoryMySQL(conexion);

        await expect(repo.guardar(resena)).resolves.toBe(5);
        await repo.actualizar(resena);
        await repo.eliminar(5);
        expect(conexion.llamadas()[0][1]).toEqual(["Buena", "2026-12-09", 4, 3, 1]);
        expect(conexion.llamadas()[1]).toEqual(["UPDATE resena SET calificacion = ?, puntuacion = ? WHERE id_resena = ?", ["Buena", 4, 5]]);
        expect(conexion.llamadas()[2]).toEqual(["DELETE FROM resena WHERE id_resena = ?", [5]]);
    });

    test("buscarPorId con y sin resultado", async () => {
        const fila = { id_resena: 5, calificacion: "Buena", puntuacion: 4, fecha: "2026-12-09", id_cliente: 3, id_producto: 1 };
        const repo = new ResenaRepositoryMySQL(conexionFalsa([[fila]], [[]]));

        const encontrada = await repo.buscarPorId(5);
        expect(encontrada).toBeInstanceOf(Resena);
        expect(encontrada.idCliente).toBe(3);
        await expect(repo.buscarPorId(9)).resolves.toBeNull();
    });

    test("listarPorProducto trae el nombre del cliente", async () => {
        const conexion = conexionFalsa([[{ id_resena: 5, cliente_nombre: "Ana" }]]);
        await expect(new ResenaRepositoryMySQL(conexion).listarPorProducto(1)).resolves.toEqual([{ id_resena: 5, cliente_nombre: "Ana" }]);
        expect(sql(conexion.llamadas()[0][0])).toContain("LEFT JOIN clientes c");
    });
});

describe("UbicacionRepositoryMySQL", () => {
    test("países: listar, insertar y actualizar", async () => {
        const conexion = conexionFalsa([[{ id_pais: 1, nombre: "Perú" }]], [{ insertId: 2 }], [{ affectedRows: 1 }]);
        const repo = new UbicacionRepositoryMySQL(conexion);

        await expect(repo.listarPaises()).resolves.toEqual([{ id_pais: 1, nombre: "Perú" }]);
        await expect(repo.guardarPais({ nombre: "Chile" })).resolves.toBe(2);
        await expect(repo.guardarPais({ id: 2, nombre: "Chile Continental" })).resolves.toBe(1);
        expect(conexion.llamadas()[2]).toEqual(["UPDATE paises SET nombre = ? WHERE id_pais = ?", ["Chile Continental", 2]]);
    });

    test("ciudades: listar, insertar y actualizar", async () => {
        const conexion = conexionFalsa([[{ id_ciudad: 1, nombre: "Lima" }]], [{ insertId: 3 }], [{ affectedRows: 1 }]);
        const repo = new UbicacionRepositoryMySQL(conexion);

        await expect(repo.listarCiudades(1)).resolves.toEqual([{ id_ciudad: 1, nombre: "Lima" }]);
        await expect(repo.guardarCiudad({ nombre: "Arequipa", idPais: 1 })).resolves.toBe(3);
        await expect(repo.guardarCiudad({ id: 3, nombre: "Cusco", idPais: 1 })).resolves.toBe(1);
        expect(conexion.llamadas()[0][1]).toEqual([1]);
    });

    test("direcciones: listar del cliente e insertar", async () => {
        const conexion = conexionFalsa([[{ id_direccion: 1 }]], [{ insertId: 8 }]);
        const repo = new UbicacionRepositoryMySQL(conexion);

        await expect(repo.listarDirecciones(4)).resolves.toEqual([{ id_direccion: 1 }]);
        await expect(repo.guardarDireccion({ distrito: "Cayma", calle: "Av. 1", referencia: "x", codigoPostal: "04017", idCliente: 4, idCiudad: 1 }))
            .resolves.toBe(8);
        expect(conexion.llamadas()[1][1]).toEqual(["Cayma", "Av. 1", "x", "04017", 4, 1]);
    });
});
