package app.kalnahi;

import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.splashscreen.SplashScreenViewProvider;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** The start screen never stays longer than this, even if the screens do not load. */
    private static final long LONGEST_WAIT = 10_000;
    private boolean ready = false;
    private SplashScreenViewProvider start;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // The logo stays on top while the first screen draws underneath, so no blank page shows in between.
        SplashScreen.installSplashScreen(this).setOnExitAnimationListener((view) -> {
            start = view;
            if (ready) clear();
            else view.getView().postDelayed(this::clear, LONGEST_WAIT);
        });
        registerPlugin(SharedLetter.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /** Called once, when the first screen has been drawn. */
    void firstScreenDrawn() {
        ready = true;
        clear();
    }

    private void clear() {
        if (start == null) return;
        SplashScreenViewProvider view = start;
        start = null;
        View top = view.getView();
        top.animate().alpha(0f).setDuration(220).withEndAction(view::remove).start();
    }
}
