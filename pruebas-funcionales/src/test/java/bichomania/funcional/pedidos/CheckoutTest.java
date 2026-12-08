package bichomania.funcional.pedidos;

import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.Config;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("FUN-08 Checkout y pago")
class CheckoutTest extends PruebaBase {

    private static final By MONTO = By.cssSelector("input[placeholder='Ingrese monto a pagar']");
    private static final By DEUDA = By.xpath("//div[contains(@class,'pago-deuda')]//strong");

    private ClienteDePrueba irAlCheckoutConDireccion(String calle) {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        api.agregarAlCarrito(c.token, Config.ID_PRODUCTO_SEMILLA, 1);
        api.agregarDireccion(c.token, calle);
        entrarConToken(c.token, "/carrito");
        visible(By.xpath("//h3[normalize-space()=" + literal(Config.PRODUCTO_SEMILLA) + "]"));
        clic(boton("Generar Pedido"));
        esperarRuta("/pedidos");
        return c;
    }

    private void elegirDireccion(String calle) {
        clic(By.xpath("//li[.//strong[normalize-space()=" + literal(calle) + "]]//input[@name='seleccionDireccion']"));
        esperarTexto("Dirección seleccionada: " + calle);
    }

    private void pagar(String monto, String metodo) {
        escribir(MONTO, monto);
        if (metodo != null) clic(By.cssSelector("input[name='mp'][value='" + metodo + "']"));
        clic(boton("Pagar"));
    }

    private void llenarTarjeta(String numero, String nombre, String correo, String fecha, String cvv) {
        escribir(By.cssSelector("input[placeholder='Número de tarjeta']"), numero);
        escribir(By.cssSelector("input[placeholder='Nombre']"), nombre);
        escribir(By.cssSelector("input[placeholder='Correo']"), correo);
        escribir(By.cssSelector("input[placeholder='MM/YY']"), fecha);
        escribir(By.cssSelector("input[placeholder='CVV']"), cvv);
    }

    @Test
    @DisplayName("El formulario de pago aparece solo después de elegir una dirección")
    void pagoRequiereDireccion() {
        String calle = ClienteDePrueba.unico("Calle Checkout");
        irAlCheckoutConDireccion(calle);
        visible(By.xpath("//li[.//strong[normalize-space()=" + literal(calle) + "]]"));
        assertTrue(todos(MONTO).isEmpty(), "Sin dirección no debe verse el pago");
        elegirDireccion(calle);
        visible(MONTO);
        espera.until(d -> d.findElement(DEUDA).getText().equals("S/ 199.9"));
    }

