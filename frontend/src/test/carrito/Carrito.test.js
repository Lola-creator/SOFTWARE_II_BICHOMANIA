import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import Carrito from "../../modulos/carrito/ui/Carrito";
import { carritoApi } from "../../modulos/carrito/infraestructura/carritoApi";
import { crearToken } from "../apoyo/crearToken";

jest.mock("../../modulos/carrito/infraestructura/carritoApi", () => ({
  carritoApi: { obtener: jest.fn(), actualizarCantidad: jest.fn(), eliminarItem: jest.fn() },
}));

function CheckoutFalso() {
  const { state } = useLocation();
  return <p>Checkout del carrito {state?.idCarrito}</p>;
}

const renderizar = () => render(
  <MemoryRouter initialEntries={["/carrito"]}>
    <Routes>
      <Route path="/carrito" element={<Carrito />} />
      <Route path="/pedidos" element={<CheckoutFalso />} />
    </Routes>
  </MemoryRouter>
);

const fila = (nombre) => screen.getByRole("heading", { name: nombre }).parentElement;

describe("Carrito", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.setItem("token", crearToken({ id: 4, rol: "cliente" }));
    carritoApi.obtener.mockResolvedValue({
      id_carrito: 30,
      productos: [{ id_producto: 1, nombre: "Camiseta Alianza", precio: 199.9, cantidad: 2 }],
    });
    carritoApi.actualizarCantidad.mockResolvedValue({ mensaje: "Cantidad actualizada" });
    carritoApi.eliminarItem.mockResolvedValue({ mensaje: "Producto eliminado del carrito" });
    jest.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  test("muestra los productos del carrito del cliente de la sesión", async () => {
    renderizar();

    expect(await screen.findByRole("heading", { name: "Camiseta Alianza" })).toBeInTheDocument();
    expect(within(fila("Camiseta Alianza")).getByText("Cantidad: 2")).toBeInTheDocument();
    expect(carritoApi.obtener).toHaveBeenCalledWith("4");
  });

  test("sin productos muestra 'Carrito vacío'", async () => {
    carritoApi.obtener.mockResolvedValue({ mensaje: "No hay carrito creado" });
    renderizar();

    expect(await screen.findByText("Carrito vacío")).toBeInTheDocument();
  });

  test("'+' pide la cantidad siguiente y recarga", async () => {
    renderizar();
    await screen.findByRole("heading", { name: "Camiseta Alianza" });

    fireEvent.click(within(fila("Camiseta Alianza")).getByRole("button", { name: "+" }));

    await waitFor(() => expect(carritoApi.actualizarCantidad).toHaveBeenCalledWith("4", 1, 3));
    await waitFor(() => expect(carritoApi.obtener).toHaveBeenCalledTimes(2));
  });

  test("'-' pide la cantidad anterior", async () => {
    renderizar();
    await screen.findByRole("heading", { name: "Camiseta Alianza" });

    fireEvent.click(within(fila("Camiseta Alianza")).getByRole("button", { name: "-" }));

    await waitFor(() => expect(carritoApi.actualizarCantidad).toHaveBeenCalledWith("4", 1, 1));
  });

  test("'Eliminar' quita el producto", async () => {
    renderizar();
    await screen.findByRole("heading", { name: "Camiseta Alianza" });

    fireEvent.click(within(fila("Camiseta Alianza")).getByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(carritoApi.eliminarItem).toHaveBeenCalledWith("4", 1));
  });

  test("si el backend falla al actualizar se muestra el error", async () => {
    carritoApi.actualizarCantidad.mockRejectedValue(new Error("El cliente no tiene carrito activo"));
    renderizar();
    await screen.findByRole("heading", { name: "Camiseta Alianza" });

    fireEvent.click(within(fila("Camiseta Alianza")).getByRole("button", { name: "+" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("El cliente no tiene carrito activo"));
  });

  test("'Generar Pedido' va al checkout con el id del carrito", async () => {
    renderizar();
    await screen.findByRole("heading", { name: "Camiseta Alianza" });

    fireEvent.click(screen.getByRole("button", { name: "Generar Pedido" }));

    expect(screen.getByText("Checkout del carrito 30")).toBeInTheDocument();
  });
});
