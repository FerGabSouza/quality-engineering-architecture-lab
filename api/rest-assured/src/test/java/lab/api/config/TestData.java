package lab.api.config;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

/** Loads the shared datasets from the repository-level test-data directory. */
public final class TestData {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final Path ROOT = locateRoot();

    private TestData() {
    }

    public static Path path(String relative) {
        return ROOT.resolve(relative);
    }

    public static <T> List<T> readList(String relative, TypeReference<List<T>> type) {
        try {
            return MAPPER.readValue(Files.readString(path(relative)), type);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read test data " + relative, e);
        }
    }

    private static Path locateRoot() {
        Path current = Path.of("").toAbsolutePath();
        while (current != null && !Files.isDirectory(current.resolve("test-data"))) {
            current = current.getParent();
        }
        if (current == null) {
            throw new IllegalStateException("test-data directory not found above " + Path.of("").toAbsolutePath());
        }
        return current.resolve("test-data");
    }
}
