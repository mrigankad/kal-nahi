package app.kalnahi;

import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.WebView;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/** A photo or PDF shared from another app, such as WhatsApp or email. The screens ask for it once with take(). */
@CapacitorPlugin(name = "SharedLetter")
public class SharedLetter extends Plugin {

    private static final int MOST = 15_000_000;
    private Uri waiting;

    /** Capacitor also calls this once when the app opens, so a letter that opened the app arrives here too. */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (keep(intent)) notifyListeners("shared", new JSObject(), true);
    }

    private boolean keep(Intent intent) {
        if (intent == null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false;
        Uri uri = null;
        if (Intent.ACTION_SEND.equals(intent.getAction())) uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        else if (Intent.ACTION_VIEW.equals(intent.getAction())) uri = intent.getData();
        // Only files another app offers. Never a path, and never this app's own files.
        if (uri == null || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) return false;
        String owner = uri.getAuthority();
        if (owner == null || owner.startsWith(getContext().getPackageName())) return false;
        waiting = uri;
        return true;
    }

    /** The first screen is in place. Once it is ready to draw, the start screen can go. */
    @PluginMethod
    public void shown(PluginCall call) {
        WebView web = getBridge().getWebView();
        web.post(() -> web.postVisualStateCallback(1, new WebView.VisualStateCallback() {
            @Override
            public void onComplete(long id) {
                if (getActivity() instanceof MainActivity main) main.firstScreenDrawn();
            }
        }));
        call.resolve();
    }

    @PluginMethod
    public void take(PluginCall call) {
        Uri uri = waiting;
        waiting = null;
        if (uri == null) {
            call.resolve();
            return;
        }
        new Thread(() -> {
            ContentResolver files = getContext().getContentResolver();
            try (InputStream in = files.openInputStream(uri); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                String type = files.getType(uri);
                if (type == null || !(type.startsWith("image/") || type.equals("application/pdf"))) {
                    call.reject("not a photo or PDF");
                    return;
                }
                byte[] part = new byte[65536];
                for (int n; in != null && (n = in.read(part)) > 0; ) {
                    out.write(part, 0, n);
                    if (out.size() > MOST) {
                        call.reject("too big");
                        return;
                    }
                }
                JSObject letter = new JSObject();
                letter.put("type", type);
                letter.put("data", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
                call.resolve(letter);
            } catch (Exception e) {
                call.reject("could not open the file");
            }
        }).start();
    }
}
