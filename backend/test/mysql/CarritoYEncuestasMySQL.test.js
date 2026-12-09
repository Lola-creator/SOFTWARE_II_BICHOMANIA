// COV · Repositorios MySQL de carrito y encuestas con conexión falsa
const CarritoRepositoryMySQL = require("../../src/contextos/carrito/infraestructura/mysql/CarritoRepositoryMySQL");
const EncuestaRepositoryMySQL = require("../../src/contextos/encuestas/infraestructura/mysql/EncuestaRepositoryMySQL");
const Carrito = require("../../src/contextos/carrito/dominio/Carrito");
const ItemCarrito = require("../../src/contextos/carrito/dominio/ItemCarrito");
const Encuesta = require("../../src/contextos/encuestas/dominio/Encuesta");
const OpcionEncuesta = require("../../src/contextos/encuestas/dominio/OpcionEncuesta");
const { ESTADOS_CARRITO } = require("../../src/contextos/carrito/dominio/EstadosCarrito");
const { conexionFalsa, poolConTransaccion, sql } = require("./apoyoMySQL");

describe("CarritoRepositoryMySQL", () => {
    test("buscarActivoPorCliente con y sin carrito activo", async () => {
        const conexion = conexionFalsa([[{ id_carrito: 3 }]], [[]]);
        const repo = new CarritoRepositoryMySQL(conexion);

        const carrito = await repo.buscarActivoPorCliente(5);
        expect(carrito).toBeInstanceOf(Carrito);
        expect(carrito.id).toBe(3);
        expect(conexion.llamadas()[0][1]).toEqual([5, ESTADOS_CARRITO.ACTIVO]);
        await expect(repo.buscarActivoPorCliente(6)).resolves.toBeNull();
    });

    test("crear guarda la fecha como AAAA-MM-DD y devuelve el carrito con id", async () => {
        const conexion = conexionFalsa([{ insertId: 10 }]);
        const nuevo = await new CarritoRepositoryMySQL(conexion).crear({ idCliente: 5, fechaCreacion: new Date("2026-12-09T15:00:00Z") });

        expect(nuevo.id).toBe(10);
        expect(conexion.llamadas()[0][1]).toEqual(["2026-12-09", 5, ESTADOS_CARRITO.ACTIVO]);
    });

    test("listarProductos convierte las filas en ítems", async () => {
        const conexion = conexionFalsa([[{ id_producto: 1, cantidad: 2, nombre: "Camiseta", precio: 199.9 }]]);
        const [item] = await new CarritoRepositoryMySQL(conexion).listarProductos(3);

        expect(item).toBeInstanceOf(ItemCarrito);
        expect(item.calcularSubtotal()).toBe(399.8);
    });

    test("buscarItem con y sin resultado", async () => {
        const repo = new CarritoRepositoryMySQL(conexionFalsa([[{ cantidad: 4 }]], [[]]));
        expect((await repo.buscarItem(3, 1)).cantidad).toBe(4);
        await expect(repo.buscarItem(3, 2)).resolves.toBeNull();
    });

    test("agregar, actualizar, eliminar ítem y vaciar", async () => {
        const conexion = conexionFalsa([{}], [{ affectedRows: 1 }], [{ affectedRows: 1 }], [{}]);
        const repo = new CarritoRepositoryMySQL(conexion);
        const item = new ItemCarrito({ idProducto: 1, cantidad: 2 });

        await repo.agregarItem(3, item);
        await expect(repo.actualizarCantidadItem(3, item)).resolves.toBe(1);
        await expect(repo.eliminarItem(3, 1)).resolves.toBe(1);
        await repo.vaciar(3);
        const consultas = conexion.llamadas().map(([c]) => sql(c).split(" ")[0]);
        expect(consultas).toEqual(["INSERT", "UPDATE", "DELETE", "DELETE"]);
        expect(conexion.llamadas()[1][1]).toEqual([2, 3, 1]);
    });

    test("calcularTotalPorCliente devuelve el total o null si no hay filas", async () => {
        const repo = new CarritoRepositoryMySQL(conexionFalsa([[{ total: 59.9 }]], [[]]));
        await expect(repo.calcularTotalPorCliente(5)).resolves.toBe(59.9);
        await expect(repo.calcularTotalPorCliente(5)).resolves.toBeNull();
    });
});

