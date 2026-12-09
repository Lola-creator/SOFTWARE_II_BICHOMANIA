// COV · Ramas de los adaptadores (memoria, disco, HTTP) que no tenían prueba
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { crearPersistenciaMemoria } = require("../../src/arranque/persistenciaMemoria");
const { PedidoRepositoryMemoria, GestorCarritosMemoria } = require("../../src/contextos/pedidos/infraestructura/memoria/PedidosMemoria");
const GestorCarritosMySQL = require("../../src/contextos/pedidos/infraestructura/mysql/GestorCarritosMySQL");
const AlmacenImagenesDisco = require("../../src/contextos/catalogo/infraestructura/almacenamiento/AlmacenImagenesDisco");
const { responderCasoDeUso, codigoHttpDeError } = require("../../src/compartido/http/responderCasoDeUso");
const ErrorPersistencia = require("../../src/compartido/aplicacion/ErrorPersistencia");
const Pedido = require("../../src/contextos/pedidos/dominio/Pedido");
const { ESTADOS_PEDIDO } = require("../../src/contextos/pedidos/dominio/EstadosPedido");

describe("PedidoRepositoryMemoria", () => {
    let bd, repo;
    beforeEach(() => {
        ({ bd } = crearPersistenciaMemoria());
        bd.insertar("productos", "id_producto", { nombre: "Camiseta", precio: 100, id_categoria: 99 });
        bd.insertar("productos", "id_producto", { nombre: "Sin precio" });
        bd.insertar("carritos", "id_carrito", { id_cliente: 4, id_estado: 1, fecha_creacion: "2026-12-01" });
        bd.insertar("items_carrito", "id_item", { id_carrito: 1, id_producto: 1, cantidad: 2 });
        bd.insertar("items_carrito", "id_item", { id_carrito: 1, id_producto: 2, cantidad: 1 });
        bd.insertar("items_carrito", "id_item", { id_carrito: 1, id_producto: 77, cantidad: 1 });
        repo = new PedidoRepositoryMemoria(bd);
    });

    test("guardar, obtener, listar pagos y boleta sin pagos", async () => {
        const id = await repo.guardar(Pedido.crear({ idCarrito: 1, idDireccion: 2, fechaPedido: "2026-12-02" }));
        const pedido = await repo.obtenerPorId(id);

        expect(pedido.total).toBe(200); // producto sin precio y producto borrado cuentan 0
        expect(await repo.listarPagos(id)).toEqual([]);
        await repo.guardarPago(pedido, { metodoPago: "paypal", fecha: "2026-12-03", monto: 50 });
        expect(await repo.listarPagos(id)).toEqual([{ id_pago: 1, metodo_pago: "paypal", monto: 50, fecha_pago: "2026-12-03" }]);
        const sinPagos = await repo.guardar(Pedido.crear({ idCarrito: 1, idDireccion: 2, fechaPedido: "2026-12-04" }));
        const lineas = await repo.obtenerLineasBoleta(sinPagos);
        expect(lineas[0]).toMatchObject({ metodo_pago: null, pago_monto: null, categoria: undefined });
    });

    test("un pedido cuyo carrito ya no existe no tiene cliente", async () => {
        bd.insertar("pedidos", "id_pedido", { id_carrito: 50, id_direccion: 1, fecha_pedido: "2026-12-01", id_estado: 1 });
        expect((await repo.obtenerPorId(1)).idCliente).toBeNull();
    });

    test("obtenerPorId y boleta de un pedido inexistente", async () => {
        await expect(repo.obtenerPorId(99)).resolves.toBeNull();
        await expect(repo.obtenerLineasBoleta(99)).resolves.toEqual([]);
    });

    test("el resumen ignora pedidos de otros clientes o sin carrito y ordena por fecha descendente", async () => {
        const pendiente = ESTADOS_PEDIDO.PENDIENTE_DE_PAGO;
        bd.insertar("carritos", "id_carrito", { id_cliente: 9, id_estado: 2 });
        bd.insertar("pedidos", "id_pedido", { id_carrito: 1, fecha_pedido: "2026-12-01", id_estado: pendiente });
        bd.insertar("pedidos", "id_pedido", { id_carrito: 1, fecha_pedido: "2026-12-05", id_estado: pendiente });
        bd.insertar("pedidos", "id_pedido", { id_carrito: 2, fecha_pedido: "2026-12-03", id_estado: pendiente });
        bd.insertar("pedidos", "id_pedido", { id_carrito: 88, fecha_pedido: "2026-12-04", id_estado: pendiente });

        const resumen = await repo.listarResumenPorCliente(4, pendiente);
        expect(resumen.map((p) => p.fecha_pedido)).toEqual(["2026-12-05", "2026-12-01"]);
    });

    test("GestorCarritosMemoria: cerrar y abrir uno nuevo; carrito inexistente → null", async () => {
        const gestor = new GestorCarritosMemoria(bd);
        await expect(gestor.cerrarYAbrirNuevo(1, "2026-12-09")).resolves.toBe(2);
        await expect(gestor.cerrarYAbrirNuevo(99, "2026-12-09")).resolves.toBeNull();
    });
});

