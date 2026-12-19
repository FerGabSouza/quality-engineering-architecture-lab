package lab.web.steps;

import lab.web.screenplay.core.Actor;

/** Scenario-scoped state shared between step classes through PicoContainer. */
public class WebContext {

    private Actor actor;

    public Actor actor() {
        return actor;
    }

    public void actor(Actor value) {
        this.actor = value;
    }
}
