const ORIGEN_LOCAL = "http://localhost:3000";

function crearOpcionesCors(env = process.env) {
    const permitidos = new Set(
        (env.CORS_ORIGINS || ORIGEN_LOCAL)
            .split(",")
            .map((origen) => origen.trim())
            .filter(Boolean)
    );

    return {
        origin(origen, callback) {
            if (!origen) return callback(null, true);
            callback(null, permitidos.has(origen));
        },
    };
}

module.exports = { crearOpcionesCors };