package lab.api.assertions;

import io.restassured.response.Response;
import java.util.List;
import java.util.Map;
import org.assertj.core.api.AbstractAssert;

/**
 * Custom assertion for RFC 9457 problem responses. Keeps tests focused on the
 * business outcome and produces failure messages that include the response body.
 */
public final class ProblemAssert extends AbstractAssert<ProblemAssert, Response> {

    private ProblemAssert(Response actual) {
        super(actual, ProblemAssert.class);
    }

    public static ProblemAssert assertThatProblem(Response response) {
        return new ProblemAssert(response);
    }

    public ProblemAssert hasStatus(int status) {
        isNotNull();
        if (actual.statusCode() != status) {
            failWithMessage("Expected HTTP %s but was %s. Body: %s", status, actual.statusCode(), actual.asString());
        }
        if (!actual.contentType().startsWith("application/problem+json")) {
            failWithMessage("Expected application/problem+json but was <%s>", actual.contentType());
        }
        return this;
    }

    public ProblemAssert hasType(String type) {
        String actualType = actual.jsonPath().getString("type");
        String expected = "https://lab.local/problems/" + type;
        if (!expected.equals(actualType)) {
            failWithMessage("Expected problem type <%s> but was <%s>", expected, actualType);
        }
        return this;
    }

    public ProblemAssert hasField(String name, Object value) {
        Object actualValue = actual.jsonPath().get(name);
        if (!value.equals(actualValue)) {
            failWithMessage("Expected problem field <%s> to be <%s> but was <%s>", name, value, actualValue);
        }
        return this;
    }

    public ProblemAssert reportsInvalidField(String path) {
        List<Map<String, String>> issues = actual.jsonPath().getList("issues");
        if (issues == null || issues.stream().noneMatch(issue -> path.equals(issue.get("path")))) {
            failWithMessage("Expected a validation issue for <%s> but issues were %s", path, issues);
        }
        return this;
    }
}
