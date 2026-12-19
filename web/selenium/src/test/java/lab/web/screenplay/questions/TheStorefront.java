package lab.web.screenplay.questions;

import static lab.web.screenplay.ui.StorefrontUi.CART_COUNT;
import static lab.web.screenplay.ui.StorefrontUi.CART_SUBTOTAL;
import static lab.web.screenplay.ui.StorefrontUi.CATALOG_HEADING;
import static lab.web.screenplay.ui.StorefrontUi.CHECKOUT_ERROR;
import static lab.web.screenplay.ui.StorefrontUi.CONFIRMATION_HEADING;
import static lab.web.screenplay.ui.StorefrontUi.LOGIN_ERROR;
import static lab.web.screenplay.ui.StorefrontUi.ORDER_SHIPPING;
import static lab.web.screenplay.ui.StorefrontUi.ORDER_TOTAL;

import lab.web.screenplay.core.BrowseTheWeb;
import lab.web.screenplay.core.Question;

public final class TheStorefront {

    private TheStorefront() {
    }

    public static Question<Boolean> catalogIsVisible() {
        return actor -> BrowseTheWeb.as(actor).visible(CATALOG_HEADING).isDisplayed();
    }

    public static Question<String> cartCount() {
        return actor -> BrowseTheWeb.as(actor).textOf(CART_COUNT);
    }

    public static Question<String> cartSubtotal() {
        return actor -> BrowseTheWeb.as(actor).textOf(CART_SUBTOTAL);
    }

    public static Question<String> checkoutError() {
        return actor -> BrowseTheWeb.as(actor).eventualTextOf(CHECKOUT_ERROR);
    }

    public static Question<String> loginError() {
        return actor -> BrowseTheWeb.as(actor).eventualTextOf(LOGIN_ERROR);
    }

    public static Question<String> confirmedTotal() {
        return actor -> {
            BrowseTheWeb browser = BrowseTheWeb.as(actor);
            browser.visible(CONFIRMATION_HEADING);
            return browser.textOf(ORDER_TOTAL);
        };
    }

    public static Question<String> confirmedShipping() {
        return actor -> BrowseTheWeb.as(actor).textOf(ORDER_SHIPPING);
    }
}
