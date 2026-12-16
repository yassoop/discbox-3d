# Xbox 360 NXE 3D Disc Music Player — Design Specification

## 1. Intent & Why

Turn a local music library into a nostalgic, tactile 3D experience inspired by the classic Xbox 360 NXE dashboard. Instead of scrolling a flat spreadsheet of MP3 filenames, the user browses glossy lime-green 3D game-style cases on a reflective curved shelf. Selecting a case triggers a physical-feeling 3D sequence: the case glides forward, swings open on its hinge, the disc lifts out of the tray, arcs into place squarely onto the center spindle of a 3D disc player, and spins up while the music plays.

## 2. User-Confirmed Decisions

These choices come directly from the user:
- **Platform:** Linux desktop application.
- **Music Source:** Auto-imports `/home/yassir/Pictures/Music/Sunnify` on startup (currently 125 MP3 files in `L - wasd wasd/` plus `.sunnify-manifest.jsonl`), with the ability to add/remove folders and rescan anytime.
- **Missing Cover Art:** Automatically imports/fetches artwork for any audio file that lacks embedded cover art (confirmed: sampled Sunnify MP3s have ID3 tags without embedded `APIC` images).
- **Library Organization:** Each song gets its own 3D case by default (with search/filter and an optional folder/playlist grouping toggle).
- **Visual Style:** **Classic Xbox 360 NXE** — bright glossy white/silver curved dashboard, signature lime-green 3D game cases with reflective floor, green Ring-of-Light accents, and a white/chrome 3D disc player deck.
- **Signature Interaction:** Selecting a 3D case opens the box, brings the disc out of the case, places it squarely onto the disc player spindle, and spins it while playing the track.

## 3. Goals, Non-Goals & Anti-Goals

### Goals
- Instant startup into a responsive, GPU-accelerated 3D Xbox 360 NXE shelf populated with the user's real tracks.
- Automatic, non-blocking cover art discovery (embedded art → local cache → Spotify oEmbed via `.sunnify-manifest.jsonl` IDs → iTunes Search API fallback → crisp generated cover fallback) so cases populate progressively without blocking playback.
- Unmistakable, well-aligned 3D choreography where the disc physically leaves the open case and lands dead-center on the disc player's spindle before spinning up.
- Reliable local audio playback (`.mp3`, `.flac`, `.wav`, `.ogg`, `.opus`) with full seeking, volume, previous/next (triggering disc swaps), auto-advance, shuffle, repeat, and keyboard navigation.

### Non-Goals
- Music streaming, downloading, or Spotify account login (local files only; network is used solely for public, keyless cover art lookups).
- ID3 tag editing or modifying the user's original MP3 files on disk (cover art is cached in app userData, never mutating source files).
- Cloud sync, playlists export, or equalizer DSP plugins in v1.

### Anti-Goals (What Would Feel Like a Failure)
- **Floating / misaligned disc:** If the disc clips through the case, disappears abruptly, or misses the player's center spindle, the core magic breaks.
- **Blank gray boxes:** Leaving tracks without covers when online metadata is available, or freezing the UI while downloading 125 covers.
- **Laggy 3D shelf:** Rendering 125 full-poly meshes and 125 full-res textures simultaneously and tanking frame rate.
- **Broken audio seeking:** Failing to seek MP3s or breaking due to Electron `file://` security restrictions.

## 4. Architecture & Design Calls (Our Calls — Reviewable)

> The following technical and UX details are proposed defaults for user review.

### 4.1 Project Location & Tech Stack
- **Project directory:** `~/Projects/xbox-disc-player`
- **Desktop shell:** **Electron** (Node 24 + npm 11 available on host; Wayland/X11 compatible via Chromium/Electron flags).
- **Frontend & 3D Engine:** **Vite + React + TypeScript + Three.js** (`@react-three/fiber` + `@react-three/drei`) + **Zustand** for cleanly decoupled playback & 3D animation state.
- **Metadata Parsing:** `music-metadata` in the Electron main process.

