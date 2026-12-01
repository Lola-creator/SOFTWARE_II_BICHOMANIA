// TEST-F04 · RequireAuth (base de FIX-01). Responsable: lola-creator
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import RequireAuth from "../../app/rutas/RequireAuth";
import { crearToken, crearTokenExpirado } from "../apoyo/crearToken";

const renderizar = () => render(
  <MemoryRouter initialEntries={["/privada"]}>
    <Routes>
      <Route path="/" element={<p>Inicio</p>} />
      <Route path="/privada" element={<RequireAuth><p>Contenido privado</p></RequireAuth>} />
    </Routes>
  </MemoryRouter>
);

describe("RequireAuth", () => {
  afterEach(() => localStorage.clear());

  test("sin token redirige al inicio", () => {
    renderizar();
    expect(screen.getByText("Inicio")).toBeInTheDocument();
    expect(screen.queryByText("Contenido privado")).toBeNull();
  });

  test.each(["cliente", "empleado"])("con sesión de %s muestra el contenido", (rol) => {
    localStorage.setItem("token", crearToken({ id: 3, rol }));
    renderizar();
    expect(screen.getByText("Contenido privado")).toBeInTheDocument();
  });

  test("con token vencido redirige al inicio", () => {
    localStorage.setItem("token", crearTokenExpirado({ id: 3, rol: "cliente" }));
    renderizar();
    expect(screen.getByText("Inicio")).toBeInTheDocument();
  });

  test("con un token mal formado redirige al inicio", () => {
    localStorage.setItem("token", "no-es-un-jwt");
    renderizar();
    expect(screen.getByText("Inicio")).toBeInTheDocument();
  });
});
