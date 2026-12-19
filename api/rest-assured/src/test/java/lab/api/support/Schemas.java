package lab.api.support;

import static io.restassured.module.jsv.JsonSchemaValidator.matchesJsonSchema;

import java.io.File;
import lab.api.config.TestData;
import org.hamcrest.Matcher;

/** JSON Schemas are generated from the OpenAPI document into contracts/json-schema. */
public final class Schemas {

    private Schemas() {
    }

    public static Matcher<?> schema(String name) {
        File file = TestData.path("../contracts/json-schema/" + name + ".schema.json").normalize().toFile();
        return matchesJsonSchema(file);
    }
}
