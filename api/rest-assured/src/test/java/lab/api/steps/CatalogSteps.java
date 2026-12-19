package lab.api.steps;

import static org.assertj.core.api.Assertions.assertThat;

import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import java.util.List;
import java.util.Map;

public class CatalogSteps {

    private final ScenarioContext context;

    public CatalogSteps(ScenarioContext context) {
        this.context = context;
    }

    @When("I list all products")
    public void listAll() {
        context.lastResponse(context.shop().products(null));
    }

    @When("I list products in category {string}")
    public void listByCategory(String category) {
        context.lastResponse(context.shop().products(category));
    }

    @Then("every product has a positive price and non-negative stock")
    public void validPricesAndStock() {
        List<Map<String, Object>> items = items();
        assertThat(items).isNotEmpty().allSatisfy(item -> {
            assertThat((Integer) item.get("priceCents")).isPositive();
            assertThat((Integer) item.get("stock")).isNotNegative();
        });
    }

    @Then("I see {int} products")
    public void count(int expected) {
        assertThat(items()).hasSize(expected);
    }

    @Then("all of them belong to {string}")
    public void allInCategory(String category) {
        assertThat(items()).extracting(item -> item.get("category")).containsOnly(category);
    }

    private List<Map<String, Object>> items() {
        return context.lastResponse().then().statusCode(200).extract().jsonPath().getList("items");
    }
}
