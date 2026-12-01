package bichomania.funcional.soporte;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class Json {
    private final String texto;
    private int pos;

    private Json(String texto) {
        this.texto = texto;
    }

    public static Object leer(String texto) {
        Json json = new Json(texto);
        json.saltarEspacios();
        return json.valor();
    }

    @SuppressWarnings("unchecked")
    public static Map<String, Object> objeto(String texto) {
        return (Map<String, Object>) leer(texto);
    }

    @SuppressWarnings("unchecked")
    public static List<Map<String, Object>> lista(String texto) {
        return (List<Map<String, Object>>) leer(texto);
    }

    public static String escribir(Map<String, ?> datos) {
        StringBuilder sb = new StringBuilder("{");
        for (Map.Entry<String, ?> e : datos.entrySet()) {
            if (sb.length() > 1) sb.append(',');
            sb.append(cadena(e.getKey())).append(':');
            Object v = e.getValue();
            sb.append(v instanceof Number || v instanceof Boolean ? v.toString() : v == null ? "null" : cadena(v.toString()));
        }
        return sb.append('}').toString();
    }

    private static String cadena(String s) {
        return "\"" + s.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }

    private void saltarEspacios() {
        while (pos < texto.length() && Character.isWhitespace(texto.charAt(pos))) pos++;
    }

    private Object valor() {
        saltarEspacios();
        char c = texto.charAt(pos);
        if (c == '{') return leerObjeto();
        if (c == '[') return leerLista();
        if (c == '"') return leerCadena();
        if (texto.startsWith("true", pos)) { pos += 4; return Boolean.TRUE; }
        if (texto.startsWith("false", pos)) { pos += 5; return Boolean.FALSE; }
        if (texto.startsWith("null", pos)) { pos += 4; return null; }
        int inicio = pos;
        while (pos < texto.length() && "+-0123456789.eE".indexOf(texto.charAt(pos)) >= 0) pos++;
        return Double.parseDouble(texto.substring(inicio, pos));
    }

    private Map<String, Object> leerObjeto() {
        Map<String, Object> mapa = new LinkedHashMap<>();
        pos++;
        saltarEspacios();
        if (texto.charAt(pos) == '}') { pos++; return mapa; }
        while (true) {
            saltarEspacios();
            String clave = leerCadena();
            saltarEspacios();
            pos++; // ':'
            mapa.put(clave, valor());
            saltarEspacios();
            if (texto.charAt(pos++) == '}') return mapa;
        }
    }

    private List<Object> leerLista() {
        List<Object> lista = new ArrayList<>();
        pos++;
        saltarEspacios();
        if (texto.charAt(pos) == ']') { pos++; return lista; }
        while (true) {
            lista.add(valor());
            saltarEspacios();
            if (texto.charAt(pos++) == ']') return lista;
        }
    }

    private String leerCadena() {
        StringBuilder sb = new StringBuilder();
        pos++;
        while (true) {
            char c = texto.charAt(pos++);
            if (c == '"') return sb.toString();
            if (c == '\\') {
                char e = texto.charAt(pos++);
                if (e == 'u') { sb.append((char) Integer.parseInt(texto.substring(pos, pos + 4), 16)); pos += 4; }
                else sb.append(e == 'n' ? '\n' : e == 't' ? '\t' : e == 'r' ? '\r' : e);
            } else {
                sb.append(c);
            }
        }
    }
}
