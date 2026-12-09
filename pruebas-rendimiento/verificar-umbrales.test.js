"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  parsearCSV,
  leerMuestras,
  percentil,
  resolverUmbral,
  analizar,
} = require("./verificar-umbrales");

const CONFIG = {
  global: { p95Ms: 1000, maxErrorPct: 1 },
  endpoints: {
    login: { p95Ms: 2000 },
    catalogo: { p95Ms: 500 },
  },
};

test("parsearCSV respeta comas y comillas escapadas dentro de un campo", () => {
  const filas = parsearCSV('a,b,c\n1,"x,y",3\n4,"di ""hola""",6\n');

  assert.deepEqual(filas[0], ["a", "b", "c"]);
  assert.deepEqual(filas[1], ["1", "x,y", "3"]);
  assert.deepEqual(filas[2], ["4", 'di "hola"', "6"]);
});

test("leerMuestras busca las columnas por nombre, no por posición", () => {
  const csv = [
    "success,responseCode,label,elapsed,timeStamp",
    'true,200,"GET /catalogo?a=1,2",120,1',
    "false,500,POST /login,2500,2",
  ].join("\n");

  const muestras = leerMuestras(csv, "prueba.jtl");

  assert.equal(muestras.length, 2);
  assert.deepEqual(muestras[0], {
    label: "GET /catalogo?a=1,2",
    elapsed: 120,
    success: true,
  });
  assert.deepEqual(muestras[1], {
    label: "POST /login",
    elapsed: 2500,
    success: false,
  });
});

test("percentil 95 usa el rango más cercano (ceil(0.95 * n) - 1)", () => {
  const dosMil = Array.from({ length: 20 }, (_, i) => (i + 1) * 10); // 10, 20, ..., 200

  assert.equal(percentil(dosMil, 95), 190);
  assert.equal(percentil([...dosMil].reverse(), 95), 190);
  assert.equal(percentil([700], 95), 700);
});

test("un endpoint con umbral propio usa ese umbral y no el global", () => {
  // login: 1500 ms > global (1000) pero <= su umbral propio (2000)
  const muestras = [
    { label: "POST /auth/Login", elapsed: 1500, success: true },
  ];
  const resultado = analizar(muestras, CONFIG);

  assert.equal(resolverUmbral("POST /auth/Login", CONFIG).origen, "login");
  assert.equal(resultado.filas[0].umbral.p95Ms, 2000);
  assert.equal(resultado.filas[0].violaciones.length, 0);
  assert.equal(resultado.ok, true);
});

test("un endpoint sin umbral propio usa el global y falla si se pasa", () => {
  const muestras = [{ label: "GET /productos", elapsed: 1500, success: true }];
  const resultado = analizar(muestras, CONFIG);

  assert.equal(resolverUmbral("GET /productos", CONFIG).origen, "global");
  assert.equal(resultado.filas[0].umbral.p95Ms, 1000);
  assert.equal(resultado.filas[0].violaciones.length, 1);
  assert.match(resultado.filas[0].violaciones[0], /p95 1500 ms > 1000 ms/);
  assert.equal(resultado.ok, false);
});

test("leerMuestras lanza un error claro si falta una columna requerida", () => {
  const csv = "timeStamp,elapsed,label\n1,100,GET /productos\n";

  assert.throws(
    () => leerMuestras(csv, "resultados/roto.jtl"),
    (err) => {
      assert.match(err.message, /resultados\/roto\.jtl/);
      assert.match(err.message, /falta la columna "success"/);
      return true;
    },
  );
});

test("las claves de umbrales.json coinciden con los nombres del .jmx", () => {
  const config = require("./umbrales.json");
  assert.equal(resolverUmbral("POST /registrar", config).p95Ms, 2000);
  assert.equal(resolverUmbral("POST /login/user", config).p95Ms, 2000);
  assert.equal(resolverUmbral("GET /productos", config).p95Ms, 500);
  assert.equal(resolverUmbral("GET /producto/:id", config).p95Ms, 300);
  assert.equal(resolverUmbral("GET /carrito", config).p95Ms, 1000);
});