describe("EncuestaRepositoryMySQL", () => {
    const encuesta = Encuesta.crear({
        fechaInicio: "2026-12-01", fechaFin: "2026-12-31", descripcion: "Mejor camiseta", idEmpleado: 1,
        opciones: [
            new OpcionEncuesta({ equipo: "Alianza Lima", liga: "Liga 1", categoria: "Camisetas" }),
            new OpcionEncuesta({ equipo: "Real Madrid", liga: "Champions League", categoria: "Camisetas" }),
        ],
    });

    test("guardar inserta la encuesta y sus opciones en una transacción", async () => {
        const { tx, pool } = poolConTransaccion([{ insertId: 7 }], [{}]);

        await expect(new EncuestaRepositoryMySQL(pool).guardar(encuesta)).resolves.toBe(7);
        expect(tx.beginTransaction).toHaveBeenCalled();
        expect(tx.commit).toHaveBeenCalled();
        expect(tx.release).toHaveBeenCalled();
        expect(tx.llamadas()[1][1]).toEqual([[[7, "Alianza Lima", "Liga 1", "Camisetas"], [7, "Real Madrid", "Champions League", "Camisetas"]]]);
    });

    test("si algo falla dentro de la transacción hace rollback y libera la conexión", async () => {
        const { tx, pool } = poolConTransaccion();
        tx.query.mockRejectedValueOnce(new Error("caída"));

        await expect(new EncuestaRepositoryMySQL(pool).guardar(encuesta)).rejects.toThrow("caída");
        expect(tx.rollback).toHaveBeenCalled();
        expect(tx.commit).not.toHaveBeenCalled();
        expect(tx.release).toHaveBeenCalled();
    });

    test("obtenerPorId arma la encuesta con sus opciones (votos null cuenta como 0)", async () => {
        const conexion = conexionFalsa(
            [[{ id_encuesta: 7, fecha_inicio: "2026-12-01", fecha_fin: "2026-12-31", descripcion: "Mejor camiseta", id_empleado: 1, id_estado: Encuesta.ESTADOS.ACTIVA }]],
            [[{ id_detalle: 1, opcion_equipo: "Alianza Lima", opcion_liga: "Liga 1", categoria: "Camisetas", votos: 3 },
              { id_detalle: 2, opcion_equipo: "Real Madrid", opcion_liga: "Champions League", categoria: "Camisetas", votos: null }]],
        );

        const encontrada = await new EncuestaRepositoryMySQL(conexion).obtenerPorId(7);
        expect(encontrada).toBeInstanceOf(Encuesta);
        expect(encontrada.opciones.map((o) => o.votos)).toEqual([3, 0]);
    });

    test("obtenerPorId inexistente → null", async () => {
        await expect(new EncuestaRepositoryMySQL(conexionFalsa([[]])).obtenerPorId(9)).resolves.toBeNull();
    });

    test("eliminar borra votos, opciones y encuesta en una transacción", async () => {
        const { tx, pool } = poolConTransaccion([{}], [{}], [{ affectedRows: 1 }]);

        await expect(new EncuestaRepositoryMySQL(pool).eliminar(7)).resolves.toBe(1);
        expect(tx.llamadas().map(([c]) => c)).toEqual([
            "DELETE FROM votos_encuestas WHERE id_encuesta = ?",
            "DELETE FROM detalles_encuestas WHERE id_encuesta = ?",
            "DELETE FROM encuestas WHERE id_encuesta = ?",
        ]);
    });

    test("actualizarEstado y consultas de listado", async () => {
        const conexion = conexionFalsa([{ affectedRows: 1 }], [[{ id_encuesta: 7 }]], [[{ id_encuesta: 7, estado: "Activa" }]], [[{ id_detalle: 1 }]]);
        const repo = new EncuestaRepositoryMySQL(conexion);

        await expect(repo.actualizarEstado(7, 2)).resolves.toBe(1);
        await expect(repo.listarActivas()).resolves.toEqual([{ id_encuesta: 7 }]);
        await expect(repo.listarPorEmpleado(1)).resolves.toEqual([{ id_encuesta: 7, estado: "Activa" }]);
        await expect(repo.listarDetalles(7)).resolves.toEqual([{ id_detalle: 1 }]);
        expect(conexion.llamadas()[1][1]).toEqual([Encuesta.ESTADOS.ACTIVA]);
    });

    test("existeVoto", async () => {
        const repo = new EncuestaRepositoryMySQL(conexionFalsa([[{ 1: 1 }]], [[]]));
        await expect(repo.existeVoto(4, 7)).resolves.toBe(true);
        await expect(repo.existeVoto(4, 8)).resolves.toBe(false);
    });

    test("registrarVoto guarda el voto y suma 1 a la opción", async () => {
        const { tx, pool } = poolConTransaccion([{}], [{}]);

        await expect(new EncuestaRepositoryMySQL(pool).registrarVoto(4, 7, 1)).resolves.toBe(true);
        expect(tx.llamadas()[0][1]).toEqual([4, 1, 7]);
        expect(tx.llamadas()[1][1]).toEqual([1, 7]);
    });

    test("registrarVoto repetido (ER_DUP_ENTRY) devuelve false", async () => {
        const { tx, pool } = poolConTransaccion();
        tx.query.mockRejectedValueOnce(Object.assign(new Error("Duplicate"), { code: "ER_DUP_ENTRY" }));

        await expect(new EncuestaRepositoryMySQL(pool).registrarVoto(4, 7, 1)).resolves.toBe(false);
        expect(tx.rollback).toHaveBeenCalled();
    });

    test("registrarVoto con otro error lo propaga", async () => {
        const { tx, pool } = poolConTransaccion();
        tx.query.mockRejectedValueOnce(new Error("sin conexión"));

        await expect(new EncuestaRepositoryMySQL(pool).registrarVoto(4, 7, 1)).rejects.toThrow("sin conexión");
    });
});
