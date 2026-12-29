import type { ChoiceOption, GameState, Gender, RomancePartnerId, StoryNode } from '../types';
import { resolveAct4Partner } from './act4';
import { PARTNER_DISPLAY, resolveSecondaryPartner } from './act9_10';

export const CAP11_START_NODE_ID = 'a11_01_dusk_temptation';
export const CAP12_START_NODE_ID = 'a12_01_morning_guilt';
export const CAP13_START_NODE_ID = 'a13_01_corridor_echo';

const ALL_PARTNERS: readonly RomancePartnerId[] = ['olivia', 'maya', 'ethan', 'lucas'];

const PARTNER_META: Record<RomancePartnerId, { withArticle: string; thanks: string }> = {
  olivia: { withArticle: 'a Olivia', thanks: 'obrigada' },
  maya: { withArticle: 'a Maya', thanks: 'obrigada' },
  ethan: { withArticle: 'o Ethan', thanks: 'obrigado' },
  lucas: { withArticle: 'o Lucas', thanks: 'obrigado' },
};

function resolveActiveOrPrimary(state: GameState): RomancePartnerId {
  return state.romance?.activePartner ?? resolveAct4Partner(state);
}

function resolveSecondary(state: GameState): RomancePartnerId {
  const primary = resolveActiveOrPrimary(state);
  if (state.romance?.affairPartner && state.romance.affairPartner !== primary) {
    return state.romance.affairPartner;
  }
  return resolveSecondaryPartner(state);
}

function isPlayerDating(state: GameState): boolean {
  return Boolean(state.flags.romance_namorando || state.romance?.activePartner);
}

function isPlayerBetrayed(state: GameState): boolean {
  return Boolean(state.flags.romance_traiu || state.romance?.betrayed);
}

const CAP11_CONFESSION_CHOICES: ChoiceOption[] = [
  ...ALL_PARTNERS.flatMap((active) =>
    ALL_PARTNERS.filter((secondary) => secondary !== active).flatMap((secondary): ChoiceOption[] => [
      {
        id: 'a11_fiel',
        text: (g: Gender) =>
          `“Eu gosto muito de você como ${g === 'fem' ? 'amiga' : 'amigo'}, ${PARTNER_DISPLAY[secondary]}... mas eu tô com ${PARTNER_META[active].withArticle}. Não seria justo cruzar essa linha.”`,
        condition: (state: GameState) =>
          isPlayerDating(state) &&
          resolveActiveOrPrimary(state) === active &&
          resolveSecondary(state) === secondary,
        nextNodeId: 'a11_04a_loyal_boundary',
        flagToSet: 'a11_fiel',
        trustDelta: { partner: active, delta: 20 },
        jealousyDelta: { partner: active, delta: -15 },
        auraDelta: { isolation: -3, selfNegation: -4, disconnection: -3 },
        decisionId: 'dec_a11_segunda_chave',
        auditNote: `Mesmo sem forças sob a chuva, você respeitou seu compromisso com ${PARTNER_DISPLAY[active]} e colocou um limite claro diante de ${PARTNER_DISPLAY[secondary]}.`,
      },
      {
        id: 'a11_trair',
        text: () =>
          `Não recuar. Segurar a manga molhada de ${PARTNER_DISPLAY[secondary]} no canto escuro do café e corresponder ao beijo antes que a razão volte.`,
        condition: (state: GameState) =>
          isPlayerDating(state) &&
          resolveActiveOrPrimary(state) === active &&
          resolveSecondary(state) === secondary,
        nextNodeId: 'a11_04b_secret_kiss',
        flagToSet: 'a11_traiu',
        isNegativeOption: true,
        betrayalEvent: { type: 'cheat', withPartner: secondary },
        auraDelta: { selfNegation: 15, resentment: 10 },
        decisionId: 'dec_a11_segunda_chave',
        auditNote: `Você cedeu ao impulso na penumbra do Corner Coffee e traiu ${PARTNER_DISPLAY[active]} com ${PARTNER_DISPLAY[secondary]}.`,
      },
    ]),
  ),
  ...ALL_PARTNERS.flatMap((secondary): ChoiceOption[] => [
    {
      id: 'a11_aceitar_solteiro',
      text: () =>
        `“Se você tiver certeza mesmo com toda a minha bagunça recente... eu também não quero mais ficar fugindo disso. Vamos tentar juntos, ${PARTNER_DISPLAY[secondary]}.”`,
      condition: (state: GameState) =>
        !isPlayerDating(state) && resolveSecondary(state) === secondary,
      nextNodeId: 'a11_04c_single_start',
      flagToSet: 'romance_namorando',
      romanceShift: {
        partner: secondary,
        stage: 'dating',
        beat: 'a11_04c_single_start',
      },
      trustDelta: { partner: secondary, delta: 15 },
      auraDelta: { isolation: -5, disconnection: -4 },
      decisionId: 'dec_a11_segunda_chave',
      auditNote: `Sem compromisso prévio, você baixou a guarda sob a chuva e começou um namoro real com ${PARTNER_DISPLAY[secondary]}.`,
    },
    {
      id: 'a11_recusar_solteiro',
      text: () =>
        `“Desculpa, ${PARTNER_DISPLAY[secondary]}... minha cabeça tá num lugar péssimo agora. Eu não posso prometer presença pra ninguém.”`,
      condition: (state: GameState) =>
        !isPlayerDating(state) && resolveSecondary(state) === secondary,
      nextNodeId: 'a11_04d_single_guarded',
      flagToSet: 'a11_ficou_fechado',
      auraDelta: { disconnection: 4 },
      decisionId: 'dec_a11_segunda_chave',
      auditNote: `Mesmo livre para começar algo novo com ${PARTNER_DISPLAY[secondary]}, você manteve a porta trancada por medo do próprio desgaste.`,
    },
  ]),
];

const CAP12_TABLE_CHOICES: ChoiceOption[] = [
  {
    id: 'a12_apagar_tudo',
    text: () =>
      'Apagar a conversa inteira, silenciar o contato e virar o celular de tela para baixo antes que alguém note.',
    condition: (state: GameState) => isPlayerBetrayed(state),
    nextNodeId: 'a12_03a_deleted_thread',
    flagToSet: 'a12_apagou_mensagens',
    isNegativeOption: true,
    auraDelta: { selfNegation: 4, disconnection: 4 },
    decisionId: 'dec_a12_mensagens_manha',
    auditNote:
      'Você apagou o histórico da madrugada na mesa da sala, tentando enterrar o que aconteceu antes mesmo do café esfriar.',
  },
  {
    id: 'a12_deixar_como_esta',
    text: () =>
      'Travar a tela sem apagar nada, sabendo que o peso no bolso vai cobrar resposta lá no College.',
    condition: (state: GameState) => isPlayerBetrayed(state),
    nextNodeId: 'a12_03b_kept_screen',
    flagToSet: 'a12_guardou_prova',
    auraDelta: { resentment: 2, selfNegation: 2 },
    decisionId: 'dec_a12_mensagens_manha',
    auditNote:
      'Você não apagou as mensagens da noite anterior, carregando a prova no bolso até o pátio do College.',
  },
  {
    id: 'a12_mostrar_caderno',
    text: () =>
      'Virar o caderno aberto para sua irmã e admitir que não lembra de ter escrito aquela linha ontem à noite.',
    condition: (state: GameState) => !isPlayerBetrayed(state),
    nextNodeId: 'a12_03c_sister_notebook',
    flagToSet: 'a12_mostrou_caderno_irma',
    relationShift: {
      from: 'protagonist',
      to: 'sister',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -3, disconnection: -2 },
    decisionId: 'dec_a12_caderno_manha',
    auditNote:
      'Você dividiu com sua irmã a página escrita sem memória, recusando carregar mais um apagão em segredo.',
  },
  {
    id: 'a12_fechar_caderno',
    text: () =>
      'Fechar o caderno rápido e dizer que são só anotações apressadas de revisão pro College.',
    condition: (state: GameState) => !isPlayerBetrayed(state),
    nextNodeId: 'a12_03d_hid_notebook',
    flagToSet: 'a12_escondeu_caderno',
    isNegativeOption: true,
    auraDelta: { isolation: 3, selfNegation: 3 },
    decisionId: 'dec_a12_caderno_manha',
    auditNote:
      'Você fechou o caderno diante da sua irmã e escolheu esconder mais uma folha fora do lugar.',
  },
];

const CAP12_COURTYARD_CHOICES: ChoiceOption[] = [
  {
    id: 'a12_responder_seco',
    text: () =>
      'Cortar a pergunta de Chloe com um sorriso curto e ir logo falar com quem está te esperando perto do portão.',
    condition: (state: GameState) => isPlayerBetrayed(state),
    nextNodeId: 'a12_04b_gate_approach',
    flagToSet: 'a12_cortou_chloe',
    auraDelta: { disconnection: 2 },
  },
  {
    id: 'a12_evitar_olhar',
    text: () =>
      'Mexer na mochila por alguns segundos para recuperar o fôlego antes de atravessar o pátio.',
    condition: (state: GameState) => isPlayerBetrayed(state),
    nextNodeId: 'a12_04b_gate_approach',
    flagToSet: 'a12_adiou_encontro',
    auraDelta: { selfNegation: 2 },
  },
  {
    id: 'a12_ir_ate_parceiro',
    text: () =>
      'Agradecer a atenção de Chloe e Noah e atravessar o pátio para encontrar apoio de verdade.',
    condition: (state: GameState) => !isPlayerBetrayed(state),
    nextNodeId: 'a12_05b_loyal_support',
    flagToSet: 'a12_buscou_apoio',
    auraDelta: { isolation: -2, disconnection: -2 },
  },
  {
    id: 'a12_mostrar_pagina_pessoal',
    text: () =>
      'Levar o caderno aberto na mão para mostrar a folha estranha fora do burburinho dos bancos.',
    condition: (state: GameState) => !isPlayerBetrayed(state),
    nextNodeId: 'a12_05b_loyal_support',
    flagToSet: 'a12_levou_caderno_patio',
    auraDelta: { isolation: -3, selfNegation: -2 },
  },
];

