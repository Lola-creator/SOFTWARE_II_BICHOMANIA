// TEST-F02 · Header según el rol de la sesión. Responsable: lola-creator
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Header from "../../app/layout/header/Header";
import { crearToken } from "../apoyo/crearToken";

const renderizar = () => render(
  <MemoryRouter initialEntries={["/productos"]}>
    <Header />
    <Routes>
      <Route path="/" element={<p>Inicio</p>} />
      <Route path="/productos" element={<p>Catálogo</p>} />
      <Route path="/carrito" element={<p>Mi carrito</p>} />
      <Route path="/profile" element={<p>Perfil</p>} />
      <Route path="/responder-encuestas" element={<p>Responder</p>} />
      <Route path="/encuestas" element={<p>Gestión encuestas</p>} />
      <Route path="/productos/agregar" element={<p>Gestión productos</p>} />
      <Route path="/modificar_item" element={<p>Gestión listas</p>} />
    </Routes>
  </MemoryRouter>
);

const botonConImagen = (alt) => screen.getByAltText(alt).closest("button");

describe("Header", () => {
  afterEach(() => localStorage.clear());

  test("sin sesión no muestra logout ni opciones de empleado", () => {
    renderizar();

    expect(screen.queryByAltText("logout")).toBeNull();
    expect(screen.queryByText("Editar Productos")).toBeNull();
    expect(screen.queryByAltText("encuesta")).toBeNull();
  });

  test("sin sesión el botón del carrito no navega", () => {
    renderizar();

    fireEvent.click(botonConImagen("carrito"));

    expect(screen.getByText("Catálogo")).toBeInTheDocument();
  });

  test("un cliente navega a su carrito, perfil y encuestas", () => {
    localStorage.setItem("token", crearToken({ id: 5, rol: "cliente" }));
    renderizar();

    fireEvent.click(botonConImagen("carrito"));
    expect(screen.getByText("Mi carrito")).toBeInTheDocument();
    fireEvent.click(botonConImagen("user"));
    expect(screen.getByText("Perfil")).toBeInTheDocument();
    fireEvent.click(botonConImagen("encuesta"));
    expect(screen.getByText("Responder")).toBeInTheDocument();
  });

  test("un empleado ve 'Editar Productos' y 'Modificar Items'", () => {
    localStorage.setItem("token", crearToken({ id: 1, rol: "empleado" }));
    renderizar();

    fireEvent.click(screen.getByRole("button", { name: "Editar Productos" }));
    expect(screen.getByText("Gestión productos")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Modificar Items" }));
    expect(screen.getByText("Gestión listas")).toBeInTheDocument();
  });

  test("un empleado no entra al carrito de clientes", () => {
    localStorage.setItem("token", crearToken({ id: 1, rol: "empleado" }));
    renderizar();

    fireEvent.click(botonConImagen("carrito"));

    expect(screen.getByText("Catálogo")).toBeInTheDocument();
  });

  test("logout borra el token y vuelve al inicio", () => {
    localStorage.setItem("token", crearToken({ id: 5, rol: "cliente" }));
    renderizar();

    fireEvent.click(botonConImagen("logout"));

    expect(localStorage.getItem("token")).toBeNull();
    expect(screen.getByText("Inicio")).toBeInTheDocument();
    expect(screen.queryByAltText("logout")).toBeNull();
  });
});
