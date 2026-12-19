package lab.karate;

import com.intuit.karate.http.HttpLogModifier;
import java.util.regex.Pattern;

/**
 * Masks credentials in Karate logs and HTML reports: passwords in request bodies,
 * access tokens in response bodies and bearer tokens in headers.
 */
public final class SecretMasker implements HttpLogModifier {

    public static final SecretMasker INSTANCE = new SecretMasker();

    private static final Pattern SECRET_FIELDS =
            Pattern.compile("(\"(?:password|accessToken)\"\\s*:\\s*\")[^\"]*(\")");

    private SecretMasker() {
    }

    @Override
    public boolean enableForUri(String uri) {
        return true;
    }

    @Override
    public String uri(String uri) {
        return uri;
    }

    @Override
    public String header(String name, String value) {
        return "authorization".equalsIgnoreCase(name) ? "Bearer ***" : value;
    }

    @Override
    public String request(String uri, String body) {
        return mask(body);
    }

    @Override
    public String response(String uri, String body) {
        return mask(body);
    }

    static String mask(String body) {
        return body == null ? null : SECRET_FIELDS.matcher(body).replaceAll("$1***$2");
    }
}