const CAP12_CONFRONT_CHOICES: ChoiceOption[] = ALL_PARTNERS.flatMap((active) =>
  ALL_PARTNERS.filter((secondary) => secondary !== active).flatMap((secondary): ChoiceOption[] => [
    {
      id: 'a12_mentir_parceiro',
      text: () =>
        '“Meu celular morreu perto do rio e eu só quis caminhar pra esfriar a cabeça. Não encontrei ninguém ontem.”',
      condition: (state: GameState) =>
        resolveActiveOrPrimary(state) === active && resolveSecondary(state) === secondary,
      nextNodeId: 'a12_05a2_lie_pushback',
      flagToSet: 'a12_mentiu_sumico',
      isNegativeOption: true,
      jealousyDelta: { partner: active, delta: 20 },
      trustDelta: { partner: active, delta: -15 },
      auraDelta: { selfNegation: 8, disconnection: 6 },
      decisionId: 'dec_a12_confronto_portao',
      auditNote: `Diante da pergunta direta de ${PARTNER_DISPLAY[active]}, você inventou que o celular descarregou e ocultou o encontro com ${PARTNER_DISPLAY[secondary]}.`,
    },
    {
      id: 'a12_confessar_parceiro',
      text: (g: Gender) =>
        `“Eu não tava ${g === 'fem' ? 'sozinha' : 'sozinho'} perto do rio... acabei entrando no café com ${PARTNER_META[secondary].withArticle} e passei do limite. Desculpa não te dizer antes.”`,
      condition: (state: GameState) =>
        resolveActiveOrPrimary(state) === active && resolveSecondary(state) === secondary,
      nextNodeId: 'a12_05a3_confession_fallout',
      flagToSet: 'a12_confessou_traicao',
      betrayalEvent: { type: 'expose' },
      trustDelta: { partner: active, delta: -25 },
      auraDelta: { resentment: 5, selfNegation: -4 },
      decisionId: 'dec_a12_confronto_portao',
      auditNote: `Você confessou a ${PARTNER_DISPLAY[active]} que esteve com ${PARTNER_DISPLAY[secondary]} na noite anterior e quebrou o segredo à força.`,
    },
  ]),
);

const CAP13_WIRES_CHOICES: ChoiceOption[] = [
  {
    id: 'a13_romper_arames',
    text: () =>
      '“Espera... não sai daqui. O vidro do corredor acabou de atrasar o meu reflexo e minha garganta tá travando.”',
    nextNodeId: 'a13_04a_voice_broken_through',
    flagToSet: 'a13_pediu_ajuda_corredor',
    auraDelta: { isolation: -5, disconnection: -5, selfNegation: -4 },
    decisionId: 'dec_a13_arames_corredor',
    auditNote:
      'No pico do pânico no corredor do College, você rompeu o aperto na garganta e pediu ajuda antes de desaparecer.',
  },
  {
    id: 'a13_ceder_arames',
    text: () =>
      'Engolir seco, forçar um aceno rígido para Chloe e sair rápido pelo fundo do corredor antes de falhar na frente de todos.',
    nextNodeId: 'a13_04b_fled_corridor',
    flagToSet: 'a13_cedeu_arames',
    isNegativeOption: true,
    auraDelta: { isolation: 8, disconnection: 8, selfNegation: 6 },
    decisionId: 'dec_a13_arames_corredor',
    auditNote:
      'Você deixou os arames fecharem a sua voz no corredor do College e fugiu por conta própria para longe de qualquer testemunha.',
  },
];

const CAP13_MIRROR_CHOICES: ChoiceOption[] = [
  {
    id: 'a13_encarar_espelho',
    text: () =>
      'Encostar a palma aberta no vidro frio, respirar devagar e recusar aceitar aquele atraso como algo separado de você.',
    nextNodeId: 'a13_07b_mirror_aftershock',
    flagToSet: 'a13_ancorou_espelho',
    auraDelta: { selfNegation: -6, disconnection: -5 },
    decisionId: 'dec_a13_espelho_rachado',
    auditNote:
      'Diante do espelho rachado no quarto, você encostou a mão no vidro frio em vez de recuar do próprio reflexo.',
  },
  {
    id: 'a13_cobrir_espelho',
    text: () =>
      'Jogar o casaco molhado por cima do espelho inteiro e sentar no chão de costas para o vidro até a hora passar.',
    nextNodeId: 'a13_07b_mirror_aftershock',
    flagToSet: 'a13_cobriu_espelho',
    isNegativeOption: true,
    auraDelta: { selfNegation: 8, isolation: 6, disconnection: 7 },
    decisionId: 'dec_a13_espelho_rachado',
    auditNote:
      'Você cobriu o espelho do quarto com o casaco e virou as costas para o que olhava de volta no vidro.',
  },
];

