package app.bulut.tahta;

import android.content.ActivityNotFoundException;
import android.net.Uri;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

/**
 * Google ve Apple ile girişin telefon tarafı.
 * google: telefondaki Google hesabını seçtirir ve sunucuya gidecek kimlik belirtecini verir. Hata kodları: iptal, yok, hata.
 * open: Apple giriş sayfasını tarayıcı sekmesinde açar. Dönüş, AndroidManifest'teki "giris" adresiyle App eklentisine gelir.
 */
@CapacitorPlugin(name = "Giris")
public class GirisPlugin extends Plugin {

    @PluginMethod
    public void google(PluginCall call) {
        String clientId = call.getString("clientId", ""), nonce = call.getString("nonce", "");
        if (clientId.isEmpty() || nonce.isEmpty()) {
            call.reject("clientId ve nonce gerekli", "hata");
            return;
        }
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).setNonce(nonce).build())
            .build();
        CredentialManager.create(getContext()).getCredentialAsync(
            getActivity(), request, null, ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    Credential c = response.getCredential();
                    if (!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                        call.reject("beklenmeyen kimlik türü", "hata");
                        return;
                    }
                    try {
                        call.resolve(new JSObject().put("idToken", GoogleIdTokenCredential.createFrom(c.getData()).getIdToken()));
                    } catch (RuntimeException e) {
                        call.reject("Google yanıtı okunamadı", "hata");
                    }
                }

                @Override
                public void onError(GetCredentialException e) {
                    String m = String.valueOf(e.getMessage());
                    // Google Cloud tanımı uygulamanın imzasıyla uyuşmazsa da "vazgeçildi" gelir; metnindeki [16] ile ayrılır.
                    boolean cancelled = e instanceof GetCredentialCancellationException && !m.contains("[16]");
                    call.reject(m, cancelled ? "iptal" : e instanceof NoCredentialException ? "yok" : "hata");
                }
            }
        );
    }

    @PluginMethod
    public void open(PluginCall call) {
        Uri url = Uri.parse(call.getString("url", ""));
        if (!"https".equals(url.getScheme())) {
            call.reject("https adresi gerekli", "hata");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                new CustomTabsIntent.Builder().build().launchUrl(getActivity(), url);
                call.resolve();
            } catch (ActivityNotFoundException e) {
                call.reject("tarayıcı bulunamadı", "yok");
            }
        });
    }
}
