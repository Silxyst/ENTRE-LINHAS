import type { GameState, Gender, RelationBand } from './types';

export interface PhoneMessage {
  id: string;
  sender: string;
  fromMe?: boolean;
  text: string;
  time: string;
}

export interface PhoneThread {
  id: string;
  name: string;
  subtitle: string;
  initials: string;
  accent: 'terracotta' | 'teal' | 'ink' | 'muted';
  messages: PhoneMessage[];
}

export type NotebookSection = 'week' | 'people';

export interface NotebookEntry {
  id: string;
  section: NotebookSection;
  tag: string;
  title: string;
  body: string;
  timestamp: string;
  auraStrike?: boolean;
  auraNote?: string;
}

const STYLE_ELEMENT_ID = 'pocket-styles';

function ensurePocketStyles(): void {
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ELEMENT_ID;
  style.textContent = `
    .pocket-phone-shell {
      display: grid;
      grid-template-columns: 260px 1fr;
      min-height: 460px;
      max-height: 68dvh;
      background: #151311;
      border: 2px solid #f0e8d8;
      box-shadow: 4px 4px 0 #08090D;
      color: #f0e8d8;
      font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
      overflow: hidden;
    }

    .pocket-phone-shell *,
    .pocket-notebook-shell * {
      box-sizing: border-box;
    }

    .pocket-thread-list {
      background: #191613;
      border-right: 2px solid rgba(240, 232, 216, 0.24);
      display: flex;
      flex-direction: column;
      overflow-y: auto;
    }

    .pocket-thread-header {
      padding: 12px 14px;
      border-bottom: 2px solid rgba(240, 232, 216, 0.18);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #c2b7a5;
    }

    .pocket-signal-pill {
      padding: 2px 6px;
      border: 1px solid #6f95a6;
      color: #6f95a6;
      font-size: 0.65rem;
      letter-spacing: 0.06em;
    }

    .pocket-thread-btn {
      width: 100%;
      text-align: left;
      padding: 12px 14px;
      border-bottom: 1px solid rgba(240, 232, 216, 0.12);
      border-left: 4px solid transparent;
      background: transparent;
      color: #f0e8d8;
      display: grid;
      grid-template-columns: 36px 1fr auto;
      gap: 10px;
      align-items: center;
      cursor: pointer;
      transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .pocket-thread-btn:hover {
      background: rgba(240, 232, 216, 0.06);
    }

    .pocket-thread-btn.is-active {
      background: #231f1b;
      border-left-color: #cf744e;
    }

    .pocket-avatar {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-weight: 700;
      font-size: 0.95rem;
      border: 2px solid #f0e8d8;
      box-shadow: 2px 2px 0 #08090D;
      background: #28241f;
      color: #f0e8d8;
      flex-shrink: 0;
    }

    .pocket-avatar[data-accent="terracotta"] {
      background: #cf744e;
      color: #151311;
    }

    .pocket-avatar[data-accent="teal"] {
      background: #6f95a6;
      color: #151311;
    }

    .pocket-avatar[data-accent="muted"] {
      background: #2a2826;
      color: #c2b7a5;
      border-color: #788C9E;
    }

    .pocket-thread-meta {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .pocket-thread-name {
      font-size: 0.86rem;
      font-weight: 700;
      color: #f0e8d8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .pocket-thread-preview {
      font-size: 0.72rem;
      color: #c2b7a5;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .pocket-unread-badge {
      min-width: 20px;
      height: 20px;
      padding: 0 5px;
      display: inline-grid;
      place-items: center;
      background: #cf744e;
      color: #151311;
      border: 1.5px solid #151311;
      box-shadow: 2px 2px 0 #08090D;
      font-size: 0.68rem;
      font-weight: 800;
    }

    .pocket-chat-pane {
      display: flex;
      flex-direction: column;
      background: #151311;
      min-height: 0;
    }

    .pocket-chat-head {
      padding: 12px 18px;
      background: #1e1b18;
      border-bottom: 2px solid rgba(240, 232, 216, 0.18);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .pocket-chat-title {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 1.2rem;
      font-weight: 700;
      color: #f0e8d8;
    }

    .pocket-chat-sub {
      margin: 2px 0 0;
      font-size: 0.74rem;
      color: #c2b7a5;
    }

    .pocket-chat-messages {
      flex: 1;
      padding: 18px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background-image: linear-gradient(
        to bottom,
        rgba(240, 232, 216, 0.02) 1px,
        transparent 1px
      );
      background-size: 100% 28px;
    }

    .pocket-msg-card {
      max-width: 86%;
      padding: 10px 13px;
      background: #f0e8d8;
      color: #151311;
      border: 2px solid #151311;
      box-shadow: 3px 3px 0 #08090D;
      align-self: flex-start;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .pocket-msg-card.is-me {
      align-self: flex-end;
      background: #6f95a6;
      color: #151311;
    }

    .pocket-msg-card.is-unread {
      border-left: 5px solid #cf744e;
    }

    .pocket-msg-top {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #4f463d;
    }

    .pocket-msg-text {
      margin: 0;
      font-size: 0.86rem;
      line-height: 1.45;
      color: #151311;
    }

    .pocket-chat-foot {
      padding: 10px 18px;
      border-top: 2px solid rgba(240, 232, 216, 0.14);
      background: #1a1714;
      font-size: 0.72rem;
      color: #8f8474;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    /* ===========================
       CADERNO DE BOLSO VIVO
       =========================== */

    .pocket-notebook-shell {
      position: relative;
      background: #f0e8d8;
      color: #151311;
      border: 2px solid #151311;
      box-shadow: 4px 4px 0 #08090D;
      display: flex;
      flex-direction: column;
      max-height: 68dvh;
      overflow: hidden;
      font-family: var(--font-sans, 'Inter', -apple-system, BlinkMacSystemFont, sans-serif);
    }

    .pocket-nb-header {
      padding: 14px 20px 12px 26px;
      background: #e6dcc8;
      border-bottom: 2px solid #151311;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .pocket-nb-heading {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .pocket-nb-title {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 1.35rem;
      font-weight: 700;
      color: #151311;
      letter-spacing: 0.01em;
    }

    .pocket-nb-subtitle {
      font-size: 0.72rem;
      font-weight: 600;
      color: #5b5145;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }

    .pocket-nb-tabs {
      display: flex;
      gap: 8px;
    }

    .pocket-nb-tab {
      padding: 7px 14px;
      border: 2px solid #151311;
      box-shadow: 3px 3px 0 #151311;
      background: #f0e8d8;
      color: #151311;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.03em;
      cursor: pointer;
      transition: transform 0.1s ease, background-color 0.15s ease;
    }

    .pocket-nb-tab:hover {
      background: #e5d8c0;
    }

    .pocket-nb-tab.is-active {
      background: #cf744e;
      color: #151311;
      transform: translate(1px, 1px);
      box-shadow: 2px 2px 0 #151311;
    }

    .pocket-nb-pages {
      position: relative;
      flex: 1;
      overflow-y: auto;
      padding: 18px 22px 22px 44px;
      background-color: #f0e8d8;
      background-image:
        linear-gradient(
          to right,
          transparent 31px,
          rgba(207, 116, 78, 0.55) 31px,
          rgba(207, 116, 78, 0.55) 33px,
          transparent 33px
        ),
        repeating-linear-gradient(
          to bottom,
          transparent 0px,
          transparent 27px,
          rgba(21, 19, 17, 0.11) 27px,
          rgba(21, 19, 17, 0.11) 28px
        );
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .pocket-nb-entry {
      position: relative;
      padding: 12px 14px;
      background: rgba(255, 250, 240, 0.72);
      border: 2px solid #151311;
      box-shadow: 4px 4px 0 rgba(21, 19, 17, 0.85);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .pocket-nb-entry.has-aura {
      border-color: #08090D;
      box-shadow: 4px 4px 0 #08090D;
    }

    .pocket-nb-entry-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }

    .pocket-nb-tag {
      display: inline-block;
      padding: 2px 7px;
      font-size: 0.66rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      background: #151311;
      color: #f0e8d8;
    }

    .pocket-nb-tag.is-people {
      background: #6f95a6;
      color: #151311;
      border: 1.5px solid #151311;
    }

    .pocket-nb-time {
      font-size: 0.7rem;
      font-weight: 600;
      color: #5b5145;
    }

    .pocket-nb-entry-title {
      margin: 0;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 1.12rem;
      font-weight: 700;
      color: #151311;
      line-height: 1.25;
    }

    .pocket-nb-entry-body {
      margin: 0;
      font-size: 0.84rem;
      line-height: 1.5;
      color: #26221e;
    }

    .pocket-nb-entry-body.is-struck {
      text-decoration: line-through;
      text-decoration-color: #08090D;
      text-decoration-thickness: 2px;
      color: #4f4841;
    }

    .pocket-aura-rasura {
      margin-top: 4px;
      padding: 8px 11px;
      background: #08090D;
      border: 1.5px solid #788C9E;
      border-left: 4px solid #788C9E;
      color: #DDEAF2;
      font-family: var(--font-serif, 'Cormorant Garamond', Georgia, serif);
      font-style: italic;
      font-size: 0.92rem;
      line-height: 1.38;
      letter-spacing: 0.01em;
      position: relative;
      transform: rotate(-0.35deg);
    }

    .pocket-aura-rasura::before {
      content: 'RASURA';
      display: inline-block;
      margin-right: 8px;
      padding: 1px 5px;
      background: #191B24;
      border: 1px solid #788C9E;
      color: #788C9E;
      font-family: var(--font-sans, 'Inter', sans-serif);
      font-style: normal;
      font-size: 0.6rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      vertical-align: middle;
    }

    .pocket-nb-empty {
      padding: 22px 16px;
      border: 2px dashed rgba(21, 19, 17, 0.35);
      font-size: 0.85rem;
      color: #5b5145;
      text-align: center;
      background: rgba(255, 250, 240, 0.45);
    }

    @media (max-width: 720px) {
      .pocket-phone-shell {
        grid-template-columns: 1fr;
        grid-template-rows: 170px 1fr;
      }

      .pocket-thread-list {
        border-right: none;
        border-bottom: 2px solid rgba(240, 232, 216, 0.24);
      }

      .pocket-nb-pages {
        padding: 14px 14px 18px 26px;
        background-image:
          linear-gradient(
            to right,
            transparent 16px,
            rgba(207, 116, 78, 0.55) 16px,
            rgba(207, 116, 78, 0.55) 18px,
            transparent 18px
          ),
          repeating-linear-gradient(
            to bottom,
            transparent 0px,
            transparent 27px,
            rgba(21, 19, 17, 0.11) 27px,
            rgba(21, 19, 17, 0.11) 28px
          );
      }
    }
  `;
  document.head.appendChild(style);
}

