// TEST-F01 · Registro de clientes (componente). Responsable: lola-creator
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Registro from "../../modulos/identidad/ui/registro/Registro";
import { identidadApi } from "../../modulos/identidad/infraestructura/identidadApi";

jest.mock("../../modulos/identidad/infraestructura/identidadApi", () => ({
  identidadApi: { registrar: jest.fn() },
}));

const DATOS_VALIDOS = {
  correo_electronico: "ana@gmail.com",
  nombre: "Ana",
  apellido_paterno: "Pérez",
  telefono: "987654321",
  dni: "12345678",
  contrasena: "Segura123",
};

const renderizar = () => render(
  <MemoryRouter initialEntries={["/registro"]}>
    <Routes>
      <Route path="/registro" element={<Registro />} />
      <Route path="/login-user" element={<p>Pantalla de login</p>} />
    </Routes>
  </MemoryRouter>
);

const llenar = (datos) => {
  for (const [campo, valor] of Object.entries(datos)) {
    fireEvent.change(document.querySelector(`[name="${campo}"]`), { target: { value: valor } });
  }
};

describe("Registro", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  test("con datos válidos registra, avisa y lleva al login", async () => {
    // Arrange
    identidadApi.registrar.mockResolvedValue({ message: "Usuario registrado exitosamente" });
    renderizar();
    llenar(DATOS_VALIDOS);
    // Act
    fireEvent.click(screen.getByRole("button", { name: "REGISTRARME" }));
    // Assert
    expect(await screen.findByText("Pantalla de login")).toBeInTheDocument();
    expect(identidadApi.registrar).toHaveBeenCalledWith(expect.objectContaining({ correo_electronico: "ana@gmail.com", dni: "12345678" }));
    expect(window.alert).toHaveBeenCalledWith("Usuario registrado exitosamente");
  });

  test.each([
    [{ correo_electronico: "ana@hotmail.com" }, "El correo debe terminar en @gmail.com"],
    [{ dni: "123" }, "El DNI debe tener exactamente 8 números"],
    [{ telefono: "12345" }, "El teléfono debe tener exactamente 9 números"],
    [{ contrasena: "sinmayuscula" }, "La contraseña debe tener mínimo 8 caracteres y al menos una mayúscula"],
  ])("con %p muestra el error y no llama al backend", async (cambio, mensaje) => {
    renderizar();
    llenar({ ...DATOS_VALIDOS, ...cambio });

    fireEvent.click(screen.getByRole("button", { name: "REGISTRARME" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith(mensaje));
    expect(identidadApi.registrar).not.toHaveBeenCalled();
    expect(screen.queryByText("Pantalla de login")).toBeNull();
  });

  test("si el backend rechaza (correo repetido) se queda en el registro", async () => {
    identidadApi.registrar.mockRejectedValue(new Error("El correo ya está registrado"));
    renderizar();
    llenar(DATOS_VALIDOS);

    fireEvent.click(screen.getByRole("button", { name: "REGISTRARME" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("El correo ya está registrado"));
    expect(screen.queryByText("Pantalla de login")).toBeNull();
  });
});
