package lab.api.config;

import java.io.IOException;
import java.io.InputStream;
import java.util.Properties;

/**
 * Resolves configuration in precedence order: system property, environment variable,
 * then {@code environments/<TARGET_ENV>.properties}. Secrets only come from environment variables.
 */
public final class Environment {

    private static final Properties FILE = load(value("TARGET_ENV", "local"));

    private Environment() {
    }

    public static String shopBaseUrl() {
        return required("shop.baseUrl");
    }

    public static String bookerBaseUrl() {
        return required("booker.baseUrl");
    }

    public static String labUserPassword() {
        return secret("LAB_USER_PASSWORD");
    }

    public static String bookerAdminPassword() {
        return secret("BOOKER_ADMIN_PASSWORD");
    }

    /** Credentials come only from the environment (GitHub Secrets in CI, vault or .env locally). */
    private static String secret(String envKey) {
        String value = System.getenv(envKey);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(envKey + " is not set: run 'make vault' or see docs/security/secrets.md");
        }
        return value;
    }

    private static String required(String key) {
        String envKey = key.toUpperCase().replace('.', '_');
        String resolved = System.getProperty(key, System.getenv(envKey));
        if (resolved == null) {
            resolved = FILE.getProperty(key);
        }
        if (resolved == null) {
            throw new IllegalStateException("Missing configuration: " + key);
        }
        return resolved;
    }

    private static String value(String key, String fallback) {
        String resolved = System.getProperty(key, System.getenv(key));
        return resolved == null ? fallback : resolved;
    }

    private static Properties load(String name) {
        Properties properties = new Properties();
        try (InputStream in = Environment.class.getResourceAsStream("/environments/" + name + ".properties")) {
            if (in == null) {
                throw new IllegalStateException("Unknown TARGET_ENV: " + name);
            }
            properties.load(in);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        return properties;
    }
}
