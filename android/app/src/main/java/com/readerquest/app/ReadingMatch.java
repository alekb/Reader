package com.readerquest.app;

import java.util.Locale;

/** Only a status code or position in the supplied text crosses the WebView bridge. */
final class ReadingMatch {
    static final int UNSURE = -3, LENGTH = -2, MATCH = -1;

    private static String[] tokens(String s) {
        String clean = s.toLowerCase(Locale.US).replaceAll("[^a-z']+", " ").trim();
        return clean.isEmpty() ? new String[0] : clean.split(" ");
    }

    static int compare(String expected, String heard, float confidence) {
        if (!(confidence >= 0.8f && confidence <= 1f) || heard == null) return UNSURE;
        String[] a = tokens(expected), b = tokens(heard);
        if (b.length == 0 || a.length == 0) return UNSURE;
        if (a.length != b.length) return LENGTH;
        for (int i = 0; i < a.length; i++) {
            if (!a[i].equals(b[i])) return i;
        }
        return MATCH;
    }
}
