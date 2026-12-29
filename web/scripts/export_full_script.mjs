import path from 'node:path';
import fs from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');
const repoDir = path.resolve(webDir, '..');
const tmpDir = path.join(webDir, 'node_modules', '.vite-temp');
const tmpEntry = path.join(tmpDir, 'script-export-entry.ts');
const tmpOut = path.join(tmpDir, 'script-export-bundle.mjs');
const outFile = path.join(repoDir, 'docs', 'ROTEIRO-COMPLETO-ENTRE-LINHAS.md');

await fs.mkdir(tmpDir, { recursive: true });

const entrySource = `
export { ACT1_NODES } from '${path.join(webDir, 'src', 'story', 'act1.ts').replace(/\\/g, '/')}';
export { ACT2_NODES } from '${path.join(webDir, 'src', 'story', 'act2.ts').replace(/\\/g, '/')}';
export { ACT3_NODES } from '${path.join(webDir, 'src', 'story', 'act3.ts').replace(/\\/g, '/')}';
export { ACT4_NODES } from '${path.join(webDir, 'src', 'story', 'act4.ts').replace(/\\/g, '/')}';
export { ACT5_NODES } from '${path.join(webDir, 'src', 'story', 'act5.ts').replace(/\\/g, '/')}';
export { ACT6_NODES } from '${path.join(webDir, 'src', 'story', 'act6.ts').replace(/\\/g, '/')}';
export { ACT7_NODES } from '${path.join(webDir, 'src', 'story', 'act7.ts').replace(/\\/g, '/')}';
export { ACT8_NODES } from '${path.join(webDir, 'src', 'story', 'act8.ts').replace(/\\/g, '/')}';
export { ACT9_10_NODES } from '${path.join(webDir, 'src', 'story', 'act9_10.ts').replace(/\\/g, '/')}';
export { ACT11_13_NODES } from '${path.join(webDir, 'src', 'story', 'act11_13.ts').replace(/\\/g, '/')}';
export { ACT14_15_NODES } from '${path.join(webDir, 'src', 'story', 'act14_15.ts').replace(/\\/g, '/')}';
export { ACT16_18_NODES } from '${path.join(webDir, 'src', 'story', 'act16_18.ts').replace(/\\/g, '/')}';
export { ACT19_20_NODES } from '${path.join(webDir, 'src', 'story', 'act19_20.ts').replace(/\\/g, '/')}';
export { ACT21_23_NODES } from '${path.join(webDir, 'src', 'story', 'act21_23.ts').replace(/\\/g, '/')}';
export { ACT24_25_NODES } from '${path.join(webDir, 'src', 'story', 'act24_25.ts').replace(/\\/g, '/')}';
export { CUTSCENES } from '${path.join(webDir, 'src', 'cutscenes.ts').replace(/\\/g, '/')}';
export { createInitialState } from '${path.join(webDir, 'src', 'state.ts').replace(/\\/g, '/')}';
`;

await fs.writeFile(tmpEntry, entrySource, 'utf8');

await esbuild.build({
  entryPoints: [tmpEntry],
  outfile: tmpOut,
  bundle: true,
  format: 'esm',
  platform: 'node',
});

const mod = await import(pathToFileURL(tmpOut).href);

const baseState = mod.createInitialState('fem', 'a1_00_bedroom_wake');
baseState.romance.activePartner = 'olivia';
baseState.romance.routes.olivia.stage = 'dating';

const SPEAKER_NAMES = {
  protagonist: 'Protagonista',
  mother: 'Mãe (Helena)',
  father: 'Pai (Marcelo)',
  sister: 'Irmã (Sofia)',
  olivia: 'Olivia Bennett',
  ethan: 'Ethan Parker',
  maya: 'Maya Collins',
  noah: 'Noah',
  lucas: 'Lucas Reed',
  chloe: 'Chloe',
  leo: 'Leo',
  clara: 'Clara',
  arthur: 'Arthur',
  aura: 'Voz Interior',
  narrator: 'Narrador',
};

const ENDING_TITLES = {
  ancora: 'Final — Âncora',
  eco_compartilhado: 'Final — Eco Compartilhado',
  cinzas_no_bolso: 'Final — Cinzas no Bolso',
  vidro_fechado: 'Final — Vidro Fechado',
  corredor_sem_fim: 'Final — Corredor Sem Fim',
  mala_pronta: 'Final — Mala Pronta',
};

const SECTIONS = [
  { key: 'ACT1_NODES', title: 'Capítulo 1 — Chegada (Ato I)' },
  { key: 'ACT2_NODES', title: 'Capítulo 2 — Segunda Semana (Ato I)' },
  { key: 'ACT3_NODES', title: 'Capítulo 3 — O Peso do Silêncio & Sonho (Ato I)' },
  { key: 'ACT4_NODES', title: 'Capítulo 4 — O Eco no Vidro (Ato I)' },
  { key: 'ACT5_NODES', title: 'Capítulo 5 — O Prego no Gesso (Fim do Ato I)' },
  { key: 'ACT6_NODES', title: 'Capítulo 6 — Conversa Pela Metade (Ato II)' },
  { key: 'ACT7_NODES', title: 'Capítulo 7 — O Outro Lado da Porta (Ato II)' },
  { key: 'ACT8_NODES', title: 'Capítulo 8 (Ato II)' },
  { key: 'ACT9_10_NODES', title: 'Capítulos 9 e 10 (Ato II)' },
  { key: 'ACT11_13_NODES', title: 'Capítulos 11 a 13 (Ato III)' },
  { key: 'ACT14_15_NODES', title: 'Capítulos 14 e 15 (Ato III)' },
  { key: 'ACT16_18_NODES', title: 'Capítulos 16 a 18 (Ato IV)' },
  { key: 'ACT19_20_NODES', title: 'Capítulos 19 e 20 (Ato IV)' },
  { key: 'ACT21_23_NODES', title: 'Capítulos 21 a 23 (Ato V)' },
  { key: 'ACT24_25_NODES', title: 'Capítulos 24 e 25 + Os 6 Finais (Ato V)' },
];

