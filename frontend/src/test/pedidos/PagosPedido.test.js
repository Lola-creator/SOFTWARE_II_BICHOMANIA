import { render, screen } from "@testing-library/react";
import PagosPedido from "../../modulos/pedidos/ui/deudas/PagosPedido";
import { pedidosApi } from "../../modulos/pedidos/infraestructura/pedidosApi";

jest.mock("../../modulos/pedidos/infraestructura/pedidosApi", () => ({
  pedidosApi: { pagos: jest.fn() },
}));

describe("PagosPedido", () => {
  test("lista cada pago con fecha, método y monto", async () => {
    pedidosApi.pagos.mockResolvedValue([
      { id_pago: 1, fecha_pago: "2026-11-20", metodo_pago: "paypal", monto: 30 },
      { id_pago: 2, fecha_pago: "2026-11-21", metodo_pago: "tarjeta", monto: 20 },
    ]);

    render(<PagosPedido id_pedido={4} />);

    expect(await screen.findByText("2026-11-20 - paypal - S/. 30")).toBeInTheDocument();
    expect(screen.getByText("2026-11-21 - tarjeta - S/. 20")).toBeInTheDocument();
    expect(pedidosApi.pagos).toHaveBeenCalledWith(4);
  });

  test("sin pagos no muestra nada", async () => {
    pedidosApi.pagos.mockResolvedValue([]);

    const { container } = render(<PagosPedido id_pedido={4} />);

    await new Promise((listo) => setTimeout(listo, 20));
    expect(container).toBeEmptyDOMElement();
  });
});
