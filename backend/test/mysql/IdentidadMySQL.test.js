// COV · Repositorios MySQL de identidad (clientes y empleados) con conexión falsa
const ClienteRepositoryMySQL = require("../../src/contextos/identidad/infraestructura/mysql/ClienteRepositoryMySQL");
const EmpleadoRepositoryMySQL = require("../../src/contextos/identidad/infraestructura/mysql/EmpleadoRepositoryMySQL");
const Cliente = require("../../src/contextos/identidad/dominio/Cliente");
const CorreoElectronico = require("../../src/contextos/identidad/dominio/CorreoElectronico");
const { conexionFalsa, sql } = require("./apoyoMySQL");

const FILA_CLIENTE = {
    id_cliente: 4, nombre: "Ana", apellido_paterno: "Pérez", apellido_materno: null, telefono: "987654321",
    correo_electronico: "ana@gmail.com", dni: "12345678", contrasena: "hash", saldo: 10,
};
const correo = new CorreoElectronico("ana@gmail.com");

describe("ClienteRepositoryMySQL", () => {
    test("guardar inserta los datos y devuelve el id", async () => {
        const conexion = conexionFalsa([{ insertId: 9 }]);
        const cliente = Cliente.registrar({ nombre: "Ana", apellidoPaterno: "Pérez", telefono: "987654321", correo: "ana@gmail.com", dni: "12345678", contrasenaHash: "hash" });

        await expect(new ClienteRepositoryMySQL(conexion).guardar(cliente)).resolves.toBe(9);
        const [consulta, parametros] = conexion.llamadas()[0];
        expect(sql(consulta)).toMatch(/^INSERT INTO clientes/);
        expect(parametros).toEqual(["Ana", "Pérez", "987654321", "ana@gmail.com", "12345678", "hash"]);
    });

    test("buscarPorCorreo convierte la fila en Cliente", async () => {
        const repo = new ClienteRepositoryMySQL(conexionFalsa([[FILA_CLIENTE]]));
        const cliente = await repo.buscarPorCorreo(correo);
        expect(cliente).toBeInstanceOf(Cliente);
        expect(cliente.id).toBe(4);
        expect(cliente.saldo).toBe(10);
    });

    test("buscarPorCorreo sin resultados → null", async () => {
        await expect(new ClienteRepositoryMySQL(conexionFalsa([[]])).buscarPorCorreo(correo)).resolves.toBeNull();
    });

    test("buscarPorId con y sin resultado", async () => {
        const repo = new ClienteRepositoryMySQL(conexionFalsa([[FILA_CLIENTE]], [[]]));
        expect((await repo.buscarPorId(4)).id).toBe(4);
        await expect(repo.buscarPorId(99)).resolves.toBeNull();
    });

    test("listar devuelve todos los clientes", async () => {
        const lista = await new ClienteRepositoryMySQL(conexionFalsa([[FILA_CLIENTE, { ...FILA_CLIENTE, id_cliente: 5 }]])).listar();
        expect(lista.map((c) => c.id)).toEqual([4, 5]);
    });

    test("actualizarSaldo guarda el saldo del cliente", async () => {
        const conexion = conexionFalsa([{}]);
        await new ClienteRepositoryMySQL(conexion).actualizarSaldo({ id: 4, saldo: 25.5 });
        expect(conexion.llamadas()[0]).toEqual(["UPDATE clientes SET saldo = ? WHERE id_cliente = ?", [25.5, 4]]);
    });
});

describe("EmpleadoRepositoryMySQL", () => {
    test("buscarPorCorreo convierte la fila en Empleado", async () => {
        const fila = { id_empleado: 1, nombre: "Admin", correo_electronico: "admin@bichomania.com", cargo: "Administrador", contrasena: "hash" };
        const empleado = await new EmpleadoRepositoryMySQL(conexionFalsa([[fila]])).buscarPorCorreo(correo);
        expect(empleado).toMatchObject({ id: 1, nombre: "Admin", cargo: "Administrador" });
    });

    test("buscarPorCorreo sin resultados → null", async () => {
        await expect(new EmpleadoRepositoryMySQL(conexionFalsa([[]])).buscarPorCorreo(correo)).resolves.toBeNull();
    });
});
