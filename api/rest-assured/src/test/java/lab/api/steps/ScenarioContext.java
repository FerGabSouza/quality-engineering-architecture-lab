package lab.api.steps;

import io.restassured.response.Response;
import lab.api.client.ShopApi;

/** Per-scenario state injected by PicoContainer; a new instance is created for every scenario. */
public class ScenarioContext {

    private ShopApi shop = new ShopApi();
    private Response lastResponse;

    public ShopApi shop() {
        return shop;
    }

    public void shop(ShopApi value) {
        this.shop = value;
    }

    public Response lastResponse() {
        if (lastResponse == null) {
            throw new IllegalStateException("No request was sent in this scenario yet");
        }
        return lastResponse;
    }

    public void lastResponse(Response response) {
        this.lastResponse = response;
    }

    public boolean hasResponse() {
        return lastResponse != null;
    }
}
