package lab.api.model;

import java.util.Map;

public record InvalidOrder(String name, Map<String, Object> body, String invalidField) {

    @Override
    public String toString() {
        return name;
    }
}
