package com.readerquest.app;

import org.junit.Test;
import static org.junit.Assert.assertEquals;

public class ReadingMatchTest {
    @Test public void missingOrUncertainSpeechIsInconclusive() {
        for (float score : new float[]{-1f, Float.NaN, .79f, 2f}) {
            assertEquals(-3, ReadingMatch.compare("Pat sat.", "pat sat", score));
        }
        assertEquals(-3, ReadingMatch.compare("Pat sat.", "", .9f));
    }

    @Test public void reportsOnlyStatusOrExpectedWordIndex() {
        assertEquals(-1, ReadingMatch.compare("Pat sat.", "pat sat", .9f));
        assertEquals(-2, ReadingMatch.compare("Pat sat.", "pat", .9f));
        assertEquals(1, ReadingMatch.compare("the mat", "the map", .9f));
        assertEquals(0, ReadingMatch.compare("Pat sat.", "Sam sat", .9f));
    }
}