export const ACT11_13_NODES: Record<string, StoryNode> = {
  // ==========================================
  // CAPÍTULO 11 — A SEGUNDA CHAVE
  // ==========================================
  a11_01_dusk_temptation: {
    id: 'a11_01_dusk_temptation',
    sceneId: 'scene_61_dusk_temptation',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Margem do Rio',
    timeLabel: 'Semana 7 · Sexta, 18:10',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Entardecer',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];
      const soakedAdj = g === 'fem' ? 'molhada' : 'molhado';
      const exhaustedAdj = g === 'fem' ? 'cansada' : 'cansado';

      return `O céu de sexta-feira cai pesado sobre Riverside Park antes mesmo das seis, tingindo o rio de chumbo e acendendo cedo os postes baixos da trilha. Meses depois da chegada no outono, o frio de inverno trouxe casacos mais pesados e cabelos mais compridos escapando das golas. Até sua irmã já está visivelmente mais alta dentro de casa. Você saiu do College com a cabeça latejando de ruído e parou perto da ponte de pedra apenas para sentir o vento frio no rosto ${exhaustedAdj}.\n\nQuando a garoa engrossa de repente, passos apressados estalam no cascalho atrás de você. ${secondaryName} dobra a subida da margem segurando o guarda-chuva meio torto contra o vento, a barra do casaco já ${soakedAdj}. “Eu jurei que tinha visto teu vulto descendo da High Street”, diz baixo, parando perto o bastante para dividir a sombra estreita do guarda-chuva. “Vai desabar água de vez em dois minutos — entra comigo ali no Corner Coffee antes que a gente congele aqui.”`;
    },
    nextNodeId: 'a11_01b_riverside_path',
  },

  a11_01b_riverside_path: {
    id: 'a11_01b_riverside_path',
    sceneId: 'scene_61b_riverside_path',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Trilha da Margem',
    timeLabel: 'Semana 7 · Sexta, 18:14',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Trilha Molhada',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];
      const quietAdj = g === 'fem' ? 'calada' : 'calado';

      return `Vocês caminham devagar pela alameda estreita rente aos salgueiros, com os tênis afundando nas folhas úmidas enquanto a água pinga nas bordas do guarda-chuva dividido. Para não tomar chuva no ombro, ${secondaryName} encurta a distância sem comentar nada, deixando a manga do casaco roçar na sua a cada passo.\n\n“A semana no College pareceu comprida demais pra todo mundo, né?”, ${secondaryName} pergunta baixo, olhando para os postes amarelos tremendo no reflexo do rio escuro. Você anda ${quietAdj} por meio quarteirão antes de responder, sentindo o contraste estranho entre a calma fria da margem e o cansaço acumulado atrás dos olhos.`;
    },
    nextNodeId: 'a11_01c_stone_bridge_pause',
  },

  a11_01c_stone_bridge_pause: {
    id: 'a11_01c_stone_bridge_pause',
    sceneId: 'scene_61c_stone_bridge_pause',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Ponte de Pedra',
    timeLabel: 'Semana 7 · Sexta, 18:19',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];
      const dating = isPlayerDating(state);
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];

      const cap10BondNote = state.flags.a10_fechou_parceiro
        ? dating
          ? ', carregando ainda o corte seco que deixei entre nós no corredor na segunda-feira'
          : ' desde o corte seco que deixei no corredor na segunda-feira'
        : '';
      const cap10DraftNote = state.flags.a10_guardou_rascunho
        ? ' — enquanto na galeria ainda dorme o print do rascunho das 03:42 que eu não tive coragem de apagar'
        : '';

      const weightNote = dating
        ? `No bolso do casaco, o celular permanece silencioso desde que ${activeName} mandou mensagem na saída da aula${cap10BondNote} — e esse silêncio parado pesa mais do que deveria${cap10DraftNote}.`
        : `Não há ninguém me cobrando horário lá em casa até o jantar, mas mesmo assim sinto cada minuto passando em câmera lenta${cap10BondNote}${cap10DraftNote}.`;

      return `Na subida da ponte de pedra, ${secondaryName} diminui o passo até parar junto ao parapeito úmido. Ficamos lado a lado em silêncio por quase um minuto inteiro, ouvindo a chuva riscar a correnteza escura logo abaixo dos arcos.\n\n“Você tem um jeito de sumir mesmo quando tá bem aqui do lado”, ${secondaryName} murmura sem desviar os olhos da água, inclinando o guarda-chuva um pouco mais para cobrir o meu ombro. ${weightNote} Quando o vento sopra mais forte pela curva do rio, seguimos os últimos metros até as luzes quentes do Corner Coffee.`;
    },
    nextNodeId: 'a11_02_coffee_shelter',
  },

  a11_02_coffee_shelter: {
    id: 'a11_02_coffee_shelter',
    sceneId: 'scene_62_coffee_shelter',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Interior',
    timeLabel: 'Semana 7 · Sexta, 18:24',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';

      return `Dentro do Corner Coffee quase não resta ninguém além de Arthur limpando a máquina de espresso no fundo do balcão. As luminárias amarelas deixam o canto junto à vitrine embaçada pequeno e protegido, enquanto a chuva escorre em fios grossos pelo vidro do lado de fora.\n\n${secondaryName} traz duas canecas quentes, senta de frente para você e não puxa nenhum assunto fácil do College. Em vez disso, fica te observando em silêncio por alguns segundos — reparando na tensão nos seus ombros, nos nós brancos dos dedos em volta da cerâmica, no jeito ${quietAdj} como você tem desaparecido no meio das conversas durante a semana. “Você tá segurando coisa demais sem contar metade pra ninguém, né?”, pergunta baixo, encostando o pé no seu por baixo da mesa pequena sem tirar o olhar do seu rosto.`;
    },
    nextNodeId: 'a11_02b_steamed_window',
  },

  a11_02b_steamed_window: {
    id: 'a11_02b_steamed_window',
    sceneId: 'scene_62b_steamed_window',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Vitrine Embaçada',
    timeLabel: 'Semana 7 · Sexta, 18:30',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];

      return `Você passa a ponta do dedo frio pelo vapor espesso da vitrine só para abrir uma fresta clara para a calçada escura. Do lado de fora, a chuva apaga quase todas as vitrines da High Street, deixando o canto de vocês dois isolado num bolsão de luz amarela e cheiro de café torrado.\n\n${secondaryName} gira a própria caneca sem beber e apoia o antebraço na madeira, deixando os dedos pararem a dois centímetros dos seus. “Sabe o que é mais estranho?”, diz devagar, com a voz quase engolida pelo chiado da chaleira lá atrás. “Com você eu não preciso fingir que tá tudo andando bem. Só queria saber por que você trava tanto antes de deixar alguém chegar perto.”`;
    },
    nextNodeId: 'a11_02c_threshold_hesitation',
  },

  a11_02c_threshold_hesitation: {
    id: 'a11_02c_threshold_hesitation',
    sceneId: 'scene_62c_threshold_hesitation',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Corredor dos Fundos',
    timeLabel: 'Semana 7 · Sexta, 18:34',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const dating = isPlayerDating(state);

      if (dating) {
        return `Quando Arthur avisa que vai fechar a frente em dez minutos, recolhemos as mochilas e caminhamos até o corredor estreito da saída lateral. Antes de empurrar a barra da porta, ${secondaryName} hesita, vira para mim e segura a própria respiração por um segundo comprido.\n\nMeu polegar aperta o zíper do bolso onde o celular guarda as conversas com ${activeName}. Tudo em mim sabe exatamente onde fica a linha que não deveria ser cruzada — e, ao mesmo tempo, o cansaço dessa semana inteira sussurra que ninguém ali fora vai saber se eu apenas baixar a guarda por cinco segundos.`;
      }

      return `Quando Arthur avisa que vai baixar a grade da frente, recolhemos as mochilas e caminhamos até o corredor estreito da saída lateral. ${secondaryName} para um passo antes da porta, respirando fundo como quem reúne coragem desde o parque.\n\nSinto o coração bater lento contra as costelas. Sei que posso estender a mão e aceitar o abrigo que apareceu agora — ou fechar o casaco de vez para não arriscar machucar ninguém com a minha própria bagunça.`;
    },
    nextNodeId: 'a11_03_rain_confession',
  },

  a11_03_rain_confession: {
    id: 'a11_03_rain_confession',
    sceneId: 'scene_63_rain_confession',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa dos Fundos',
    timeLabel: 'Semana 7 · Sexta, 18:36',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];
      const dating = isPlayerDating(state);
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (dating) {
        return `Quando levantamos para sair perto da porta lateral, o vapor da chuva cola o vidro inteiro e deixa o corredor dos fundos quase escuro. ${secondaryName} para um passo antes de abrir a maçaneta e vira para mim, falando tão baixo que a chuva abafa tudo além de nós dois.\n\n“Eu sei que você tá com ${PARTNER_META[resolveActiveOrPrimary(state)].withArticle}”, ${secondaryName} confessa com a voz presa entre culpa e sinceridade, chegando meio passo mais perto até minha respiração bater no casaco úmido. “Eu tentei guardar isso desde setembro pra não bagunçar nada. Mas toda vez que eu te vejo carregando o mundo inteiro ${aloneAdj} no corredor, parece que só eu enxergo o que tá acontecendo com você. Não me olha como se eu não importasse.”\n\nO nome de ${activeName} passa como um estalo frio atrás dos olhos — e, ao mesmo tempo, o calor próximo demais da mão de ${secondaryName} encostada no meu punho parece perigosamente fácil de aceitar.`;
      }

      return `Quando levantamos para ir embora perto da porta lateral, a chuva lá fora fecha o vidro embaçado num borrão âmbar. ${secondaryName} para antes da maçaneta, segura a alça da própria mochila com força e dá um passo curto até ficar bem perto de mim.\n\n“Olha, eu cansei de fingir que passo por aqui só por acaso”, ${secondaryName} admite em voz baixa, sem o tom ensaiado de corredor do College. “Eu gosto de você de verdade. Não só pra conversar de prova na hora do intervalo — eu quero ficar perto quando as coisas pesarem pra você, se você deixar.”`;
    },
    choices: CAP11_CONFESSION_CHOICES,
  },

  a11_04a_loyal_boundary: {
    id: 'a11_04a_loyal_boundary',
    sceneId: 'scene_64a_loyal_boundary',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Porta Lateral',
    timeLabel: 'Semana 7 · Sexta, 18:42',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];
      const thanksWord = PARTNER_META[secondary].thanks;
      const honestAdj = g === 'fem' ? 'honesta' : 'honesto';
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];

      return `Você recua meio passo devagar, soltando o punho sem brusquidão, mas sem deixar nenhuma fresta de dúvida na voz. ${secondaryName} solta o ar devagar pelo nariz e baixa os olhos para o chão de madeira por um segundo inteiro antes de assentir.\n\n“Certo... eu precisava tentar, mas eu entendo”, ${secondaryName} responde baixo, puxando o zíper do casaco até o queixo para esconder o ardor nos olhos. “E ${thanksWord} por ser ${honestAdj} comigo em vez de me usar pra tapar buraco. ${activeName} tem sorte.” A porta abre com o sininho metálico batendo seco contra a chuva, deixando um alívio limpo — embora dolorido — no peito.`;
    },
    nextNodeId: 'a11_04a2_loyal_aftermath',
  },

  a11_04a2_loyal_aftermath: {
    id: 'a11_04a2_loyal_aftermath',
    sceneId: 'scene_64a2_loyal_aftermath',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Corner Coffee · Sob o Toldo',
    timeLabel: 'Semana 7 · Sexta, 18:46',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];
      const isSecondaryFem = secondary === 'olivia' || secondary === 'maya';
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];

      return `Fico ${g === 'fem' ? 'parada' : 'parado'} sob o toldo pingando por mais dois minutos depois que o guarda-chuva de ${secondaryName} dobra a esquina e desaparece na neblina da rua. A garganta arde um pouco pela forma como a voz ${isSecondaryFem ? 'dela' : 'dele'} quebrou na despedida, mas os ombros não carregam aquele nó sujo de quem precisa inventar álibi.\n\nTiro o celular do bolso e abro a última mensagem de ${activeName} só para ler o nome inteiro na tela acesa. Manter a linha reta não apagou o peso estranho que vem me seguindo pelo College — mas pelo menos sei exatamente em quem ainda posso encostar sem mentir.`;
    },
    nextNodeId: 'a11_05_rain_walk',
  },

  a11_04b_secret_kiss: {
    id: 'a11_04b_secret_kiss',
    sceneId: 'scene_64b_secret_kiss',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Canto Escuro',
    timeLabel: 'Semana 7 · Sexta, 18:42',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'jealousy',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];

      return `Você não dá o passo para trás. Os dedos frios fecham na manga úmida de ${secondaryName}, puxam o rosto para perto na sombra longe do balcão e encontram os lábios num beijo apressado, tenso, com gosto de café amargo e chuva de fim de tarde.\n\nQuando vocês dois se afastam meio segundo depois com a respiração curta, ${secondaryName} toca a própria boca como quem não esperava vencer o limite — e o nome de ${activeName} cai no fundo do seu estômago feito chumbo molhado. “Melhor a gente sair separado daqui”, ${secondaryName} murmura sem encarar o vidro da rua, abrindo a porta antes de você responder.`;
    },
    nextNodeId: 'a11_04b1_cheating_aftermath',
  },

  a11_04b1_cheating_aftermath: {
    id: 'a11_04b1_cheating_aftermath',
    sceneId: 'scene_64b1_cheating_aftermath',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Corredor Vazio',
    timeLabel: 'Semana 7 · Sexta, 18:45',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];

      return `A porta lateral bate devagar às minhas costas e me deixa imóvel no corredor apertado entre o cabideiro e o espelho estreito da parede. Passo as costas da mão pela boca como se desse para apagar o gosto de café e chuva, mas o reflexo escuro no vidro devolve uma cara que já parece ensaiando desculpa.\n\nEm segundos o impulso morre e sobra só um frio azedo atrás das costelas. Penso em ${activeName} olhando o relógio em casa, sem ideia nenhuma de que eu acabei de partir uma promessa inteira no fundo de um café de Westbridge.`;
    },
    nextNodeId: 'a11_04b2_aura_whisper',
  },

  a11_04b2_aura_whisper: {
    id: 'a11_04b2_aura_whisper',
    sceneId: 'scene_64b2_aura_whisper',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Margem do Rio · Chuva Fina',
    timeLabel: 'Semana 7 · Sexta, 18:49',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      return `Viu como foi simples? Ninguém fica de verdade quando as coisas dentro da sua cabeça começam a rachar — nem ${activeName}, nem ninguém desse College. Melhor guardar uma segunda chave escondida no bolso antes que a primeira tranque a porta na sua cara.`;
    },
    nextNodeId: 'a11_04b3_river_stare',
  },

  a11_04b3_river_stare: {
    id: 'a11_04b3_river_stare',
    sceneId: 'scene_64b3_river_stare',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Guard-Rail',
    timeLabel: 'Semana 7 · Sexta, 18:54',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Entardecer',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você para na grade baixa perto da saída do parque e olha para o rio escuro carregando folhas mortas sob a luz amarela dos postes. A chuva lava o rosto e o dorso das mãos, mas não tira a sensação elétrica de ter aberto duas linhas paralelas que agora vão exigir controle a cada hora do fim de semana.',
    nextNodeId: 'a11_05_rain_walk',
  },

  a11_04c_single_start: {
    id: 'a11_04c_single_start',
    sceneId: 'scene_64c_single_start',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Porta Lateral',
    timeLabel: 'Semana 7 · Sexta, 18:42',
    period: 'evening',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      return `O sorriso que abre no rosto de ${secondaryName} desmonta semanas inteiras de tensão acumulada em um segundo. Sem pressa teatral, ${secondaryName} entrelaça os dedos quentes nos seus e encosta a testa de leve na sua antes de abrir a porta para a calçada molhada.\n\n“A gente vai no teu ritmo”, promete baixo com firmeza calma. “Mas a partir de hoje você não volta mais ${aloneAdj} pra casa olhando por cima do ombro.”`;
    },
    nextNodeId: 'a11_05_rain_walk',
  },

  a11_04d_single_guarded: {
    id: 'a11_04d_single_guarded',
    sceneId: 'scene_64d_single_guarded',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Saída Norte',
    timeLabel: 'Semana 7 · Sexta, 18:45',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Entardecer',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const secondary = resolveSecondary(state);
      const secondaryName = PARTNER_DISPLAY[secondary];

      return `${secondaryName} fica imóvel sob o toldo da entrada por um instante comprido, absorvendo o corte educado sem insistir. “Tudo bem”, diz devagar, abrindo o guarda-chuva de volta sob a chuva escura. “Só não deixa essa distância virar parede, tá?” Em poucos passos, a silhueta some na subida da rua, deixando só o barulho da água batendo nas poças ao redor dos seus pés.`;
    },
    nextNodeId: 'a11_05_rain_walk',
  },

  a11_05_rain_walk: {
    id: 'a11_05_rain_walk',
    sceneId: 'scene_65_rain_walk',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'High Street · Westbridge',
    timeLabel: 'Semana 7 · Sexta, 19:08',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const loyal = Boolean(state.flags.a11_fiel);
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (betrayed) {
        return `Subo a High Street com o capuz puxado até os olhos enquanto os faróis riscam o asfalto molhado. O celular vibra duas vezes no bolso antes do cruzamento: primeiro uma mensagem curta de ${activeName} perguntando se cheguei bem do College; dez segundos depois, três pontinhos piscam no chat de ${secondaryName} e viram uma linha simples — “não consigo parar de pensar no que a gente fez ali atrás”. Travo a tela com o polegar gelado e enfio o aparelho fundo no casaco.`;
      }
      if (loyal) {
        return `Subo a High Street debaixo dos postes amarelos com o peito cansado, mas inteiro. Quando o celular vibra no bolso com uma mensagem de ${activeName} perguntando se eu quero companhia amanhã cedo no grupo de estudo do College, respondo na hora sem precisar pensar no que esconder.`;
      }
      if (state.flags.romance_namorando) {
        return `Caminho pela High Street sentindo o frio da noite bem menos cortante do que ontem. Antes mesmo de eu dobrar a esquina da minha rua, ${secondaryName} manda uma foto torta da vitrine molhada do café com um “chega bem e me avisa”, e o calor simples da tela clareia metade da rua escura.`;
      }
      return `Subo a High Street ${aloneAdj} entre as poças brilhantes dos postes, contando os passos até a esquina de casa como quem tenta manter o chão firme debaixo dos tênis molhados.`;
    },
    nextNodeId: 'a11_05b_front_door_pause',
  },

  a11_05b_front_door_pause: {
    id: 'a11_05b_front_door_pause',
    sceneId: 'scene_65b_front_door_pause',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Casa em Westbridge · Varanda da Frente',
    timeLabel: 'Semana 7 · Sexta, 19:24',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Entrada de Casa · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const loyal = Boolean(state.flags.a11_fiel);

      if (betrayed) {
        return 'Na pequena varanda coberta, você demora dez segundos para girar a chave na fechadura. Pela fresta da cortina da sala dá para ouvir o som baixo da televisão e passos leves na cozinha — um cenário comum demais para o peso que você carrega no bolso agora. Você enxuga o rosto com a manga, compõe uma expressão neutra e só então empurra a porta.';
      }
      if (loyal) {
        return 'Sob a marquise da entrada, você sacode a água do capuz e respira fundo o ar frio da noite. O coração ainda bate mais rápido pela conversa difícil no café, mas quando você abre a porta de casa e sente o cheiro morno do jantar vindo da cozinha, não há nada escondido para defender na soleira.';
      }
      return 'Na varanda estreita de casa, você limpa a sola dos tênis no capacho e encara a maçaneta fria por um segundo antes de entrar. A luz da sala atrás do vidro fosco parece acolhedora para quem olha da rua, mas o cansaço nos seus ombros mal deixa vontade de dar boa noite.';
    },
    nextNodeId: 'a11_06_chapter_end',
  },

  a11_06_chapter_end: {
    id: 'a11_06_chapter_end',
    sceneId: 'scene_66_a11_end',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 22:45',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const loyal = Boolean(state.flags.a11_fiel);
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';

      if (betrayed) {
        return `De volta ao quarto escuro, você joga o casaco úmido na cadeira e encara o celular iluminado em cima da escrivaninha. Duas conversas abertas lado a lado na tela — ${activeName} desejando boa noite sem desconfiar de nada, e ${secondaryName} esperando resposta antes de dormir. Você apaga a luz do abajur já tarde, mas passa horas ${awakeAdj} ouvindo a chuva na vidraça como se tivesse deixado a chave certa do lado errado da porta.`;
      }
      if (loyal) {
        return `Você pendura o casaco molhado atrás da porta do quarto e deixa o caderno fechado ao lado do abajur. A noite cai quieta desta vez, com a consciência limpa diante de ${activeName} — até o último segundo antes de pegar no sono, quando o polegar direito ainda encontra uma mancha fresca de tinta esferográfica que não estava ali na hora do jantar.`;
      }
      return 'O quarto escuro cheira a tecido molhado e papel antigo quando você apaga o abajur. Antes de fechar os olhos, tem a sensação nítida de que alguém terminou de fechar a cortina pelo lado de fora do vidro — embora o segundo andar dê direto para o jardim vazio.';
    },
    endOfChapter: 11,
  },

  // ==========================================
  // CAPÍTULO 12 — MENSAGENS APAGADAS
  // ==========================================
  a12_01_morning_guilt: {
    id: 'a12_01_morning_guilt',
    sceneId: 'scene_67_morning_guilt',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 7 · Sábado, 08:35',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];
      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';

      if (betrayed) {
        return `Desço para a sala antes das nove com o estômago embrulhado e o polegar tremendo em cima da tela do celular. As mensagens que ${secondaryName} mandou de madrugada continuam piscando no topo das notificações — curtas demais para passar por conversa de aula se alguém espiar por cima do meu ombro.\n\nMinha mãe passa pela cozinha segurando duas xícaras de café e lembra que prometi ir ao grupo de revisão no College às nove e meia. Assim que ela vira para a pia, encaro a tela acesa sentindo o gosto metálico de ter que esconder meu próprio aparelho dentro da própria casa.`;
      }

      return `Desço para a sala ainda com os olhos pesados, encontrando a casa silenciosa sob a chuva mansa de sábado. Fico ${seatedAdj} à mesa enquanto o café esfria na caneca, e quando puxo meu caderno de cima da mochila para conferir o horário da revisão no College, paro com a mão no ar.\n\nNo rodapé da folha pautada, escrita com a minha própria letra inclinada e firme demais para quem estava meio dormindo, há uma frase nova que não existia ontem à noite: “não olha pro vidro duas vezes”.`;
    },
    nextNodeId: 'a12_01b_kitchen_kettle',
  },

  a12_01b_kitchen_kettle: {
    id: 'a12_01b_kitchen_kettle',
    sceneId: 'scene_67b_kitchen_kettle',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Semana 7 · Sábado, 08:42',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Cozinha',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];

      if (betrayed) {
        return `Enquanto a chaleira elétrica ferve no balcão da cozinha, você encosta o quadril na pia tentando disfarçar as olheiras fundas da noite em claro. Cada vez que o visor do celular acende de relance com o nome de ${secondaryName}, seu estômago dá um tranco seco — e quando o assoalho do corredor range com passos descendo a escada, você bloqueia o aparelho antes mesmo de terminar de ler a prévia.`;
      }

      return 'Enquanto a chaleira ferve no balcão da cozinha, você abre a torneira fria só para esfregar a mancha de tinta azul no polegar direito. A água gelada deixa a pele vermelha, mas o risco escuro não sai inteiro — e você puxa a cadeira da mesa com a sensação incômoda de que dormiu menos de três horas sem lembrar de ter saído da cama.';
    },
    nextNodeId: 'a12_01c_sister_kitchen_past',
  },

  a12_01c_sister_kitchen_past: {
    id: 'a12_01c_sister_kitchen_past',
    sceneId: 'scene_67c_sister_kitchen_past',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Semana 7 · Sábado, 08:45',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      'Sua irmã entra na cozinha descalça com os fones grandes pendurados no pescoço — a batida abafada ainda vazando pelas espumas gastas antes de ela apertar pausa no celular. Enquanto espera a torradeira estalar perto da janela embaciada, ela apoia os cotovelos no balcão e baixa os olhos para a própria caneca sem o tom afiado de sempre.\n\n“Eu nem abri metade das caixas com foto lá em cima”, ela solta baixo, rodando a colher na beira da xícara. “Quando a gente saiu da cidade antiga, foi tudo tão corrido na última tarde que eu nem vi minha melhor amiga direito. Fui embora sem um adeus de verdade — só mandei um áudio torto na estrada. É por isso que eu vivo trancada atrás do volume alto desses fones... se a música tampar tudo, eu não fico ouvindo o quanto essa casa ainda parece estranha.”',
    nextNodeId: 'a12_02_living_room_table',
  },

  a12_02_living_room_table: {
    id: 'a12_02_living_room_table',
    sceneId: 'scene_68_living_room_table',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Mesa da Cozinha',
    timeLabel: 'Semana 7 · Sábado, 08:48',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: (g: Gender, state: GameState) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      if (isPlayerBetrayed(state)) {
        return 'Ela pega o prato de torradas, senta do outro lado da mesa da cozinha e levanta a sobrancelha quando o celular vibra e você vira o aparelho de bruços depressa demais. “Nossa, calma — nem olhei pra sua tela”, comenta devagar, estreitando os olhos para o jeito rígido dos seus ombros. “Você tá com cara de quem aprontou alguma ontem e não sabe como sair daqui.”';
      }
      return `Ela pega o prato de torradas, senta do outro lado da mesa da cozinha e inclina o queixo para o caderno aberto ao lado da sua xícara. “Ué, você ficou ${awakeAdj} até tarde escrevendo pro College de novo?”, pergunta apontando para a mancha azul nos seus dedos. “Tem tinta nova até no teu punho.”`;
    },
    choices: CAP12_TABLE_CHOICES,
  },

  a12_03a_deleted_thread: {
    id: 'a12_03a_deleted_thread',
    sceneId: 'scene_69a_deleted_thread',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Entrada',
    timeLabel: 'Semana 7 · Sábado, 08:55',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Entrada',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Três toques rápidos na tela: selecionar conversa, apagar histórico para você, silenciar notificações por vinte e quatro horas. O alívio dura exatamente dois segundos até a tela desligar e o vidro escuro devolver seu próprio rosto fechado debaixo da luz fria da janela. Você puxa a mochila e sai pela porta da frente rumo ao College antes que sua irmã pergunte outra coisa.',
    nextNodeId: 'a12_03e_walk_to_college',
  },

  a12_03b_kept_screen: {
    id: 'a12_03b_kept_screen',
    sceneId: 'scene_69b_kept_screen',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Entrada',
    timeLabel: 'Semana 7 · Sábado, 08:55',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Entrada',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você trava a tela sem apagar uma vírgula e enfia o aparelho no bolso interno do casaco, sentindo o peso retangular bater contra as costelas a cada passo até o portão. A garoa fria da rua não tira a certeza de que a manhã no College vai cobrar essa conta cara.',
    nextNodeId: 'a12_03e_walk_to_college',
  },

  a12_03c_sister_notebook: {
    id: 'a12_03c_sister_notebook',
    sceneId: 'scene_69c_sister_notebook',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 7 · Sábado, 08:55',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: (g: Gender) =>
      `Ela desliza o polegar devagar pela margem da folha e olha para você com a expressão séria, sem nenhum resto de brincadeira matinal. “É a tua letra... só que parece mais reta, quase ensaiada”, ela murmura baixo, empurrando o caderno de volta para perto da sua mão. “Me manda mensagem quando chegar no College, tá? Não fica ${g === 'fem' ? 'sumida' : 'sumido'} o sábado inteiro.”`,
    nextNodeId: 'a12_03e_walk_to_college',
  },

  a12_03d_hid_notebook: {
    id: 'a12_03d_hid_notebook',
    sceneId: 'scene_69d_hid_notebook',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Entrada',
    timeLabel: 'Semana 7 · Sábado, 08:55',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Entrada',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você fecha a capa dura com um estalo seco e enfia o caderno no fundo da mochila antes que sua irmã leia a linha inteira. Lá fora, o ar úmido da manhã parece espesso demais enquanto você segue a pé para o College.',
    nextNodeId: 'a12_03e_walk_to_college',
  },

  a12_03e_walk_to_college: {
    id: 'a12_03e_walk_to_college',
    sceneId: 'scene_69e_walk_to_college',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Caminho do College',
    timeLabel: 'Semana 7 · Sábado, 09:12',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const deleted = Boolean(state.flags.a12_apagou_mensagens);
      const betrayed = isPlayerBetrayed(state);

      if (deleted) {
        return 'Na subida da High Street, o vazio do chat recém-apagado pesa mais do que as mensagens ocupavam antes. Cada ônibus que passa respingando água na sarjeta me faz apertar o passo para chegar logo no College e descobrir quem já sabe de alguma coisa.';
      }
      if (betrayed) {
        return 'Subo a calçada molhada da High Street com as mãos enfiadas fundo nos bolsos. O celular não vibrou mais desde a cozinha, e esse silêncio repentino antes de cruzar o portão do College soa pior do que qualquer cobrança aberta.';
      }
      return 'Caminho pela High Street sob o céu cinzento de sábado tentando afastar a imagem da linha estranha no rodapé do meu caderno. O ar frio da manhã ajuda a acordar o corpo, mas a cabeça continua pesada como se a noite não tivesse terminado direito.';
    },
    nextNodeId: 'a12_03f_college_corridor_check',
  },

  a12_03f_college_corridor_check: {
    id: 'a12_03f_college_corridor_check',
    sceneId: 'scene_69f_college_corridor_check',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor do Bloco A',
    timeLabel: 'Semana 7 · Sábado, 09:26',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'noah',
    speakerDisplay: () => 'Noah Williams',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'noah', active: true },
    text: (g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (betrayed) {
        return `Você entra primeiro pelo corredor quase deserto do bloco A para guardar o guarda-chuva no armário e ganhar um minuto ${aloneAdj} — mas Noah Williams sai da sala de estudo com uma pilha de fotocópias e diminui o passo ao te ver. “E aí...”, Noah começa com cuidado incomum, ajeitando os óculos antes de apontar o queixo para a saída dos fundos. “A Chloe tá lá fora no pátio, e ${activeName} também chegou faz uns dez minutos. Tá tudo bem entre vocês?”`;
      }

      return 'Você passa pelo corredor silencioso do bloco A para guardar o guarda-chuva no armário antes do grupo de estudo. Noah Williams sai da sala de fotocópias logo à frente e segura a porta dupla para você com um aceno curto. “Que bom que você veio hoje”, ele diz baixo enquanto caminham na direção da ala dos fundos. “A Chloe guardou mesa perto da marquise antes que a chuva voltasse, e a Maya já tá ali no ateliê fechando uns esboços.”';
    },
    nextNodeId: 'a12_03g_maya_art_studio',
  },

  a12_03g_maya_art_studio: {
    id: 'a12_03g_maya_art_studio',
    sceneId: 'scene_69g_maya_art_studio',
    background: 'bg_art_studio_maya.png',
    locationLabel: 'Westbridge Sixth Form College · Ateliê de Arte',
    timeLabel: 'Semana 7 · Sábado, 09:29',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'maya',
    speakerDisplay: () => 'Maya',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'maya', active: true },
    text: (_g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const active = resolveActiveOrPrimary(state);
      const secondary = resolveSecondary(state);
      const mayaInvolved = active === 'maya' || secondary === 'maya';

      const greeting =
        betrayed && mayaInvolved
          ? 'Ao empurrar a porta entreaberta do ateliê, o cheiro de tinta nanquim e pó de grafite preenche o ar frio. Maya ergue os olhos da prancheta por um segundo, o rosto mais fechado pela tensão de ontem à noite antes de voltar o olhar para a régua de metal.'
          : 'Ao passar pela porta entreaberta do ateliê de arte, o cheiro quente de papel grosso e carvão contrasta com a chuva do corredor. Maya está sozinha junto à janela alta, riscando com firmeza as janelas em arco de uma antiga fachada de tijolos.';

      return `${greeting}\n\nQuando você se aproxima da mesa manchada de tinta para conferir os traços retos de pedra e telhado, ela apoia a caneta nanquim devagar na madeira. “Minha avó tinha um ateliê pequeno que cheirava exatamente a óleo de linhaça e gesso seco”, Maya conta baixo, alisando a borda do papel sem tirar os olhos da fachada desenhada. “Quando ela adoeceu e tiveram que fechar e esvaziar a oficina inteira num fim de semana só, eu fiquei olhando pras paredes peladas sem saber o que fazer.”\n\nEla fecha o caderno de esboços antes de pegar a mochila para descer ao pátio. “Desde aquele dia eu desenho fachadas de prédios antigos em todo canto. Gente vai embora, casa fecha porta... mas pedra bem traçada no papel pelo menos fica parada no mesmo lugar.”`;
    },
    nextNodeId: 'a12_04_college_courtyard',
  },

  a12_04_college_courtyard: {
    id: 'a12_04_college_courtyard',
    sceneId: 'scene_70_college_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 7 · Sábado, 09:32',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe Martin',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: (_g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];

      if (betrayed) {
        return `Mesmo num sábado de revisão livre, o pátio do Westbridge Sixth Form College parece pequeno demais para esconder qualquer olhar atravessado. Chloe Martin e Noah Williams já estão perto dos bancos com pastas de plástico quando você passa pelo portão — e bastam dez segundos para os dois captarem o clima estranho no ar.\n\nDo outro lado da mesa coberta, ${secondaryName} ergue os olhos rápido ao te ver chegar e desvia o rosto na mesma hora, enquanto você trava os ombros ao ouvir um celular vibrar. Chloe abaixa a voz e troca um olhar curto com Noah antes de encostar no seu braço: “Ei... aconteceu alguma coisa pesada ontem depois da aula? ${activeName} acabou de perguntar pra gente se você tinha voltado direto pra casa.”`;
      }

      return `O pátio coberto do Westbridge Sixth Form College tem poucos alunos neste sábado de manhã, e o cheiro de chuva misturado com papel de apostila deixa o ar calmo na superfície. Chloe Martin acena assim que você atravessa o portão, com Noah Williams folheando cartões de revisão ao lado dela.\n\n“Finalmente alguém vivo antes das dez”, Chloe brinca de leve — mas o sorriso dela diminui quando repara nas sombras fundas debaixo dos seus olhos. “Você dormiu alguma coisa ontem, ou passou a madrugada inteira revisando?”`;
    },
    choices: CAP12_COURTYARD_CHOICES,
  },

  a12_04b_gate_approach: {
    id: 'a12_04b_gate_approach',
    sceneId: 'scene_70b_gate_approach',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Travessia do Pátio',
    timeLabel: 'Semana 7 · Sábado, 09:42',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];

      return `Cada passo pelas lajotas molhadas até o portão sul parece demorar o dobro. Atrás dos bancos, Chloe e Noah fingem organizar fichários para não encarar, enquanto ${secondaryName} recolhe a bolsa às pressas perto da escada lateral e desaparece pelo corredor sem cruzar meu olhar.\n\nLá na frente, ${activeName} guarda o celular no bolso do casaco ao me ver chegar. Não há grito nem cena — só a quietude dura de quem já passou a manhã inteira somando horários que não fecham.`;
    },
    nextNodeId: 'a12_05a_jealousy_ask',
  },

  a12_05a_jealousy_ask: {
    id: 'a12_05a_jealousy_ask',
    sceneId: 'scene_71a_jealousy_ask',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão Sul',
    timeLabel: 'Semana 7 · Sábado, 09:50',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'jealousy',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão Sul · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const active = resolveActiveOrPrimary(state);
      const secondary = resolveSecondary(state);
      const activeName = PARTNER_DISPLAY[active];
      const secondaryName = PARTNER_DISPLAY[secondary];
      const quietAdj = g === 'fem' ? 'calada' : 'calado';

      return `${activeName} se afasta da mureta assim que você se aproxima, com os braços cruzados contra o casaco fechado e uma expressão dura que você nunca tinha visto antes no pátio do College.\n\n“Me responde direto, sem rodeio”, ${activeName} pede baixo para que Chloe e Noah não ouçam do banco ao lado, mas com o maxilar travado. “Você disse ontem às cinco e meia que tava indo direto pra casa descansar. Por que seu celular sumiu por quase duas horas, e por que ${secondaryName} acabou de passar por mim aqui fora fingindo que não te conhecia?”\n\nO vento frio corta entre vocês dois enquanto você fica ${quietAdj} diante da pergunta — sentindo o peso das mensagens apagadas ou guardadas queimando no bolso.`;
    },
    choices: CAP12_CONFRONT_CHOICES,
  },

  a12_05a2_lie_pushback: {
    id: 'a12_05a2_lie_pushback',
    sceneId: 'scene_71a2_lie_pushback',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão Sul',
    timeLabel: 'Semana 7 · Sábado, 09:58',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão Sul · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const secondaryName = PARTNER_DISPLAY[resolveSecondary(state)];
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      return `A desculpa sai lisa demais, e ${activeName} solta um riso curto, sem humor nenhum, apertando a grade fria do portão com os dedos. “Morreu perto do rio — mas você ficou online depois das sete e meia antes de responder minha última mensagem”, rebate baixo, sem levantar o tom para os outros ouvirem. “E se você tava ${aloneAdj} na chuva, por que ${secondaryName} baixou a cabeça naquela velocidade quando te viu cruzar o portão?”\n\nVocê sustenta a versão em silêncio duro, sentindo cada palavra inventada abrir um fosso ainda mais fundo entre vocês dois.`;
    },
    nextNodeId: 'a12_06_chapter_end',
  },

  a12_05a3_confession_fallout: {
    id: 'a12_05a3_confession_fallout',
    sceneId: 'scene_71a3_confession_fallout',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão Sul',
    timeLabel: 'Semana 7 · Sábado, 09:58',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão Sul · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const tiredAdj = g === 'fem' ? 'cansada' : 'cansado';

      return `O silêncio depois da sua frase dura cinco segundos intermináveis. Os ombros de ${activeName} descem devagar, e o rosto antes rígido de desconfiança muda para uma surpresa ferida que dói muito mais de encarar.\n\n“Com ${PARTNER_META[resolveSecondary(state)].withArticle}... ontem à noite?”, ${activeName} repete quase sem som, passando a mão pela testa molhada de garoa. “Eu passei a semana inteira achando que você tava só ${tiredAdj} do College e tentando te dar espaço, e enquanto isso vocês dois...” A frase morre no meio porque a voz falha antes da última palavra.`;
    },
    nextNodeId: 'a12_06_chapter_end',
  },

  a12_05b_loyal_support: {
    id: 'a12_05b_loyal_support',
    sceneId: 'scene_71b_loyal_support',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Bancos do Pátio',
    timeLabel: 'Semana 7 · Sábado, 09:50',
    period: 'school',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'narrator',
    speakerDisplay: () => 'Bancos do Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const dating = isPlayerDating(state);
      const partner = resolveActiveOrPrimary(state);
      const partnerName = PARTNER_DISPLAY[partner];
      const partnerPronoun = partner === 'olivia' || partner === 'maya' ? 'ela' : 'ele';
      const exhaustedAdj = g === 'fem' ? 'exausta' : 'exausto';

      if (dating) {
        return `${partnerName} espera você num dos bancos secos sob a marquise com duas canecas térmicas de chá quente. Quando vocês dois sentam lado a lado e os dedos quentes de ${partnerName} apertam a sua mão fria, metade do peso da semana parece baixar por um instante inteiro.\n\n“Ainda bem que você veio hoje, mesmo ${exhaustedAdj}”, ${partnerName} diz baixo, apoiando o ombro no seu antes de abrir seu caderno para conferir o resumo de História. Mas o sorriso morre devagar quando a página abre sozinha perto do final. Logo abaixo da anotação da manhã — ainda mais fresca, em letras miúdas no canto que ninguém tocou — outra linha aparece rabiscada às 03:17 com a sua caligrafia exata: “${partnerPronoun} ainda acha que é você quem segura a caneta”.`;
      }

      return `Chloe e Noah puxam a cadeira mais perto da sua para dividir as folhas de revisão, tentando manter o clima leve enquanto o vento sacode as árvores do pátio. Noah até te estende um pacote de biscoito salgado, mas para o gesto no meio quando você abre o caderno em cima da mesa úmida.\n\nBem na borda da folha que estava vazia ontem à tarde, além da frase da manhã em casa, há uma segunda linha rabiscada às 03:17 com a sua própria caligrafia reta e estranha: “ninguém aqui fora percebeu ainda”. O pátio inteiro parece esfriar três graus em um segundo.`;
    },
    nextNodeId: 'a12_05b2_courtyard_chill',
  },

  a12_05b2_courtyard_chill: {
    id: 'a12_05b2_courtyard_chill',
    sceneId: 'scene_71b2_courtyard_chill',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Marquise',
    timeLabel: 'Semana 7 · Sábado, 10:02',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const dating = isPlayerDating(state);
      const partnerName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];

      if (dating) {
        return `${partnerName} franze a testa tentando decifrar se aquilo é letra minha de alguma aula de quinta-feira ou uma anotação de livro copiada às pressas. Fecho o caderno depressa antes que Chloe ou Noah se aproximem do banco, inventando que foi só um trecho de redação que copiei no escuro — mas o calor do chá na outra mão já não consegue esquentar os meus dedos.`;
      }

      return 'Chloe inclina o corpo para espiar a margem da folha, mas antes que ela pergunte de onde veio o horário marcado às 03:17, fecho a capa do caderno com força e guardo dentro da mochila. Noah troca um olhar rápido com ela sem comentar nada alto, enquanto a chuva volta a tamborilar na cobertura metálica acima da nossa cabeça.';
    },
    nextNodeId: 'a12_06_chapter_end',
  },

  a12_06_chapter_end: {
    id: 'a12_06_chapter_end',
    sceneId: 'scene_72_a12_end',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Saída do Pátio',
    timeLabel: 'Semana 7 · Sábado, 10:15',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const activeName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const trappedAdj = g === 'fem' ? 'presa' : 'preso';

      if (state.flags.a12_confessou_traicao) {
        return `A confissão cai no chão molhado entre vocês dois sem deixar margem para desculpa. ${activeName} dá um passo atrás como se tivesse levado um empurrão no peito, olha para você com os olhos brilhando de mágoa limpa e vira as costas na direção do portão sem esperar outra palavra. Você fica ${trappedAdj} no meio do pátio de sábado ouvindo o eco seco da própria verdade.`;
      }
      if (state.flags.a12_mentiu_sumico) {
        return `${activeName} sustenta o seu olhar por cinco segundos silenciosos que parecem durar uma hora. Não há briga na frente de Chloe e Noah — apenas um “tá bom, se você diz” frio e distante que racha qualquer confiança que ainda existia ali. Você guarda as mãos nos bolsos sabendo que mentir comprou só mais um fim de semana de espera.`;
      }
      return `Mesmo com apoio sincero ao seu lado nos bancos do College, o caderno fechado dentro da mochila pesa como pedra fria contra as suas costas. A tinta desconhecida com a sua própria letra continua lá dentro — e o fim de semana inteiro antes da segunda-feira parece curto demais para o que está esperando nos corredores.`;
    },
    endOfChapter: 12,
  },

  // ==========================================
  // CAPÍTULO 13 — ESPELHO RACHADO
  // ==========================================
  a13_01_corridor_echo: {
    id: 'a13_01_corridor_echo',
    sceneId: 'scene_73_corridor_echo',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor do Bloco B',
    timeLabel: 'Semana 7 · Segunda, 11:40',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const dizzyAdj = g === 'fem' ? 'tonta' : 'tonto';
      return `No intervalo entre a terceira e a quarta aula no Westbridge Sixth Form College, o corredor do bloco B simplesmente deixa de parecer sólido. As lâmpadas fluorescentes do teto zumbem num agudo fino atrás da nuca, os armários cinzentos esticam mais longe do que o prédio permite, e o som dos meus próprios tênis bate no linóleo meio segundo depois de o pé já ter tocado o chão.\n\nOlho para as minhas mãos saindo da manga do casaco e sinto um enjoo leve, ${dizzyAdj} como se estivesse vendo meu próprio corpo de três passos atrás.`;
    },
    nextNodeId: 'a13_01b_corridor_timeskip',
  },

  a13_01b_corridor_timeskip: {
    id: 'a13_01b_corridor_timeskip',
    sceneId: 'scene_73b_corridor_timeskip',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Relógio do Bloco B',
    timeLabel: 'Semana 7 · Segunda, 11:43',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você fecha os olhos por um único segundo para conter a tontura sob a lâmpada que pisca — e quando torna a abrir, a fila de alunos junto aos bebedouros simplesmente não está mais ali. O corredor está vazio de ponta a ponta, a porta do seu armário já está trancada com o cadeado passado, e os ponteiros do relógio acima da escada saltaram três minutos inteiros sem nenhum sinal tocar.',
    nextNodeId: 'a13_02_rainy_glass_lag',
  },

  a13_02_rainy_glass_lag: {
    id: 'a13_02_rainy_glass_lag',
    sceneId: 'scene_74_rainy_glass_lag',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Janela do Corredor',
    timeLabel: 'Semana 7 · Segunda, 11:44',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você apoia a mão na parede fria junto à janela alta do corredor para tentar focar na chuva batendo contra o pátio lá fora. A vidraça escura devolve o seu contorno inteiro enquadrado pelas gotas que escorrem devagar.\n\nQuando você vira o rosto rápido na direção da escada para checar quem vem subindo, o seu reflexo no vidro molhado não vira junto. Ele permanece parado por um segundo inteiro olhando direto para a sua nuca, com os lábios entreabertos como se tivesse acabado de completar uma frase sem som — antes de dar um tranco seco no vidro e voltar a copiar o seu ângulo.',
    nextNodeId: 'a13_02b_window_whisper',
  },

  a13_02b_window_whisper: {
    id: 'a13_02b_window_whisper',
    sceneId: 'scene_74b_window_whisper',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Vidraça Molhada',
    timeLabel: 'Semana 7 · Segunda, 11:46',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Sem conseguir recuar, ergo a manga do casaco para limpar o vidro e provar para mim que foi só reflexo torto da chuva — mas o círculo embaçado de respiração quente já está marcado do lado de dentro da vidraça, na altura exata da minha testa. Os meus dedos estão gelados contra o peitoril de alumínio enquanto o vapor desaparece bem na hora em que passos dobram a esquina dos armários.',
    nextNodeId: 'a13_03_wires_choke',
  },

  a13_03_wires_choke: {
    id: 'a13_03_wires_choke',
    sceneId: 'scene_75_wires_choke',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Armários',
    timeLabel: 'Semana 7 · Segunda, 11:48',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe Martin',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'chloe', active: true },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const paleAdj = g === 'fem' ? 'pálida' : 'pálido';
      const tensionLine = state.flags.a12_confessou_traicao
        ? `Logo atrás dela, ${partnerName} diminui o passo ao perceber seus dedos brancos cravados na fresta do armário.`
        : `Logo atrás dela, ${partnerName} também acelera pelo corredor ao perceber que você está ${paleAdj} demais para quem só parou para beber água.`;

      return `Chloe dobra a esquina dos armários com os livros contra o peito e estaca na hora ao ver você segurando o metal frio com os nós dos dedos brancos. “Ei... ei, olha pra mim”, ela chama depressa, dando dois passos até o seu lado. ${tensionLine}\n\nVocê tenta abrir a boca para responder, mas um aperto gelado — como fios finos e tensos enrolados direto na traqueia — fecha o seu ar antes da primeira sílaba sair.`;
    },
    choices: CAP13_WIRES_CHOICES,
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'a13_ceder_arames',
      whisper: 'Se você falar agora, vão ouvir o quanto sua voz tá tremendo.',
    },
  },

  a13_04a_voice_broken_through: {
    id: 'a13_04a_voice_broken_through',
    sceneId: 'scene_76a_voice_broken_through',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 7 · Segunda, 11:51',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe Martin',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'chloe', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_DISPLAY[resolveActiveOrPrimary(state)];
      const partnerReaction = state.flags.a12_confessou_traicao
        ? `Mesmo com a ferida aberta entre vocês desde sábado, ${partnerName} para a dois passos de distância e estende uma garrafa de água sem dizer nenhuma palavra dura — entendendo que isto aqui é maior do que a raiva.`
        : `${partnerName} segura seu ombro firme junto com Chloe, abaixando a voz para nomear o corredor, o cheiro da chuva e a hora no relógio até suas mãos pararem de tremer.`;

      return `A voz sai áspera, cortada no meio, mas passa pela garganta e quebra o feitiço parado do corredor. Chloe fecha o corpo na frente dos outros alunos para te dar espaço de respirar, segurando seu antebraço firme. “Tudo bem, eu tô aqui — olha só pra porta da biblioteca, não olha pro vidro agora”, ela orienta rápido e firme. ${partnerReaction}`;
    },
    nextNodeId: 'a13_04b5_library_chloe_noah',
  },

  a13_04b_fled_corridor: {
    id: 'a13_04b_fled_corridor',
    sceneId: 'scene_76b_fled_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Saída dos Fundos',
    timeLabel: 'Semana 7 · Segunda, 11:51',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Saída dos Fundos',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você solta o ombro antes que os dedos de Chloe encostem no seu casaco, balança a cabeça com força seca e empurra a porta corta-fogo do fim do corredor. O chamado dela fica abafado atrás do batente pesado enquanto você atravessa a tarde chuvosa de Westbridge sem rumo certo, até acabar entrando na Biblioteca de Westbridge para fugir da garoa fria e dos olhares na rua.',
    nextNodeId: 'a13_04b5_library_chloe_noah',
  },

  a13_04b5_library_chloe_noah: {
    id: 'a13_04b5_library_chloe_noah',
    sceneId: 'scene_76b5_library_chloe_noah',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Biblioteca de Westbridge · Mesa de Estudo',
    timeLabel: 'Semana 7 · Segunda, 16:45',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe & Noah',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: true },
    text: (_g: Gender, state: GameState) => {
      const askedHelp = Boolean(state.flags.a13_pediu_ajuda_corredor);
      const arrivalLine = askedHelp
        ? 'Depois das aulas, Chloe e Noah puxam duas cadeiras para a sua mesa nos fundos da Biblioteca de Westbridge, longe das janelas grandes do corredor do College. Mesmo com o cheiro calmo de papel antigo, ninguém finge que a crise da manhã não aconteceu.'
        : 'Nos fundos quase vazios da Biblioteca de Westbridge, o ranger leve da madeira entrega Chloe e Noah parando na ponta da sua mesa com os casacos molhados. “Achou mesmo que ia sumir atrás de três estantes sem a gente achar?”, Chloe solta baixo, sentando de frente antes que você recolha a mochila.';

      return `${arrivalLine}\n\nChloe começa tentando aliviar o ar com uma piada seca sobre a sua cara de quem viu fantasma no bloco B — mas para no meio da frase, solta um riso curto sem graça e encosta a testa na borda do livro fechado. “Desculpa... é mania idiota minha”, ela admite baixo, girando o anel no dedo sem parar. “Toda vez que meu estômago fecha de ansiedade e eu sinto que tô perdendo o chão, eu jogo um comentário ácido na frente. Se eu parecer cínica primeiro, parece que fui eu quem escolheu a distância em vez de estar com medo.”\n\nAo lado dela, Noah alinha as pontas das fichas de revisão até ficarem milimetricamente retas antes de respirar fundo e baixar os ombros pela primeira vez no dia. “E eu faço o oposto”, ele diz com a voz firme e cansada. “Lá em casa cada nota, horário e escolha é cobrada como prova de que ninguém pode afrouxar um passo. Eu aprendi a segurar as costas rígidas e engolir qualquer dúvida pra minha família não achar que eu tô falhando. Só que ninguém aqui nessa mesa aguenta carregar isso sozinho o tempo todo — nem você.”`;
    },
    nextNodeId: 'a13_04b6_maya_studio_dusk',
  },

  a13_04b6_maya_studio_dusk: {
    id: 'a13_04b6_maya_studio_dusk',
    sceneId: 'scene_76b6_maya_studio_dusk',
    background: 'bg_art_studio_maya.png',
    locationLabel: 'Westbridge Sixth Form College · Ateliê ao Entardecer',
    timeLabel: 'Semana 7 · Segunda, 17:28',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'maya',
    speakerDisplay: () => 'Maya',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'maya', active: true },
    text: () =>
      'Na volta pela lateral do College para pegar seu guarda-chuva no armário, você passa pela porta do ateliê e encontra Maya ainda sozinha sob a luz fria do fim de tarde, prendendo com fita crepe uma nova folha de fachada na prancheta de madeira.\n\n“Vai direto pra casa antes que feche o tempo de vez”, ela aconselha baixo, limpando o pó de carvão dos dedos com um pano manchado e olhando um segundo a mais para a sua palidez. “E se o caminho até a rua parecer longo demais hoje... lembra do que continua de pé mesmo quando a cabeça tenta apagar tudo.”',
    nextNodeId: 'a13_04c_high_street_dejavu',
  },

  a13_04c_high_street_dejavu: {
    id: 'a13_04c_high_street_dejavu',
    sceneId: 'scene_76c_high_street_dejavu',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'High Street · Westbridge',
    timeLabel: 'Semana 7 · Segunda, 17:52',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No fim da tarde, volto a pé pela High Street sob postes que acabaram de acender na garoa. Passo pela caixa de correio vermelha, por um homem segurando um guarda-chuva rasgado e pelo letreiro piscante da farmácia — e quatro minutos depois, sem ter dobrado nenhuma esquina, passo exatamente pela mesma caixa vermelha e pelo mesmo letreiro piscando no mesmo ritmo torto.\n\nQuando travo o passo na calçada molhada, olho através da vitrine escura do Corner Coffee fechado e vejo uma silhueta usando o meu próprio casaco parada lá dentro de frente para a rua, sem se mexer.',
    nextNodeId: 'a13_04d_bus_stop_static',
  },

  a13_04d_bus_stop_static: {
    id: 'a13_04d_bus_stop_static',
    sceneId: 'scene_76d_bus_stop_static',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'High Street · Abrigo de Ônibus',
    timeLabel: 'Semana 7 · Segunda, 18:06',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Abrigo de Ônibus',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você atravessa rápido para o abrigo de vidro da parada de ônibus antes de olhar de novo para a vitrine vazia do café. O painel laranja com os horários pisca uma linha inteira de algarismos embaralhados antes de voltar ao normal, e quando você confere a hora no celular, o histórico mostra uma ligação de quatro minutos para a sua própria caixa postal que ninguém discou.',
    nextNodeId: 'a13_04e_hallway_silence',
  },

  a13_04e_hallway_silence: {
    id: 'a13_04e_hallway_silence',
    sceneId: 'scene_76e_hallway_silence',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala Escura',
    timeLabel: 'Semana 7 · Segunda, 22:18',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'A casa inteira já dorme quando você passa pela sala escura mais tarde, tentando ignorar a sensação de estar sendo observado pela própria casa. O quadro torto no corredor projeta uma sombra comprida demais sobre o rodapé, e a corrente da porta da frente balança uma única vez com um tinido metálico fino, mesmo sem vento algum do lado de dentro.',
    nextNodeId: 'a13_05_bedroom_nightfall',
  },

  a13_05_bedroom_nightfall: {
    id: 'a13_05_bedroom_nightfall',
    sceneId: 'scene_77_bedroom_nightfall',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Segunda, 23:42',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      const tiredAdj = g === 'fem' ? 'cansada' : 'cansado';
      return `Quase meia-noite de segunda-feira e eu não consegui apagar a luz nem deitar direito. O quarto fica banhado só pelo cone pequeno do abajur em cima da escrivaninha, deixando os cantos altos escuros demais sob o barulho constante da chuva.\n\nLevanto da cama de meias sem fazer barulho no assoalho, ${awakeAdj} demais para dormir e ${tiredAdj} demais para continuar olhando para o teto, e paro diante do espelho alto encostado perto do guarda-roupa.`;
    },
    nextNodeId: 'a13_05b_bedroom_shadow_watch',
  },

  a13_05b_bedroom_shadow_watch: {
    id: 'a13_05b_bedroom_shadow_watch',
    sceneId: 'scene_77b_bedroom_shadow_watch',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Segunda, 23:49',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Antes de chegar ao vidro, você nota que a cadeira da escrivaninha está girada de frente para a sua cama, e não para o caderno fechado sobre a mesa. Lá fora, as gotas na vidraça parecem desacelerar em batidas regulares, quase como dedos contando tempo no vidro até seus olhos encontrarem a borda do guarda-roupa.',
    nextNodeId: 'a13_06_mirror_crack',
  },

  a13_06_mirror_crack: {
    id: 'a13_06_mirror_crack',
    sceneId: 'scene_78_mirror_crack',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Espelho do Quarto',
    timeLabel: 'Semana 7 · Segunda, 23:54',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Uma linha fina em diagonal corta o canto superior direito do espelho — um trincado limpo que não estava ali quando você se trocou hoje de manhã. Você ergue a mão direita devagar para tocar a gola da camiseta e confirmar que não está sonhando.\n\nNo reflexo escuro do quarto, os dois braços da sua imagem continuam abaixados ao longo do corpo por dois batimentos inteiros. O rosto atrás do vidro trincado inclina milímetros mais perto da superfície, mantendo os olhos secos abertos sem piscar enquanto você já piscou duas vezes.',
    nextNodeId: 'a13_07_mirror_choice',
  },

  a13_07_mirror_choice: {
    id: 'a13_07_mirror_choice',
    sceneId: 'scene_79_mirror_choice',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Segunda, 23:57',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Um estalo seco vibra na moldura de madeira — ou talvez seja o meu próprio pulso batendo alto demais atrás das têmporas. Diante da rachadura que divide meu rosto em dois no vidro, o quarto inteiro parece esperar pelo que vou fazer antes da meia-noite virar.',
    choices: CAP13_MIRROR_CHOICES,
  },

  a13_07b_mirror_aftershock: {
    id: 'a13_07b_mirror_aftershock',
    sceneId: 'scene_79b_mirror_aftershock',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Segunda, 23:58',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.a13_ancorou_espelho) {
        return 'O vidro morde a palma da sua mão com um frio fundo demais para a temperatura do quarto. Sob a sua pele, o pulso acelera — mas do outro lado da superfície rachada, a palma colada contra a sua não vibra junto: permanece imóvel, firme, como quem segura a moldura pelo lado contrário enquanto o abajur pisca uma única vez.';
      }
      return 'O casaco pesado escorrega alguns centímetros pela ponta de cima da moldura antes de parar preso no canto. De costas para o espelho coberto, você ainda sente a nuca arrepiada como se o tecido molhado respirasse devagar atrás das suas costas — e quando a lâmpada do abajur pisca curto, o quarto inteiro mergulha num segundo de breu absoluto.';
    },
    nextNodeId: 'a13_08_aura_peak',
  },

  a13_08_aura_peak: {
    id: 'a13_08_aura_peak',
    sceneId: 'scene_80_aura_peak',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Segunda, 23:59',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const betrayed = isPlayerBetrayed(state);
      const brokeWires = Boolean(state.flags.a13_pediu_ajuda_corredor);
      const facedGlass = Boolean(state.flags.a13_ancorou_espelho);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      const romanceCut = betrayed
        ? 'Você realmente acha que esse espelho rachou hoje? Faz dias que você divide o próprio rosto em dois — uma metade sorrindo no café e a outra apagando rastro antes do café da manhã.'
        : 'Você realmente acha que ser honesto no pátio segura o vidro inteiro? Mesmo quando alguém segura teu braço no corredor, quem escreve no teu caderno às três da manhã continua aqui dentro do quarto.';

      const corridorCut = brokeWires
        ? 'Gritar pedido de ajuda entre os armários do College só provou pra todo mundo o quanto você está por um fio.'
        : 'Fugir pela porta dos fundos deixou claro que não sobrou voz nenhuma quando a pressão encosta na garganta.';

      const mirrorCut = facedGlass
        ? 'Encosta a mão no vidro gelado até amanhecer se quiser fingir coragem.'
        : 'Joga quantos casacos quiser em cima da moldura — cobrir o vidro não apaga quem mora atrás dele.';

      return `${romanceCut} ${corridorCut} ${mirrorCut} Amanhã você continua ${aloneAdj} dentro dessa pele, e o corredor do College vai abrir a porta pra ver qual dos dois vai sair andando primeiro.`;
    },
    endOfChapter: 13,
  },
};
