package com.mostafa7673.makhzan;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.ContentObserver;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Shows the store program from its website, or from the copy inside the app when there is no internet, and gives it what a browser can't: the phone's contacts after one
 * "allow", saving and sharing files, and printing. The page talks to the app over a message port that is sent
 * only to the program's own address, so no other site can use it.
 */
public final class MainActivity extends Activity {
    static final String ORIGIN = "https://mostafa7673.github.io";
    static final String HOME = ORIGIN + "/makhzan/";
    private static final int ASK_CONTACTS = 1, ASK_CAMERA = 2, PICK_FILE = 3, ASK_MIC = 4;
    private static final int MAX_SHARED = 15_000_000;
    /** How long the website may take to answer before the app opens its own copy. */
    private static final int SLOW = 9000;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private WebView web, printer;
    private WebMessagePort port;
    private ValueCallback<Uri[]> chosen;
    private Uri photo;
    private String accept = "";
    private PermissionRequest cameraAsk;
    private PermissionRequest micAsk;
    private JSONObject shared;
    private int contactsAsk = -1;
    /** The next load comes from the app's own copy; this page came from it. Read on the web view's thread. */
    private volatile boolean openInside, inside;
    private boolean opening;
    private final Runnable slow = () -> {
        if (opening) open(true);
    };
    private boolean watching, photoAsk, newPage;
    private final Runnable contactsChanged = () -> event("contacts");
    private final ContentObserver watcher = new ContentObserver(main) {
        @Override
        public void onChange(boolean self) {
            main.removeCallbacks(contactsChanged);
            main.postDelayed(contactsChanged, 1500);
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        build();
        if (state == null || web.restoreState(state) == null) open(false);
        if (state == null) take(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        take(intent);
    }

    /** An invoice or a voice message that was shared to the program from WhatsApp or another app. It waits here until the page asks for it. */
    private void take(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())
                || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        Uri uri;
        try {
            uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        } catch (RuntimeException e) {
            return;
        }
        // Only a file that the other app hands over; never a path, which could point at this app's own files.
        if (uri == null || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme()) || Files.ours(uri)) return;
        String type = intent.getType();
        ContentResolver resolver = getContentResolver();
        work.execute(() -> {
            JSONObject found = read(resolver, uri, type);
            main.post(() -> {
                shared = found;
                event("shared");
            });
        });
    }

    private static JSONObject read(ContentResolver resolver, Uri uri, String type) {
        try {
            try (InputStream in = resolver.openInputStream(uri)) {
                if (in == null) return new JSONObject().put("err", "read");
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] part = new byte[65536];
                for (int n; (n = in.read(part)) > 0; ) {
                    if (out.size() + n > MAX_SHARED) return new JSONObject().put("err", "big");
                    out.write(part, 0, n);
                }
                String real = resolver.getType(uri);
                return new JSONObject().put("name", name(resolver, uri)).put("mime", real == null ? type : real)
                        .put("b64", Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP));
            } catch (IOException | RuntimeException e) {
                return new JSONObject().put("err", "read");
            }
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String name(ContentResolver resolver, Uri uri) {
        try (Cursor c = resolver.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            return c != null && c.moveToFirst() && c.getString(0) != null ? c.getString(0) : "";
        } catch (RuntimeException e) {
            return "";
        }
    }

    private void build() {
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#EDF1F7"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " MakhzanApp/4");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener((url, agent, disposition, type, length) -> openOutside(Uri.parse(url)));
        setContentView(web);
    }

    /** Opens the program: normally from its website, or from the copy inside the app when the website can't be reached. */
    private void open(boolean inside) {
        openInside = inside;
        opening = true;
        main.removeCallbacks(slow);
        if (!inside) main.postDelayed(slow, SLOW);
        web.loadUrl(HOME);
    }

