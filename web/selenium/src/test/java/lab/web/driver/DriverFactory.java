package lab.web.driver;

import java.net.MalformedURLException;
import java.net.URI;
import java.time.Duration;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.firefox.FirefoxDriver;
import org.openqa.selenium.firefox.FirefoxOptions;
import org.openqa.selenium.remote.RemoteWebDriver;

/**
 * Creates a driver for the configured browser. With SELENIUM_REMOTE_URL set (CI and docker
 * compose "grid" profile) sessions run on Selenium Grid; otherwise Selenium Manager resolves
 * a local driver.
 */
public final class DriverFactory {

    private DriverFactory() {
    }

    public static WebDriver create(Browser browser) {
        String remote = System.getenv("SELENIUM_REMOTE_URL");
        WebDriver driver = remote == null ? local(browser) : remote(remote, browser);
        // Explicit waits only; an implicit wait would silently stretch every negative check.
        driver.manage().timeouts().implicitlyWait(Duration.ZERO);
        driver.manage().timeouts().pageLoadTimeout(Duration.ofSeconds(30));
        return driver;
    }

    private static WebDriver local(Browser browser) {
        return switch (browser) {
            case CHROME -> new ChromeDriver((ChromeOptions) browser.capabilities());
            case FIREFOX -> new FirefoxDriver((FirefoxOptions) browser.capabilities());
        };
    }

    private static WebDriver remote(String url, Browser browser) {
        try {
            return new RemoteWebDriver(URI.create(url).toURL(), browser.capabilities());
        } catch (MalformedURLException e) {
            throw new IllegalArgumentException("Invalid SELENIUM_REMOTE_URL: " + url, e);
        }
    }
}
