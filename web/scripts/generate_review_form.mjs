import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require(path.resolve('web/node_modules/typescript'));

const ROOT = path.resolve('.');
const STORY_DIR = path.join(ROOT, 'web', 'src', 'story');
const DOCS_DIR = path.join(ROOT, 'docs');

const SOURCES = [
  { key: 'cap1', title: 'Capítulo 1 — Casa Nova', file: path.join(STORY_DIR, 'act1.ts') },
  { key: 'cap2', title: 'Capítulo 2 — Primeiro Dia', file: path.join(STORY_DIR, 'act2.ts') },
  { key: 'cap3', title: 'Capítulo 3 — O Lugar Onde Ninguém Está', file: path.join(STORY_DIR, 'act3.ts') },
  { key: 'cap4', title: 'Capítulo 4 — O Eco no Vidro', file: path.join(STORY_DIR, 'act4.ts') },
  { key: 'cap5', title: 'Capítulo 5 — O Prego no Gesso', file: path.join(STORY_DIR, 'act5.ts') },
  { key: 'cap6', title: 'Capítulo 6 — Conversa Pela Metade', file: path.join(STORY_DIR, 'act6.ts') },
  { key: 'cap7', title: 'Capítulo 7 — O Outro Lado da Porta', file: path.join(STORY_DIR, 'act7.ts') },
  { key: 'cutscenes', title: 'Cenas Animadas (Cutscenes)', file: path.join(ROOT, 'web', 'src', 'cutscenes.ts') },
];

const TEXT_PROPS = new Set([
  'text',
  'label',
  'title',
  'subtitle',
  'caption',
  'description',
  'locationLabel',
  'timeLabel',
  'negativeComment',
  'auraComment',
  'shadowVoice',
  'negativeVoice',
  'whisper',
  'hint',
  'prompt',
  'thought',
  'heading',
  'summary',
  'body',
  'message',
  'journalEntry',
  'inspectText',
  'subtext',
  'auditNote',
  'sabotageLine',
  'negativeLine',
]);

const FIELD_LABELS = {
  text: 'Fala ou narração',
  label: 'Nome do objeto / botão na tela',
  title: 'Título',
  subtitle: 'Legenda de cena animada',
  caption: 'Legenda de cena animada',
  description: 'Texto ao examinar um objeto',
  locationLabel: 'Nome do local no topo da tela',
  timeLabel: 'Horário / dia no topo da tela',
  negativeComment: 'Voz crítica (Lado Negativo)',
  auraComment: 'Voz crítica (Lado Negativo)',
  shadowVoice: 'Voz crítica (Lado Negativo)',
  negativeVoice: 'Voz crítica (Lado Negativo)',
  negativeLine: 'Voz crítica (Lado Negativo)',
  sabotageLine: 'Voz crítica (Lado Negativo)',
  whisper: 'Sussurro',
  hint: 'Dica na tela',
  prompt: 'Chamada na tela',
  thought: 'Pensamento do protagonista',
  heading: 'Cabeçalho',
  summary: 'Resumo',
  body: 'Texto',
  message: 'Mensagem',
  journalEntry: 'Anotação do caderno',
  inspectText: 'Texto ao examinar um objeto',
  subtext: 'Subtexto',
  auditNote: 'Resumo da escolha do jogador',
};

const FRIENDLY_VARS = {
  partnerName: '[Nome do par romântico]',
  partnerLabel: '[Nome do par romântico]',
  rehearsed: '(ensaiada / ensaiado)',
  aloneLabel: '(sozinha / sozinho)',
  wokenAdj: '(acordada / acordado)',
  stoppedAdj: '(parada / parado)',
  lockedAdj: '(trancada / trancado)',
  seatedAdj: '(sentada / sentado)',
  tiredAdj: '(cansada / cansado)',
  readyAdj: '(pronta / pronto)',
  quietAdj: '(quieta / quieto)',
  stuckAdj: '(presa / preso)',
  lateAdj: '(atrasada / atrasado)',
  soakedAdj: '(molhada / molhado)',
  awakeAdj: '(acordada / acordado)',
};