function safeEval(fn, fallback = '') {
  try {
    const res = fn();
    return typeof res === 'string' ? res : fallback;
  } catch {
    return fallback;
  }
}

function countWords(str) {
  return str.trim() ? str.trim().split(/\s+/).length : 0;
}

let totalWords = 0;
const bodyLines = [];

// Cutscenes (texto puro)
const cutscenes = Object.values(mod.CUTSCENES);
bodyLines.push('## Cenas Cinematográficas (Cutscenes)\n');
cutscenes.forEach((cs, idx) => {
  bodyLines.push(`### Cena ${idx + 1}`);
  for (const beat of cs.beats) {
    const subFem = safeEval(() => beat.subtitle('fem')).trim();
    const subMasc = safeEval(() => beat.subtitle('masc')).trim();
    if (!subFem) continue;
    totalWords += countWords(subFem);
    bodyLines.push(`${subFem}`);
    if (subMasc && subMasc !== subFem) {
      bodyLines.push(`*(No masculino: ${subMasc})*`);
    }
  }
  bodyLines.push('');
});

// História por capítulo
for (const sec of SECTIONS) {
  const nodesMap = mod[sec.key];
  const nodes = Object.values(nodesMap);
  bodyLines.push(`---\n\n## ${sec.title}\n`);

  let lastLocationKey = '';

  for (const node of nodes) {
    const locKey = `${node.locationLabel} · ${node.timeLabel}`;

    if (node.endingId) {
      const endTitle = ENDING_TITLES[node.endingId] ?? 'Final';
      bodyLines.push(`### ${endTitle}\n`);
    } else if (locKey !== lastLocationKey) {
      bodyLines.push(`### ${node.locationLabel} — ${node.timeLabel}\n`);
      lastLocationKey = locKey;
    }

    const speakerFem = node.speakerDisplay
      ? safeEval(() => node.speakerDisplay('fem'), node.speaker)
      : (SPEAKER_NAMES[node.speaker] ?? node.speaker);

    const textFem = safeEval(() => node.text('fem', baseState), '');
    const textMasc = safeEval(() => node.text('masc', baseState), textFem);
    totalWords += countWords(textFem);

    if (node.speaker === 'narrator') {
      bodyLines.push(`${textFem}\n`);
    } else {
      bodyLines.push(`**${speakerFem}:** ${textFem}\n`);
    }

    if (textMasc && textMasc !== textFem) {
      bodyLines.push(`> *No masculino:* ${textMasc}\n`);
    }

    if (node.auraInterference?.whisper) {
      bodyLines.push(`*Sussurro da Voz Interior: "${node.auraInterference.whisper}"*\n`);
    }

    if (node.sabotagedChoice?.corruptedText) {
      bodyLines.push(`*Pensamento distorcido na escolha: "${node.sabotagedChoice.corruptedText}"*\n`);
    }

    if (Array.isArray(node.hotspots) && node.hotspots.length > 0) {
      bodyLines.push('**Objetos no cenário:**');
      for (const hs of node.hotspots) {
        const descFem = safeEval(() => hs.description('fem', baseState));
        const descMasc = safeEval(() => hs.description('masc', baseState), descFem);
        totalWords += countWords(descFem);
        bodyLines.push(`- **${hs.label}:** ${descFem}`);
        if (descMasc && descMasc !== descFem) {
          bodyLines.push(`  - *No masculino:* ${descMasc}`);
        }
      }
      bodyLines.push('');
    }

    if (Array.isArray(node.choices) && node.choices.length > 0) {
      bodyLines.push('**Escolhas:**');
      for (const ch of node.choices) {
        const cFem = safeEval(() => ch.text('fem'));
        const cMasc = safeEval(() => ch.text('masc'), cFem);
        totalWords += countWords(cFem);
        bodyLines.push(`- ${cFem}`);
        if (cMasc && cMasc !== cFem) {
          bodyLines.push(`  - *No masculino:* ${cMasc}`);
        }
      }
      bodyLines.push('');
    }
  }
}

const headerLines = [
  '# ENTRE LINHAS — Roteiro Completo da História',
  '',
  '> Texto integral do jogo (Cenas Cinematográficas, Capítulos 1 a 25, Sonho e os 6 Finais).',
  '',
  '---',
  '',
];

await fs.writeFile(outFile, [...headerLines, ...bodyLines].join('\n'), 'utf8');

await fs.unlink(tmpEntry).catch(() => {});
await fs.unlink(tmpOut).catch(() => {});

console.log(JSON.stringify({ outFile, totalWords }, null, 2));
