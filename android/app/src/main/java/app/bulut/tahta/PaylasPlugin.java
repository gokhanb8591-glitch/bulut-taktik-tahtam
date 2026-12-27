package app.bulut.tahta;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

/** Hazırlanan video ya da görseli doğrudan WhatsApp'ta açar. WhatsApp yoksa ok=false döner, uygulama genel paylaşma penceresini açar. */
@CapacitorPlugin(name = "Paylas")
public class PaylasPlugin extends Plugin {

    private static final String[] PAKET = { "com.whatsapp", "com.whatsapp.w4b" };

    @PluginMethod
    public void whatsapp(PluginCall call) {
        String yol = call.getString("uri"), tur = call.getString("type", "video/mp4");
        JSObject r = new JSObject();
        try {
            File f = new File(Uri.parse(yol).getPath()).getCanonicalFile();
            // Yalnız uygulamanın paylaşma klasöründeki dosya gönderilebilir.
            File kok = new File(getContext().getCacheDir(), "paylas").getCanonicalFile();
            if (!f.getPath().startsWith(kok.getPath() + File.separator) || !f.isFile()) {
                call.reject("dosya");
                return;
            }
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            for (String p : PAKET) {
                Intent i = new Intent(Intent.ACTION_SEND).setType(tur).setPackage(p).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try {
                    getActivity().startActivity(i);
                    r.put("ok", true);
                    call.resolve(r);
                    return;
                } catch (ActivityNotFoundException e) {
                    // sıradaki paket
                }
            }
            r.put("ok", false);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("paylasilamadi", e);
        }
    }
}
