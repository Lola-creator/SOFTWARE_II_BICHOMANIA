package bichomania.funcional.soporte;

import java.util.concurrent.ThreadLocalRandom;

public final class ClienteDePrueba {
    public final String correo;
    public final String nombre;
    public final String apellido;
    public final String telefono;
    public final String dni;
    public final String clave;
    public String token;
    public int id;

    private ClienteDePrueba(String correo, String telefono, String dni) {
        this.correo = correo;
        this.nombre = "Tester";
        this.apellido = "Selenium";
        this.telefono = telefono;
        this.dni = dni;
        this.clave = "Prueba123";
    }

    public static ClienteDePrueba nuevo() {
        ThreadLocalRandom azar = ThreadLocalRandom.current();
        String sufijo = Long.toString(System.currentTimeMillis(), 36) + azar.nextInt(1000);
        return new ClienteDePrueba(
                "qa" + sufijo + "@gmail.com",
                "9" + String.format("%08d", azar.nextInt(100_000_000)),
                String.format("%08d", azar.nextInt(100_000_000)));
    }

    /** Lo registra y lo deja con sesión (token) usando la API: prepara el escenario rápido. */
    public static ClienteDePrueba registradoPorApi(ApiPruebas api) {
        ClienteDePrueba cliente = nuevo();
        api.registrar(cliente);
        cliente.token = api.loginCliente(cliente.correo, cliente.clave);
        cliente.id = ApiPruebas.idDelToken(cliente.token);
        return cliente;
    }

    public static String unico(String prefijo) {
        return prefijo + " " + Long.toString(System.nanoTime(), 36).toUpperCase();
    }
}
