package lab.api.tests;

import static lab.api.assertions.ProblemAssert.assertThatProblem;
import static lab.api.support.Schemas.schema;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;

import io.qameta.allure.Feature;
import lab.api.client.ShopApi;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

@Feature("Catalog")
@Tag("regression")
class CatalogApiTest {

    private final ShopApi shop = new ShopApi();

    @Test
    @Tag("smoke")
    @DisplayName("health endpoint reports every dependency as up")
    void healthIsUp() {
        shop.health().then()
                .statusCode(200)
                .body("status", equalTo("up"))
                .body("checks.postgres", equalTo("up"))
                .body("checks.mongodb", equalTo("up"))
                .body("checks.rabbitmq", equalTo("up"));
    }

    @Test
    @Tag("smoke")
    void listsTheSeededCatalogMatchingTheProductSchema() {
        shop.products(null).then()
                .statusCode(200)
                .body(schema("product-list"))
                .body("items", hasSize(greaterThanOrEqualTo(8)));
    }

    @ParameterizedTest(name = "category={0}")
    @ValueSource(strings = {"outdoor", "electronics"})
    void filtersByCategory(String category) {
        shop.products(category).then()
                .statusCode(200)
                .body("items.category", everyItem(equalTo(category)));
    }

    @Test
    void returnsASingleProduct() {
        shop.product(4).then()
                .statusCode(200)
                .body(schema("product"))
                .body("sku", equalTo("KBD-004"));
    }

    @ParameterizedTest(name = "id={0}")
    @ValueSource(strings = {"999999", "0", "abc", "1.5"})
    void unknownOrMalformedIdsReturnNotFound(String id) {
        assertThatProblem(shop.product(id)).hasStatus(404).hasType("not-found");
    }
}
