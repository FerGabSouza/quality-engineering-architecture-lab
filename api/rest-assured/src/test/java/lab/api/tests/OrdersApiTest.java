package lab.api.tests;

import static lab.api.assertions.ProblemAssert.assertThatProblem;
import static lab.api.builders.OrderRequestBuilder.anOrder;
import static lab.api.support.Schemas.schema;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.startsWith;

import com.fasterxml.jackson.core.type.TypeReference;
import io.qameta.allure.Feature;
import io.restassured.response.Response;
import java.util.List;
import java.util.stream.Stream;
import lab.api.client.ShopApi;
import lab.api.config.TestData;
import lab.api.model.InvalidOrder;
import lab.api.model.PaymentScenario;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

@Feature("Orders")
@Tag("regression")
class OrdersApiTest {

    private final ShopApi shop = new ShopApi().authenticateAs("standard_user");

    static Stream<PaymentScenario> paymentScenarios() {
        return TestData.readList("shop/payment-scenarios.json", new TypeReference<List<PaymentScenario>>() { }).stream();
    }

    static Stream<InvalidOrder> invalidOrders() {
        return TestData.readList("shop/invalid-orders.json", new TypeReference<List<InvalidOrder>>() { }).stream();
    }

    @Test
    @Tag("smoke")
    void placesAnOrderAndReadsItBack() {
        Response created = shop.placeOrder(anOrder().with(6, 2).build());
        created.then()
                .statusCode(201)
                .header("Location", startsWith("/orders/"))
                .body(schema("order"))
                .body("status", equalTo("CONFIRMED"))
                .body("subtotalCents", equalTo(5980))
                .body("shippingCents", equalTo(990))
                .body("totalCents", equalTo(6970));

        String id = created.path("id");
        shop.order(id).then().statusCode(200).body("id", equalTo(id)).body("customer", equalTo("standard_user"));
    }

    @Test
    void appliesFreeShippingAndBulkDiscountRules() {
        // Product 5 belongs to the Playwright API concurrency test (test-data/README.md); product 2
        // has enough stock to tolerate parallel suites.
        shop.placeOrder(anOrder().with(6, 10).with(2, 1).build()).then()
                .statusCode(201)
                .body("subtotalCents", equalTo(34890))
                .body("discountCents", equalTo(1745))
                .body("shippingCents", equalTo(0))
                .body("totalCents", equalTo(33145));
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("paymentScenarios")
    void mapsPaymentGatewayOutcomes(PaymentScenario scenario) {
        Response response = shop.placeOrder(anOrder().with(6, 1).paidWith(scenario.cardNumber()).build());
        if (scenario.problemType() == null) {
            response.then().statusCode(scenario.expectedStatus());
            return;
        }
        var problem = assertThatProblem(response).hasStatus(scenario.expectedStatus()).hasType(scenario.problemType());
        if (scenario.reason() != null) {
            problem.hasField("reason", scenario.reason());
        }
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("invalidOrders")
    void rejectsInvalidOrders(InvalidOrder invalid) {
        assertThatProblem(shop.placeOrder(invalid.body()))
                .hasStatus(400)
                .hasType("validation-error")
                .reportsInvalidField(invalid.invalidField());
    }

    @Test
    void rejectsSoldOutProductsWithoutCharging() {
        assertThatProblem(shop.placeOrder(anOrder().with(8, 1).build()))
                .hasStatus(409)
                .hasType("out-of-stock")
                .hasField("productId", 8);
    }

    @Test
    void decrementsStockOnlyForConfirmedOrders() {
        // Product 3 is owned by this test, so it can be set up without affecting parallel tests.
        shop.setStock(3, 40);

        shop.placeOrder(anOrder().with(3, 3).paidWith("4000000000000002").build()).then().statusCode(402);
        assertThat(stockOf(3)).isEqualTo(40);

        shop.placeOrder(anOrder().with(3, 3).build()).then().statusCode(201);
        assertThat(stockOf(3)).isEqualTo(37);
    }

    @Test
    void requiresAuthentication() {
        assertThatProblem(new ShopApi().placeOrder(anOrder().build())).hasStatus(401).hasType("unauthorized");
    }

    @Test
    void doesNotExposeOrdersOfOtherCustomers() {
        String id = shop.placeOrder(anOrder().build()).then().statusCode(201).extract().path("id");
        assertThatProblem(new ShopApi().authenticateAs("bulk_buyer").order(id)).hasStatus(404);
    }

    private int stockOf(int productId) {
        return shop.product(productId).then().statusCode(200).extract().path("stock");
    }
}
