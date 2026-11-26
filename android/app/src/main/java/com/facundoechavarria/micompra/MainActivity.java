package com.facundoechavarria.micompra;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import androidx.webkit.WebViewAssetLoader;

public final class MainActivity extends Activity {
    private static final String ASSET_HOST = WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String ASSET_PATH = "/assets/";
    private static final String HOME_URL = "https://" + ASSET_HOST + ASSET_PATH + "index.html";

    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout content = new FrameLayout(this);
        content.setBackgroundColor(getColor(R.color.canvas));
        configureInsets(content);

        webView = new WebView(this);
        webView.setBackgroundColor(getColor(R.color.canvas));
        configureWebView(webView);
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

        view.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView webView, WebResourceRequest request) {
                return !isPackagedAsset(request.getUrl());
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView webView, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (isPackagedAsset(url)) {
                    return assets.shouldInterceptRequest(url);
                }
                return new WebResourceResponse(null, null, null);
            }
        });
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
                    if (!dialog) return false;
                    dialog.close();
                    return true;
                })()
                """, closedDialog -> {
            if (isFinishing() || isDestroyed() || "true".equals(closedDialog)) {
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
        if (webView != null) {
            if (webView.getParent() instanceof ViewGroup parent) {
                parent.removeView(webView);
            }
            webView.destroy();
        }
        super.onDestroy();
    }
}
