// TEST-B04 · Entidad Producto. Responsable: paoloavalos
const Producto = require("../../src/contextos/catalogo/dominio/Producto");
const { ErrorValidacion } = require("../../src/compartido/dominio/errores");

const crear = (cambios = {}) => new Producto({ nombre: "Camiseta Alianza", precio: 199.9, idCategoria: 1, ...cambios });

describe("Producto", () => {
    test("se crea con nombre limpio y precio numérico", () => {
        // Act
        const producto = crear({ nombre: "  Camiseta Alianza  ", precio: "199.90" });
        // Assert
        expect(producto.nombre).toBe("Camiseta Alianza");
        expect(producto.precio).toBe(199.9);
    });

    test.each([undefined, "", "   "])("nombre %p es inválido", (nombre) => {
        expect(() => crear({ nombre })).toThrow("El nombre del producto es obligatorio");
    });

    test.each([undefined, null, "", "abc", 0, -5])("precio %p es inválido", (precio) => {
        expect(() => crear({ precio })).toThrow(ErrorValidacion);
    });

    test("cambiarPrecio valida igual que al crear", () => {
        const producto = crear();
        producto.cambiarPrecio("250");
        expect(producto.precio).toBe(250);
        expect(() => producto.cambiarPrecio(0)).toThrow("El precio debe ser un número mayor a 0");
    });

    test("cambiarNombre recorta espacios y no acepta vacío", () => {
        const producto = crear();
        producto.cambiarNombre("  Short Nike ");
        expect(producto.nombre).toBe("Short Nike");
        expect(() => producto.cambiarNombre(" ")).toThrow(ErrorValidacion);
    });

    test("aplicarDescuento redondea a 2 decimales", () => {
        const producto = crear({ precio: 199.9 });
        producto.aplicarDescuento(10);
        expect(producto.precio).toBe(179.91);
    });

    test.each([0, 100, -1, "x"])("descuento %p fuera de rango", (porcentaje) => {
        expect(() => crear().aplicarDescuento(porcentaje)).toThrow("El descuento debe estar entre 0 y 100");
    });

    test("imagen: asignar, consultar y rechazar ruta vacía", () => {
        const producto = crear();
        expect(producto.tieneImagen()).toBe(false);
        producto.asignarImagen("/uploads/a.png");
        expect(producto.tieneImagen()).toBe(true);
        expect(() => producto.asignarImagen("")).toThrow("La ruta de la imagen es obligatoria");
    });

    test("perteneceACategoria compara el id", () => {
        expect(crear({ idCategoria: 3 }).perteneceACategoria(3)).toBe(true);
        expect(crear({ idCategoria: 3 }).perteneceACategoria(1)).toBe(false);
    });
});
