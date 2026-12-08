const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const RAIZ = path.join(__dirname, "..");
const REPORTES = path.join(__dirname, "reportes");
const NIVELES = ["info", "low", "moderate", "high", "critical"];

function auditar(proyecto) {
  const r = spawnSync("npm", ["audit", "--omit=dev", "--json"], {
    cwd: path.join(RAIZ, proyecto), encoding: "utf8", shell: process.platform === "win32", maxBuffer: 50 * 1024 * 1024,
  });
  let datos;
  try { datos = JSON.parse(r.stdout); } catch { throw new Error(`npm audit en ${proyecto} no devolvió JSON: ${r.stderr || r.stdout}`); }
  if (datos.error) throw new Error(`npm audit en ${proyecto}: ${datos.error.summary || JSON.stringify(datos.error)}`);
  fs.writeFileSync(path.join(REPORTES, `npm-audit-${proyecto}.json`), JSON.stringify(datos, null, 2));
  return { proyecto, ...datos.metadata.vulnerabilities, paquetes: Object.keys(datos.vulnerabilities || {}) };
}

function resumen(resultados) {
  console.log("Proyecto".padEnd(10), ...NIVELES.map((n) => n.padStart(9)));
  for (const r of resultados) console.log(r.proyecto.padEnd(10), ...NIVELES.map((n) => String(r[n] || 0).padStart(9)));
  const graves = resultados.filter((r) => (r.high || 0) + (r.critical || 0) > 0);
  for (const r of graves) console.log(`\n${r.proyecto}: revisar ${r.paquetes.join(", ")} (detalle en reportes/npm-audit-${r.proyecto}.json; probar "npm audit fix")`);
  return graves.length ? 1 : 0;
}

if (require.main === module) {
  fs.mkdirSync(REPORTES, { recursive: true });
  try { process.exitCode = resumen(["backend", "frontend"].map(auditar)); }
  catch (e) { console.error("ERROR:", e.message); process.exitCode = 2; }
}

module.exports = { resumen };
