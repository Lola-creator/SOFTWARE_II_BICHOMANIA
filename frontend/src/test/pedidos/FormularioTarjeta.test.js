import { render, screen, fireEvent } from "@testing-library/react";
import FormularioTarjeta from "../../modulos/pedidos/ui/compartido/FormularioTarjeta";

const VACIA = { numero: "", nombre: "", correo: "", fecha: "", cvv: "" };

describe("FormularioTarjeta", () => {
  test("muestra los cinco campos con sus límites", () => {
    render(<FormularioTarjeta tarjeta={VACIA} setTarjeta={jest.fn()} errores={{}} />);

    expect(screen.getByPlaceholderText("Número de tarjeta")).toHaveAttribute("maxLength", "16");
    expect(screen.getByPlaceholderText("MM/YY")).toHaveAttribute("maxLength", "5");
    expect(screen.getByPlaceholderText("CVV")).toHaveAttribute("maxLength", "3");
    expect(screen.getByPlaceholderText("Nombre")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Correo")).toBeInTheDocument();
  });

  test("al escribir actualiza solo el campo editado", () => {
    const setTarjeta = jest.fn();
    render(<FormularioTarjeta tarjeta={{ ...VACIA, nombre: "Ana" }} setTarjeta={setTarjeta} errores={{}} />);

    fireEvent.change(screen.getByPlaceholderText("CVV"), { target: { value: "123" } });

    expect(setTarjeta).toHaveBeenCalledWith({ ...VACIA, nombre: "Ana", cvv: "123" });
  });

  test("muestra el error de cada campo", () => {
    render(<FormularioTarjeta tarjeta={VACIA} setTarjeta={jest.fn()} errores={{ numero: "Tarjeta inválida", fecha: "Formato MM/YY" }} />);

    expect(screen.getByText("Tarjeta inválida")).toBeInTheDocument();
    expect(screen.getByText("Formato MM/YY")).toBeInTheDocument();
  });
});
