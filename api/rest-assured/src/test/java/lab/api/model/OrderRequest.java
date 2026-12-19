package lab.api.model;

import java.util.List;

public record OrderRequest(List<Item> items, Payment payment) {

    public record Item(int productId, int quantity) {
    }

    public record Payment(String cardNumber) {
    }
}
