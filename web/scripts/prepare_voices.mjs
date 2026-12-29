import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');
const directionPath = path.join(__dirname, 'voice_direction_act1.json');
const voicesDir = path.join(webDir, 'public', 'audio', 'voices');

const shouldNormalize = process.argv.includes('--normalize');

await fs.mkdir(voicesDir, { recursive: true });

let expectedLines = [];
try {
  const raw = await fs.readFile(directionPath, 'utf8');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) {
    expectedLines = parsed;
  } else if (parsed && Array.isArray(parsed.lines)) {
    expectedLines = parsed.lines;
  }
} catch {
  // Optional direction file
}

const audioExts = new Set(['.wav', '.mp3', '.ogg', '.m4a', '.flac']);
const entries = await fs.readdir(voicesDir, { withFileTypes: true });
const audioFiles = entries
  .filter((e) => e.isFile() && audioExts.has(path.extname(e.name).toLowerCase()))
  .map((e) => e.name);

console.log('=== ENTRE LINHAS — Pipeline de Dublagem ===');
console.log(`Pasta de vozes: ${voicesDir}`);
console.log(`Arquivos de áudio encontrados: ${audioFiles.length}`);
console.log(`Linhas catalogadas em voice_direction_act1.json: ${expectedLines.length}`);

if (shouldNormalize && audioFiles.length > 0) {
  const normDir = path.join(voicesDir, 'normalized');
  await fs.mkdir(normDir, { recursive: true });
  for (const file of audioFiles) {
    const src = path.join(voicesDir, file);
    const out = path.join(normDir, `${path.basename(file, path.extname(file))}.ogg`);
    try {
      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        src,
        '-af',
        'loudnorm=I=-16:TP=-1.5:LRA=11',
        '-ac',
        '1',
        '-ar',
        '44100',
        '-c:a',
        'libvorbis',
        '-q:a',
        '5',
        out,
      ]);
      console.log(`[OK] Normalizado: ${path.basename(out)}`);
    } catch (err) {
      console.error(`[ERRO] Falha ao normalizar ${file} (verifique se ffmpeg está no PATH).`);
      break;
    }
  }
} else {
  console.log('');
  console.log('Dica: coloque as gravações (.wav/.mp3/.ogg) em web/public/audio/voices/ e rode:');
  console.log('  node scripts/prepare_voices.mjs --normalize');
  console.log('(Requer ffmpeg instalado para normalizar em -16 LUFS mono 44.1kHz .ogg)');
}