function humanizePlaceholders(str) {
  let out = str.replace(/\[([^\]]+)\]/g, (_m, expr) => {
    const clean = expr.trim();
    if (FRIENDLY_VARS[clean]) return FRIENDLY_VARS[clean];
    // Any other dynamic sentence variable becomes a clean continuation mark
    return '(...)';
  });
  // Clean doubled continuation marks and spacing
  out = out.replace(/(\(\.\.\.\)\s*){2,}/g, '(...) ').replace(/\s+/g, ' ').trim();
  return out;
}

function isOnlyPlaceholders(str) {
  const stripped = str.replace(/\(\.\.\.\)|\[[^\]]+\]|["“”'.…\s,;:!?—–-]/g, '');
  return stripped.length < 4;
}

// Load dubbing scripts to softly tag lines already being recorded
const dubbingTexts = [];
for (const fname of ['PAI-DUBLAGEM.txt', 'IRMA-DUBLAGEM.txt', 'PERSONAGENS-FEMININAS-DUBLAGEM.txt']) {
  const fpath = path.join(DOCS_DIR, fname);
  if (fs.existsSync(fpath)) {
    dubbingTexts.push(fs.readFileSync(fpath, 'utf8'));
  }
}
const dubbingBlob = dubbingTexts.join('\n').replace(/\s+/g, ' ').toLowerCase();

function isDubbedLine(text) {
  const norm = text.replace(/[""“”«»]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (norm.length < 18) return false;
  return dubbingBlob.includes(norm.slice(0, Math.min(norm.length, 48)));
}

function getPropName(prop) {
  if (!prop.name) return null;
  if (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) {
    return prop.name.text;
  }
  return null;
}

function formatTemplateSpanExpr(expr) {
  if (ts.isConditionalExpression(expr)) {
    const t = extractStringFromExpr(expr.whenTrue);
    const f = extractStringFromExpr(expr.whenFalse);
    if (t !== null && f !== null) return `(${t} / ${f})`;
  }
  return `[${expr.getText()}]`;
}

function extractStringFromExpr(expr) {
  if (!expr) return null;
  if (ts.isParenthesizedExpression(expr)) return extractStringFromExpr(expr.expression);
  if (ts.isStringLiteral(expr) || ts.isNoSubstitutionTemplateLiteral(expr)) {
    return expr.text;
  }
  if (ts.isTemplateExpression(expr)) {
    let out = expr.head.text;
    for (const span of expr.templateSpans) {
      out += formatTemplateSpanExpr(span.expression) + span.literal.text;
    }
    return out;
  }
  if (ts.isBinaryExpression(expr) && expr.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const l = extractStringFromExpr(expr.left);
    const r = extractStringFromExpr(expr.right);
    if (l !== null && r !== null) return l + r;
  }
  return null;
}

function extractStringsFromInitializer(init, sf) {
  const results = [];
  const direct = extractStringFromExpr(init);
  if (direct !== null) {
    results.push({ text: direct, line: sf.getLineAndCharacterOfPosition(init.getStart(sf)).line + 1 });
    return results;
  }
  if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) {
    if (!ts.isBlock(init.body)) {
      function walkExpr(e) {
        const s = extractStringFromExpr(e);
        if (s !== null) {
          results.push({ text: s, line: sf.getLineAndCharacterOfPosition(e.getStart(sf)).line + 1 });
          return;
        }
        if (ts.isConditionalExpression(e)) {
          walkExpr(e.whenTrue);
          walkExpr(e.whenFalse);
          return;
        }
        if (ts.isParenthesizedExpression(e)) {
          walkExpr(e.expression);
        }
      }
      walkExpr(init.body);
    } else {
      function walkBlock(n) {
        if (ts.isReturnStatement(n) && n.expression) {
          const stack = [n.expression];
          while (stack.length) {
            const e = stack.shift();
            const s = extractStringFromExpr(e);
            if (s !== null) {
              results.push({ text: s, line: sf.getLineAndCharacterOfPosition(e.getStart(sf)).line + 1 });
            } else if (ts.isConditionalExpression(e)) {
              stack.push(e.whenTrue, e.whenFalse);
            } else if (ts.isParenthesizedExpression(e)) {
              stack.push(e.expression);
            }
          }
          return;
        }
        ts.forEachChild(n, walkBlock);
      }
      walkBlock(init.body);
    }
  }
  return results;
}

function looksLikePlayerText(str, propName) {
  if (!str) return false;
  const trimmed = str.trim();
  if (trimmed.length < 2) return false;
  if (/^[a-z0-9_.\-/:]+$/i.test(trimmed) && !trimmed.includes(' ')) {
    if (!/^[A-ZÁÀÂÃÉÊÍÓÔÕÚÇ]/.test(trimmed)) return false;
    if (trimmed.includes('_') || trimmed.includes('/') || trimmed.endsWith('.png')) return false;
  }
  if (trimmed.startsWith('bg_') || trimmed.startsWith('pixel_') || trimmed.startsWith('#')) return false;
  if (propName === 'label' && trimmed.length <= 2) return false;
  return true;
}

function friendlyRole(propName, ctx) {
  if (propName === 'text') {
    if (ctx.isChoice) return 'Opção de resposta do jogador';
    if (ctx.speaker) {
      const sp = ctx.speaker.trim();
      if (sp.toLowerCase() === 'você') return 'Pensamento / fala do protagonista';
      if (sp.toLowerCase().includes('observação') || sp.toLowerCase().includes('narração')) return 'Narração da história';
      return `Fala de ${sp}`;
    }
    if (ctx.kind === 'narration') return 'Narração da história';
    if (ctx.kind === 'thought') return 'Pensamento do protagonista';
    return 'Texto da história';
  }
  return FIELD_LABELS[propName] || 'Texto do jogo';
}

function extractFromFile(sourceDef) {
  const code = fs.readFileSync(sourceDef.file, 'utf8');
  const sf = ts.createSourceFile(sourceDef.file, code, ts.ScriptTarget.Latest, true);
  const items = [];
  const seen = new Set();

  function getObjStringProp(objNode, name) {
    for (const p of objNode.properties) {
      if (ts.isPropertyAssignment(p) && getPropName(p) === name) {
        const val = extractStringFromExpr(p.initializer);
        if (val) return val.trim();
      }
    }
    return null;
  }

  function hasProp(objNode, name) {
    return objNode.properties.some((p) => ts.isPropertyAssignment(p) && getPropName(p) === name);
  }

  function visit(node, ctx) {
    let nextCtx = ctx;
    if (ts.isObjectLiteralExpression(node)) {
      const idVal = getObjStringProp(node, 'id');
      const speakerVal = getObjStringProp(node, 'speaker');
      const kindVal = getObjStringProp(node, 'kind');
      const isChoice = hasProp(node, 'nextNodeId') && hasProp(node, 'text');
      if (idVal || speakerVal || kindVal || isChoice) {
        nextCtx = {
          nodeId: idVal || ctx.nodeId,
          speaker: speakerVal || (isChoice ? '' : ctx.speaker),
          kind: kindVal || ctx.kind,
          isChoice,
        };
      }
    }

    if (ts.isPropertyAssignment(node)) {
      const propName = getPropName(node);
      if (propName && TEXT_PROPS.has(propName)) {
        const extracted = extractStringsFromInitializer(node.initializer, sf);
        for (const entry of extracted) {
          const rawVal = entry.text;
          if (rawVal !== null && looksLikePlayerText(rawVal, propName)) {
            const cleanText = humanizePlaceholders(rawVal);
            if (isOnlyPlaceholders(cleanText)) continue;
            const line = entry.line;
            const dedupKey = `${sourceDef.key}:${line}:${propName}:${cleanText}`;
            if (!seen.has(dedupKey)) {
              seen.add(dedupKey);
              items.push({
                uid: `${sourceDef.key}_L${line}_${propName}`,
                chapterKey: sourceDef.key,
                chapterTitle: sourceDef.title,
                file: path.basename(sourceDef.file),
                line,
                nodeId: nextCtx.nodeId || 'geral',
                role: friendlyRole(propName, nextCtx),
                text: cleanText,
                dubbed: isDubbedLine(cleanText),
              });
            }
          }
        }
      }
    }

    ts.forEachChild(node, (child) => visit(child, nextCtx));
  }

  visit(sf, { nodeId: '', speaker: '', kind: '', isChoice: false });
  return items;
}

const sections = SOURCES.map((src) => ({
  key: src.key,
  title: src.title,
  items: extractFromFile(src),
}));

// Assign simple sequential human numbers (#1, #2, #3...)
let globalNum = 0;
for (const sec of sections) {
  for (const it of sec.items) {
    globalNum++;
    it.num = globalNum;
  }
}
const totalItems = globalNum;

// 1. Write friendly plain-text version (ZERO technical codes!)
const txtLines = [
  '====================================================================',
  'REVISÃO DE PORTUGUÊS — JOGO "ENTRE LINHAS"',
  '====================================================================',
  '',
  'Oi! Muito obrigado por ajudar a revisar a escrita do nosso jogo! :)',
  '',
  'SOBRE O JOGO:',
  '"Entre Linhas" é uma história interativa sobre um(a) jovem que',
  'acabou de se mudar para uma cidade pequena na Inglaterra (Westbridge)',
  'e está começando as aulas no "College" (mantemos a palavra College',
  'em inglês e com letra maiúscula de propósito).',
  '',
  'COMO REVISAR:',
  '- Leia no seu ritmo, como se estivesse lendo um livro ou roteiro.',
  '- O tom das falas é de conversa natural do dia a dia (ex: "tá",',
  '  "pra" nas falas faladas tudo bem se soar natural; já na narração',
  '  preferimos um português bem escrito e fluido).',
  '- Quando aparecer "(palavra A / palavra B)", significa que o jogo',
  '  muda automaticamente entre feminino e masculino.',
  '- Quando aparecer "(...)", significa que a frase se conecta com uma',
  '  parte anterior que muda conforme a escolha de quem está jogando.',
  '- Trechos marcados com [JÁ EM DUBLAGEM] já foram enviados para',
  '  gravação de voz — se tiver algum erro, pode corrigir, tentando só',
  '  manter um tamanho parecido de frase.',
  '',
  'Se um trecho estiver certinho, pode simplesmente pular para o próximo!',
  'Só precisa escrever em "Sugestão:" nos trechos que quiser ajustar.',
  `Total: ${totalItems} trechos organizados por capítulo.`,
  '====================================================================',
];

for (const sec of sections) {
  txtLines.push('');
  txtLines.push('');
  txtLines.push('********************************************************************');
  txtLines.push(`  ${sec.title.toUpperCase()}  (${sec.items.length} trechos)`);
  txtLines.push('********************************************************************');
  txtLines.push('');
  for (const it of sec.items) {
    const dubTag = it.dubbed ? '  [JÁ EM DUBLAGEM]' : '';
    txtLines.push(`Trecho #${it.num} — ${it.role}${dubTag}`);
    txtLines.push(`Texto atual: ${it.text}`);
    txtLines.push('Sugestão: ');
    txtLines.push('');
  }
}

const txtPath = path.join(DOCS_DIR, 'REVISAO-PORTUGUES-TEXTO-COMPLETO.txt');
fs.writeFileSync(txtPath, txtLines.join('\n'), 'utf8');

// 2. Write ultra-friendly self-contained HTML Review Form (ZERO programmer jargon!)
const safeJson = JSON.stringify(sections).replace(/</g, '\\u003c');

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Revisão de Português — Entre Linhas</title>
<style>
  :root {
    --bg: #f8f5f0;
    --card: #ffffff;
    --ink: #24211e;
    --muted: #6c645c;
    --border: #e5ded4;
    --accent: #b85c38;
    --ok: #2e7d4f;
    --edit: #b45309;
    --dub: #6d28d9;
    --dub-soft: #f3e8ff;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    background: var(--bg);
    color: var(--ink);
    line-height: 1.6;
  }
  header {
    position: sticky;
    top: 0;
    z-index: 20;
    background: #fffdf9;
    border-bottom: 1px solid var(--border);
    padding: 14px 20px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.04);
  }
  .header-inner {
    max-width: 920px;
    margin: 0 auto;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
  }
  h1 {
    margin: 0;
    font-size: 1.2rem;
  }
  .subtitle {
    font-size: 0.88rem;
    color: var(--muted);
    margin-top: 2px;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  button {
    font: inherit;
    cursor: pointer;
    border-radius: 10px;
    border: 1px solid var(--border);
    padding: 9px 15px;
    font-size: 0.9rem;
    font-weight: 600;
    background: #fff;
    color: var(--ink);
    transition: background 0.15s, border-color 0.15s;
  }
  button:hover { background: #f3efe8; }
  .btn-primary {
    background: var(--accent);
    color: #fff;
    border-color: var(--accent);
  }
  .btn-primary:hover { background: #9d4c2c; }
  .btn-ok.active {
    background: var(--ok);
    color: #fff;
    border-color: var(--ok);
  }
  .btn-edit.active {
    background: var(--edit);
    color: #fff;
    border-color: var(--edit);
  }
  .wrap {
    max-width: 920px;
    margin: 0 auto;
    padding: 20px 20px 72px;
  }
  .guide {
    background: var(--card);
    border: 1px solid var(--border);
    border-left: 5px solid var(--accent);
    border-radius: 12px;
    padding: 16px 20px;
    margin-bottom: 16px;
    font-size: 0.94rem;
  }
  .guide h2 {
    margin: 0 0 8px 0;
    font-size: 1.02rem;
    color: var(--accent);
  }
  .guide ul {
    margin: 8px 0 0 0;
    padding-left: 20px;
  }
  .guide li { margin-bottom: 5px; }
  .reviewer-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    margin-bottom: 16px;
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 14px 16px;
  }
  .reviewer-bar input[type="text"] {
    flex: 1 1 220px;
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    font: inherit;
    font-size: 0.92rem;
  }
  .progress-wrap {
    width: 100%;
    height: 9px;
    background: #ebe5dc;
    border-radius: 999px;
    overflow: hidden;
    margin-top: 6px;
  }
  .progress-fill {
    height: 100%;
    background: var(--ok);
    width: 0%;
    transition: width 0.2s;
  }
  .stats {
    font-size: 0.88rem;
    color: var(--muted);
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-bottom: 16px;
  }
  .tab {
    padding: 8px 14px;
    border-radius: 999px;
    font-size: 0.86rem;
    background: #fff;
    border: 1px solid var(--border);
  }
  .tab.active {
    background: var(--ink);
    color: #fff;
    border-color: var(--ink);
  }
  .filter-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 18px;
    align-items: center;
  }
  .filter-bar select, .filter-bar input {
    padding: 9px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    font: inherit;
    font-size: 0.9rem;
    background: #fff;
  }
  .filter-bar input { flex: 1 1 220px; }
  .card {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 18px 20px;
    margin-bottom: 14px;
  }
  .card.status-ok { border-left: 5px solid var(--ok); }
  .card.status-edit { border-left: 5px solid var(--edit); background: #fffdf5; }
  .card-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
  }
  .badges { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
  .num-tag {
    font-weight: 700;
    font-size: 0.86rem;
    color: var(--muted);
  }
  .badge {
    padding: 3px 10px;
    border-radius: 999px;
    font-weight: 600;
    font-size: 0.8rem;
    background: #f1ece4;
    color: var(--ink);
  }
  .badge-dub {
    background: var(--dub-soft);
    color: var(--dub);
  }
  .original-text {
    font-size: 1.06rem;
    padding: 12px 14px;
    background: #faf8f5;
    border: 1px solid #ede7de;
    border-radius: 10px;
    margin-bottom: 12px;
    white-space: pre-wrap;
  }
  .card-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }
  .edit-box {
    margin-top: 12px;
    display: none;
    flex-direction: column;
    gap: 8px;
  }
  .edit-box.open { display: flex; }
  .edit-box label {
    font-size: 0.86rem;
    font-weight: 600;
    color: var(--muted);
  }
  .edit-box textarea, .edit-box input {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #d5cabd;
    border-radius: 8px;
    font: inherit;
    font-size: 0.98rem;
    background: #fff;
  }
  .edit-box textarea { min-height: 84px; resize: vertical; }
  .footer-bar {
    margin-top: 24px;
    padding: 18px 20px;
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 14px;
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
  }
  .toast {
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: var(--ink);
    color: #fff;
    padding: 12px 18px;
    border-radius: 10px;
    font-size: 0.92rem;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s;
    z-index: 50;
  }
  .toast.show { opacity: 1; }
  @media (max-width: 640px) {
    header { padding: 12px 14px; }
    .wrap { padding: 14px 12px 60px; }
  }
</style>
</head>
<body>
<header>
  <div class="header-inner">
    <div>
      <h1>Revisão de Português — Entre Linhas</h1>
      <div class="subtitle">Caderno de revisão das falas e textos da história (Capítulos 1 a 7)</div>
    </div>
    <div class="actions">
      <button id="btnCopy" class="btn-primary">Copiar Correções (WhatsApp)</button>
      <button id="btnDownload">Baixar Arquivo de Correções</button>
    </div>
  </div>
</header>

<div class="wrap">
  <div class="guide">
    <h2>Oi! Obrigado por ajudar a revisar o português do nosso jogo :)</h2>
    <div>O jogo <strong>Entre Linhas</strong> conta a história de um(a) jovem que se mudou para uma cidade pequena na Inglaterra e começou a estudar no <strong>College</strong> (mantemos a palavra "College" em inglês e com maiúscula de propósito).</div>
    <ul>
      <li><strong>Passo 1:</strong> Escolha um capítulo abaixo e leia cada trecho normalmente.</li>
      <li><strong>Passo 2:</strong> Se estiver tudo certo, clique em <strong>✓ Está certo</strong>. Se achar algum erro ou quiser melhorar a frase, clique em <strong>✎ Quero corrigir</strong> e edite direto na caixinha.</li>
      <li><strong>Passo 3:</strong> Quando terminar (ou quiser mandar uma parte), clique em <strong>Copiar Correções</strong> lá em cima e cole no WhatsApp/Discord!</li>
      <li><strong>Dica rápida:</strong> <code>(palavra A / palavra B)</code> mostra a versão feminina e masculina da frase; <code>(...)</code> indica onde a frase continua de acordo com uma escolha anterior; tudo fica salvo automaticamente se você fechar a página.</li>
    </ul>
  </div>

  <div class="reviewer-bar">
    <input id="reviewerName" type="text" placeholder="Seu nome (ex: Profa. Ana)" />
    <div class="stats" id="statsBar"></div>
    <div class="progress-wrap"><div class="progress-fill" id="progressFill"></div></div>
  </div>

  <div class="tabs" id="tabs"></div>

  <div class="filter-bar">
    <input id="searchInput" type="search" placeholder="Procurar alguma palavra ou personagem..." />
    <select id="statusFilter">
      <option value="all">Mostrar todos os trechos</option>
      <option value="pending">Ainda não revisados</option>
      <option value="edit">Somente os que eu corrigi</option>
      <option value="ok">Somente os que estão certos</option>
    </select>
  </div>

  <div id="cards"></div>

  <div class="footer-bar">
    <div><strong>Terminou este capítulo?</strong> Suas correções ficam salvas automaticamente.</div>
    <div class="actions">
      <button id="btnNextCap">Próximo capítulo →</button>
      <button id="btnCopyBottom" class="btn-primary">Copiar Correções</button>
    </div>
  </div>
