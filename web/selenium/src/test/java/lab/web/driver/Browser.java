package lab.web.driver;

import java.util.function.Supplier;
import org.openqa.selenium.Capabilities;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.firefox.FirefoxOptions;

/** Strategy per browser: each constant knows how to build its own capabilities. */
public enum Browser {
    CHROME(() -> new ChromeOptions().addArguments("--headless=new", "--window-size=1280,900", "--disable-dev-shm-usage")),
    FIREFOX(() -> new FirefoxOptions().addArguments("-headless", "--width=1280", "--height=900"));

    private final Supplier<Capabilities> options;

    Browser(Supplier<Capabilities> options) {
        this.options = options;
    }

    public Capabilities capabilities() {
        return options.get();
    }

    public static Browser fromName(String name) {
        return valueOf(name.trim().toUpperCase());
    }
}