### 4.2 Library Scanner & Cover Art Pipeline (Main Process)
1. **Startup & Manual Library Scanner (Our Call — no live `inotify` watcher in v1):**
   - Default configured folder: `/home/yassir/Pictures/Music/Sunnify` (editable via Settings / Folders modal with Electron native folder picker + Rescan button).
   - Scans on app startup, whenever folders are added/removed, and whenever the user clicks **Rescan** (no background filesystem watcher in v1, keeping indexing predictable and lightweight).
   - Recursively scans stock-Electron-native audio extensions: `.mp3`, `.flac`, `.wav`, `.ogg`, `.opus` (covering 100% of the user's 125 Sunnify `.mp3` files; `.m4a`/`.aac` excluded in v1 because stock Linux Electron lacks proprietary AAC codecs without external ffmpeg transcoding).
   - Parses `.sunnify-manifest.jsonl` in any scanned directory (mapping `file` → Spotify `id`) when present.
   - Extracts `title`, `artist`, `album`, `duration`, and embedded `picture` via `music-metadata`. Falls back to filename parsing (`Title - Artist.ext`) when tags are absent.
   - Persists indexed library metadata in Electron `userData/library-cache.json` (keyed by path + `mtimeMs`) so subsequent startups are near-instant.
2. **Cover Art Resolution & Local Disk Cache (`userData/covers/`):**
   - **Priority 1:** Embedded artwork (`APIC` / picture buffer) extracted and saved to `userData/covers/<trackHash>.jpg`.
   - **Priority 2:** Existing cached cover file in `userData/covers/<trackHash>.jpg`.
   - **Priority 3 (Online, keyless):** If a Spotify track ID exists in `.sunnify-manifest.jsonl`, query `https://open.spotify.com/oembed?url=https://open.spotify.com/track/<id>` and download `thumbnail_url`.
   - **Priority 4 (Online fallback, keyless):** Query iTunes Search API (`https://itunes.apple.com/search?term=<artist+title>&entity=song&limit=3`), select the best match, upgrade `100x100bb` → `600x600bb`, and download.
   - **Priority 5 (Offline / Unmatched fallback):** Renderer generates a deterministic high-contrast procedural cover canvas (album gradient + title/artist typography + NXE badge) so no case ever looks broken.
   - Downloads run in a background concurrency-limited queue (max 5 in flight, timeout 6s per request, polite retry/skip on failure) and emit `library:cover-updated` IPC events to update individual 3D cases live as covers arrive.

### 4.3 Local Audio & Cover Serving Protocol
- Register a custom privileged Electron protocol `local-media://` in the main process using `protocol.handle`:
  - `local-media://audio/<encodedTrackId>` streams the local audio file with full HTTP `Range` (`206 Partial Content`) header support so HTML5 `<audio>` scrubbing/seeking works cleanly without disabling `webSecurity`.
  - `local-media://cover/<cacheKey>` serves cached cover art images directly with immutable cache headers.
  - Strict allowlist: main process only serves files belonging to indexed tracks or `userData/covers/` (no arbitrary path traversal).

### 4.4 3D Scene Layout & Classic Xbox 360 NXE Aesthetic
- **Environment:** Bright curved NXE studio backdrop (soft silver-white radial dome fading to cool brushed aluminum horizon), subtle glossy reflective floor plane (`MeshReflectorMaterial` or crisp planar/env reflection), soft three-point studio lighting + emerald rim light.
- **3D Shelf (Virtualized Window):**
  - Renders a sliding window of **11 visible 3D cases** centered around the active index (`activeIndex - 5` to `activeIndex + 5`), smoothly interpolating position, Y-rotation, Z-depth, and scale in `useFrame` (classic Xbox 360 NXE angled cover carousel).
  - Supports smooth scrolling via mouse wheel, click-and-drag, clicking any visible side case to focus it, clicking the centered focused case (or pressing `Enter`/`Space`) to load & play, and `ArrowLeft`/`ArrowRight` keyboard navigation.
  - Only the visible window + loaded/playing disc keep active Three.js textures (with a small LRU texture cache of ~24 textures) so memory stays low and frame rate stays at 60 FPS across 125+ tracks.
- **3D Xbox 360 Case Model:**
  - Authentic translucent Xbox 360 lime-green plastic shell (`#6cd615` / `#55b80c`) with glossy bevel edges, spine, back tray, and top `X360 AUDIO` silver/green header bar.
  - Front cover mesh wrapped with the track's cover art + subtle clear plastic specular coat, mounted on a left-edge pivot group so the lid swings open realistically (`0° → -125°`).
  - Inside right tray: molded green circular disc well with center retaining rosette holding the 3D optical disc (silver iridescent data underside + printed cover-art label on top with transparent inner ring & center spindle hole).
- **3D Disc Player Deck:**
  - Positioned in the foreground-lower stage (always visible while browsing, and smoothly framed closer when playing or when user toggles "Player Focus" view).
  - Classic Xbox 360 white-and-chrome contoured chassis with a recessed metallic platter, raised chrome center spindle, visible optical laser track, and iconic glowing lime-green **Ring of Light** status indicator.

### 4.5 Exact 3D Disc Transfer State Machine & Playback Queue
A dedicated deterministic animation controller (driven by elapsed phase progress in `useFrame`, never fragile `setTimeout` chains) orchestrates every transition using shared world-space anchor coordinates for the **Hero Case Hub** and the **Player Spindle**.

- **Decoupled Hero Rig (Our Call):** The animating case and disc use a dedicated **Hero Case + Hero Disc** rig in 3D space, decoupled from the virtualized 11-case carousel window. When the carousel's focused item matches the presenting track, its carousel slot hides seamlessly while the Hero Case performs the animation. This guarantees clean swaps even if the incoming track (e.g. from Shuffle or auto-advance) is outside the currently mounted 11-case window.
- **Playback Queue & Track-End Behavior (Our Call):**
  - The playback queue is maintained independently from live search/folder filters so searching the shelf never breaks the currently spinning track.
  - On natural track end: **Repeat One** restarts the currently spinning disc seamlessly without ejecting; **Repeat All** or **Repeat Off** (with tracks remaining) automatically advances to the next track in the queue (respecting Shuffle) and triggers the full disc swap animation (scrolling the shelf to follow when idle); **Repeat Off** on the final track stops playback and smoothly coasts the disc to a stop on the spindle.

Transition phases:
1. **`IDLE_SHELF`:** User browses the 3D carousel. If a track is currently playing, its disc remains seated and spinning on the player deck below.
2. **`RETURNING_PREVIOUS` (only when swapping tracks):** Playing audio fades out quickly (150ms); the current spinning disc decelerates, lifts vertically off the chrome spindle, and glides smoothly out of the player (back toward the shelf) in ~0.45s.
3. **`PRESENTING_CASE` (~0.45s):** The Hero 3D case glides from the carousel center to the presentation anchor slightly above-left of the disc player; camera eases smoothly to frame both the case and player deck.
4. **`OPENING_CASE` (~0.55s):** The front lid pivots open smoothly to `-125°` with ease-out cubic motion, revealing the disc seated inside the green case tray.
5. **`TRANSFERRING_DISC` (~0.95s):** The disc lifts clear of the case hub (`+Z` clearance so it never clips the tray), follows a smooth 3D cubic Bezier arc from the case hub's world position directly to a hover point above the player spindle while slerping its quaternion from vertical (case plane) to flat horizontal (platter plane), then drops straight down (`-Y`) onto the exact center spindle with a subtle magnetic settle bounce.
6. **`SEATING_AND_CLOSING` (~0.45s):** The open case closes its lid and glides back into the carousel while the player's green Ring of Light illuminates and the disc ramps up rotational velocity (`0 → targetRPM`). Audio playback starts right as the disc seats and begins spinning!
7. **`PLAYING` / `PAUSED`:** While playing, the disc spins smoothly on the platter (with subtle audio-reactive pulse on the green Ring of Light using Web Audio `AnalyserNode`). On Pause, angular velocity smoothly coasts down to `0`; on Resume, it spins smoothly back up.
8. **Interruption Handling:** Clicking another case mid-animation cleanly cancels/fast-forwards the current transition and starts the new swap without leaving duplicate or orphaned discs.

### 4.6 HUD & Playback Controls (Overlay)
- **Top Bar (NXE style):** Glowing Xbox orb logo + library count ("125 Discs"), live search box (filters carousel in real time), **Folder Filter** selector (Our Call: shows **All Songs** plus pills/dropdown for each subfolder like `L - wasd wasd`, keeping every song as its own 3D case rather than collapsing a folder to a single box), **Focus Player / Browse Shelf** camera toggle, and **Folders / Rescan** button + subtle cover-fetch progress pill while initial artwork is downloading.
- **Bottom Now-Playing Bar (translucent silver-white glass):**
  - Track title, artist, and small disc status indicator.
  - Transport controls: Shuffle, Previous (triggers disc swap), Play/Pause, Next (triggers disc swap), Repeat (Off / All / One), and Eject Disc.
  - Interactive seek scrubber with elapsed / total time (`0:00 / 3:42`).
  - Volume slider + mute toggle.
- **Keyboard Shortcuts:** `Left`/`Right` browse cases, `Enter` load & play focused case, `Space` play/pause, `N`/`P` next/previous track, `/` focus search, `Tab` toggle Shelf / Player close-up camera.

## 5. What's Left to the Builder

- Exact Three.js lighting rig intensities, material roughness/clearcoat values, and reflection tuning for crisp 60 FPS performance on Linux/Wayland.
- Procedural fallback cover art styling and optional subtle UI sound effects (soft NXE navigation click / disc spin-up whoosh, toggleable or muted if preferred).
- Electron packaging scripts (`npm run dev` for instant launch + `npm run build` / Linux AppImage or desktop shortcut helper).
- Unit tests for library scanning, manifest parsing, cover art resolution/caching, and animation state machine transitions.
