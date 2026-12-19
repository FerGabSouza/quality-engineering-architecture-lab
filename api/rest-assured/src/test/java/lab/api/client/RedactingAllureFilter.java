package lab.api.client;

import io.qameta.allure.restassured.AllureRestAssured;
import io.restassured.filter.FilterContext;
import io.restassured.filter.OrderedFilter;
import io.restassured.response.Response;
import io.restassured.specification.FilterableRequestSpecification;
import io.restassured.specification.FilterableResponseSpecification;

/**
 * Attaches requests and responses to Allure, except calls that carry credentials:
 * the token endpoint (password in, token out) is left out of the report on purpose.
 */
public final class RedactingAllureFilter implements OrderedFilter {

    private final AllureRestAssured allure = new AllureRestAssured();

    @Override
    public Response filter(FilterableRequestSpecification request,
                           FilterableResponseSpecification response,
                           FilterContext context) {
        if (request.getURI().matches(".*/auth(/.*|\\?.*)?$")) {
            return context.next(request, response);
        }
        return allure.filter(request, response, context);
    }

    @Override
    public int getOrder() {
        return allure.getOrder();
    }
}
