import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Deuda from "../../modulos/pedidos/ui/deudas/Deuda";
import { pedidosApi } from "../../modulos/pedidos/infraestructura/pedidosApi";
import { crearToken } from "../apoyo/crearToken";

jest.mock("../../modulos/pedidos/infraestructura/pedidosApi", () => ({
  pedidosApi: {
    deudas: jest.fn(), compras: jest.fn(), anular: jest.fn(), boleta: jest.fn(),
    pagos: jest.fn(), deudaDePedido: jest.fn(), registrarPago: jest.fn(),
  },
}));

const DEUDA = { id_pedido: 11, id_carrito: 3, fecha_pedido: "2026-11-20", total: 199.9, pagado: 50, deuda: 149.9 };
const COMPRA = { id_pedido: 12, fecha_pedido: "2026-11-21", total: 80, pagado: 80 };

const renderizar = () => render(<MemoryRouter><Deuda /></MemoryRouter>);
const tarjeta = (id) => screen.getByRole("heading", { name: `Pedido #${id}` }).parentElement;

describe("Deuda", () => {
  beforeEach(() => {
    localStorage.setItem("token", crearToken({ id: 8, rol: "cliente" }));
    pedidosApi.deudas.mockResolvedValue([DEUDA]);
    pedidosApi.compras.mockResolvedValue([COMPRA]);
    pedidosApi.pagos.mockResolvedValue([]);
    pedidosApi.deudaDePedido.mockResolvedValue({ deuda: 149.9 });
    jest.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  test("lista deudas y compras del cliente de la sesión", async () => {
    renderizar();

    expect(await screen.findByRole("heading", { name: "Pedido #11" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Pedido #12" })).toBeInTheDocument();
    expect(within(tarjeta(11)).getByText("Deuda restante:").parentElement).toHaveTextContent("S/. 149.9");
    expect(pedidosApi.deudas).toHaveBeenCalledWith("8");
    expect(pedidosApi.compras).toHaveBeenCalledWith("8");
  });

  test("sin pedidos muestra los dos mensajes vacíos", async () => {
    pedidosApi.deudas.mockResolvedValue([]);
    pedidosApi.compras.mockResolvedValue([]);
    renderizar();

    expect(await screen.findByText("No tienes deudas pendientes.")).toBeInTheDocument();
    expect(screen.getByText("No tienes compras completadas.")).toBeInTheDocument();
  });

  test("'Pagar deuda' abre el formulario y cambia a 'Cerrar pago'", async () => {
    renderizar();
    await screen.findByRole("heading", { name: "Pedido #11" });

    fireEvent.click(within(tarjeta(11)).getByRole("button", { name: "Pagar deuda" }));

    expect(within(tarjeta(11)).getByPlaceholderText("Ingrese monto a pagar")).toBeInTheDocument();
    expect(within(tarjeta(11)).getByRole("button", { name: "Cerrar pago" })).toBeInTheDocument();
  });

  test("FIX-05 · al pagar se recargan deudas Y compras", async () => {
    pedidosApi.registrarPago.mockResolvedValue({ ok: true, deudaRestante: 0 });
    renderizar();
    await screen.findByRole("heading", { name: "Pedido #11" });
    fireEvent.click(within(tarjeta(11)).getByRole("button", { name: "Pagar deuda" }));
    await waitFor(() => expect(pedidosApi.deudaDePedido).toHaveBeenCalled());

    fireEvent.change(within(tarjeta(11)).getByPlaceholderText("Ingrese monto a pagar"), { target: { value: "149.9" } });
    fireEvent.click(within(tarjeta(11)).getByRole("radio", { name: "PayPal" }));
    fireEvent.click(within(tarjeta(11)).getByRole("button", { name: "Pagar" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Pago registrado correctamente"));
    await waitFor(() => expect(pedidosApi.compras).toHaveBeenCalledTimes(2));
    expect(pedidosApi.deudas).toHaveBeenCalledTimes(2);
  });

  test("eliminar pedido pide confirmación; si se cancela no anula", async () => {
    jest.spyOn(window, "confirm").mockReturnValue(false);
    renderizar();
    await screen.findByRole("heading", { name: "Pedido #11" });

    fireEvent.click(within(tarjeta(11)).getByRole("button", { name: "Eliminar pedido" }));

    expect(window.confirm).toHaveBeenCalled();
    expect(pedidosApi.anular).not.toHaveBeenCalled();
  });

  test("eliminar pedido confirmado anula, avisa y recarga", async () => {
    jest.spyOn(window, "confirm").mockReturnValue(true);
    pedidosApi.anular.mockResolvedValue({ ok: true, mensaje: "Pedido eliminado correctamente" });
    renderizar();
    await screen.findByRole("heading", { name: "Pedido #11" });

    fireEvent.click(within(tarjeta(11)).getByRole("button", { name: "Eliminar pedido" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Pedido eliminado correctamente"));
    expect(pedidosApi.anular).toHaveBeenCalledWith(11);
  });

  test("'Descargar boleta' abre el PDF en otra pestaña", async () => {
    const pdf = new Blob(["%PDF"], { type: "application/pdf" });
    pedidosApi.boleta.mockResolvedValue(pdf);
    URL.createObjectURL = jest.fn().mockReturnValue("blob:boleta-12");
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(window, "open").mockImplementation(() => null);
    renderizar();
    await screen.findByRole("heading", { name: "Pedido #12" });

    fireEvent.click(within(tarjeta(12)).getByRole("button", { name: "Descargar boleta" }));

    await waitFor(() => expect(window.open).toHaveBeenCalledWith("blob:boleta-12", "_blank"));
    expect(pedidosApi.boleta).toHaveBeenCalledWith(12);
  });

  test("si la boleta falla muestra el motivo", async () => {
    pedidosApi.boleta.mockRejectedValue(new Error("Pedido no encontrado"));
    renderizar();
    await screen.findByRole("heading", { name: "Pedido #12" });

    fireEvent.click(within(tarjeta(12)).getByRole("button", { name: "Descargar boleta" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("No se pudo descargar la boleta: Pedido no encontrado"));
  });
});
