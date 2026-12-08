package bichomania.funcional.identidad;

import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;

@DisplayName("FUN-04 Control de acceso a pantallas")
class AccesoTest extends PruebaBase {

    @Test
    @DisplayName("Sin sesión, /carrito redirige al inicio")
    void carritoSinSesion() {
        abrir("/carrito");
        esperarRuta("/");
    }

    @Test
    @DisplayName("Sin sesión, /profile redirige al inicio")
    void perfilSinSesion() {
        abrir("/profile");
        esperarRuta("/");
    }

    @Test
    @DisplayName("Un cliente no puede abrir la gestión de productos")
    void clienteNoGestionaProductos() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/productos/agregar");
        esperarRuta("/");
    }

    @Test
    @DisplayName("FIX-01 · Un cliente no puede abrir la gestión de encuestas (/encuestas)")
    void clienteNoGestionaEncuestas() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/encuestas");
        esperarRuta("/");
    }

    @Test
    @DisplayName("FIX-01 · Un cliente no puede abrir /modificar_item")
    void clienteNoModificaClasificaciones() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/modificar_item");
        esperarRuta("/");
    }

    @Test
    @DisplayName("FIX-01 · Sin sesión, /deudas redirige al inicio")
    void deudasSinSesion() {
        abrir("/deudas");
        esperarRuta("/");
    }

    @Test
    @DisplayName("Con token vencido o alterado se trata como sin sesión")
    void tokenAlterado() {
        entrarConToken("abc.def.ghi", "/profile");
        esperarRuta("/");
    }

    @Test
    @DisplayName("El header del cliente muestra carrito, perfil, encuestas y logout (no opciones de empleado)")
    void headerCliente() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/productos");
        visible(By.xpath("//button[img[@alt='carrito']]"));
        visible(By.xpath("//button[img[@alt='user']]"));
        visible(By.xpath("//button[img[@alt='encuesta']]"));
        visible(By.xpath("//button[img[@alt='logout']]"));
        if (existe(boton("Editar Productos"))) throw new AssertionError("El cliente no debe ver 'Editar Productos'");
    }

    @Test
    @DisplayName("Desde el header el cliente llega a su carrito y a su perfil")
    void navegacionHeader() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/productos");
        clic(By.xpath("//button[img[@alt='carrito']]"));
        esperarRuta("/carrito");
        clic(By.xpath("//button[img[@alt='user']]"));
        esperarRuta("/profile");
        clic(By.xpath("//button[img[@alt='encuesta']]"));
        esperarRuta("/responder-encuestas");
    }
}
