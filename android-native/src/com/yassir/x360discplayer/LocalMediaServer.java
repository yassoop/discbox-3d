package com.yassir.x360discplayer;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Context;
import android.content.res.AssetManager;
import android.database.Cursor;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.provider.MediaStore;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Embedded localhost HTTP server inside the Android APK.
 * Serves:
 *  - assets/www/* (Vite React + Three.js 3D app over http://127.0.0.1 for full WebGL2 + WebAudio)
 *  - /api/library & /api/rescan (Android MediaStore local music scanner)
 *  - /media/audio/<id> (Full HTTP 206 Range streaming directly from Android ContentResolver)
 *  - /media/cover/<id> (Embedded art -> local disk cache -> iTunes 600x600 / Deezer XL auto-fetch)
 *  - /api/lyrics/<id> (Local disk cache -> LRCLIB synced LRC & plain lyrics)
 */
public class LocalMediaServer {
    private static class TrackInfo {
        String id;
        long mediaStoreId;
        Uri contentUri;
        String fileName;
        String folderName;
        String title;
        String artist;
        String album;
        double duration;
        long mtimeMs;
        String mimeType;
    }

    private final Context context;
    private final File coversDir;
    private final File lyricsDir;
    private final ExecutorService pool = Executors.newFixedThreadPool(6);
    private final Map<String, TrackInfo> trackMap = new ConcurrentHashMap<>();
    private volatile List<TrackInfo> trackList = Collections.emptyList();
    private ServerSocket serverSocket;
    private volatile boolean running = false;
    private int port = 0;

    public LocalMediaServer(Context context) {
        this.context = context.getApplicationContext();
        this.coversDir = new File(this.context.getFilesDir(), "covers");
        this.lyricsDir = new File(this.context.getFilesDir(), "lyrics");
        this.coversDir.mkdirs();
        this.lyricsDir.mkdirs();
    }

    public int start() throws IOException {
        if (running && serverSocket != null) return port;
        serverSocket = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
        port = serverSocket.getLocalPort();
        running = true;
        scanMediaStore();

        pool.execute(() -> {
            while (running) {
                try {
                    Socket client = serverSocket.accept();
                    pool.execute(() -> handleClient(client));
                } catch (IOException ignored) {
                    if (!running) break;
                }
            }
        });
        return port;
    }

    public void stop() {
        running = false;
        try {
            if (serverSocket != null) serverSocket.close();
        } catch (IOException ignored) {
        }
        pool.shutdownNow();
    }

