package app.kalnahi;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SharedLetter.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
