package com.piyushjaiswal94.forgedesk;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;

public class MainActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        WebView web=new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setAllowUniversalAccessFromFileURLs(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u=r.getUrl();
                if (r.hasGesture() && "https".equals(u.getScheme()) && "paypal.me".equals(u.getHost()) && "/piyushjaiswal".equals(u.getPath())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,u)); } catch (android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public String invoke(String action, String data) {
                try {
                    if (!action.equals("share")) return "{\"error\":\"Use the desktop workspace for this action.\"}";
                    JSONObject p=new JSONObject(data);
                    String text=p.getString("text");
                    runOnUiThread(() -> {
                        Intent send=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text);
                        startActivity(Intent.createChooser(send,"Share project brief"));
                    });
                    return "{\"ok\":true}";
                } catch (Exception e) { return "{\"error\":\"Could not share brief.\"}"; }
            }
        },"ForgeNative");
        SystemBars.show(this, web);
        web.loadUrl("file:///android_asset/index.html");
    }
}
