package fr.doreminute.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // plugin local : couleurs Material You (src/theme.ts)
        registerPlugin(DynamicColorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
