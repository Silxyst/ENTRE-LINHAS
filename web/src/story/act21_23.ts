import type {
  ChoiceOption,
  GameState,
  Gender,
  HotspotItem,
  RomancePartnerId,
  StoryNode,
} from '../types';
import { resolveAct4Partner } from './act4';

export const CAP21_START_NODE_ID = 'a21_01_glass_morning';
export const CAP22_START_NODE_ID = 'a22_01_college_closure';
export const CAP23_START_NODE_ID = 'a23_01_home_boxes';

function resolvePartner(state: GameState): RomancePartnerId {
  return (
    state.romance?.activePartner ??
    state.romance?.brokenWith ??
    resolveAct4Partner(state)
  );
}

const PARTNER_LABELS: Record<
  RomancePartnerId,
  { bare: string; withArticle: string }
> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas' },
};

const SECONDARY_PARTNER_MAP: Record<RomancePartnerId, RomancePartnerId> = {
  olivia: 'maya',
  maya: 'lucas',
  ethan: 'olivia',
  lucas: 'maya',
};

function resolveSecondary(state: GameState): RomancePartnerId {
  const primary = resolvePartner(state);
  if (state.romance?.affairPartner && state.romance.affairPartner !== primary) {
    return state.romance.affairPartner;
  }
  return SECONDARY_PARTNER_MAP[primary];
}

function isRomanceFractured(state: GameState): boolean {
  if (state.flags.romance_perdoado || state.romance?.forgivenAfterBetrayal) {
    return false;
  }
  return Boolean(
    state.flags.romance_terminou ||
      state.flags.romance_traiu ||
      state.romance?.betrayed ||
      (!state.romance?.activePartner && state.romance?.brokenWith),
  );
}

function isActivelyDating(state: GameState): boolean {
  return Boolean(
    !isRomanceFractured(state) &&
      (state.romance?.activePartner || state.flags.romance_namorando),
  );
}

function getBodyWeightTier(state: GameState): 'grounded' | 'strained' | 'heavy' {
  const { isolation, resentment, selfNegation, disconnection } = state.aura;
  const total = isolation + resentment + selfNegation + disconnection;
  if (total <= 120) return 'grounded';
  if (total <= 210) return 'strained';
  return 'heavy';
}

const CAP21_BEDROOM_HOTSPOTS: HotspotItem[] = [
  {
    id: 'celular_cap21',
    label: 'Celular na escrivaninha',
    xPercent: 64,
    yPercent: 56,
    flagToSet: 'inspected_celular_cap21',
    description: (_g: Gender, state: GameState) => {
      const fractured = isRomanceFractured(state);
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      if (fractured) {
        return `A tela acende com 74% de bateria e o horário normal da manhã de sexta — nenhuma nota fantasma salva às quatro da madrugada, nenhum rascunho apagado no bloco de notas. Só o lembrete do último dia antes do recesso do College e a conversa silenciosa com ${partnerName} parada na última mensagem antiga.`;
      }
      return `A tela acende com 78% de bateria, sem nenhuma nota estranha salva de madrugada nem gravação fora de hora. Entre os avisos do College sobre o recesso de half-term, uma mensagem real de ${partnerName} enviada ontem à noite ainda está ali no topo: “descansa direito hoje. te vejo no portão amanhã”.`;
    },
  },
  {
    id: 'espelho_cap21',
    label: 'Espelho da parede',
    xPercent: 28,
    yPercent: 42,
    flagToSet: 'inspected_espelho_cap21',
    description: (_g: Gender, state: GameState) => {
      const tier = getBodyWeightTier(state);
      if (tier === 'grounded') {
        return 'O vidro devolve olheiras fundas da madrugada longa, mas o seu reflexo pisca, respira e inclina o rosto exatamente no mesmo tempo que você. Não há atraso, nem sombra alheia parada atrás do ombro — só a sua própria pele cansada finalmente inteira no lugar.';
      }
      if (tier === 'strained') {
        return 'O espelho devolve seu rosto pálido sob a luz branca da manhã. Por um instante você segura o ar esperando o vidro atrasar o gesto como antes, mas os olhos acompanham o seu movimento sem desviar — cansados, porém seus.';
      }
      return 'O vidro devolve um rosto mais magro e tenso do que em setembro, com a linha dura no maxilar de quem passou semanas segurando a porta fechada. Ainda assim, quando você ergue a mão até o colarinho, o reflexo obedece no mesmo segundo sem hesitar.';
    },
  },
  {
    id: 'caderno_cap21',
    label: 'Caderno aberto',
    xPercent: 52,
    yPercent: 63,
    flagToSet: 'inspected_caderno_cap21',
    description: () =>
      'As páginas antigas ainda guardam rabiscos apressados e margens riscadas a caneta forte das semanas piores, mas a última folha aberta traz apenas a sua própria caligrafia em linha firme: horários das duas últimas aulas de sexta e um lembrete simples de esvaziar o armário antes do recesso.',
  },
];

const CAP21_BREATH_CHOICES: ChoiceOption[] = [
  {
    id: 'a21_ground_body',
    text: () =>
      'Apoiar os dois pés no chão frio, lavar o rosto devagar e aceitar que sobreviveu à noite sem precisar fingir perfeição.',
    nextNodeId: 'a21_04a_grounded_step',
    flagToSet: 'a21_ancorou_manha',
    auraDelta: { isolation: -3, selfNegation: -3 },
    decisionId: 'dec_a21_manha_vidro',
    auditNote:
      'Na manhã seguinte à crise do corredor do sonho, você escolheu ancorar o corpo no presente em vez de vestir outra máscara rígida.',
  },
  {
    id: 'a21_armour_up',
    text: () =>
      'Fechar o zíper do casaco até o queixo, engolir o cansaço e prometer que ninguém vai notar nada hoje.',
    nextNodeId: 'a21_04b_armored_step',
    flagToSet: 'a21_armadura_fria',
    isNegativeOption: true,
    auraDelta: { isolation: 3, selfNegation: 3, disconnection: 2 },
    decisionId: 'dec_a21_manha_vidro',
    auditNote:
      'Depois da madrugada pesada, você ergueu a armadura de silêncio antes mesmo de descer a escada.',
  },
];

const CAP21_FAMILY_CHOICES: ChoiceOption[] = [
  {
    id: 'a21_talk_family_morning',
    text: (g: Gender) =>
      `“${g === 'fem' ? 'Obrigada' : 'Obrigado'} pelo chá, mãe. Hoje é o último dia antes do recesso — à noite eu chego cedo pra gente conversar direito.”`,
    nextNodeId: 'a21_06_threshold_exit',
    flagToSet: 'a21_aceitou_cha',
    relationShift: {
      from: 'protagonist',
      to: 'mother',
      proximity: 'familiar',
      trust: 'familiar',
    },
    auraDelta: { disconnection: -3, isolation: -2 },
    decisionId: 'dec_a21_sala_manha',
    auditNote:
      'Na sala de manhã, você aceitou o cuidado da sua mãe e deixou aberta a volta para casa à noite.',
  },
  {
    id: 'a21_slip_out_morning',
    text: (g: Gender) =>
      `“Tô meio ${g === 'fem' ? 'atrasada' : 'atrasado'} pro primeiro horário no College. A gente se vê de noite.”`,
    nextNodeId: 'a21_06_threshold_exit',
    flagToSet: 'a21_saiu_rapido',
    isNegativeOption: true,
    auraDelta: { disconnection: 3, isolation: 2 },
    decisionId: 'dec_a21_sala_manha',
    auditNote:
      'Você evitou demorar na sala e saiu depressa pela porta da frente para escapar de perguntas.',
  },
];

const CAP22_CORRIDOR_HOTSPOTS: HotspotItem[] = [
  {
    id: 'armario_half_term',
    label: 'Seu armário esvaziado',
    xPercent: 72,
    yPercent: 52,
    flagToSet: 'inspected_armario_half_term',
    description: () =>
      'Você gira o cadeado e recolhe os últimos dois livros didáticos de História e Literatura para dentro da mochila. A prateleira de metal cinza fica limpa pela primeira vez desde setembro — nenhum bilhete escondido, nenhuma folha dobrada fora do lugar.',
  },
  {
    id: 'quadro_avisos_cap22',
    label: 'Mural de fim de período',
    xPercent: 32,
    yPercent: 44,
    flagToSet: 'inspected_quadro_avisos_cap22',
    description: () =>
      'Um cartaz azul da coordenação anuncia o recesso de half-term a partir das quatro da tarde de hoje e deseja boa pausa de primavera aos alunos do Westbridge Sixth Form College. A lista de leituras para junho está presa ao lado com tachinhas retas.',
  },
];

const CAP22_FRIENDS_CHOICES: ChoiceOption[] = [
  {
    id: 'a22_friends_open',
    text: () =>
      '“Tô precisando desse respiro em casa, sério. Se vocês animarem um café na High Street semana que vem, me mandam mensagem.”',
    nextNodeId: 'a22_04_friends_reply',
    flagToSet: 'a22_fechamento_aberto',
    relationShift: {
      from: 'protagonist',
      to: 'chloe',
      proximity: 'familiar',
      trust: 'familiar',
    },
    auraDelta: { isolation: -3, disconnection: -2 },
    decisionId: 'dec_a22_chloe_noah',
    auditNote:
      'No último dia antes do recesso no College, você fechou o período em paz com Chloe e Noah e deixou a porta aberta para o half-term.',
  },
  {
    id: 'a22_friends_distant',
    text: () =>
      '“Só quero dormir uns dias seguidos e botar a casa em ordem. Bom recesso pra vocês dois.”',
    nextNodeId: 'a22_04_friends_reply',
    flagToSet: 'a22_fechamento_curto',
    isNegativeOption: true,
    auraDelta: { isolation: 2, disconnection: 2 },
    decisionId: 'dec_a22_chloe_noah',
    auditNote:
      'Você deu um fechamento educado, porém curto, com Chloe e Noah antes de deixar o corredor do College.',
  },
];

