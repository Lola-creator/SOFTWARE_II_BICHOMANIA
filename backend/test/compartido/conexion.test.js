const {
  opcionesPool,
} = require("../../src/compartido/infraestructura/mysql/conexion");

describe("opcionesPool", () => {
  test("usa 10 conexiones por defecto", () => {
    expect(opcionesPool({}).connectionLimit).toBe(10);
  });

  test("respeta DB_POOL_MAX", () => {
    expect(opcionesPool({ DB_POOL_MAX: "25" }).connectionLimit).toBe(25);
  });

  test.each(["abc", "0", "-3", "2.5"])(
    "ignora DB_POOL_MAX inválido (%s)",
    (valor) => {
      expect(opcionesPool({ DB_POOL_MAX: valor }).connectionLimit).toBe(10);
    },
  );

  test("mantiene abiertas tantas conexiones libres como el límite", () => {
    expect(opcionesPool({ DB_POOL_MAX: "8" }).maxIdle).toBe(8);
  });
});
