package lab.api.tests;

import static lab.api.builders.OrderRequestBuilder.anOrder;
import static org.awaitility.Awaitility.await;
import static org.hamcrest.Matchers.containsInAnyOrder;

import io.qameta.allure.Feature;
import java.time.Duration;
import lab.api.client.ShopApi;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/**
 * Crosses PostgreSQL -> RabbitMQ -> worker -> MongoDB through the public API.
 * Polls with a deadline instead of sleeping, because delivery is asynchronous.
 */
@Feature("Order events")
@Tag("integration")
class OrderEventsIntegrationTest {

    private final ShopApi shop = new ShopApi().authenticateAs("standard_user");

    @Test
    void confirmedOrderProducesAnAuditTrail() {
        String id = shop.placeOrder(anOrder().with(2, 1).build()).then().statusCode(201).extract().path("id");

        await().atMost(Duration.ofSeconds(10)).pollInterval(Duration.ofMillis(200)).untilAsserted(() ->
                shop.orderEvents(id).then()
                        .statusCode(200)
                        .body("items.type", containsInAnyOrder("ORDER_CONFIRMED", "CUSTOMER_NOTIFIED")));
    }
}
