package lab.api.client;

import static io.restassured.RestAssured.given;

import io.restassured.response.Response;
import java.util.Map;
import lab.api.config.Environment;
import lab.api.model.Booking;

/** Service object for Restful Booker (local container by default, public demo when TARGET_ENV=public). */
public final class BookerApi {

    private final String baseUrl = Environment.bookerBaseUrl();

    public String createToken() {
        return given().spec(Specs.json(baseUrl))
                .body(Map.of("username", "admin", "password", Environment.bookerAdminPassword()))
                .post("/auth")
                .then().statusCode(200)
                .extract().path("token");
    }

    public Response create(Booking booking) {
        return given().spec(Specs.json(baseUrl)).body(booking).post("/booking");
    }

    public Response get(int id) {
        return given().spec(Specs.json(baseUrl)).get("/booking/{id}", id);
    }

    public Response partialUpdate(int id, Map<String, Object> fields, String token) {
        return given().spec(Specs.json(baseUrl)).cookie("token", token).body(fields).patch("/booking/{id}", id);
    }

    public Response delete(int id, String token) {
        return given().spec(Specs.json(baseUrl)).cookie("token", token).delete("/booking/{id}", id);
    }

    public Response deleteWithoutToken(int id) {
        return given().spec(Specs.json(baseUrl)).delete("/booking/{id}", id);
    }
}