    private boolean online() {
        try {
            ConnectivityManager net = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            NetworkCapabilities now = net.getNetworkCapabilities(net.getActiveNetwork());
            return now != null && now.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (RuntimeException e) {
            return true;
        }
    }

    /** The program's own files that are packed in the app, or null to load the address from the network. */
    WebResourceResponse packed(WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (request.isForMainFrame()) {
            // Only the load that we asked for comes from inside. When the page reloads itself, it wants the website.
            inside = openInside;
            openInside = false;
        }
        if (!"GET".equals(request.getMethod()) || !ours(uri) || !inside && online()) return null;
        String file = uri.getPath().substring("/makhzan/".length());
        if (file.isEmpty()) file = "index.html";
        String type = file.endsWith(".html") ? "text/html" : file.endsWith(".js") ? "text/javascript"
                : file.endsWith(".wasm") ? "application/wasm" : file.endsWith(".json") ? "application/json"
                : file.endsWith(".png") ? "image/png" : file.endsWith(".csv") ? "text/csv" : null;
        if (type == null || file.contains("/")) return null;
        try {
            return new WebResourceResponse(type, type.startsWith("text/") || type.endsWith("json") ? "utf-8" : null, getAssets().open("www/" + file));
        } catch (IOException e) {
            return null;
        }
    }

    static boolean ours(Uri uri) {
        return uri != null && "https".equals(uri.getScheme()) && "mostafa7673.github.io".equals(uri.getHost())
                && uri.getPort() == -1 && uri.getPath() != null && uri.getPath().startsWith("/makhzan/")
                && !uri.getPath().endsWith(".apk");
    }

    private boolean openOutside(Uri uri) {
        String scheme = uri == null ? null : uri.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme) && !"tel".equals(scheme) && !"whatsapp".equals(scheme)) return false;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }

    private final class Pages extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame() || ours(request.getUrl())) return false;
            openOutside(request.getUrl());
            return true;
        }

        // The saved copy that the page keeps for itself is newer than the packed one, and it answers before this is asked.
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            return packed(request);
        }

        @Override
        public void onPageCommitVisible(WebView view, String url) {
            opening = false;
            main.removeCallbacks(slow);
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap icon) {
            newPage = true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            // Moving between the program's screens also ends here, but the page and its port are still the same.
            if (!newPage || !ours(Uri.parse(url))) return;
            newPage = false;
            connect();
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            if (!inside) {
                open(true);
                return;
            }
            view.loadDataWithBaseURL(null, "<!DOCTYPE html><html lang=ar dir=rtl><meta name=viewport content='width=device-width'>"
                    + "<body style='font:18px sans-serif;text-align:center;padding:30vh 24px 0;background:#edf1f7;color:#1e293b'>"
                    + "<h2>\u0645\u0641\u064a\u0634 \u0646\u062a</h2><p>\u0634\u063a\u0651\u0644 \u0627\u0644\u0646\u062a \u0623\u0648\u0644 \u0645\u0631\u0629 \u0628\u0633\u060c \u0648\u0628\u0639\u062f\u0647\u0627 \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062c \u0628\u064a\u0641\u062a\u062d \u0645\u0646 \u063a\u064a\u0631 \u0646\u062a.</p>"
                    + "<a href='" + HOME + "' style='display:inline-block;margin-top:16px;padding:14px 32px;border-radius:12px;background:#2563eb;color:#fff;text-decoration:none'>\u062c\u0631\u0628 \u062a\u0627\u0646\u064a</a>",
                    "text/html", "utf-8", null);
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view != web) return true;
            port = null;
            web.destroy();
            build();
            open(false);
            return true;
        }
    }

    private final class Chrome extends WebChromeClient {
        @Override
        public void onPermissionRequest(PermissionRequest request) {
            boolean video = false;
            boolean audio = false;
            for (String r : request.getResources()) {
                video |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r);
                audio |= PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r);
            }
            Uri from = request.getOrigin();
            // The page asks for the camera or for the microphone, never for both at once.
            if (video == audio || !"https".equals(from.getScheme()) || !"mostafa7673.github.io".equals(from.getHost())) {
                request.deny();
            } else if (audio) {
                if (has(Manifest.permission.RECORD_AUDIO)) {
                    request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    if (micAsk != null) micAsk.deny();
                    micAsk = request;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, ASK_MIC);
                }
            } else if (has(Manifest.permission.CAMERA)) {
                request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            } else {
                if (cameraAsk != null) cameraAsk.deny();
                cameraAsk = request;
                requestPermissions(new String[]{Manifest.permission.CAMERA}, ASK_CAMERA);
            }
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (chosen != null) chosen.onReceiveValue(null);
            chosen = callback;
            String[] types = params.getAcceptTypes();
            accept = types == null ? "" : String.join(",", types);
            boolean image = accept.startsWith("image/") && !accept.contains(",");
            // The CAMERA permission is in the manifest, so the camera app may only be opened once it is granted.
            if (image && params.isCaptureEnabled() && !has(Manifest.permission.CAMERA)) {
                photoAsk = true;
                requestPermissions(new String[]{Manifest.permission.CAMERA}, ASK_CAMERA);
            } else {
                choose(image, params.isCaptureEnabled());
            }
            return true;
        }
    }

    /** Opens the camera for a new photo, or the phone's file list. */
    private void choose(boolean image, boolean capture) {
        photo = null;
        if (image && capture) {
            try {
                File f = Files.file(this, "photo-" + System.currentTimeMillis() + ".jpg");
                f.createNewFile();
                photo = Files.uri(f);
            } catch (IOException e) {
                photo = null;
            }
        }
        Intent intent;
        if (photo != null) {
            intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            intent.setClipData(ClipData.newRawUri("", photo));
        } else {
            intent = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(image ? "image/*" : "audio/*".equals(accept) ? accept : "*/*");
            // Several kinds, such as a photo or a PDF. A file ending such as .json is not a kind that Android knows.
            if (!image && accept.contains(",") && !accept.contains(".")) intent.putExtra(Intent.EXTRA_MIME_TYPES, accept.split(","));
        }
        try {
            startActivityForResult(intent, PICK_FILE);
        } catch (RuntimeException e) {
            if (chosen != null) chosen.onReceiveValue(null);
            chosen = null;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != PICK_FILE || chosen == null) return;
        Uri uri = result != RESULT_OK ? null : photo != null ? photo : data == null ? null : data.getData();
        chosen.onReceiveValue(uri == null ? null : new Uri[]{uri});
        chosen = null;
        photo = null;
    }

    private boolean has(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        boolean ok = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (code == ASK_CAMERA && photoAsk) {
            photoAsk = false;
            if (chosen != null) choose(true, ok);
        } else if (code == ASK_CAMERA && cameraAsk != null) {
            if (ok) cameraAsk.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else cameraAsk.deny();
            cameraAsk = null;
        } else if (code == ASK_MIC && micAsk != null) {
            if (ok) micAsk.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else micAsk.deny();
            micAsk = null;
        } else if (code == ASK_CONTACTS && contactsAsk >= 0) {
            int id = contactsAsk;
            contactsAsk = -1;
            if (ok) sendContacts(id);
            else reply(id, false, "never", results.length > 0 && !shouldShowRequestPermissionRationale(Manifest.permission.READ_CONTACTS));
        }
    }

    /* ---------- The page and the app ---------- */

    private void connect() {
        if (port != null) port.close();
        WebMessagePort[] ends = web.createWebMessageChannel();
        port = ends[0];
        port.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override
            public void onMessage(WebMessagePort from, WebMessage message) {
                try {
                    JSONObject m = new JSONObject(message.getData());
                    handle(m.optInt("id", -1), m.optString("f"), m);
                } catch (JSONException e) {
                    // Not one of our messages.
                }
            }
        });
        web.postWebMessage(new WebMessage("mkz", new WebMessagePort[]{ends[1]}), Uri.parse(ORIGIN));
        watch();
    }

    private void send(JSONObject message) {
        if (port == null) return;
        try {
            port.postMessage(new WebMessage(message.toString()));
        } catch (IllegalStateException e) {
            port = null;
        }
    }

    private void event(String name) {
        try {
            send(new JSONObject().put("ev", name));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    private void reply(int id, boolean ok, String key, Object value) {
        try {
            JSONObject o = new JSONObject().put("id", id).put("ok", ok);
            if (key != null) o.put(key, value);
            send(o);
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    void handle(int id, String f, JSONObject m) {
        switch (f) {
            case "contacts":
                if (has(Manifest.permission.READ_CONTACTS)) {
                    sendContacts(id);
                } else if (m.optBoolean("ask")) {
                    if (contactsAsk >= 0) reply(contactsAsk, false, null, null);
                    contactsAsk = id;
                    requestPermissions(new String[]{Manifest.permission.READ_CONTACTS}, ASK_CONTACTS);
                } else {
                    reply(id, false, null, null);
                }
                break;
            case "settings":
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null)));
                reply(id, true, null, null);
                break;
            case "open":
                reply(id, openOutside(Uri.parse(m.optString("url"))), null, null);
                break;
            case "save":
                save(id, m.optString("name", "file"), m.optString("mime", "application/octet-stream"), m.optString("b64"), m.optBoolean("share"));
                break;
            case "shared":
                JSONObject file = shared;
                shared = null;
                if (file == null) {
                    reply(id, false, null, null);
                    break;
                }
                try {
                    send(file.put("id", id).put("ok", true));
                } catch (JSONException e) {
                    throw new IllegalStateException(e);
                }
                break;
            case "view":
                view(id, m.optString("name", "file"), m.optString("mime", "application/pdf"), m.optString("b64"));
                break;
            case "print":
                print(m.optString("title"), m.optString("html"));
                reply(id, true, null, null);
                break;
            default:
                reply(id, false, null, null);
        }
    }

    private void sendContacts(int id) {
        watch();
        ContentResolver resolver = getContentResolver();
        work.execute(() -> {
            Object list;
            try {
                list = Contacts.read(resolver);
            } catch (RuntimeException e) {
                list = null;
            }
            Object found = list;
            main.post(() -> reply(id, found != null, "list", found));
        });
    }

    private void watch() {
        if (watching || !has(Manifest.permission.READ_CONTACTS)) return;
        getContentResolver().registerContentObserver(ContactsContract.Contacts.CONTENT_URI, true, watcher);
        watching = true;
    }

    /** Puts the file in Downloads, or hands it to another app when the page asks to share it. */
    private void save(int id, String name, String mime, String b64, boolean share) {
        work.execute(() -> {
            Uri uri = null;
            try {
                byte[] data = Base64.decode(b64, Base64.DEFAULT);
                if (!share && Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri != null) try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                        out.write(data);
                    }
                } else {
                    File f = Files.file(this, name);
                    try (OutputStream out = new FileOutputStream(f)) {
                        out.write(data);
                    }
                    uri = Files.uri(f);
                }
            } catch (IOException | RuntimeException e) {
                uri = null;
            }
            Uri done = uri;
            boolean send = share || Build.VERSION.SDK_INT < 29;
            main.post(() -> {
                boolean ok = done != null;
                if (ok && send) {
                    Intent i = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, done).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    i.setClipData(ClipData.newRawUri("", done));
                    try {
                        // The program itself also accepts pictures, so it is left out of its own list.
                        startActivity(Intent.createChooser(i, null).putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS,
                                new ComponentName[]{new ComponentName(this, MainActivity.class)}));
                    } catch (RuntimeException e) {
                        ok = false;
                    }
                }
                reply(id, ok, "shared", send);
            });
        });
    }

    /** Opens a file, such as the PDF being checked, in the phone's own viewer. */
    private void view(int id, String name, String mime, String b64) {
        work.execute(() -> {
            Uri uri;
            try {
                File f = Files.file(this, name);
                try (OutputStream out = new FileOutputStream(f)) {
                    out.write(Base64.decode(b64, Base64.DEFAULT));
                }
                uri = Files.uri(f);
            } catch (IOException | RuntimeException e) {
                uri = null;
            }
            Uri done = uri;
            main.post(() -> {
                boolean ok = done != null;
                if (ok) try {
                    startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(done, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                } catch (RuntimeException e) {
                    ok = false;
                }
                reply(id, ok, null, null);
            });
        });
    }

    private void print(String title, String html) {
        printer = new WebView(this);
        printer.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                // The invoice font comes from the network, so give it a moment before the page is laid out for paper.
                main.postDelayed(() -> {
                    if (isFinishing() || view != printer) return;
                    String job = title.isEmpty() ? getString(R.string.app_name) : title;
                    ((PrintManager) getSystemService(PRINT_SERVICE)).print(job, view.createPrintDocumentAdapter(job),
                            new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                }, 700);
            }
        });
        printer.loadDataWithBaseURL(ORIGIN, html, "text/html", "utf-8", null);
    }

    /* ---------- Phone life cycle ---------- */

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (has(Manifest.permission.READ_CONTACTS)) event("contacts");
    }

    @Override
    protected void onPause() {
        // Behind the camera's "allow" question the page must stay awake, or it closes the scanner before the answer.
        if (cameraAsk == null && micAsk == null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.appBack&&appBack())", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onDestroy() {
        if (watching) getContentResolver().unregisterContentObserver(watcher);
        main.removeCallbacksAndMessages(null);
        work.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
