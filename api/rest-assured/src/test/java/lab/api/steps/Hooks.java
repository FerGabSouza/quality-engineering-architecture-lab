package lab.api.steps;

import io.cucumber.java.After;
import io.cucumber.java.Scenario;

public class Hooks {

    private final ScenarioContext context;

    public Hooks(ScenarioContext context) {
        this.context = context;
    }

    @After
    public void attachLastResponseOnFailure(Scenario scenario) {
        if (scenario.isFailed() && context.hasResponse()) {
            scenario.attach(context.lastResponse().asByteArray(), "application/json", "last response");
        }
    }
}
