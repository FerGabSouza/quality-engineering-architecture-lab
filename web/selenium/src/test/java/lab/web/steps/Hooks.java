package lab.web.steps;

import io.cucumber.java.After;
import io.cucumber.java.Before;
import io.cucumber.java.Scenario;
import lab.web.driver.Browser;
import lab.web.driver.DriverFactory;
import lab.web.screenplay.core.Actor;
import lab.web.screenplay.core.BrowseTheWeb;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;

public class Hooks {

    static final String BASE_URL = System.getenv().getOrDefault("APP_BASE_URL", "http://localhost:3000");

    private final WebContext context;
    private WebDriver driver;

    public Hooks(WebContext context) {
        this.context = context;
    }

    @Before
    public void startBrowser() {
        // One browser per scenario keeps scenarios isolated and safe to run in parallel.
        driver = DriverFactory.create(Browser.fromName(System.getProperty("browser", "chrome")));
        context.actor(Actor.named("Ana").can(BrowseTheWeb.with(driver, BASE_URL)));
    }

    @After
    public void stopBrowser(Scenario scenario) {
        if (driver == null) {
            return;
        }
        try {
            if (scenario.isFailed()) {
                scenario.attach(((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES), "image/png", "failure");
            }
        } finally {
            driver.quit();
        }
    }
}
