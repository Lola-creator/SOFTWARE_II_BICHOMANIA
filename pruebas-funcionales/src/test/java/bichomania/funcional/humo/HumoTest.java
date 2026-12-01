package bichomania.funcional.humo;

import bichomania.funcional.soporte.Config;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;

import static org.junit.jupiter.api.Assertions.assertTrue;


@DisplayName("FUN-01 Humo: la app y la API responden")
class HumoTest extends PruebaBase {

    @Test
    @DisplayName("El backend responde GET /productos con el producto semilla")
    void backendResponde() {
        String productos = api.enviar("GET", "/productos", null, null);
        assertTrue(productos.contains(Config.PRODUCTO_SEMILLA),
                "¿El backend corre con PERSISTENCIA=memoria? Respuesta: " + productos);
    }

    @Test
    @DisplayName("La portada carga con el logo y los botones Cliente/Empleado")
    void portadaCarga() {
        abrir("/");
        visible(By.cssSelector("img[alt='logo']"));
        visible(boton("Cliente"));
        visible(boton("Empleado"));
    }

    @Test
    @DisplayName("Una ruta del SPA abierta directamente no da 404 (serve -s)")
    void rutaDirectaDelSpa() {
        abrir("/registro");
        visible(By.name("correo_electronico"));
    }
}
