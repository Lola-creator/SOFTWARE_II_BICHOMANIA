package bichomania.funcional.soporte;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;


public class ApiPruebas {
    private final String base;
    private final HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    public ApiPruebas(String base) {
        this.base = base;
    }

    // ---------- Identidad ----------
    public void registrar(ClienteDePrueba c) {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("correo_electronico", c.correo);
        datos.put("nombre", c.nombre);
        datos.put("apellido_paterno", c.apellido);
        datos.put("telefono", c.telefono);
        datos.put("dni", c.dni);
        datos.put("contrasena", c.clave);
        enviar("POST", "/registrar", null, datos);
    }

    public String loginCliente(String correo, String clave) {
        return (String) Json.objeto(enviar("POST", "/login/user", null, Map.of("correo", correo, "password", clave))).get("token");
    }

    public String loginEmpleado() {
        return (String) Json.objeto(enviar("POST", "/login/employee", null,
                Map.of("correo", Config.EMPLEADO_CORREO, "password", Config.EMPLEADO_CLAVE))).get("token");
    }

    // ---------- Carrito ----------
    public void agregarAlCarrito(String token, int idProducto, int cantidad) {
        enviar("POST", "/carrito/agregar", token, Map.of("id_producto", idProducto, "cantidad", cantidad));
    }

    public int idCarrito(String token) {
        return entero(Json.objeto(enviar("GET", "/carrito", token, null)).get("id_carrito"));
    }

    public int agregarDireccion(String token, String calle) {
        int idPais = idPorNombre(Json.lista(enviar("GET", "/paises", null, null)), "id_pais", "nombre", "Perú");
        int idCiudad = idPorNombre(Json.lista(enviar("GET", "/ciudades?id_pais=" + idPais, null, null)), "id_ciudad", "nombre", "Lima");
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("distrito", "Miraflores");
        datos.put("calle", calle);
        datos.put("referencia", "Frente al parque");
        datos.put("codigo_postal", "15074");
        datos.put("id_ciudad", idCiudad);
        return entero(Json.objeto(enviar("POST", "/direccionAgregar", token, datos)).get("id_direccion"));
    }

      public int crearPedidoPendiente(ClienteDePrueba cliente) {
        agregarAlCarrito(cliente.token, Config.ID_PRODUCTO_SEMILLA, 1);
        int idCarrito = idCarrito(cliente.token);
        int idDireccion = agregarDireccion(cliente.token, "Av. Pedido " + System.nanoTime());
        Map<String, Object> datos = Map.of("id_carrito", idCarrito, "id_direccion", idDireccion);
        return entero(Json.objeto(enviar("POST", "/pedido/crear", cliente.token, datos)).get("id_pedido"));
    }

    public void pagar(String token, int idPedido, double monto) {
        enviar("POST", "/pagos/registrar", token, Map.of("id_pedido", idPedido, "metodo_pago", "paypal", "monto", monto));
    }

    public int crearProducto(String nombre, double precio) {
        return crearProducto(nombre, precio, 1, 1, 2, 1);
    }

    public int crearProducto(String nombre, double precio, int idCategoria, int idCompetencia, int idMarca, int idEquipo) {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("nombre", nombre);
        datos.put("caracteristica", "Talla L");
        datos.put("precio", precio);
        datos.put("id_categoria", idCategoria);
        datos.put("id_competencia", idCompetencia);
        datos.put("id_marca", idMarca);
        datos.put("id_equipo", idEquipo);
        enviarFormulario("/productos/agregar", loginEmpleado(), datos, "imagen",
                Paths.get("src", "test", "resources", "camiseta.png"), "image/png");
        return idProducto(nombre);
    }

    public int idProducto(String nombre) {
        for (Map<String, Object> p : Json.lista(enviar("GET", "/productos", null, null))) {
            if (nombre.equals(p.get("nombre_producto"))) return entero(p.get("id_producto"));
        }
        throw new IllegalStateException("No existe el producto " + nombre);
    }

    public boolean existeProducto(String nombre) {
        return Json.lista(enviar("GET", "/productos", null, null)).stream().anyMatch(p -> nombre.equals(p.get("nombre_producto")));
    }

    public int crearClasificacion(String tipo, String nombre, String pais) {
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("nombre", nombre);
        if (pais != null) datos.put("pais", pais);
        return entero(Json.objeto(enviar("POST", "/" + tipo, loginEmpleado(), datos)).get("id"));
    }

