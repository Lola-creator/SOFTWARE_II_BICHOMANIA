#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const COLUMNAS_REQUERIDAS = ["label", "elapsed", "success"];

function parsearCSV(texto) {
  const filas = [];
  let fila = [];
  let campo = "";
  let entreComillas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];

    if (entreComillas) {
      if (c === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else {
          entreComillas = false;
        }
      } else {
        campo += c;
      }
    } else if (c === '"') {
      entreComillas = true;
    } else if (c === ",") {
      fila.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = "";
    } else {
      campo += c;
    }
  }

  if (campo !== "" || fila.length > 0) {
    fila.push(campo);
    filas.push(fila);
  }

  return filas.filter((f) => !(f.length === 1 && f[0].trim() === ""));
}

function leerMuestras(texto, nombreOrigen = "jtl") {
  const filas = parsearCSV(texto.replace(/^\uFEFF/, ""));
  if (filas.length === 0) {
    throw new Error(`${nombreOrigen}: el archivo está vacío.`);
  }

  const cabecera = filas[0].map((c) => c.trim());
  const faltantes = COLUMNAS_REQUERIDAS.filter((c) => !cabecera.includes(c));
  if (faltantes.length > 0) {
    throw new Error(
      `${nombreOrigen}: falta la columna "${faltantes.join('", "')}" en la cabecera ` +
        `(columnas encontradas: ${cabecera.join(", ")}).`,
    );
  }

  const idx = Object.fromEntries(
    COLUMNAS_REQUERIDAS.map((c) => [c, cabecera.indexOf(c)]),
  );
  const muestras = [];

  for (let n = 1; n < filas.length; n++) {
    const f = filas[n];
    const elapsed = Number(f[idx.elapsed]);
    if (!Number.isFinite(elapsed)) {
      throw new Error(
        `${nombreOrigen}: fila ${n + 1} con "elapsed" no numérico: "${f[idx.elapsed]}".`,
      );
    }
    muestras.push({
      label: (f[idx.label] || "").trim(),
      elapsed,
      success: String(f[idx.success]).trim().toLowerCase() === "true",
    });
  }

  if (muestras.length === 0) {
    throw new Error(`${nombreOrigen}: no contiene muestras (solo cabecera).`);
  }
  return muestras;
}

function percentil(valores, p) {
  if (valores.length === 0) return 0;
  const orden = [...valores].sort((a, b) => a - b);
  const rango = Math.ceil((p / 100) * orden.length);
  return orden[Math.max(0, rango - 1)];
}

function estadisticas(muestras) {
  const tiempos = muestras.map((m) => m.elapsed);
  const errores = muestras.filter((m) => !m.success).length;
  return {
    muestras: muestras.length,
    promedioMs: tiempos.reduce((a, b) => a + b, 0) / tiempos.length,
    p95Ms: percentil(tiempos, 95),
    errorPct: (100 * errores) / muestras.length,
  };
}

function agruparPorLabel(muestras) {
  const grupos = new Map();
  for (const m of muestras) {
    if (!grupos.has(m.label)) grupos.set(m.label, []);
    grupos.get(m.label).push(m);
  }
  return grupos;
}

function resolverUmbral(label, config) {
  const global = config.global || {};
  const endpoints = config.endpoints || {};
  const minuscula = label.toLowerCase();

  let mejorClave = null;
  for (const clave of Object.keys(endpoints)) {
    if (minuscula.includes(clave.toLowerCase())) {
      if (mejorClave === null || clave.length > mejorClave.length)
        mejorClave = clave;
    }
  }

  const propio = mejorClave ? endpoints[mejorClave] : {};
  return {
    origen: mejorClave || "global",
    p95Ms: propio.p95Ms ?? global.p95Ms,
    maxErrorPct: propio.maxErrorPct ?? global.maxErrorPct,
  };
}

function evaluar(stats, umbral) {
  const violaciones = [];
  if (umbral.p95Ms !== undefined && stats.p95Ms > umbral.p95Ms) {
    violaciones.push(`p95 ${stats.p95Ms} ms > ${umbral.p95Ms} ms`);
  }
  if (umbral.maxErrorPct !== undefined && stats.errorPct > umbral.maxErrorPct) {
    violaciones.push(
      `errores ${stats.errorPct.toFixed(2)} % > ${umbral.maxErrorPct} %`,
    );
  }
  return violaciones;
}

