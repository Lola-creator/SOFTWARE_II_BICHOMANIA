import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Productos from "../../modulos/catalogo/ui/productos/Productos";
import { catalogoApi } from "../../modulos/catalogo/infraestructura/catalogoApi";
import { carritoApi } from "../../modulos/carrito/infraestructura/carritoApi";
import { crearToken } from "../apoyo/crearToken";

jest.mock("../../compartido/infraestructura/supabaseClient", () => ({
  supabase: { storage: { from: () => ({ getPublicUrl: (ruta) => ({ data: { publicUrl: `https://supabase/${ruta}` } }) }) } },
}));
jest.mock("../../modulos/catalogo/infraestructura/catalogoApi", () => ({
  catalogoApi: { listas: jest.fn(), buscarProductos: jest.fn() },
}));
jest.mock("../../modulos/carrito/infraestructura/carritoApi", () => ({
  carritoApi: { agregar: jest.fn() },
}));

const LISTAS = {
  categorias: [{ id_categoria: 1, nombre: "Camisetas" }, { id_categoria: 3, nombre: "Accesorios" }],
  competencias: [{ id_competencia: 1, nombre: "Liga 1" }],
  equipos: [{ id_equipo: 1, nombre: "Alianza Lima" }],
  marcas: [{ id_marca: 2, nombre: "Nike" }],
};
const CAMISETA = { id_producto: 1, nombre_producto: "Camiseta Alianza", precio: 199.9, categoria: "Camisetas", competencia: "Liga 1", imagen: null };

const renderizar = () => render(
  <MemoryRouter initialEntries={["/productos"]}>
    <Routes>
      <Route path="/productos" element={<Productos />} />
      <Route path="/producto/:id" element={<p>Detalle</p>} />
      <Route path="/login-user" element={<p>Login</p>} />
    </Routes>
  </MemoryRouter>
);

describe("Productos", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    catalogoApi.listas.mockResolvedValue(LISTAS);
    catalogoApi.buscarProductos.mockResolvedValue([CAMISETA]);
    jest.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    localStorage.clear();
  });

  test("FIX-02 · al montar lista los productos sin pulsar Buscar", async () => {
    renderizar();

    expect(await screen.findByText("Camiseta Alianza")).toBeInTheDocument();
    expect(screen.getByText("Precio: S/. 199.9")).toBeInTheDocument();
  });

  test("carga las opciones de los cuatro filtros", async () => {
    renderizar();

    expect(await screen.findByRole("option", { name: "Accesorios" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Liga 1" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Alianza Lima" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Nike" })).toBeInTheDocument();
  });

  test("Buscar envía la categoría elegida", async () => {
    renderizar();
    await screen.findByRole("option", { name: "Accesorios" });

    fireEvent.change(screen.getAllByRole("combobox")[0], { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));

    await waitFor(() => expect(catalogoApi.buscarProductos).toHaveBeenLastCalledWith(expect.objectContaining({ categoria: "3" })));
  });

  test("FIX-02 · al escribir busca con el texto actual (no con el anterior)", async () => {
    renderizar();
    await screen.findByText("Camiseta Alianza");

    fireEvent.change(screen.getByPlaceholderText("Buscar por nombre..."), { target: { value: "Gorra" } });

    await waitFor(() => expect(catalogoApi.buscarProductos).toHaveBeenLastCalledWith(expect.objectContaining({ nombre: "Gorra" })));
  });

  test("'Más detalles' navega a la ficha del producto", async () => {
    renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "Más detalles" }));

    expect(screen.getByText("Detalle")).toBeInTheDocument();
  });

  test("sin sesión 'Agregar al carrito' manda al login y no llama al carrito", async () => {
    renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "Agregar al carrito" }));

    expect(screen.getByText("Login")).toBeInTheDocument();
    expect(carritoApi.agregar).not.toHaveBeenCalled();
  });

  test("con sesión de cliente agrega y muestra el mensaje del backend", async () => {
    localStorage.setItem("token", crearToken({ id: 5, rol: "cliente" }));
    carritoApi.agregar.mockResolvedValue({ mensaje: "Producto agregado al carrito" });
    renderizar();

    fireEvent.click(await screen.findByRole("button", { name: "Agregar al carrito" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Producto agregado al carrito"));
    expect(carritoApi.agregar).toHaveBeenCalledWith("5", 1, 1);
  });
});
