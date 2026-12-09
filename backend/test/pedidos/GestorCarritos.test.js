// COV · idClienteDe (FIX-08) en el contrato, en memoria y en MySQL
const { GestorCarritos } = require("../../src/contextos/pedidos/dominio/puertos");
const { GestorCarritosMemoria } = require("../../src/contextos/pedidos/infraestructura/memoria/PedidosMemoria");
const GestorCarritosMySQL = require("../../src/contextos/pedidos/infraestructura/mysql/GestorCarritosMySQL");
const { BaseDatosMemoria } = require("../../src/compartido/infraestructura/memoria/BaseDatosMemoria");

describe("GestorCarritos (contrato)", () => {
    test.each(["idClienteDe", "cerrarYAbrirNuevo"])("exige implementar %s", async (metodo) => {
        await expect(new GestorCarritos()[metodo](1)).rejects.toThrow(`Método no implementado: ${metodo}`);
    });
});

describe("GestorCarritosMemoria.idClienteDe", () => {
    let gestor;
    beforeEach(() => {
        const bd = new BaseDatosMemoria();
        bd.insertar("carritos", "id_carrito", { fecha_creacion: "2026-12-01", id_cliente: 4, id_estado: 1 });
        gestor = new GestorCarritosMemoria(bd);
    });

    test("devuelve el cliente dueño del carrito (acepta el id como texto)", async () => {
        await expect(gestor.idClienteDe("1")).resolves.toBe(4);
    });

    test("devuelve null si el carrito no existe", async () => {
        await expect(gestor.idClienteDe(99)).resolves.toBeNull();
    });
});

describe("GestorCarritosMySQL.idClienteDe", () => {
    test("consulta el dueño con parámetros (sin concatenar SQL) y lo devuelve", async () => {
        const conexion = { execute: jest.fn().mockResolvedValue([[{ id_cliente: 7 }]]) };

        await expect(new GestorCarritosMySQL(conexion).idClienteDe(3)).resolves.toBe(7);
        expect(conexion.execute).toHaveBeenCalledWith("SELECT id_cliente FROM carritos WHERE id_carrito = ?", [3]);
    });

    test("devuelve null si no hay filas", async () => {
        const conexion = { execute: jest.fn().mockResolvedValue([[]]) };
        await expect(new GestorCarritosMySQL(conexion).idClienteDe(3)).resolves.toBeNull();
    });
});
