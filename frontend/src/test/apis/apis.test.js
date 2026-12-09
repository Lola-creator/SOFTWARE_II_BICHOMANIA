import { API_URL } from "../../compartido/infraestructura/clienteHttp";
import { carritoApi } from "../../modulos/carrito/infraestructura/carritoApi";
import { catalogoApi } from "../../modulos/catalogo/infraestructura/catalogoApi";
import { encuestasApi } from "../../modulos/encuestas/infraestructura/encuestasApi";
import { identidadApi } from "../../modulos/identidad/infraestructura/identidadApi";
import { pedidosApi } from "../../modulos/pedidos/infraestructura/pedidosApi";
import { resenasApi } from "../../modulos/resenas/infraestructura/resenasApi";
import { ubicacionesApi } from "../../modulos/ubicaciones/infraestructura/ubicacionesApi";

const formulario = new FormData();

const CASOS = [
  ["carrito.obtener", () => carritoApi.obtener(4), "/carrito?id_cliente=4", "GET"],
  ["carrito.agregar (cantidad por defecto 1)", () => carritoApi.agregar(4, 2), "/carrito/agregar", "POST", { id_cliente: 4, id_producto: 2, cantidad: 1 }],
  ["carrito.actualizarCantidad", () => carritoApi.actualizarCantidad(4, 2, 3), "/carrito/actualizar", "PUT", { id_cliente: 4, id_producto: 2, cantidad: 3 }],
  ["carrito.eliminarItem", () => carritoApi.eliminarItem(4, 2), "/carrito/eliminar-item", "DELETE", { id_cliente: 4, id_producto: 2 }],
  ["carrito.vaciar", () => carritoApi.vaciar(4), "/carrito/vaciar", "DELETE", { id_cliente: 4 }],
  ["carrito.total", () => carritoApi.total(4), "/carrito/total?id_cliente=4", "GET"],

  ["catalogo.listas", () => catalogoApi.listas(), "/listas", "GET"],
  ["catalogo.buscarProductos", () => catalogoApi.buscarProductos({ categoria: 1, marca: "" }), "/productos?categoria=1", "GET"],
  ["catalogo.detalleProducto", () => catalogoApi.detalleProducto(7), "/producto/7", "GET"],
  ["catalogo.agregarProducto", () => catalogoApi.agregarProducto(formulario), "/productos/agregar", "POST", formulario],
  ["catalogo.editarProducto", () => catalogoApi.editarProducto(7, formulario), "/productos/editar/7", "PUT", formulario],
  ["catalogo.eliminarProducto", () => catalogoApi.eliminarProducto(7), "/productos/eliminar/7", "DELETE"],
  ["catalogo.listarClasificacion", () => catalogoApi.listarClasificacion("marcas"), "/marcas", "GET"],
  ["catalogo.agregarClasificacion", () => catalogoApi.agregarClasificacion("marcas", { nombre: "Puma" }), "/marcas", "POST", { nombre: "Puma" }],
  ["catalogo.eliminarClasificacion", () => catalogoApi.eliminarClasificacion("marcas", 3), "/marcas/3", "DELETE"],

  ["encuestas.delEmpleado", () => encuestasApi.delEmpleado(1), "/encuestas?id_empleado=1", "GET"],
  ["encuestas.activas", () => encuestasApi.activas(), "/encuestas-activas", "GET"],
  ["encuestas.crear", () => encuestasApi.crear({ descripcion: "x" }), "/crear_encuesta", "POST", { descripcion: "x" }],
  ["encuestas.eliminar", () => encuestasApi.eliminar(5, 1), "/eliminar_encuesta/5?id_empleado=1", "DELETE"],
  ["encuestas.cerrar", () => encuestasApi.cerrar(5, 1), "/cerrar_encuesta/5", "PUT", { id_empleado: 1 }],
  ["encuestas.ganadora", () => encuestasApi.ganadora(5), "/encuesta_ganadora/5", "GET"],
  ["encuestas.detalles", () => encuestasApi.detalles(5), "/detalles-encuesta/5", "GET"],
  ["encuestas.yaVoto", () => encuestasApi.yaVoto(4, 5), "/ya-voto/4/5", "GET"],
  ["encuestas.votar", () => encuestasApi.votar(4, 5, 9), "/votar", "POST", { idCliente: 4, idEncuesta: 5, idDetalle: 9 }],

  ["identidad.registrar", () => identidadApi.registrar({ nombre: "Ana" }), "/registrar", "POST", { nombre: "Ana" }],
  ["identidad.loginCliente", () => identidadApi.loginCliente({ correo: "a" }), "/login/user", "POST", { correo: "a" }],
  ["identidad.loginEmpleado", () => identidadApi.loginEmpleado({ correo: "a" }), "/login/employee", "POST", { correo: "a" }],
  ["identidad.perfil", () => identidadApi.perfil(4), "/profile?id_cliente=4", "GET"],
  ["identidad.listarClientes", () => identidadApi.listarClientes(), "/clientes", "GET"],

  ["pedidos.crear", () => pedidosApi.crear({ id_carrito: 3 }), "/pedido/crear", "POST", { id_carrito: 3 }],
  ["pedidos.anular", () => pedidosApi.anular(8), "/pedido/eliminar/8", "DELETE"],
  ["pedidos.deudaDeCarrito", () => pedidosApi.deudaDeCarrito(3), "/deuda?id_carrito=3", "GET"],
  ["pedidos.deudaDePedido", () => pedidosApi.deudaDePedido(8), "/pagos/deuda/8", "GET"],
  ["pedidos.registrarPago", () => pedidosApi.registrarPago({ monto: 5 }), "/pagos/registrar", "POST", { monto: 5 }],
  ["pedidos.pagos", () => pedidosApi.pagos(8), "/pagos/8", "GET"],
  ["pedidos.deudas", () => pedidosApi.deudas(4), "/deudas/4", "GET"],
  ["pedidos.compras", () => pedidosApi.compras(4), "/compras/4", "GET"],

  ["resenas.listar", () => resenasApi.listar(7), "/resenas/7", "GET"],
  ["resenas.crear", () => resenasApi.crear({ puntuacion: 5 }), "/resenas", "POST", { puntuacion: 5 }],
  ["resenas.editar", () => resenasApi.editar(2, { puntuacion: 4 }), "/resenas/2", "PUT", { puntuacion: 4 }],
  ["resenas.eliminar", () => resenasApi.eliminar(2, 4), "/resenas/2", "DELETE", { id_cliente: 4 }],

  ["ubicaciones.paises", () => ubicacionesApi.paises(), "/paises", "GET"],
  ["ubicaciones.ciudades", () => ubicacionesApi.ciudades(1), "/ciudades?id_pais=1", "GET"],
  ["ubicaciones.direcciones", () => ubicacionesApi.direcciones(4), "/direccion?id_cliente=4", "GET"],
  ["ubicaciones.agregarDireccion", () => ubicacionesApi.agregarDireccion({ calle: "Av. 1" }), "/direccionAgregar", "POST", { calle: "Av. 1" }],
];

describe("módulos de acceso al backend (*Api)", () => {
  beforeEach(() => {
    localStorage.clear();
   
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '{"ok":true}', blob: async () => "PDF" });
  });

  test.each(CASOS)("%s", async (...fila) => {
    const [, llamar, ruta, metodo, cuerpo] = fila;
    await expect(llamar()).resolves.toEqual({ ok: true });

    const [url, opciones] = global.fetch.mock.calls[0];
    expect(url).toBe(`${API_URL}${ruta}`);
    expect(opciones.method).toBe(metodo);
    if (cuerpo instanceof FormData) expect(opciones.body).toBe(cuerpo);
    else if (cuerpo) expect(JSON.parse(opciones.body)).toEqual(cuerpo);
    else expect(opciones.body).toBeUndefined();
  });

  test("pedidos.boleta descarga el PDF como blob", async () => {
    await expect(pedidosApi.boleta(8)).resolves.toBe("PDF");
    expect(global.fetch.mock.calls[0][0]).toBe(`${API_URL}/boleta/8`);
  });
});
