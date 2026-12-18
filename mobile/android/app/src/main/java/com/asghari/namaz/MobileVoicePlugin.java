package com.asghari.namaz;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

// Native speech recognition for Android WebView, where the Web Speech API is
// not available. Uses the Android SpeechRecognizer with the RECORD_AUDIO
// runtime permission. The microphone is used only while the user holds the
// listening button.
@CapacitorPlugin(
    name = "MobileVoice",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class MobileVoicePlugin extends Plugin {

    private SpeechRecognizer recognizer;
    private PluginCall pendingCall;
    private final Handler main = new Handler(Looper.getMainLooper());

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject ret = new JSObject();
        boolean available = false;
        try {
            available = SpeechRecognizer.isRecognitionAvailable(getContext());
        } catch (Exception ignored) {
            available = false;
        }
        ret.put("available", available);
        call.resolve(ret);
    }

    @PluginMethod
    public void start(PluginCall call) {
        boolean available = false;
        try {
            available = SpeechRecognizer.isRecognitionAvailable(getContext());
        } catch (Exception ignored) {
            available = false;
        }
        if (!available) {
            call.reject("Speech recognition is not available on this device", "unavailable");
            return;
        }
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "micPermissionCallback");
            return;
        }
        listen(call);
    }

    @PermissionCallback
    private void micPermissionCallback(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            listen(call);
        } else {
            call.reject("Microphone permission denied", "denied");
        }
    }

    private void listen(PluginCall call) {
        main.post(() -> {
            cancelCurrent();
            pendingCall = call;
            String lang = call.getString("lang", "ur-PK");
            try {
                recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override
                    public void onReadyForSpeech(Bundle params) {}

                    @Override
                    public void onBeginningOfSpeech() {}

                    @Override
                    public void onRmsChanged(float rmsdB) {}

                    @Override
                    public void onBufferReceived(byte[] buffer) {}

                    @Override
                    public void onEndOfSpeech() {}

                    @Override
                    public void onError(int error) {
                        PluginCall c = pendingCall;
                        pendingCall = null;
                        cleanup();
                        if (c != null) {
                            String code = error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "denied" : "error";
                            c.reject("Speech recognition error " + error, code);
                        }
                    }

                    @Override
                    public void onResults(Bundle results) {
                        PluginCall c = pendingCall;
                        pendingCall = null;
                        ArrayList<String> list =
                            results != null ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION) : null;
                        cleanup();
                        if (c == null) return;
                        if (list != null && !list.isEmpty()) {
                            JSObject ret = new JSObject();
                            ret.put("text", list.get(0));
                            c.resolve(ret);
                        } else {
                            c.reject("No speech was recognised", "no_match");
                        }
                    }

                    @Override
                    public void onPartialResults(Bundle partialResults) {}

                    @Override
                    public void onEvent(int eventType, Bundle params) {}
                });

                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
                recognizer.startListening(intent);
            } catch (Exception e) {
                cleanup();
                if (pendingCall != null) {
                    PluginCall c = pendingCall;
                    pendingCall = null;
                    c.reject("Speech recognition could not start", "error");
                }
            }
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> cancelCurrent());
        call.resolve();
    }

    private void cancelCurrent() {
        PluginCall c = pendingCall;
        pendingCall = null;
        if (recognizer != null) {
            try {
                recognizer.cancel();
            } catch (Exception ignored) {}
            try {
                recognizer.destroy();
            } catch (Exception ignored) {}
            recognizer = null;
        }
        if (c != null) {
            c.reject("Speech recognition cancelled", "cancelled");
        }
    }

    private void cleanup() {
        if (recognizer != null) {
            try {
                recognizer.destroy();
            } catch (Exception ignored) {}
            recognizer = null;
        }
    }

    @Override
    protected void handleOnDestroy() {
        main.post(this::cancelCurrent);
        super.handleOnDestroy();
    }
}