    public synchronized void scanMediaStore() {
        List<TrackInfo> found = new ArrayList<>();
        Map<String, TrackInfo> nextMap = new HashMap<>();

        ContentResolver resolver = context.getContentResolver();
        Uri collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
        List<String> cols = new ArrayList<>();
        cols.add(MediaStore.Audio.Media._ID);
        cols.add(MediaStore.Audio.Media.TITLE);
        cols.add(MediaStore.Audio.Media.ARTIST);
        cols.add(MediaStore.Audio.Media.ALBUM);
        cols.add(MediaStore.Audio.Media.DURATION);
        cols.add(MediaStore.Audio.Media.DISPLAY_NAME);
        cols.add(MediaStore.Audio.Media.MIME_TYPE);
        cols.add(MediaStore.Audio.Media.DATE_MODIFIED);
        if (Build.VERSION.SDK_INT >= 29) {
            cols.add(MediaStore.Audio.Media.RELATIVE_PATH);
        }

        String selection = MediaStore.Audio.Media.IS_MUSIC + " != 0 OR " + MediaStore.Audio.Media.DURATION + " > 10000";
        String sortOrder = MediaStore.Audio.Media.TITLE + " COLLATE NOCASE ASC";

        try (Cursor cursor = resolver.query(
                collection,
                cols.toArray(new String[0]),
                selection,
                null,
                sortOrder
        )) {
            if (cursor != null) {
                int idCol = cursor.getColumnIndex(MediaStore.Audio.Media._ID);
                int titleCol = cursor.getColumnIndex(MediaStore.Audio.Media.TITLE);
                int artistCol = cursor.getColumnIndex(MediaStore.Audio.Media.ARTIST);
                int albumCol = cursor.getColumnIndex(MediaStore.Audio.Media.ALBUM);
                int durCol = cursor.getColumnIndex(MediaStore.Audio.Media.DURATION);
                int nameCol = cursor.getColumnIndex(MediaStore.Audio.Media.DISPLAY_NAME);
                int mimeCol = cursor.getColumnIndex(MediaStore.Audio.Media.MIME_TYPE);
                int modCol = cursor.getColumnIndex(MediaStore.Audio.Media.DATE_MODIFIED);
                int relCol = Build.VERSION.SDK_INT >= 29
                        ? cursor.getColumnIndex(MediaStore.Audio.Media.RELATIVE_PATH)
                        : -1;

                while (cursor.moveToNext()) {
                    long msId = cursor.getLong(idCol);
                    long durMs = durCol >= 0 ? cursor.getLong(durCol) : 0;
                    if (durMs > 0 && durMs < 4000) continue; // skip tiny notification sounds

                    String displayName = nameCol >= 0 ? cursor.getString(nameCol) : ("track_" + msId + ".mp3");
                    if (displayName == null) displayName = "track_" + msId + ".mp3";
                    String rawTitle = titleCol >= 0 ? cursor.getString(titleCol) : null;
                    String rawArtist = artistCol >= 0 ? cursor.getString(artistCol) : null;
                    String rawAlbum = albumCol >= 0 ? cursor.getString(albumCol) : null;
                    String mime = mimeCol >= 0 ? cursor.getString(mimeCol) : "audio/mpeg";
                    long modSec = modCol >= 0 ? cursor.getLong(modCol) : 0;

                    String folderName = "Device Music";
                    if (relCol >= 0) {
                        String rel = cursor.getString(relCol);
                        if (rel != null && !rel.trim().isEmpty()) {
                            String cleaned = rel.replaceAll("/+$", "");
                            int slash = cleaned.lastIndexOf('/');
                            folderName = slash >= 0 ? cleaned.substring(slash + 1) : cleaned;
                        }
                    }

                    // Fallback to "Title - Artist" filename parsing when tags are generic
                    String title = rawTitle != null ? rawTitle.trim() : "";
                    String artist = rawArtist != null ? rawArtist.trim() : "";
                    if (artist.equalsIgnoreCase("<unknown>") || artist.isEmpty()) {
                        String base = displayName.replaceFirst("\\.[^.]+$", "");
                        int dash = base.lastIndexOf(" - ");
                        if (dash > 0 && dash < base.length() - 3) {
                            if (title.isEmpty() || title.equals(base)) {
                                title = base.substring(0, dash).trim();
                            }
                            artist = base.substring(dash + 3).trim();
                        } else {
                            artist = "Unknown Artist";
                        }
                    }
                    if (title.isEmpty()) {
                        title = displayName.replaceFirst("\\.[^.]+$", "");
                    }

                    TrackInfo t = new TrackInfo();
                    t.id = "and_" + msId;
                    t.mediaStoreId = msId;
                    t.contentUri = ContentUris.withAppendedId(collection, msId);
                    t.fileName = displayName;
                    t.folderName = folderName.isEmpty() ? "Music" : folderName;
                    t.title = title;
                    t.artist = artist;
                    t.album = (rawAlbum == null || rawAlbum.equalsIgnoreCase("<unknown>")) ? t.folderName : rawAlbum;
                    t.duration = durMs / 1000.0;
                    t.mtimeMs = modSec * 1000L;
                    t.mimeType = (mime != null && !mime.isEmpty()) ? mime : "audio/mpeg";

                    found.add(t);
                    nextMap.put(t.id, t);
                }
            }
        } catch (SecurityException ignored) {
            // Permission not granted yet
        } catch (Exception ignored) {
        }

        trackMap.clear();
        trackMap.putAll(nextMap);
        trackList = found;
    }

