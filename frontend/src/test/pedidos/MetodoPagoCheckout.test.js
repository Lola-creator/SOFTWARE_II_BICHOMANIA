import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import MetodoPago from "../../modulos/pedidos/ui/checkout/MetodoPago";
import { pedidosApi } from "../../modulos/pedidos/infraestructura/pedidosApi";

jest.mock("../../modulos/pedidos/infraestructura/pedidosApi", () => ({
  pedidosApi: { deudaDeCarrito: jest.fn(), deudaDePedido: jest.fn(), crear: jest.fn(), registrarPago: jest.fn() },
}));

const renderizar = async () => {
  render(<MetodoPago id_carrito={30} id_direccion={2} />);
  expect(await screen.findByText("S/ 199.9")).toBeInTheDocument();
};
const escribirMonto = (monto) => fireEvent.change(screen.getByPlaceholderText("Ingrese monto a pagar"), { target: { value: monto } });

describe("MetodoPago del checkout", () => {
  beforeEach(() => {
    pedidosApi.deudaDeCarrito.mockResolvedValue({ deuda: 199.9 });
    pedidosApi.crear.mockResolvedValue({ id_pedido: 77 });
    pedidosApi.deudaDePedido.mockResolvedValue({ deuda: 99.9 });
    jest.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  test("muestra la deuda del carrito", async () => {
    await renderizar();
    expect(pedidosApi.deudaDeCarrito).toHaveBeenCalledWith(30);
  });

  test("FIX-04 · sin método de pago avisa y NO crea el pedido", async () => {
    await renderizar();
    escribirMonto("50");

    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    expect(screen.getByText("Seleccione un método de pago")).toBeInTheDocument();
    expect(pedidosApi.crear).not.toHaveBeenCalled();
  });

  test("monto mayor a la deuda no crea el pedido", async () => {
    await renderizar();
    escribirMonto("500");
    fireEvent.click(screen.getByRole("radio", { name: "PayPal" }));

    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    expect(screen.getByText("No puedes pagar más que la deuda actual")).toBeInTheDocument();
    expect(pedidosApi.crear).not.toHaveBeenCalled();
  });

  test("pago parcial: crea el pedido una vez, registra el pago y muestra la nueva deuda", async () => {
    pedidosApi.registrarPago.mockResolvedValue({ ok: true, deudaRestante: 99.9 });
    await renderizar();
    escribirMonto("100");
    fireEvent.click(screen.getByRole("radio", { name: "PayPal" }));

    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    expect(await screen.findByText("S/ 99.9")).toBeInTheDocument();
    expect(pedidosApi.crear).toHaveBeenCalledWith({ id_carrito: 30, id_direccion: 2 });
    expect(pedidosApi.registrarPago).toHaveBeenCalledWith({ id_pedido: 77, metodo_pago: "paypal", monto: 100 });
    expect(window.alert).toHaveBeenCalledWith("Pago registrado correctamente");
  });

  test("el segundo pago reutiliza el pedido ya creado", async () => {
    pedidosApi.registrarPago.mockResolvedValue({ ok: true, deudaRestante: 99.9 });
    await renderizar();
    fireEvent.click(screen.getByRole("radio", { name: "PayPal" }));
    escribirMonto("100");
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));
    await screen.findByText("S/ 99.9");

    escribirMonto("50");
    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    await waitFor(() => expect(pedidosApi.registrarPago).toHaveBeenCalledTimes(2));
    expect(pedidosApi.crear).toHaveBeenCalledTimes(1);
  });

  test("si crear el pedido falla muestra el error y no registra pago", async () => {
    pedidosApi.crear.mockRejectedValue(new Error("Carrito no encontrado"));
    await renderizar();
    escribirMonto("100");
    fireEvent.click(screen.getByRole("radio", { name: "PayPal" }));

    fireEvent.click(screen.getByRole("button", { name: "Pagar" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Carrito no encontrado"));
    expect(pedidosApi.registrarPago).not.toHaveBeenCalled();
  });
});
