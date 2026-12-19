package lab.api.tests;

import static lab.api.assertions.ProblemAssert.assertThatProblem;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.emptyString;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.core.type.TypeReference;
import io.qameta.allure.Feature;
import io.restassured.response.Response;
import java.util.stream.Stream;
import lab.api.client.ShopApi;
import lab.api.config.Environment;
import lab.api.config.TestData;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;

@Feature("Authentication")
@Tag("regression")
class AuthApiTest {

    @JsonIgnoreProperties(ignoreUnknown = true)
    record UserCase(String username, boolean canLogin, String problemType, Integer status) {
        @Override
        public String toString() {
            return username;
        }
    }

    private final ShopApi shop = new ShopApi();

    static Stream<UserCase> users() {
        return TestData.readList("shop/users.json", new TypeReference<java.util.List<UserCase>>() { }).stream();
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("users")
    void loginBehaviourMatchesTheUserDataset(UserCase user) {
        Response response = shop.login(user.username(), Environment.labUserPassword());
        if (user.canLogin()) {
            response.then().statusCode(200)
                    .body("accessToken", not(emptyString()))
                    .body("expiresIn", equalTo(3600));
        } else {
            assertThatProblem(response).hasStatus(user.status()).hasType(user.problemType());
        }
    }

    @Test
    void wrongPasswordIsRejected() {
        assertThatProblem(shop.login("standard_user", "wrong-password")).hasStatus(401).hasType("unauthorized");
    }

    @Test
    void tamperedTokenIsRejected() {
        String token = shop.login("standard_user", Environment.labUserPassword()).path("accessToken");
        String tampered = token.substring(0, token.length() - 2) + "xx";
        assertThatProblem(new ShopApi().withToken(tampered).order("00000000-0000-4000-8000-000000000000"))
                .hasStatus(401);
    }
}
