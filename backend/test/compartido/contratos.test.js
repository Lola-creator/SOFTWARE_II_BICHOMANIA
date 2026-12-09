// COV · Los puertos (contratos) del dominio: cada método sin implementar avisa con un error claro.
// Si alguien crea un adaptador nuevo y olvida un método, el error dice cuál falta.
const RepositorioCarrito = require("../../src/contextos/carrito/dominio/RepositorioCarrito");
const RepositorioProducto = require("../../src/contextos/catalogo/dominio/RepositorioProducto");
const RepositorioClasificaciones = require("../../src/contextos/catalogo/dominio/RepositorioClasificaciones");
const RepositorioEncuesta = require("../../src/contextos/encuestas/dominio/RepositorioEncuesta");
const RepositorioResenas = require("../../src/contextos/resenas/dominio/RepositorioResenas");
const RepositorioUbicaciones = require("../../src/contextos/ubicaciones/dominio/RepositorioUbicaciones");
const puertosIdentidad = require("../../src/contextos/identidad/dominio/puertos");
const puertosPedidos = require("../../src/contextos/pedidos/dominio/puertos");

const clases = [
    RepositorioCarrito, RepositorioProducto, RepositorioClasificaciones, RepositorioEncuesta,
    RepositorioResenas, RepositorioUbicaciones, ...Object.values(puertosIdentidad), ...Object.values(puertosPedidos),
].map((c) => (typeof c === "function" ? c : Object.values(c).find((v) => typeof v === "function")));

const casos = clases.flatMap((Clase) => Object.getOwnPropertyNames(Clase.prototype)
    .filter((metodo) => metodo !== "constructor")
    .map((metodo) => [`${Clase.name}.${metodo}`, Clase, metodo]));

describe("contratos del dominio", () => {
    test("se revisan todos los puertos", () => {
        expect(casos.length).toBeGreaterThan(40);
    });

    test.each(casos)("%s exige implementación", async (_, Clase, metodo) => {
        const llamar = async () => new Clase()[metodo]();
        await expect(llamar()).rejects.toThrow(`Método no implementado: ${metodo}`);
    });
});
