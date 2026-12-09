// TEST-F12 · Agregar producto (empleado). Responsable: paoloavalos
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AgregarProducto from "../../modulos/catalogo/ui/gestion-productos/AgregarProducto";
import { catalogoApi } from "../../modulos/catalogo/infraestructura/catalogoApi";

jest.mock("../../compartido/infraestructura/supabaseClient", () => ({
  supabase: { storage: { from: () => ({ getPublicUrl: (ruta) => ({ data: { publicUrl: `https://supabase/${ruta}` } }) }) } },
}));
jest.mock("../../modulos/catalogo/infraestructura/catalogoApi", () => ({
  catalogoApi: { listas: jest.fn(), buscarProductos: jest.fn(), agregarProducto: jest.fn(), eliminarProducto: jest.fn(), editarProducto: jest.fn() },
}));

const LISTAS = {
  categorias: [{ id_categoria: 1, nombre: "Camisetas" }],
  competencias: [{ id_competencia: 2, nombre: "Champions League" }],
  marcas: [{ id_marca: 1, nombre: "Adidas" }],
  equipos: [{ id_equipo: 2, nombre: "Real Madrid" }],
};
const imagen = new File(["png"], "camiseta.png", { type: "image/png" });

// En /productos/agregar hay tres formularios; este es el de "Agregar Producto"
const formulario = () => screen.getByRole("heading", { name: "Agregar Producto" }).parentElement.querySelector("form");
const campo = (nombre) => formulario().querySelector(`[name="${nombre}"]`);

const llenar = (datos) => {
  for (const [nombre, valor] of Object.entries(datos)) {
    if (nombre === "imagen") fireEvent.change(campo("imagen"), { target: { files: [valor] } });
    else fireEvent.change(campo(nombre), { target: { value: valor } });
  }
};
const VALIDO = { nombre: "Camiseta Real Madrid", caracteristica: "Talla M", precio: "249.9", id_categoria: "1", id_competencia: "2", id_marca: "1", id_equipo: "2", imagen };
const guardar = () => fireEvent.click(screen.getByRole("button", { name: "Guardar producto" }));

describe("AgregarProducto", () => {
  beforeEach(async () => {
    catalogoApi.listas.mockResolvedValue(LISTAS);
    catalogoApi.buscarProductos.mockResolvedValue([]);
    jest.spyOn(window, "alert").mockImplementation(() => {});
    render(<AgregarProducto />);
    await waitFor(() => expect(campo("id_equipo").querySelectorAll("option").length).toBeGreaterThan(1));
  });

  afterEach(() => jest.restoreAllMocks());

  test("con todo válido envía un FormData con los datos y la imagen", async () => {
    catalogoApi.agregarProducto.mockResolvedValue({ message: "Producto registrado correctamente" });
    llenar({ ...VALIDO, nombre: "  Camiseta Real Madrid  " });

    guardar();

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Producto registrado correctamente"));
    const datos = catalogoApi.agregarProducto.mock.calls[0][0];
    expect(datos.get("nombre")).toBe("Camiseta Real Madrid");
    expect(datos.get("id_equipo")).toBe("2");
    expect(datos.get("imagen").name).toBe("camiseta.png");
    expect(campo("nombre")).toHaveValue("");
  });

  test.each([
    ["sin imagen", { imagen: undefined }, "Falta llenar campos obligatorios"],
    ["sin categoría", { id_categoria: "" }, "Falta llenar campos obligatorios"],
    ["nombre con solo espacios", { nombre: "    " }, "El nombre no puede contener solo espacios"],
    ["precio 0", { precio: "0" }, "El precio debe ser mayor que 0"],
    ["precio negativo", { precio: "-10" }, "El precio debe ser mayor que 0"],
    ["precio sobre el máximo", { precio: "100000" }, "El precio no puede superar 99999.99"],
    ["nombre muy largo", { nombre: "x".repeat(101) }, "El nombre no puede superar 100 caracteres"],
    ["archivo que no es imagen", { imagen: new File(["x"], "nota.txt", { type: "text/plain" }) }, "El archivo debe ser una imagen"],
  ])("%s: muestra el error y no llama al backend", (_, cambio, mensaje) => {
    const datos = { ...VALIDO, ...cambio };
    if (datos.imagen === undefined) delete datos.imagen;
    llenar(datos);

    guardar();

    expect(window.alert).toHaveBeenCalledWith(mensaje);
    expect(catalogoApi.agregarProducto).not.toHaveBeenCalled();
  });

  test("si el backend rechaza muestra su mensaje y conserva el formulario", async () => {
    const error = Object.assign(new Error("Falta llenar campos obligatorios"), { estado: 400 });
    catalogoApi.agregarProducto.mockRejectedValue(error);
    llenar(VALIDO);

    guardar();

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Falta llenar campos obligatorios"));
    expect(campo("nombre")).toHaveValue("Camiseta Real Madrid");
  });

  test("si no hay conexión muestra un mensaje genérico", async () => {
    catalogoApi.agregarProducto.mockRejectedValue(new TypeError("Failed to fetch"));
    llenar(VALIDO);

    guardar();

    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Error al registrar producto"));
  });
});
