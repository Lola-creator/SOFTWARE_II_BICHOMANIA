package bichomania.funcional.catalogo;

import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.Config;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.WebElement;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("FUN-06 Catálogo de productos")
class CatalogoTest extends PruebaBase {

    private static final By NOMBRES = By.cssSelector(".campo-Productos h3");
    private static final By BUSCADOR = By.cssSelector("input[placeholder='Buscar por nombre...']");

    private By filtro(String primeraOpcion) {
        return By.xpath("//div[contains(@class,'opcion-producto')]/select[option[1][normalize-space()='" + primeraOpcion + "']]");
    }

    private By tarjetaProducto(String nombre) {
        return By.xpath("//div[h3[normalize-space()=" + literal(nombre) + "]]");
    }

    private boolean seMuestra(String nombre) {
        return existe(By.xpath("//h3[normalize-space()=" + literal(nombre) + "]"));
    }

    @Test
    @DisplayName("FIX-02 · Al abrir /productos se listan los productos sin pulsar Buscar")
    void listaAlEntrar() {
        abrir("/productos");
        visible(By.xpath("//h3[normalize-space()=" + literal(Config.PRODUCTO_SEMILLA) + "]"));
    }

    @Test
    @DisplayName("Cada tarjeta muestra nombre, precio, categoría y competencia")
    void tarjetaCompleta() {
        abrir("/productos");
        WebElement tarjeta = visible(tarjetaProducto(Config.PRODUCTO_SEMILLA));
        String texto = tarjeta.getText();
        assertTrue(texto.contains("Precio: S/. 199.9"), texto);
        assertTrue(texto.contains("Categoría: Camisetas"), texto);
        assertTrue(texto.contains("Competencia: Liga 1"), texto);
    }

    @Test
    @DisplayName("Los filtros cargan las clasificaciones desde el backend")
    void filtrosCargados() {
        abrir("/productos");
        seleccionar(filtro("Categoría"), "Accesorios");
        seleccionar(filtro("Competencia"), "Champions League");
        seleccionar(filtro("Equipo"), "Real Madrid");
        seleccionar(filtro("Marca"), "Adidas");
    }

    @Test
    @DisplayName("Filtrar por categoría muestra solo los productos de esa categoría")
    void filtrarPorCategoria() {
        String gorra = ClienteDePrueba.unico("Gorra Real Madrid");
        api.crearProducto(gorra, 59.9, 3, 2, 1, 2);
        abrir("/productos");
        seleccionar(filtro("Categoría"), "Accesorios");
        clic(boton("Buscar"));
        visible(By.xpath("//h3[normalize-space()=" + literal(gorra) + "]"));
        espera.until(d -> !seMuestra(Config.PRODUCTO_SEMILLA));
        for (WebElement tarjeta : todos(By.xpath("//div[h3]/p[starts-with(normalize-space(),'Categoría:')]"))) {
            assertEquals("Categoría: Accesorios", tarjeta.getText().trim());
        }
    }

    @Test
    @DisplayName("Combinar filtros (marca + equipo) reduce el resultado")
    void filtrosCombinados() {
        String gorra = ClienteDePrueba.unico("Gorra Combinada");
        api.crearProducto(gorra, 49.9, 3, 2, 1, 2);
        abrir("/productos");
        seleccionar(filtro("Marca"), "Adidas");
        seleccionar(filtro("Equipo"), "Real Madrid");
        clic(boton("Buscar"));
        visible(By.xpath("//h3[normalize-space()=" + literal(gorra) + "]"));
        espera.until(d -> !seMuestra(Config.PRODUCTO_SEMILLA));
    }

    @Test
    @DisplayName("Buscar por nombre con el botón Buscar")
    void buscarPorNombre() {
        String nombre = ClienteDePrueba.unico("Short Selenium");
        api.crearProducto(nombre, 79.9, 2, 1, 2, 1);
        abrir("/productos");
        escribir(BUSCADOR, nombre);
        clic(boton("Buscar"));
        espera.until(d -> {
            List<WebElement> nombres = d.findElements(NOMBRES);
            return nombres.size() == 1 && nombres.get(0).getText().equals(nombre);
        });
    }

    @Test
    @DisplayName("FIX-02 · Buscar mientras se escribe usa el texto completo (no el anterior)")
    void buscarAlEscribir() {
        String nombre = ClienteDePrueba.unico("Medias Selenium");
        api.crearProducto(nombre, 19.9, 3, 1, 2, 1);
        abrir("/productos");
        visible(BUSCADOR).sendKeys(nombre);
        espera.until(d -> {
            List<WebElement> nombres = d.findElements(NOMBRES);
            return nombres.size() == 1 && nombres.get(0).getText().equals(nombre);
        });
    }

    @Test
    @DisplayName("Una búsqueda sin coincidencias no muestra productos")
    void sinResultados() {
        abrir("/productos");
        visible(By.xpath("//h3[normalize-space()=" + literal(Config.PRODUCTO_SEMILLA) + "]"));
        escribir(BUSCADOR, "zzz-no-existe-" + System.nanoTime());
        clic(boton("Buscar"));
        espera.until(d -> d.findElements(NOMBRES).isEmpty());
    }

    @Test
    @DisplayName("'Más detalles' abre la ficha del producto con todos sus datos")
    void verDetalle() {
        abrir("/productos");
        clicDentro(visible(tarjetaProducto(Config.PRODUCTO_SEMILLA)), "Más detalles");
        esperarRuta("/producto/" + Config.ID_PRODUCTO_SEMILLA);
        visible(By.xpath("//h1[normalize-space()=" + literal(Config.PRODUCTO_SEMILLA) + "]"));
        String ficha = visible(By.xpath("//div[h1[normalize-space()=" + literal(Config.PRODUCTO_SEMILLA) + "]]")).getText();
        assertTrue(ficha.contains("Precio: S/. 199.9"), ficha);
        assertTrue(ficha.contains("Descripción: Talla M"), ficha);
        assertTrue(ficha.contains("Marca: Nike"), ficha);
        assertTrue(ficha.contains("Equipo: Alianza Lima"), ficha);
    }

    @Test
    @DisplayName("Sin sesión, 'Agregar al carrito' manda al login de clientes")
    void agregarSinSesion() {
        abrir("/productos");
        clicDentro(visible(tarjetaProducto(Config.PRODUCTO_SEMILLA)), "Agregar al carrito");
        esperarRuta("/login-user");
    }

    @Test
    @DisplayName("El catálogo se puede ver sin iniciar sesión")
    void catalogoPublico() {
        abrir("/productos");
        visible(By.xpath("//h1[normalize-space()='Productos']"));
        assertFalse(existe(By.xpath("//button[img[@alt='logout']]")), "Sin sesión no debe verse 'logout'");
    }
}
