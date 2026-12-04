package fr.doreminute.app;

import android.content.Context;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Couleurs Material You du téléphone (Android 12+), pour la couleur de l'appli « Material You ».
 * Renvoie { available, light: { primary, dark }, dark: { primary, dark } } en « #rrggbb ».
 */
@CapacitorPlugin(name = "DynamicColor")
public class DynamicColorPlugin extends Plugin {

    @PluginMethod
    public void get(PluginCall call) {
        JSObject ret = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            ret.put("available", false);
            call.resolve(ret);
            return;
        }
        Context ctx = getContext();
        ret.put("available", true);
        ret.put("light", palette(ctx, android.R.color.system_accent1_500, android.R.color.system_accent1_700));
        ret.put("dark", palette(ctx, android.R.color.system_accent1_300, android.R.color.system_accent1_500));
        call.resolve(ret);
    }

    private static JSObject palette(Context ctx, int primary, int dark) {
        JSObject p = new JSObject();
        p.put("primary", hex(ctx.getColor(primary)));
        p.put("dark", hex(ctx.getColor(dark)));
        return p;
    }

    private static String hex(int color) {
        return String.format("#%06x", color & 0xFFFFFF);
    }
}
