const UbicacionService = require("../../src/contextos/ubicaciones/aplicacion/UbicacionService");
const { Pais, Ciudad, Direccion } = require("../../src/contextos/ubicaciones/dominio/Ubicaciones");
const { ErrorValidacion, ErrorNoEncontrado } = require("../../src/compartido/dominio/errores");

const DIRECCION = { distrito: "Miraflores", calle: "Av. Larco 123", referencia: "Parque", codigo_postal: "15074", id_cliente: 3, id_ciudad: 1 };

describe("Entidades de ubicación", () => {
    test("País y ciudad exigen nombre", () => {
        expect(() => new Pais({ nombre: " " })).toThrow("El nombre del país es obligatorio");
        expect(() => new Ciudad({ nombre: "Lima" })).toThrow("Nombre e id_pais son obligatorios");
        expect(new Ciudad({ nombre: " Lima ", idPais: 1 }).nombre).toBe("Lima");
    });

    test.each(["distrito", "calle", "referencia", "codigoPostal", "idCliente", "idCiudad"])("dirección sin %s", (campo) => {
        const datos = { distrito: "Miraflores", calle: "Larco", referencia: "Parque", codigoPostal: "15074", idCliente: 3, idCiudad: 1 };
        expect(() => new Direccion({ ...datos, [campo]: "" })).toThrow("Faltan datos para agregar dirección");
    });

    test("dirección con id de ciudad inválido", () => {
        expect(() => new Direccion({ distrito: "M", calle: "C", referencia: "R", codigoPostal: "1", idCliente: 3, idCiudad: "x" }))
            .toThrow(ErrorValidacion);
    });
});

describe("UbicacionService", () => {
    let repositorio, servicio;

    beforeEach(() => {
        repositorio = {
            listarPaises: jest.fn().mockResolvedValue([{ id_pais: 1, nombre: "Perú" }]),
            guardarPais: jest.fn().mockResolvedValue(2),
            listarCiudades: jest.fn().mockResolvedValue([]),
            guardarCiudad: jest.fn().mockResolvedValue(5),
            listarDirecciones: jest.fn().mockResolvedValue([]),
            guardarDireccion: jest.fn().mockResolvedValue(8),
        };
        servicio = new UbicacionService(repositorio);
    });

    test("agregarDireccion guarda una Direccion y devuelve su id", async () => {
        const respuesta = await servicio.agregarDireccion(DIRECCION);

        expect(respuesta).toEqual({ mensaje: "Dirección registrada correctamente", id_direccion: 8 });
        expect(repositorio.guardarDireccion.mock.calls[0][0]).toBeInstanceOf(Direccion);
    });

    test("agregarDireccion incompleta no llega al repositorio", async () => {
        await expect(servicio.agregarDireccion({ ...DIRECCION, calle: "" })).rejects.toBeInstanceOf(ErrorValidacion);
        expect(repositorio.guardarDireccion).not.toHaveBeenCalled();
    });

    test("listarCiudades exige país", () => {
        expect(() => servicio.listarCiudades(undefined)).toThrow("Falta el id_pais");
    });

    test("listarDirecciones exige cliente", () => {
        expect(() => servicio.listarDirecciones(null)).toThrow("Falta id_cliente");
    });

    test("actualizarPais inexistente → ErrorNoEncontrado", async () => {
        repositorio.guardarPais.mockResolvedValue(0);
        await expect(servicio.actualizarPais(99, { nombre: "Chile" })).rejects.toBeInstanceOf(ErrorNoEncontrado);
    });

    test("agregarCiudad devuelve el id creado", async () => {
        expect(await servicio.agregarCiudad({ nombre: "Arequipa", id_pais: 1 }))
            .toEqual({ message: "Ciudad insertada correctamente", id_ciudad: 5 });
    });
});
