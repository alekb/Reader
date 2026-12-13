package com.readerquest.app;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;
import static org.junit.Assert.*;

public class ReadingConsentTest {
    @Rule public TemporaryFolder temp = new TemporaryFolder();

    @Test public void separateProfilesAndDevicesStartDisabled() throws Exception {
        ReadingConsent a = new ReadingConsent(temp.getRoot(), "parentA/main/1");
        assertFalse(a.allowed());
        a.set(true);
        assertTrue(new ReadingConsent(temp.getRoot(), "parentA/main/1").allowed());
        assertFalse(new ReadingConsent(temp.getRoot(), "parentB/main/1").allowed());
        assertFalse(new ReadingConsent(temp.getRoot(), "parentA/main/2").allowed());
        assertFalse(new ReadingConsent(temp.newFolder(), "parentA/main/1").allowed());
        a.set(false);
        assertFalse(a.allowed());
    }
}
