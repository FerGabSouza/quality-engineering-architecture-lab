package lab.api.model;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record Booking(String firstname, String lastname, int totalprice, boolean depositpaid, Dates bookingdates,
                      String additionalneeds) {

    public record Dates(String checkin, String checkout) {
    }
}
