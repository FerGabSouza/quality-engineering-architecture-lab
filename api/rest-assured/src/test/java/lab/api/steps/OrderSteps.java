package lab.api.steps;

import static lab.api.assertions.ProblemAssert.assertThatProblem;
import static lab.api.builders.OrderRequestBuilder.anOrder;
import static org.hamcrest.Matchers.equalTo;

import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import java.util.List;
import java.util.Map;
import lab.api.builders.OrderRequestBuilder;
import lab.api.client.ShopApi;

public class OrderSteps {

    private final ScenarioContext context;

    public OrderSteps(ScenarioContext context) {
        this.context = context;
    }

    @Given("I am authenticated as {string}")
    public void authenticatedAs(String username) {
        context.shop(new ShopApi().authenticateAs(username));
    }

    @When("I order the following items paying with card {string}:")
    public void orderItems(String card, List<Map<String, String>> rows) {
        OrderRequestBuilder order = anOrder().paidWith(card);
        rows.forEach(row -> order.with(Integer.parseInt(row.get("product")), Integer.parseInt(row.get("quantity"))));
        context.lastResponse(context.shop().placeOrder(order.build()));
    }

    @When("I order {int} unit(s) of product {int} paying with card {string}")
    public void orderSingle(int quantity, int productId, String card) {
        context.lastResponse(context.shop().placeOrder(anOrder().with(productId, quantity).paidWith(card).build()));
    }

    @Then("the order is confirmed")
    public void orderConfirmed() {
        context.lastResponse().then().statusCode(201).body("status", equalTo("CONFIRMED"));
    }

    @Then("the order totals in cents are:")
    public void orderTotals(List<Map<String, Integer>> expected) {
        Map<String, Integer> totals = expected.getFirst();
        context.lastResponse().then()
                .body("subtotalCents", equalTo(totals.get("subtotal")))
                .body("discountCents", equalTo(totals.get("discount")))
                .body("shippingCents", equalTo(totals.get("shipping")))
                .body("totalCents", equalTo(totals.get("total")));
    }

    @Then("the API answers {int} with problem {string}")
    public void answersWithProblem(int status, String problem) {
        assertThatProblem(context.lastResponse()).hasStatus(status).hasType(problem);
    }
}
