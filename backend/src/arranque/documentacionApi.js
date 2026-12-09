const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const yaml = require("js-yaml");
const swaggerUi = require("swagger-ui-express");

const RUTA_SPEC = path.join(__dirname, "../../docs/openapi.yaml");
const POLITICA_SWAGGER = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

const politicaSwagger = (req, res, next) => {
    res.setHeader("Content-Security-Policy-Report-Only", POLITICA_SWAGGER);
    next();
};

const leerSpec = (ruta = RUTA_SPEC) => yaml.load(fs.readFileSync(ruta, "utf8"));

const crearRutasDocumentacion = (spec = leerSpec()) => {
    const rutas = express.Router();
    rutas.get("/api-docs.json", (req, res) => res.json(spec));
    rutas.use("/api-docs", politicaSwagger, swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: "API Bichomania" }));
    return rutas;
};

module.exports = { crearRutasDocumentacion, leerSpec };
