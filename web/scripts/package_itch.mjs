import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');
const distDir = path.join(webDir, 'dist');
const releasesDir = path.join(webDir, 'releases');
const zipPath = path.join(releasesDir, 'entre-linhas-itch.zip');

await fs.mkdir(releasesDir, { recursive: true });

// 1. Run production build
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const { stdout, stderr } = await execFileAsync(npmCmd, ['run', 'build'], {
  cwd: webDir,
  shell: process.platform === 'win32',
});
if (stdout) process.stdout.write(stdout);
if (stderr) process.stderr.write(stderr);

// 2. Verify dist/index.html & zero .map files
const indexStat = await fs.stat(path.join(distDir, 'index.html'));
if (!indexStat.isFile()) {
  throw new Error('dist/index.html not found after build.');
}

async function findMaps(dir) {
  const list = await fs.readdir(dir, { withFileTypes: true });
  const maps = [];
  for (const item of list) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      maps.push(...(await findMaps(full)));
    } else if (item.name.endsWith('.map')) {
      maps.push(full);
    }
  }
  return maps;
}

const maps = await findMaps(distDir);
if (maps.length > 0) {
  throw new Error(`Found unexpected sourcemap files in dist: ${maps.join(', ')}`);
}

// 3. Compress dist/* into releases/entre-linhas-itch.zip
await fs.unlink(zipPath).catch(() => {});

if (process.platform === 'win32') {
  await execFileAsync('powershell.exe', [
    '-NoProfile',
    '-Command',
    `Compress-Archive -Path "${distDir}\\*" -DestinationPath "${zipPath}" -Force`,
  ]);
} else {
  await execFileAsync('zip', ['-r', zipPath, '.'], { cwd: distDir });
}

const zipStat = await fs.stat(zipPath);
const mb = (zipStat.size / (1024 * 1024)).toFixed(2);

console.log('');
console.log('=== Pacote itch.io HTML5 Pronto ===');
console.log(`Arquivo: ${zipPath} (${mb} MB)`);
console.log('Checklist itch.io:');
console.log('  1. Kind of project: HTML');
console.log('  2. Upload entre-linhas-itch.zip e marque "This file will be played in the browser"');
console.log('  3. Viewport: 1280x720 (Fullscreen button enabled)');
console.log('  4. Mobile friendly: marcado (responsivo + touch)');
