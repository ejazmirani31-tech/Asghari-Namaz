package com.asghari.namaz;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MobileVoicePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
