// COV · Validaciones y ramas de error de dominio y servicios que no tenían prueba
const crypto = require("node:crypto");
const CarritoService = require("../../src/contextos/carrito/aplicacion/CarritoService");
const ProductoService = require("../../src/contextos/catalogo/aplicacion/ProductoService");
const IdentidadService = require("../../src/contextos/identidad/aplicacion/IdentidadService");
const Encuesta = require("../../src/contextos/encuestas/dominio/Encuesta");
const OpcionEncuesta = require("../../src/contextos/encuestas/dominio/OpcionEncuesta");
const CorreoElectronico = require("../../src/contextos/identidad/dominio/CorreoElectronico");
const TokenHmac = require("../../src/contextos/identidad/infraestructura/TokenHmac");
const Pedido = require("../../src/contextos/pedidos/dominio/Pedido");
const Pago = require("../../src/contextos/pedidos/dominio/Pago");
const { ErrorValidacion, ErrorNoEncontrado, ErrorCredenciales } = require("../../src/compartido/dominio/errores");

describe("CarritoService · validaciones de entrada", () => {
    const servicio = new CarritoService({});

    test.each([
        ["obtenerCarrito sin cliente", () => servicio.obtenerCarrito(null), "Usuario no encontrado"],
        ["actualizarCantidad sin cantidad", () => servicio.actualizarCantidad(5, 1, null), "Faltan datos"],
        ["eliminarProducto sin producto", () => servicio.eliminarProducto(5, null), "Faltan datos"],
        ["vaciar sin cliente", () => servicio.vaciar(undefined), "Falta id_cliente"],
    ])("%s → ErrorValidacion", async (_, accion, mensaje) => {
        await expect(accion()).rejects.toThrow(mensaje);
    });

    test("actualizarCantidad: si la BD no actualiza ninguna fila → 'El producto no existe en el carrito'", async () => {
        const ItemCarrito = require("../../src/contextos/carrito/dominio/ItemCarrito");
        const Carrito = require("../../src/contextos/carrito/dominio/Carrito");
        const repositorio = {
            buscarActivoPorCliente: jest.fn().mockResolvedValue(new Carrito({ id: 3, idCliente: 5 })),
            buscarItem: jest.fn().mockResolvedValue(new ItemCarrito({ idProducto: 1, cantidad: 1 })),
            actualizarCantidadItem: jest.fn().mockResolvedValue(0),
        };

        await expect(new CarritoService(repositorio).actualizarCantidad(5, 1, 3)).rejects.toBeInstanceOf(ErrorNoEncontrado);
    });
});

describe("ProductoService.editar", () => {
    test("si los datos nuevos son inválidos borra la imagen recién subida y no actualiza", async () => {
        const repositorio = { buscarPorId: jest.fn(), actualizar: jest.fn() };
        const almacen = { eliminar: jest.fn() };

        await expect(new ProductoService(repositorio, almacen).editar(1, { nombre: "Camiseta", precio: "0" }, "/uploads/nueva.png"))
            .rejects.toBeInstanceOf(ErrorValidacion);
        expect(almacen.eliminar).toHaveBeenCalledWith("/uploads/nueva.png");
        expect(repositorio.actualizar).not.toHaveBeenCalled();
    });
});