    private void handleClient(Socket socket) {
        try (Socket s = socket) {
            s.setSoTimeout(15000);
            BufferedReader reader = new BufferedReader(
                    new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8)
            );
            OutputStream out = s.getOutputStream();

            String requestLine = reader.readLine();
            if (requestLine == null || requestLine.isEmpty()) return;
            String[] parts = requestLine.split(" ");
            if (parts.length < 2) return;
            String method = parts[0];
            String fullTarget = parts[1];

            Map<String, String> headers = new HashMap<>();
            String line;
            while ((line = reader.readLine()) != null && !line.isEmpty()) {
                int idx = line.indexOf(':');
                if (idx > 0) {
                    headers.put(
                            line.substring(0, idx).trim().toLowerCase(Locale.US),
                            line.substring(idx + 1).trim()
                    );
                }
            }

            if ("OPTIONS".equalsIgnoreCase(method)) {
                sendSimple(out, 204, "No Content", "text/plain", new byte[0]);
                return;
            }

            String path = fullTarget;
            String query = "";
            int qIdx = fullTarget.indexOf('?');
            if (qIdx >= 0) {
                path = fullTarget.substring(0, qIdx);
                query = fullTarget.substring(qIdx + 1);
            }

            if ("/api/library".equals(path)) {
                if (trackList.isEmpty()) scanMediaStore();
                byte[] json = buildLibraryJson().getBytes(StandardCharsets.UTF_8);
                sendSimple(out, 200, "OK", "application/json; charset=utf-8", json);
                return;
            }

            if ("/api/rescan".equals(path)) {
                scanMediaStore();
                byte[] json = buildLibraryJson().getBytes(StandardCharsets.UTF_8);
                sendSimple(out, 200, "OK", "application/json; charset=utf-8", json);
                return;
            }

            if (path.startsWith("/api/lyrics/")) {
                String trackId = URLDecoder.decode(path.substring("/api/lyrics/".length()), "UTF-8");
                boolean force = query.contains("refresh=1");
                byte[] json = resolveLyricsJson(trackId, force).getBytes(StandardCharsets.UTF_8);
                sendSimple(out, 200, "OK", "application/json; charset=utf-8", json);
                return;
            }

            if (path.startsWith("/media/cover/")) {
                String trackId = URLDecoder.decode(path.substring("/media/cover/".length()), "UTF-8");
                byte[] img = resolveCoverBytes(trackId);
                if (img != null && img.length > 0) {
                    sendCachedImage(out, img);
                } else {
                    sendSimple(out, 404, "Not Found", "text/plain", "No cover".getBytes(StandardCharsets.UTF_8));
                }
                return;
            }

            if (path.startsWith("/media/audio/")) {
                String trackId = URLDecoder.decode(path.substring("/media/audio/".length()), "UTF-8");
                streamAudio(out, trackId, headers.get("range"));
                return;
            }

            serveAsset(out, path);
        } catch (Exception ignored) {
        }
    }

    private String buildLibraryJson() {
        try {
            JSONArray arr = new JSONArray();
            for (TrackInfo t : trackList) {
                JSONObject o = new JSONObject();
                o.put("id", t.id);
                o.put("filePath", t.contentUri.toString());
                o.put("fileName", t.fileName);
                o.put("folderName", t.folderName);
                o.put("rootFolder", "Android Storage");
                o.put("title", t.title);
                o.put("artist", t.artist);
                o.put("album", t.album);
                o.put("duration", t.duration);
                o.put("mtimeMs", t.mtimeMs);
                o.put("coverUrl", "/media/cover/" + URLEncoder.encode(t.id, "UTF-8"));
                o.put("coverStatus", "ready");
                arr.put(o);
            }
            JSONObject progress = new JSONObject();
            progress.put("total", 0);
            progress.put("completed", 0);
            progress.put("inFlight", 0);
            progress.put("running", false);

            JSONArray folders = new JSONArray();
            folders.put("Android Device Music");

            JSONObject root = new JSONObject();
            root.put("tracks", arr);
            root.put("folders", folders);
            root.put("coverProgress", progress);
            return root.toString();
        } catch (Exception e) {
            return "{\"tracks\":[],\"folders\":[],\"coverProgress\":{\"total\":0,\"completed\":0,\"inFlight\":0,\"running\":false}}";
        }
    }

    private void streamAudio(OutputStream out, String trackId, String rangeHeader) throws IOException {
        TrackInfo track = trackMap.get(trackId);
        if (track == null) {
            sendSimple(out, 404, "Not Found", "text/plain", "Track not found".getBytes(StandardCharsets.UTF_8));
            return;
        }

        try (ParcelFileDescriptor pfd = context.getContentResolver().openFileDescriptor(track.contentUri, "r")) {
            if (pfd == null) {
                sendSimple(out, 404, "Not Found", "text/plain", "Unreadable".getBytes(StandardCharsets.UTF_8));
                return;
            }
            long fileSize = pfd.getStatSize();
            if (fileSize <= 0) {
                // Fallback full stream
                try (InputStream is = new FileInputStream(pfd.getFileDescriptor())) {
                    byte[] all = readAllBytes(is);
                    sendSimple(out, 200, "OK", track.mimeType, all);
                }
                return;
            }

            long start = 0;
            long end = fileSize - 1;
            boolean partial = false;
            if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
                String spec = rangeHeader.substring(6).trim();
                int dash = spec.indexOf('-');
                if (dash >= 0) {
                    String sPart = spec.substring(0, dash).trim();
                    String ePart = spec.substring(dash + 1).trim();
                    if (!sPart.isEmpty()) start = Long.parseLong(sPart);
                    if (!ePart.isEmpty()) end = Math.min(Long.parseLong(ePart), fileSize - 1);
                    partial = true;
                }
            }
            if (start > end || start >= fileSize) {
                String hdr = "HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + fileSize + "\r\nConnection: close\r\n\r\n";
                out.write(hdr.getBytes(StandardCharsets.US_ASCII));
                out.flush();
                return;
            }

            long length = end - start + 1;
            StringBuilder hdr = new StringBuilder();
            hdr.append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
            hdr.append("Content-Type: ").append(track.mimeType).append("\r\n");
            hdr.append("Content-Length: ").append(length).append("\r\n");
            hdr.append("Accept-Ranges: bytes\r\n");
            hdr.append("Access-Control-Allow-Origin: *\r\n");
            if (partial) {
                hdr.append("Content-Range: bytes ").append(start).append("-").append(end).append("/").append(fileSize).append("\r\n");
            }
            hdr.append("Connection: close\r\n\r\n");
            out.write(hdr.toString().getBytes(StandardCharsets.US_ASCII));

            try (FileInputStream fis = new FileInputStream(pfd.getFileDescriptor())) {
                fis.getChannel().position(start);
                byte[] buf = new byte[32768];
                long remaining = length;
                while (remaining > 0) {
                    int read = fis.read(buf, 0, (int) Math.min(buf.length, remaining));
                    if (read <= 0) break;
                    out.write(buf, 0, read);
                    remaining -= read;
                }
                out.flush();
            }
        }
    }

    private byte[] resolveCoverBytes(String trackId) {
        File cached = new File(coversDir, trackId + ".jpg");
        if (cached.exists() && cached.length() > 256) {
            try (FileInputStream fis = new FileInputStream(cached)) {
                return readAllBytes(fis);
            } catch (IOException ignored) {
            }
        }

        TrackInfo track = trackMap.get(trackId);
        if (track == null) return null;

        // 1. Embedded artwork inside audio file
        MediaMetadataRetriever mmr = new MediaMetadataRetriever();
        try {
            mmr.setDataSource(context, track.contentUri);
            byte[] embedded = mmr.getEmbeddedPicture();
            if (embedded != null && embedded.length > 256) {
                saveBytes(cached, embedded);
                return embedded;
            }
        } catch (Exception ignored) {
        } finally {
            try {
                mmr.release();
            } catch (Exception ignored) {
            }
        }

        // 2. Online HD cover art lookup (iTunes 600x600 -> Deezer fallback)
        String cleanTitle = cleanQuery(track.title);
        String cleanArtist = "Unknown Artist".equals(track.artist) ? "" : cleanQuery(track.artist.split(",")[0]);
        String term = (cleanTitle + " " + cleanArtist).trim();
        if (term.isEmpty()) return null;

        String remoteUrl = lookupItunesCover(term);
        if (remoteUrl == null) remoteUrl = lookupDeezerCover(term);
        if (remoteUrl != null) {
            byte[] downloaded = httpGetBytes(remoteUrl, 6000);
            if (downloaded != null && downloaded.length > 512) {
                saveBytes(cached, downloaded);
                return downloaded;
            }
        }
        return null;
    }

    private String lookupItunesCover(String term) {
        try {
            String url = "https://itunes.apple.com/search?term=" + URLEncoder.encode(term, "UTF-8") + "&entity=song&limit=2";
            String body = httpGetString(url, 5500);
            if (body == null) return null;
            JSONObject obj = new JSONObject(body);
            JSONArray results = obj.optJSONArray("results");
            if (results != null && results.length() > 0) {
                String art = results.getJSONObject(0).optString("artworkUrl100", "");
                if (!art.isEmpty()) return art.replace("100x100bb", "600x600bb");
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String lookupDeezerCover(String term) {
        try {
            String url = "https://api.deezer.com/search?q=" + URLEncoder.encode(term, "UTF-8") + "&limit=2";
            String body = httpGetString(url, 5500);
            if (body == null) return null;
            JSONObject obj = new JSONObject(body);
            JSONArray data = obj.optJSONArray("data");
            if (data != null && data.length() > 0) {
                JSONObject album = data.getJSONObject(0).optJSONObject("album");
                if (album != null) {
                    String xl = album.optString("cover_xl", "");
                    if (!xl.isEmpty()) return xl;
                    String big = album.optString("cover_big", "");
                    if (!big.isEmpty()) return big;
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String resolveLyricsJson(String trackId, boolean forceRefresh) {
        File cacheFile = new File(lyricsDir, trackId + ".json");
        if (!forceRefresh && cacheFile.exists() && cacheFile.length() > 10) {
            try (FileInputStream fis = new FileInputStream(cacheFile)) {
                return new String(readAllBytes(fis), StandardCharsets.UTF_8);
            } catch (IOException ignored) {
            }
        }

        TrackInfo track = trackMap.get(trackId);
        if (track == null) {
            return emptyLyricsJson(trackId);
        }

        String cleanTitle = cleanQuery(track.title);
        String cleanArtist = "Unknown Artist".equals(track.artist) ? "" : cleanQuery(track.artist.split(",")[0]);

        try {
            JSONObject rec = null;
            if (!cleanArtist.isEmpty() && !cleanTitle.isEmpty()) {
                String url = "https://lrclib.net/api/get?artist_name="
                        + URLEncoder.encode(cleanArtist, "UTF-8")
                        + "&track_name=" + URLEncoder.encode(cleanTitle, "UTF-8");
                String raw = httpGetString(url, 6500);
                if (raw != null && raw.startsWith("{")) {
                    rec = new JSONObject(raw);
                }
            }

            if (rec == null) {
                String q = (cleanTitle + " " + cleanArtist).trim();
                String url = "https://lrclib.net/api/search?q=" + URLEncoder.encode(q, "UTF-8");
                String raw = httpGetString(url, 6500);
                if (raw != null && raw.startsWith("[")) {
                    JSONArray list = new JSONArray(raw);
                    for (int i = 0; i < list.length(); i++) {
                        JSONObject item = list.getJSONObject(i);
                        if (!item.isNull("syncedLyrics") && !item.optString("syncedLyrics", "").isEmpty()) {
                            rec = item;
                            break;
                        }
                        if (rec == null && (!item.isNull("plainLyrics") || item.optBoolean("instrumental", false))) {
                            rec = item;
                        }
                    }
                }
            }

            if (rec != null) {
                JSONObject out = new JSONObject();
                out.put("trackId", trackId);
                boolean instrumental = rec.optBoolean("instrumental", false);
                String synced = rec.isNull("syncedLyrics") ? "" : rec.optString("syncedLyrics", "");
                String plain = rec.isNull("plainLyrics") ? "" : rec.optString("plainLyrics", "");
                JSONArray parsedLines = parseLrcToJson(synced);

                out.put("instrumental", instrumental);
                out.put("synced", parsedLines.length() > 0);
                out.put("lines", parsedLines);
                out.put("plainText", plain.isEmpty() ? JSONObject.NULL : plain);
                out.put("source", (instrumental || parsedLines.length() > 0 || !plain.isEmpty()) ? "lrclib" : "none");

                String jsonStr = out.toString();
                if (!"none".equals(out.optString("source"))) {
                    saveBytes(cacheFile, jsonStr.getBytes(StandardCharsets.UTF_8));
                }
                return jsonStr;
            }
        } catch (Exception ignored) {
        }

        return emptyLyricsJson(trackId);
    }

    private static String emptyLyricsJson(String trackId) {
        try {
            JSONObject o = new JSONObject();
            o.put("trackId", trackId);
            o.put("synced", false);
            o.put("instrumental", false);
            o.put("lines", new JSONArray());
            o.put("plainText", JSONObject.NULL);
            o.put("source", "none");
            return o.toString();
        } catch (Exception e) {
            return "{\"trackId\":\"\",\"synced\":false,\"instrumental\":false,\"lines\":[],\"plainText\":null,\"source\":\"none\"}";
        }
    }

    private static JSONArray parseLrcToJson(String lrc) {
        JSONArray result = new JSONArray();
        if (lrc == null || lrc.trim().isEmpty()) return result;

        double offsetSec = 0.0;
        Pattern offsetPat = Pattern.compile("^\\[offset:\\s*([+-]?\\d+)\\s*]$", Pattern.CASE_INSENSITIVE);
        Pattern timePat = Pattern.compile("\\[(\\d{1,2}):(\\d{2})(?:[.:](\\d{1,3}))?]");

        List<double[]> times = new ArrayList<>();
        List<String> texts = new ArrayList<>();

        for (String rawLine : lrc.split("\\r?\\n")) {
            String trimmed = rawLine.trim();
            if (trimmed.isEmpty()) continue;
            Matcher om = offsetPat.matcher(trimmed);
            if (om.matches()) {
                offsetSec = Integer.parseInt(om.group(1)) / 1000.0;
                continue;
            }
            Matcher tm = timePat.matcher(trimmed);
            List<Double> lineTimes = new ArrayList<>();
            while (tm.find()) {
                int mins = Integer.parseInt(tm.group(1));
                int secs = Integer.parseInt(tm.group(2));
                String fracStr = tm.group(3);
                double frac = 0;
                if (fracStr != null) {
                    if (fracStr.length() == 3) frac = Integer.parseInt(fracStr) / 1000.0;
                    else if (fracStr.length() == 2) frac = Integer.parseInt(fracStr) / 100.0;
                    else frac = Integer.parseInt(fracStr) / 10.0;
                }
                lineTimes.add(Math.max(0.0, mins * 60.0 + secs + frac - offsetSec));
            }
            if (lineTimes.isEmpty()) continue;
            String text = timePat.matcher(trimmed).replaceAll("").trim();
            if (text.isEmpty()) continue;
            for (Double t : lineTimes) {
                times.add(new double[]{t, texts.size()});
                texts.add(text);
            }
        }

        Collections.sort(times, Comparator.comparingDouble(a -> a[0]));
        for (double[] pair : times) {
            try {
                JSONObject item = new JSONObject();
                item.put("time", pair[0]);
                item.put("text", texts.get((int) pair[1]));
                result.put(item);
            } catch (Exception ignored) {
            }
        }
        return result;
    }

    private void serveAsset(OutputStream out, String reqPath) throws IOException {
        String clean = reqPath.replaceFirst("^/+", "");
        if (clean.isEmpty()) clean = "index.html";
        if (clean.contains("..")) {
            sendSimple(out, 403, "Forbidden", "text/plain", "Forbidden".getBytes(StandardCharsets.UTF_8));
            return;
        }
        AssetManager assets = context.getAssets();
        InputStream is = null;
        try {
            is = assets.open("www/" + clean);
        } catch (IOException e) {
            clean = "index.html";
            is = assets.open("www/index.html");
        }
        try (InputStream stream = is) {
            byte[] data = readAllBytes(stream);
            sendSimple(out, 200, "OK", guessMime(clean), data);
        }
    }

    private static String guessMime(String path) {
        String lower = path.toLowerCase(Locale.US);
        if (lower.endsWith(".html")) return "text/html; charset=utf-8";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript; charset=utf-8";
        if (lower.endsWith(".css")) return "text/css; charset=utf-8";
        if (lower.endsWith(".json")) return "application/json; charset=utf-8";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        return "application/octet-stream";
    }

    private static void sendSimple(OutputStream out, int code, String status, String mime, byte[] body) throws IOException {
        String hdr = "HTTP/1.1 " + code + " " + status + "\r\n"
                + "Content-Type: " + mime + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Access-Control-Allow-Origin: *\r\n"
                + "Connection: close\r\n\r\n";
        out.write(hdr.getBytes(StandardCharsets.US_ASCII));
        if (body.length > 0) out.write(body);
        out.flush();
    }

    private static void sendCachedImage(OutputStream out, byte[] body) throws IOException {
        String hdr = "HTTP/1.1 200 OK\r\n"
                + "Content-Type: image/jpeg\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Cache-Control: public, max-age=31536000, immutable\r\n"
                + "Access-Control-Allow-Origin: *\r\n"
                + "Connection: close\r\n\r\n";
        out.write(hdr.getBytes(StandardCharsets.US_ASCII));
        out.write(body);
        out.flush();
    }

    private static String cleanQuery(String input) {
        if (input == null) return "";
        return input
                .replaceAll("\\(.*?\\)|\\[.*?\\]", " ")
                .replaceAll("(?i)\\b(feat\\.?|ft\\.?|slowed|sped up|acoustic|single ver\\.?|tiktok version|arabic version)\\b", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static byte[] httpGetBytes(String urlStr, int timeoutMs) {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(urlStr).openConnection();
            conn.setConnectTimeout(timeoutMs);
            conn.setReadTimeout(timeoutMs);
            conn.setRequestProperty("User-Agent", "X360DiscPlayer/1.3 (Android)");
            if (conn.getResponseCode() != 200) return null;
            try (InputStream is = new BufferedInputStream(conn.getInputStream())) {
                return readAllBytes(is);
            }
        } catch (Exception ignored) {
            return null;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static String httpGetString(String urlStr, int timeoutMs) {
        byte[] bytes = httpGetBytes(urlStr, timeoutMs);
        return bytes != null ? new String(bytes, StandardCharsets.UTF_8) : null;
    }

    private static void saveBytes(File file, byte[] bytes) {
        try (FileOutputStream fos = new FileOutputStream(file)) {
            fos.write(bytes);
        } catch (IOException ignored) {
        }
    }

    private static byte[] readAllBytes(InputStream is) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = is.read(buf)) != -1) {
            baos.write(buf, 0, n);
        }
        return baos.toByteArray();
    }
}
