package bichomania.funcional.soporte;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.openqa.selenium.Alert;
import org.openqa.selenium.By;
import org.openqa.selenium.ElementClickInterceptedException;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.NoSuchElementException;
import org.openqa.selenium.StaleElementReferenceException;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.util.List;

public abstract class PruebaBase {
    protected static final ApiPruebas api = new ApiPruebas(Config.URL_API);
    protected WebDriver driver;
    protected WebDriverWait espera;

    @BeforeEach
    void abrirNavegador() {
        ChromeOptions opciones = new ChromeOptions();
        if (Config.HEADLESS) opciones.addArguments("--headless=new");
        opciones.addArguments("--no-sandbox", "--disable-dev-shm-usage", "--window-size=1400,1000",
                "--disable-search-engine-choice-screen", "--remote-allow-origins=*");
        driver = new ChromeDriver(opciones);
        espera = new WebDriverWait(driver, Duration.ofSeconds(Config.ESPERA_SEGUNDOS));
    }

    @AfterEach
    void cerrarNavegador() {
        if (driver != null) driver.quit();
    }

    protected void abrir(String ruta) {
        driver.get(Config.URL_BASE + ruta);
    }

    protected void esperarRuta(String ruta) {
        espera.withMessage("Se esperaba llegar a " + ruta + " (url actual: " + driver.getCurrentUrl() + ")")
                .until(d -> rutaActual().equals(ruta));
    }

    protected String rutaActual() {
        String url = driver.getCurrentUrl().replace(Config.URL_BASE, "");
        int q = url.indexOf('?');
        String ruta = q >= 0 ? url.substring(0, q) : url;
        // "serve -s" redirige /registro -> /registro/ porque en public/ hay una carpeta "registro" (imágenes):
        // para las pruebas /registro y /registro/ son la misma pantalla.
        return ruta.length() > 1 && ruta.endsWith("/") ? ruta.substring(0, ruta.length() - 1) : ruta;
    }

    protected void iniciarSesionPorPantalla(String rutaLogin, String correo, String clave) {
        abrir(rutaLogin);
        escribir(By.name("correo"), correo);
        escribir(By.name("password"), clave);
        clic(boton("Ingresar"));
    }
    protected void entrarConToken(String token, String ruta) {
        abrir("/");
        ((JavascriptExecutor) driver).executeScript("window.localStorage.setItem('token', arguments[0]);", token);
        abrir(ruta);
    }

    protected void entrarComoEmpleado(String ruta) {
        entrarConToken(api.loginEmpleado(), ruta);
    }

    protected String tokenGuardado() {
        return (String) ((JavascriptExecutor) driver).executeScript("return window.localStorage.getItem('token');");
    }

    protected By boton(String texto) {
        return By.xpath("//button[normalize-space()=" + literal(texto) + "]");
    }

    protected By texto(String texto) {
      
        String t = literal(texto);
        return By.xpath("//*[contains(normalize-space(.)," + t + ") and not(*[contains(normalize-space(.)," + t + ")])]");
    }

    protected By tarjeta(String textoDentro, String etiquetaTitulo) {
        return By.xpath("//*[" + etiquetaTitulo + "[normalize-space()=" + literal(textoDentro) + "]]");
    }

    protected WebElement visible(By by) {
        return espera.withMessage("No apareció " + by).until(ExpectedConditions.visibilityOfElementLocated(by));
    }

    protected void esperarTexto(String t) {
        visible(texto(t));
    }

    protected void esperarQueDesaparezca(By by) {
        espera.withMessage("Seguía visible " + by).until(ExpectedConditions.invisibilityOfElementLocated(by));
    }

    protected boolean existe(By by) {
        return !driver.findElements(by).isEmpty();
    }

    protected void clic(By by) {
        WebElement e = espera.withMessage("No se pudo hacer clic en " + by)
                .until(ExpectedConditions.elementToBeClickable(by));
        try {
            e.click();
        } catch (ElementClickInterceptedException | StaleElementReferenceException ex) {
            ((JavascriptExecutor) driver).executeScript("arguments[0].click();", driver.findElement(by));
        }
    }

    protected void clicDentro(WebElement contenedor, String textoBoton) {
        WebElement b = contenedor.findElement(By.xpath(".//button[normalize-space()=" + literal(textoBoton) + "]"));
        ((JavascriptExecutor) driver).executeScript("arguments[0].scrollIntoView({block:'center'});", b);
        b.click();
    }

    protected void escribir(By by, String valor) {
        WebElement e = visible(by);
        e.clear();
        e.sendKeys(valor);
    }

    protected void escribirFecha(By by, java.time.LocalDate fecha) {
        WebElement e = visible(by);
        ((JavascriptExecutor) driver).executeScript(
                "const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;"
                        + "set.call(arguments[0], arguments[1]);"
                        + "arguments[0].dispatchEvent(new Event('input', { bubbles: true }));", e, fecha.toString());
    }

    protected void seleccionar(By by, String textoVisible) {
        espera.withMessage("El select " + by + " no tiene la opción '" + textoVisible + "'")
                .until(d -> {
                    try {
                        return d.findElement(by).findElements(By.xpath(".//option[normalize-space()=" + literal(textoVisible) + "]")).size() > 0;
                    } catch (NoSuchElementException | StaleElementReferenceException ex) {
                        return false;
                    }
                });
        new Select(driver.findElement(by)).selectByVisibleText(textoVisible);
    }

    protected List<WebElement> todos(By by) {
        return driver.findElements(by);
    }

    protected String aceptarAlerta() {
        Alert alerta = espera.withMessage("No apareció ningún alert").until(ExpectedConditions.alertIsPresent());
        String mensaje = alerta.getText();
        alerta.accept();
        return mensaje;
    }

    protected void cancelarConfirmacion() {
        espera.until(ExpectedConditions.alertIsPresent()).dismiss();
    }

    protected String recurso(String nombre) {
        Path ruta = Paths.get("src", "test", "resources", nombre).toAbsolutePath();
        return ruta.toString();
    }

    protected static String literal(String s) {
        if (!s.contains("'")) return "'" + s + "'";
        if (!s.contains("\"")) return "\"" + s + "\"";
        return "concat('" + s.replace("'", "',\"'\",'") + "')";
    }
}