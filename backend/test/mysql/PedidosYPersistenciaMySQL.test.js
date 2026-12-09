// COV · Consultas de PedidoRepositoryMySQL que faltaban y el armado de la persistencia MySQL
const PedidoRepositoryMySQL = require("../../src/contextos/pedidos/infraestructura/mysql/PedidoRepositoryMySQL");
const Pedido = require("../../src/contextos/pedidos/dominio/Pedido");
const mysql = require("mysql2");
const crearPersistenciaMySQL = require("../../src/arranque/persistenciaMySQL");
const { crearPersistencia } = require("../../src/arranque/contenedor");
const { conexionFalsa, poolConTransaccion, sql } = require("./apoyoMySQL");

describe("PedidoRepositoryMySQL (consultas)", () => {
    const pedido = Pedido.crear({ idCarrito: 5, idDireccion: 2, fechaPedido: "2026-12-09" });

    test("guardar inserta el pedido y devuelve su id", async () => {
        const conexion = conexionFalsa([{ insertId: 11 }]);
        await expect(new PedidoRepositoryMySQL(conexion).guardar(pedido)).resolves.toBe(11);
        expect(conexion.llamadas()[0][1]).toEqual([5, 2, "2026-12-09", pedido.idEstado]);
    });

    test("obtenerPorId arma el pedido con su cliente, total y pagos", async () => {
        const conexion = conexionFalsa(
            [[{ id_pedido: 11, id_carrito: 5, id_direccion: 2, fecha_pedido: "2026-12-09", id_estado: pedido.idEstado, id_cliente: 8, total: 199.9 }]],
            [[{ id_pago: 1, metodo_pago: "paypal", monto: 50, fecha_pago: "2026-12-09" }]],
        );

        const encontrado = await new PedidoRepositoryMySQL(conexion).obtenerPorId(11);
        expect(encontrado).toBeInstanceOf(Pedido);
        expect(encontrado.idCliente).toBe(8);
        expect(encontrado.pagos).toHaveLength(1);
    });

    test("obtenerPorId inexistente → null (no consulta pagos)", async () => {
        const conexion = conexionFalsa([[]]);
        await expect(new PedidoRepositoryMySQL(conexion).obtenerPorId(99)).resolves.toBeNull();
        expect(conexion.llamadas()).toHaveLength(1);
    });

    test("guardarPago inserta el pago y actualiza el estado en una transacción", async () => {
        const { tx, pool } = poolConTransaccion([{}], [{}]);
        const guardado = new Pedido({ id: 11, idCarrito: 5, idCliente: 8, total: 100 });

        await new PedidoRepositoryMySQL(pool).guardarPago(guardado, { metodoPago: "paypal", fecha: "2026-12-09", monto: 50 });
        expect(tx.llamadas()[0][1]).toEqual(["paypal", "2026-12-09", 50, 11]);
        expect(sql(tx.llamadas()[1][0])).toBe("UPDATE pedidos SET id_estado = ? WHERE id_pedido = ?");
        expect(tx.commit).toHaveBeenCalled();
    });

    test("eliminar borra el pedido", async () => {
        const conexion = conexionFalsa([{}]);
        await new PedidoRepositoryMySQL(conexion).eliminar(11);
        expect(conexion.llamadas()[0]).toEqual(["DELETE FROM pedidos WHERE id_pedido = ?", [11]]);
    });

    test("calcularTotalCarrito devuelve el total o 0 si no hay filas", async () => {
        const repo = new PedidoRepositoryMySQL(conexionFalsa([[{ total: 59.9 }]], [[]]));
        await expect(repo.calcularTotalCarrito(5)).resolves.toBe(59.9);
        await expect(repo.calcularTotalCarrito(5)).resolves.toBe(0);
    });

    test("listados para pantallas devuelven las filas tal cual", async () => {
        const conexion = conexionFalsa([[{ id_pedido: 11, deuda: 10 }]], [[{ id_pago: 1 }]], [[{ producto_nombre: "Camiseta" }]]);
        const repo = new PedidoRepositoryMySQL(conexion);

        await expect(repo.listarResumenPorCliente(8, 1)).resolves.toEqual([{ id_pedido: 11, deuda: 10 }]);
        await expect(repo.listarPagos(11)).resolves.toEqual([{ id_pago: 1 }]);
        await expect(repo.obtenerLineasBoleta(11)).resolves.toEqual([{ producto_nombre: "Camiseta" }]);
        expect(conexion.llamadas().map(([, p]) => p)).toEqual([[8, 1], [11], [11]]);
    });
});

describe("persistencia MySQL", () => {
    afterEach(() => jest.restoreAllMocks());

    // mysql2.createPool no se conecta hasta la primera consulta, pero igual lo reemplazamos por un pool falso
    const poolFalso = () => {
        const pool = { query: jest.fn().mockResolvedValue([[{ resultado: 2 }]]), end: jest.fn() };
        jest.spyOn(mysql, "createPool").mockReturnValue({ promise: () => pool });
        return pool;
    };

    test("arma todos los repositorios sobre el mismo pool, prueba la conexión y la cierra", async () => {
        const pool = poolFalso();

        const persistencia = crearPersistenciaMySQL({ DB_HOST: "localhost", DB_SSL: "false" });

        expect(persistencia.nombre).toBe("mysql");
        expect(Object.keys(persistencia)).toEqual(expect.arrayContaining([
            "clientes", "empleados", "productos", "clasificaciones", "carritos", "ubicaciones", "resenas", "pedidos", "gestorCarritos", "encuestas",
        ]));
        await expect(persistencia.probarConexion()).resolves.toEqual([{ resultado: 2 }]);
        persistencia.cerrar();
        expect(pool.end).toHaveBeenCalled();
    });

    test("el contenedor usa MySQL cuando PERSISTENCIA no es 'memoria'", () => {
        poolFalso();
        expect(crearPersistencia({ PERSISTENCIA: "mysql" }).nombre).toBe("mysql");
        expect(crearPersistencia({}).nombre).toBe("mysql");
        expect(crearPersistencia({ PERSISTENCIA: "MEMORIA" }).nombre).toBe("memoria");
    });
});
