import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Parse optional --out-dir argument (defaults to the 15 GB USB drive if mounted)
const args = process.argv.slice(2);
const outFlagIdx = args.indexOf('--out-dir');
const outDir =
  outFlagIdx >= 0 && args[outFlagIdx + 1]
    ? path.resolve(args[outFlagIdx + 1])
    : '/run/media/yassir/FBDB-1C14/X360-Disc-Player-Windows';

// Read exact installed Electron version so ABI & APIs match 100%
const electronPkg = JSON.parse(
  fs.readFileSync(path.join(projectRoot, 'node_modules/electron/package.json'), 'utf8')
);
const electronVersion = electronPkg.version;

const tmpWork = '/tmp/x360-win-build';
const zipPath = path.join(tmpWork, `electron-v${electronVersion}-win32-x64.zip`);
const stageDir = path.join(tmpWork, 'X360-Disc-Player-Windows-x64');
const appDir = path.join(stageDir, 'resources', 'app');

console.log(`Packaging X360 Disc Player for Windows x64 (Electron v${electronVersion})...`);
await fsp.mkdir(tmpWork, { recursive: true });

// 1. Download official Electron Windows x64 prebuilt binary zip to /tmp (RAM-backed, saves /home space)
if (!fs.existsSync(zipPath)) {
  const downloadUrl = `https://github.com/electron/electron/releases/download/v${electronVersion}/electron-v${electronVersion}-win32-x64.zip`;
  console.log(`Downloading ${downloadUrl}...`);
  execFileSync('curl', ['-fSL', '--retry', '3', '-o', zipPath, downloadUrl], {
    stdio: 'inherit',
  });
}

// 2. Clean staging folder & extract Electron Windows x64 runtime
await fsp.rm(stageDir, { recursive: true, force: true });
await fsp.mkdir(stageDir, { recursive: true });
execFileSync('unzip', ['-q', zipPath, '-d', stageDir]);

// Rename electron.exe -> X360 Disc Player.exe
await fsp.rename(
  path.join(stageDir, 'electron.exe'),
  path.join(stageDir, 'X360 Disc Player.exe')
);

// Remove default_app.asar so Electron boots resources/app directly
await fsp.rm(path.join(stageDir, 'resources', 'default_app.asar'), { force: true });

// 3. Copy built dist/, dist-electron/, minimal package.json, and pure-JS music-metadata runtime deps
await fsp.mkdir(appDir, { recursive: true });
await fsp.cp(path.join(projectRoot, 'dist'), path.join(appDir, 'dist'), { recursive: true });
await fsp.cp(path.join(projectRoot, 'dist-electron'), path.join(appDir, 'dist-electron'), {
  recursive: true,
});

const rootPkg = JSON.parse(fs.readFileSync(path.join(projectRoot, 'package.json'), 'utf8'));
const minimalPkg = {
  name: rootPkg.name,
  version: rootPkg.version,
  description: rootPkg.description,
  main: 'dist-electron/main.mjs',
  type: 'module',
};
await fsp.writeFile(path.join(appDir, 'package.json'), JSON.stringify(minimalPkg, null, 2));

// Recursively collect music-metadata + its pure-JS transitive dependencies from node_modules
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
console.log(`Bundled ${visited.size} pure-JS runtime packages for Windows main process.`);

// Add helpful README inside Windows folder
await fsp.writeFile(
  path.join(stageDir, 'README-WINDOWS.txt'),
  [
    'X360 Disc Player — Portable Windows x64 Edition',
    '================================================',
    '1. Double-click "X360 Disc Player.exe" to launch.',
    '2. On first launch it automatically scans your Windows Music folder (%USERPROFILE%\\Music).',
    '   Click "Folders" in the top bar anytime to add any other music folder!',
    '3. Click "TV Box" in the top bar to stream your library to an Android TV Box over Wi-Fi.',
    '',
    'Shortcuts:',
    '  Left/Right: Browse 3D cases | Enter: Open case & play | Space: Play/Pause',
    '  L: 3D Lyrics Board | H: Hide Control Bar | Tab: Shelf / Player View',
    '',
  ].join('\r\n')
);

// 4. Write BOTH ready-to-run folder AND portable .zip to outDir
await fsp.mkdir(outDir, { recursive: true });
const finalFolder = path.join(outDir, 'X360-Disc-Player-Windows-x64');
const finalZip = path.join(outDir, 'X360-Disc-Player-Windows-x64.zip');

await fsp.rm(finalFolder, { recursive: true, force: true });
await fsp.rm(finalZip, { force: true });

console.log(`Copying portable Windows app folder to ${finalFolder}...`);
await fsp.cp(stageDir, finalFolder, { recursive: true });

console.log(`Creating portable zip ${finalZip}...`);
execFileSync('zip', ['-rq', finalZip, 'X360-Disc-Player-Windows-x64'], { cwd: tmpWork });

// Clean up /tmp staging folder (keep /tmp zip or clean fully)
await fsp.rm(tmpWork, { recursive: true, force: true });
console.log(`SUCCESS! Windows build ready at:\n  Folder: ${finalFolder}\n  Zip:    ${finalZip}`);
