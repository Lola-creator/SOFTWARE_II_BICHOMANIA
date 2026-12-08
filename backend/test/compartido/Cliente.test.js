// TEST-B01 · Entidad Cliente. Responsable: lola-creator
const Cliente = require("../../src/contextos/identidad/dominio/Cliente");
const { ErrorValidacion } = require("../../src/compartido/dominio/errores");

const DATOS = { nombre: " Ana ", apellidoPaterno: "Pérez", telefono: "987654321", correo: "ana@gmail.com", dni: "12345678", contrasenaHash: "hash" };

describe("Cliente.registrar", () => {
    test("crea un cliente válido con saldo 0", () => {
        const cliente = Cliente.registrar(DATOS);

        expect(cliente.nombre).toBe("Ana");
        expect(cliente.correo.valor).toBe("ana@gmail.com");
        expect(cliente.saldo).toBe(0);
    });

    test.each(["1234567", "123456789", "1234567a", "", undefined])("DNI %p inválido", (dni) => {
        expect(() => Cliente.registrar({ ...DATOS, dni })).toThrow("El DNI debe tener exactamente 8 números");
    });

    test.each(["98765432", "9876543210", "98765432x", null])("teléfono %p inválido", (telefono) => {
        expect(() => Cliente.registrar({ ...DATOS, telefono })).toThrow("El teléfono debe tener exactamente 9 números");
    });

    test.each([["nombre", "El nombre es obligatorio"], ["apellidoPaterno", "El apellido paterno es obligatorio"]])(
        "%s vacío es obligatorio", (campo, mensaje) => {
            expect(() => Cliente.registrar({ ...DATOS, [campo]: "  " })).toThrow(mensaje);
        });

    test("correo con formato inválido", () => {
        expect(() => Cliente.registrar({ ...DATOS, correo: "sin-arroba" })).toThrow(ErrorValidacion);
    });
});

describe("Cliente", () => {
    test("abonarSaldo suma y redondea a 2 decimales", () => {
        const cliente = Cliente.registrar(DATOS);
        cliente.abonarSaldo(10.005);
        cliente.abonarSaldo("5.10");
        expect(cliente.saldo).toBe(15.11);
    });

    test.each([-1, "abc", Infinity])("abonar %p no es válido", (monto) => {
        expect(() => Cliente.registrar(DATOS).abonarSaldo(monto)).toThrow("El monto a abonar no es válido");
    });

    test("sesion() expone solo datos públicos y el rol", () => {
        const cliente = new Cliente({ ...DATOS, id: 4, correo: "ana@gmail.com" });
        const sesion = cliente.sesion();

        expect(sesion).toEqual({ id: 4, nombre: " Ana ", correo: "ana@gmail.com", rol: "cliente" });
        expect(sesion).not.toHaveProperty("contrasenaHash");
    });
});
