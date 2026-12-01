package bichomania.funcional.identidad;

import bichomania.funcional.soporte.ClienteDePrueba;
import bichomania.funcional.soporte.Config;
import bichomania.funcional.soporte.PruebaBase;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

@DisplayName("FUN-03 Login y logout")
class LoginTest extends PruebaBase {

    @Test
    @DisplayName("Desde el inicio, 'Cliente' abre el login de clientes y 'Empleado' el de empleados")
    void botonesDelInicio() {
        abrir("/");
        clic(boton("Cliente"));
        esperarRuta("/login-user");
        abrir("/");
        clic(boton("Empleado"));
        esperarRuta("/login-employee");
    }

    @Test
    @DisplayName("Cliente con datos correctos entra al catálogo y se guarda el token")
    void clienteValido() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        iniciarSesionPorPantalla("/login-user", c.correo, c.clave);
        esperarRuta("/productos");
        assertNotNull(tokenGuardado(), "sesion.js debe guardar el token en localStorage");
    }

    @Test
    @DisplayName("Cliente con contraseña incorrecta ve el error y no entra")
    void clienteClaveIncorrecta() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        iniciarSesionPorPantalla("/login-user", c.correo, "Incorrecta99");
        assertEquals("Contraseña incorrecta", aceptarAlerta());
        esperarRuta("/login-user");
        assertNull(tokenGuardado());
    }

    @Test
    @DisplayName("Correo no registrado muestra 'Usuario no encontrado'")
    void clienteInexistente() {
        iniciarSesionPorPantalla("/login-user", ClienteDePrueba.nuevo().correo, "Prueba123");
        assertEquals("Usuario no encontrado", aceptarAlerta());
    }

    @Test
    @DisplayName("El botón 'Mostrar contraseña' cambia el campo a texto")
    void mostrarContrasena() {
        abrir("/login-user");
        escribir(By.name("password"), "Secreta123");
        assertEquals("password", visible(By.name("password")).getAttribute("type"));
        clic(By.cssSelector("[aria-label='Mostrar contraseña']"));
        espera.until(d -> "text".equals(d.findElement(By.name("password")).getAttribute("type")));
    }

    @Test
    @DisplayName("Empleado con datos correctos entra a la gestión de encuestas")
    void empleadoValido() {
        iniciarSesionPorPantalla("/login-employee", Config.EMPLEADO_CORREO, Config.EMPLEADO_CLAVE);
        esperarRuta("/encuestas");
        visible(boton("Editar Productos"));
        visible(boton("Modificar Items"));
    }

    @Test
    @DisplayName("Un cliente no puede entrar por el login de empleados")
    void clienteEnLoginEmpleado() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        iniciarSesionPorPantalla("/login-employee", c.correo, c.clave);
        assertEquals("Empleado no encontrado", aceptarAlerta());
        esperarRuta("/login-employee");
    }

    @Test
    @DisplayName("Cerrar sesión borra el token y vuelve al inicio")
    void cerrarSesion() {
        ClienteDePrueba c = ClienteDePrueba.registradoPorApi(api);
        iniciarSesionPorPantalla("/login-user", c.correo, c.clave);
        esperarRuta("/productos");
        clic(By.xpath("//button[img[@alt='logout']]"));
        esperarRuta("/");
        assertNull(tokenGuardado());
    }
}