function analizar(muestras, config) {
  const filas = [];
  for (const [label, grupo] of agruparPorLabel(muestras)) {
    const stats = estadisticas(grupo);
    const umbral = resolverUmbral(label, config);
    filas.push({ label, stats, umbral, violaciones: evaluar(stats, umbral) });
  }
  filas.sort((a, b) => a.label.localeCompare(b.label));

  const statsTotal = estadisticas(muestras);
  const umbralTotal = {
    origen: "global",
    maxErrorPct: (config.global || {}).maxErrorPct,
  };
  const total = {
    label: "TOTAL",
    stats: statsTotal,
    umbral: umbralTotal,
    violaciones: evaluar(statsTotal, umbralTotal),
  };

  const ok =
    filas.every((f) => f.violaciones.length === 0) &&
    total.violaciones.length === 0;
  return { filas, total, ok };
}

function formatearTabla(resultado) {
  const encabezado = [
    "Endpoint",
    "Muestras",
    "Prom (ms)",
    "p95 (ms)",
    "Umbral p95",
    "% Error",
    "Estado",
  ];
  const lineas = [...resultado.filas, resultado.total].map((f) => [
    f.label,
    String(f.stats.muestras),
    f.stats.promedioMs.toFixed(0),
    String(f.stats.p95Ms),
    f.umbral.p95Ms !== undefined ? `${f.umbral.p95Ms}` : "-",
    f.stats.errorPct.toFixed(2),
    f.violaciones.length === 0 ? "OK" : "FALLA: " + f.violaciones.join("; "),
  ]);

  const anchos = encabezado.map((h, i) =>
    Math.max(h.length, ...lineas.map((l) => l[i].length)),
  );
  const fmt = (cols) => cols.map((c, i) => c.padEnd(anchos[i])).join(" | ");
  const separador = anchos.map((a) => "-".repeat(a)).join("-+-");

  return [
    fmt(encabezado),
    separador,
    ...lineas.slice(0, -1).map(fmt),
    separador,
    fmt(lineas[lineas.length - 1]),
  ].join("\n");
}

function listarJtl(entradas) {
  const archivos = [];
  for (const entrada of entradas) {
    if (!fs.existsSync(entrada)) {
      throw new Error(`No existe: ${entrada}`);
    }
    if (fs.statSync(entrada).isDirectory()) {
      for (const nombre of fs.readdirSync(entrada).sort()) {
        if (nombre.toLowerCase().endsWith(".jtl"))
          archivos.push(path.join(entrada, nombre));
      }
    } else {
      archivos.push(entrada);
    }
  }
  if (archivos.length === 0) {
    throw new Error("No se encontró ningún archivo .jtl para verificar.");
  }
  return archivos;
}

function main(argv) {
  let rutaUmbrales = path.join(__dirname, "umbrales.json");
  const entradas = [];

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--umbrales") {
      rutaUmbrales = argv[++i];
    } else if (argv[i].toLowerCase().endsWith(".json")) {
      rutaUmbrales = argv[i];
    } else {
      entradas.push(argv[i]);
    }
  }
  if (entradas.length === 0) entradas.push("resultados");

  const config = JSON.parse(fs.readFileSync(rutaUmbrales, "utf8"));
  let todoOk = true;

  for (const archivo of listarJtl(entradas)) {
    const muestras = leerMuestras(fs.readFileSync(archivo, "utf8"), archivo);
    const resultado = analizar(muestras, config);
    console.log(`\n=== ${archivo} ===`);
    console.log(formatearTabla(resultado));
    if (!resultado.ok) todoOk = false;
  }

  console.log(
    todoOk
      ? "\nResultado: todos los endpoints dentro de umbral."
      : "\nResultado: hay endpoints fuera de umbral.",
  );
  return todoOk ? 0 : 1;
}

if (require.main === module) {
  try {
    process.exit(main(process.argv.slice(2)));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}

module.exports = {
  parsearCSV,
  leerMuestras,
  percentil,
  estadisticas,
  resolverUmbral,
  evaluar,
  analizar,
  formatearTabla,
};
