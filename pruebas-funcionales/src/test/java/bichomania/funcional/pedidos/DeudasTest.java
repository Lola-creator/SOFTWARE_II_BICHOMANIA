package bichomania.funcional.pedidos;

import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebElement;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("FUN-09 Deudas, compras, pagos y boleta")
class DeudasTest extends PruebaBase {

    private By pedido(int id) {
        return By.xpath("//div[h3[normalize-space()='Pedido #" + id + "']]");
    }

    private By seccionCompras() {
        return By.xpath("//h1[normalize-space()='Mis Compras']/following-sibling::div[h3]");
    }

    @Test
    @DisplayName("Sin pedidos se muestran ambos mensajes vacíos")
    void sinPedidos() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/deudas");
        esperarTexto("No tienes deudas pendientes.");
        esperarTexto("No tienes compras completadas.");
    }

    @Test
    @DisplayName("Un pedido con pago parcial aparece en 'Mis Deudas' con su total, pagado y deuda")
    void deudaPendiente() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        int id = api.crearPedidoPendiente(c);
        api.pagar(c.token, id, 50);
        entrarConToken(c.token, "/deudas");
        String tarjeta = visible(pedido(id)).getText();
        assertTrue(tarjeta.contains("Total: S/. 199.9"), tarjeta);
        assertTrue(tarjeta.contains("Pagado: S/. 50"), tarjeta);
        assertTrue(tarjeta.contains("Deuda restante: S/. 149.9"), tarjeta);
    }

    @Test
    @DisplayName("Pagar la deuda completa la mueve a 'Mis Compras'")
    void pagarDeuda() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        int id = api.crearPedidoPendiente(c);
        entrarConToken(c.token, "/deudas");
        clicDentro(visible(pedido(id)), "Pagar deuda");
        WebElement caja = visible(pedido(id));
        escribir(By.cssSelector("input[placeholder='Ingrese monto a pagar']"), "199.9");
        caja.findElement(By.cssSelector("input[value='paypal']")).click();
        clicDentro(caja, "Pagar");
        assertEquals("Pago registrado correctamente", aceptarAlerta());
        esperarTexto("No tienes deudas pendientes.");
        visible(seccionCompras());
        assertTrue(driver.findElement(seccionCompras()).getText().contains("Pedido #" + id));
    }

    @Test
    @DisplayName("No se puede abonar más que la deuda restante")
    void abonoMayorALaDeuda() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        int id = api.crearPedidoPendiente(c);
        api.pagar(c.token, id, 150);
        entrarConToken(c.token, "/deudas");
        clicDentro(visible(pedido(id)), "Pagar deuda");
        escribir(By.cssSelector("input[placeholder='Ingrese monto a pagar']"), "100");
        driver.findElement(pedido(id)).findElement(By.cssSelector("input[value='paypal']")).click();
        clicDentro(driver.findElement(pedido(id)), "Pagar");
        esperarTexto("No puedes pagar más que la deuda actual");
    }

    @Test
    @DisplayName("'Ver pagos' lista los pagos hechos al pedido")
    void verPagos() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        int id = api.crearPedidoPendiente(c);
        api.pagar(c.token, id, 30);
        api.pagar(c.token, id, 20);
        entrarConToken(c.token, "/deudas");
        clicDentro(visible(pedido(id)), "Ver pagos");
        espera.until(d -> d.findElement(pedido(id)).findElements(By.tagName("li")).size() == 2);
        String pagos = driver.findElement(pedido(id)).getText();
        assertTrue(pagos.contains("paypal - S/. 30"), pagos);
        assertTrue(pagos.contains("paypal - S/. 20"), pagos);
        clicDentro(driver.findElement(pedido(id)), "Ocultar pagos");
        espera.until(d -> d.findElement(pedido(id)).findElements(By.tagName("li")).isEmpty());
    }

    @Test
    @DisplayName("Cancelar la confirmación NO elimina el pedido")
    void cancelarEliminacion() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        int id = api.crearPedidoPendiente(c);
        entrarConToken(c.token, "/deudas");
        clicDentro(visible(pedido(id)), "Eliminar pedido");
        cancelarConfirmacion();
        visible(pedido(id));
    }

    @Test
    @DisplayName("Eliminar un pedido devuelve lo pagado al saldo del cliente")
    void eliminarPedidoDevuelveSaldo() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        int id = api.crearPedidoPendiente(c);
        api.pagar(c.token, id, 40);
        entrarConToken(c.token, "/deudas");
        clicDentro(visible(pedido(id)), "Eliminar pedido");
        aceptarAlerta();
        assertEquals("Pedido eliminado correctamente", aceptarAlerta());
        esperarQueDesaparezca(pedido(id));
        abrir("/profile");
        visible(By.xpath("//p[strong[normalize-space()='Saldo:'] and contains(.,'40')]"));
    }

    @Test
    @DisplayName("'Descargar boleta' de una compra genera el PDF")
    void descargarBoleta() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        int id = api.crearPedidoPendiente(c);
        api.pagar(c.token, id, 199.9);
        entrarConToken(c.token, "/deudas");
        WebElement compra = visible(pedido(id));
        ((JavascriptExecutor) driver).executeScript("window.__boleta = null; window.open = (url) => { window.__boleta = url; };");
        clicDentro(compra, "Descargar boleta");
        String url = espera.until(d -> (String) ((JavascriptExecutor) d).executeScript("return window.__boleta;"));
        assertTrue(url.startsWith("blob:"), url);
    }

    @Test
    @DisplayName("Un cliente no ve los pedidos de otro cliente")
    void pedidosPorCliente() {
        ClienteDePrueba duenio = ClienteDePrueba.registradoPorApi(api);
        int id = api.crearPedidoPendiente(duenio);
        ClienteDePrueba otro = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(otro.token, "/deudas");
        esperarTexto("No tienes deudas pendientes.");
        assertTrue(todos(pedido(id)).isEmpty());
    }
}
