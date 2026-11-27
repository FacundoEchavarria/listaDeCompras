package com.facundoechavarria.micompra;

import android.app.Activity;
import android.os.CancellationSignal;
import android.webkit.WebView;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.google.android.gms.tasks.Task;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.Timestamp;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.auth.GoogleAuthProvider;
import com.google.firebase.firestore.DocumentReference;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FieldValue;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.FirebaseFirestoreException;
import com.google.firebase.firestore.FirebaseFirestoreSettings;
import com.google.firebase.firestore.ListenerRegistration;
import com.google.firebase.firestore.MemoryCacheSettings;
import com.google.firebase.firestore.MetadataChanges;
import com.google.firebase.firestore.QuerySnapshot;
import com.google.firebase.firestore.SnapshotMetadata;
import com.google.firebase.firestore.Source;
import com.google.firebase.firestore.Transaction;
import com.google.firebase.firestore.WriteBatch;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.Executor;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class FamilyBridge {
    private final Activity activity;
    private final Executor ui;
    private final Map<String, ListenerRegistration> watches = new HashMap<>();
    private FirebaseApp app;
    private FirebaseAuth auth;
    private FirebaseFirestore db;
    private FirebaseAuth.AuthStateListener authListener;
    private String webClientId;
    private CancellationSignal signInRequest;
    private boolean clearingCache;
    private boolean useMemoryCache;
    private boolean closed;

    FamilyBridge(Activity activity, WebView view, String assetOrigin) {
        this.activity = activity;
        ui = activity::runOnUiThread;
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(view, "MiCompraFamily", Collections.singleton(assetOrigin),
                    (webView, message, sourceOrigin, mainFrame, reply) -> {
                        if (mainFrame && assetOrigin.equals(sourceOrigin.toString())) {
                            handle(message.getData(), reply);
                        }
                    });
        }
    }

    private void handle(String message, JavaScriptReplyProxy reply) {
        if (closed || message == null) return;
        String id = "";
        String method = "";
        try {
            JSONObject request = new JSONObject(message);
            id = request.getString("id");
            method = request.getString("method");
            if (method.equals("init")) {
                initialize(id, reply);
                return;
            }
            if (db == null && !method.equals("unwatch")) {
                commandError(reply, id, method, "database");
                return;
            }
            switch (method) {
                case "signIn" -> signIn(id, reply);
                case "signOut" -> signOut(id, reply);
                case "watch" -> watch(id, reply, path(request), request.optBoolean("many"));
                case "unwatch" -> unwatch(id);
                case "get" -> get(id, reply, path(request), request.optBoolean("many"));
                case "commit" -> commit(id, reply, request.getJSONArray("changes"), request.getJSONArray("checks"));
                default -> error(reply, id, "command");
            }
        } catch (IOException | JSONException | IllegalArgumentException | IllegalStateException error) {
            commandError(reply, id, method, "config");
        }
    }

    private void initialize(String id, JavaScriptReplyProxy reply) throws IOException, JSONException {
        if (clearingCache) {
            error(reply, id, "in-progress");
            return;
        }
        if (auth == null) {
            JSONObject config;
            try (InputStream file = activity.getAssets().open("family-android.json")) {
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                byte[] buffer = new byte[1024];
                int count;
                while ((count = file.read(buffer)) != -1) bytes.write(buffer, 0, count);
                config = new JSONObject(new String(bytes.toByteArray(), StandardCharsets.UTF_8));
            }
            if (!config.has("projectId")) {
                result(reply, id, false);
                return;
            }
            webClientId = config.getString("webClientId");
            FirebaseOptions options = new FirebaseOptions.Builder()
                    .setProjectId(config.getString("projectId"))
                    .setApplicationId(config.getString("appId"))
                    .setApiKey(config.getString("apiKey"))
                    .build();
            for (FirebaseApp existing : FirebaseApp.getApps(activity)) {
                if (existing.getName().equals("mi-compra-family")) app = existing;
            }
            if (app == null) app = FirebaseApp.initializeApp(activity, options, "mi-compra-family");
            auth = FirebaseAuth.getInstance(app);
        }
        if (db == null) db = openDatabase();
        if (authListener != null) auth.removeAuthStateListener(authListener);
        authListener = state -> {
            FirebaseUser user = state.getCurrentUser();
            send(reply, json("event", "auth", "value", user == null ? null :
                    json("uid", user.getUid(), "email", user.getEmail(), "verified", user.isEmailVerified())));
        };
        auth.addAuthStateListener(authListener);
        result(reply, id, json("webUrl", "https://" + app.getOptions().getProjectId() + ".firebaseapp.com"));
    }

    private void signIn(String id, JavaScriptReplyProxy reply) {
        if (signInRequest != null) {
            error(reply, id, "in-progress");
            return;
        }
        GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(new GetSignInWithGoogleOption.Builder(webClientId).build())
                .build();
        signInRequest = new CancellationSignal();
        CredentialManager.create(activity).getCredentialAsync(activity, request, signInRequest, ui,
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse response) {
                        signInRequest = null;
                        if (closed) return;
                        try {
                            String token = GoogleIdTokenCredential.createFrom(response.getCredential().getData()).getIdToken();
                            respond(auth.signInWithCredential(GoogleAuthProvider.getCredential(token, null)), id, reply);
                        } catch (IllegalArgumentException failure) {
                            error(reply, id, "google-sign-in");
                        }
                    }

                    @Override
                    public void onError(GetCredentialException failure) {
                        signInRequest = null;
                        error(reply, id, failure instanceof NoCredentialException ? "no-credentials" : "google-sign-in");
                    }
                });
    }

    private void signOut(String id, JavaScriptReplyProxy reply) {
        removeWatches();
        FirebaseFirestore previous = db;
        auth.signOut();
        db = null;
        clearingCache = true;
        CredentialManager.create(activity).clearCredentialStateAsync(new ClearCredentialStateRequest(),
                null, ui, new CredentialManagerCallback<Void, ClearCredentialException>() {
                    @Override public void onResult(Void ignored) {}
                    @Override public void onError(ClearCredentialException failure) {}
                });
        previous.terminate().onSuccessTask(ui, ignored -> previous.clearPersistence())
                .addOnCompleteListener(ui, task -> {
                    clearingCache = false;
                    if (closed) return;
                    useMemoryCache = !task.isSuccessful();
                    try {
                        db = openDatabase();
                        if (useMemoryCache) error(reply, id, "cache");
                        else result(reply, id, null);
                    } catch (IllegalStateException failure) {
                        error(reply, id, "database");
                    }
                });
    }

    private FirebaseFirestore openDatabase() {
        FirebaseFirestore instance = FirebaseFirestore.getInstance(app);
        if (useMemoryCache) {
            instance.setFirestoreSettings(new FirebaseFirestoreSettings.Builder()
                    .setLocalCacheSettings(MemoryCacheSettings.newBuilder().build()).build());
        }
        return instance;
    }

    private static String path(JSONObject command) throws JSONException {
        String path = command.getString("path");
        if (!path.equals("setup/family") && !path.equals("families/home")
                && !path.startsWith("families/home/")) {
            throw new IllegalArgumentException("Unexpected family path");
        }
        return path;
    }

    private void get(String id, JavaScriptReplyProxy reply, String path, boolean many) {
        if (many) {
            db.collection(path).get(Source.SERVER).addOnCompleteListener(ui, task -> {
                if (task.isSuccessful()) result(reply, id, documents(task.getResult()));
                else error(reply, id, failure(task));
            });
        } else {
            db.document(path).get(Source.SERVER).addOnCompleteListener(ui, task -> {
                if (task.isSuccessful()) result(reply, id, document(task.getResult()));
                else error(reply, id, failure(task));
            });
        }
    }

    private void watch(String id, JavaScriptReplyProxy reply, String path, boolean many) {
        unwatch(id);
        ListenerRegistration registration;
        if (many) {
            registration = db.collection(path).addSnapshotListener(ui, MetadataChanges.INCLUDE, (snapshot, error) -> {
                if (error != null) watchError(reply, id, error);
                else watchResult(reply, id, documents(snapshot), snapshot.getMetadata());
            });
        } else {
            registration = db.document(path).addSnapshotListener(ui, MetadataChanges.INCLUDE, (snapshot, error) -> {
                if (error != null) watchError(reply, id, error);
                else watchResult(reply, id, document(snapshot), snapshot.getMetadata());
            });
        }
        watches.put(id, registration);
    }

    private void unwatch(String id) {
        ListenerRegistration registration = watches.remove(id);
        if (registration != null) registration.remove();
    }

    private void removeWatches() {
        for (ListenerRegistration registration : watches.values()) registration.remove();
        watches.clear();
    }

    private void commit(String id, JavaScriptReplyProxy reply, JSONArray writes, JSONArray expected) throws JSONException {
        List<Change> changes = new ArrayList<>();
        for (int i = 0; i < writes.length(); i++) {
            JSONObject write = writes.getJSONObject(i);
            changes.add(new Change(db.document(path(write)), write.getString("action"), values(write.optJSONObject("data"))));
        }
        if (expected.length() == 0) {
            WriteBatch batch = db.batch();
            for (Change change : changes) change.apply(batch);
            respond(batch.commit(), id, reply);
            return;
        }
        List<Check> checks = new ArrayList<>();
        for (int i = 0; i < expected.length(); i++) {
            JSONObject check = expected.getJSONObject(i);
            checks.add(new Check(db.document(path(check)), check.isNull("fields") ? null : values(check.getJSONObject("fields"))));
        }
        respond(db.runTransaction(transaction -> {
            for (Check check : checks) check.verify(transaction);
            for (Change change : changes) change.apply(transaction);
            return null;
        }), id, reply);
    }

    private record Change(DocumentReference ref, String action, Map<String, Object> values) {
        void apply(WriteBatch batch) {
            switch (action) {
                case "set" -> batch.set(ref, values);
                case "update" -> batch.update(ref, values);
                case "delete" -> batch.delete(ref);
                default -> throw new IllegalArgumentException("Unexpected Firestore write");
            }
        }

        void apply(Transaction transaction) {
            switch (action) {
                case "set" -> transaction.set(ref, values);
                case "update" -> transaction.update(ref, values);
                case "delete" -> transaction.delete(ref);
                default -> throw new IllegalArgumentException("Unexpected Firestore write");
            }
        }
    }

    private record Check(DocumentReference ref, Map<String, Object> fields) {
        void verify(Transaction transaction) throws FirebaseFirestoreException {
            DocumentSnapshot snapshot = transaction.get(ref);
            boolean match = fields == null ? !snapshot.exists() : snapshot.exists();
            if (match && fields != null) {
                for (Map.Entry<String, Object> field : fields.entrySet()) {
                    Object actual = snapshot.get(field.getKey());
                    Object expected = field.getValue();
                    if (actual instanceof Number a && expected instanceof Number b) {
                        match = a.doubleValue() == b.doubleValue();
                    } else {
                        match = Objects.equals(actual, expected);
                    }
                    if (!match) break;
                }
            }
            if (!match) throw new FirebaseFirestoreException("conflict", FirebaseFirestoreException.Code.FAILED_PRECONDITION);
        }
    }

    private static Map<String, Object> values(JSONObject input) throws JSONException {
        Map<String, Object> output = new LinkedHashMap<>();
        if (input == null) return output;
        var keys = input.keys();
        while (keys.hasNext()) {
            String key = keys.next();
            output.put(key, fromJson(input.get(key)));
        }
        return output;
    }

    private static Object fromJson(Object value) throws JSONException {
        if (value instanceof JSONObject object) {
            if (object.optBoolean("$now")) return FieldValue.serverTimestamp();
            if (object.has("$increment")) return FieldValue.increment(object.getLong("$increment"));
            return values(object);
        }
        if (value instanceof JSONArray array) {
            List<Object> output = new ArrayList<>();
            for (int i = 0; i < array.length(); i++) output.add(fromJson(array.get(i)));
            return output;
        }
        return value == JSONObject.NULL ? null : value;
    }

    private static Object toJson(Object value) {
        if (value instanceof Timestamp time) return Instant.ofEpochSecond(time.getSeconds(), time.getNanoseconds()).toString();
        if (value instanceof Map<?, ?> map) {
            JSONObject output = new JSONObject();
            map.forEach((key, item) -> put(output, String.valueOf(key), toJson(item)));
            return output;
        }
        if (value instanceof List<?> list) {
            JSONArray output = new JSONArray();
            list.forEach(item -> output.put(toJson(item)));
            return output;
        }
        return value;
    }

    private static JSONObject document(DocumentSnapshot snapshot) {
        if (!snapshot.exists()) return null;
        JSONObject data = (JSONObject) toJson(snapshot.getData());
        put(data, "id", snapshot.getId());
        return data;
    }

    private static JSONArray documents(QuerySnapshot snapshot) {
        JSONArray data = new JSONArray();
        for (DocumentSnapshot item : snapshot.getDocuments()) data.put(document(item));
        return data;
    }

    private void respond(Task<?> task, String id, JavaScriptReplyProxy reply) {
        task.addOnCompleteListener(ui, completed -> {
            if (completed.isSuccessful()) result(reply, id, null);
            else error(reply, id, failure(completed));
        });
    }

    private static String failure(Task<?> task) {
        return task.getException() instanceof FirebaseFirestoreException error
                ? error.getCode().name().toLowerCase(java.util.Locale.ROOT).replace('_', '-')
                : "firebase";
    }

    private void watchResult(JavaScriptReplyProxy reply, String id, Object data, SnapshotMetadata meta) {
        send(reply, json("event", "watch", "id", id, "value",
                json("data", data, "cached", meta.isFromCache(), "pending", meta.hasPendingWrites())));
    }

    private void watchError(JavaScriptReplyProxy reply, String id, FirebaseFirestoreException failure) {
        send(reply, json("event", "watch", "id", id, "error",
                failure.getCode().name().toLowerCase(java.util.Locale.ROOT).replace('_', '-')));
    }

    private void result(JavaScriptReplyProxy reply, String id, Object value) {
        send(reply, json("id", id, "value", value));
    }

    private void error(JavaScriptReplyProxy reply, String id, String value) {
        send(reply, json("id", id, "error", value));
    }

    private void commandError(JavaScriptReplyProxy reply, String id, String method, String value) {
        if (method.equals("watch")) send(reply, json("event", "watch", "id", id, "error", value));
        else error(reply, id, value);
    }

    private void send(JavaScriptReplyProxy reply, JSONObject payload) {
        if (!closed && WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            reply.postMessage(payload.toString());
        }
    }

    private static void put(JSONObject target, String key, Object value) {
        try {
            target.put(key, value == null ? JSONObject.NULL : value);
        } catch (JSONException error) {
            throw new IllegalArgumentException("Invalid JSON result", error);
        }
    }

    private static JSONObject json(Object... fields) {
        JSONObject object = new JSONObject();
        for (int i = 0; i < fields.length; i += 2) put(object, (String) fields[i], fields[i + 1]);
        return object;
    }

    void close() {
        closed = true;
        if (signInRequest != null) signInRequest.cancel();
        removeWatches();
        if (authListener != null) auth.removeAuthStateListener(authListener);
    }
}
