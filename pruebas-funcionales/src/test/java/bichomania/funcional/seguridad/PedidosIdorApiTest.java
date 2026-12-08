package bichomania.funcional.seguridad;

import bichomania.funcional.soporte.ApiPruebas;
import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.Config;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("FIX-08 Pedidos ajenos (IDOR) · API")
class PedidosIdorApiTest {

    private final ApiPruebas api = new ApiPruebas(Config.URL_API);

    private static void esProhibido(IllegalStateException e) {
        assertTrue(e.getMessage().contains("→ 403") || e.getMessage().contains("→ 404"), e.getMessage());
    }

    @Test
    @DisplayName("No se puede registrar un pago en el pedido de otro cliente")
    void pagarPedidoAjeno() {
        ClienteDePrueba duenio = ClienteDePrueba.registradoPorApi(api);
        int idPedido = api.crearPedidoPendiente(duenio);
        ClienteDePrueba otro = ClienteDePrueba.registradoPorApi(api);
        esProhibido(assertThrows(IllegalStateException.class, () -> api.pagar(otro.token, idPedido, 10)));
    }

    @Test
    @DisplayName("No se pueden ver los pagos ni la deuda de un pedido ajeno")
    void verPagosAjenos() {
        ClienteDePrueba duenio = ClienteDePrueba.registradoPorApi(api);
        int idPedido = api.crearPedidoPendiente(duenio);
        ClienteDePrueba otro = ClienteDePrueba.registradoPorApi(api);
        esProhibido(assertThrows(IllegalStateException.class,
                () -> api.enviar("GET", "/pagos/" + idPedido, otro.token, null)));
        esProhibido(assertThrows(IllegalStateException.class,
                () -> api.enviar("GET", "/pagos/deuda/" + idPedido, otro.token, null)));
    }

    @Test
    @DisplayName("No se puede descargar la boleta de un pedido ajeno")
    void boletaAjena() {
        ClienteDePrueba duenio = ClienteDePrueba.registradoPorApi(api);
        int idPedido = api.crearPedidoPendiente(duenio);
        api.pagar(duenio.token, idPedido, 199.9);
        ClienteDePrueba otro = ClienteDePrueba.registradoPorApi(api);
        esProhibido(assertThrows(IllegalStateException.class,
                () -> api.enviar("GET", "/boleta/" + idPedido, otro.token, null)));
    }

    @Test
    @DisplayName("No se puede crear un pedido con el carrito de otro cliente")
    void pedidoConCarritoAjeno() {
        ClienteDePrueba duenio = ClienteDePrueba.registradoPorApi(api);
        api.agregarAlCarrito(duenio.token, Config.ID_PRODUCTO_SEMILLA, 1);
        int idCarrito = api.idCarrito(duenio.token);
        ClienteDePrueba otro = ClienteDePrueba.registradoPorApi(api);
        int idDireccion = api.agregarDireccion(otro.token, "Av. Atacante");
        esProhibido(assertThrows(IllegalStateException.class, () -> api.enviar("POST", "/pedido/crear", otro.token,
                Map.of("id_carrito", idCarrito, "id_direccion", idDireccion))));
    }

    @Test
    @DisplayName("Control: el dueño sí puede ver sus pagos (debe pasar siempre)")
    void duenioVeSusPagos() {
        ClienteDePrueba duenio = ClienteDePrueba.registradoPorApi(api);
        int idPedido = api.crearPedidoPendiente(duenio);
        api.pagar(duenio.token, idPedido, 25);
        assertTrue(api.enviar("GET", "/pagos/" + idPedido, duenio.token, null).contains("25"));
    }
}
