package lab.web.screenplay.core;

import java.util.HashMap;
import java.util.Map;

/** Someone using the system. Actors have abilities, perform tasks and answer questions. */
public final class Actor {

    private final String name;
    private final Map<Class<?>, Object> abilities = new HashMap<>();

    private Actor(String name) {
        this.name = name;
    }

    public static Actor named(String name) {
        return new Actor(name);
    }

    public Actor can(Object ability) {
        abilities.put(ability.getClass(), ability);
        return this;
    }

    public <T> T abilityTo(Class<T> type) {
        Object ability = abilities.get(type);
        if (ability == null) {
            throw new IllegalStateException(name + " does not have the ability " + type.getSimpleName());
        }
        return type.cast(ability);
    }

    public void attemptsTo(Task... tasks) {
        for (Task task : tasks) {
            task.performAs(this);
        }
    }

    public <T> T asksFor(Question<T> question) {
        return question.answeredBy(this);
    }

    public String name() {
        return name;
    }
}
