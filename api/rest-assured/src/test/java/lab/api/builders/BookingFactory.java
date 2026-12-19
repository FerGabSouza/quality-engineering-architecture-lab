package lab.api.builders;

import java.time.LocalDate;
import java.util.Locale;
import java.util.Map;
import lab.api.model.Booking;
import net.datafaker.Faker;

/** Factory for Restful Booker payloads: random but valid data, or explicit rows from CSV. */
public final class BookingFactory {

    private static final Faker FAKER = new Faker(Locale.of("pt", "BR"));

    private BookingFactory() {
    }

    public static Booking random() {
        LocalDate checkin = LocalDate.now().plusDays(FAKER.number().numberBetween(1, 60));
        return new Booking(
                FAKER.name().firstName(),
                FAKER.name().lastName(),
                FAKER.number().numberBetween(50, 2000),
                FAKER.bool().bool(),
                new Booking.Dates(checkin.toString(), checkin.plusDays(FAKER.number().numberBetween(1, 10)).toString()),
                FAKER.options().option("Breakfast", "Parking", null));
    }

    public static Booking fromRow(Map<String, String> row) {
        String needs = row.get("additionalneeds");
        return new Booking(
                row.get("firstname"),
                row.get("lastname"),
                Integer.parseInt(row.get("totalprice")),
                Boolean.parseBoolean(row.get("depositpaid")),
                new Booking.Dates(row.get("checkin"), row.get("checkout")),
                needs == null || needs.isBlank() ? null : needs);
    }
}
