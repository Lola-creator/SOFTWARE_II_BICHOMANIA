package bichomania.funcional.identidad;

import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DisplayName("FUN-05 Perfil y direcciones")
class PerfilTest extends PruebaBase {

    @Test
    @DisplayName("El perfil muestra los datos del cliente con sesión")
    void muestraDatos() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/profile");
        visible(texto("Perfil del Usuario"));
        visible(By.xpath("//p[contains(.,'" + c.correo + "')]"));
        visible(By.xpath("//p[contains(.,'" + c.dni + "')]"));
        visible(By.xpath("//p[contains(.,'" + c.telefono + "')]"));
    }

    @Test
    @DisplayName("Cliente nuevo no tiene direcciones")
    void sinDirecciones() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/profile");
        clic(boton("Ver direcciones"));
        esperarTexto("No tienes direcciones registradas");
    }

    @Test
    @DisplayName("Agregar dirección (país → ciudad) y verla en la lista")
    void agregarDireccion() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/profile");
        clic(boton("Agregar dirección"));
        String calle = ClienteDePrueba.unico("Av. Selenium");
        escribir(By.name("distrito"), "Miraflores");
        escribir(By.name("calle"), calle);
        escribir(By.name("referencia"), "Cerca al parque");
        escribir(By.name("codigo_postal"), "15074");
        seleccionar(By.name("id_pais"), "Perú");
        seleccionar(By.name("id_ciudad"), "Lima");
        clic(boton("Guardar"));
        assertEquals("Dirección agregada correctamente!", aceptarAlerta());
        visible(By.xpath("//li[strong[normalize-space()='" + calle + "']]"));
    }

    @Test
    @DisplayName("No se envía una dirección con campos vacíos (validación HTML required)")
    void direccionIncompleta() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/profile");
        clic(boton("Agregar dirección"));
        escribir(By.name("distrito"), "Miraflores");
        clic(boton("Guardar"));
        Boolean valido = (Boolean) ((org.openqa.selenium.JavascriptExecutor) driver)
                .executeScript("return document.querySelector('[name=calle]').checkValidity();");
        assertEquals(Boolean.FALSE, valido);
        visible(texto("Agregar nueva dirección"));
    }

    @Test
    @DisplayName("'Ver Deudas' lleva a la pantalla de deudas")
    void irADeudas() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        entrarConToken(c.token, "/profile");
        clic(boton("Ver Deudas"));
        esperarRuta("/deudas");
        esperarTexto("Mis Deudas");
    }
}
