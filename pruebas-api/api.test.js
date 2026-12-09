const { describe, test, before } = require("node:test");
const assert = require("node:assert/strict");

const URL_API = process.env.URL_API || "http://localhost:3001";
const LIMITE_MS = Number(process.env.LIMITE_MS || 1000);

const CLIENTE = { correo: "cliente@gmail.com", password: "Cliente123" };
const EMPLEADO = { correo: "admin@bichomania.com", password: "Admin1234" };
const ID_PRODUCTO = 1;
const PRECIO = 199.9;

async function pedir(metodo, ruta, { token, cuerpo, esperado = 200 } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cuerpo !== undefined) headers["Content-Type"] = "application/json";

  const inicio = performance.now();
  const respuesta = await fetch(URL_API + ruta, { method: metodo, headers, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  const texto = await respuesta.text();
  const ms = performance.now() - inicio;

  let datos = texto;
  try { datos = JSON.parse(texto); } catch {}

  const aceptados = [].concat(esperado);
  assert.ok(aceptados.includes(respuesta.status), `${metodo} ${ruta}: se esperaba ${aceptados.join(" o ")} y llegó ${respuesta.status} → ${texto.slice(0, 200)}`);
  assert.ok(ms < LIMITE_MS, `${metodo} ${ruta}: tardó ${ms.toFixed(0)} ms (máximo ${LIMITE_MS} ms)`);
  return { datos, ms, cabeceras: respuesta.headers };
}

const iniciarSesion = async (tipo, credenciales) => (await pedir("POST", `/login/${tipo}`, { cuerpo: credenciales })).datos.token;
const totalDe = (datos) => Number(datos?.total ?? datos?.[0]?.total ?? datos);

let tokenCliente;
let tokenEmpleado;

before(async () => {
  tokenCliente = await iniciarSesion("user", CLIENTE);
  tokenEmpleado = await iniciarSesion("employee", EMPLEADO);
});

describe("API-01 · Servidor", () => {
  test("GET / responde 200", async () => {
    const { datos } = await pedir("GET", "/");
    assert.equal(datos, "Servidor funcionando.");
  });

  test("las respuestas llevan cabeceras de seguridad", async () => {
    const { cabeceras } = await pedir("GET", "/productos");
    assert.equal(cabeceras.get("x-content-type-options"), "nosniff");
  });

  test("una ruta privada sin token → 401 (todo lo que no es público pide sesión)", async () => {
    const { datos } = await pedir("GET", "/no-existe", { esperado: 401 });
    assert.equal(datos.error, "Token requerido");
  });

  test("una ruta que no existe, con sesión → 404", async () => {
    await pedir("GET", "/no-existe", { token: tokenEmpleado, esperado: 404 });
  });
});

describe("API-02 · Identidad", () => {
  test("login de cliente devuelve un token JWT", async () => {
    const { datos } = await pedir("POST", "/login/user", { cuerpo: CLIENTE });
    assert.equal(datos.token.split(".").length, 3);
  });

  test("login con contraseña incorrecta → 401", async () => {
    await pedir("POST", "/login/user", { cuerpo: { ...CLIENTE, password: "Incorrecta1" }, esperado: 401 });
  });

  test("login de empleado con correo inexistente → 404", async () => {
    await pedir("POST", "/login/employee", { cuerpo: { correo: "nadie@bichomania.com", password: "Admin1234" }, esperado: 404 });
  });

  test("registro con datos inválidos → 400", async () => {
    await pedir("POST", "/registrar", { cuerpo: { correo_electronico: "malo@hotmail.com" }, esperado: 400 });
  });

  test("perfil sin sesión → 401", async () => {
    await pedir("GET", "/profile", { esperado: 401 });
  });

  test("perfil con sesión devuelve los datos del cliente", async () => {
    const { datos } = await pedir("GET", "/profile", { token: tokenCliente });
    assert.equal(datos.correo_electronico, CLIENTE.correo);
    assert.equal(datos.contrasena, undefined, "el perfil nunca debe incluir la contraseña");
  });

  test("un cliente no puede listar clientes → 403", async () => {
    await pedir("GET", "/clientes", { token: tokenCliente, esperado: 403 });
  });

  test("el empleado lista clientes", async () => {
    const { datos } = await pedir("GET", "/clientes", { token: tokenEmpleado });
    assert.ok(datos.some((c) => c.correo_electronico === CLIENTE.correo));
  });
});

describe("API-03 · Catálogo", () => {
  test("GET /productos lista la camiseta demo con su precio", async () => {
    const { datos } = await pedir("GET", "/productos");
    const lista = Array.isArray(datos) ? datos : datos.productos;
    const camiseta = lista.find((p) => Number(p.id_producto) === ID_PRODUCTO);
    assert.ok(camiseta, "la camiseta demo no aparece en el catálogo");
    assert.equal(Number(camiseta.precio), PRECIO);
  });

  test("GET /producto/:id devuelve el detalle", async () => {
    const { datos } = await pedir("GET", `/producto/${ID_PRODUCTO}`);
    assert.equal(datos.nombre_producto, "Camiseta Alianza Lima 2026");
    assert.equal(Number(datos.precio), PRECIO);
  });

  test("GET /producto/:id inexistente → 404", async () => {
    await pedir("GET", "/producto/99999", { esperado: 404 });
  });

  test("GET /listas trae las 4 clasificaciones", async () => {
    const { datos } = await pedir("GET", "/listas");
    assert.deepEqual(Object.keys(datos).sort(), ["categorias", "competencias", "equipos", "marcas"]);
    assert.ok(datos.categorias.length >= 3);
  });

  test("un cliente no puede crear clasificaciones → 403", async () => {
    await pedir("POST", "/competencias", { token: tokenCliente, cuerpo: { nombre: "Copa Pirata" }, esperado: 403 });
  });

  test("el empleado crea y elimina una competencia", async () => {
    const { datos } = await pedir("POST", "/competencias", { token: tokenEmpleado, cuerpo: { nombre: `Copa API ${Date.now()}` } });
    assert.ok(datos.id, "la respuesta debe traer el id creado");
    await pedir("DELETE", `/competencias/${datos.id}`, { token: tokenEmpleado });
  });
});

describe("API-04 · Carrito (valores de negocio)", () => {
  test("carrito sin sesión → 401", async () => {
    await pedir("GET", "/carrito", { esperado: 401 });
  });

  test("agregar, cambiar cantidad y calcular el total correcto", async () => {
    await pedir("DELETE", "/carrito/vaciar", { token: tokenCliente, esperado: [200, 404] });

    await pedir("POST", "/carrito/agregar", { token: tokenCliente, cuerpo: { id_producto: ID_PRODUCTO, cantidad: 2 } });
    let total = totalDe((await pedir("GET", "/carrito/total", { token: tokenCliente })).datos);
    assert.equal(total, 399.8, "2 × 199.90 = 399.80");

    await pedir("PUT", "/carrito/actualizar", { token: tokenCliente, cuerpo: { id_producto: ID_PRODUCTO, cantidad: 3 } });
    total = totalDe((await pedir("GET", "/carrito/total", { token: tokenCliente })).datos);
    assert.equal(total, 599.7, "3 × 199.90 = 599.70");
  });

  test("una cantidad negativa se rechaza → 400", async () => {
    await pedir("PUT", "/carrito/actualizar", { token: tokenCliente, cuerpo: { id_producto: ID_PRODUCTO, cantidad: -1 }, esperado: 400 });
  });

  test("vaciar deja el carrito sin productos", async () => {
    await pedir("DELETE", "/carrito/vaciar", { token: tokenCliente });
    const { datos } = await pedir("GET", "/carrito", { token: tokenCliente });
    assert.deepEqual(datos.productos, []);
  });
});

describe("API-05 · Ubicaciones", () => {
  test("GET /paises incluye Perú y sus ciudades incluyen Lima", async () => {
    const { datos: paises } = await pedir("GET", "/paises");
    const peru = paises.find((p) => p.nombre === "Perú");
    assert.ok(peru);
    const { datos: ciudades } = await pedir("GET", `/ciudades?id_pais=${peru.id_pais}`);
    assert.ok(ciudades.some((c) => c.nombre === "Lima"));
  });
});

describe("API-06 · Reseñas", () => {
  test("crear, ver y eliminar mi reseña", async () => {
    const { datos } = await pedir("POST", "/resenas", { token: tokenCliente, cuerpo: { calificacion: "Excelente calidad", puntuacion: 5, id_producto: ID_PRODUCTO } });
    const idResena = datos.id ?? datos.id_resena;
    assert.ok(idResena, "la respuesta debe traer el id de la reseña");

    const { datos: lista } = await pedir("GET", `/resenas/${ID_PRODUCTO}`);
    assert.ok(lista.some((r) => r.calificacion === "Excelente calidad" && Number(r.puntuacion) === 5));

    await pedir("DELETE", `/resenas/${idResena}`, { token: tokenCliente });
  });

  test("una puntuación fuera de rango → 400", async () => {
    await pedir("POST", "/resenas", { token: tokenCliente, cuerpo: { calificacion: "x", puntuacion: 9, id_producto: ID_PRODUCTO }, esperado: 400 });
  });

  test("eliminar una reseña que no existe → 404", async () => {
    await pedir("DELETE", "/resenas/99999", { token: tokenCliente, esperado: 404 });
  });
});

describe("API-07 · Encuestas", () => {
  test("GET /encuestas-activas responde una lista", async () => {
    const { datos } = await pedir("GET", "/encuestas-activas", { token: tokenCliente });
    assert.ok(Array.isArray(datos));
  });
});
