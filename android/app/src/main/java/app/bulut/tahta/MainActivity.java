package app.bulut.tahta;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

// Uygulamanın paket adı (applicationId) buradan değil, depo kökündeki app.config.json dosyasından gelir.
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GirisPlugin.class);
        registerPlugin(PaylasPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
