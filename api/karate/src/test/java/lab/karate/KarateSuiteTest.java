package lab.karate;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.intuit.karate.Results;
import com.intuit.karate.Runner;
import org.junit.jupiter.api.Test;

/** Runs every feature in parallel and fails the build on any scenario failure. */
class KarateSuiteTest {

    @Test
    void allFeatures() {
        String tags = System.getProperty("karate.options.tags", "~@ignore");
        Results results = Runner.path("classpath:shop")
                .tags(tags)
                .outputJunitXml(true)
                .outputCucumberJson(true)
                .parallel(Integer.getInteger("karate.threads", 4));
        assertEquals(0, results.getFailCount(), results.getErrorMessages());
    }
}
