import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import EditarProducto from "../../modulos/catalogo/ui/gestion-productos/EditarProducto";
import { catalogoApi } from "../../modulos/catalogo/infraestructura/catalogoApi";

jest.mock("../../compartido/infraestructura/supabaseClient", () => ({
  supabase: { storage: { from: () => ({ getPublicUrl: (ruta) => ({ data: { publicUrl: `https://supabase/${ruta}` } }) }) } },
}));
jest.mock("../../modulos/catalogo/infraestructura/catalogoApi", () => ({
  catalogoApi: { listas: jest.fn(), buscarProductos: jest.fn(), editarProducto: jest.fn() },
}));

const LISTAS = {
  categorias: [{ id_categoria: 1, nombre: "Camisetas" }],
  competencias: [{ id_competencia: 1, nombre: "Liga 1" }],
  marcas: [{ id_marca: 2, nombre: "Nike" }],
  equipos: [{ id_equipo: 1, nombre: "Alianza Lima" }],
};
const PRODUCTO = {
  id_producto: 9, nombre_producto: "Camiseta Alianza", precio: 199.9, caracteristica: "Talla M",
  categoria: "Camisetas", competencia: "Liga 1", marca: "Nike", equipo: "Alianza Lima", imagen: null,
};

const abrirEdicion = async () => {
  render(<EditarProducto />);
  await waitFor(() => expect(catalogoApi.listas).toHaveBeenCalled());
  await screen.findByRole("option", { name: "Alianza Lima" });
  fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
  fireEvent.click(await screen.findByRole("button", { name: "EDITAR" }));
};
const formulario = () => screen.getByRole("button", { name: "Guardar cambios" }).closest("form");
const campo = (nombre) => formulario().querySelector(`[name="${nombre}"]`);

describe("EditarProducto", () => {
  beforeEach(() => {
    catalogoApi.listas.mockResolvedValue(LISTAS);
    catalogoApi.buscarProductos.mockResolvedValue([PRODUCTO]);
    jest.spyOn(window, "alert").mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  test("EDITAR carga el formulario con los datos actuales", async () => {
    await abrirEdicion();

    expect(screen.getByRole("heading", { name: "Detalles actuales" })).toBeInTheDocument();
    expect(campo("nombre")).toHaveValue("Camiseta Alianza");
    expect(campo("precio")).toHaveValue(199.9);
  });

  test("guardar envía solo el producto editado y muestra 'Producto actualizado'", async () => {
    catalogoApi.editarProducto.mockResolvedValue({ ...PRODUCTO, nombre_producto: "Camiseta Alianza 2027", precio: 210 });
    await abrirEdicion();
    fireEvent.change(campo("nombre"), { target: { value: "Camiseta Alianza 2027" } });
    fireEvent.change(campo("precio"), { target: { value: "210" } });

    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Producto actualizado correctamente"));
    const [id, datos] = catalogoApi.editarProducto.mock.calls[0];
    expect(id).toBe(9);
    expect(datos.get("nombre")).toBe("Camiseta Alianza 2027");
    expect(datos.get("precio")).toBe("210");
    expect(await screen.findByRole("heading", { name: "Producto actualizado" })).toBeInTheDocument();
  });

  test.each([
    ["precio negativo", { precio: "-5" }, "El precio debe ser mayor que 0"],
    ["nombre vacío", { nombre: "" }, "Falta llenar campos obligatorios"],
    ["nombre con solo espacios", { nombre: "   " }, "El nombre no puede contener solo espacios"],
  ])("%s: no llama al backend", async (_, cambio, mensaje) => {
    await abrirEdicion();
    for (const [nombre, valor] of Object.entries(cambio)) fireEvent.change(campo(nombre), { target: { value: valor } });

    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(window.alert).toHaveBeenCalledWith(mensaje);
    expect(catalogoApi.editarProducto).not.toHaveBeenCalled();
  });

  test("si el backend rechaza muestra su mensaje", async () => {
    catalogoApi.editarProducto.mockRejectedValue(Object.assign(new Error("Producto no encontrado"), { estado: 404 }));
    await abrirEdicion();

    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Producto no encontrado"));
  });

  test("Cancelar cierra el formulario y vuelve a la búsqueda", async () => {
    await abrirEdicion();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull();
    expect(screen.getByRole("button", { name: "Buscar" })).toBeInTheDocument();
  });
});