function isPartTwo(state: GameState): boolean {
  return state.chapter >= 2 || state.currentNodeId.startsWith('a2_');
}

function hasHotspot(state: GameState, flagKey: string, hotspotId: string): boolean {
  return Boolean(state.flags[flagKey] || state.inspectedHotspots[hotspotId]);
}

function getBand(state: GameState, a: string, b: string): RelationBand | undefined {
  return state.relationships[a]?.[b]?.proximity ?? state.relationships[b]?.[a]?.proximity;
}

function hasOliviaPhoneAccess(state: GameState): boolean {
  if (state.flags.olivia_sabe_mudanca) return true;
  const oliviaToProtag = state.relationships.olivia?.protagonist?.proximity;
  const protagToOlivia = state.relationships.protagonist?.olivia?.proximity;
  return (
    oliviaToProtag === 'familiar' ||
    oliviaToProtag === 'close' ||
    protagToOlivia === 'familiar' ||
    protagToOlivia === 'close'
  );
}

export function hasAuraRasuras(state: GameState): boolean {
  const auraCore =
    state.aura.selfNegation + state.aura.isolation + state.aura.resentment;
  if (auraCore >= 3) return true;
  if (
    state.currentNodeId === 'a1_16_ep1_aura_finale' ||
    state.currentNodeId === 'a2_10_ep2_aura_finale' ||
    Boolean(state.flags.aura_finale_seen) ||
    Boolean(state.flags.aura_forced_choice)
  ) {
    return true;
  }
  return state.history.some(
    (entry) =>
      entry.speaker === 'Voz Interior' &&
      (entry.text.includes('trocar de janela') ||
        entry.text.includes('ninguém te chamou') ||
        entry.text.includes('Apaga a luz mesmo')),
  );
}

