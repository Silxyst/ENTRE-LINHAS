import type { ChoiceOption, GameState, Gender, RomancePartnerId, StoryNode } from '../types';
import { resolveAct4Partner } from './act4';

export const CAP9_START_NODE_ID = 'a9_01_friday_cafe';
export const CAP10_START_NODE_ID = 'a10_01_corridor_paranoia';

export const PARTNER_DISPLAY: Record<RomancePartnerId, string> = {
  olivia: 'Olivia',
  maya: 'Maya',
  ethan: 'Ethan',
  lucas: 'Lucas',
};

const PARTNERS: readonly RomancePartnerId[] = ['olivia', 'maya', 'ethan', 'lucas'];

const SECONDARY_PARTNER_MAP: Record<RomancePartnerId, RomancePartnerId> = {
  olivia: 'maya',
  maya: 'lucas',
  ethan: 'olivia',
  lucas: 'maya',
};

function resolveActivePartner(state: GameState): RomancePartnerId {
  return state.romance?.activePartner ?? resolveAct4Partner(state);
}

export function resolveSecondaryPartner(state: GameState): RomancePartnerId {
  const activePartner = resolveActivePartner(state);
  return SECONDARY_PARTNER_MAP[activePartner];
}

const CAP9_CAFE_CHOICES: ChoiceOption[] = PARTNERS.flatMap((active) => {
  const activeName = PARTNER_DISPLAY[active];
  const secondary = SECONDARY_PARTNER_MAP[active];
  const secondaryName = PARTNER_DISPLAY[secondary];

  return [
    {
      id: 'a9_be_transparent',
      text: () =>
        `Responder ${activeName} na hora com transparência: dizer que está no Corner Coffee com ${secondaryName} e chamar para se juntar se quiser.`,
      condition: (state: GameState) => resolveActivePartner(state) === active,
      nextNodeId: 'a9_04a_transparent_reply',
      flagToSet: 'a9_transparente',
      trustDelta: { partner: active, delta: 12 },
      jealousyDelta: { partner: active, delta: -10 },
      auraDelta: { isolation: -3, disconnection: -3, selfNegation: -2 },
      decisionId: 'dec_a9_cafe_encontro',
      auditNote: `Você escolheu a transparência com ${activeName} e contou que estava no Corner Coffee com ${secondaryName}.`,
    },
    {
      id: 'a9_hide_meetup',
      text: () =>
        `Silenciar o celular, virar a tela para baixo e mandar só “resolvendo uma coisa na rua, já vou pra casa” sem citar ${secondaryName}.`,
      condition: (state: GameState) => resolveActivePartner(state) === active,
      nextNodeId: 'a9_04b_silenced_phone',
      flagToSet: 'a9_escondeu_encontro',
      isNegativeOption: true,
      jealousyDelta: { partner: active, delta: 35 },
      trustDelta: { partner: active, delta: -15 },
      auraDelta: { isolation: 3, disconnection: 4, selfNegation: 2 },
      decisionId: 'dec_a9_cafe_encontro',
      auditNote: `Você silenciou o celular e omitiu de ${activeName} que estava a sós com ${secondaryName}.`,
    },
    {
      id: 'a9_flirt_back',
      text: () =>
        `Deixar a mensagem de ${activeName} sem resposta no bolso, sustentar o olhar de ${secondaryName} e encostar seus dedos ${secondary === 'olivia' || secondary === 'maya' ? 'nos dela' : 'nos dele'} sobre a mesa.`,
      condition: (state: GameState) => resolveActivePartner(state) === active,
      nextNodeId: 'a9_04c_secret_flirt',
      flagToSet: 'a9_flerte_secreto',
      isNegativeOption: true,
      jealousyDelta: { partner: active, delta: 45 },
      trustDelta: { partner: active, delta: -25 },
      romanceShift: {
        partner: secondary,
        stage: 'spark',
        beat: 'Flerte secreto no Corner Coffee',
      },
      auraDelta: { isolation: 4, disconnection: 5, resentment: 3 },
      decisionId: 'dec_a9_cafe_encontro',
      auditNote: `Você ignorou o chamado de ${activeName} e correspondeu ao flerte reservado de ${secondaryName} no Corner Coffee.`,
    },
  ];
});

const CAP9_STREET_CHOICES: ChoiceOption[] = [
  {
    id: 'a9_street_open_walk',
    text: () => 'Seguir andando ao lado pela High Street e explicar como a semana no College pesou.',
    condition: (state: GameState) => Boolean(state.flags.a9_transparente),
    nextNodeId: 'a9_07a_warm_reassurance',
    flagToSet: 'a9_conversou_rua',
    auraDelta: { isolation: -2, disconnection: -2 },
    decisionId: 'dec_a9_high_street',
    auditNote: 'Na High Street, você manteve a conversa aberta depois de ter sido honesto no café.',
  },
  {
    id: 'a9_street_face_tension',
    text: () => 'Parar na calçada e encarar o olhar desconfiado sem inventar outra desculpa.',
    condition: (state: GameState) => !state.flags.a9_transparente,
    nextNodeId: 'a9_07b_jealousy_confrontation',
    flagToSet: 'a9_encarou_ciume',
    auraDelta: { disconnection: 1 },
    decisionId: 'dec_a9_high_street',
    auditNote: 'Na High Street, você ouviu a cobrança diante do que escondeu na saída do Corner Coffee.',
  },
  {
    id: 'a9_street_deflect_cold',
    text: () => '“Não começa a fazer cena no meio da rua. Eu só parei pra tomar um café.”',
    condition: (state: GameState) => !state.flags.a9_transparente,
    nextNodeId: 'a9_07b_jealousy_confrontation',
    flagToSet: 'a9_cortou_rua',
    isNegativeOption: true,
    auraDelta: { resentment: 3, disconnection: 4 },
    decisionId: 'dec_a9_high_street',
    auditNote: 'Você reagiu na defensiva na High Street e deixou o clima ainda mais áspero.',
  },
];

const CAP10_CORRIDOR_CHOICES: ChoiceOption[] = [
  {
    id: 'a10_ceder_paranoia',
    text: () =>
      'Travar o maxilar, baixar o rosto seco e atravessar entre os armários raspando a mochila para ninguém encostar.',
    nextNodeId: 'a10_03a_corridor_snap',
    flagToSet: 'a10_cedeu_paranoia',
    isNegativeOption: true,
    auraDelta: { isolation: 5, disconnection: 5, resentment: 4 },
    decisionId: 'dec_a10_corredor_paranoia',
    auditNote: 'No corredor do College, você cedeu à paranoia social e passou cortando contato com todo mundo.',
  },
  {
    id: 'a10_respirar_firme',
    text: () =>
      'Soltar os ombros devagar, segurar o passo normal e devolver um aceno curto para Chloe antes de entrar na sala.',
    nextNodeId: 'a10_03b_corridor_held',
    flagToSet: 'a10_segurou_corredor',
    auraDelta: { isolation: -3, disconnection: -3, selfNegation: -2 },
    decisionId: 'dec_a10_corredor_paranoia',
    auditNote: 'Você controlou a respiração no corredor do College e atravessou o aperto sem explodir.',
  },
];

const CAP10_FALLOUT_CHOICES: ChoiceOption[] = PARTNERS.flatMap((active) => {
  const activeName = PARTNER_DISPLAY[active];
  return [
    {
      id: 'a10_open_up_partner',
      text: () =>
        `Parar perto da escada, admitir para ${activeName} que o ruído dentro da cabeça piorou e que você tem medo de estragar o que resta entre vocês.`,
      condition: (state: GameState) => resolveActivePartner(state) === active,
      nextNodeId: 'a10_05a_fragile_truce',
      flagToSet: 'a10_abriu_parceiro',
      trustDelta: { partner: active, delta: 10 },
      jealousyDelta: { partner: active, delta: -12 },
      auraDelta: { isolation: -4, disconnection: -4 },
      decisionId: 'dec_a10_confronto_parceiro',
      auditNote: `Mesmo no limite do corredor, você parou para encarar ${activeName} e admitiu por que tem se afastado.`,
    },
    {
      id: 'a10_pull_away_partner',
      text: () =>
        `Fechar a cara, dizer para ${activeName} que não deve explicação de cada passo e seguir pelo corredor sem esperar resposta.`,
      condition: (state: GameState) => resolveActivePartner(state) === active,
      nextNodeId: 'a10_05b_cold_distance',
      flagToSet: 'a10_fechou_parceiro',
      isNegativeOption: true,
      trustDelta: { partner: active, delta: -15 },
      jealousyDelta: { partner: active, delta: 15 },
      auraDelta: { isolation: 5, disconnection: 5, resentment: 3 },
      decisionId: 'dec_a10_confronto_parceiro',
      auditNote: `Você fechou a porta na cara de ${activeName} no corredor do College e aprofundou a fissura.`,
    },
  ];
});

