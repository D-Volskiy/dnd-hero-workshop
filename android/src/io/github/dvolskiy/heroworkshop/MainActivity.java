package io.github.dvolskiy.heroworkshop;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Shows the editor page from the apk. The other half of the bridge is shim.js. */
public class MainActivity extends Activity {
    private static final int PICK = 1, SAVE = 2;
    private WebView web;
    private ValueCallback<Uri[]> picked;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // the hero lives in localStorage
        s.setUseWideViewPort(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        web.addJavascriptInterface(new Bridge(), "HeroApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String scheme = r.getUrl().getScheme();
                if ("https".equals(scheme) || "http".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                    } catch (ActivityNotFoundException e) {
                        // no browser on the phone: the link does nothing
                    }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picked != null) picked.onReceiveValue(null);
                picked = cb;
                // file managers know .json under different types, so only pictures are filtered
                boolean image = String.join(",", p.getAcceptTypes()).contains("image");
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(image ? "image/*" : "*/*");
                if (image) i.putExtra(Intent.EXTRA_MIME_TYPES, new String[] {"image/jpeg", "image/png", "image/webp", "image/gif"}); // no HEIC: the page cannot read it
                try {
                    startActivityForResult(i, PICK);
                } catch (ActivityNotFoundException e) {
                    picked = null;
                    return false;
                }
                return true;
            }
        });
        if (chromeVersion() >= 85) web.loadUrl("file:///android_asset/index.html");
        else web.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='background:#1c1220;color:#f7efe4;font:18px sans-serif;padding:24px'>"
            + getString(R.string.old_webview), "text/html", "utf-8", null);
    }

    // From the user agent: the package version of a vendor's WebView (Huawei) is not the Chromium version
    private int chromeVersion() {
        Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(web.getSettings().getUserAgentString());
        return m.find() ? Integer.parseInt(m.group(1)) : Integer.MAX_VALUE;
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == PICK && picked != null) {
            picked.onReceiveValue(uri == null ? null : new Uri[] {uri});
            picked = null;
        } else if (request == SAVE) {
            if (uri == null) saved("declined");
            else saved(write(uri) ? "ok" : "failed");
        }
    }

    // The file waits in the cache, not in memory: Android may kill the app while the "save as" screen is open
    private File pending() {
        return new File(getCacheDir(), "pending");
    }

    private boolean write(Uri uri) {
        try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
            Files.copy(pending().toPath(), out);
            return true;
        } catch (IOException | RuntimeException e) {
            return false;
        }
    }

    private void saved(String code) {
        pending().delete();
        web.evaluateJavascript("window.heroSaved&&heroSaved('" + code + "')", null);
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("window.heroFlush&&heroFlush()", null);
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.heroBack&&heroBack())", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** Called from shim.js on a background thread. */
    private class Bridge {
        @JavascriptInterface
        public String load() {
            return getPreferences(MODE_PRIVATE).getString("hero", "");
        }

        @JavascriptInterface
        public void keep(String hero) {
            getPreferences(MODE_PRIVATE).edit().putString("hero", hero).apply();
        }

        @JavascriptInterface
        public void save(String name, String mime, String base64) {
            boolean ok;
            try {
                Files.write(pending().toPath(), Base64.decode(base64, Base64.DEFAULT));
                ok = true;
            } catch (IOException | RuntimeException e) {
                ok = false;
            }
            boolean ready = ok;
            runOnUiThread(() -> {
                try {
                    if (!ready) throw new ActivityNotFoundException();
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name), SAVE);
                } catch (ActivityNotFoundException e) {
                    saved("failed");
                }
            });
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("JSON", text)));
        }

        @JavascriptInterface
        public void print() {
            runOnUiThread(() -> getSystemService(PrintManager.class).print(getString(R.string.app_name), web.createPrintDocumentAdapter(getString(R.string.app_name)),
                new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()));
        }
    }
}
