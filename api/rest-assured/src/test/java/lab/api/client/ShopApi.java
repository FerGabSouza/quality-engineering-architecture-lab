package lab.api.client;

import static io.restassured.RestAssured.given;

import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;
import java.util.Map;
import lab.api.config.Environment;

/** Service object for the lab shop API. Returns raw responses; assertions stay in the tests. */
public final class ShopApi {

    private final String baseUrl;
    private String token;

    public ShopApi() {
        this(Environment.shopBaseUrl());
    }

    public ShopApi(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    private RequestSpecification request() {
        RequestSpecification spec = given().spec(Specs.json(baseUrl));
        return token == null ? spec : spec.auth().oauth2(token);
    }

    public ShopApi authenticateAs(String username) {
        this.token = login(username, Environment.labUserPassword())
                .then().statusCode(200)
                .extract().path("accessToken");
        return this;
    }

    public ShopApi withToken(String value) {
        this.token = value;
        return this;
    }

    public Response login(String username, String password) {
        return given().spec(Specs.json(baseUrl))
                .body(Map.of("username", username, "password", password))
                .post("/auth/token");
    }

    public Response health() {
        return request().get("/health");
    }

    public Response products(String category) {
        RequestSpecification spec = request();
        if (category != null) {
            spec.queryParam("category", category);
        }
        return spec.get("/products");
    }

    public Response product(Object id) {
        return request().get("/products/{id}", id);
    }

    public Response placeOrder(Object body) {
        return request().body(body).post("/orders");
    }

    public Response order(String id) {
        return request().get("/orders/{id}", id);
    }

    public Response orderEvents(String id) {
        return request().get("/orders/{id}/events", id);
    }

    public void reset() {
        given().spec(Specs.json(baseUrl)).post("/__test/reset").then().statusCode(204);
    }

    public void setStock(int productId, int stock) {
        given().spec(Specs.json(baseUrl)).body(Map.of("stock", stock))
                .put("/__test/products/{id}/stock", productId).then().statusCode(204);
    }
}
