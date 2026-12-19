package lab.web.screenplay.core;

@FunctionalInterface
public interface Question<T> {
    T answeredBy(Actor actor);
}