describe("IdentidadService · casos no encontrados", () => {
    const crear = (clientes) => new IdentidadService({
        repositorioClientes: clientes, repositorioEmpleados: {}, hasheador: { comparar: jest.fn().mockResolvedValue(false) }, emisorTokens: {},
    });

    test("obtenerPerfil de un cliente que ya no existe → 404", async () => {
        await expect(crear({ buscarPorId: jest.fn().mockResolvedValue(null) }).obtenerPerfil(9)).rejects.toThrow("Usuario no encontrado");
    });

    test("abonarSaldo a un cliente que no existe → 404", async () => {
        await expect(crear({ buscarPorId: jest.fn().mockResolvedValue(null) }).abonarSaldo(9, 10)).rejects.toThrow("Cliente no encontrado");
    });

    test("login sin contraseña compara contra texto vacío y falla con credenciales", async () => {
        const Cliente = require("../../src/contextos/identidad/dominio/Cliente");
        const cliente = new Cliente({ id: 1, nombre: "Ana", apellidoPaterno: "P", telefono: "987654321", correo: "ana@gmail.com", dni: "12345678", contrasenaHash: "h" });
        const servicio = crear({ buscarPorCorreo: jest.fn().mockResolvedValue(cliente) });

        await expect(servicio.iniciarSesionCliente({ correo: "ana@gmail.com" })).rejects.toBeInstanceOf(ErrorCredenciales);
    });
});

describe("Encuesta y OpcionEncuesta · invariantes", () => {
    const opciones = () => [new OpcionEncuesta({ equipo: "A" }), new OpcionEncuesta({ equipo: "B" })];

    test("sin fechas o sin descripción → 'Faltan datos de la encuesta'", () => {
        expect(() => new Encuesta({ fechaFin: "2026-12-31", descripcion: "x", idEmpleado: 1 })).toThrow("Faltan datos de la encuesta");
        expect(() => new Encuesta({ fechaInicio: "2026-12-01", fechaFin: "2026-12-31", descripcion: "  ", idEmpleado: 1 })).toThrow("Faltan datos de la encuesta");
    });

    test("fechas que no son fechas → error claro", () => {
        expect(() => new Encuesta({ fechaInicio: "mañana", fechaFin: "2026-12-31", descripcion: "x", idEmpleado: 1, opciones: opciones() }))
            .toThrow("Las fechas de la encuesta no son válidas");
    });

    test("una opción que no es OpcionEncuesta se rechaza", () => {
        expect(() => new Encuesta({ fechaInicio: "2026-12-01", fechaFin: "2026-12-31", descripcion: "x", idEmpleado: 1, opciones: [{ equipo: "A" }] }))
            .toThrow("La opción de la encuesta no es válida");
    });

    test.each([-1, 1.5, "x"])("votos %p no válidos", (votos) => {
        expect(() => new OpcionEncuesta({ equipo: "A", votos })).toThrow(ErrorValidacion);
    });
});

describe("CorreoElectronico", () => {
    test("equals compara por valor normalizado y solo con otro CorreoElectronico", () => {
        const correo = new CorreoElectronico("Ana@Gmail.com");
        expect(correo.equals(new CorreoElectronico("ana@gmail.com"))).toBe(true);
        expect(correo.equals("ana@gmail.com")).toBe(false);
    });

    test("null/undefined se tratan como vacío (inválido al crear, vacío al leer de la BD)", () => {
        expect(() => new CorreoElectronico(undefined)).toThrow(ErrorValidacion);
        expect(CorreoElectronico.desdePersistencia(null).valor).toBe("");
    });
});

describe("TokenHmac", () => {
    test("un token bien firmado pero con carga que no es JSON se rechaza", () => {
        const secreto = "s".repeat(40);
        const cabecera = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
        const carga = Buffer.from("esto no es json").toString("base64url");
        const firma = crypto.createHmac("sha256", secreto).update(`${cabecera}.${carga}`).digest("base64url");

        expect(() => new TokenHmac({ secreto }).verificar(`${cabecera}.${carga}.${firma}`)).toThrow("Token inválido o expirado");
    });
});

describe("Pedido", () => {
    test("acepta pagos ya construidos y los devuelve como copia", () => {
        const pago = new Pago({ metodoPago: "paypal", monto: 10, fecha: "2026-12-09" });
        const pedido = new Pedido({ id: 1, idCarrito: 3, idCliente: 8, total: 100, pagos: [pago] });

        expect(pedido.pagos[0]).toBe(pago);
        pedido.pagos.push(pago);
        expect(pedido.pagos).toHaveLength(1);
    });
});