function genderText(g: Gender, fem: string, masc: string): string {
  return g === 'fem' ? fem : masc;
}

// ==========================================
// 1. CELULAR NO BOLSO
// ==========================================

export function getPhoneThreads(state: GameState): PhoneThread[] {
  const partTwo = isPartTwo(state);
  const threads: PhoneThread[] = [];

  // Thread 1 — Leo (Cidade Antiga)
  const leoMessages: PhoneMessage[] = [
    {
      id: 'leo_w1_1',
      sender: 'Leo',
      text: 'ei, chegaram inteiros aí ou ainda tão dormindo no meio das caixas??',
      time: 'Sem 1 · 07:18',
    },
    {
      id: 'leo_w1_2',
      sender: 'Leo',
      text: 'a casa nova é grande pelo menos? já deu saudade da nossa esquina antiga ou ainda tá tudo com cara de viagem?',
      time: 'Sem 1 · 07:20',
    },
    {
      id: 'leo_w1_3',
      sender: 'Leo',
      text: 'manda foto da rua quando parar de garoar, aqui todo mundo já foi pro ponto sem você',
      time: 'Sem 1 · 07:22',
    },
  ];

  if (partTwo) {
    leoMessages.push({
      id: 'leo_w2_1',
      sender: 'Leo',
      text: 'foi mal a demora, semana corrida aqui. a galera foi na praça sábado, lembrei de você',
      time: 'Sem 2 · Ontem, 23:14',
    });
  }

  threads.push({
    id: 'leo',
    name: 'Leo (Cidade Antiga)',
    subtitle: partTwo ? 'Visto por último ontem' : 'Online · Cidade antiga',
    initials: 'LE',
    accent: partTwo ? 'muted' : 'teal',
    messages: leoMessages,
  });

  // Thread 2 — Casa Westbridge (Grupo da Família)
  const familyMessages: PhoneMessage[] = [
    {
      id: 'fam_w1_pai',
      sender: 'Pai',
      text: 'Comprei dois adaptadores de tomada na ferragem da esquina e deixei pão de forma na bancada. Lembra que a porta da frente tranca com duas voltas.',
      time: 'Sem 1 · 07:14',
    },
    {
      id: 'fam_w1_mae',
      sender: 'Mãe',
      text: 'A recepção do College começa às 9h30 no bloco principal. Leva a pasta com os documentos na mochila, qualquer coisa me manda mensagem entre os turnos do hospital.',
      time: 'Sem 1 · 07:31',
    },
  ];

  const sisterMsgUnlocked =
    partTwo ||
    state.period !== 'morning' ||
    Boolean(state.flags.irma_momento_juntos) ||
    Boolean(state.flags.irma_espaco) ||
    Boolean(state.flags.mg_caixas_organizadas);

  if (sisterMsgUnlocked) {
    familyMessages.push({
      id: 'fam_w1_irma',
      sender: 'Irmã',
      text: state.flags.mg_caixas_organizadas
        ? 'vi meus fones reserva em cima da estante. valeu.'
        : 'se o ônibus das 8h20 atrasar de novo nessa garoa eu juro que volto andando pro quarto.',
      time: state.flags.mg_caixas_organizadas ? 'Sem 1 · 08:10' : 'Sem 1 · 08:23',
    });
  }

  if (partTwo) {
    familyMessages.push({
      id: 'fam_w2_mae',
      sender: 'Mãe',
      text: 'Segunda semana mais respirável por aqui. Deixei chá preto novo na prateleira de cima se você voltar tarde da rua.',
      time: 'Sem 2 · 07:48',
    });
    familyMessages.push({
      id: 'fam_w2_irma',
      sender: 'Irmã',
      text: state.flags.mg_caixas_organizadas
        ? 'ônibus das 8h20 passou lotado de novo, mas pelo menos não precisei revirar caixa atrás do carregador hoje.'
        : 'ônibus das 8h20 atrasou dez minutos na esquina de baixo. ninguém merece esse horário.',
      time: 'Sem 2 · 08:31',
    });
  }

  threads.push({
    id: 'casa_westbridge',
    name: 'Casa Westbridge',
    subtitle: 'Mãe, Pai, Irmã, Você',
    initials: 'CW',
    accent: 'terracotta',
    messages: familyMessages,
  });

  // Thread 3 — Olivia Bennett (conditional)
  if (hasOliviaPhoneAccess(state)) {
    const oliviaMessages: PhoneMessage[] = [
      {
        id: 'olivia_w1_1',
        sender: 'Olivia Bennett',
        text: 'Oi, Olivia do pátio. A biblioteca do Bloco B fica bem mais vazia depois das 11h, e o aquecedor do canto na cantina é o único que esquenta em dia de chuva.',
        time: 'Sem 1 · 10:15',
      },
    ];

    if (partTwo) {
      oliviaMessages.push({
        id: 'olivia_w2_1',
        sender: 'Olivia Bennett',
        text: 'Se passar pelo pátio antes da última aula, confere o quadro perto do Bloco B — ainda não penduraram a grade definitiva do Year 12.',
        time: 'Sem 2 · 11:40',
      });
    }

    threads.push({
      id: 'olivia',
      name: 'Olivia Bennett',
      subtitle: 'Year 12 · Westbridge College',
      initials: 'OB',
      accent: 'teal',
      messages: oliviaMessages,
    });
  }

  // Thread 4 — Ethan Parker (Parte 2 only, if joked or pressed)
  if (partTwo && (state.flags.ethan_piada || state.flags.ethan_cutucado)) {
    const ethanMessages: PhoneMessage[] = state.flags.ethan_piada
      ? [
          {
            id: 'ethan_w2_1',
            sender: 'Ethan Parker',
            text: 'ei',
            time: 'Sem 2 · 12:04',
          },
          {
            id: 'ethan_w2_2',
            sender: 'Ethan Parker',
            text: 'a olivia quase caiu naquela frase do formulário kkk',
            time: 'Sem 2 · 12:04',
          },
          {
            id: 'ethan_w2_3',
            sender: 'Ethan Parker',
            text: 'se ela perguntar depois vc não ouviu nada beleza',
            time: 'Sem 2 · 12:05',
          },
        ]
      : [
          {
            id: 'ethan_w2_1',
            sender: 'Ethan Parker',
            text: 'ei',
            time: 'Sem 2 · 12:07',
          },
          {
            id: 'ethan_w2_2',
            sender: 'Ethan Parker',
            text: 'tu e a olivia no pátio parecem fiscais de prazo kkk',
            time: 'Sem 2 · 12:07',
          },
          {
            id: 'ethan_w2_3',
            sender: 'Ethan Parker',
            text: 'mas valeu por não esticar o assunto depois do sinal',
            time: 'Sem 2 · 12:08',
          },
        ];

    threads.push({
      id: 'ethan',
      name: 'Ethan Parker',
      subtitle: 'Year 13 · Westbridge College',
      initials: 'EP',
      accent: 'ink',
      messages: ethanMessages,
    });
  }

  // Thread 5 — Maya Collins (Parte 2 only, if direct talk)
  if (partTwo && state.flags.maya_conversa_direta) {
    threads.push({
      id: 'maya',
      name: 'Maya Collins',
      subtitle: 'Year 12 · High Street',
      initials: 'MC',
      accent: 'muted',
      messages: [
        {
          id: 'maya_w2_1',
          sender: 'Maya Collins',
          text: 'o filtrado da tarde hoje tava menos aguado que ontem. se voltar no corner coffee, não pega a mesa perto da porta — pinga do toldo no caderno.',
          time: 'Sem 2 · 16:08',
        },
      ],
    });
  }

  return threads;
}