describe("repositorios en memoria · datos incompletos", () => {
    test("reseñas: sin cliente el nombre es null y se ordenan de la más nueva a la más antigua", async () => {
        const { bd, resenas } = crearPersistenciaMemoria();
        bd.insertar("resena", "id_resena", { id_producto: 1, id_cliente: 99, fecha: "2026-12-01", puntuacion: 3 });
        bd.insertar("resena", "id_resena", { id_producto: 1, id_cliente: 99, fecha: "2026-12-05", puntuacion: 5 });

        const lista = await resenas.listarPorProducto(1);
        expect(lista.map((r) => r.fecha)).toEqual(["2026-12-05", "2026-12-01"]);
        expect(lista[0].cliente_nombre).toBeNull();
    });

    test("direcciones con ciudad borrada muestran ciudad y país null", async () => {
        const { bd, ubicaciones } = crearPersistenciaMemoria();
        bd.insertar("direcciones", "id_direccion", { id_cliente: 4, id_ciudad: 99, calle: "Av. 1" });

        const [direccion] = await ubicaciones.listarDirecciones(4);
        expect(direccion).toMatchObject({ calle: "Av. 1", ciudad: null, nombre: null });
    });

    test("carrito con un producto borrado y total de un cliente sin carrito", async () => {
        const { bd, carritos } = crearPersistenciaMemoria();
        bd.insertar("carritos", "id_carrito", { id_cliente: 4, id_estado: 1 });
        bd.insertar("items_carrito", "id_item", { id_carrito: 1, id_producto: 99, cantidad: 1 });

        const [item] = await carritos.listarProductos(1);
        expect(item.nombre).toBeUndefined();
        await expect(carritos.calcularTotalPorCliente(77)).resolves.toBeNull();
    });

    test("catálogo: marca con país, producto inexistente y cliente inexistente", async () => {
        const { clasificaciones, productos, clientes } = crearPersistenciaMemoria();

        const id = await clasificaciones.agregar({ tipo: "marcas", nombre: "Puma", pais: "Alemania" });
        expect((await clasificaciones.listar("marcas")).find((m) => m.id_marca === id)).toMatchObject({ nombre: "Puma", pais: "Alemania" });
        await expect(productos.buscarPorId(99)).resolves.toBeNull();
        await expect(clientes.buscarPorId(99)).resolves.toBeNull();
    });

    test("encuestas: votar dos veces la misma encuesta devuelve false", async () => {
        const { bd, encuestas } = crearPersistenciaMemoria();
        bd.insertar("detalles_encuestas", "id_detalle", { id_encuesta: 1, opcion_equipo: "A", votos: 0 });

        await expect(encuestas.registrarVoto(4, 1, 1)).resolves.toBe(true);
        await expect(encuestas.registrarVoto(4, 1, 1)).resolves.toBe(false);
    });
});

describe("GestorCarritosMySQL.cerrarYAbrirNuevo", () => {
    test("cierra el carrito y abre uno nuevo dentro de una transacción", async () => {
        const tx = {
            beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn(),
            execute: jest.fn()
                .mockResolvedValueOnce([{ affectedRows: 1 }])
                .mockResolvedValueOnce([{ insertId: 12 }]),
        };
        tx.query = tx.execute;
        const pool = { getConnection: jest.fn().mockResolvedValue(tx) };

        const resultado = await new GestorCarritosMySQL(pool).cerrarYAbrirNuevo(3, "2026-12-09");

        expect(resultado).toBe(12);
        expect(tx.commit).toHaveBeenCalled();
        expect(tx.execute.mock.calls[0][1]).toEqual([expect.anything(), 3]);
    });
});

describe("AlmacenImagenesDisco", () => {
    let directorio;
    beforeEach(() => {
        directorio = path.join(os.tmpdir(), `bicho-imagenes-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    });
    afterEach(() => fs.rmSync(directorio, { recursive: true, force: true }));

    test("crea la carpeta si no existe", () => {
        new AlmacenImagenesDisco(directorio);
        expect(fs.existsSync(directorio)).toBe(true);
    });

    test("ignora rutas vacías o que no son de /uploads (no borra nada fuera de su carpeta)", () => {
        const almacen = new AlmacenImagenesDisco(directorio);
        const unlink = jest.spyOn(fs, "unlink");
        almacen.eliminar(null);
        almacen.eliminar("/etc/passwd");
        expect(unlink).not.toHaveBeenCalled();
        unlink.mockRestore();
    });

    test("si el archivo no existe lo avisa en consola sin lanzar error", async () => {
        const log = jest.spyOn(console, "log").mockImplementation(() => {});
        new AlmacenImagenesDisco(directorio).eliminar("/uploads/no-existe.png");
        await new Promise((listo) => setTimeout(listo, 50));
        expect(log).toHaveBeenCalledWith("⚠ No se pudo borrar imagen:", "/uploads/no-existe.png");
        log.mockRestore();
    });
});

describe("responderCasoDeUso", () => {
    const respuestaFalsa = (headersSent = false) => {
        const res = { headersSent, status: jest.fn(() => res), send: jest.fn(), json: jest.fn(), end: jest.fn() };
        return res;
    };

    test("un error inesperado responde 500 sin mostrar el detalle interno", async () => {
        const error = jest.spyOn(console, "error").mockImplementation(() => {});
        const res = respuestaFalsa();

        await responderCasoDeUso(async () => { throw new Error("detalle secreto"); }, { formatoError: "jsonMessage" })({}, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.send).toHaveBeenCalledWith({ message: "Error interno del servidor" });
        error.mockRestore();
    });

    test("ErrorPersistencia sí muestra su mensaje (es un texto preparado para el usuario)", () => {
        expect(codigoHttpDeError(new ErrorPersistencia("Error al listar"))).toBe(500);
    });

    test("si la respuesta ya empezó (por ejemplo un PDF) solo la cierra", async () => {
        const error = jest.spyOn(console, "error").mockImplementation(() => {});
        const res = respuestaFalsa(true);

        await responderCasoDeUso(async () => { throw new Error("se cortó"); })({}, res);

        expect(res.end).toHaveBeenCalled();
        expect(res.status).not.toHaveBeenCalled();
        error.mockRestore();
    });
});
