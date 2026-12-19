package lab.web.screenplay.core;

import java.time.Duration;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

/** The ability to use a browser. All element access goes through explicit waits. */
public final class BrowseTheWeb {

    private static final Duration TIMEOUT = Duration.ofSeconds(10);

    private final WebDriver driver;
    private final String baseUrl;

    private BrowseTheWeb(WebDriver driver, String baseUrl) {
        this.driver = driver;
        this.baseUrl = baseUrl;
    }

    public static BrowseTheWeb with(WebDriver driver, String baseUrl) {
        return new BrowseTheWeb(driver, baseUrl);
    }

    public static BrowseTheWeb as(Actor actor) {
        return actor.abilityTo(BrowseTheWeb.class);
    }

    public void open(String path) {
        driver.get(baseUrl + path);
    }

    public WebElement visible(By target) {
        return waiting().until(ExpectedConditions.visibilityOfElementLocated(target));
    }

    public WebElement clickable(By target) {
        return waiting().until(ExpectedConditions.elementToBeClickable(target));
    }

    public void type(By target, String text) {
        WebElement element = visible(target);
        element.clear();
        element.sendKeys(text);
    }

    public void click(By target) {
        clickable(target).click();
    }

    public String textOf(By target) {
        return visible(target).getText();
    }

    /** Waits until the element has non-empty text, for messages filled asynchronously. */
    public String eventualTextOf(By target) {
        return waiting().until(driver -> {
            String text = driver.findElement(target).getText();
            return text.isBlank() ? null : text;
        });
    }

    public void waitForText(By target, String expected) {
        waiting().until(ExpectedConditions.textToBe(target, expected));
    }

    public WebDriverWait waiting() {
        return new WebDriverWait(driver, TIMEOUT);
    }

    public WebDriver driver() {
        return driver;
    }
}