const CAP22_PARTNER_CHOICES: ChoiceOption[] = [
  {
    id: 'a22_partner_commit',
    text: () =>
      '“Essas semanas quase me partiram no meio, mas eu não quero atravessar o recesso me escondendo de você. Quero continuar aqui de verdade.”',
    condition: (state: GameState) => isActivelyDating(state),
    nextNodeId: 'a22_06a_partner_held',
    flagToSet: 'a22_conversa_decisiva_aberta',
    auraDelta: { isolation: -5, disconnection: -4, resentment: -2 },
    decisionId: 'dec_a22_conversa_parceiro',
    auditNote:
      'Sob a última chuva de sexta no College, você escolheu manter presença e honestidade na conversa decisiva antes do recesso.',
  },
  {
    id: 'a22_partner_space',
    text: () =>
      '“Eu preciso de alguns dias só meus nessa pausa pra assentar a cabeça em casa antes de prometer qualquer coisa maior.”',
    condition: (state: GameState) => isActivelyDating(state),
    nextNodeId: 'a22_06b_partner_distance',
    flagToSet: 'a22_conversa_decisiva_espaco',
    isNegativeOption: true,
    auraDelta: { isolation: 3, disconnection: 4 },
    decisionId: 'dec_a22_conversa_parceiro',
    auditNote:
      'Na saída do College, você pediu distância durante o recesso e adiou o passo decisivo.',
  },
  {
    id: 'a22_friend_stay_close',
    text: () =>
      '“Valeu mesmo por não soltar a minha mão nessas semanas. Me manda mensagem no recesso pra gente tomar um café sem pressa.”',
    condition: (state: GameState) =>
      !isActivelyDating(state) && !isRomanceFractured(state),
    nextNodeId: 'a22_06d_friend_warm',
    flagToSet: 'a22_conversa_decisiva_aberta',
    auraDelta: { isolation: -4, disconnection: -4, resentment: -2 },
    decisionId: 'dec_a22_conversa_parceiro',
    auditNote:
      'Na saída do College antes do recesso, você aceitou a presença sincera de quem esteve por perto como amizade real.',
  },
  {
    id: 'a22_friend_need_rest',
    text: (g: Gender) =>
      `“${g === 'fem' ? 'Obrigada' : 'Obrigado'} por perguntar. Acho que preciso de uns dias mais ${
        g === 'fem' ? 'quieta' : 'quieto'
      } em casa nessa pausa pra pôr a cabeça no lugar, mas a gente se fala.”`,
    condition: (state: GameState) =>
      !isActivelyDating(state) && !isRomanceFractured(state),
    nextNodeId: 'a22_06e_friend_quiet',
    flagToSet: 'a22_conversa_decisiva_espaco',
    auraDelta: { isolation: 1, disconnection: 2 },
    decisionId: 'dec_a22_conversa_parceiro',
    auditNote:
      'Com calma e respeito, você agradeceu a amizade na saída do College e pediu alguns dias de descanso antes de combinar algo.',
  },
  {
    id: 'a22_painful_nod',
    text: () =>
      'Sustentar o olhar por um segundo inteiro sob a chuva e dar apenas um aceno curto e doloroso antes de seguir para o portão.',
    condition: (state: GameState) => isRomanceFractured(state),
    nextNodeId: 'a22_06c_painful_nod',
    flagToSet: 'a22_aceno_final_doloroso',
    auraDelta: { disconnection: 3, selfNegation: -1 },
    decisionId: 'dec_a22_conversa_parceiro',
    auditNote:
      'Diante do vínculo quebrado na chuva do College, você aceitou o limite e partiu com um aceno contido.',
  },
  {
    id: 'a22_try_brief_apology',
    text: () =>
      '“Eu sinto muito pelo que quebrei entre a gente. Só queria que você soubesse disso antes das férias.”',
    condition: (state: GameState) => isRomanceFractured(state),
    nextNodeId: 'a22_06c_painful_nod',
    flagToSet: 'a22_desculpa_na_chuva',
    auraDelta: { disconnection: 1, isolation: -1 },
    decisionId: 'dec_a22_conversa_parceiro',
    auditNote:
      'Mesmo sabendo que a ferida não fechava em cinco minutos, você disse o pedido de desculpas em voz alta antes de sair pelo portão.',
  },
];

const CAP23_LIVING_ROOM_HOTSPOTS: HotspotItem[] = [
  {
    id: 'caixas_abertas_cap23',
    label: 'Caixas abertas junto à estante',
    xPercent: 26,
    yPercent: 64,
    flagToSet: 'inspected_caixas_abertas_cap23',
    description: (_g: Gender, state: GameState) => {
      const helenaNote = state.flags.grief_supported_family
        ? ' No centro da prateleira mais alta, o porta-retratos da Vó Helena finalmente repousa limpo ao lado da caneca azul antiga — um lugar inteiro que vocês arrumaram juntos depois daquela madrugada.'
        : state.flags.grief_vo_helena
          ? ' Em um canto discreto da prateleira mais alta, o porta-retratos antigo da Vó Helena já saiu do papelão e agora olha para a sala em silêncio.'
          : '';
      return `As abas de papelão finalmente foram cortadas e dobradas ao pé da estante. Álbuns antigos, canecas de cerâmica, livros gastos de capa dura e um porta-retratos de viagem agora ocupam as prateleiras de verdade, como se a casa inteira tivesse parado de viver em malas provisórias.${helenaNote}`;
    },
  },
  {
    id: 'mesa_jantar_cap23',
    label: 'Mesa posta para quatro',
    xPercent: 54,
    yPercent: 60,
    flagToSet: 'inspected_mesa_jantar_cap23',
    description: () =>
      'Quatro pratos fundos ainda mornos, pão cortado na tábua e nenhum celular virado para baixo escondendo notificação. A luz amarela do abajur encosta nas paredes sem deixar canto escuro demais.',
  },
  {
    id: 'quadro_parede_cap23',
    label: 'Quadro inclinado na parede',
    xPercent: 74,
    yPercent: 34,
    flagToSet: 'inspected_quadro_parede_cap23',
    description: () =>
      'No centro da parede principal, o quadro da mudança continua pendurado no prego antigo — alguns graus torto para a esquerda, lembrando cada semana em que ninguém parou para acertar o nível juntos.',
  },
];

const CAP23_FRAME_CHOICES: ChoiceOption[] = [
  {
    id: 'a23_straighten_frame_choice',
    text: () =>
      '“Vamos ajeitar agora.” Segurar a moldura junto com eles até o quadro alinhar reto na parede.',
    nextNodeId: 'a23_06a_frame_straight',
    flagToSet: 'a23_endireitou_quadro',
    relationShift: {
      from: 'protagonist',
      to: 'father',
      proximity: 'close',
      trust: 'familiar',
    },
    auraDelta: { disconnection: -12, isolation: -10 },
    decisionId: 'dec_a23_quadro_parede',
    auditNote:
      'Na noite em que as caixas finalmente foram abertas, você segurou o quadro junto com sua família e alinhou a moldura na parede.',
  },
  {
    id: 'a23_leave_crooked_choice',
    text: () =>
      '“Deixa assim mesmo.” Balançar a cabeça e deixar o quadro torto na parede como está.',
    nextNodeId: 'a23_06b_frame_crooked',
    flagToSet: 'a23_deixou_torto',
    isNegativeOption: true,
    auraDelta: { disconnection: 8 },
    decisionId: 'dec_a23_quadro_parede',
    auditNote:
      'Mesmo com a sala reunida, você preferiu deixar o quadro inclinado na parede como marca de distância.',
  },
];

