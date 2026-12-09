// Conexión MySQL falsa para probar repositorios sin base de datos:
// cada llamada a query/execute devuelve la siguiente respuesta de la lista.
const conexionFalsa = (...respuestas) => {
    const llamar = jest.fn();
    respuestas.forEach((r) => llamar.mockResolvedValueOnce(r));
    return { query: llamar, execute: llamar, llamadas: () => llamar.mock.calls };
};

// Pool con transacciones (getConnection → beginTransaction/commit/rollback/release)
const poolConTransaccion = (...respuestas) => {
    const tx = { ...conexionFalsa(...respuestas), beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn() };
    return { tx, pool: { getConnection: jest.fn().mockResolvedValue(tx), query: tx.query, execute: tx.execute } };
};

const sql = (texto) => texto.replace(/\s+/g, " ").trim();

module.exports = { conexionFalsa, poolConTransaccion, sql };
