package com.readerquest.app;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(android.os.Bundle state) {
        registerPlugin(ReadingVoicePlugin.class);
        super.onCreate(state);
    }
}