    public List<Map<String, Object>> listar(String ruta) {
        return Json.lista(enviar("GET", ruta, null, null));
    }

    public int crearEncuestaActiva(String descripcion) {
        String token = loginEmpleado();
        int idEmpleado = idDelToken(token);
        Map<String, Object> datos = new LinkedHashMap<>();
        datos.put("fecha_inicio", LocalDate.now().minusDays(1).toString());
        datos.put("fecha_fin", LocalDate.now().plusDays(7).toString());
        datos.put("descripcion", descripcion);
        datos.put("id_empleado", idEmpleado);
        String cuerpo = Json.escribir(datos).replaceFirst("}$",
                ",\"opciones\":[{\"opcion_equipo\":\"Alianza Lima\",\"opcion_liga\":\"Liga 1\",\"categoria\":\"Camisetas\"},"
                        + "{\"opcion_equipo\":\"Real Madrid\",\"opcion_liga\":\"Champions League\",\"categoria\":\"Camisetas\"}]}");
        enviarTexto("POST", "/crear_encuesta", token, cuerpo);
        for (Map<String, Object> e : Json.lista(enviar("GET", "/encuestas?id_empleado=" + idEmpleado, token, null))) {
            if (descripcion.equals(e.get("descripcion"))) return entero(e.get("id_encuesta"));
        }
        throw new IllegalStateException("No se encontró la encuesta creada: " + descripcion);
    }

  
    public static int idDelToken(String token) {
        String carga = new String(Base64.getUrlDecoder().decode(token.split("\\.")[1]), StandardCharsets.UTF_8);
        return entero(Json.objeto(carga).get("id"));
    }

    private static int idPorNombre(List<Map<String, Object>> filas, String campoId, String campoNombre, String nombre) {
        return filas.stream().filter(f -> nombre.equals(f.get(campoNombre))).findFirst()
                .map(f -> entero(f.get(campoId)))
                .orElseThrow(() -> new IllegalStateException("No existe " + nombre + " en " + filas));
    }

    private static int entero(Object valor) {
        if (valor == null) throw new IllegalStateException("Se esperaba un id y llegó null");
        return valor instanceof Number ? ((Number) valor).intValue() : Integer.parseInt(valor.toString());
    }

    public String enviar(String metodo, String ruta, String token, Map<String, ?> cuerpo) {
        return enviarTexto(metodo, ruta, token, cuerpo == null ? null : Json.escribir(cuerpo));
    }


    public String enviarFormulario(String ruta, String token, Map<String, ?> campos, String campoArchivo, Path archivo, String tipo) {
        String limite = "----bichomania" + System.nanoTime();
        try {
            ByteArrayOutputStream cuerpo = new ByteArrayOutputStream();
            for (Map.Entry<String, ?> c : campos.entrySet()) {
                cuerpo.write(("--" + limite + "\r\nContent-Disposition: form-data; name=\"" + c.getKey() + "\"\r\n\r\n"
                        + c.getValue() + "\r\n").getBytes(StandardCharsets.UTF_8));
            }
            cuerpo.write(("--" + limite + "\r\nContent-Disposition: form-data; name=\"" + campoArchivo + "\"; filename=\""
                    + archivo.getFileName() + "\"\r\nContent-Type: " + tipo + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            cuerpo.write(Files.readAllBytes(archivo));
            cuerpo.write(("\r\n--" + limite + "--\r\n").getBytes(StandardCharsets.UTF_8));
            HttpRequest req = HttpRequest.newBuilder(URI.create(base + ruta)).timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + token)
                    .header("Content-Type", "multipart/form-data; boundary=" + limite)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(cuerpo.toByteArray())).build();
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 400) throw new IllegalStateException("POST " + ruta + " → " + res.statusCode() + ": " + res.body());
            return res.body();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }

    private String enviarTexto(String metodo, String ruta, String token, String cuerpo) {
        HttpRequest.Builder req = HttpRequest.newBuilder(URI.create(base + ruta)).timeout(Duration.ofSeconds(10));
        if (token != null) req.header("Authorization", "Bearer " + token);
        if (cuerpo != null) req.header("Content-Type", "application/json");
        req.method(metodo, cuerpo == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(cuerpo));
        try {
            HttpResponse<String> res = http.send(req.build(), HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 400) {
                throw new IllegalStateException(metodo + " " + ruta + " → " + res.statusCode() + ": " + res.body());
            }
            return res.body();
        } catch (IOException e) {
            throw new IllegalStateException("¿Está el backend levantado en " + base + "? " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }
}
