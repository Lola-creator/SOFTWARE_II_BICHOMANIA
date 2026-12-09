const mysql = require("mysql2");

const LIMITE_POR_DEFECTO = 10;

const limiteDePool = (valor) => {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : LIMITE_POR_DEFECTO;
};

const opcionesPool = (entorno = process.env) => {
  const limite = limiteDePool(entorno.DB_POOL_MAX);
  return {
    host: entorno.DB_HOST,
    user: entorno.DB_USER,
    password: entorno.DB_PASSWORD,
    database: entorno.DB_NAME,
    port: Number(entorno.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: limite,
    maxIdle: limite,
    idleTimeout: 10000,
    queueLimit: 0,
    ssl: entorno.DB_SSL !== "false" ? { rejectUnauthorized: false } : undefined,
  };
};

const crearPoolMySQL = (entorno = process.env) =>
  mysql.createPool(opcionesPool(entorno)).promise();

module.exports = { crearPoolMySQL, opcionesPool };
