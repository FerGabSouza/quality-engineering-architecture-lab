package lab.web.screenplay.tasks;

import static lab.web.screenplay.ui.StorefrontUi.LOGIN_BUTTON;
import static lab.web.screenplay.ui.StorefrontUi.PASSWORD;
import static lab.web.screenplay.ui.StorefrontUi.USERNAME;

import lab.web.screenplay.core.BrowseTheWeb;
import lab.web.screenplay.core.Task;

public final class Login {

    private Login() {
    }

    public static Task as(String username, String password) {
        return actor -> {
            BrowseTheWeb browser = BrowseTheWeb.as(actor);
            browser.open("/");
            browser.type(USERNAME, username);
            browser.type(PASSWORD, password);
            browser.click(LOGIN_BUTTON);
        };
    }
}
