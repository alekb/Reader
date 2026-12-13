package com.readerquest.app;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** One empty marker in the app's private no-backup directory per approved learner. */
final class ReadingConsent {
    private final File marker;

    ReadingConsent(File directory, String profile) {
        if (directory == null || profile == null || profile.isEmpty()) throw new IllegalArgumentException();
        marker = new File(directory, "mic-" + UUID.nameUUIDFromBytes(profile.getBytes(StandardCharsets.UTF_8)));
    }

    boolean allowed() { return marker.isFile(); }

    void set(boolean allow) throws IOException {
        if (allow) marker.createNewFile();
        else if (marker.exists() && !marker.delete()) throw new IOException();
        if (allowed() != allow) throw new IOException();
    }
}
