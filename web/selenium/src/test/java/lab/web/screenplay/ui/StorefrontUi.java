package lab.web.screenplay.ui;

import org.openqa.selenium.By;

/** UI targets for the storefront. Prefers labels and data-test attributes over layout-dependent selectors. */
public final class StorefrontUi {

    public static final By USERNAME = By.id("username");
    public static final By PASSWORD = By.id("password");
    public static final By LOGIN_BUTTON = By.cssSelector("[data-test='login-button']");
    public static final By LOGIN_ERROR = By.id("login-error");
    public static final By CATALOG_HEADING = By.id("catalog-title");
    public static final By CART_COUNT = By.cssSelector("[data-test='cart-count']");
    public static final By CART_SUBTOTAL = By.cssSelector("[data-test='cart-subtotal']");
    public static final By CARD_NUMBER = By.id("card-number");
    public static final By PLACE_ORDER = By.cssSelector("[data-test='checkout-button']");
    public static final By CHECKOUT_ERROR = By.id("checkout-error");
    public static final By CONFIRMATION_HEADING = By.id("confirmation-title");
    public static final By ORDER_TOTAL = By.cssSelector("[data-test='order-total']");
    public static final By ORDER_SHIPPING = By.id("order-shipping");

    private StorefrontUi() {
    }

    public static By addToCart(String productName) {
        // Accessible names read "Add to cart: <product>" or "Sold out: <product>".
        return By.cssSelector("button[aria-label$=': " + productName + "']");
    }
}
