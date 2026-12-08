package bichomania.funcional.soporte;


public final class Config {
    public static final String URL_BASE = quitarBarraFinal(System.getProperty("urlBase", "http://localhost:3000"));
    public static final String URL_API = quitarBarraFinal(System.getProperty("urlApi", "http://localhost:3001"));
    public static final boolean HEADLESS = Boolean.parseBoolean(System.getProperty("headless", "false"));
    public static final int ESPERA_SEGUNDOS = Integer.getInteger("esperaSegundos", 10);

    /** Usuarios sembrados por backend/src/arranque/persistenciaMemoria.js (PERSISTENCIA=memoria). */
    public static final String EMPLEADO_CORREO = "admin@bichomania.com";
    public static final String EMPLEADO_CLAVE = "Admin1234";
    public static final String CLIENTE_DEMO_CORREO = "cliente@gmail.com";
    public static final String CLIENTE_DEMO_CLAVE = "Cliente123";
    public static final String PRODUCTO_SEMILLA = "Camiseta Alianza Lima 2026";
    public static final int ID_PRODUCTO_SEMILLA = 1;

    private Config() {
    }

    private static String quitarBarraFinal(String url) {
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }
}