export const ACT21_23_NODES: Record<string, StoryNode> = {
  // =========================================================================
  // CAPÍTULO 21 — MANHÃ DE VIDRO
  // =========================================================================
  a21_01_glass_morning: {
    id: 'a21_01_glass_morning',
    sceneId: 'scene_101_glass_morning',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 8 · Sexta, 07:10',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      const tier = getBodyWeightTier(state);

      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';

      if (tier === 'grounded') {
        return `Abro os olhos antes do alarme sem aquele tranco seco no peito. A luz clara de maio entra fina pela fresta da cortina e pousa no assoalho seco, onde não há marca nenhuma de passo nem janela destravada. Depois da crise no corredor do sonho, o corpo ainda parece feito de vidro fino — frágil ao menor toque, porém inteiro. Sinto os pés firmes no tapete quando sento na beira da cama e percebo que a respiração chega até o fundo dos pulmões sem engasgar.`;
      }
      if (tier === 'strained') {
        return `Acordo ${awakeAdj} devagar, com a luz pálida de sexta cortando o quarto em faixas frias como vidro. A crise do corredor do sonho ainda deixa uma ressaca surda atrás dos olhos e nos ombros rígidos, como se o corpo inteiro tivesse passado horas segurando uma porta fechada contra o vento. Mesmo assim, o quarto está imóvel e silencioso no mundo real — só o som distante da chuva fina batendo na calha lá fora.`;
      }
      return `Acordo ${awakeAdj} com os músculos das costas travados e um peso de chumbo nos tornozelos, como se tivesse carregado pedra pelo corredor do sonho até o amanhecer. A claridade branca que atravessa a janela parece vidro prestes a trincar. Fico ${seatedAdj} alguns segundos na beira do colchão esperando a tontura baixar e sentindo o próprio pulso lento demais nos dedos antes de conseguir levantar.`;
    },
    nextNodeId: 'a21_02_bedroom_objects',
  },

  a21_02_bedroom_objects: {
    id: 'a21_02_bedroom_objects',
    sceneId: 'scene_102_bedroom_objects',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 8 · Sexta, 07:18',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Antes de vestir o casaco para o último dia de aulas antes do recesso, você confere devagar os três pontos do quarto que mais falharam nas últimas semanas: o celular na escrivaninha, o espelho perto da porta e o caderno aberto junto à mochila.',
    hotspots: CAP21_BEDROOM_HOTSPOTS,
    nextNodeId: 'a21_02b_old_notebook_pages',
  },

  a21_02b_old_notebook_pages: {
    id: 'a21_02b_old_notebook_pages',
    sceneId: 'scene_102b_old_notebook_pages',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Escrivaninha',
    timeLabel: 'Semana 8 · Sexta, 07:21',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const tiredAdj = g === 'fem' ? 'sentada' : 'sentado';
      const tier = getBodyWeightTier(state);
      const contrastLine =
        tier === 'grounded'
          ? 'Os dedos passam pelas margens amassadas sem sentir aquele aperto antigo na garganta.'
          : 'A ponta dos dedos ainda reconhece a força com que eu apertava a caneta quando o sono não vinha.';

      return `Fico ${tiredAdj} um minuto a mais com o caderno aberto nos joelhos, folheando para trás até a primeira semana de setembro. Lá estão o mapa rabiscado das linhas de ônibus, um horário de trem riscado duas vezes e as anotações curtas demais das noites em que eu só escrevia para não perder o fio da hora. ${contrastLine} Na folha de hoje não existe nenhuma frase em código — só a lista simples de sexta-feira antes do recesso e meu próprio nome escrito sem pressa no canto superior.`;
    },
    nextNodeId: 'a21_03_mirror_breath',
  },

  a21_03_mirror_breath: {
    id: 'a21_03_mirror_breath',
    sceneId: 'scene_103_mirror_breath',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 8 · Sexta, 07:25',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const intactAdj = g === 'fem' ? 'inteira' : 'inteiro';
      const tier = getBodyWeightTier(state);
      const toneNote =
        tier === 'grounded'
          ? 'Você acha mesmo que uma manhã quieta apaga o rastro de tudo que tentou esconder?'
          : 'Olha pro peso nesses ombros antes de girar a maçaneta.';
      return `${toneNote} Lá embaixo tem família olhando sua cara; no College tem gente esperando você parecer ${intactAdj} até às quatro da tarde. Mais fácil trancar o maxilar agora e atravessar o dia sem dar brecha nenhuma.`;
    },
    choices: CAP21_BREATH_CHOICES,
  },

  a21_04a_grounded_step: {
    id: 'a21_04a_grounded_step',
    sceneId: 'scene_104a_grounded_step',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 8 · Sexta, 07:28',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Jogo água fria no rosto no banheiro do corredor e volto para pegar a mochila sem pressa falsa. Os ombros ainda pesam, mas o chão de madeira sob os tênis parece firme de verdade. Não preciso inventar energia que não tenho para merecer atravessar essa sexta-feira.',
    nextNodeId: 'a21_04c_stairs_landing',
  },

  a21_04b_armored_step: {
    id: 'a21_04b_armored_step',
    sceneId: 'scene_104b_armored_step',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 8 · Sexta, 07:28',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Puxo o zíper até o queixo, confiro se a expressão no espelho está lisa o suficiente e apago a luz do quarto num clique seco. A armadura antiga sobe automático — fria, fechada e funcional o bastante para ninguém perguntar o que aconteceu durante a noite.',
    nextNodeId: 'a21_04c_stairs_landing',
  },

  a21_04c_stairs_landing: {
    id: 'a21_04c_stairs_landing',
    sceneId: 'scene_104c_stairs_landing',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Escada',
    timeLabel: 'Semana 8 · Sexta, 07:33',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Corredor da Escada',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const anchored = Boolean(state.flags.a21_ancorou_manha);
      const stepFeel = anchored
        ? 'Você desce degrau por degrau sentindo a madeira fria do corrimão sob a palma aberta, sem contar os passos nem prender a respiração no patamar.'
        : 'Você desce com a alça da mochila apertada contra o peito, conferindo o próprio rosto na sombra da janela do patamar antes de entrar no campo de visão da cozinha.';

      return `${stepFeel} Lá embaixo, a chaleira elétrica dá um estalo seco quando ferve e se apaga em seguida. O som comum da louça na pia e da chuva fina no vidro da cozinha parece pequeno e quase frágil perto da noite inteira que acabou às quatro da madrugada.`;
    },
    nextNodeId: 'a21_04d_kitchen_tea',
  },

  a21_04d_kitchen_tea: {
    id: 'a21_04d_kitchen_tea',
    sceneId: 'scene_104d_kitchen_tea',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Semana 8 · Sexta, 07:38',
    period: 'morning',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'protagonist', active: false },
    text: () =>
      'Na cozinha estreita, sua mãe não faz interrogatório nenhum: apenas pressiona o saquinho de chá preto contra a borda da caneca funda, despeja um fio curto de leite e desliza a porcelana quente pela bancada até encostar nos seus dedos gelados. “Toma devagar antes que esfrie”, ela diz baixo, virando para a torradeira para te dar espaço. O primeiro gole amargo e morno desce pelo peito devagar, devolvendo cor e peso real ao estômago vazio.',
    nextNodeId: 'a21_05_living_room_morning',
  },

  a21_05_living_room_morning: {
    id: 'a21_05_living_room_morning',
    sceneId: 'scene_105_living_room_morning',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 07:42',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'sister', active: false },
    text: (g: Gender, state: GameState) => {
      const sisterClose = Boolean(state.flags.a7_admitiu_irma);
      const sisterDetail = sisterClose
        ? 'Sua irmã levanta os olhos da torrada e troca um olhar curto e vigilante contigo, sem alarde, como quem checa se você realmente dormiu em casa.'
        : 'Sua irmã mexe a colher devagar na tigela perto das caixas empilhadas, observando você descer os degraus em silêncio.';

      return `Na sala ainda iluminada pela claridade cinzenta da manhã, o cheiro de chá preto quente mistura com papelão antigo. ${sisterDetail} Sua mãe pousa uma caneca fumegante na beirada da mesa antes de você alcançar a porta. “Dormiu melhor hoje, ${
        g === 'fem' ? 'filha' : 'filho'
      }? Teu pai prometeu sair mais cedo do trabalho hoje pra gente terminar de abrir o resto dessas caixas antes do fim de semana.”`;
    },
    choices: CAP21_FAMILY_CHOICES,
  },

  a21_06_threshold_exit: {
    id: 'a21_06_threshold_exit',
    sceneId: 'scene_106_threshold_exit',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 07:48',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'sister', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.a21_aceitou_cha) {
        return 'O calor da caneca fica nas palmas das suas mãos por dois minutos inteiros enquanto sua mãe assente aliviada. Na hora em que você ajeita a mochila, sua irmã fecha o caderno e solta baixo perto da porta: “Não some depois da última aula hoje, tá? Todo mundo vai estar aqui às oito.”';
      }
      return 'Sua mãe suspira baixo, sem tentar te segurar pelo braço, e apenas acompanha seus passos com o olhar preocupado até a entrada. Perto da cadeira, sua irmã cruza os braços e murmura seca o bastante para só você ouvir: “Tenta pelo menos aparecer pra jantar hoje. A sala inteira vai estar aberta.”';
    },
    nextNodeId: 'a21_06b_porch_air',
  },

  a21_06b_porch_air: {
    id: 'a21_06b_porch_air',
    sceneId: 'scene_106b_porch_air',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Casa em Westbridge · Calçada da Frente',
    timeLabel: 'Semana 8 · Sexta, 07:51',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const anchored = Boolean(state.flags.a21_ancorou_manha);
      const coatBeat = anchored
        ? 'Paro um segundo no degrau da varanda para enrolar o cachecol com calma e sentir o cheiro limpo de terra molhada entrar nos pulmões.'
        : 'Puxo o colarinho bem junto do pescoço e dou a volta rápido no portão baixo de tijolos antes que alguém abra a cortina da sala.';

      return `Quando destranco o trinco e saio pela porta da frente, o ar fresco da primavera bate limpo contra o rosto cansado. ${coatBeat} Pingos espaçados escorrem da calha metálica para a grama curta do jardim da frente, marcando um tempo comum de manhã útil em Westbridge.`;
    },
    nextNodeId: 'a21_06c_high_street_autumn',
  },

  a21_06c_high_street_autumn: {
    id: 'a21_06c_high_street_autumn',
    sceneId: 'scene_106c_high_street_autumn',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 8 · Sexta, 07:55',
    period: 'morning',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Manhã de Primavera',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Ao dobrar a esquina para a High Street, a cidade parece inteiramente acordada num ritmo que não lembra em nada a rua deserta das quatro da manhã. Pétalas caídas de primavera e folhas úmidas estão coladas ao meio-fio brilhante; as portas de ferro da padaria sobem com barulho de corrente soltando cheiro quente de pão assado, e um ônibus vermelho passa devagar espirrando água fina da sarjeta contra os postes escuros.',
    nextNodeId: 'a21_06d_high_street_crosswalk',
  },

  a21_06d_high_street_crosswalk: {
    id: 'a21_06d_high_street_crosswalk',
    sceneId: 'scene_106d_high_street_crosswalk',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Faixa do Corner Coffee',
    timeLabel: 'Semana 8 · Sexta, 07:59',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const hadTea = Boolean(state.flags.a21_aceitou_cha);
      const bodyNote = hadTea
        ? 'O calor discreto do chá ainda segura minhas mãos firmes dentro dos bolsos enquanto espero o sinal verde para atravessar.'
        : 'O vento fino atravessa a costura do casaco e me lembra que saí rápido demais da cozinha, só com o peso frio da pressa no estômago.';

      const arthurNote = state.flags.grief_arthur_honored
        ? 'As luzes atrás do vidro continuam apagadas e as grades descidas à meia altura pelo luto de Arthur, mas os maços de flores brancas já dividem o degrau com novos bilhetes de vizinhos — e saber que deixei o luto sair em voz alta em vez de trancá-lo no peito impede o nó de fechar de vez.'
        : state.flags.grief_arthur
          ? 'As luzes atrás da vitrine estão completamente apagadas pelo luto de Arthur, com as grades abaixadas até a metade, o aviso da família colado no vidro e os maços de flores brancas úmidas no degrau. O aperto que eu engoli calado na noite passada volta inteiro ao ver a esquina fechada.'
          : 'As luzes atrás da vitrine estão apagadas, com as grades abaixadas até a metade, o aviso de luto por Arthur colado no vidro e os maços de flores brancas úmidas no degrau.';

      return `Paro na faixa diante do Corner Coffee, onde o cheiro antigo de café moído deu lugar ao silêncio frio da rua molhada. ${arthurNote} Ainda assim, olhar para a madeira fechada da porta sob a garoa confirma que não há corredor nenhum escondido atrás do vidro — apenas a esquina real de Westbridge. ${bodyNote}`;
    },
    nextNodeId: 'a21_07_glass_morning_end',
  },

  a21_07_glass_morning_end: {
    id: 'a21_07_glass_morning_end',
    sceneId: 'scene_107_glass_morning_end',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Subida do College',
    timeLabel: 'Semana 8 · Sexta, 08:03',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const grounded = Boolean(state.flags.a21_ancorou_manha);
      if (grounded) {
        return 'Atravesso a rua junto com outros dois uniformes escuros e sigo pela calçada molhada da High Street em direção à subida da escola. O mundo ainda parece fino como vidro recém-posto na janela, mas meus pés estão firmes no chão de Westbridge enquanto encaro o último dia antes do recesso no College.';
      }
      return 'Atravesso a faixa de cabeça baixa com as mãos fundo nos bolsos do casaco fechado. A manhã inteira parece de vidro fino prestes a riscar — só preciso atravessar a High Street sem quebrar o ritmo até o sinal do último horário no College.';
    },
    endOfChapter: 21,
  },

  // =========================================================================
  // CAPÍTULO 22 — ÚLTIMA CHUVA NO COLLEGE
  // =========================================================================
  a22_01_college_closure: {
    id: 'a22_01_college_closure',
    sceneId: 'scene_108_college_closure',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Entrada',
    timeLabel: 'Semana 8 · Sexta, 10:15',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Uma chuva mansa e contínua lava os tijolos antigos do Westbridge Sixth Form College durante toda a manhã. Nos corredores e sob as marquises do pátio, o clima é de fim de ciclo: gente recolhendo trabalhos corrigidos, mochilas estufadas de livros devolvidos e conversas rápidas sobre viagens de trem para o recesso de half-term. Pela primeira vez em muitas semanas, o prédio não parece um labirinto — apenas uma escola se preparando para fechar as portas por sete dias.',
    nextNodeId: 'a22_01b_last_seminar',
  },

  a22_01b_last_seminar: {
    id: 'a22_01b_last_seminar',
    sceneId: 'scene_108b_last_seminar',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Sala de História',
    timeLabel: 'Semana 8 · Sexta, 11:50',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Sala de Aula · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Na última aula da manhã, as vidraças altas embaçam por dentro enquanto o professor recolhe os fichamentos finais em silêncio e anota no quadro as leituras de revisão para junho. Ninguém tenta render discussão longa nos últimos dez minutos: cadeiras arrastam baixo no taco, estojos fecham com som de zíper e, quando o sinal do meio-dia toca, você recolhe sua folha grampeada com a sensação estranha e honesta de ter conseguido atravessar quase um ano inteiro até a linha de chegada.',
    nextNodeId: 'a22_02_corridor_lockers',
  },

  a22_02_corridor_lockers: {
    id: 'a22_02_corridor_lockers',
    sceneId: 'scene_109_corridor_lockers',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 8 · Sexta, 12:30',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No intervalo antes da última aula da tarde, o corredor do bloco B esvazia aos poucos enquanto as portas de metal batem em sequência. Você para diante do seu armário e do mural de cortiça para encerrar a semana de vez.',
    hotspots: CAP22_CORRIDOR_HOTSPOTS,
    nextNodeId: 'a22_02b_chloe_individual',
  },

  a22_02b_chloe_individual: {
    id: 'a22_02b_chloe_individual',
    sceneId: 'scene_109b_chloe_individual',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Westbridge · Biblioteca',
    timeLabel: 'Semana 8 · Sexta, 12:35',
    period: 'school',
    atmosphere: 'warm-morning',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    text: (g: Gender, state: GameState) => {
      const wholeAdj = g === 'fem' ? 'inteira' : 'inteiro';
      const honestBackThen = Boolean(
        state.flags.a6_admitiu_chloe ||
          state.flags.a7_honesto_amigos ||
          state.flags.a6_abriu_corredor ||
          state.flags.a6_olivia_abriu,
      );
      const personalNote = honestBackThen
        ? `“Eu lembro daquela tarde em que você parou de fingir que tava tudo bem na frente da gente. Fico muito feliz de te ver fechando esse semestre ${wholeAdj} hoje... digo, com cara de quem ainda tá aqui.”`
        : '“Sei que você andou carregando um monte de coisa em silêncio desde setembro, mesmo quando não dava abertura pra perguntar. Só queria que você soubesse que a gente percebeu o esforço.”';

      return `Na mesa silenciosa da biblioteca de Westbridge, Chloe aparece trazendo duas folhas impressas dobradas e a caneta marca-texto que tinha pegado emprestada na semana passada. Ela apoia os cotovelos na madeira gasta entre as estantes altas, sem pressa, e devolve a caneta na sua mão antes de olhar direito pro seu rosto. ${personalNote} Ela solta um sorriso pequeno e quente, sem tentar invadir mais do que você quer contar.`;
    },
    nextNodeId: 'a22_02c_noah_individual',
  },

  a22_02c_noah_individual: {
    id: 'a22_02c_noah_individual',
    sceneId: 'scene_109c_noah_individual',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 8 · Sexta, 12:39',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'noah',
    speakerDisplay: () => 'Noah',
    leftChar: { id: 'chloe', active: false },
    rightChar: { id: 'noah', active: true },
    text: () =>
      'Quando vocês cruzam a saída da biblioteca de volta para o corredor, Noah sobe do patamar da escada enrolando o cachecol cinza e segura o guarda-chuva pingando longe dos cadernos de vocês. “Sobreviveu à pilha de Literatura também?”, ele pergunta com aquele jeito calmo de quem mede o ambiente antes de falar sério. Ele bate de leve com a ponta da pasta no seu ombro e baixa um tom da voz: “No começo do semestre achei que você ia passar o ano inteiro correndo de todo mundo pelos cantos. Que bom que não correu. Westbridge fica bem menos chato quando você aparece de verdade.”',
    nextNodeId: 'a22_02d_clara_sendoff',
  },

  a22_02d_clara_sendoff: {
    id: 'a22_02d_clara_sendoff',
    sceneId: 'scene_109d_clara_sendoff',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 8 · Sexta, 12:41',
    period: 'school',
    atmosphere: 'autumn-college',
    audioCue: 'warmth',
    speaker: 'clara',
    speakerDisplay: () => 'Profa. Clara',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'clara', active: true },
    text: () =>
      'Perto da saída da ala de Humanas, a Profa. Clara fecha a porta da sala de tutoria com as chaves na mão e para por um instante ao reconhecer você no corredor. O sorriso dela é calmo, sem aquela pressa automática de fim de período.\n\n“Bom descanso no half-term. Você chegou em Westbridge carregando quase um ano inteiro de mudança nas costas e ainda assim deu conta de aparecer até aqui. Aproveita essa pausa de primavera longe do College pra descansar de verdade — quando junho começar, a gente retoma no seu passo.”',
    nextNodeId: 'a22_03_chloe_noah_closure',
  },

  a22_03_chloe_noah_closure: {
    id: 'a22_03_chloe_noah_closure',
    sceneId: 'scene_110_chloe_noah_closure',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 8 · Sexta, 12:42',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: () =>
      'Chloe encosta a pasta grossa no ombro com um suspiro de alívio enquanto Noah fecha o zíper da mochila ao lado dela. “Pronto — última entrega de História despachada antes do half-term”, ela diz, sorrindo com leveza genuína antes de olhar para você sem nenhuma desconfiança no meio. “Você aguentou firme essa reta final pesada. Tem algum plano pro recesso ou vai só hibernar longe do College?”',
    choices: CAP22_FRIENDS_CHOICES,
  },

  a22_04_friends_reply: {
    id: 'a22_04_friends_reply',
    sceneId: 'scene_111_friends_reply',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 8 · Sexta, 12:45',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'noah',
    speakerDisplay: () => 'Noah',
    leftChar: { id: 'chloe', active: false },
    rightChar: { id: 'noah', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.a22_fechamento_aberto) {
        return 'Noah solta um sorriso tranquilo e bate de leve com o nó dos dedos na porta do armário fechado. “Fechado. Quarta-feira à tarde a gente manda mensagem no grupo pro café — sem falar uma palavra sobre redação.” Chloe acena para você com carinho simples antes de os dois descerem a escada rumo ao portão, deixando o corredor leve pela primeira vez desde setembro.';
      }
      return 'Noah concorda com um aceno sereno, sem forçar intimidade além do que você pediu. “Justo. Às vezes a melhor parte do recesso é justamente não ver a cara de ninguém do College por uns dias”, ele comenta de bom humor, enquanto Chloe deseja boa semana de descanso e segue com ele em direção à saída.';
    },
    nextNodeId: 'a22_04b_secondary_friend_closure',
  },

  a22_04b_secondary_friend_closure: {
    id: 'a22_04b_secondary_friend_closure',
    sceneId: 'scene_111b_secondary_friend_closure',
    background: 'bg_art_studio_maya.png',
    locationLabel: 'Westbridge · Ateliê de Artes',
    timeLabel: 'Semana 8 · Sexta, 14:40',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Ateliê de Artes · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_LABELS[secondary].bare;
      const secFem = secondary === 'olivia' || secondary === 'maya';
      const secHonest = secFem ? 'honesta' : 'honesto';
      const secSincere = secFem ? 'sincera' : 'sincero';
      const secThanks = secFem ? 'Obrigada' : 'Obrigado';
      const hadAffair = Boolean(
        state.romance?.affairPartner === secondary ||
          state.flags.a11_beijo_secreto ||
          state.flags.romance_traiu ||
          state.romance?.betrayed,
      );
      const flirtedOrHid = Boolean(
        state.flags.a9_silenciou_celular ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );
      const spaceContext =
        secondary === 'maya'
          ? 'no ateliê de artes quase vazio, recolhendo os últimos pincéis e papéis de contato antes de fechar as janelas para a chuva'
          : secondary === 'olivia'
            ? 'encostada perto dos cavaletes do ateliê de artes com o caderno de esboços fechado contra o casaco, ouvindo a chuva bater no vidro alto'
            : 'na sala quieta do ateliê de artes no fim do bloco, esperando a chuva diminuir junto às mesas cheias de tinta seca';

      if (hadAffair) {
        return `Depois da última troca de salas da tarde, você encontra ${secondaryName} ${spaceContext}. O ar entre vocês dois carrega o peso nítido do que atravessou a linha nas últimas semanas — nenhuma brincadeira fácil tenta disfarçar o estrago. “Eu só queria acertar a despedida antes do recesso”, ${secondaryName} diz baixo e ${secHonest}, sem tocar no seu braço. “A gente fez bagunça demais tentando achar ar onde não cabia. Espero que você consiga respirar de verdade em casa agora.”`;
      }
      if (flirtedOrHid) {
        return `Antes do último sinal, você encontra ${secondaryName} ${spaceContext}. Há uma calma cuidadosa na voz, como quem escolheu recolher qualquer expectativa fora de hora sem guardar rancor. “Queria desejar bom half-term olho no olho mesmo”, ${secondaryName} fala com um meio sorriso sincero. “Sem café escondido nem celular virado pra baixo hoje — só cuida direito de você nessa pausa.”`;
      }
      return `Na saída do bloco de artes, você encontra ${secondaryName} ${spaceContext}. Vocês param por dois minutos tranquilos entre as telas e mesas enquanto o último grupo de alunos corre para os ônibus da tarde lá embaixo. “Sobrevivemos até sexta sem explodir o College”, ${secondaryName} brinca de leve antes de ficar mais ${secSincere}. “${secThanks} por ter sido presença boa por aqui nas semanas que pesaram mais. Bom descanso lá em casa, tá?”`;
    },
    nextNodeId: 'a22_04c_secondary_friend_parting',
  },

  a22_04c_secondary_friend_parting: {
    id: 'a22_04c_secondary_friend_parting',
    sceneId: 'scene_111c_secondary_friend_parting',
    background: 'bg_art_studio_maya.png',
    locationLabel: 'Westbridge · Ateliê de Artes',
    timeLabel: 'Semana 8 · Sexta, 14:48',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondaryName = PARTNER_LABELS[resolveSecondary(state)].bare;
      const thanksWord = g === 'fem' ? 'Obrigada' : 'Obrigado';
      const hadAffair = Boolean(
        state.romance?.affairPartner ||
          state.flags.a11_beijo_secreto ||
          state.flags.romance_traiu ||
          state.romance?.betrayed,
      );

      if (hadAffair) {
        return `Assinto devagar, sem tentar inventar uma leveza que não existe entre nós. “Bom descanso pra você também, ${secondaryName}. ${thanksWord} por falar reto comigo agora.” Quando ${secondaryName} vira para a porta do ateliê em direção ao portão dos fundos debaixo do guarda-chuva escuro, fica a sensação dura — porém limpa — de uma página fechada sem mentira nova por cima.`;
      }
      return `Devolvo o aceno com um sorriso cansado e honesto. “Valeu por tudo nessa reta final, ${secondaryName}. Aproveita a folga do College.” Enquanto desço os degraus do bloco de artes rumo ao pátio aberto, sinto a tarde inteira mais quieta para enfrentar a última conversa que falta lá fora.`;
    },
    nextNodeId: 'a22_05_partner_courtyard',
  },

  a22_05_partner_courtyard: {
    id: 'a22_05_partner_courtyard',
    sceneId: 'scene_112_partner_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 8 · Sexta, 15:35',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const fractured = isRomanceFractured(state);
      const dating = isActivelyDating(state);
      const forgiven = Boolean(
        state.flags.a19_perdao_conquistado ||
          state.flags.romance_perdoado ||
          state.romance?.forgivenAfterBetrayal,
      );

      if (fractured) {
        const detail = state.flags.romance_traiu || state.romance?.betrayed
          ? 'a traição que abriu um corte limpo no meio da confiança'
          : 'o término que ainda pesa entre vocês dois desde os últimos dias';

        if (partner === 'olivia') {
          return `Quando o último sinal toca e o pátio quase esvazia sob a chuva fina, você encontra Olivia perto do abrigo de bicicletas, segurando a alça da bolsa com o guarda-chuva fechado. Ela levanta os olhos para você sem raiva ruidosa — apenas com a seriedade quieta de quem carrega ${detail}. “Achei que a gente fosse sair em horários diferentes hoje”, ela diz baixo sob o barulho da água na calha.`;
        }
        if (partner === 'maya') {
          return `Sob a marquise molhada perto do portão do College, Maya está encostada na pilastra esperando o fluxo de alunos diminuir antes de sair na chuva. Quando percebe você chegando, ela endireita os ombros sem desviar os olhos — lúcida diante de ${detail}. “Oi”, ela fala curto e sereno, sem teatro nenhum. “Último dia antes da pausa.”`;
        }
        if (partner === 'ethan') {
          return `Perto da grade de saída do College, Ethan para um segundo ajustando o capuz contra a garoa e encontra seu olhar no pátio quase vazio. Não há mais nenhuma piada pronta para amortecer ${detail}, só um silêncio honesto e cansado entre os dois. “Ei”, ele diz baixo, mantendo um passo inteiro de distância respeitosa. “Boa viagem de volta pra casa hoje.”`;
        }
        return `Junto ao muro de tijolo molhado na saída do College, Lucas segura a alça da mochila parado sob a garoa fina. Quando cruza seu olhar no pátio vazio, o peso de ${detail} aparece claro e sem máscara no rosto dele. “Não achei que a gente fosse se esbarrar antes do portão fechar”, ele murmura calmo, com a voz contida pela chuva.`;
      }

      if (!dating) {
        if (partner === 'olivia') {
          return 'Quando o sinal final libera o prédio e o pátio esvazia sob a chuva fina, Olivia espera você sob a marquise de tijolo com o caderno de esboços preso contra o casaco e o fone pendurado no pescoço. Assim que você se aproxima, ela dá um sorriso tranquilo de quem realmente prestou atenção nas últimas semanas. “Sobrevivemos até o half-term”, ela diz leve, ajustando a alça da bolsa. “Você parece um pouco mais no lugar hoje. Vai conseguir descansar em casa nessa pausa?”';
        }
        if (partner === 'maya') {
          return 'No pátio quase vazio sob a chuva da tarde, Maya está parada perto da escada do bloco principal protegendo a câmera debaixo do casaco. Ela vê você saindo pela porta dupla e caminha até parar ao seu lado sem formalidade nenhuma. “Finalmente acabou”, ela comenta com um sorriso cansado e sincero, batendo de leve o ombro no seu. “E aí, vai sumir dentro do quarto no recesso ou aceita um café decente quando a chuva der trégua?”';
        }
        if (partner === 'ethan') {
          return 'Quando o último sinal ecoa pelo pátio chuvoso, Ethan espera perto do portão de ferro com os ombros encostados na pedra molhada. Ele desencosta assim que te vê, tira uma mão do bolso e acena sem pressa, com aquela calma de amigo que não cobra discurso nenhum. “Última chuva do College antes das férias”, ele fala tranquilo. “Fica bem essa semana, tá? Se quiser andar pelo parque sem falar de nota nem de UCAS, só chamar.”';
        }
        return 'Perto da grade de saída do College, sob a chuva mansa de fim de tarde, Lucas espera você com a alça da mochila num ombro só e o olhar atento e sereno. Ele dá um passo para o lado para te dar espaço sob a marquise. “A semana finalmente fechou”, ele diz com um sorriso calmo, sem pressão nenhuma. “Promete que vai respirar de verdade nesses dias de folga? Se quiser companhia pra sair de casa, tô por aqui.”';
      }

      if (forgiven) {
        if (partner === 'olivia') {
          return 'Quando o sinal final libera o prédio e o pátio esvazia sob a chuva fina, Olivia espera você sob a marquise de tijolo com o fone pendurado no pescoço e o mesmo cuidado atento de quem ainda sente a costura da ponte. Ela dá um passo curto e toca os seus dedos devagar, sem pressa de apagar a cicatriz. “Sobrevivemos até o half-term”, ela diz baixo, com honestidade inteira. “E depois de tudo o que a gente escolheu não esconder... como fica agora nessa pausa?”';
        }
        if (partner === 'maya') {
          return 'No pátio quase vazio sob a chuva da tarde, Maya está parada perto da escada do bloco principal protegendo o caderno debaixo do casaco. Ela caminha até parar a meio passo de distância, sem máscara e com o peso franco da segunda chance nos olhos. “Finalmente acabou”, ela diz baixo com um meio sorriso cansado. “A marca não sumiu, mas eu continuo aqui. Como você quer segurar a gente nessa pausa?”';
        }
        if (partner === 'ethan') {
          return 'Quando o último sinal ecoa pelo pátio chuvoso, Ethan espera perto do portão de ferro com os ombros encostados na pedra molhada. Ele desencosta assim que te vê, tira as mãos dos bolsos e olha para você com aquela seriedade calma que ficou desde a ponte. “Última chuva do College antes da pausa”, ele fala baixo, encostando os dedos nos seus com cuidado real. “Não vou fingir que não doeu — mas tô aqui. Como a gente segue daqui pra frente?”';
        }
        return 'Perto da grade de saída do College, sob a chuva mansa de fim de tarde, Lucas espera você com a alça da mochila num ombro só e o olhar atento no seu rosto. Ele dá um passo para o abrigo da marquise e toca a sua mão com calma cuidadosa de quem escolheu recomeçar com verdade. “A semana fechou”, ele murmura firme e baixo. “Sem mentira nem atalho agora — o que você quer pra gente quando esse portão fechar?”';
      }

      if (partner === 'olivia') {
        return 'Quando o sinal final libera o prédio e o pátio esvazia sob a chuva fina, Olivia espera você sob a marquise de tijolo com o fone pendurado no pescoço e duas mangas puxadas até os nós dos dedos. Assim que você se aproxima, ela dá um passo curto e segura sua mão fria sem hesitar. “Sobrevivemos até o half-term”, ela diz baixo, olhando direto nos seus olhos como quem quer saber o que fica firme agora.';
      }
      if (partner === 'maya') {
        return 'No pátio quase vazio sob a chuva da tarde, Maya está parada perto da escada do bloco principal protegendo o caderno debaixo do casaco. Ela vê você saindo pela porta dupla e caminha até ficar a meio passo de distância, direta e inteira como sempre. “Finalmente acabou”, ela diz com um meio sorriso cansado, antes de ficar séria o bastante para perguntar sem rodeio: “E agora nessa pausa — como a gente fica?”';
      }
      if (partner === 'ethan') {
        return 'Quando o último sinal ecoa pelo pátio chuvoso, Ethan espera perto do portão de ferro com os dois ombros encostados na pedra molhada. Ele desencosta assim que te vê, tira as mãos dos bolsos e olha para você com aquela calma rara que só aparece quando não está escondendo nada. “Última chuva do College antes das férias”, ele fala baixo, segurando de leve o seu punho. “Fala sério comigo agora: como você quer levar a gente daqui pra frente?”';
      }
      return 'Perto da grade de saída do College, sob a chuva mansa de fim de tarde, Lucas espera você com a alça da mochila caída num ombro só e o olhar atento no seu rosto. Ele dá um passo perto para caberem os dois sob a aba da marquise e entrelaça os dedos de leve nos seus. “A semana acabou de verdade agora”, ele murmura tranquilo, porém firme. “Quero saber o que você quer pra nós dois quando o portão fechar atrás da gente.”';
    },
    nextNodeId: 'a22_05b_partner_extended_talk',
  },

  a22_05b_partner_extended_talk: {
    id: 'a22_05b_partner_extended_talk',
    sceneId: 'scene_112b_partner_extended_talk',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 8 · Sexta, 15:39',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const fractured = isRomanceFractured(state);
      const dating = isActivelyDating(state);
      const tiredAdj = g === 'fem' ? 'cansada' : 'cansado';

      if (fractured) {
        return `A chuva aperta um fio mais forte contra o zinco da marquise enquanto nenhum dos dois apressa o passo para o portão. ${partnerName} solta o ar devagar, olhando por um segundo para as poças escuras antes de voltar aos seus olhos sem acusação nem teatro. “Eu passei essas últimas noites tentando separar o que doeu do que ainda importa — você parece ${tiredAdj} demais pra carregar mais uma guerra pra casa hoje”, ${partnerName} diz baixo, dando espaço limpo para você escolher como fechar esse portão.`;
      }

      if (!dating) {
        return `O pátio vai esvaziando até sobrar só o som da água escorrendo na grade de ferro e a voz baixa de ${partnerName} ao seu lado sob a marquise. “Você não precisa decidir o mês inteiro aqui na porta do College”, ${partnerName} continua com naturalidade calma, ajeitando a mochila no ombro. “Só não desaparece atrás de porta fechada essa semana inteira — me diz de verdade o que você quer fazer com esses dias livres.”`;
      }

      if (partner === 'olivia') {
        const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
        return `Olivia desliza o polegar devagar pelo dorso da sua mão fria enquanto os últimos passos de alunos somem atrás da esquina. “Eu não tô pedindo promessa bonita de filme, tá?”, ela murmura mais perto, olhando fundo sem desviar. “Eu vi o quanto você tentou segurar tudo ${aloneAdj} aqui dentro, sem dividir com ninguém. Só quero saber se posso ficar por perto na pausa sem você levantar muro de novo.”`;
      }
      if (partner === 'maya') {
        return 'Maya não recua da chuva que respinga na barra da jaqueta e segura seu olhar com firmeza limpa. “Eu odeio ficar adivinhando onde você tá quando fecha a cara e some”, ela admite sem grosseria, falando baixo entre o barulho da água. “Se for pra gente continuar depois dessa sexta-feira, quero que seja inteiro, sem metade de porta fechada no meio.”';
      }
      if (partner === 'ethan') {
        return 'Ethan encosta o ombro na pilastra molhada e fala sem a ironia que costumava usar quando ficava nervoso. “Olha, essas últimas semanas assustaram pra caramba — ver você se apagando nos corredores e sem saber se eu tava ajudando ou pesando”, ele confessa baixo, mantendo a mão perto da sua. “Não quero te pressionar antes de voltar pra casa. Só me diz o que cabe de verdade agora.”';
      }
      return 'Lucas acompanha sua respiração por dois segundos quietos sob a cobertura antes de falar com a voz baixa e reta de quem pensou muito antes dessa tarde. “Eu aguentei o barulho e as noites esquisitas porque queria estar do teu lado, não só quando o dia tava fácil”, ele diz firme, sem apertar demais os seus dedos. “Agora o portão vai fechar por uma semana. Me diz o que você precisa da gente daqui pra frente.”';
    },
    choices: CAP22_PARTNER_CHOICES,
  },

  a22_06a_partner_held: {
    id: 'a22_06a_partner_held',
    sceneId: 'scene_113a_partner_held',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão',
    timeLabel: 'Semana 8 · Sexta, 15:42',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolvePartner(state);

      if (partner === 'olivia') {
        return 'Olivia fecha os olhos por um segundo inteiro quando ouve a resposta, e então apoia a testa na sua têmpora sem ligar para a garoa fina que respinga na barra do casaco. “Eu também não quero soltar”, ela murmura firme contra o seu ouvido antes de apertar sua mão e abrir o guarda-chuva sobre vocês dois. “Vai pra casa ficar com a tua família hoje à noite. Amanhã eu passo na High Street pra te ver de verdade, no claro.”';
      }
      if (partner === 'maya') {
        return 'Os ombros de Maya relaxam num segundo raro de entrega inteira. Ela segura a sua mão firme com a palma quente e sustenta seu olhar com um sorriso limpo, sem defesa nenhuma. “Era exatamente isso que eu precisava ouvir antes do recesso”, ela diz baixo, puxando você para perto antes da curva da rua. “Vai arrumar tua casa hoje à noite. Essa semana a gente não precisa correr de nada.”';
      }
      if (partner === 'ethan') {
        return 'Ethan solta o ar devagar pelo nariz e abre um sorriso inteiro, daqueles raros que chegam até os olhos sem ironia nenhuma. Ele passa o braço pelos seus ombros sob a marquise e aperta você contra o casaco quente por dois segundos inteiros. “Fechado então”, ele diz baixo, seguro e leve ao mesmo tempo. “Resolve tudo em casa hoje à noite. No half-term eu não vou a lugar nenhum sem te chamar junto.”';
      }
      return 'O alívio no rosto de Lucas é imediato e inteiro. Ele traz a sua mão junto ao peito por um instante tranquilo e encosta de leve os dedos no seu queixo antes de sorrir devagar. “Então a gente atravessa o recesso junto, sem desaparecer um do outro”, ele responde baixo e firme. “Hoje fica com teus pais e tua irmã em paz. Eu te mando mensagem de noite só pra saber que você chegou inteiro.”';
    },
    nextNodeId: 'a22_06f_courtyard_aftermath',
  },

  a22_06b_partner_distance: {
    id: 'a22_06b_partner_distance',
    sceneId: 'scene_113b_partner_distance',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão',
    timeLabel: 'Semana 8 · Sexta, 15:42',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      return `${partnerName} escuta em silêncio por alguns segundos enquanto a chuva escorre pelo beiral de pedra. Há um vinco pequeno de decepção nos olhos, contido com cuidado para não virar cobrança. “Tudo bem”, ${partnerName} responde baixo, soltando devagar a sua manga e dando um passo para trás na calçada. “Se você precisa arrumar o chão em casa primeiro, eu respeito. Só não deixa esse espaço virar silêncio permanente, tá?”`;
    },
    nextNodeId: 'a22_06f_courtyard_aftermath',
  },

  a22_06c_painful_nod: {
    id: 'a22_06c_painful_nod',
    sceneId: 'scene_113c_painful_nod',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão',
    timeLabel: 'Semana 8 · Sexta, 15:42',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const partnerThanks = partner === 'olivia' || partner === 'maya' ? 'Obrigada' : 'Obrigado';
      const apologized = Boolean(state.flags.a22_desculpa_na_chuva);

      if (apologized) {
        return `${partnerName} respira fundo sob o barulho fino da chuva no ferro do portão e sustenta seu olhar por um segundo longo, onde a mágoa ainda está viva, mas sem ódio no fundo. “${partnerThanks} por dizer isso agora”, ${partnerName} responde muito baixo, fazendo um aceno curto e doloroso com a cabeça antes de ajeitar a alça da mochila. “Cuida de você nessa pausa, tá?” Em seguida, vira a esquina da calçada molhada sem olhar para trás.`;
      }
      return `${partnerName} devolve o mesmo aceno curto — um segundo suspenso em que tudo o que vocês quase foram e tudo o que quebrou cabe inteiro dentro do silêncio da chuva. Nenhuma palavra a mais é forçada. Quando ${partnerName} atravessa a faixa de pedestres sob o céu cinzento e vira a rua, o portão do Westbridge College finalmente parece fechar um capítulo inteiro atrás de você.`;
    },
    nextNodeId: 'a22_06f_courtyard_aftermath',
  },

  a22_06d_friend_warm: {
    id: 'a22_06d_friend_warm',
    sceneId: 'scene_113d_friend_warm',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão',
    timeLabel: 'Semana 8 · Sexta, 15:42',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;

      if (partner === 'olivia') {
        return 'Olivia abre um sorriso calmo e sincero, ajustando o caderno embaixo do braço antes de abrir o guarda-chuva. “Combinado então. Vai ficar com a tua família hoje à noite — semana que vem a gente se vê no Corner Coffee sem pressa nenhuma.” Ela acena curto pelo portão e segue pela calçada molhada deixando uma leveza rara no ar.';
      }
      if (partner === 'maya') {
        return 'Maya solta uma risada curta e aprova com a cabeça, puxando o capuz antes de sair da marquise. “Fechado. Prometo não puxar papo de College por pelo menos quatro dias inteiros. Bom descanso em casa!” Ela acena de costas enquanto atravessa a rua, simples e inteira.';
      }
      if (partner === 'ethan') {
        return 'Ethan concorda com um aceno tranquilo e bate de leve no seu ombro antes de seguir para a saída. “Tamo junto. Vai descansar direito em casa hoje — na semana do recesso a gente marca uma volta pelo parque.” O portão de ferro parece bem menos pesado depois que ele vira a esquina.';
      }
      return `${partnerName} sorri sem pressa e ajeita a alça da mochila nos dois ombros antes de dar o primeiro passo na garoa. “Combinado. Cuida bem dos teus aí em casa hoje à noite — quando quiser companhia pra tomar um café, só avisar.”`;
    },
    nextNodeId: 'a22_06f_courtyard_aftermath',
  },

  a22_06e_friend_quiet: {
    id: 'a22_06e_friend_quiet',
    sceneId: 'scene_113e_friend_quiet',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão',
    timeLabel: 'Semana 8 · Sexta, 15:42',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      return `${partnerName} escuta com respeito e faz um aceno sereno antes de sair da marquise para a calçada molhada. “Faz todo sentido — depois dessas semanas todo mundo precisa baixar o volume em casa mesmo. Qualquer coisa manda mensagem no grupo, bom descanso.”`;
    },
    nextNodeId: 'a22_06f_courtyard_aftermath',
  },

  a22_06f_courtyard_aftermath: {
    id: 'a22_06f_courtyard_aftermath',
    sceneId: 'scene_113f_courtyard_aftermath',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão',
    timeLabel: 'Semana 8 · Sexta, 15:46',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const aloneAdj = _g === 'fem' ? 'sozinha' : 'sozinho';
      const stoppedAdj = _g === 'fem' ? 'parada' : 'parado';
      if (state.flags.a22_conversa_decisiva_aberta) {
        return `Fico ${stoppedAdj} sob a marquise só o tempo de ouvir o zelador girar a chave nas portas laterais do prédio. O pátio molhado está vazio, mas não parece abandonado — pela primeira vez desde setembro, o fim da aula não soa como um corte seco para o vazio.`;
      }
      if (state.flags.a22_aceno_final_doloroso || state.flags.a22_desculpa_na_chuva) {
        return `Fico ${aloneAdj} debaixo do arco de ferro enquanto o som dos sapatos na calçada molhada some por completo. A chuva lava o cascalho do pátio sem pressa; dói ficar de pé no espaço onde alguém costumava andar junto, mas pelo menos agora nada ali dentro está sendo fingido.`;
      }
      return 'Observo o pátio vazio por mais um minuto enquanto o zelador apaga a fileira de luzes do térreo e encosta a porta de vidro. O silêncio depois do último sinal pesa menos quando ninguém exige resposta imediata antes do fim de semana.';
    },
    nextNodeId: 'a22_07_college_end',
  },

  a22_07_college_end: {
    id: 'a22_07_college_end',
    sceneId: 'scene_114_college_end',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Saída',
    timeLabel: 'Semana 8 · Sexta, 15:50',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Cruzo o portão do Westbridge Sixth Form College pela última vez antes do recesso enquanto a chuva fina escurece o pátio vazio às minhas costas. A mochila pesa menos nos ombros, mas a volta para casa carrega a sensação nítida de que o verdadeiro acerto de contas dessa semana ainda está esperando dentro da sala.',
    endOfChapter: 22,
  },

  // =========================================================================
  // CAPÍTULO 23 — AS CAIXAS ABERTAS
  // =========================================================================
  a23_01_home_boxes: {
    id: 'a23_01_home_boxes',
    sceneId: 'scene_115_home_boxes',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:10',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando você entra em casa no fim da noite, a sala inteira parece respirar diferente pela primeira vez desde agosto. As pilhas fechadas de papelão que durante semanas encolhiam o espaço entre a porta e a escada foram abertas no meio do tapete; estantes preenchidas, fotografias antigas de volta nos móveis e o cheiro quente do jantar transformaram os cantos antes provisórios em casa de verdade.',
    nextNodeId: 'a23_02_living_room_hotspots',
  },

  a23_02_living_room_hotspots: {
    id: 'a23_02_living_room_hotspots',
    sceneId: 'scene_116_living_room_hotspots',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:18',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'father', active: false },
    text: () =>
      'Sua mãe, seu pai e sua irmã estão todos ali na sala pela primeira vez na mesma noite sem ninguém fugindo para o computador ou para o quarto. Antes de sentar no sofá, você percorre com os olhos o que mudou no cômodo.',
    hotspots: CAP23_LIVING_ROOM_HOTSPOTS,
    nextNodeId: 'a23_02b_shared_dinner',
  },

  a23_02b_shared_dinner: {
    id: 'a23_02b_shared_dinner',
    sceneId: 'scene_116b_shared_dinner',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha e Mesa',
    timeLabel: 'Semana 8 · Sexta, 20:20',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Jantar na Cozinha',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'mother', active: false },
    text: (_g: Gender, state: GameState) => {
      const earlyBond = Boolean(state.flags.a8_familia_aliada);
      const morningTea = Boolean(state.flags.a21_aceitou_cha);
      const atmosphereLine = earlyBond || morningTea
        ? 'O silêncio entre uma colherada e outra já não corta como antes — parece apenas quatro pessoas cansadas reaprendendo o ritmo da mesma mesa.'
        : 'Nos primeiros minutos ninguém força assunto grande demais, e o cuidado quase tímido com que passam a cesta de pão entrega o quanto todos sentiam falta de jantar sem pressa.';

      return `Vocês sentam juntos ao redor da mesa da cozinha enquanto a sopa quente sobe vapor contra a luz morna do pendente. Ninguém deixa o celular virado para cima apitando lembrete de trabalho, e o tilintar baixo dos talheres preenche os intervalos com uma calma doméstica quase esquecida. ${atmosphereLine}`;
    },
    nextNodeId: 'a23_02c_dinner_clearing',
  },

  a23_02c_dinner_clearing: {
    id: 'a23_02c_dinner_clearing',
    sceneId: 'scene_116c_dinner_clearing',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Semana 8 · Sexta, 20:23',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'father', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      'Quando levam os pratos para a pia e enchem quatro canecas limpas na bancada antes de voltar para a sala, sua irmã ergue uma etiqueta amassada do balcão e solta uma risada curta: “Olha a letra do pai em agosto — ‘miudezas da cozinha’, e dentro tinha só cabo velho e três formas de bolo.” Seu pai ergue as mãos em rendição bem-humorada, mas quando o riso baixa devagar, o cansaço verdadeiro das últimas semanas aparece manso no rosto dos quatro.',
    nextNodeId: 'a23_03_family_circle',
  },

  a23_03_family_circle: {
    id: 'a23_03_family_circle',
    sceneId: 'scene_117_family_circle',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:26',
    period: 'evening',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: false },
    text: (g: Gender) =>
      `Sua mãe dobra devagar o último pedaço de papel de embalagem sobre o colo e olha para você com uma honestidade cansada, sem aquele sorriso apressado das últimas semanas. “A gente ficou tão ocupado tentando fazer essa mudança dar certo rápido, ${
        g === 'fem' ? 'filha' : 'filho'
      }, que demorou pra enxergar o quanto a casa inteira ficou apertada pra você segurar tudo no silêncio. Me desculpa por ter pedido calma quando você precisava de espaço.”`,
    nextNodeId: 'a23_03b_mother_guilt_release',
  },

  a23_03b_mother_guilt_release: {
    id: 'a23_03b_mother_guilt_release',
    sceneId: 'scene_117b_mother_guilt_release',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:29',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const childWord = g === 'fem' ? 'filha' : 'filho';
      const helenaMemory = state.flags.grief_supported_family
        ? ' Ela desvia o olhar por um instante para a prateleira alta onde o porta-retratos da Vó Helena agora descansa fora das caixas, e os olhos marejam com ternura limpa. “Quando você segurou a gente na cozinha na noite em que a Vó Helena partiu, foi a primeira vez que senti que a gente não precisava mais fingir força dentro desta casa.”'
        : state.flags.grief_vo_helena
          ? ' Ela olha um segundo para o porta-retratos da Vó Helena recém-colocado na prateleira alta e suspira baixo. “Eu sei que naquela noite da notícia você travou no batente — eu também demorei anos pra aprender a chorar na frente de quem eu amo. Mas hoje a foto dela tá aqui fora com a gente, sem caixa fechada nenhuma.”'
          : '';
      return `Ela solta os ombros contra o encosto do sofá pela primeira vez na noite, pousando o papel dobrado ao lado da caneca sem procurar mais nada para arrumar com as mãos. “Eu achava que, se mantivesse a aparência de controle e a mesa posta, a culpa por ter tirado vocês de onde conheciam ia diminuir”, sua mãe admite baixo, a voz embargada apenas o bastante para soar verdadeira. “Não precisa proteger minha consciência fingindo que tá tudo resolvido, ${childWord}. Eu prefiro saber quando o dia pesa do que adivinhar no escuro.”${helenaMemory}`;
    },
    nextNodeId: 'a23_04_sister_father_exchange',
  },

  a23_04_sister_father_exchange: {
    id: 'a23_04_sister_father_exchange',
    sceneId: 'scene_118_sister_father_exchange',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:32',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'sister', active: false },
    text: (_g: Gender, state: GameState) => {
      const sisterNote = state.flags.a7_admitiu_irma
        ? 'Ao lado dele, sua irmã aperta a caneca quente com as duas mãos e assente firme para você, guardando em silêncio o pacto antigo que manteve vocês dois ligados quando o resto da casa ainda não entendia.'
        : 'Ao lado dele, sua irmã descansa os pés no tapete e troca um olhar sereno contigo — sem nenhuma alfinetada hoje, só presença real no mesmo cômodo.';

      return `Seu pai tira os óculos por um segundo, esfrega a ponte do nariz e solta o ar devagar antes de falar firme e baixo: “Eu também errei em achar que trabalho em ordem significava casa em ordem. Ninguém aqui precisa fingir que quase um ano inteiro foi leve.” ${sisterNote}`;
    },
    nextNodeId: 'a23_04b_father_honesty_deep',
  },

  a23_04b_father_honesty_deep: {
    id: 'a23_04b_father_honesty_deep',
    sceneId: 'scene_118b_father_honesty_deep',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:34',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'mother', active: false },
    text: () =>
      'Ele torna a colocar os óculos devagar e mantém o olhar firme no seu, sem aquele jeito antigo de quem já vem com solução pronta na ponta da língua. “Quando eu chegava tarde e via as caixas ainda fechadas no corredor, eu me trancava nos relatórios porque não sabia como consertar o cansaço de ninguém aqui sem uma planilha na frente”, confessa baixo, passando a mão pela nuca. “Eu não sei resolver tudo de uma vez, mas prometo que não vou mais fingir que silêncio significa paz.”',
    nextNodeId: 'a23_04c_sister_growth',
  },

  a23_04c_sister_growth: {
    id: 'a23_04c_sister_growth',
    sceneId: 'scene_118c_sister_growth',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:36',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: (_g: Gender, state: GameState) => {
      const sisterClose = Boolean(state.flags.a7_admitiu_irma);
      const bondLine = sisterClose
        ? '“Quando você parou de me responder com porta batida naquela semana, eu finalmente entendi que você não tava com raiva de mim — só tava sem chão mesmo.”'
        : '“Eu gastei metade de setembro soltando piada ácida na escada porque parecia mais seguro do que perguntar se você tava aguentando o College.”';

      return `Sua irmã apoia a caneca sobre a mesa baixa e puxa os joelhos de leve contra o sofá, sem a pose defensiva de semanas atrás. ${bondLine} Ela olha direto para você com uma firmeza tranquila que soa nova na voz dela: “A gente não precisa virar família de comercial de TV hoje. Só quero que você saiba que não precisa mais passar pela sala correndo como hóspede.”`;
    },
    nextNodeId: 'a23_05_crooked_frame',
  },

  a23_05_crooked_frame: {
    id: 'a23_05_crooked_frame',
    sceneId: 'scene_119_crooked_frame',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:38',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.mg_quadro_alinhado) {
        return 'Um silêncio quente e raro preenche a sala inteira por alguns instantes, cortado só pelo zumbido manso do aquecedor e pela chuva fraca na janela da frente. Você já se aproximou da parede principal e ajustou a moldura do quadro antigo da mudança até sentir o nível assentar firme no gesso.\n\nSua irmã inclina a cabeça do sofá conferindo o alinhamento, com um meio sorriso surpreso: “Olha só... ficou reto mesmo. Vai fechar a noite garantindo ele no lugar com a gente?” Seu pai continua perto da parede, esperando você decidir o último passo.';
      }
      if (state.flags.mg_quadro_torto) {
        return 'Um silêncio quente e raro preenche a sala inteira por alguns instantes, cortado só pelo zumbido manso do aquecedor e pela chuva fraca na janela da frente. Ao encostar na parede principal, você deixou o quadro antigo da mudança inclinado de propósito por alguns graus, como se ainda não quisesse fingir simetria perfeita.\n\nSua irmã aponta com o queixo para a moldura torta acima do sofá: “Vai deixar torto assim mesmo até o ano que vem ou quer que a gente ajeite direito agora?” Seu pai já está de pé perto da parede olhando para você, esperando o seu passo.';
      }
      return 'Um silêncio quente e raro preenche a sala inteira por alguns instantes, cortado só pelo zumbido manso do aquecedor e pela chuva fraca na janela da frente. Então sua irmã aponta com o queixo para a parede principal, onde o quadro antigo da mudança continua pendurado vários graus torto acima do sofá. “E esse negócio aí? Vai ficar inclinado até o ano que vem ou a gente ajeita agora?” Seu pai já está de pé perto da parede olhando para você, esperando o seu passo.';
    },
    choices: CAP23_FRAME_CHOICES,
  },

  a23_06a_frame_straight: {
    id: 'a23_06a_frame_straight',
    sceneId: 'scene_120a_frame_straight',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:44',
    period: 'evening',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: false },
    text: () =>
      'Você levanta do sofá e segura a lateral esquerda da moldura enquanto seu pai ajusta o gancho atrás do vidro e sua irmã dá dois passos atrás no tapete conferindo o nível. “Um dedo pra direita... pronto, parou aí.” Quando vocês dois soltam a madeira, o quadro assenta reto contra o gesso claro sem balançar. Sua mãe solta um riso curto de alívio e apoia a mão quente no seu ombro, como se aquele gesto simples finalmente fechasse a porta do vento frio dentro da sala.',
    nextNodeId: 'a23_06c_tea_after_frame',
  },

  a23_06b_frame_crooked: {
    id: 'a23_06b_frame_crooked',
    sceneId: 'scene_120b_frame_crooked',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:44',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'sister', active: false },
    text: () =>
      'Seu pai mantém a mão suspensa um segundo perto da moldura e depois abaixa os braços devagar, respeitando a recusa sem transformar o momento em discussão. Sua irmã solta o ar pelo nariz e olha para o tapete. O quadro continua inclinado no centro da parede — uma lembrança silenciosa de que abrir as caixas na mesma sala ainda não preenche sozinho todas as frestas que ficaram abertas.',
    nextNodeId: 'a23_06c_tea_after_frame',
  },

  a23_06c_tea_after_frame: {
    id: 'a23_06c_tea_after_frame',
    sceneId: 'scene_120c_tea_after_frame',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:47',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'father', active: false },
    text: (_g: Gender, state: GameState) => {
      const straightened = Boolean(state.flags.a23_endireitou_quadro);
      if (straightened) {
        return 'Com o quadro alinhado acima do sofá, sua mãe enche mais uma vez as canecas com o resto do bule de camomila enquanto seu pai dobra os últimos pedaços grandes de papelão para o corredor. A conversa desliza para coisas pequenas — o horário dos ônibus no recesso, uma receita de domingo, a chuva batendo mansa na janela — sem nenhuma pressa artificial de preencher o silêncio.';
      }
      return 'Mesmo com a moldura ainda inclinada no centro da parede, ninguém transforma a noite em silêncio punitivo. Sua mãe serve mais um pouco de chá quente sem comentar o quadro, e seu pai continua dobrando o papelão ao lado da estante. Fica um acordo tácito na sala: o que ainda está torto precisa de tempo real, não de conserto apressado.';
    },
    nextNodeId: 'a23_06d_hallway_goodnight',
  },

  a23_06d_hallway_goodnight: {
    id: 'a23_06d_hallway_goodnight',
    sceneId: 'scene_120d_hallway_goodnight',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Pé da Escada',
    timeLabel: 'Semana 8 · Sexta, 20:50',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const straightened = Boolean(state.flags.a23_endireitou_quadro);
      const detail = straightened
        ? 'O espaço livre perto da entrada e a luz amarela na parede parecem finalmente combinar com os retratos nas prateleiras.'
        : 'Olho de relance para a parede principal sabendo que ainda há trabalho interno a fazer, mas pelo menos agora ninguém finge que a sala inteira está vazia.';

      return `Antes de juntar as últimas canecas da mesa de centro, paro um segundo perto do primeiro degrau ouvindo os sons comuns da casa — a torneira da cozinha abrindo curto, o clique do aquecedor, a voz calma da minha irmã perguntando algo ao meu pai. ${detail}`;
    },
    nextNodeId: 'a23_07_boxes_end',
  },

  a23_07_boxes_end: {
    id: 'a23_07_boxes_end',
    sceneId: 'scene_121_boxes_end',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 8 · Sexta, 20:52',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const straightened = Boolean(state.flags.a23_endireitou_quadro);
      const aliveAdj = g === 'fem' ? 'viva' : 'vivo';
      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';
      if (straightened) {
        return `Encosto no sofá ouvindo a chuva mansa lá fora contra os vidros aquecidos da sala. As caixas abertas não apagam o que doeu até aqui, mas o quadro reto na parede e as vozes calmas ao redor da mesa finalmente parecem parte da mesma casa — e do mesmo tempo em que eu estou ${aliveAdj} agora.`;
      }
      return `Fico ${seatedAdj} na ponta do sofá ouvindo a conversa baixa da família se espalhar pela sala arrumada. As caixas finalmente estão abertas no chão, mas o quadro torto em cima das nossas cabeças continua me lembrando do quanto ainda falta acertar por dentro antes que Westbridge pareça realmente minha.`;
    },
    endOfChapter: 23,
  },
};
