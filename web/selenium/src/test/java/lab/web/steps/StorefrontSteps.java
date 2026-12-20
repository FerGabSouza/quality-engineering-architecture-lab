package lab.web.steps;

import static org.assertj.core.api.Assertions.assertThat;

import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import java.util.List;
import java.util.Map;
import lab.web.screenplay.questions.TheStorefront;
import lab.web.screenplay.tasks.AddToCart;
import lab.web.screenplay.tasks.Checkout;
import lab.web.screenplay.tasks.Login;

public class StorefrontSteps {

    private static final String PASSWORD = requiredEnv("LAB_USER_PASSWORD");

    private static String requiredEnv(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(name + " is not set: run 'make vault' or see docs/security/secrets.md");
        }
        return value;
    }

    private final WebContext context;

    public StorefrontSteps(WebContext context) {
        this.context = context;
    }

    @Given("the customer signs in as {string}")
    public void signIn(String username) {
        context.actor().attemptsTo(Login.as(username, PASSWORD));
        assertThat(context.actor().asksFor(TheStorefront.catalogIsVisible())).isTrue();
    }

    @When("{string} tries to sign in")
    public void triesToSignIn(String username) {
        context.actor().attemptsTo(Login.as(username, PASSWORD));
    }

    @When("the customer adds to the cart:")
    public void addsToCart(List<Map<String, String>> rows) {
        rows.forEach(row -> context.actor().attemptsTo(
                AddToCart.units(Integer.parseInt(row.get("quantity")), row.get("product"))));
    }

    @When("the customer pays with card {string}")
    public void paysWith(String card) {
        context.actor().attemptsTo(Checkout.payingWith(card));
    }

    @Then("the cart shows {int} item(s) with subtotal {string}")
    public void cartShows(int count, String subtotal) {
        assertThat(context.actor().asksFor(TheStorefront.cartCount())).isEqualTo(String.valueOf(count));
        assertThat(normalise(context.actor().asksFor(TheStorefront.cartSubtotal()))).isEqualTo(subtotal);
    }

    @Then("the order is confirmed with total {string} and shipping {string}")
    public void confirmed(String total, String shipping) {
        assertThat(normalise(context.actor().asksFor(TheStorefront.confirmedTotal()))).isEqualTo(total);
        assertThat(normalise(context.actor().asksFor(TheStorefront.confirmedShipping()))).isEqualTo(shipping);
    }

    @Then("the checkout shows the message {string}")
    public void checkoutMessage(String message) {
        assertThat(context.actor().asksFor(TheStorefront.checkoutError())).isEqualTo(message);
    }

    @Then("the cart still has {int} item(s)")
    public void cartStillHas(int count) {
        assertThat(context.actor().asksFor(TheStorefront.cartCount())).isEqualTo(String.valueOf(count));
    }

    @Then("the login form shows the message {string}")
    public void loginMessage(String message) {
        assertThat(context.actor().asksFor(TheStorefront.loginError())).isEqualTo(message);
    }

    /** Intl currency output uses a non-breaking space; feature files use a plain one. */
    private static String normalise(String text) {
        return text.replace('\u00a0', ' ');
    }
}