export function getUnreadPhoneCount(state: GameState, seenMsgIds: Set<string>): number {
  const threads = getPhoneThreads(state);
  let unread = 0;
  for (const thread of threads) {
    for (const msg of thread.messages) {
      if (!msg.fromMe && !seenMsgIds.has(msg.id)) {
        unread += 1;
      }
    }
  }
  return unread;
}

export function renderPhoneModal(
  state: GameState,
  seenMsgIds: Set<string>,
  onMarkRead: (ids: string[]) => void,
): HTMLElement {
  ensurePocketStyles();

  const threads = getPhoneThreads(state);
  const firstUnreadThread = threads.find((t) =>
    t.messages.some((m) => !m.fromMe && !seenMsgIds.has(m.id)),
  );
  let activeThreadId = firstUnreadThread?.id ?? threads[0]?.id ?? '';

  const root = document.createElement('div');
  root.className = 'pocket-phone-shell';

  const listEl = document.createElement('aside');
  listEl.className = 'pocket-thread-list';
  listEl.setAttribute('aria-label', 'Conversas no celular');

  const chatEl = document.createElement('section');
  chatEl.className = 'pocket-chat-pane';
  chatEl.setAttribute('aria-live', 'polite');

  root.appendChild(listEl);
  root.appendChild(chatEl);

  const markThreadAsRead = (thread: PhoneThread): string[] => {
    const newlyRead: string[] = [];
    for (const msg of thread.messages) {
      if (!msg.fromMe && !seenMsgIds.has(msg.id)) {
        seenMsgIds.add(msg.id);
        newlyRead.push(msg.id);
      }
    }
    if (newlyRead.length > 0) {
      onMarkRead(newlyRead);
    }
    return newlyRead;
  };

  const renderView = (): void => {
    const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];
    const freshlyRead = new Set<string>(
      activeThread ? markThreadAsRead(activeThread) : [],
    );

    // Render thread selector
    listEl.innerHTML = '';
    const listHead = document.createElement('div');
    listHead.className = 'pocket-thread-header';

    const listTitle = document.createElement('span');
    listTitle.textContent = 'Mensagens';
    const signalPill = document.createElement('span');
    signalPill.className = 'pocket-signal-pill';
    signalPill.textContent = isPartTwo(state) ? 'SEM 2' : 'SEM 1';

    listHead.appendChild(listTitle);
    listHead.appendChild(signalPill);
    listEl.appendChild(listHead);

    for (const thread of threads) {
      const unreadCount = thread.messages.filter(
        (m) => !m.fromMe && !seenMsgIds.has(m.id),
      ).length;
      const lastMsg = thread.messages[thread.messages.length - 1];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pocket-thread-btn${thread.id === activeThread?.id ? ' is-active' : ''}`;
      btn.addEventListener('click', () => {
        activeThreadId = thread.id;
        renderView();
      });

      const avatar = document.createElement('span');
      avatar.className = 'pocket-avatar';
      avatar.dataset.accent = thread.accent;
      avatar.textContent = thread.initials;

      const meta = document.createElement('span');
      meta.className = 'pocket-thread-meta';

      const nameEl = document.createElement('span');
      nameEl.className = 'pocket-thread-name';
      nameEl.textContent = thread.name;

      const previewEl = document.createElement('span');
      previewEl.className = 'pocket-thread-preview';
      previewEl.textContent = lastMsg ? lastMsg.text : thread.subtitle;

      meta.appendChild(nameEl);
      meta.appendChild(previewEl);

      btn.appendChild(avatar);
      btn.appendChild(meta);

      if (unreadCount > 0) {
        const badge = document.createElement('span');
        badge.className = 'pocket-unread-badge';
        badge.textContent = String(unreadCount);
        btn.appendChild(badge);
      }

      listEl.appendChild(btn);
    }

    // Render active chat pane
    chatEl.innerHTML = '';
    if (!activeThread) return;

    const head = document.createElement('header');
    head.className = 'pocket-chat-head';

    const headInfo = document.createElement('div');
    const titleEl = document.createElement('h3');
    titleEl.className = 'pocket-chat-title';
    titleEl.textContent = activeThread.name;

    const subEl = document.createElement('p');
    subEl.className = 'pocket-chat-sub';
    subEl.textContent = activeThread.subtitle;

    headInfo.appendChild(titleEl);
    headInfo.appendChild(subEl);
    head.appendChild(headInfo);
    chatEl.appendChild(head);

    const stream = document.createElement('div');
    stream.className = 'pocket-chat-messages';

    for (const msg of activeThread.messages) {
      const card = document.createElement('article');
      card.className = `pocket-msg-card${msg.fromMe ? ' is-me' : ''}${
        freshlyRead.has(msg.id) ? ' is-unread' : ''
      }`;

      const top = document.createElement('div');
      top.className = 'pocket-msg-top';

      const senderEl = document.createElement('span');
      senderEl.textContent = msg.sender;
      const timeEl = document.createElement('span');
      timeEl.textContent = msg.time;

      top.appendChild(senderEl);
      top.appendChild(timeEl);

      const textEl = document.createElement('p');
      textEl.className = 'pocket-msg-text';
      textEl.textContent = msg.text;

      card.appendChild(top);
      card.appendChild(textEl);
      stream.appendChild(card);
    }

    chatEl.appendChild(stream);

    const foot = document.createElement('footer');
    foot.className = 'pocket-chat-foot';

    const footLeft = document.createElement('span');
    footLeft.textContent = 'Westbridge · Sinal instável';
    const footRight = document.createElement('span');
    footRight.textContent = `${activeThread.messages.length} ${
      activeThread.messages.length === 1 ? 'mensagem' : 'mensagens'
    }`;

    foot.appendChild(footLeft);
    foot.appendChild(footRight);
    chatEl.appendChild(foot);
  };

  renderView();
  return root;
}

export const renderPhoneModalContent = renderPhoneModal;

// ==========================================
// 2. CADERNO DE BOLSO VIVO
// ==========================================

export function getNotebookEntries(state: GameState): NotebookEntry[] {
  const partTwo = isPartTwo(state);
  const auraScar = hasAuraRasuras(state);
  const g = state.gender;
  const entries: NotebookEntry[] = [];

  // ---- SEMANA 1–2: Objetos, lugares e rotinas observadas ----

  if (hasHotspot(state, 'inspected_caixas', 'caixas')) {
    entries.push({
      id: 'nb_caixas',
      section: 'week',
      tag: 'Sala · Mudança',
      title: 'Caixas encostadas perto do aquecedor',
      body: `Fita soltando nas pontas e uma etiqueta escrita às pressas com "${
        g === 'fem' ? 'coisas da minha filha' : 'coisas do meu filho'
      }". Um caderno antigo aparecendo no meio dos casacos.`,
      timestamp: 'Sem 1 · Manhã',
    });
  }

  if (hasHotspot(state, 'inspected_janela', 'janela')) {
    entries.push({
      id: 'nb_janela',
      section: 'week',
      tag: 'Casa · Janela',
      title: 'Madeira empenada na guilhotina',
      body: 'Vidro fino devolvendo garoa constante sobre telhados de ardósia molhada e tijolo escuro.',
      timestamp: 'Sem 1 · Manhã',
    });
  }

  if (hasHotspot(state, 'inspected_canecas', 'canecas')) {
    entries.push({
      id: 'nb_canecas',
      section: 'week',
      tag: 'Sala · Mesa',
      title: 'Duas canecas na mesa de centro',
      body: 'Uma terracota que veio enrolada em jornal da cidade antiga e outra clara lisa comprada na primeira noite.',
      timestamp: 'Sem 1 · Manhã',
    });
  }

  if (hasHotspot(state, 'inspected_quadro', 'quadro_parede')) {
    entries.push({
      id: 'nb_quadro',
      section: 'week',
      tag: 'Sala · Parede',
      title: 'Quadro apoiado em cima da caixa',
      body: 'Foto da rua antiga ainda com plástico-bolha num canto. Ninguém decidiu se fura a parede desta casa ainda.',
      timestamp: 'Sem 1 · Manhã',
      auraStrike: auraScar,
      auraNote: auraScar ? 'ninguém vai furar parede pra quem já quer ir embora.' : undefined,
    });
  }

  if (state.flags.mg_caixas_organizadas) {
    entries.push({
      id: 'nb_mg_caixas',
      section: 'week',
      tag: 'Rotina · Casa',
      title: 'Pilha da sala separada por quarto',
      body: 'Tirei as caixas principais do corredor e encontrei os fones reserva que minha irmã procurava.',
      timestamp: 'Sem 1 · 08:05',
      auraStrike: auraScar,
      auraNote: auraScar ? 'fez o mínimo e ainda ficou esperando elogio.' : undefined,
    });
  }

  if (state.flags.mg_cha_perfeito || state.flags.mg_cha_feito) {
    entries.push({
      id: 'nb_mg_cha',
      section: 'week',
      tag: 'Cozinha',
      title: state.flags.mg_cha_perfeito ? 'Chá e torrada no ponto certo' : 'Chá quente antes da garoa',
      body: state.flags.mg_cha_perfeito
        ? 'Água fervida na hora certa e pão sem queimar as bordas antes de abrir a porta da rua.'
        : 'Borda da torrada passou um pouco do ponto, mas o chá tirou o frio úmido da manhã.',
      timestamp: 'Sem 1 · 08:25',
    });
  }

  if (hasHotspot(state, 'inspected_corner_coffee', 'corner_coffee')) {
    entries.push({
      id: 'nb_corner_coffee',
      section: 'week',
      tag: 'High Street',
      title: 'Corner Coffee na esquina',
      body: 'Luz amarela atrás do vidro embaçado e cavalete de giz anunciando café filtrado. Gente conversando no balcão como quem já tem mesa fixa.',
      timestamp: 'Sem 1 · 08:50',
    });
  }

  if (hasHotspot(state, 'inspected_estacao_placa', 'estacao_placa')) {
    entries.push({
      id: 'nb_estacao_placa',
      section: 'week',
      tag: 'High Street',
      title: 'Placa para a Estação de Westbridge',
      body: 'Quatrocentos metros até os trilhos. Passou pela cabeça o quanto seria fácil pegar o trem no sentido contrário.',
      timestamp: 'Sem 1 · 08:54',
      auraStrike: auraScar,
      auraNote: auraScar ? 'ninguém te chamou de verdade pra ficar aqui.' : undefined,
    });
  }

  if (state.flags.mg_rota_decorada) {
    entries.push({
      id: 'nb_mg_rota',
      section: 'week',
      tag: 'Trajeto',
      title: 'Caminho até o College decorado',
      body: 'Da porta de casa pela High Street até o portão de ferro do pátio sem precisar consultar o mapa na esquina.',
      timestamp: 'Sem 1 · 09:05',
    });
  }

  if (hasHotspot(state, 'inspected_mural_cafe', 'mural_cafe')) {
    entries.push({
      id: 'nb_mural_cafe',
      section: 'week',
      tag: 'High Street · Sem 2',
      title: 'Mural de cortiça no Corner Coffee',
      body: 'Bicicleta usada à venda, quarto perto da estação, aula de violão nas quintas e vaga para time de quiz às terças.',
      timestamp: 'Sem 2 · 15:42',
    });
  }

  if (hasHotspot(state, 'inspected_vitrine_chuva', 'vitrine_chuva')) {
    entries.push({
      id: 'nb_vitrine_chuva',
      section: 'week',
      tag: 'High Street · Sem 2',
      title: 'Reflexo na vitrine molhada',
      body: 'Toldo pingando na beira do meio-fio e duas xícaras vazias lá dentro enquanto a chuva apertava.',
      timestamp: 'Sem 2 · 15:44',
    });
  }

  if (hasHotspot(state, 'inspected_banco', 'banco_rua')) {
    entries.push({
      id: 'nb_banco',
      section: 'week',
      tag: 'High Street · Sem 2',
      title: 'Banco de madeira na calçada',
      body: 'Ripas escuras cobertas de folhas de plátano úmidas. Lugar de quem só passa rápido entre outubro e março.',
      timestamp: 'Sem 2 · 15:46',
      auraStrike: auraScar,
      auraNote: auraScar ? 'você também tá só de passagem — e todo mundo nota.' : undefined,
    });
  }

  if (state.flags.mg_caderno_cafe) {
    entries.push({
      id: 'nb_mg_caderno_cafe',
      section: 'week',
      tag: 'Corner Coffee · Sem 2',
      title: 'Três anotações passadas a limpo no café',
      body: 'Duas páginas ainda secando da garoa na capa. Primeira tentativa real de dar contorno ao que mudou nestas duas semanas.',
      timestamp: 'Sem 2 · 16:02',
      auraStrike: auraScar,
      auraNote: auraScar ? 'bonito no papel, mas você continua travando na porta.' : undefined,
    });
  }

  // ---- PESSOAS: Relações & encontros marcantes ----

  // Mãe
  if (state.flags.mae_ajuda_imediata || state.flags.mae_pediu_espaco || state.flags.mae_perguntou_dela) {
    let body = 'Tentando segurar os plantões novos no hospital sem deixar a sala virar depósito.';
    if (state.flags.mae_ajuda_imediata) {
      body = 'Puxamos duas caixas do corredor antes de sair. O alívio dela durou o tempo exato de respirar fundo.';
    } else if (state.flags.mae_perguntou_dela) {
      body = 'Disse que fez três listas e rasgou duas na madrugada. Repara quando alguém realmente presta atenção nela.';
    } else if (state.flags.mae_pediu_espaco) {
      body = 'Pediu só que eu levasse o guarda-chuva antes da chuva apertar. Deixei a pilha inteira esperando a noite.';
    }

    entries.push({
      id: 'nb_person_mae',
      section: 'people',
      tag: 'Família',
      title: 'Mãe',
      body,
      timestamp: 'Semana 1–2',
      auraStrike: auraScar,
      auraNote: auraScar
        ? state.flags.mae_pediu_espaco
          ? 'nem insistiu porque já sabe que não pode contar com você.'
          : 'gesto ensaiado pra limpar a própria culpa.'
        : undefined,
    });
  }

  // Irmã
  if (state.flags.irma_momento_juntos || state.flags.irma_espaco || state.flags.mg_caixas_organizadas) {
    let body = 'Entrando no meio do semestre com cara fechada e fone em uma orelha só.';
    if (state.flags.irma_momento_juntos) {
      body = state.flags.mg_cha_perfeito
        ? 'Aceitou dividir o chá na cozinha e baixou a guarda antes de procurar o carregador.'
        : 'Mesmo resmungando da torrada, deixou o espaço da cozinha menos tenso antes de sair pro ônibus.';
    } else if (state.flags.irma_espaco) {
      body = 'Puxou a caixa preta com fita azul pro canto dela. Prefere resolver as coisas sem ninguém em cima.';
    }

    entries.push({
      id: 'nb_person_irma',
      section: 'people',
      tag: 'Família',
      title: 'Irmã',
      body,
      timestamp: 'Semana 1–2',
      auraStrike: auraScar,
      auraNote: auraScar
        ? 'ela só divide o mesmo teto — não confunde isso com proximidade.'
        : undefined,
    });
  }

  // Olivia Bennett
  if (
    state.flags.olivia_sabe_mudanca ||
    state.flags.olivia_contato_breve ||
    state.flags.olivia_comentou_chuva ||
    hasOliviaPhoneAccess(state)
  ) {
    const prox = getBand(state, 'olivia', 'protagonist');
    let body = 'Mostrou a secretaria do Year 12 sob a marquise do pátio.';
    if (state.flags.olivia_sabe_mudanca) {
      body = `Sabe que cheguei em Westbridge faz poucos dias. Indicou o aquecedor do canto da cantina${
        prox === 'familiar' || prox === 'close' ? ' e já fala comigo como rosto conhecido no pátio.' : '.'
      }`;
    } else if (state.flags.olivia_comentou_chuva) {
      body = 'Trocou uma frase seca sobre outubro em Westbridge e o chá ruim da máquina.';
    } else if (state.flags.olivia_contato_breve) {
      body = 'Deu a direção da segunda porta depois da escada e seguiu antes do sinal tocar.';
    }

    entries.push({
      id: 'nb_person_olivia',
      section: 'people',
      tag: 'Year 12 · College',
      title: 'Olivia Bennett',
      body,
      timestamp: partTwo ? 'Semana 1–2' : 'Semana 1',
      auraStrike: auraScar,
      auraNote: auraScar
        ? state.flags.olivia_contato_breve
          ? 'respondeu feito uma porta — já apagou você da memória.'
          : 'ela só foi educada, para de se iludir.'
        : undefined,
    });
  }

  // Ethan Parker
  if (partTwo && (state.flags.ethan_piada || state.flags.ethan_cutucado || state.flags.ethan_distante)) {
    let body = 'Year 13, fala rápido no pátio para desviar de qualquer conversa sobre faculdade.';
    if (state.flags.ethan_piada) {
      body = 'Riu da piada sobre o formulário e segurou a conversa leve antes de entrar no Bloco B.';
    } else if (state.flags.ethan_cutucado) {
      body = 'Recuou na hora quando apertei sobre o ano que vem, mas ainda assim não fechou a porta depois do sinal.';
    } else if (state.flags.ethan_distante) {
      body = 'Fiquei só ouvindo a troca dele com a Olivia no pátio, sem entrar no assunto.';
    }

    entries.push({
      id: 'nb_person_ethan',
      section: 'people',
      tag: 'Year 13 · College',
      title: 'Ethan Parker',
      body,
      timestamp: 'Semana 2',
      auraStrike: auraScar,
      auraNote: auraScar
        ? state.flags.ethan_distante
          ? 'ninguém te chamou de verdade praquela roda.'
          : 'você força demais pra parecer normal.'
        : undefined,
    });
  }

  // Maya Collins
  if (partTwo && (state.flags.maya_conversa_direta || state.flags.maya_espaco)) {
    const body = state.flags.maya_conversa_direta
      ? 'Desenha sob o toldo do Corner Coffee. Cortou a simpatia automática, mas entregou na hora que o café filtrado presta e o cappuccino sai aguado.'
      : 'Caderno gasto no joelho debaixo do toldo verde. Pediu distância logo na chegada e respeitei antes de entrar.';

    entries.push({
      id: 'nb_person_maya',
      section: 'people',
      tag: 'Year 12 · High Street',
      title: 'Maya Collins',
      body,
      timestamp: 'Semana 2',
      auraStrike: auraScar,
      auraNote: auraScar
        ? 'duas frases secas só pra você sair da frente do caderno dela.'
        : undefined,
    });
  }

  // Leo (âncora da cidade antiga)
  entries.push({
    id: 'nb_person_leo',
    section: 'people',
    tag: 'Cidade Antiga',
    title: 'Leo',
    body: partTwo
      ? 'Respondeu com dias de atraso dizendo que a turma foi na praça sábado. A rotina de lá continua andando no ritmo dela.'
      : 'Ainda manda mensagem perguntando do tamanho da casa e da esquina antiga, como se a mudança fosse só um fim de semana fora.',
    timestamp: partTwo ? 'Semana 2' : 'Semana 1',
    auraStrike: auraScar && partTwo,
    auraNote: auraScar && partTwo ? 'lá já seguiram sem você; aqui ninguém te espera.' : undefined,
  });

  // Fallback entry if the player just opened the notebook at node 1 before inspecting anything
  if (!entries.some((e) => e.section === 'week')) {
    entries.unshift({
      id: 'nb_arrival',
      section: 'week',
      tag: 'Chegada',
      title: 'Primeira manhã em Westbridge',
      body: `Cheiro de papelão úmido na sala nova, garoa na vidraça e quase tudo ainda fora do lugar. Estou ${genderText(
        g,
        'meio perdida',
        'meio perdido',
      )} antes mesmo do alarme para entender onde cada coisa fica.`,
      timestamp: 'Sem 1 · 07:42',
    });
  }

  return entries;
}

