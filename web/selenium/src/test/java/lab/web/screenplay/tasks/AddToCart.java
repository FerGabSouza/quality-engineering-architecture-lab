package lab.web.screenplay.tasks;

import static lab.web.screenplay.ui.StorefrontUi.CART_COUNT;
import static lab.web.screenplay.ui.StorefrontUi.addToCart;

import lab.web.screenplay.core.BrowseTheWeb;
import lab.web.screenplay.core.Task;

public final class AddToCart {

    private AddToCart() {
    }

    public static Task units(int quantity, String productName) {
        return actor -> {
            BrowseTheWeb browser = BrowseTheWeb.as(actor);
            for (int i = 0; i < quantity; i++) {
                int before = Integer.parseInt(browser.textOf(CART_COUNT));
                browser.click(addToCart(productName));
                browser.waitForText(CART_COUNT, String.valueOf(before + 1));
            }
        };
    }
}
