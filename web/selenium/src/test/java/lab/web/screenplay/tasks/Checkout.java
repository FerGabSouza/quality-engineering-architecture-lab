package lab.web.screenplay.tasks;

import static lab.web.screenplay.ui.StorefrontUi.CARD_NUMBER;
import static lab.web.screenplay.ui.StorefrontUi.PLACE_ORDER;

import lab.web.screenplay.core.BrowseTheWeb;
import lab.web.screenplay.core.Task;

public final class Checkout {

    private Checkout() {
    }

    public static Task payingWith(String cardNumber) {
        return actor -> {
            BrowseTheWeb browser = BrowseTheWeb.as(actor);
            browser.type(CARD_NUMBER, cardNumber);
            browser.click(PLACE_ORDER);
        };
    }
}