</div>

<div class="toast" id="toast"></div>

<script>
const SECTIONS = ${safeJson};
const STORAGE_KEY = 'entre_linhas_revisao_pt_v2';

let state = { reviewer: '', activeTab: SECTIONS[0].key, items: {} };
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) state = { ...state, ...JSON.parse(saved) };
} catch {}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  updateStats();
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

const allItems = SECTIONS.flatMap(s => s.items);

function updateStats() {
  let ok = 0, edit = 0;
  for (const it of allItems) {
    const st = state.items[it.uid];
    if (st?.status === 'ok') ok++;
    else if (st?.status === 'edit') edit++;
  }
  const done = ok + edit;
  const pct = allItems.length ? Math.round((done / allItems.length) * 100) : 0;
  document.getElementById('statsBar').innerHTML =
    '<span><strong>' + done + '</strong> de ' + allItems.length + ' revisados (' + pct + '%)</span>' +
    '<span style="color:var(--ok)">✓ ' + ok + ' certos</span>' +
    '<span style="color:var(--edit)">✎ ' + edit + ' corrigidos</span>';
  document.getElementById('progressFill').style.width = pct + '%';
}

function renderTabs() {
  const wrap = document.getElementById('tabs');
  wrap.innerHTML = '';
  for (const sec of SECTIONS) {
    let edited = 0;
    for (const it of sec.items) {
      if (state.items[it.uid]?.status === 'edit') edited++;
    }
    const btn = document.createElement('button');
    btn.className = 'tab' + (state.activeTab === sec.key ? ' active' : '');
    btn.textContent = sec.title + (edited ? ' · ✎ ' + edited : '');
    btn.onclick = () => {
      state.activeTab = sec.key;
      saveState();
      renderTabs();
      renderCards();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    wrap.appendChild(btn);
  }
}

function renderCards() {
  const sec = SECTIONS.find(s => s.key === state.activeTab) || SECTIONS[0];
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const filter = document.getElementById('statusFilter').value;
  const container = document.getElementById('cards');
  container.innerHTML = '';

  const filtered = sec.items.filter(it => {
    const st = state.items[it.uid]?.status || 'pending';
    if (filter !== 'all' && st !== filter) return false;
    if (q && !(it.text.toLowerCase().includes(q) || it.role.toLowerCase().includes(q))) return false;
    return true;
  });

  if (!filtered.length) {
    container.innerHTML = '<div class="card" style="text-align:center;color:var(--muted)">Nenhum trecho encontrado com esse filtro.</div>';
    return;
  }

  for (const it of filtered) {
    const saved = state.items[it.uid] || {};
    const status = saved.status || 'pending';
    const card = document.createElement('div');
    card.className = 'card' + (status === 'ok' ? ' status-ok' : status === 'edit' ? ' status-edit' : '');

    const dubBadge = it.dubbed
      ? '<span class="badge badge-dub" title="Fala já enviada para gravação de voz — tente manter tamanho parecido">🎙️ Já em dublagem</span>'
      : '';

    card.innerHTML =
      '<div class="card-meta">' +
        '<div class="badges"><span class="num-tag">Trecho #' + it.num + '</span><span class="badge">' + escapeHtml(it.role) + '</span>' + dubBadge + '</div>' +
      '</div>' +
      '<div class="original-text">' + escapeHtml(it.text) + '</div>' +
      '<div class="card-controls">' +
        '<button type="button" class="btn-ok' + (status === 'ok' ? ' active' : '') + '">✓ Está certo</button>' +
        '<button type="button" class="btn-edit' + (status === 'edit' ? ' active' : '') + '">✎ Quero corrigir</button>' +
      '</div>' +
      '<div class="edit-box' + (status === 'edit' ? ' open' : '') + '">' +
        '<label>Como ficaria melhor (edite o texto abaixo):</label>' +
        '<textarea class="inp-fix">' + escapeHtml(saved.corrected ?? it.text) + '</textarea>' +
        '<label>Comentário opcional (ex: crase, vírgula, concordância):</label>' +
        '<input type="text" class="inp-note" placeholder="Se quiser explicar o motivo da mudança..." value="' + escapeHtml(saved.note || '') + '" />' +
      '</div>';

    const btnOk = card.querySelector('.btn-ok');
    const btnEdit = card.querySelector('.btn-edit');
    const txtFix = card.querySelector('.inp-fix');
    const inpNote = card.querySelector('.inp-note');

    btnOk.onclick = () => {
      state.items[it.uid] = { ...(state.items[it.uid] || {}), status: status === 'ok' ? 'pending' : 'ok' };
      saveState();
      renderTabs();
      renderCards();
    };

    btnEdit.onclick = () => {
      const next = status === 'edit' ? 'pending' : 'edit';
      state.items[it.uid] = {
        ...(state.items[it.uid] || {}),
        status: next,
        corrected: state.items[it.uid]?.corrected ?? it.text,
      };
      saveState();
      renderTabs();
      renderCards();
    };

    txtFix.oninput = () => {
      state.items[it.uid] = { ...(state.items[it.uid] || {}), status: 'edit', corrected: txtFix.value };
      saveState();
    };

    inpNote.oninput = () => {
      state.items[it.uid] = { ...(state.items[it.uid] || {}), status: 'edit', note: inpNote.value };
      saveState();
    };

    container.appendChild(card);
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function buildReport() {
  const lines = [
    '====================================================',
    'CORREÇÕES DE PORTUGUÊS — ENTRE LINHAS',
    '====================================================',
    'Revisora: ' + (state.reviewer || '(não informado)'),
    'Data: ' + new Date().toLocaleString('pt-BR'),
    '',
  ];
  let count = 0;
  for (const sec of SECTIONS) {
    const secEdits = sec.items.filter(it => state.items[it.uid]?.status === 'edit');
    if (!secEdits.length) continue;
    lines.push('--- ' + sec.title.toUpperCase() + ' (' + secEdits.length + ' correções) ---');
    lines.push('');
    for (const it of secEdits) {
      count++;
      const st = state.items[it.uid];
      lines.push('Trecho #' + it.num + ' (' + it.role + ') [Ref: ' + it.file + ':' + it.line + ']');
      lines.push('Antes:  ' + it.text);
      lines.push('Depois: ' + (st.corrected || it.text));
      if (st.note && st.note.trim()) lines.push('Obs:    ' + st.note.trim());
      lines.push('');
    }
  }
  if (!count) {
    lines.push('Nenhuma correção marcada ainda.');
  } else {
    lines.push('Total de correções: ' + count);
  }
  return { text: lines.join('\n'), count };
}

async function copyReport() {
  const rep = buildReport();
  try {
    await navigator.clipboard.writeText(rep.text);
    showToast('Pronto! ' + rep.count + ' correções copiadas. Só colar no WhatsApp!');
  } catch {
    showToast('Use o botão "Baixar Arquivo de Correções" ao lado.');
  }
}

document.getElementById('reviewerName').value = state.reviewer || '';
document.getElementById('reviewerName').oninput = (e) => {
  state.reviewer = e.target.value;
  saveState();
};
document.getElementById('searchInput').oninput = renderCards;
document.getElementById('statusFilter').onchange = renderCards;
document.getElementById('btnCopy').onclick = copyReport;
document.getElementById('btnCopyBottom').onclick = copyReport;

document.getElementById('btnNextCap').onclick = () => {
  const idx = SECTIONS.findIndex(s => s.key === state.activeTab);
  const next = SECTIONS[(idx + 1) % SECTIONS.length];
  state.activeTab = next.key;
  saveState();
  renderTabs();
  renderCards();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

document.getElementById('btnDownload').onclick = () => {
  const rep = buildReport();
  const blob = new Blob([rep.text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'correcoes-portugues-entre-linhas.txt';
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('Arquivo baixado com ' + rep.count + ' correções!');
};

updateStats();
renderTabs();
renderCards();
</script>
</body>
</html>`;

const htmlPath = path.join(DOCS_DIR, 'REVISAO-PORTUGUES-ENTRE-LINHAS.html');
fs.writeFileSync(htmlPath, html, 'utf8');

console.log('=== FORMULÁRIO AMIGÁVEL GERADO ===');
for (const sec of sections) {
  console.log(`${sec.title.padEnd(46)} -> ${sec.items.length} trechos`);
}
console.log(`TOTAL: ${totalItems} trechos`);
