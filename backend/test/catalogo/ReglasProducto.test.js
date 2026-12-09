// TEST-B04 · Reglas del formulario de producto (backend). Responsable: paoloavalos
const { validarDatosProducto, MAX_NOMBRE, PRECIO_MAX } = require("../../src/contextos/catalogo/dominio/ReglasProducto");

const NUEVO = {
    nombre: "Camiseta", precio: "100", idCategoria: 1, idCompetencia: 1, idMarca: 2, idEquipo: 1, imagen: "/uploads/a.png",
};

describe("validarDatosProducto", () => {
    test("un producto nuevo completo es válido", () => {
        expect(() => validarDatosProducto(NUEVO, { nuevo: true })).not.toThrow();
    });

    test.each(["idCategoria", "idCompetencia", "idMarca", "idEquipo", "imagen"])(
        "producto nuevo sin %s → 'Falta llenar campos obligatorios'", (campo) => {
            expect(() => validarDatosProducto({ ...NUEVO, [campo]: undefined }, { nuevo: true }))
                .toThrow("Falta llenar campos obligatorios");
        });

    test("al editar no se exigen clasificaciones ni imagen", () => {
        expect(() => validarDatosProducto({ nombre: "Camiseta", precio: 50 }, { nuevo: false })).not.toThrow();
    });

    test("nombre con solo espacios", () => {
        expect(() => validarDatosProducto({ ...NUEVO, nombre: "   " }, { nuevo: true }))
            .toThrow("El nombre no puede contener solo espacios");
    });

    test(`nombre de más de ${MAX_NOMBRE} caracteres`, () => {
        expect(() => validarDatosProducto({ ...NUEVO, nombre: "x".repeat(MAX_NOMBRE + 1) }, { nuevo: true }))
            .toThrow(`El nombre no puede superar ${MAX_NOMBRE} caracteres`);
    });

    test.each(["0", "-1", "abc"])("precio %p no es mayor que 0", (precio) => {
        expect(() => validarDatosProducto({ ...NUEVO, precio }, { nuevo: true })).toThrow("El precio debe ser mayor que 0");
    });

    test("precio sobre el máximo", () => {
        expect(() => validarDatosProducto({ ...NUEVO, precio: PRECIO_MAX + 1 }, { nuevo: true }))
            .toThrow(`El precio no puede superar ${PRECIO_MAX}`);
    });

    test("el precio máximo exacto es válido", () => {
        expect(() => validarDatosProducto({ ...NUEVO, precio: PRECIO_MAX }, { nuevo: true })).not.toThrow();
    });
});
