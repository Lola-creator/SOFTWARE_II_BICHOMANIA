const POLITICA_CONTENIDO = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

const esArchivoSubido = (req) => req.path.startsWith("/uploads/");

const cabecerasSeguridad = () => (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Content-Security-Policy-Report-Only", POLITICA_CONTENIDO);
    if (!esArchivoSubido(req)) res.setHeader("Cache-Control", "no-store");
    next();
};

module.exports = { cabecerasSeguridad };
