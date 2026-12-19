package lab.api.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record PaymentScenario(String name, String cardNumber, int expectedStatus, String problemType, String reason) {

    @Override
    public String toString() {
        return name;
    }
}