export function getNotebookEntryCount(state: GameState): number {
  return getNotebookEntries(state).length;
}

export function renderNotebookModal(state: GameState): HTMLElement {
  ensurePocketStyles();

  const entries = getNotebookEntries(state);
  let activeTab: NotebookSection = 'week';

  const root = document.createElement('div');
  root.className = 'pocket-notebook-shell';

  const header = document.createElement('header');
  header.className = 'pocket-nb-header';

  const heading = document.createElement('div');
  heading.className = 'pocket-nb-heading';

  const title = document.createElement('h3');
  title.className = 'pocket-nb-title';
  title.textContent = 'Caderno de Bolso';

  const subtitle = document.createElement('span');
  subtitle.className = 'pocket-nb-subtitle';
  subtitle.textContent = `${entries.length} ${
    entries.length === 1 ? 'registro guardado' : 'registros guardados'
  }`;

  heading.appendChild(title);
  heading.appendChild(subtitle);

  const tabs = document.createElement('div');
  tabs.className = 'pocket-nb-tabs';
  tabs.setAttribute('role', 'tablist');

  const pages = document.createElement('div');
  pages.className = 'pocket-nb-pages';

  header.appendChild(heading);
  header.appendChild(tabs);
  root.appendChild(header);
  root.appendChild(pages);

  const renderContent = (): void => {
    const weekCount = entries.filter((e) => e.section === 'week').length;
    const peopleCount = entries.filter((e) => e.section === 'people').length;

    tabs.innerHTML = '';
    const tabDefs: Array<{ id: NotebookSection; label: string }> = [
      { id: 'week', label: `Semana 1–2 (${weekCount})` },
      { id: 'people', label: `Pessoas (${peopleCount})` },
    ];

    for (const def of tabDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.setAttribute('aria-selected', String(activeTab === def.id));
      btn.className = `pocket-nb-tab${activeTab === def.id ? ' is-active' : ''}`;
      btn.textContent = def.label;
      btn.addEventListener('click', () => {
        activeTab = def.id;
        renderContent();
      });
      tabs.appendChild(btn);
    }

    pages.innerHTML = '';
    const filtered = entries.filter((e) => e.section === activeTab);

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'pocket-nb-empty';
      empty.textContent = 'Nenhuma anotação nesta aba ainda.';
      pages.appendChild(empty);
      return;
    }

    for (const entry of filtered) {
      const card = document.createElement('article');
      card.className = `pocket-nb-entry${entry.auraNote ? ' has-aura' : ''}`;

      const top = document.createElement('div');
      top.className = 'pocket-nb-entry-top';

      const tagEl = document.createElement('span');
      tagEl.className = `pocket-nb-tag${entry.section === 'people' ? ' is-people' : ''}`;
      tagEl.textContent = entry.tag;

      const timeEl = document.createElement('span');
      timeEl.className = 'pocket-nb-time';
      timeEl.textContent = entry.timestamp;

      top.appendChild(tagEl);
      top.appendChild(timeEl);

      const entryTitle = document.createElement('h4');
      entryTitle.className = 'pocket-nb-entry-title';
      entryTitle.textContent = entry.title;

      const bodyEl = document.createElement('p');
      bodyEl.className = `pocket-nb-entry-body${entry.auraStrike ? ' is-struck' : ''}`;
      bodyEl.textContent = entry.body;

      card.appendChild(top);
      card.appendChild(entryTitle);
      card.appendChild(bodyEl);

      if (entry.auraNote) {
        const rasura = document.createElement('div');
        rasura.className = 'pocket-aura-rasura';
        rasura.textContent = entry.auraNote;
        card.appendChild(rasura);
      }

      pages.appendChild(card);
    }
  };

  renderContent();
  return root;
}

export const renderNotebookModalContent = renderNotebookModal;
