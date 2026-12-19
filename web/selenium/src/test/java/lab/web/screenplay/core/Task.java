package lab.web.screenplay.core;

@FunctionalInterface
public interface Task {
    void performAs(Actor actor);
}
