const { rateLimit } = require("express-rate-limit");

const UN_MINUTO = 60 * 1000;
const MENSAJE_LIMITE = "Demasiados intentos de inicio de sesión. Intenta de nuevo en un minuto";

const MAXIMO_POR_DEFECTO = 5;


const maximoDesdeEntorno = (valor = process.env.LOGIN_MAX_INTENTOS) => {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero > 0 ? numero : MAXIMO_POR_DEFECTO;
};

const limitarIntentos = ({ maximo = maximoDesdeEntorno(), ventanaMs = UN_MINUTO, mensaje = MENSAJE_LIMITE } = {}) =>
    rateLimit({
        windowMs: ventanaMs,
        limit: maximo,
        message: mensaje,
        standardHeaders: "draft-8",
        legacyHeaders: false,
    });

module.exports = limitarIntentos;
module.exports.maximoDesdeEntorno = maximoDesdeEntorno;
