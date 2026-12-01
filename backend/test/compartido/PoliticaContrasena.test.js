// TEST-B01 · Política de contraseñas. Responsable: lola-creator
const { validarContrasenaNueva } = require("../../src/contextos/identidad/dominio/PoliticaContrasena");

const MENSAJE = "La contraseña debe tener entre 8 y 12 caracteres y al menos una mayúscula";

describe("validarContrasenaNueva", () => {
    test.each(["Segura12", "ABCDEFGH", "Aa345678901z"])("%p es válida", (clave) => {
        expect(() => validarContrasenaNueva(clave)).not.toThrow();
    });

    test.each([
        ["muy corta", "Corta1"],
        ["muy larga (13)", "Aaaaaaaaaaaaa"],
        ["sin mayúscula", "minuscula1"],
        ["no es texto", 12345678],
        ["vacía", ""],
    ])("%s → error", (_, clave) => {
        expect(() => validarContrasenaNueva(clave)).toThrow(MENSAJE);
    });
});