    @Test
    @DisplayName("Agregar una dirección nueva desde el checkout")
    void agregarDireccionEnCheckout() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        api.agregarAlCarrito(c.token, Config.ID_PRODUCTO_SEMILLA, 1);
        entrarConToken(c.token, "/carrito");
        visible(By.xpath("//h3[normalize-space()=" + literal(Config.PRODUCTO_SEMILLA) + "]"));
        clic(boton("Generar Pedido"));
        esperarTexto("No tienes direcciones registradas");
        clic(boton("Agregar dirección"));
        String calle = ClienteDePrueba.unico("Jr. Checkout");
        escribir(By.name("distrito"), "Surco");
        escribir(By.name("calle"), calle);
        escribir(By.name("referencia"), "Esquina");
        escribir(By.name("codigo_postal"), "15039");
        seleccionar(By.name("id_pais"), "Perú");
        seleccionar(By.name("id_ciudad"), "Lima");
        clic(boton("Guardar"));
        aceptarAlerta();
        elegirDireccion(calle);
    }

    @Test
    @DisplayName("Pago total con PayPal finaliza el pedido y vuelve al catálogo")
    void pagoTotalPaypal() {
        String calle = ClienteDePrueba.unico("Av. Paypal");
        ClienteDePrueba c = irAlCheckoutConDireccion(calle);
        elegirDireccion(calle);
        pagar("199.9", "paypal");
        assertEquals("Pago registrado correctamente", aceptarAlerta());
        assertEquals("Pago finalizado", aceptarAlerta());
        esperarRuta("/productos");
        abrir("/deudas");
        esperarTexto("No tienes deudas pendientes.");
        visible(By.xpath("//h3[starts-with(normalize-space(),'Pedido #')]"));
        abrir("/carrito");
        esperarTexto("Carrito vacío");
        assertTrue(c.token.length() > 0);
    }

    @Test
    @DisplayName("Pago parcial deja deuda pendiente y se puede seguir pagando")
    void pagoParcial() {
        String calle = ClienteDePrueba.unico("Av. Parcial");
        irAlCheckoutConDireccion(calle);
        elegirDireccion(calle);
        pagar("100", "paypal");
        assertEquals("Pago registrado correctamente", aceptarAlerta());
        espera.until(d -> d.findElement(DEUDA).getText().equals("S/ 99.9"));
        assertEquals("", driver.findElement(MONTO).getAttribute("value"), "El monto se limpia tras pagar");
        pagar("99.9", "paypal");
        assertEquals("Pago registrado correctamente", aceptarAlerta());
        assertEquals("Pago finalizado", aceptarAlerta());
        esperarRuta("/productos");
    }

    @Test
    @DisplayName("Pago con tarjeta válida")
    void pagoConTarjeta() {
        String calle = ClienteDePrueba.unico("Av. Tarjeta");
        irAlCheckoutConDireccion(calle);
        elegirDireccion(calle);
        escribir(MONTO, "50");
        clic(By.cssSelector("input[name='mp'][value='tarjeta']"));
        llenarTarjeta("4111111111111111", "Ana Prueba", "ana@gmail.com", "12/30", "123");
        clic(boton("Pagar"));
        assertEquals("Pago registrado correctamente", aceptarAlerta());
        espera.until(d -> d.findElement(DEUDA).getText().equals("S/ 149.9"));
    }

    @Test
    @DisplayName("Tarjeta con datos inválidos muestra cada error y no paga")
    void tarjetaInvalida() {
        String calle = ClienteDePrueba.unico("Av. Tarjeta Mala");
        irAlCheckoutConDireccion(calle);
        elegirDireccion(calle);
        escribir(MONTO, "50");
        clic(By.cssSelector("input[name='mp'][value='tarjeta']"));
        llenarTarjeta("4111", "A", "sin-arroba", "1230", "12");
        clic(boton("Pagar"));
        esperarTexto("Tarjeta inválida");
        esperarTexto("Nombre inválido");
        esperarTexto("Correo inválido");
        esperarTexto("Formato MM/YY");
        esperarTexto("CVV inválido");
        assertEquals("S/ 199.9", driver.findElement(DEUDA).getText());
    }

    @Test
    @DisplayName("Monto vacío o 0 muestra 'Debe ingresar un monto válido'")
    void montoInvalido() {
        String calle = ClienteDePrueba.unico("Av. Monto");
        irAlCheckoutConDireccion(calle);
        elegirDireccion(calle);
        pagar("0", "paypal");
        esperarTexto("Debe ingresar un monto válido");
    }

    @Test
    @DisplayName("No se puede pagar más que la deuda")
    void montoMayorALaDeuda() {
        String calle = ClienteDePrueba.unico("Av. Exceso");
        irAlCheckoutConDireccion(calle);
        elegirDireccion(calle);
        pagar("500", "paypal");
        esperarTexto("No puedes pagar más que la deuda actual");
    }

    @Test
    @DisplayName("FIX-04 · Sin método de pago se avisa y NO se crea el pedido")
    void sinMetodoDePago() {
        String calle = ClienteDePrueba.unico("Av. Sin Metodo");
        ClienteDePrueba c = irAlCheckoutConDireccion(calle);
        elegirDireccion(calle);
        pagar("50", null);
        esperarTexto("Seleccione un método de pago");
        assertEquals("[]", api.enviar("GET", "/deudas/" + c.id, c.token, null).replaceAll("\\s", ""),
                "No debe quedar un pedido creado sin pago");
    }
}
