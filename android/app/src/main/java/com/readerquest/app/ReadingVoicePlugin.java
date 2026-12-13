package com.readerquest.app;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

// One short turn. Never use the network-capable default recognition service.
@CapacitorPlugin(name="ReadingVoice", permissions={
    @Permission(alias="mic", strings={Manifest.permission.RECORD_AUDIO})
})
public class ReadingVoicePlugin extends Plugin {
    private final Handler ui = new Handler(Looper.getMainLooper());
    private PluginCall pending;
    private SpeechRecognizer service;
    private final Runnable timeout = () -> finish(null);

    private ReadingConsent approval(PluginCall call) {
        return new ReadingConsent(getContext().getNoBackupFilesDir(), call.getString("profile"));
    }

    @PluginMethod public void consent(PluginCall call) {
        ui.post(() -> {
            try {
                ReadingConsent marker = approval(call);
                Boolean allowed = call.getBoolean("allowed");
                if (allowed != null) {
                    if (!allowed && pending != null) finish(null);
                    marker.set(allowed);
                }
                JSObject status = new JSObject();
                status.put("allowed", marker.allowed());
                call.resolve(status);
            } catch (RuntimeException | java.io.IOException unavailable) {
                call.reject("Consent storage unavailable");
            }
        });
    }

    private boolean approved(PluginCall call) {
        try { return approval(call).allowed(); }
        catch (RuntimeException unavailable) { return false; }
    }

    @PluginMethod public void listen(PluginCall call) {
        ui.post(() -> {
            if (!approved(call)) { call.reject("Parent approval required"); return; }
            if (pending != null) { call.reject("Busy"); return; }
            if (Build.VERSION.SDK_INT < 31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext())) {
                call.reject("On-device speech unavailable"); return;
            }
            pending = call;
            if (getPermissionState("mic") == PermissionState.GRANTED) start(call);
            else requestPermissionForAlias("mic", call, "start");
        });
    }

    @PermissionCallback private void start(PluginCall call) {
        ui.post(() -> {
            if (pending != call) return;
            if (!approved(call) || getActivity() == null || getActivity().isFinishing() || getActivity().isDestroyed()
                    || getPermissionState("mic") != PermissionState.GRANTED || Build.VERSION.SDK_INT < 31) {
                finish(null); return;
            }
            try {
                service = SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext());
                service.setRecognitionListener(new RecognitionListener() {
                    public void onResults(Bundle result) {
                        if (pending != call) return;
                        var words = result.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        var scores = result.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES);
                        JSObject out = new JSObject();
                        out.put("position", ReadingMatch.compare(call.getString("line", ""),
                            words == null || words.isEmpty() ? null : words.get(0),
                            scores == null || scores.length == 0 ? -1 : scores[0]));
                        finish(out);
                    }
                    public void onError(int code) { if (pending == call) finish(null); }
                    public void onReadyForSpeech(Bundle b) {}
                    public void onBeginningOfSpeech() {}
                    public void onRmsChanged(float n) {}
                    public void onBufferReceived(byte[] b) {}
                    public void onEndOfSpeech() {}
                    public void onPartialResults(Bundle b) {}
                    public void onEvent(int n, Bundle b) {}
                });
                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
                intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
                ui.postDelayed(timeout, 18000);
                service.startListening(intent);
            } catch (RuntimeException unavailable) { finish(null); }
        });
    }

    private void finish(JSObject out) {
        PluginCall call = pending;
        pending = null;
        ui.removeCallbacks(timeout);
        if (service != null) { service.destroy(); service = null; }
        if (call == null) return;
        if (out == null) call.reject("No local result");
        else call.resolve(out);
    }

    @PluginMethod public void stop(PluginCall call) {
        ui.post(() -> { finish(null); call.resolve(); });
    }
    @Override protected void handleOnPause() { if (service != null) ui.post(timeout); }
    @Override protected void handleOnStop() { ui.post(timeout); }
    @Override protected void handleOnDestroy() { ui.post(timeout); }

    @PluginMethod public void printReport(PluginCall call) {
        ui.post(() -> {
            try {
                android.print.PrintManager printer = getContext().getSystemService(android.print.PrintManager.class);
                printer.print("Quest Academy", getBridge().getWebView().createPrintDocumentAdapter("Reading report"), null);
                call.resolve();
            } catch (RuntimeException unavailable) { call.reject("Printing unavailable"); }
        });
    }
}
