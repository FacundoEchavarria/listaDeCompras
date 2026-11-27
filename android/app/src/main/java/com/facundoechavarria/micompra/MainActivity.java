package com.facundoechavarria.micompra;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

public final class MainActivity extends Activity {
    private static final String ASSET_HOST = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String ASSET_PATH = "/assets/";
    private static final String HOME_URL = "https://" + ASSET_HOST + ASSET_PATH + "index.html";
    private static final int CREATE_CSV = 1;
    private static final String PENDING_EXPORT_KEY = "pendingExport";
    private static final String EXPORT_PREFIX = "mi-compra-export-";

    private WebView webView;
    private FamilyBridge familyBridge;
    private File pendingExport;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (savedInstanceState != null) {
            String name = savedInstanceState.getString(PENDING_EXPORT_KEY);
            if (name != null && name.startsWith(EXPORT_PREFIX) && name.equals(new File(name).getName())) {
                File restored = new File(getCacheDir(), name);
                if (restored.isFile()) pendingExport = restored;
            }
        }

        FrameLayout content = new FrameLayout(this);
        content.setBackgroundColor(getColor(R.color.canvas));
        configureInsets(content);

        webView = new WebView(this);
        webView.setBackgroundColor(getColor(R.color.canvas));
        configureWebView(webView);
        familyBridge = new FamilyBridge(this, webView, "https://" + ASSET_HOST);
        content.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(content);
        webView.loadUrl(HOME_URL);
    }

    private void configureInsets(FrameLayout content) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            content.setOnApplyWindowInsetsListener((view, windowInsets) -> {
                Insets insets = windowInsets.getInsets(
                        WindowInsets.Type.systemBars()
                                | WindowInsets.Type.displayCutout()
                                | WindowInsets.Type.ime());
                view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
                return WindowInsets.CONSUMED;
            });
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView(WebView view) {
        WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
                .addPathHandler(ASSET_PATH, new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        // Only the packaged app can load pages or frames in this WebView.
        view.addJavascriptInterface(new ExportBridge(), "MiCompraAndroid");
        view.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView webView, WebResourceRequest request) {
                return !isPackagedAsset(request.getUrl());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView webView, WebResourceRequest request) {
                Uri url = request.getUrl();
                WebResourceResponse asset = isPackagedAsset(url) ? assets.shouldInterceptRequest(url) : null;
                return asset != null ? asset : new WebResourceResponse(null, null, null);
            }
        });
    }

    public final class ExportBridge {
        @JavascriptInterface
        public void saveCsv(String name, String csv) {
            if (name == null || !name.matches("mi-compra-[a-z0-9-]{1,55}\\.csv") || csv == null) return;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                String url = webView.getUrl();
                if (url != null && isPackagedAsset(Uri.parse(url))) {
                    openCsvPicker(name, csv);
                }
            });
        }
    }

    @SuppressWarnings("deprecation")
    private void openCsvPicker(String name, String csv) {
        if (pendingExport != null) return;
        try {
            pendingExport = File.createTempFile(EXPORT_PREFIX, ".csv", getCacheDir());
            Files.write(pendingExport.toPath(), csv.getBytes(StandardCharsets.UTF_8));
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("text/csv");
            intent.putExtra(Intent.EXTRA_TITLE, name);
            startActivityForResult(intent, CREATE_CSV);
        } catch (IOException | ActivityNotFoundException | SecurityException error) {
            discardExport();
            Toast.makeText(this, "No se pudo abrir el guardado del CSV", Toast.LENGTH_SHORT).show();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (pendingExport != null) outState.putString(PENDING_EXPORT_KEY, pendingExport.getName());
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != CREATE_CSV) return;
        try {
            if (resultCode != RESULT_OK) return;
            Uri destination = data == null ? null : data.getData();
            if (pendingExport == null || destination == null || !"content".equals(destination.getScheme())) {
                throw new IOException("Export file or destination missing");
            }
            try (OutputStream output = getContentResolver().openOutputStream(destination)) {
                if (output == null) throw new IOException("Document stream unavailable");
                Files.copy(pendingExport.toPath(), output);
            }
            Toast.makeText(this, "Archivo CSV guardado", Toast.LENGTH_SHORT).show();
        } catch (IOException | SecurityException error) {
            Toast.makeText(this, "No se pudo guardar el CSV", Toast.LENGTH_SHORT).show();
        } finally {
            discardExport();
        }
    }

    private void discardExport() {
        if (pendingExport != null) {
            pendingExport.delete();
            pendingExport = null;
        }
    }

    private static boolean isPackagedAsset(Uri url) {
        String path = url.getPath();
        return "https".equals(url.getScheme())
                && ASSET_HOST.equals(url.getAuthority())
                && path != null
                && path.startsWith(ASSET_PATH);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        webView.evaluateJavascript("""
                (() => {
                    const dialogs = document.querySelectorAll('dialog[open]');
                    const dialog = dialogs[dialogs.length - 1];
                    if (dialog) {
                        dialog.close();
                        return true;
                    }
                    const exitSuper = document.querySelector('#list-view.super-mode:not([hidden]) #exit-super');
                    if (exitSuper) {
                        exitSuper.click();
                        return true;
                    }
                    return false;
                })()
                """, handled -> {
            if (isFinishing() || isDestroyed() || "true".equals(handled)) {
                return;
            }
            if (webView.canGoBack()) {
                webView.goBack();
            } else {
                finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (familyBridge != null) familyBridge.close();
        if (webView != null) {
            if (webView.getParent() instanceof ViewGroup parent) {
                parent.removeView(webView);
            }
            webView.destroy();
        }
        super.onDestroy();
    }
}
