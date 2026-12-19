package lab.api.tests;

import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.notNullValue;

import io.qameta.allure.Feature;
import java.util.Map;
import lab.api.builders.BookingFactory;
import lab.api.client.BookerApi;
import lab.api.model.Booking;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvFileSource;
import org.junit.jupiter.params.aggregator.ArgumentsAccessor;

/**
 * Restful Booker is a deliberately imperfect third-party API. These tests document
 * its actual behaviour (for example 403 instead of 401 without a token) rather than
 * what a well-designed API would return.
 */
@Feature("Restful Booker")
@Tag("regression")
class RestfulBookerApiTest {

    private final BookerApi booker = new BookerApi();

    @ParameterizedTest(name = "{0} {1}")
    @CsvFileSource(files = "../../test-data/restful-booker/bookings.csv", useHeadersInDisplayName = false, numLinesToSkip = 1)
    void createsAndReadsBookingsFromDataset(ArgumentsAccessor row) {
        Booking booking = BookingFactory.fromRow(Map.of(
                "firstname", row.getString(0),
                "lastname", row.getString(1),
                "totalprice", row.getString(2),
                "depositpaid", row.getString(3),
                "checkin", row.getString(4),
                "checkout", row.getString(5),
                "additionalneeds", row.get(6) == null ? "" : row.getString(6)));

        int id = booker.create(booking).then()
                .statusCode(200)
                .body("bookingid", notNullValue())
                .extract().path("bookingid");

        booker.get(id).then()
                .statusCode(200)
                .body("firstname", equalTo(booking.firstname()))
                .body("totalprice", equalTo(booking.totalprice()))
                .body("bookingdates.checkin", equalTo(booking.bookingdates().checkin()));
    }

    @Test
    @Tag("smoke")
    void fullLifecycleWithAuthentication() {
        Booking booking = BookingFactory.random();
        int id = booker.create(booking).then().statusCode(200).extract().path("bookingid");
        String token = booker.createToken();

        booker.partialUpdate(id, Map.of("firstname", "Updated"), token).then()
                .statusCode(200)
                .body("firstname", equalTo("Updated"))
                .body("lastname", equalTo(booking.lastname()));

        booker.delete(id, token).then().statusCode(201);
        booker.get(id).then().statusCode(404);
    }

    @Test
    void refusesDeletionWithoutToken() {
        int id = booker.create(BookingFactory.random()).then().statusCode(200).extract().path("bookingid");
        booker.deleteWithoutToken(id).then().statusCode(403);
        booker.get(id).then().statusCode(200);
    }
}
