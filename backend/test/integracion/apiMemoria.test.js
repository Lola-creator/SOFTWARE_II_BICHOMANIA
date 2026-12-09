// COV · La API completa (app real + persistencia EN MEMORIA) de punta a punta:
// cubre rutas HTTP, servicios y repositorios en memoria con los mismos pasos que hace el frontend.
const fs = require("node:fs");
const path = require("node:path");
const { crearContenedor } = require("../../src/arranque/contenedor");
const { sembrarDatosDemo } = require("../../src/arranque/persistenciaMemoria");
const crearApp = require("../../src/arranque/app");

const PNG = Buffer.from("89504e470d0a1a0a0000000d4948445200000001000000010806000000", "hex");

describe("API en memoria (integración)", () => {
    let servidor, url, contenedor, tokenCliente, tokenEmpleado, idCliente;

    const pedir = async (metodo, ruta, { token, cuerpo, formulario } = {}) => {
        const headers = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        let body;
        if (formulario) body = formulario;
        else if (cuerpo !== undefined) { headers["Content-Type"] = "application/json"; body = JSON.stringify(cuerpo); }
        const respuesta = await fetch(url + ruta, { method: metodo, headers, body });
        const texto = await respuesta.text();
        let datos = texto;
        try { datos = JSON.parse(texto); } catch { /* respuesta en texto plano */ }
        return { estado: respuesta.status, datos };
    };

    const formularioProducto = (nombre, archivo = { contenido: PNG, tipo: "image/png", nombre: "camiseta.png" }) => {
        const f = new FormData();
        f.append("nombre", nombre);
        f.append("caracteristica", "Talla L");
        f.append("precio", "150");
        f.append("id_categoria", "1");
        f.append("id_competencia", "1");
        f.append("id_marca", "2");
        f.append("id_equipo", "1");
        if (archivo) f.append("imagen", new Blob([archivo.contenido], { type: archivo.tipo }), archivo.nombre);
        return f;
    };

    beforeAll(async () => {
        contenedor = crearContenedor({ entorno: { PERSISTENCIA: "memoria", TOKEN_SECRETO: "s".repeat(40) } });
        await sembrarDatosDemo(contenedor.persistencia.bd, contenedor.hasheador);
        await new Promise((listo) => { servidor = crearApp(contenedor).listen(0, listo); });
        url = `http://localhost:${servidor.address().port}`;

        await pedir("POST", "/registrar", { cuerpo: {
            correo_electronico: "integracion@gmail.com", nombre: "Ana", apellido_paterno: "Prueba",
            telefono: "987654321", dni: "12345678", contrasena: "Segura123",
        } });
        tokenCliente = (await pedir("POST", "/login/user", { cuerpo: { correo: "integracion@gmail.com", password: "Segura123" } })).datos.token;
        tokenEmpleado = (await pedir("POST", "/login/employee", { cuerpo: { correo: "admin@bichomania.com", password: "Admin1234" } })).datos.token;
        idCliente = JSON.parse(Buffer.from(tokenCliente.split(".")[1], "base64url").toString()).id;
    });

    afterAll(() => new Promise((listo) => servidor.close(listo)));

    describe("arranque", () => {
        test("GET / responde que el servidor funciona", async () => {
            expect(await pedir("GET", "/")).toEqual({ estado: 200, datos: "Servidor funcionando." });
        });

        test("GET /test-db prueba la conexión (con sesión)", async () => {
            expect((await pedir("GET", "/test-db", { token: tokenEmpleado })).datos).toEqual([{ resultado: 2 }]);
        });

        test("GET /test-db devuelve 500 si la base de datos falla", async () => {
            const original = contenedor.persistencia.probarConexion;
            contenedor.persistencia.probarConexion = async () => { throw new Error("sin conexión"); };
            try {
                expect(await pedir("GET", "/test-db", { token: tokenEmpleado })).toEqual({ estado: 500, datos: { error: "sin conexión" } });
            } finally {
                contenedor.persistencia.probarConexion = original;
            }
        });
    });

    describe("identidad", () => {
        test("perfil del cliente con sesión", async () => {
            const { estado, datos } = await pedir("GET", "/profile", { token: tokenCliente });
            expect(estado).toBe(200);
            expect(JSON.stringify(datos)).toContain("integracion@gmail.com");
        });

        test("el empleado lista clientes", async () => {
            const { estado, datos } = await pedir("GET", "/clientes", { token: tokenEmpleado });
            expect(estado).toBe(200);
            expect(JSON.stringify(datos)).toContain("integracion@gmail.com");
        });

        test("login de empleado con correo inexistente → 404", async () => {
            const { estado } = await pedir("POST", "/login/employee", { cuerpo: { correo: "nadie@bichomania.com", password: "Admin1234" } });
            expect(estado).toBe(404);
        });

        test("registro con datos inválidos → 400", async () => {
            expect((await pedir("POST", "/registrar", { cuerpo: { correo_electronico: "x@gmail.com" } })).estado).toBe(400);
        });
    });

    describe("catálogo", () => {
        test("listas y cada clasificación por separado", async () => {
            expect(Object.keys((await pedir("GET", "/listas")).datos).sort()).toEqual(["categorias", "competencias", "equipos", "marcas"]);
            for (const tipo of ["categorias", "marcas", "equipos", "competencias"]) {
                expect(Array.isArray((await pedir("GET", `/${tipo}`)).datos)).toBe(true);
            }
        });

        test("el empleado agrega y elimina una competencia", async () => {
            const agregada = await pedir("POST", "/competencias", { token: tokenEmpleado, cuerpo: { nombre: "Copa Integración" } });
            expect(agregada.estado).toBe(200);
            const eliminada = await pedir("DELETE", `/competencias/${agregada.datos.id}`, { token: tokenEmpleado });
            expect(eliminada.estado).toBe(200);
        });

        test("agregar, ver, editar y eliminar un producto con imagen", async () => {
            const creado = await pedir("POST", "/productos/agregar", { token: tokenEmpleado, formulario: formularioProducto("Polo Integración") });
            expect(creado.estado).toBe(200);
            const id = creado.datos.id_producto;

            expect((await pedir("GET", `/producto/${id}`)).datos.nombre_producto).toBe("Polo Integración");

            const editado = await pedir("PUT", `/productos/editar/${id}`, { token: tokenEmpleado, formulario: formularioProducto("Polo Integración 2") });
            expect(editado.estado).toBe(200);
            expect(editado.datos.nombre_producto).toBe("Polo Integración 2");

            const sinImagen = await pedir("PUT", `/productos/editar/${id}`, { token: tokenEmpleado, formulario: formularioProducto("Polo Integración 3", null) });
            expect(sinImagen.estado).toBe(200);

            expect((await pedir("DELETE", `/productos/eliminar/${id}`, { token: tokenEmpleado })).estado).toBe(200);
            expect((await pedir("GET", `/producto/${id}`)).estado).toBe(404);
        });

        test("un archivo que no es imagen se rechaza (400) y no se guarda", async () => {
            const formulario = formularioProducto("Con TXT", { contenido: Buffer.from("hola"), tipo: "text/plain", nombre: "nota.txt" });
            const { estado, datos } = await pedir("POST", "/productos/agregar", { token: tokenEmpleado, formulario });
            expect(estado).toBe(400);
            expect(JSON.stringify(datos)).toContain("El archivo debe ser una imagen");
        });

        test("editar con un archivo que no es imagen también se rechaza", async () => {
            const formulario = formularioProducto("X", { contenido: Buffer.from("hola"), tipo: "text/plain", nombre: "nota.txt" });
            expect((await pedir("PUT", "/productos/editar/1", { token: tokenEmpleado, formulario })).estado).toBe(400);
        });

        test("un cliente no puede agregar productos (403)", async () => {
            expect((await pedir("POST", "/productos/agregar", { token: tokenCliente, formulario: formularioProducto("Nope") })).estado).toBe(403);
        });
    });

    describe("carrito", () => {
        test("agregar, actualizar, total, eliminar ítem y vaciar", async () => {
            expect((await pedir("POST", "/carrito/agregar", { token: tokenCliente, cuerpo: { id_producto: 1, cantidad: 2 } })).estado).toBe(200);
            expect((await pedir("PUT", "/carrito/actualizar", { token: tokenCliente, cuerpo: { id_producto: 1, cantidad: 3 } })).estado).toBe(200);
            expect(JSON.stringify((await pedir("GET", "/carrito/total", { token: tokenCliente })).datos)).toContain("599.7");
            expect((await pedir("DELETE", "/carrito/eliminar-item", { token: tokenCliente, cuerpo: { id_producto: 1 } })).estado).toBe(200);
            await pedir("POST", "/carrito/agregar", { token: tokenCliente, cuerpo: { id_producto: 1, cantidad: 1 } });
            expect((await pedir("DELETE", "/carrito/vaciar", { token: tokenCliente })).estado).toBe(200);
            expect((await pedir("GET", "/carrito", { token: tokenCliente })).datos.productos).toEqual([]);
        });

        test("sin sesión → 401", async () => {
            expect((await pedir("GET", "/carrito")).estado).toBe(401);
        });
    });

    describe("ubicaciones", () => {
        test("el empleado crea y renombra un país y una ciudad", async () => {
            const pais = await pedir("POST", "/paises", { token: tokenEmpleado, cuerpo: { nombre: "Chile" } });
            expect(pais.estado).toBe(200);
            const idPais = pais.datos.id_pais ?? pais.datos.id;
            expect((await pedir("PUT", `/paises/${idPais}`, { token: tokenEmpleado, cuerpo: { nombre: "Chile Continental" } })).estado).toBe(200);

            const ciudad = await pedir("POST", "/ciudades", { token: tokenEmpleado, cuerpo: { nombre: "Santiago", id_pais: idPais } });
            expect(ciudad.estado).toBe(200);
            const idCiudad = ciudad.datos.id_ciudad;
            expect((await pedir("PUT", `/ciudades/${idCiudad}`, { token: tokenEmpleado, cuerpo: { nombre: "Valparaíso", id_pais: idPais } })).estado).toBe(200);

            expect(JSON.stringify((await pedir("GET", "/paises")).datos)).toContain("Chile Continental");
            expect(JSON.stringify((await pedir("GET", `/ciudades?id_pais=${idPais}`)).datos)).toContain("Valparaíso");
        });

        test("actualizar un país inexistente → 404", async () => {
            expect((await pedir("PUT", "/paises/999", { token: tokenEmpleado, cuerpo: { nombre: "X" } })).estado).toBe(404);
        });

        test("el cliente agrega y lista sus direcciones", async () => {
            const nueva = await pedir("POST", "/direccionAgregar", { token: tokenCliente, cuerpo: {
                distrito: "Cayma", calle: "Av. Integración 1", referencia: "Parque", codigo_postal: "04017", id_ciudad: 1,
            } });
            expect(nueva.estado).toBe(200);
            expect(JSON.stringify((await pedir("GET", "/direccion", { token: tokenCliente })).datos)).toContain("Av. Integración 1");
        });
    });

    describe("reseñas", () => {
        test("crear, listar, editar y eliminar mi reseña", async () => {
            const creada = await pedir("POST", "/resenas", { token: tokenCliente, cuerpo: { calificacion: "Buena", puntuacion: 4, id_producto: 1 } });
            expect(creada.estado).toBe(200);
            const id = creada.datos.id_resena;
            expect(JSON.stringify((await pedir("GET", "/resenas/1")).datos)).toContain("Buena");
            expect((await pedir("PUT", `/resenas/${id}`, { token: tokenCliente, cuerpo: { calificacion: "Excelente", puntuacion: 5 } })).estado).toBe(200);
            expect((await pedir("DELETE", `/resenas/${id}`, { token: tokenCliente })).estado).toBe(200);
        });

        test("eliminar una reseña inexistente → 404", async () => {
            expect((await pedir("DELETE", "/resenas/999", { token: tokenCliente })).estado).toBe(404);
        });
    });

    describe("encuestas", () => {
        const hoy = new Date().toISOString().slice(0, 10);
        const fin = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);

        test("crear, ver detalles, votar, cerrar, ver ganadora y eliminar", async () => {
            const creada = await pedir("POST", "/crear_encuesta", { token: tokenEmpleado, cuerpo: {
                fecha_inicio: hoy, fecha_fin: fin, descripcion: "Encuesta integración",
                opciones: [
                    { opcion_equipo: "Alianza Lima", opcion_liga: "Liga 1", categoria: "Camisetas" },
                    { opcion_equipo: "Real Madrid", opcion_liga: "Champions League", categoria: "Camisetas" },
                ],
            } });
            expect(creada.estado).toBe(200);

            const mias = (await pedir("GET", "/encuestas", { token: tokenEmpleado })).datos;
            const id = mias.find((e) => e.descripcion === "Encuesta integración").id_encuesta;
            expect(JSON.stringify((await pedir("GET", "/encuestas-activas")).datos)).toContain("Encuesta integración");

            const detalles = (await pedir("GET", `/detalles-encuesta/${id}`)).datos;
            expect(detalles).toHaveLength(2);
            expect((await pedir("POST", "/votar", { token: tokenCliente, cuerpo: { idEncuesta: id, idDetalle: detalles[1].id_detalle } })).estado).toBe(200);
            expect(JSON.stringify((await pedir("GET", `/ya-voto/${idCliente}/${id}`, { token: tokenCliente })).datos)).toContain("true");

            expect((await pedir("PUT", `/cerrar_encuesta/${id}`, { token: tokenEmpleado })).estado).toBe(200);
            expect(JSON.stringify((await pedir("GET", `/encuesta_ganadora/${id}`)).datos)).toContain("Real Madrid");
            expect((await pedir("DELETE", `/eliminar_encuesta/${id}`, { token: tokenEmpleado })).estado).toBe(200);
            expect((await pedir("GET", `/encuesta_ganadora/${id}`)).estado).toBe(404);
        });
    });
});
