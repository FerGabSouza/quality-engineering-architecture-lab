package lab.api.client;

import io.qameta.allure.restassured.AllureRestAssured;
import io.restassured.builder.RequestSpecBuilder;
import io.restassured.config.HttpClientConfig;
import io.restassured.config.RestAssuredConfig;
import io.restassured.filter.log.LogDetail;
import io.restassured.http.ContentType;
import io.restassured.specification.RequestSpecification;
import java.util.UUID;

/** Single place for cross-cutting HTTP concerns: timeouts, correlation ids, logging, reporting. */
public final class Specs {

    private static final RestAssuredConfig CONFIG = RestAssuredConfig.config()
            .httpClient(HttpClientConfig.httpClientConfig()
                    .setParam("http.connection.timeout", 5_000)
                    .setParam("http.socket.timeout", 10_000));

    private Specs() {
    }

    public static RequestSpecification json(String baseUrl) {
        return new RequestSpecBuilder()
                .setBaseUri(baseUrl)
                .setConfig(CONFIG)
                .setContentType(ContentType.JSON)
                .setAccept("application/json")
                .addHeader("x-request-id", "ra-" + UUID.randomUUID())
                .addFilter(new AllureRestAssured())
                .log(LogDetail.URI)
                .build();
    }
}