const CAP10_DRAFT_CHOICES: ChoiceOption[] = [
  {
    id: 'a10_delete_draft',
    text: () => 'Apagar o rascunho na hora e virar o celular de tela para baixo na escrivaninha.',
    nextNodeId: 'a10_09_act2_threshold',
    flagToSet: 'a10_apagou_rascunho',
    isNegativeOption: true,
    auraDelta: { selfNegation: 4, isolation: 3 },
    decisionId: 'dec_a10_rascunho_fantasma',
    auditNote: 'Você apagou o rascunho da madrugada para não encarar o que apareceu escrito com o seu estilo.',
  },
  {
    id: 'a10_keep_draft',
    text: () => 'Fazer uma captura da tela e deixar o rascunho salvo para encarar à luz do dia.',
    nextNodeId: 'a10_09_act2_threshold',
    flagToSet: 'a10_guardou_rascunho',
    auraDelta: { selfNegation: -2, disconnection: -2 },
    decisionId: 'dec_a10_rascunho_fantasma',
    auditNote: 'Você guardou a prova do rascunho de 03:42 em vez de fingir que não viu.',
  },
];

export const ACT9_10_NODES: Record<string, StoryNode> = {
  // =========================================================================
  // CAPÍTULO 9 — O Peso do Ciúme
  // =========================================================================

  a9_01_friday_cafe: {
    id: 'a9_01_friday_cafe',
    sceneId: 'scene_55_friday_cafe',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · High Street',
    timeLabel: 'Semana 5 · Sexta, 15:40',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      return `A sexta-feira termina sob uma garoa fria que deixa os tijolos da High Street escuros e o uniforme ainda úmido nos ombros depois da última aula no College. Antes de pegar a subida para casa, entro no Corner Coffee só para respirar cinco minutos longe de corredores e paredes estreitas.\n\nLá no fundo, junto à vitrine embaçada de vapor, ${secondaryName} levanta o queixo por cima de duas canecas fumegantes e aponta o banco vazio logo ao lado — um convite quieto para dividir a mesma mesa longe do movimento da porta.`;
    },
    nextNodeId: 'a9_01a_rain_on_glass',
  },

  a9_01a_rain_on_glass: {
    id: 'a9_01a_rain_on_glass',
    sceneId: 'scene_55a_rain_on_glass',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Janela dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:43',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      return `Você tira o casaco úmido e desliza para o estofado escuro diante da janela tomada de vapor. Do lado de fora, gotas grossas escorrem devagar pelo vidro até embaçar as fachadas cinzentas da High Street e o movimento dos guarda-chuvas.\n\n${secondaryName} empurra uma das canecas quentes para a sua frente, envolvendo a própria porcelana com as duas mãos e esperando você aquecer os dedos sem pressa nenhuma de preencher o primeiro silêncio.`;
    },
    nextNodeId: 'a9_01b_sketchbook_table',
  },

  a9_01b_sketchbook_table: {
    id: 'a9_01b_sketchbook_table',
    sceneId: 'scene_55b_sketchbook_table',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:46',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      return `Entre os pires e os guardanapos de papel, ${secondaryName} abre um caderno gasto de capas duras ao lado de dois livros do College riscados a lápis na margem. Você inclina o rosto para ver os rascunhos soltos e as anotações de aula que preenchem a folha inteira — e percebe que o ombro de ${secondaryName} não recua quando os dois se aproximam por cima da página.\n\nQuando você ergue os olhos da folha, ${secondaryName} já está olhando para você por cima da borda da caneca, segurando o olhar um segundo a mais do que o costume.`;
    },
    nextNodeId: 'a9_01c_arthur_counter',
  },

  a9_01c_arthur_counter: {
    id: 'a9_01c_arthur_counter',
    sceneId: 'scene_55c_arthur_counter',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:47',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'arthur',
    speakerDisplay: () => 'Arthur',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'arthur', active: true },
    text: () =>
      'Arthur se aproxima da mesa sem fazer barulho, equilibrando duas canecas novas fumegantes numa bandeja pequena de madeira gasta. Ele pousa uma diante de cada um com um gesto calmo e lança um olhar breve para a vidraça batida pela garoa.\n\n“Boa tarde pra vocês dois. Essa chuva do fim da tarde resolveu cair sem pedir licença hoje — fiquem o tempo que precisarem aqui no fundo que ninguém vai apressar a mesa.” Com um aceno gentil, ele volta devagar para trás do balcão.',
    nextNodeId: 'a9_02_close_booth',
  },

  a9_02_close_booth: {
    id: 'a9_02_close_booth',
    sceneId: 'scene_56_close_booth',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:49',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const tiredAdj = g === 'fem' ? 'cansada' : 'cansado';

      return `O espaço estreito entre o encosto estofado e a madeira faz ${secondaryName} ficar perto o suficiente para o joelho encostar no seu sem pressa de recuar. Enquanto a máquina de espresso chia no balcão, a conversa perde o verniz leve do College rápido demais: ${secondaryName} baixa a voz e admite o quanto tem se sentido deslocado em Westbridge, cansado de sorrir no automático no meio da semana.\n\n“Com você eu não preciso montar resposta pronta”, ${secondaryName} murmura, girando a colher na beira da caneca e olhando direto nos seus olhos com uma entrega intensa que parece reduzir o café inteiro àquela única mesa. “Você parece ${tiredAdj} demais pra fingir também — e ainda assim é a única pessoa que escuta de verdade quando ninguém mais para.”`;
    },
    nextNodeId: 'a9_02a_lingering_glances',
  },

  a9_02a_lingering_glances: {
    id: 'a9_02a_lingering_glances',
    sceneId: 'scene_56a_lingering_glances',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:53',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      return `Ninguém responde logo em seguida, mas o silêncio entre os dois estofados parece carregado demais para ser apenas cansaço de sexta-feira. A chuva continua batendo miúda no vidro da rua enquanto o vapor sobe devagar entre as duas canecas.\n\n${secondaryName} fecha o caderno com a ponta dos dedos sem tirar os olhos do seu rosto e deixa a mão descansar na madeira limpa bem perto da sua, como se a mesa inteira estivesse esperando o seu próximo movimento.`;
    },
    nextNodeId: 'a9_03_phone_buzz',
  },

  a9_03_phone_buzz: {
    id: 'a9_03_phone_buzz',
    sceneId: 'scene_57_phone_buzz',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:56',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    audioCue: 'jealousy',
    speaker: 'narrator',
    speakerDisplay: () => 'Tela do Celular · Mesa',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];

      return `Bem na pausa silenciosa em que a mão de ${secondaryName} para a dois dedos da sua sobre a madeira, o celular vibra duas vezes ao lado do pires. A tela acende nítida entre vocês dois com uma mensagem de ${activeName}: “Saí do College agora e não te achei perto do portão. Onde você tá?”\n\n${secondaryName} baixa os olhos para o visor iluminado por um segundo inteiro e depois torna a olhar para o seu rosto, sem afastar o corpo nem a mão da mesa — esperando em silêncio para ver quem você escolhe responder primeiro.`;
    },
    choices: CAP9_CAFE_CHOICES,
  },

  a9_04a_transparent_reply: {
    id: 'a9_04a_transparent_reply',
    sceneId: 'scene_58a_transparent_reply',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:59',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];

      return `Não escondo a tela nem abaixo a mão. Digito direto na frente de ${secondaryName} para ${activeName}: “Tô no Corner Coffee conversando com ${secondaryName}. Se ainda estiver perto da rua do College, passa aqui antes de ir pra casa.” Envio sem rodeio.\n\n${secondaryName} solta o ar devagar, respeita o limite sem fechar a cara e recua o braço um pouco para apoiar na borda da caneca. A tensão elétrica sobre a mesa se dissolve num silêncio limpo antes de vocês terminarem o café.`;
    },
    nextNodeId: 'a9_04d_hidden_buzzes',
  },

  a9_04b_silenced_phone: {
    id: 'a9_04b_silenced_phone',
    sceneId: 'scene_58b_silenced_phone',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:59',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];

      return `Aperto o botão lateral para silenciar a vibração, digito depressa “tô resolvendo uma coisa na rua, já sigo pra casa” — apagando qualquer menção a ${secondaryName} — e viro o aparelho com a tela colada na madeira.\n\n${secondaryName} acompanha o gesto com o canto do olho e solta um meio sorriso contido, quase cúmplice. O assunto volta baixo, mas o cheiro doce de canela no café não apaga o peso estranho de ter escolhido omitir uma linha tão simples para ${activeName}.`;
    },
    nextNodeId: 'a9_04d_hidden_buzzes',
  },

  a9_04c_secret_flirt: {
    id: 'a9_04c_secret_flirt',
    sceneId: 'scene_58c_secret_flirt',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 5 · Sexta, 15:59',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    audioCue: 'jealousy',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondary = resolveSecondaryPartner(state);
      const secondaryName = PARTNER_DISPLAY[secondary];

      return `Deslizo o celular inteiro para dentro do bolso do casaco sem sequer abrir a notificação de ${activeName}. Quando devolvo o olhar para ${secondaryName}, não recuo: deixo meus dedos encostarem ${secondary === 'olivia' || secondary === 'maya' ? 'nos dela' : 'nos dele'} ao lado da xícara.\n\n${secondaryName} não recolhe a mão — pelo contrário, entrelaça de leve os dois dedos nos seus por alguns segundos enquanto o sorriso muda de tom, ficando mais baixo, mais próximo e intencional. Do lado de fora da vitrine, a tarde inteira parece ficar distante por trás de um vidro fechado à chave.`;
    },
    nextNodeId: 'a9_04d_hidden_buzzes',
  },

  a9_04d_hidden_buzzes: {
    id: 'a9_04d_hidden_buzzes',
    sceneId: 'scene_58d_hidden_buzzes',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Perto da Saída',
    timeLabel: 'Semana 5 · Sexta, 16:24',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const transparent = Boolean(state.flags.a9_transparente);
      const flirted = Boolean(state.flags.a9_flerte_secreto);

      if (transparent) {
        return `Nos vinte minutos seguintes, a conversa sobre o caderno de esboços e os textos atrasados do College segue leve até esfriar o resto do café no fundo das canecas. Ainda dou uma olhada rápida para a porta de vidro duas vezes, imaginando se ${activeName} vai mesmo aparecer antes de irmos embora, enquanto ${secondaryName} recolhe os livros na mochila sem pressa.`;
      }

      if (flirted) {
        return `Mais duas vezes o celular vibra surdo dentro do bolso fechado do casaco contra a minha coxa — alertas curtos que certamente trazem o nome de ${activeName} na tela escura. Não tiro a mão de cima da mesa para olhar. ${secondaryName} percebe cada vibração muda pelo jeito como meu pulso trava um segundo ao fechar o caderno, mas mantém o mesmo sorriso baixo quando nos levantamos para o balcão.`;
      }

      return `Enquanto pagamos a conta e recolhemos os livros do College, o aparelho vira duas vezes no fundo do bolso com pequenas vibrações secas que escolho ignorar até chegarmos perto da porta. Cada zumbido abafado contra o tecido parece aumentar a distância entre a mesa calma com ${secondaryName} e a rua real esperando do lado de fora, onde ${activeName} ainda acha que estou resolvendo qualquer outra coisa.`;
    },
    nextNodeId: 'a9_05_coffee_exit',
  },

  a9_05_coffee_exit: {
    id: 'a9_05_coffee_exit',
    sceneId: 'scene_59_coffee_exit',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Sexta, 16:34',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const flirted = Boolean(state.flags.a9_flerte_secreto);
      const hid = Boolean(state.flags.a9_escondeu_encontro);

      const exitMood = flirted
        ? `Ainda sinto a pele da mão quente do toque escondido de ${secondaryName} quando empurro a porta de vidro do Corner Coffee.`
        : hid
          ? `Saio do café com ${secondaryName} sentindo o celular pesado demais dentro do bolso do casaco.`
          : `Saio pela porta de sino do Corner Coffee ao lado de ${secondaryName} respirando o ar úmido do fim de tarde.`;

      return `${exitMood} A High Street está cinzenta sob a garoa mansa, com poças rasas refletindo os letreiros de tijolo das lojas antes da esquina.\n\nParamos dois segundos debaixo do toldo verde para fechar os casacos antes de cada um seguir seu rumo — e bem na hora em que levanto o rosto para a faixa de pedestres, vejo alguém conhecido parado do outro lado da calçada olhando direto para nós dois.`;
    },
    nextNodeId: 'a9_06_street_encounter',
  },

  a9_06_street_encounter: {
    id: 'a9_06_street_encounter',
    sceneId: 'scene_60_street_encounter',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Sexta, 16:40',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const transparent = Boolean(state.flags.a9_transparente);

      if (transparent) {
        return `${activeName} atravessa a faixa sem pressa com a alça da mochila no ombro, trazendo um alívio calmo no olhar ao te encontrar exatamente onde a mensagem dizia. Troca um cumprimento rápido e tranquilo com ${secondaryName} antes de ${secondaryName} acenar e seguir para o ponto do outro lado da rua.\n\n“Recebi tua mensagem bem quando tava saindo da biblioteca”, ${activeName} comenta parando ao seu lado sob a garoa fina. “Achei bom você ter avisado. A semana no College acabou com você, né?”`;
      }

      return `${activeName} fica imóvel por um segundo na calçada da padaria, o olhar descendo do toldo do Corner Coffee até a proximidade entre você e ${secondaryName}. ${secondaryName} percebe a chegada no mesmo instante, murmura um “a gente se vê segunda no College” apressado demais e dobra a esquina antes que o encontro vire cena.\n\nQuando ${activeName} atravessa o asfalto molhado até parar na sua frente, o sorriso aberto de outros dias desapareceu por completo. “Resolvendo coisa na rua?”, ${activeName} pergunta baixo, a voz contida e cortante de ciúme mal segurado. “Ou você simplesmente não queria que eu soubesse com quem estava lá dentro?”`;
    },
    choices: CAP9_STREET_CHOICES,
  },

  a9_07a_warm_reassurance: {
    id: 'a9_07a_warm_reassurance',
    sceneId: 'scene_61a_warm_reassurance',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Sexta, 16:48',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const active = resolveActivePartner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const honestAdj = g === 'fem' ? 'sincera' : 'sincero';

      if (active === 'olivia') {
        return `Olivia solta o ar devagar e encosta os dedos nos seus sem hesitar, ignorando os pingos frios na manga do casaco. “Não vou mentir que estranhei não te ver no portão do College”, ela admite com um sorriso pequeno e real. “Mas saber na hora que você só parou pra tomar um café tirou qualquer minhoca da minha cabeça. Obrigada por ser ${honestAdj} comigo — faz diferença.”`;
      }
      if (active === 'maya') {
        return `Maya sustenta o seu olhar por um instante e relaxa os ombros antes de dar um toque leve no seu punho fechado. “Eu passei o dia inteiro achando que você tinha sumido de novo”, ela diz baixo, num tom limpo de quem não guarda rancor. “Que bom que não fez mistério. ${dating ? 'Prefiro mil vezes a verdade crua do que ficar adivinhando.' : 'Gosto quando você joga limpo assim.'} Vamos andando?”`;
      }
      if (active === 'ethan') {
        return `Ethan solta um riso baixo de alívio, passando o braço pelo seu ombro por dois segundos para te tirar do vento da esquina. “Cara, eu já tava achando que tinha acontecido alguma merda em casa de novo”, ele confessa sério no meio do caminho. “Valeu por mandar mensagem direto sem esconder nada. Ajuda a não deixar a cabeça inventar história à toa.”`;
      }
      return `Lucas entrelaça devagar os dedos frios nos seus, devolvendo um calor firme no meio da rua molhada. “Quando você não apareceu na saída do College, confesso que bateu um aperto”, ele fala baixo e calmo. “Mas você avisou sem rodeio nenhum. Obrigado por me deixar seguro perto de você mesmo numa semana difícil.”`;
    },
    nextNodeId: 'a9_07c_high_street_walk',
  },

  a9_07b_jealousy_confrontation: {
    id: 'a9_07b_jealousy_confrontation',
    sceneId: 'scene_61b_jealousy_confrontation',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Sexta, 16:48',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    audioCue: 'jealousy',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const active = resolveActivePartner(state);
      const activeName = PARTNER_DISPLAY[active];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const flirted = Boolean(state.flags.a9_flerte_secreto);
      const snapped = Boolean(state.flags.a9_cortou_rua);

      const silenceNote = flirted
        ? `Você nem respondeu à mensagem enquanto ${secondaryName} estava na mesma mesa — e o cheiro quente de café na roupa entrega quanto tempo vocês ficaram lá dentro.`
        : `A mentira rasa de “resolvendo coisa na rua” fica pendurada no ar frio entre vocês dois enquanto ${secondaryName} dobra a esquina.`;

      const pushback = snapped
        ? `O jeito duro como você cortou a pergunta faz ${activeName} travar o maxilar e recuar meio passo na calçada.`
        : `Mesmo sem você levantar a voz, a omissão já fez o estrago.`;

      if (active === 'olivia') {
        return `${silenceNote} ${pushback} Os olhos de Olivia escurecem de mágoa e ciúme contido quando ela puxa a manga do casaco para cobrir os punhos. “Se não tinha nada de mais acontecendo ali com ${secondaryName}, por que escondeu de mim?”, ela pergunta muito baixo antes de dar um passo para trás. “Eu não sei lidar quando você fecha a porta e finge que não tá acontecendo nada.”`;
      }
      if (active === 'maya') {
        return `${silenceNote} ${pushback} Maya não faz escândalo na rua, mas o olhar dela corta limpo quando cruza os braços contra o casaco. “Eu não sou idiota, tá? Vi você saindo do café com ${secondaryName} depois de sumir do College”, ela diz firme e ferida. “O problema não é tomar café com ninguém — é você escolher esconder isso justamente de mim.”`;
      }
      if (active === 'ethan') {
        return `${silenceNote} ${pushback} Ethan passa a mão pelo cabelo molhado e solta uma risada curta, sem graça nenhuma, encarando a vitrine antes de voltar para você. “Sério que você meteu essa desculpa comigo?”, ele fala baixo, com a voz pesada de ciúme e decepção. “Se preferia ficar a sós com ${secondaryName}, pelo menos tinha coragem de dizer em vez de me deixar igual idiota esperando no portão.”`;
      }
      return `${silenceNote} ${pushback} A expressão calma de Lucas fecha inteiro em segundos, deixando só cansaço e uma desconfiança limpa nos olhos dele. “Eu não costumo cobrar onde você vai”, ele diz muito baixo, quase por cima do barulho dos carros na High Street. “Mas você escondeu que estava com ${secondaryName}. Agora qualquer silêncio teu no fim de semana vai soar desse mesmo jeito.”`;
    },
    nextNodeId: 'a9_07c_high_street_walk',
  },

  a9_07c_high_street_walk: {
    id: 'a9_07c_high_street_walk',
    sceneId: 'scene_61c_high_street_walk',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Sexta, 16:54',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const transparent = Boolean(state.flags.a9_transparente);

      if (transparent) {
        return `Vocês sobem a calçada molhada da High Street em passos parelhos, desviando das poças perto das grades baixadas da papelaria e do cheiro de pão quente saindo da padaria da esquina. A conversa vai diminuindo aos poucos até ficar confortável, embora o nome de ${secondaryName} ainda pareça pairar um segundo a mais cada vez que o vento sopra frio entre os prédios.`;
      }

      return `O caminho pela High Street não termina ali — e cada quarteirão de pedra molhada fica mais estreito com ${activeName} andando meio passo afastado do seu ombro. Nenhuma frase preenche o intervalo entre os passos, e o silêncio vai engrossando com cada olhar que ${activeName} desvia para o outro lado da rua sempre que você mexe a mão perto do bolso onde o celular sumiu minutos atrás — como se a imagem de você e ${secondaryName} sob o toldo estivesse andando junto na calçada.`;
    },
    nextNodeId: 'a9_07d_shopwindow_reflection',
  },

  a9_07d_shopwindow_reflection: {
    id: 'a9_07d_shopwindow_reflection',
    sceneId: 'scene_61d_shopwindow_reflection',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · Vitrine da High Street',
    timeLabel: 'Semana 5 · Sexta, 17:01',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const active = resolveActivePartner(state);
      const activeName = PARTNER_DISPLAY[active];
      const transparent = Boolean(state.flags.a9_transparente);

      if (transparent) {
        return `Ao passar diante da vitrine iluminada da livraria antiga, vejo os nossos dois reflexos lado a lado no vidro riscado de chuva. O ombro de ${activeName} encosta de leve no meu por um instante, mas mesmo assim reparo nos meus próprios olhos cansados no vidro — como se metade da minha atenção ainda estivesse trancada lá dentro do café.`;
      }

      return `Na altura da livraria já acesa para o fim da tarde, a vitrine molhada devolve o nosso reflexo inteiro: dois casacos escuros separados por um palmo duro de ar vazio. Percebo os olhos de ${activeName} conferindo no vidro a minha expressão fechada antes de desviarem depressa para a esquina — e o ciúme não dito no rosto ${active === 'olivia' || active === 'maya' ? 'dela' : 'dele'} pesa mais alto do que qualquer palavra que poderia sair aqui na calçada.`;
    },
    nextNodeId: 'a9_07e_parting_corner',
  },

  a9_07e_parting_corner: {
    id: 'a9_07e_parting_corner',
    sceneId: 'scene_61e_parting_corner',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · Esquina da Subida',
    timeLabel: 'Semana 5 · Sexta, 17:08',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Fim de Tarde',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const transparent = Boolean(state.flags.a9_transparente);

      if (transparent) {
        return `Na esquina onde os caminhos se separam para a parte alta do bairro, ${activeName} dá um aperto curto e quente na sua mão antes de ajustar a mochila. “Descansa hoje, tá? Segunda a gente se vê cedo no College.” Você acena devagar, vendo a silhueta dobrar a rua sob a garoa fina.`;
      }

      return `Quando chegam à esquina da subida residencial, ninguém procura desculpa para estender a despedida. ${activeName} apenas inclina a cabeça uma vez, as mãos enterradas até o fundo dos bolsos do casaco. “A gente se fala depois”, solta baixo, sem tocar no seu braço nem confirmar hora nenhuma para o fim de semana, virando a avenida antes que a distância possa ser consertada.`;
    },
    nextNodeId: 'a9_08_evening_return',
  },

  a9_08_evening_return: {
    id: 'a9_08_evening_return',
    sceneId: 'scene_62_evening_return',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Caminho de Casa',
    timeLabel: 'Semana 5 · Sexta, 21:55',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const transparent = Boolean(state.flags.a9_transparente);
      const flirted = Boolean(state.flags.a9_flerte_secreto);
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];

      if (transparent) {
        return `À noite, os postes alaranjados pintam poças longas na volta para casa. O celular no meu bolso tem uma última mensagem curta e calma de ${activeName} desejando bom descanso — um fiapo real de paz depois de dias apertados.\n\nAinda assim, quando passo pela esquina escura antes da minha rua, fica a sensação estranha de ter caminhado na beira de um precipício só por entrar num café depois da aula.`;
      }

      if (flirted) {
        return `A noite cai fechada sobre Westbridge e a rua inteira parece vazia demais debaixo das luzes amarelas. No bolso, o celular continua em silêncio — nenhuma mensagem nova de ${activeName} desde a briga na High Street, só o lembrete incômodo do toque de ${secondaryName} sobre a mesa do Corner Coffee batendo contra o estômago vazio.`;
      }

      return `Subo a rua escura sob os postes alaranjados com o peito apertado e a tela do celular ainda silenciosa no fundo do bolso. Depois do encontro na High Street, ${activeName} não mandou mais nenhuma palavra — e esse silêncio pesa muito mais do que qualquer discussão aberta.`;
    },
    nextNodeId: 'a9_08a_front_hall_silence',
  },

  a9_08a_front_hall_silence: {
    id: 'a9_08a_front_hall_silence',
    sceneId: 'scene_62a_front_hall_silence',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Entrada',
    timeLabel: 'Semana 5 · Sexta, 22:18',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const transparent = Boolean(state.flags.a9_transparente);
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];

      if (transparent) {
        return 'Penduro o casaco ainda úmido no gancho do corredor de entrada e escuto apenas o zumbido baixo da geladeira na cozinha escura. A casa dorme quieta, mas não consigo tirar da ponta dos dedos o cansaço pesado da semana inteira no College antes de subir a escada.';
      }

      return `Penduro o casaco úmido no gancho da entrada e tiro o celular do bolso só mais uma vez sob a luz fria do corredor. Nenhuma notificação de ${activeName} — só o horário escuro na tela preta refletindo o contorno pálido do meu próprio rosto antes de eu subir a escada em silêncio.`;
    },
    nextNodeId: 'a9_09_bedroom_ceiling',
  },

  a9_09_bedroom_ceiling: {
    id: 'a9_09_bedroom_ceiling',
    sceneId: 'scene_62b_bedroom_ceiling',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Sexta, 22:58',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const transparent = Boolean(state.flags.a9_transparente);

      if (transparent) {
        return `Deito olhando para as sombras da chuva correndo no teto do quarto. Mesmo tendo agido direito com a mensagem, não consigo apagar a lembrança nítida da forma como ${secondaryName} me olhou por cima da mesa antes de o celular vibrar — e a ideia incômoda de que alguma coisa dentro de mim gostou daquela pausa fora de hora.`;
      }

      return `Deito vestido em cima da colcha olhando para a mancha amarela do poste no teto. A cena da High Street e a mesa estreita com ${secondaryName} voltam em loop sem parar — o som da tela silenciada na madeira, o toldo molhado e o jeito como deixei o ciúme tomar o lugar da minha própria voz antes de apagar a luz.`;
    },
    nextNodeId: 'a9_10_aura_jealousy_seed',
  },

  a9_10_aura_jealousy_seed: {
    id: 'a9_10_aura_jealousy_seed',
    sceneId: 'scene_63_aura_jealousy_seed',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Sexta, 23:12',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const transparent = Boolean(state.flags.a9_transparente);
      const flirted = Boolean(state.flags.a9_flerte_secreto);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (transparent) {
        return `Hoje você escapou por um milímetro. Mandou a resposta certinha para ${activeName}, limpou a mesa na hora exata e voltou para o quarto achando que sinceridade resolve o que está fermentando debaixo dessa pele. Só reparou no jeito como ${secondaryName} te olhou antes da mensagem chegar? Ninguém te escuta assim de graça — e segunda-feira, no corredor do College, você vai perceber o quanto um sorriso tranquilo dura pouco quando todo mundo começa a olhar para o seu rosto.`;
      }

      if (flirted) {
        return `Olha só para o que você fez hoje à tarde em menos de dez minutos. Deixou ${activeName} falando com uma tela muda no bolso para segurar a mão de ${secondaryName} debaixo de um toldo qualquer e ainda saiu jurando que estava sob controle. Agora tem ciúme azedo de um lado, segredo quente do outro e um fim de semana inteiro para essa culpa apodrecer no escuro. Segunda-feira no College vai ser lindo — todo mundo já sente o cheiro da rachadura antes mesmo de você abrir o armário.`;
      }

      return `Um simples café e você já começou a esconder endereço de ${activeName} como quem carrega culpa pronta no bolso. Achou mesmo que virar o celular para baixo na mesa faria a cena desaparecer na High Street? Agora plantou a dúvida exata na cabeça de quem mais te conhecia, deixou ${secondaryName} vendo o seu medo de perto e voltou ${aloneAdj} para este quarto quieto. Espera só até segunda-feira no corredor do College — quando a dúvida vira ciúme, ela não fica só entre dois nomes.`;
    },
    endOfChapter: 9,
  },

  // =========================================================================
  // CAPÍTULO 10 — Ruído Sob a Pele (Clímax do Ato II)
  // =========================================================================

  a10_01_corridor_paranoia: {
    id: 'a10_01_corridor_paranoia',
    sceneId: 'scene_65_corridor_paranoia',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 6 · Segunda, 09:18',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const jealousyActive = Boolean(
        state.flags.romance_ciumes_ativo ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );
      const weekendEcho = jealousyActive
        ? 'Depois de um sábado e domingo praticamente mudos no celular, chego ao College com os ombros travados desde o portão.'
        : 'Mesmo tentando convencer a cabeça de que sexta terminou em paz, o fim de semana inteiro pareceu curto demais para descansar.';

      return `${weekendEcho}\n\nQuando empurro as portas duplas do corredor principal, o som de vozes, tênis no linóleo e portas de armário batendo parece alto demais, raspando direto atrás das têmporas. Perto do mural, Chloe e Noah interrompem a conversa por meio segundo enquanto eu me aproximo — e dois alunos do outro lado viram o pescoço na minha direção ao mesmo tempo.`;
    },
    nextNodeId: 'a10_01a_corridor_whispers',
  },

  a10_01a_corridor_whispers: {
    id: 'a10_01a_corridor_whispers',
    sceneId: 'scene_65a_corridor_whispers',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 6 · Segunda, 09:19',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Desde que abri os olhos no quarto às sete e meia — sentindo os lençóis torcidos como se eu tivesse dormido em guarda — até o trajeto inteiro pela High Street sob olhares rápidos nos pontos de ônibus, tudo hoje parece empurrar contra o peito. Aqui dentro, os sussurros abafados atrás das portas de metal dos armários se juntam num murmúrio contínuo que nunca termina de dizer meu nome inteiro.',
    nextNodeId: 'a10_02_corridor_pressure',
  },

  a10_02_corridor_pressure: {
    id: 'a10_02_corridor_pressure',
    sceneId: 'scene_66_corridor_pressure',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Armários',
    timeLabel: 'Semana 6 · Segunda, 09:21',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'chloe', active: false },
    rightChar: { id: 'noah', active: false },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const jealousyActive = Boolean(
        state.flags.romance_ciumes_ativo ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );

      const paranoiaDetail = jealousyActive
        ? `Noah fecha o caderno devagar quando seus olhos cruzam os dele, e na cabeça martela a certeza súbita de que o corredor inteiro já comentou a cena da High Street ou sabe da sua saída com ${secondaryName}.`
        : 'Chloe ergue uma sobrancelha ao reparar nas olheiras fundas debaixo dos seus olhos, e o zumbido das lâmpadas fluorescentes cresce até abafar o resto do corredor.';

      return `${paranoiaDetail} A garganta fecha de golpe. As paredes metálicas dos armários parecem estreitar meio metro de cada lado enquanto o som de passos volta multiplicado dentro do ouvido.`;
    },
    choices: CAP10_CORRIDOR_CHOICES,
    auraInterference: {
      mode: 'breathe',
      forcedNegativeChoiceId: 'a10_ceder_paranoia',
      whisper: 'Todo mundo no corredor já reparou na sua cara. Fecha a boca antes de piorar.',
    },
  },

  a10_03a_corridor_snap: {
    id: 'a10_03a_corridor_snap',
    sceneId: 'scene_67a_corridor_snap',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 6 · Segunda, 09:23',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: () =>
      'Sua mochila bate seco na porta de um armário aberto quando você corta caminho sem olhar para ninguém. Chloe abaixa a mão que começava um aceno, genuinamente assustada com o tranco brusco. “Ei... tá tudo bem aí?” Você já dobrou o bloco sem responder, mas o pior não é fugir da pergunta — é ouvir atrás das suas costas o corredor inteiro realmente baixar a voz para comentar o que acabou de ver.',
    nextNodeId: 'a10_03c_classroom_dread',
  },

  a10_03b_corridor_held: {
    id: 'a10_03b_corridor_held',
    sceneId: 'scene_67b_corridor_held',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 6 · Segunda, 09:23',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: () =>
      'Você puxa o ar devagar até sentir os pés assentarem no chão frio do College e devolve um aceno curto e normal para Chloe antes de empurrar a porta da sala. “Bom dia — esqueci o caderno no armário do bloco de baixo”, ela comenta natural para Noah enquanto os dois voltam para a própria folha. O paredão de olhares volta a ser só um corredor comum de segunda-feira, embora suas mãos continuem geladas dentro das mangas.',
    nextNodeId: 'a10_03c_classroom_dread',
  },

  a10_03c_classroom_dread: {
    id: 'a10_03c_classroom_dread',
    sceneId: 'scene_67c_classroom_dread',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Biblioteca de Westbridge · Mesas de Estudo',
    timeLabel: 'Semana 6 · Segunda, 11:32',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Biblioteca de Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const jealousyTriggered = Boolean(
        state.flags.romance_ciumes_ativo ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );

      if (jealousyTriggered) {
        return `Na janela antes do almoço, atravesso a rua até a Biblioteca de Westbridge tentando escapar do barulho do corredor e fingir que preciso revisar os fichamentos em paz. Entre as estantes altas e as luminárias verdes de mesa, cruzo o olhar com ${secondaryName} a duas fileiras de distância — um aceno rápido, quase contido demais, que morre no mesmo instante em que ${activeName} passa pela porta de vidro logo atrás. O silêncio da sala de leitura pesa o dobro entre as cadeiras.`;
      }

      return `Na janela antes do almoço, atravesso até a Biblioteca de Westbridge para tentar respirar longe do zumbido das lâmpadas do College. Sento num canto mais isolado entre as estantes altas de madeira, mas mesmo aqui cada folha virada e cada cadeira arrastada parecem amplificadas demais atrás das orelhas — até notar Olivia e Ethan estudando algumas mesas à frente no mesmo silêncio tenso.`;
    },
    nextNodeId: 'a10_03c1_clara_check',
  },

  a10_03c1_clara_check: {
    id: 'a10_03c1_clara_check',
    sceneId: 'scene_67c1_clara_check',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Biblioteca de Westbridge · Mesas de Estudo',
    timeLabel: 'Semana 6 · Segunda, 11:38',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'clara',
    speakerDisplay: () => 'Profa. Clara',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'clara', active: true },
    text: () =>
      'Enquanto você olha para a mesma página aberta sem conseguir sair do segundo parágrafo, passos leves param ao lado da mesa de carvalho. A Profa. Clara apoia dois volumes de Literatura sob o braço e baixa um pouco a voz para não cortar o silêncio da ala.\n\n“Bom dia. Passei só pra devolver esses exemplares e reparei nessas olheiras aí — o começo do semestre em Westbridge às vezes cobra caro demais em silêncio. Não precisa entregar nada hoje além do ritmo que couber no seu dia, tudo bem? Se precisar conversar ou ajustar algum prazo do College, minha sala fica aberta depois das aulas, sem cobrança nenhuma.”',
    nextNodeId: 'a10_03c2_library_olivia_past',
  },

  a10_03c2_library_olivia_past: {
    id: 'a10_03c2_library_olivia_past',
    sceneId: 'scene_67c2_library_olivia_past',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Biblioteca de Westbridge · Ala Silenciosa',
    timeLabel: 'Semana 6 · Segunda, 11:44',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'olivia',
    speakerDisplay: () => 'Olivia',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'olivia', active: true },
    text: (_g: Gender, state: GameState) => {
      const active = resolveActivePartner(state);
      const secondary = resolveSecondaryPartner(state);
      const isCloseToOlivia = active === 'olivia' || secondary === 'olivia';
      const jealousyTriggered = Boolean(
        state.flags.romance_ciumes_ativo ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );

      const lead = isCloseToOlivia
        ? `Quando a porta pesada da ala de estudo bate seco atrás de um aluno que sai correndo, Olivia dá um tranco curto nos ombros e aperta a caneta até os nós dos dedos ficarem brancos. Mesmo com o clima atravessado entre vocês${
            jealousyTriggered ? ' desde sexta-feira' : ''
          }, ela baixa os olhos para o caderno aberto antes de soltar o ar devagar.`
        : 'Quando a porta pesada da ala de estudo bate seco atrás de um aluno apressado, Olivia — que devolvia um livro na prateleira ao lado da sua mesa — estaca no lugar, com os nós dos dedos brancos agarrando a capa dura contra o peito.';

      return `${lead}\n\n“Desculpa... eu sempre travo quando batem porta assim do nada”, ela murmura quase sem voz, encostando o quadril na estante de carvalho. “Quando meus pais se divorciaram lá em casa, nunca teve gritaria nem prato quebrado. Foi tudo educado, em voz baixa, com portas do quarto fechando devagar toda noite — até uma manhã em que metade do armário já tava vazio e ninguém tinha me avisado.”\n\nOlivia ergue o olhar cansado para você, segurando a alça da bolsa com firmeza. “É por isso que eu entro em pânico quando alguém fecha a porta ou fica mudo sem explicar nada. O silêncio pra mim nunca é só descanso — sempre parece o minuto antes de alguém sumir.”`;
    },
    nextNodeId: 'a10_03c3_library_ethan_past',
  },

  a10_03c3_library_ethan_past: {
    id: 'a10_03c3_library_ethan_past',
    sceneId: 'scene_67c3_library_ethan_past',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Biblioteca de Westbridge · Mesa do Fundo',
    timeLabel: 'Semana 6 · Segunda, 11:52',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'ethan',
    speakerDisplay: () => 'Ethan',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'ethan', active: true },
    text: (_g: Gender, state: GameState) => {
      const active = resolveActivePartner(state);
      const isEthanActive = active === 'ethan';
      const opener = isEthanActive
        ? 'Duas mesas adiante, Ethan ainda está rígido por causa da distância do fim de semana, mas quando derruba uma pilha inteira de fichas de revisão no tapete gasto, solta na hora uma piada seca sobre ter dormido três horas à base de café frio — até a risada morrer no meio do peito.'
        : 'Na mesa vizinha, Ethan derruba uma pilha grossa de fichas de revisão e solta na hora uma piada rápida sobre sobreviver à base de café frio e desespero pré-vestibular — até você reparar nas olheiras fundas e no tremor leve da mão dele ao recolher os cartões.';

      return `${opener}\n\nEle passa os dedos pelo cabelo e abaixa o tom para não levar bronca da bibliotecária, admitindo sem o sorriso ensaiado de sempre: “Meu irmão mais velho carregou a expectativa inteira da minha família pra entrar na universidade que meu pai queria. Aguentou dois meses no primeiro semestre antes de estourar e voltar pra casa sem conseguir sair do quarto por semanas.”\n\nEthan bate a ponta do lápis uma vez contra a margem do livro de história, tentando devolver o ar leve que já não cola direito. “Desde então parece que todo mundo em casa olha pra mim contando quantas horas eu estudo pra provar que não vou quebrar também. Se eu não fizer piada com o cansaço primeiro, alguém vai perceber o quanto eu tô moído por dentro.”`;
    },
    nextNodeId: 'a10_03d_jealousy_spark',
  },

  a10_03d_jealousy_spark: {
    id: 'a10_03d_jealousy_spark',
    sceneId: 'scene_67d_jealousy_spark',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Mural do Bloco B',
    timeLabel: 'Semana 6 · Segunda, 13:01',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'jealousy',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const jealousyTriggered = Boolean(
        state.flags.romance_ciumes_ativo ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );

      if (jealousyTriggered) {
        return `Perto do mural verde antes da escada, ${activeName} já está esperando com a pasta apertada contra o peito e o olhar preso direto no ponto do corredor onde ${secondaryName} acabou de passar. “Não finge que não me viu ali atrás”, ${activeName} diz baixo, a voz tremendo de ciúme acumulado desde sexta no Corner Coffee. “Você passa o fim de semana inteiro ${g === 'fem' ? 'calada' : 'calado'}, troca aquele olhar de longe e depois atravessa o College como se eu fosse só mais um móvel no caminho?”`;
      }

      return `Perto do mural verde antes da escada, ${activeName} para na sua frente tentando ler o seu rosto cansado debaixo da luz branca do teto. “Você passou o intervalo da manhã inteiro olhando para o chão”, ${activeName} murmura baixo antes de puxar você para o canto menos barulhento junto ao corrimão.`;
    },
    nextNodeId: 'a10_04_partner_fallout',
  },

  a10_04_partner_fallout: {
    id: 'a10_04_partner_fallout',
    sceneId: 'scene_68_partner_fallout',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Fim do Corredor',
    timeLabel: 'Semana 6 · Segunda, 13:05',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'jealousy',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const active = resolveActivePartner(state);
      const activeName = PARTNER_DISPLAY[active];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const jealousyTriggered = Boolean(
        state.flags.romance_ciumes_ativo ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );
      const snappedCorridor = Boolean(state.flags.a10_cedeu_paranoia);
      const quietAdj = g === 'fem' ? 'calada' : 'calado';

      const corridorNote = snappedCorridor
        ? `No fim da manhã, perto da saída da escada do bloco B, ${activeName} intercepta seu caminho antes que você suma pelo portão dos fundos outra vez.`
        : `Na troca do almoço, quando o corredor finalmente esvazia um pouco perto da escada do bloco B, ${activeName} segura de leve a alça da sua mochila para você parar por um minuto.`;

      if (jealousyTriggered) {
        if (active === 'olivia') {
          return `${corridorNote} Os olhos de Olivia estão cansados e marcados por um ciúme que não passou no fim de semana. “Desde sexta no Corner Coffee parece que você tá levantando uma parede entre a gente”, ela diz baixo, mantendo o rosto perto para ninguém mais no College ouvir. “Quando você olha pra mim parece que tá em outro lugar — ou pensando em ${secondaryName}. Por que você tá se afastando de mim assim?”`;
        }
        if (active === 'maya') {
          return `${corridorNote} Maya apoia as costas no batente da escada e encara você direto, sem deixar a voz subir acima do ruído distante do pátio. “Chega de fingir que sexta não existiu”, ela fala firme, com uma dor nítida por trás da postura dura. “Você escondeu o café com ${secondaryName}, passou o fim de semana inteiro ${quietAdj} e hoje mal olha na minha cara no corredor. Por que você tá se afastando?”`;
        }
        if (active === 'ethan') {
          return `${corridorNote} Ethan não tenta suavizar nada com sorriso desta vez — a expressão dele está fechada e tensa depois de dois dias de respostas curtas no celular. “Eu tentei te dar espaço desde sexta, mas isso aqui já tá ridículo”, ele diz baixo e direto. “Desde o papo com ${secondaryName} você tá fugindo de mim pelos cantos do College. Me fala na cara: por que você tá puxando o freio desse jeito?”`;
        }
        return `${corridorNote} Lucas solta o ar devagar, os dedos apertando a própria pasta antes de levantar os olhos magoados para os seus. “Eu passei o fim de semana inteiro tentando não deixar a cena de sexta virar paranoia minha”, ele admite muito baixo no corredor quase vazio. “Mas hoje você mal responde, mal olha pra mim... por que tá se afastando justo quando eu tô tentando entender?”`;
      }

      return `${corridorNote} Mesmo sem briga aberta desde sexta, ${activeName} lê a palidez nos seus ombros e o jeito como você vem evitando cruzar o corredor o dia inteiro. “Ei... você sumiu das conversas de manhã e parece que tá segurando a respiração pra passar pela porta”, ${activeName} murmura ${active === 'olivia' || active === 'maya' ? 'preocupada' : 'preocupado'}, tocando de leve o seu braço. “Por que você tá se fechando desse jeito de novo?”`;
    },
    choices: CAP10_FALLOUT_CHOICES,
  },

  a10_05a_fragile_truce: {
    id: 'a10_05a_fragile_truce',
    sceneId: 'scene_69a_fragile_truce',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Escada',
    timeLabel: 'Semana 6 · Segunda, 13:11',
    period: 'school',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'narrator',
    speakerDisplay: () => 'Escada · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const active = resolveActivePartner(state);
      const activeName = PARTNER_DISPLAY[active];
      const isActiveFem = active === 'olivia' || active === 'maya';
      const jealousyTriggered = Boolean(
        state.flags.romance_ciumes_ativo ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );

      if (jealousyTriggered) {
        return `${activeName} fica em silêncio por alguns segundos pesados, digerindo cada palavra sem fingir que a mágoa de sexta evaporou mágica e fácil. Mesmo assim, a rigidez nos ombros cede um pouco quando seus olhos não fogem ${isActiveFem ? 'dos dela' : 'dos dele'}. “Eu ainda tô tentando confiar no que você diz agora”, ${activeName} responde baixo, tocando de leve seus dedos antes do sinal tocar. “Mas pelo menos você parou de correr. Hoje à noite não some sem dar notícia.”`;
      }

      return `${activeName} aperta firme a sua mão por dois segundos inteiros junto ao corrimão antes do sinal da tarde bater. “${isActiveFem ? 'Obrigada' : 'Obrigado'} por não mentir dizendo que tá tudo ótimo”, ${activeName} murmura com cuidado real. “Eu fico de olho no celular hoje à noite — não carrega essa semana no escuro.”`;
    },
    nextNodeId: 'a10_05c_high_street_afternoon',
  },

  a10_05b_cold_distance: {
    id: 'a10_05b_cold_distance',
    sceneId: 'scene_69b_cold_distance',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 6 · Segunda, 13:11',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      return `As palavras secas caem como metal no piso frio do corredor. ${activeName} recua meio passo e fecha o rosto por completo — sem discutir, sem correr atrás enquanto você passa pela porta dupla no fim do bloco B. Quando você vira a esquina do pátio, a única coisa que acompanha seus passos até a rua é a certeza gelada de ter quebrado mais uma ponte antes da noite cair.`;
    },
    nextNodeId: 'a10_05c_high_street_afternoon',
  },

  a10_05c_high_street_afternoon: {
    id: 'a10_05c_high_street_afternoon',
    sceneId: 'scene_69c_high_street_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 6 · Segunda, 16:20',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Na volta pela High Street, a tarde cinzenta parece estreitar a calçada inteira. Passo rápido diante do toldo do Corner Coffee sem olhar para dentro da vitrine, mas cada risada solta no ponto de ônibus e cada rosto que vira ao som dos carros soa como se estivesse comentando o que aconteceu no corredor do College. Aperto o passo até a subida das casas com a nuca queimando de vigilância.',
    nextNodeId: 'a10_05d_living_room_evening',
  },

  a10_05d_living_room_evening: {
    id: 'a10_05d_living_room_evening',
    sceneId: 'scene_69d_living_room_evening',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 6 · Segunda, 20:35',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'À noite, quando desço só para encher um copo d’água, minha mãe e meu pai abaixam o tom perto da cozinha mais uma vez — e o quadro apoiado em cima da caixa na sala parece ter girado dois dedos para o lado desde ontem. Não pergunto nada a ninguém. Subo a escada devagar antes que qualquer um deles repare no tremor leve nas minhas mãos.',
    nextNodeId: 'a10_05e_bedroom_restless',
  },

  a10_05e_bedroom_restless: {
    id: 'a10_05e_bedroom_restless',
    sceneId: 'scene_69e_bedroom_restless',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:35',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No quarto apagado, ando duas vezes entre a porta trancada e a janela fria olhando o chão de madeira por puro reflexo. O zumbido baixo atrás dos olhos não diminuiu com o silêncio da casa — pelo contrário, parece preencher cada metro quadrado entre as paredes como se alguém estivesse esperando eu finalmente parar quieto.',
    nextNodeId: 'a10_06_bedroom_midnight',
  },

  a10_06_bedroom_midnight: {
    id: 'a10_06_bedroom_midnight',
    sceneId: 'scene_70_bedroom_midnight',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:44',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const closedPartner = Boolean(state.flags.a10_fechou_parceiro);
      const intro = closedPartner
        ? 'O quarto está escuro e mudo depois de uma noite inteira sem trocar uma palavra no jantar nem receber mensagem nenhuma na tela.'
        : 'Mesmo depois de tentar manter a paz no corredor do College, o silêncio dentro do quarto à noite volta com o mesmo peso frio nos ombros.';

      return `${intro} Sento na beira da cama sob a faixa pálida do poste da rua atravessando a janela e pego o celular apenas para conferir o despertador de terça-feira.\n\nQuando desbloqueio o aparelho, a barra do aplicativo de mensagens exibe um marcador laranja piscando ao lado do nome de um contato — um rascunho não enviado que não estava ali antes de eu sair de casa hoje cedo.`;
    },
    nextNodeId: 'a10_06a_thread_scroll',
  },

  a10_06a_thread_scroll: {
    id: 'a10_06a_thread_scroll',
    sceneId: 'scene_70a_thread_scroll',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:45',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      return `Meu polegar trava por um segundo sobre o ícone laranja ao lado da conversa de ${activeName}. Antes de tocar na caixa de texto, rolo devagar as últimas mensagens de sexta e do fim de semana — respostas curtas demais, horas espaçadas, silêncios inteiros entre os dois — tentando provar para mim mesmo que não esqueci de ter aberto aquela janela no meio da madrugada.`;
    },
    nextNodeId: 'a10_07_ghost_draft',
  },

  a10_07_ghost_draft: {
    id: 'a10_07_ghost_draft',
    sceneId: 'scene_71_ghost_draft',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:46',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Rascunho Fantasma · 03:42',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const hidCafe = Boolean(state.flags.a9_escondeu_encontro || state.flags.a9_flerte_secreto);
      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';

      const cafeLine = hidCafe
        ? ` Não adianta ficar rondando o que aconteceu com ${secondaryName} no Corner Coffee nem medir cada palavra no corredor do College.`
        : ' Não adianta ficar esperando por mim perto da escada do College tentando ler minha cara entre as aulas.';

      return `Você toca no campo cinza para abrir a conversa de ${activeName}. O registro do sistema marca a gravação do texto às 03:42 da última madrugada — uma hora em que você tem certeza absoluta de que o aparelho estava pousado longe da cama.\n\nAs letras brancas na tela usam a sua pontuação exata, limpa demais, sem nenhum erro de digitação: “Para de tentar me puxar de volta quando eu fecho a porta.${cafeLine} Você só gosta da parte minha que ainda finge normalidade dentro dessa casa — se continuar chegando perto, eu ${selfPronoun} vou cortar tudo antes que você veja o que sobrou aqui dentro.”`;
    },
    nextNodeId: 'a10_07a_draft_details',
  },

  a10_07a_draft_details: {
    id: 'a10_07a_draft_details',
    sceneId: 'scene_71a_draft_details',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:47',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O horário salvo — 03:42 — bate frio contra o peito igual ao aviso dos meus pais sobre os passos no corredor de cima. Não há letra trocada, não há corretor falhando, não há nenhum sinal de sono na frase inteira: quem digitou aquilo sabia exatamente onde cada vírgula feria mais fundo e parou a um toque do botão de enviar.',
    nextNodeId: 'a10_08_draft_reaction',
  },

  a10_08_draft_reaction: {
    id: 'a10_08_draft_reaction',
    sceneId: 'scene_72_draft_reaction',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:48',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O brilho frio da tela arde nos olhos enquanto o polegar paira imóvel acima do botão de excluir. Eu não escrevi nenhuma linha dessas consciente — mas cada vírgula ali soa assustadoramente como o tipo de frase que eu só pensaria quando ninguém está olhando.',
    choices: CAP10_DRAFT_CHOICES,
  },

  a10_09_act2_threshold: {
    id: 'a10_09_act2_threshold',
    sceneId: 'scene_73_act2_threshold',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:54',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const deleted = Boolean(state.flags.a10_apagou_rascunho);
      const draftAction = deleted
        ? 'Mesmo depois de apagar cada letra do rascunho e virar o celular contra a madeira da escrivaninha, a frase inteira continua acesa atrás das pálpebras fechadas.'
        : 'A imagem salva na galeria pesa no aparelho como uma confissão assinada por outra mão que usa as minhas digitais.';

      return `${draftAction} O zumbido baixo do aquecedor no canto do quarto parece entrar em fase com o pulso na minha garganta. Por duas semanas inteiras achei que o estranhamento vinha do corredor do College, dos olhares na rua ou das portas trancadas de madrugada.\n\nNo vidro escuro da janela do quarto, o meu reflexo imóvel não acompanha o instante exato em que eu abaixo os ombros.`;
    },
    nextNodeId: 'a10_09a_mirror_and_window',
  },

  a10_09a_mirror_and_window: {
    id: 'a10_09a_mirror_and_window',
    sceneId: 'scene_73a_mirror_and_window',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:57',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Fico imóvel olhando para o vidro escuro da janela, sem coragem nem de piscar. O meu próprio reflexo continua parado lá no contorno da noite, os ombros mais altos do que os meus e a boca fechada numa calma que não me pertence — e quando o ar finalmente sai pelos meus dentes, o som parece vir de dentro das costelas antes mesmo da minha voz.',
    nextNodeId: 'a10_10_act2_finale',
  },

  a10_10_act2_finale: {
    id: 'a10_10_act2_finale',
    sceneId: 'scene_74_act2_finale',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 6 · Segunda, 23:59',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActivePartner(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondaryPartner(state)];
      const corridorSnapped = Boolean(state.flags.a10_cedeu_paranoia);
      const closedPartner = Boolean(state.flags.a10_fechou_parceiro);
      const deletedDraft = Boolean(state.flags.a10_apagou_rascunho);
      const jealousyActive = Boolean(
        state.flags.romance_ciumes_ativo ||
          state.flags.a9_escondeu_encontro ||
          state.flags.a9_flerte_secreto,
      );
      const lockedAdj = g === 'fem' ? 'trancada' : 'trancado';
      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';

      const corridorRead = corridorSnapped
        ? 'Hoje de manhã bastou um corredor cheio no College para você empurrar armário e provar para todo mundo que não aguenta dois segundos de olhar atravessado.'
        : 'Hoje de manhã você até conseguiu respirar fundo e fingir compostura diante da Chloe — mas só até chegar na beira da escada e sentir a pele inteira pinicar de novo.';

      const bondRead = closedPartner
        ? `No almoço, fez o serviço completo com ${activeName}: fechou a cara, recusou explicação e empurrou para longe quem ainda tentava alcançar a tua mão${
            jealousyActive ? ` depois do que plantou com ${secondaryName} na sexta` : ''
          }.`
        : `No almoço, ainda tentou remendar com ${activeName} usando meias palavras${
            jealousyActive ? ` enquanto a sombra do café com ${secondaryName} continua apodrecendo entre vocês dois` : ''
          }, como se prometer não sumir apagasse o rascunho de 03:42.`;

      const draftRead = deletedDraft
        ? 'E agora apagou o rascunho fantasma às pressas achando que limpar a tela muda quem escreveu aquelas linhas.'
        : 'E agora tirou print do rascunho das 03:42 como se guardar prova fosse impedir o que já escreve usando teus próprios dedos.';

      return `${corridorRead} ${bondRead} ${draftRead}\n\nPara de olhar para a porta do quarto ou para os corredores do College procurando de onde vem o barulho. Não há ninguém escondido no andar de baixo nem murmurando atrás dos armários. O ruído mora exatamente sob a tua pele, fala com a tua própria calma de madrugada e acaba de tomar espaço demais dentro dessa casa para você continuar fingindo que está no controle de si ${selfPronoun}. Pode apagar a luz — o quarto já está ${lockedAdj} do lado certo.`;
    },
    endOfChapter: 10,
  },
};
