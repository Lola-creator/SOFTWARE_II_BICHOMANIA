// TEST-F03 · Portada. Responsable: lola-creator
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Home from "../../app/paginas/home/Home";

const renderizar = () => render(
  <MemoryRouter initialEntries={["/"]}>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login-user" element={<p>Login clientes</p>} />
      <Route path="/login-employee" element={<p>Login empleados</p>} />
    </Routes>
  </MemoryRouter>
);

describe("Home", () => {
  test("muestra el nombre de la tienda", () => {
    renderizar();
    expect(screen.getByRole("heading", { name: "BICHOMANIA" })).toBeInTheDocument();
  });

  test("'Cliente' lleva al login de clientes", () => {
    renderizar();
    fireEvent.click(screen.getByRole("button", { name: "Cliente" }));
    expect(screen.getByText("Login clientes")).toBeInTheDocument();
  });

  test("'Empleado' lleva al login de empleados", () => {
    renderizar();
    fireEvent.click(screen.getByRole("button", { name: "Empleado" }));
    expect(screen.getByText("Login empleados")).toBeInTheDocument();
  });
});
