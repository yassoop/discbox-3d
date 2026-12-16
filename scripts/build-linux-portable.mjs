import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const outFlagIdx = args.indexOf('--out-dir');
const outDir =
  outFlagIdx >= 0 && args[outFlagIdx + 1]
    ? path.resolve(args[outFlagIdx + 1])
    : '/run/media/yassir/FBDB-1C14/X360-Disc-Player-Linux';

const rootPkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
const electronDist = path.join(projectRoot, 'node_modules/electron/dist');
if (!fs.existsSync(path.join(electronDist, 'electron'))) {
  throw new Error('Linux Electron binary not found at node_modules/electron/dist/electron');
}

const folderName = `X360-Disc-Player-${rootPkg.version}-Linux-x64`;
const tmpWork = '/tmp/x360-linux-build';
const stageDir = path.join(tmpWork, folderName);
const appDir = path.join(stageDir, 'resources', 'app');

console.log(`Packaging universal portable Linux x64 build (${folderName})...`);
await fsp.rm(tmpWork, { recursive: true, force: true });
await fsp.mkdir(stageDir, { recursive: true });

// 1. Copy local Linux Electron runtime into /tmp (preserves symlinks & permissions)
execFileSync('cp', ['-a', `${electronDist}/.`, stageDir]);
await fsp.rename(path.join(stageDir, 'electron'), path.join(stageDir, 'x360-disc-player-bin'));
await fsp.rm(path.join(stageDir, 'resources', 'default_app.asar'), { force: true });

// 2. Copy built dist/, dist-electron/, minimal package.json, icon, and pure-JS runtime deps
await fsp.mkdir(appDir, { recursive: true });
await fsp.cp(path.join(projectRoot, 'dist'), path.join(appDir, 'dist'), { recursive: true });
await fsp.cp(path.join(projectRoot, 'dist-electron'), path.join(appDir, 'dist-electron'), {
  recursive: true,
});

const iconSrc = path.join(projectRoot, 'build', 'icon.png');
if (fs.existsSync(iconSrc)) {
  await fsp.cp(iconSrc, path.join(stageDir, 'icon.png'));
}

const minimalPkg = {
  name: rootPkg.name,
  version: rootPkg.version,
  description: rootPkg.description,
  main: 'dist-electron/main.mjs',
  type: 'module',
};
await fsp.writeFile(path.join(appDir, 'package.json'), JSON.stringify(minimalPkg, null, 2));

const nmSrc = path.join(projectRoot, 'node_modules');
const nmDst = path.join(appDir, 'node_modules');
const visited = new Set();

async function copyRuntimePkg(pkgName) {
  if (visited.has(pkgName)) return;
  visited.add(pkgName);
  const srcPath = path.join(nmSrc, ...pkgName.split('/'));
  if (!fs.existsSync(srcPath)) return;
  const dstPath = path.join(nmDst, ...pkgName.split('/'));
  await fsp.mkdir(path.dirname(dstPath), { recursive: true });
  await fsp.cp(srcPath, dstPath, { recursive: true });

  const pkgJsonPath = path.join(srcPath, 'package.json');
  if (fs.existsSync(pkgJsonPath)) {
    const meta = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    for (const dep of Object.keys(meta.dependencies ?? {})) {
      await copyRuntimePkg(dep);
    }
  }
}

await copyRuntimePkg('music-metadata');
console.log(`Bundled ${visited.size} pure-JS runtime packages for Linux main process.`);

// 3. Universal distro-safe launcher (Wayland/X11 auto-detect + Ubuntu 24.04 AppArmor/sandbox safe)
const launcherScript = `#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
exec "$DIR/x360-disc-player-bin" \\
  --ozone-platform-hint=auto \\
  --no-sandbox \\
  "$@"
`;
const launcherPath = path.join(stageDir, 'x360-disc-player');
await fsp.writeFile(launcherPath, launcherScript, { mode: 0o755 });

// 4. One-click desktop menu installer for any Linux distro (GNOME, KDE, XFCE, Hyprland, etc.)
const desktopInstaller = `#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
mkdir -p "$HOME/.local/share/applications" "$HOME/.local/share/icons/hicolor/512x512/apps"
if [ -f "$DIR/icon.png" ]; then
  cp "$DIR/icon.png" "$HOME/.local/share/icons/hicolor/512x512/apps/x360-disc-player.png"
fi
cat > "$HOME/.local/share/applications/x360-disc-player.desktop" <<EOF
[Desktop Entry]
Name=X360 Disc Player
Comment=Tactile 3D Xbox 360 NXE & Vintage Turntable Music Player
Exec="$DIR/x360-disc-player" %U
Icon=x360-disc-player
Terminal=false
Type=Application
Categories=AudioVideo;Audio;Player;
StartupWMClass=xbox-disc-player
EOF
chmod +x "$HOME/.local/share/applications/x360-disc-player.desktop"
update-desktop-database "$HOME/.local/share/applications" 2>/dev/null || true
echo "Installed X360 Disc Player to your application menu!"
`;
await fsp.writeFile(path.join(stageDir, 'install-desktop.sh'), desktopInstaller, { mode: 0o755 });

await fsp.writeFile(
  path.join(stageDir, 'README-LINUX.txt'),
  [
    'X360 Disc Player — Universal Portable Linux x64 Edition',
    '=======================================================',
    'Works on Ubuntu, Debian, Fedora, Arch, Manjaro, Mint, Pop!_OS, openSUSE, SteamOS & more.',
    '',
    'Run directly:',
    '  ./x360-disc-player',
    '',
    'Add to your Linux application menu (GNOME / KDE / XFCE / Cinnamon):',
    '  ./install-desktop.sh',
    '',
    'Shortcuts:',
    '  Left/Right: Browse 3D cases | Enter: Open case & play | Space: Play/Pause',
    '  L: 3D Lyrics Board | M: Always-on-Top Mini Widget | H: Hide Control Bar',
    '',
  ].join('\n')
);

// 5. Pack .tar.gz into outDir
await fsp.mkdir(outDir, { recursive: true });
const outTarball = path.join(outDir, `X360-Disc-Player-${rootPkg.version}-Linux-Portable-x64.tar.gz`);
await fsp.rm(outTarball, { force: true });

console.log(`Compressing ${outTarball}...`);
execFileSync('tar', ['-czf', outTarball, '-C', tmpWork, folderName]);
await fsp.rm(tmpWork, { recursive: true, force: true });
console.log(`SUCCESS! Universal Linux tarball ready at:\n  ${outTarball}`);
