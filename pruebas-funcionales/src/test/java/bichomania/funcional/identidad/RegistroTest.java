package bichomania.funcional.identidad;

import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** FUN-02 · Registro de clientes (pantalla /registro). Responsable: lola-creator */
@DisplayName("FUN-02 Registro de clientes")
class RegistroTest extends PruebaBase {

    private void llenarFormulario(ClienteDePrueba c, String correo, String dni, String telefono, String clave) {
        abrir("/registro");
        escribir(By.name("correo_electronico"), correo);
        escribir(By.name("nombre"), c.nombre);
        escribir(By.name("apellido_paterno"), c.apellido);
        escribir(By.name("telefono"), telefono);
        escribir(By.name("dni"), dni);
        escribir(By.name("contrasena"), clave);
        clic(boton("REGISTRARME"));
    }

    @Test
    @DisplayName("Registro válido muestra éxito y lleva al login de clientes")
    void registroValido() {
        ClienteDePrueba c = ClienteDePrueba.nuevo();
        llenarFormulario(c, c.correo, c.dni, c.telefono, c.clave);
        assertEquals("Usuario registrado exitosamente", aceptarAlerta());
        esperarRuta("/login-user");
    }

    @Test
    @DisplayName("El cliente recién registrado puede iniciar sesión")
    void registradoPuedeIniciarSesion() {
        ClienteDePrueba c = ClienteDePrueba.nuevo();
        llenarFormulario(c, c.correo, c.dni, c.telefono, c.clave);
        aceptarAlerta();
        esperarRuta("/login-user");
        escribir(By.name("correo"), c.correo);
        escribir(By.name("password"), c.clave);
        clic(boton("Ingresar"));
        esperarRuta("/productos");
    }

    @Test
    @DisplayName("Correo que no es @gmail.com se rechaza")
    void correoNoGmail() {
        ClienteDePrueba c = ClienteDePrueba.nuevo();
        llenarFormulario(c, c.correo.replace("@gmail.com", "@hotmail.com"), c.dni, c.telefono, c.clave);
        assertEquals("El correo debe terminar en @gmail.com", aceptarAlerta());
        esperarRuta("/registro");
    }

    @Test
    @DisplayName("DNI que no tiene 8 dígitos se rechaza")
    void dniInvalido() {
        ClienteDePrueba c = ClienteDePrueba.nuevo();
        llenarFormulario(c, c.correo, "1234", c.telefono, c.clave);
        assertEquals("El DNI debe tener exactamente 8 números", aceptarAlerta());
    }

    @Test
    @DisplayName("Teléfono que no tiene 9 dígitos se rechaza")
    void telefonoInvalido() {
        ClienteDePrueba c = ClienteDePrueba.nuevo();
        llenarFormulario(c, c.correo, c.dni, "12345", c.clave);
        assertEquals("El teléfono debe tener exactamente 9 números", aceptarAlerta());
    }

    @Test
    @DisplayName("Contraseña sin mayúscula se rechaza")
    void claveDebil() {
        ClienteDePrueba c = ClienteDePrueba.nuevo();
        llenarFormulario(c, c.correo, c.dni, c.telefono, "minuscula1");
        assertEquals("La contraseña debe tener mínimo 8 caracteres y al menos una mayúscula", aceptarAlerta());
    }

    @Test
    @DisplayName("Correo ya registrado se rechaza (mensaje del backend)")
    void correoDuplicado() {
        ClienteDePrueba existente = ClienteDePrueba.registradoPorApi(api);
        ClienteDePrueba otro = ClienteDePrueba.nuevo();
        llenarFormulario(otro, existente.correo, otro.dni, otro.telefono, otro.clave);
        assertEquals("El correo ya está registrado", aceptarAlerta());
        esperarRuta("/registro");
    }
}
