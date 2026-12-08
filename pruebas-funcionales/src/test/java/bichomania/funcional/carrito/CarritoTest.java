package bichomania.funcional.carrito;

import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.Config;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.WebElement;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("FUN-07 Carrito")
class CarritoTest extends PruebaBase {

    private By item(String nombre) {
        return By.xpath("//div[h3[normalize-space()=" + literal(nombre) + "]]");
    }

    private void esperarCantidad(String nombre, int cantidad) {
        espera.withMessage("Cantidad esperada " + cantidad)
                .until(d -> d.findElement(item(nombre)).getText().contains("Cantidad: " + cantidad));
    }

    @Test
    @DisplayName("Cliente nuevo ve 'Carrito vacío'")
    void carritoVacio() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/carrito");
        visible(By.xpath("//h1[normalize-space()='Mi carrito']"));
        esperarTexto("Carrito vacío");
    }

    @Test
    @DisplayName("Agregar desde el catálogo y verlo en el carrito")
    void agregarDesdeCatalogo() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/productos");
        clicDentro(visible(By.xpath("//div[h3[normalize-space()=" + literal(Config.PRODUCTO_SEMILLA) + "]]")), "Agregar al carrito");
        assertEquals("Producto agregado al carrito", aceptarAlerta());
        abrir("/carrito");
        visible(item(Config.PRODUCTO_SEMILLA));
        esperarCantidad(Config.PRODUCTO_SEMILLA, 1);
    }

    @Test
    @DisplayName("Agregar desde la ficha del producto")
    void agregarDesdeDetalle() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/producto/" + Config.ID_PRODUCTO_SEMILLA);
        clic(boton("Agregar al carrito"));
        assertEquals("Producto agregado al carrito", aceptarAlerta());
        abrir("/carrito");
        visible(item(Config.PRODUCTO_SEMILLA));
    }

    @Test
    @DisplayName("Agregar otra vez el mismo producto suma 1 a la cantidad (no lo duplica)")
    void productoRepetido() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        api.agregarAlCarrito(c.token, Config.ID_PRODUCTO_SEMILLA, 1);
        entrarConToken(c.token, "/producto/" + Config.ID_PRODUCTO_SEMILLA);
        clic(boton("Agregar al carrito"));
        assertEquals("Cantidad actualizada", aceptarAlerta());
        abrir("/carrito");
        esperarCantidad(Config.PRODUCTO_SEMILLA, 2);
        assertEquals(1, todos(item(Config.PRODUCTO_SEMILLA)).size(), "No debe haber dos filas del mismo producto");
    }

    @Test
    @DisplayName("Botones + y - cambian la cantidad")
    void cambiarCantidad() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        api.agregarAlCarrito(c.token, Config.ID_PRODUCTO_SEMILLA, 1);
        entrarConToken(c.token, "/carrito");
        WebElement fila = visible(item(Config.PRODUCTO_SEMILLA));
        clicDentro(fila, "+");
        esperarCantidad(Config.PRODUCTO_SEMILLA, 2);
        clicDentro(driver.findElement(item(Config.PRODUCTO_SEMILLA)), "+");
        esperarCantidad(Config.PRODUCTO_SEMILLA, 3);
        clicDentro(driver.findElement(item(Config.PRODUCTO_SEMILLA)), "-");
        esperarCantidad(Config.PRODUCTO_SEMILLA, 2);
    }

    @Test
    @DisplayName("Bajar la cantidad a 0 con '-' quita el producto")
    void bajarACero() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        api.agregarAlCarrito(c.token, Config.ID_PRODUCTO_SEMILLA, 1);
        entrarConToken(c.token, "/carrito");
        clicDentro(visible(item(Config.PRODUCTO_SEMILLA)), "-");
        esperarTexto("Carrito vacío");
    }

    @Test
    @DisplayName("'Eliminar' quita el producto del carrito")
    void eliminarItem() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        String otro = ClienteDePrueba.unico("Polo Carrito");
        int idOtro = api.crearProducto(otro, 89.9);
        api.agregarAlCarrito(c.token, Config.ID_PRODUCTO_SEMILLA, 1);
        api.agregarAlCarrito(c.token, idOtro, 1);
        entrarConToken(c.token, "/carrito");
        clicDentro(visible(item(otro)), "Eliminar");
        esperarQueDesaparezca(item(otro));
        visible(item(Config.PRODUCTO_SEMILLA));
    }

    @Test
    @DisplayName("Los carritos son por cliente: otro cliente no ve mis productos")
    void carritoPorCliente() {
        ClienteDePrueba uno = ClienteDePrueba.registradoPorApi(api);
        ClienteDePrueba dos = ClienteDePrueba.registradoPorApi(api);
        api.agregarAlCarrito(uno.token, Config.ID_PRODUCTO_SEMILLA, 1);
        entrarConToken(dos.token, "/carrito");
        esperarTexto("Carrito vacío");
    }

    @Test
    @DisplayName("'Generar Pedido' lleva al checkout")
    void generarPedido() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        api.agregarAlCarrito(c.token, Config.ID_PRODUCTO_SEMILLA, 1);
        entrarConToken(c.token, "/carrito");
        visible(item(Config.PRODUCTO_SEMILLA));
        clic(boton("Generar Pedido"));
        esperarRuta("/pedidos");
        visible(boton("Agregar dirección"));
    }
}
