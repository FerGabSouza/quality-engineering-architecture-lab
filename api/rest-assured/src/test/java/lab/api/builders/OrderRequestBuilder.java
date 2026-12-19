package lab.api.builders;

import java.util.ArrayList;
import java.util.List;
import lab.api.model.OrderRequest;

/** Builds valid orders by default so each test only states what it cares about. */
public final class OrderRequestBuilder {

    public static final String APPROVED_CARD = "4111111111111111";

    private final List<OrderRequest.Item> items = new ArrayList<>();
    private String cardNumber = APPROVED_CARD;

    private OrderRequestBuilder() {
    }

    public static OrderRequestBuilder anOrder() {
        return new OrderRequestBuilder();
    }

    public OrderRequestBuilder with(int productId, int quantity) {
        items.add(new OrderRequest.Item(productId, quantity));
        return this;
    }

    public OrderRequestBuilder paidWith(String card) {
        this.cardNumber = card;
        return this;
    }

    public OrderRequest build() {
        List<OrderRequest.Item> lines = items.isEmpty() ? List.of(new OrderRequest.Item(6, 1)) : List.copyOf(items);
        return new OrderRequest(lines, new OrderRequest.Payment(cardNumber));
    }
}
