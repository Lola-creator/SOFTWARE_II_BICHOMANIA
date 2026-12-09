import { render, screen } from "@testing-library/react";
import App from "../../app/App";

jest.mock("../../app/layout/header/Header", () => () => <header>Cabecera</header>);
jest.mock("../../app/layout/footer/footer", () => () => <footer>Pie</footer>);
jest.mock("../../app/paginas/home/Home", () => () => <p>Página Home</p>);
jest.mock("../../app/rutas/RequireAuth", () => ({ children }) => <div data-testid="requiere-sesion">{children}</div>);
jest.mock("../../app/rutas/RequireEmpleado", () => ({ children }) => <div data-testid="requiere-empleado">{children}</div>);
jest.mock("../../modulos/identidad/ui/login/Login", () => ({ tipo }) => <p>Página Login {tipo}</p>);
jest.mock("../../modulos/identidad/ui/registro/Registro", () => () => <p>Página Registro</p>);
jest.mock("../../modulos/identidad/ui/perfil/Perfil", () => () => <p>Página Perfil</p>);
jest.mock("../../modulos/catalogo/ui/productos/Productos", () => () => <p>Página Productos</p>);
jest.mock("../../modulos/catalogo/ui/detalles/Detalles", () => () => <p>Página Detalles</p>);
jest.mock("../../modulos/catalogo/ui/gestion-productos/AgregarProducto", () => () => <p>Página AgregarProducto</p>);
jest.mock("../../modulos/catalogo/ui/gestion-productos/EliminarProducto", () => () => <p>Página EliminarProducto</p>);
jest.mock("../../modulos/catalogo/ui/clasificaciones/modificar-categorias", () => () => <p>Página ModificarItem</p>);
jest.mock("../../modulos/carrito/ui/Carrito", () => () => <p>Página Carrito</p>);
jest.mock("../../modulos/pedidos/ui/checkout/Pedido", () => () => <p>Página Pedido</p>);
jest.mock("../../modulos/pedidos/ui/deudas/Deuda", () => () => <p>Página Deuda</p>);
jest.mock("../../modulos/resenas/ui/Resenas", () => ({ idProducto }) => <p>Página Reseñas del producto {idProducto}</p>);
jest.mock("../../modulos/encuestas/ui/gestion/Encuesta", () => () => <p>Página Encuesta</p>);
jest.mock("../../modulos/encuestas/ui/responder/responder-encuestas", () => () => <p>Página ResponderEncuestas</p>);

const visitar = (ruta) => {
  window.history.pushState({}, "", ruta);
  render(<App />);
};

describe("App · rutas", () => {
  afterEach(() => window.history.pushState({}, "", "/"));

  test.each([
    ["/", "Página Home", null],
    ["/login-user", "Página Login user", null],
    ["/login-employee", "Página Login employee", null],
    ["/registro", "Página Registro", null],
    ["/productos", "Página Productos", null],
    ["/producto/7", "Página Detalles", null],
    ["/resenas/7", "Página Reseñas del producto 7", null],
    ["/profile", "Página Perfil", "requiere-sesion"],
    ["/carrito", "Página Carrito", "requiere-sesion"],
    ["/pedidos", "Página Pedido", "requiere-sesion"],
    ["/deudas", "Página Deuda", "requiere-sesion"],
    ["/responder-encuestas", "Página ResponderEncuestas", "requiere-sesion"],
    ["/productos/agregar", "Página AgregarProducto", "requiere-empleado"],
    ["/productos/eliminar/7", "Página EliminarProducto", "requiere-empleado"],
    ["/encuestas", "Página Encuesta", "requiere-empleado"],
    ["/modificar_item", "Página ModificarItem", "requiere-empleado"],
  ])("%s muestra %s", (ruta, texto, protector) => {
    visitar(ruta);

    expect(screen.getByText(texto)).toBeInTheDocument();
    expect(screen.getByText("Cabecera")).toBeInTheDocument();
    expect(screen.getByText("Pie")).toBeInTheDocument();
    if (protector) expect(screen.getByTestId(protector)).toContainElement(screen.getByText(texto));
  });
});
