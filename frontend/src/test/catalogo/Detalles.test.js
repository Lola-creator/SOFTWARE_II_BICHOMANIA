import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Detalles from "../../modulos/catalogo/ui/detalles/Detalles";
import { catalogoApi } from "../../modulos/catalogo/infraestructura/catalogoApi";
import { carritoApi } from "../../modulos/carrito/infraestructura/carritoApi";
import { resenasApi } from "../../modulos/resenas/infraestructura/resenasApi";
import { crearToken } from "../apoyo/crearToken";

jest.mock("../../compartido/infraestructura/supabaseClient", () => ({
  supabase: { storage: { from: () => ({ getPublicUrl: (ruta) => ({ data: { publicUrl: `https://supabase/${ruta}` } }) }) } },
}));
jest.mock("../../modulos/catalogo/infraestructura/catalogoApi", () => ({
  catalogoApi: { detalleProducto: jest.fn() },
}));
jest.mock("../../modulos/carrito/infraestructura/carritoApi", () => ({
  carritoApi: { agregar: jest.fn() },
}));
jest.mock("../../modulos/resenas/infraestructura/resenasApi", () => ({
  resenasApi: { listar: jest.fn() },
}));

const PRODUCTO = {
  id_producto: 7, nombre_producto: "Camiseta Real Madrid", precio: 249.9, caracteristica: "Talla L",
  categoria: "Camisetas", competencia: "Champions League", marca: "Adidas", equipo: "Real Madrid", imagen: null,
};

const renderizar = () => render(
  <MemoryRouter initialEntries={["/producto/7"]}>
    <Routes>
      <Route path="/producto/:id" element={<Detalles />} />
      <Route path="/login-user" element={<p>Login</p>} />
    </Routes>
  </MemoryRouter>
);

describe("Detalles de producto", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    catalogoApi.detalleProducto.mockResolvedValue(PRODUCTO);
    resenasApi.listar.mockResolvedValue([]);
    jest.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  test("pide el producto del id de la URL y muestra 'Cargando...' mientras tanto", async () => {
    renderizar();

    expect(screen.getByText("Cargando...")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Camiseta Real Madrid" })).toBeInTheDocument();
    expect(catalogoApi.detalleProducto).toHaveBeenCalledWith("7");
  });

  test("muestra precio, descripción, marca y equipo", async () => {
    renderizar();
    await screen.findByRole("heading", { name: "Camiseta Real Madrid" });

    expect(screen.getByText("Precio:").parentElement).toHaveTextContent("S/. 249.9");
    expect(screen.getByText("Descripción:").parentElement).toHaveTextContent("Talla L");
    expect(screen.getByText("Marca:").parentElement).toHaveTextContent("Adidas");
    expect(screen.getByText("Equipo:").parentElement).toHaveTextContent("Real Madrid");
  });

  test("incluye la sección de reseñas", async () => {
    renderizar();
    expect(await screen.findByRole("heading", { name: "Reseñas" })).toBeInTheDocument();
  });

  test("sin sesión 'Agregar al carrito' lleva al login", async () => {
    renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "Agregar al carrito" }));

    expect(screen.getByText("Login")).toBeInTheDocument();
    expect(carritoApi.agregar).not.toHaveBeenCalled();
  });

  test("con sesión agrega 1 unidad del producto mostrado", async () => {
    localStorage.setItem("token", crearToken({ id: 9, rol: "cliente" }));
    carritoApi.agregar.mockResolvedValue({ mensaje: "Producto agregado al carrito" });
    renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "Agregar al carrito" }));

    await waitFor(() => expect(carritoApi.agregar).toHaveBeenCalledWith("9", 7, 1));
    expect(window.alert).toHaveBeenCalledWith("Producto agregado al carrito");
  });
});
