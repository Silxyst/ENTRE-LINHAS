import type { ChoiceOption, GameState, Gender, HotspotItem, RomancePartnerId, StoryNode } from '../types';
import { resolveAct4Partner } from './act4';

export const CAP19_START_NODE_ID = 'a19_01_river_night';
export const CAP20_START_NODE_ID = 'a20_arthur_closed_door';

const PARTNERS: readonly RomancePartnerId[] = ['olivia', 'maya', 'ethan', 'lucas'];

const PARTNER_LABELS: Record<RomancePartnerId, { bare: string; withArticle: string }> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas' },
};

function resolvePartner(state: GameState): RomancePartnerId {
  return state.romance?.activePartner ?? state.romance?.brokenWith ?? resolveAct4Partner(state);
}

function isReckoningBranch(state: GameState): boolean {
  return Boolean(
    state.flags.romance_traiu &&
      state.flags.a14_confessou_traicao &&
      !state.flags.romance_terminou,
  );
}

function isLoyalDatingBranch(state: GameState): boolean {
  return Boolean(
    !isReckoningBranch(state) &&
      (state.flags.romance_namorando || state.romance?.activePartner) &&
      !state.flags.romance_terminou,
  );
}

function isSingleOrBrokenBranch(state: GameState): boolean {
  return !isReckoningBranch(state) && !isLoyalDatingBranch(state);
}

const BRIDGE_CAP19_HOTSPOTS: HotspotItem[] = [
  {
    id: 'ponte_pedra_c19',
    label: 'Parapeito de pedra',
    xPercent: 34,
    yPercent: 56,
    flagToSet: 'inspected_ponte_pedra_c19',
    description: () =>
      'A pedra úmida do parapeito guarda o frio da semana inteira. Entre o musgo escuro junto à junta do arco, as gotas do sereno escorrem devagar sem fazer barulho, como se a ponte inteira estivesse prendendo o fôlego acima do rio.',
  },
  {
    id: 'agua_escura_c19',
    label: 'Água sob o arco',
    xPercent: 68,
    yPercent: 66,
    flagToSet: 'inspected_agua_escura_c19',
    description: () =>
      'Lá embaixo, a correnteza escura dobra o reflexo amarelo dos postes em faixas trêmulas que não se encontram direito. De vez em quando uma folha de plátano passa pela mancha de luz e some de volta na sombra da outra margem.',
  },
];

const BRIDGE_BRANCH_CHOICES: ChoiceOption[] = [
  {
    id: 'a19_enter_reckoning',
    text: () => 'Subir até o centro da ponte e encarar quem está esperando sob o poste.',
    condition: (state: GameState) => isReckoningBranch(state),
    nextNodeId: 'a19_03a_reckoning_meet',
  },
  {
    id: 'a19_enter_loyal',
    text: () => 'Atravessar até o meio do arco onde uma silhueta conhecida espera junto à pedra.',
    condition: (state: GameState) => isLoyalDatingBranch(state),
    nextNodeId: 'a19_03b_loyal_meet',
  },
  {
    id: 'a19_enter_solitary',
    text: (g: Gender) =>
      `Seguir ${g === 'fem' ? 'sozinha' : 'sozinho'} até a metade da ponte e parar diante da água escura.`,
    condition: (state: GameState) => isSingleOrBrokenBranch(state),
    nextNodeId: 'a19_03c_solitary_bridge',
  },
];

const RECKONING_CHOICES: ChoiceOption[] = PARTNERS.flatMap((partner) => [
  {
    id: 'a19_reckoning_forgive',
    text: () =>
      '“Eu quebrei o que a gente tinha e não vou fingir que foi pequeno. Mas se ainda existir espaço pra uma segunda chance com cicatriz, eu fico — sem mentir outra vez.”',
    condition: (state: GameState) => resolvePartner(state) === partner,
    nextNodeId: 'a19_05a_reckoning_aftermath',
    flagToSet: 'a19_perdao_conquistado',
    betrayalEvent: { type: 'forgive' },
    trustDelta: { partner, delta: 15 },
    auraDelta: { isolation: -4, disconnection: -3, selfNegation: -2 },
    decisionId: 'dec_a19_ponte_acerto',
    auditNote:
      'No mirante acima de Westbridge, você não minimizou a traição confessada e conquistou uma segunda chance frágil e marcada pela verdade.',
  },
  {
    id: 'a19_reckoning_release',
    text: () =>
      '“Você não merece carregar a dúvida do que eu fiz nem me vigiar pra ter paz. Eu te liberto disso sem nenhuma mentira no meio.”',
    condition: (state: GameState) => resolvePartner(state) === partner,
    nextNodeId: 'a19_05a_reckoning_aftermath',
    flagToSet: 'a19_despedida_limpa',
    betrayalEvent: { type: 'breakup' },
    auraDelta: { isolation: 3, disconnection: 3 },
    decisionId: 'dec_a19_ponte_acerto',
    auditNote:
      'Diante da verdade no mirante, você escolheu não implorar por um conserto apressado e encerrou o relacionamento de forma limpa.',
  },
]);

const LOYAL_ANCHOR_CHOICES: ChoiceOption[] = PARTNERS.flatMap((partner) => [
  {
    id: 'a19_loyal_promise_stay',
    text: () =>
      '“Eu prometo não sumir no meu próprio silêncio outra vez. Quando o ruído apertar, eu falo com você antes de fechar a porta.”',
    condition: (state: GameState) => resolvePartner(state) === partner,
    nextNodeId: 'a19_05b_loyal_aftermath',
    flagToSet: 'a19_promessa_ancora',
    trustDelta: { partner, delta: 8 },
    auraDelta: { isolation: -5, disconnection: -5, selfNegation: -3 },
    decisionId: 'dec_a19_ponte_ancora',
    auditNote:
      'No mirante acima de Westbridge, você firmou uma âncora real e prometeu não desaparecer no silêncio quando a madrugada pesar.',
  },
  {
    id: 'a19_loyal_hold_close',
    text: () =>
      '“Não sei se a noite vai ser fácil hoje... só segura a minha mão aqui no mirante mais um pouco até o meu peito voltar pro lugar.”',
    condition: (state: GameState) => resolvePartner(state) === partner,
    nextNodeId: 'a19_05b_loyal_aftermath',
    flagToSet: 'a19_promessa_ancora',
    trustDelta: { partner, delta: 6 },
    auraDelta: { isolation: -4, disconnection: -4, selfNegation: -3 },
    decisionId: 'dec_a19_ponte_ancora',
    auditNote:
      'Você baixou a defesa perto do rio e aceitou apoio real antes de encarar o fim da noite em Westbridge.',
  },
]);

const SOLITARY_WATER_CHOICES: ChoiceOption[] = [
  {
    id: 'a19_water_step_back',
    text: () =>
      'Firmar as duas mãos na pedra gelada da ponte, puxar o ar fundo e recusar que o reflexo escuro decida quem você é.',
    nextNodeId: 'a19_05c_solitary_aftermath',
    flagToSet: 'a19_segurou_margem',
    auraDelta: { isolation: -2, selfNegation: -3, disconnection: -2 },
    decisionId: 'dec_a19_reflexo_rio',
    auditNote:
      'Diante da água escura, você segurou o próprio chão na pedra fria e se afastou do vazio antes que ele tomasse conta.',
  },
  {
    id: 'a19_water_stare',
    text: () =>
      'Continuar olhando para o rosto na água até a correnteza apagar o contorno conhecido e sobrar só estranheza.',
    nextNodeId: 'a19_05c_solitary_aftermath',
    flagToSet: 'a19_olhou_reflexo',
    isNegativeOption: true,
    auraDelta: { isolation: 4, selfNegation: 4, disconnection: 3 },
    decisionId: 'dec_a19_reflexo_rio',
    auditNote:
      'Sem ninguém ao seu lado na ponte, você deixou o próprio reflexo no rio parecer mais distante e estranho do que a margem real.',
  },
];

const DREAM_STREET_CAP20_HOTSPOTS: HotspotItem[] = [
  {
    id: 'vitrine_sonho_c20',
    label: 'Vidro da vitrine',
    xPercent: 32,
    yPercent: 48,
    flagToSet: 'inspected_vitrine_sonho_c20',
    description: () =>
      'No vidro embaçado do Corner Coffee não há mesas nem balcão lá dentro — apenas o reflexo comprido de fileiras de armários metálicos que não caberiam em café nenhum de Westbridge.',
  },
  {
    id: 'relogio_rua_c20',
    label: 'Relógio da esquina',
    xPercent: 72,
    yPercent: 30,
    flagToSet: 'inspected_relogio_rua_c20',
    description: () =>
      'O mostrador iluminado acima da farmácia travou em 04:02. O ponteiro dos segundos treme no mesmo milímetro sem conseguir pular para a próxima marca.',
  },
];

const ARTHUR_GRIEF_CHOICES: ChoiceOption[] = [
  {
    id: 'a20_arthur_leave_note',
    text: () =>
      'Arrancar uma folha do caderno da mochila, escrever duas linhas agradecendo pelos cafés quentes e deixar o bilhete entre as flores brancas no degrau.',
    nextNodeId: 'a20_01_return_corridor',
    flagToSet: 'grief_arthur_honored',
    auraDelta: { isolation: -3, disconnection: -3, selfNegation: -2 },
    decisionId: 'dec_a20_arthur_luto',
    auditNote:
      'Diante da porta fechada do Corner Coffee, você deixou um bilhete entre as flores brancas para agradecer a Arthur pelos cafés e pela escuta.',
  },
  ...PARTNERS.map((partner): ChoiceOption => ({
    id: 'a20_arthur_talk_partner',
    text: () =>
      `Pegar o celular ali mesmo na calçada e mandar mensagem para ${PARTNER_LABELS[partner].bare}: dizer em voz alta que o Arthur se foi em vez de carregar o choque no escuro.`,
    condition: (state: GameState) =>
      !isSingleOrBrokenBranch(state) && resolvePartner(state) === partner,
    nextNodeId: 'a20_01_return_corridor',
    flagToSet: 'grief_arthur_honored',
    trustDelta: { partner, delta: 5 },
    auraDelta: { isolation: -4, disconnection: -4, selfNegation: -2 },
    decisionId: 'dec_a20_arthur_luto',
    auditNote: `Na calçada do Corner Coffee em luto, você procurou ${PARTNER_LABELS[partner].bare} em vez de deixar a culpa silenciosa fechar a porta.`,
  })),
  {
    id: 'a20_arthur_swallow_alone',
    text: (g: Gender) =>
      `Recuar da vitrine sem deixar nada no degrau, enfiar as mãos nos bolsos do casaco e engolir a perda ${
        g === 'fem' ? 'sozinha' : 'sozinho'
      }.`,
    nextNodeId: 'a20_01_return_corridor',
    flagToSet: 'grief_arthur',
    isNegativeOption: true,
    auraDelta: { isolation: 4, disconnection: 4, selfNegation: 4 },
    decisionId: 'dec_a20_arthur_luto',
    auditNote:
      'Diante do aviso na porta do Corner Coffee, você engoliu a perda de Arthur em silêncio e seguiu pela calçada sem dividir o peso.',
  },
];

const CORRIDOR_CLIMAX_CHOICES: ChoiceOption[] = [
  {
    id: 'a20_enfrentar_corredor',
    text: (g: Gender) =>
      `“Eu não vou morar nesse corredor. Mesmo com medo, eu não sou só o que você repete — e ${
        g === 'fem' ? 'acordada' : 'acordado'
      } eu escolho sair daqui.”`,
    nextNodeId: 'a20_07a_stood_ground',
    flagToSet: 'a20_enfrentou_silhueta',
    auraDelta: { isolation: -6, selfNegation: -6, disconnection: -5 },
    decisionId: 'dec_a20_corredor_climax',
    auditNote:
      'No clímax do corredor, você encarou a silhueta de olhos azul-gelo face a face, regulou a própria respiração e recusou continuar fora do mundo real.',
  },
  {
    id: 'a20_afundar_corredor',
    text: () =>
      'Parar os passos no meio do corredor e baixar os ombros — aqui dentro ao menos ninguém vê as rachaduras.',
    nextNodeId: 'a20_07b_swallowed_silence',
    flagToSet: 'a20_afundou_corredor',
    isNegativeOption: true,
    auraDelta: { isolation: 7, selfNegation: 7, disconnection: 6 },
    decisionId: 'dec_a20_corredor_climax',
    auditNote:
      'Diante da silhueta no corredor sem fim, você cedeu ao cansaço e aceitou o silêncio fechado em vez de forçar o retorno para fora.',
  },
];

export const ACT19_20_NODES: Record<string, StoryNode> = {
  // =========================================================================
  // CAPÍTULO 19 — PONTE SEM MARGEM
  // =========================================================================

  a19_01_river_night: {
    id: 'a19_01_river_night',
    sceneId: 'scene_110_cap19_river_night',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Trilha da Margem',
    timeLabel: 'Semana 7 · Sexta, 21:40',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Desço a rampa de cascalho do Riverside Park quase às dez da noite, com a gola do casaco levantada contra a neblina que sobe da água. Quase um ano inteiro em Westbridge já deixou marca nessa reta final do College — o grupo com cortes novos, outro estilo e postura mais firme pelos corredores. Até a minha irmã já está claramente adolescente agora. Depois de tudo o que rachou nesta semana pela cidade, as casas de tijolo parecem pequenas demais para conter qualquer coisa. À frente, os postes baixos da trilha recortam a bruma cinzenta até a ponte de pedra — onde o rio corre largo e escuro entre duas margens que quase somem no nevoeiro.',
    hotspots: BRIDGE_CAP19_HOTSPOTS,
    nextNodeId: 'a19_01b_wet_promenade',
  },

  a19_01b_wet_promenade: {
    id: 'a19_01b_wet_promenade',
    sceneId: 'scene_110b_cap19_wet_promenade',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Alameda de Pedra',
    timeLabel: 'Semana 7 · Sexta, 21:42',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Caminho devagar pela alameda de lajes molhadas que acompanha a curva do rio, ouvindo cada passo ranger no musgo fino entre as pedras. O cheiro de terra encharcada e folha de plátano pisada sobe frio até o rosto. Do outro lado da água, as luzes baixas das casas de Westbridge tremem na superfície escura como brasas que ninguém se aproxima para soprar — bonitas de longe, mas incapazes de aquecer o ar parado desta margem.',
    nextNodeId: 'a19_01c_stone_arch_approach',
  },

  a19_01c_stone_arch_approach: {
    id: 'a19_01c_stone_arch_approach',
    sceneId: 'scene_110c_cap19_stone_arch_approach',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Base da Ponte',
    timeLabel: 'Semana 7 · Sexta, 21:44',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      if (isReckoningBranch(state)) {
        const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
        return `Paro um segundo antes do primeiro degrau da ponte, sentindo o frio da pedra atravessar a sola do tênis. Nesta semana inteira eu aprendi a ensaiar desculpas rápidas no corredor do College ou atrás da tela do celular; aqui embaixo, diante do arco cinzento onde ${partnerName} me espera, nenhuma frase ensaiada serve para segurar o peso do que já foi dito.`;
      }
      if (isLoyalDatingBranch(state)) {
        const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
        return `Paro junto ao pilar gasto na base da ponte e respiro fundo o ar úmido do crepúsculo. Depois de dias sentindo Westbridge encolher ao redor da minha própria cabeça, saber que ${partnerName} atravessou o parque no frio para me encontrar aqui tira metade do nó dos meus ombros antes mesmo de eu subir o primeiro degrau.`;
      }
      return 'Paro junto ao pilar gasto na base da ponte com as mãos enfiadas fundo nos bolsos do casaco. O nevoeiro ralo encosta nos bancos vazios da trilha e abafa até o ruído distante dos carros na High Street, deixando o parque inteiro reduzido ao som contínuo da água batendo contra a alvenaria escura.';
    },
    nextNodeId: 'a19_02_bridge_threshold',
  },

  a19_02_bridge_threshold: {
    id: 'a19_02_bridge_threshold',
    sceneId: 'scene_111_cap19_bridge_threshold',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Entrada da Ponte',
    timeLabel: 'Semana 7 · Sexta, 21:46',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Ponte de Pedra',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      if (isReckoningBranch(state)) {
        const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
        return `Subo os três degraus gastos da ponte sentindo o pulso bater seco atrás das orelhas. Lá no alto do arco, sob o círculo pálido da única luminária acesa, ${partnerName} está de frente para o parapeito, esperando sem olhar para o celular — como quem marcou este encontro sabendo que não existe mais desvio possível para nenhum dos dois.`;
      }
      if (isLoyalDatingBranch(state)) {
        const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
        return `Subo os degraus úmidos da ponte devagar e vejo ${partnerName} esperando na curva do parapeito com as mãos enfiadas no casaco e o olhar erguido na minha direção assim que o cascalho entrega os meus passos. Mesmo no frio de sexta à noite, a presença ali no meio do arco corta metade do peso que eu trouxe da cidade.`;
      }
      return 'Subo os degraus úmidos da ponte sem encontrar ninguém de um lado ao outro da pedra cinzenta. Só o chiado contínuo do rio lá embaixo e o reflexo quebrado dos postes acompanham o som solitário dos meus passos até o meio do arco.';
    },
    choices: BRIDGE_BRANCH_CHOICES,
  },

  a19_03a_reckoning_meet: {
    id: 'a19_03a_reckoning_meet',
    sceneId: 'scene_112_cap19_reckoning',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Centro da Ponte',
    timeLabel: 'Semana 7 · Sexta, 21:52',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Centro da Ponte',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const sincereAdj = g === 'fem' ? 'sincera' : 'sincero';
      if (partner === 'olivia') {
        return 'Olivia vira o rosto devagar quando você para a dois passos de distância. Os olhos dela estão inchados do vento frio e de noites mal dormidas, mas não há cena nem grito na voz quando ela fala baixo por cima do barulho do rio: “Quando você me contou a verdade lá atrás, eu achei que ia odiar você na mesma hora. O que doeu pior foi perceber que a pior parte não foi a mentira... foi notar o quanto você ainda se esconde até depois de confessar.”';
      }
      if (partner === 'maya') {
        return 'Maya não cruza os braços nem tenta parecer mais dura do que está; ela apoia os cotovelos na pedra fria por um segundo e encara você direto, sem filtro nenhum. “Eu passei dias tentando separar o que foi confusão tua do que foi falta de respeito comigo”, ela diz baixo, com a voz firme tremendo só nas pontas das palavras. “Você teve coragem de admitir o que fez, e isso conta. Mas coragem de confessar não paga o estrago sozinha.”';
      }
      if (partner === 'ethan') {
        return `Ethan solta o ar devagar pelo nariz, o vapor branco sumindo rápido entre vocês dois sob a luz do poste. Não sobrou nenhuma piada fácil no rosto dele — só cansaço limpo e honestidade crua. “Eu não vim aqui pra fazer tribunal nem pra jogar nada na tua cara”, ele fala sério, olhando direto nos seus olhos. “Você me contou a verdade quando podia ter varrido pra debaixo do tapete. Só que eu ainda tô tentando entender se você quer ficar comigo ou só não quer ficar ${aloneAdj}.”`;
      }
      return `Lucas tira as mãos dos bolsos e segura a borda úmida do parapeito como quem precisa de ponto fixo antes de falar. O olhar dele sustenta o seu sem raiva barulhenta, o que torna o silêncio entre vocês ainda mais pesado. “Eu li todas as mensagens antigas de novo ontem à noite”, ele admite baixo. “Quando você confessou, doeu igual corte limpo. Eu não consigo voltar pro começo como se nada tivesse acontecido — mas também não vou fingir que não te escutei ser ${sincereAdj}.”`;
    },
    nextNodeId: 'a19_03a2_scar_accounting',
  },

  a19_03a2_scar_accounting: {
    id: 'a19_03a2_scar_accounting',
    sceneId: 'scene_112a2_cap19_scar_accounting',
    background: 'bg_rooftop_overlook.png',
    locationLabel: 'Mirante Alto · Vista de Westbridge',
    timeLabel: 'Semana 7 · Sexta, 21:55',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const ownAccount =
        'Vocês sobem a trilha inclinada que sai da margem até o mirante alto acima do parque, onde o vento noturno sopra limpo sobre as luzes mornas e acesas de Westbridge inteira espalhadas lá embaixo. Sem o eco fechado do rio, coloco na mesa cada pedaço da conta: as tardes em que escolhi me esconder atrás de silêncios convenientes, os recados respondidos pela metade para não encarar o estrago, e o momento exato em que quebrei a confiança antes mesmo de ter coragem de confessar.';

      if (partner === 'olivia') {
        return `${ownAccount}\n\nOlivia escuta olhando para o traço dourado das ruas lá embaixo, os dedos apertando a manga do próprio casaco antes de abrir a defesa mais funda dela. “Você acha que só você se esconde?”, ela pergunta quase num sussurro, os olhos brilhando contra a luz da cidade. “Eu passei a vida inteira tentando ser a pessoa fácil, organizada, que aguenta tudo sem dar trabalho pra ninguém. Tenho pavor de mostrar quando tô esgotada por dentro e descobrir que só me queriam enquanto eu segurava a barra sozinha. Se eu ficar hoje, é sabendo da marca inteira — e sem nenhum dos dois fingindo que não dói.”`;
      }
      if (partner === 'maya') {
        return `${ownAccount}\n\nMaya apoia as mãos na grade fria do mirante, encarando os telhados iluminados lá embaixo antes de soltar um riso curto sem humor nenhum. “Eu uso sarcasmo e caderno fechado desde cedo pra ninguém chegar perto o bastante de me deixar pela metade”, ela confessa baixo, a voz mais crua do que nunca. “Morro de medo de abrir o meu espaço inteiro pra alguém e assistir essa pessoa virar visita de passagem. Honestidade tardia não apaga a cicatriz, mas pelo menos coloca os dois pés no mesmo chão antes de qualquer decisão.”`;
      }
      if (partner === 'ethan') {
        return `${ownAccount}\n\nEthan fica quieto por alguns segundos olhando as janelas acesas de Westbridge lá embaixo, tirando o boné até o vento bagunçar seu cabelo. “Todo mundo acha que eu sou o cara que segura o clima leve quando o mundo cai”, ele admite com a voz rouca, sem nenhuma piada para esconder o rosto. “Lá em casa aprendi cedo que ninguém tem paciência quando você desaba — então eu faço barulho pra ninguém notar o quanto tenho medo de ficar sobrando quando a noite pesa. Valeu por falar tudo pelo nome certo. Agora me diz se você aguenta olhar para essa rachadura comigo sem fugir.”`;
      }
      return `${ownAccount}\n\nLucas apoia os cotovelos na grade do mirante, observando as casas acesas lá embaixo e a faixa escura da água onde o parque começa. “Eu cresci numa casa lotada onde todo mundo falava ao mesmo tempo e ninguém nunca percebia quando eu ficava quieto no canto”, ele confessa baixo, a voz calma mas rasgada pela honestidade. “Foi por isso que aprendi a ir pra beira da água: lá embaixo o barulho para, e eu não preciso disputar espaço pra existir. Quando você se trancou e mentiu pra mim, bateu exatamente nesse medo antigo de virar invisível outra vez pra quem eu mais deixei entrar.”`;
    },
    nextNodeId: 'a19_04a_reckoning_choice',
  },

  a19_04a_reckoning_choice: {
    id: 'a19_04a_reckoning_choice',
    sceneId: 'scene_113_cap19_reckoning_choice',
    background: 'bg_rooftop_overlook.png',
    locationLabel: 'Mirante Alto · Vista de Westbridge',
    timeLabel: 'Semana 7 · Sexta, 21:58',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Mirante Alto · Vista de Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      return `Com o brilho morno de Westbridge estendido atrás dos ombros, ${partnerName} dá um passo curto para perto, deixando só o espaço de uma respiração entre vocês no mirante vazio. “Me fala sem me poupar e sem tentar consertar com frase bonita”, pede em voz baixa, sem desviar o rosto. “O que você quer fazer com o que sobrou da gente aqui em cima?”`;
    },
    choices: RECKONING_CHOICES,
  },

  a19_05a_reckoning_aftermath: {
    id: 'a19_05a_reckoning_aftermath',
    sceneId: 'scene_114_cap19_reckoning_aftermath',
    background: 'bg_rooftop_overlook.png',
    locationLabel: 'Mirante Alto · Vista de Westbridge',
    timeLabel: 'Semana 7 · Sexta, 22:06',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const thanksWord = partner === 'olivia' || partner === 'maya' ? 'Obrigada' : 'Obrigado';
      if (state.flags.a19_perdao_conquistado) {
        return `${partnerName} fecha os olhos por dois segundos inteiros diante das luzes baixas da cidade e assente devagar — sem sorriso fácil, sem apagar a cicatriz. Quando os dedos encontram os seus na grade fria do mirante, o toque é cuidadoso, quase frágil, como quem aceita recomeçar do chão sabendo exatamente onde o vidro quebrou. “Sem mais silêncio escondido então”, ${partnerName} murmura baixo antes de começarmos a descer juntos a trilha de volta ao parque.`;
      }
      return `${partnerName} respira fundo, olha uma última vez para as luzes de Westbridge lá embaixo e concorda uma única vez com um movimento sereno da cabeça. Há tristeza nítida ali, mas nenhuma raiva turva — só o alívio duro de duas pessoas que pararam de empurrar uma mentira ladeira abaixo. “${thanksWord} por não prometer o que não ia segurar”, diz baixo antes de virar pela descida oposta do mirante rumo às árvores do parque.`;
    },
    nextNodeId: 'a19_05a2_reckoning_walk',
  },

  a19_05a2_reckoning_walk: {
    id: 'a19_05a2_reckoning_walk',
    sceneId: 'scene_114a2_cap19_reckoning_walk',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Descida do Mirante',
    timeLabel: 'Semana 7 · Sexta, 22:11',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Trilha de Descida',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      if (state.flags.a19_perdao_conquistado) {
        return `Vocês descem os degraus de pedra do mirante lado a lado de volta ao parque, sem pressa de preencher o espaço com conversa leve. Entre os passos no cascalho molhado, o toque dos dedos de ${partnerName} não tenta fingir que tudo voltou a ser simples — é apenas a decisão teimosa de continuar caminhando na mesma margem mesmo sabendo onde a pedra escorrega.`;
      }
      return `Você permanece ${stoppedAdj} no último patamar da descida enquanto o som dos passos de ${partnerName} no cascalho do parque fica cada vez mais baixo até se misturar ao barulho contínuo da água. O peito dói limpo, sem veneno nem remorso turvo: pela primeira vez em semanas, você não deixou ninguém preso a uma versão falsa sua para adiar uma despedida necessária.`;
    },
    nextNodeId: 'a19_06_bridge_departure',
  },

  a19_03b_loyal_meet: {
    id: 'a19_03b_loyal_meet',
    sceneId: 'scene_112b_cap19_loyal_meet',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Centro da Ponte',
    timeLabel: 'Semana 7 · Sexta, 21:52',
    period: 'evening',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Centro da Ponte',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const hiddenGuilt = state.flags.romance_traiu && !state.flags.a14_confessou_traicao;
      const coffeeEcho = state.flags.a18_cedeu_ruido
        ? 'Depois da forma fria com que a sua garganta travou no Corner Coffee, '
        : state.flags.a18_atravessou_ruido
          ? 'Ainda com a lembrança de ter atravessado o ruído juntos no Corner Coffee, '
          : '';
      const guiltNote = hiddenGuilt
        ? `${coffeeEcho}mesmo com a lembrança do segredo que você nunca confessou pesando atrás das costelas, `
        : coffeeEcho;

      if (partner === 'olivia') {
        return `${guiltNote}Olivia estende a mão antes mesmo de você terminar de subir o arco e puxa sua manga para perto da gola quente do cachecol dela. O rio passa escuro lá embaixo, mas o jeito firme como ela encosta a testa na sua por um instante devolve peso real ao chão. “Você saiu andando tão rápido depois do College hoje que eu vim direto pra cá”, ela murmura baixo. “Eu sei que sua cabeça tá tentando te puxar pra longe de todo mundo... mas aqui fora ainda existe eu e você.”`;
      }
      if (partner === 'maya') {
        return `${guiltNote}Maya não faz discurso — ela só desliza os dedos entre os seus com firmeza calma, trazendo sua mão para cima do parapeito onde os dois conseguem sentir o vento gelado e o calor vivo um do outro ao mesmo tempo. “Não precisa me explicar tudo esta noite”, ela diz olhando direto nos seus olhos. “Só não atravessa essa ponte como se não tivesse ninguém esperando você voltar do outro lado.”`;
      }
      if (partner === 'ethan') {
        return `${guiltNote}Ethan passa o braço firme pelos seus ombros assim que você chega perto, puxando você para o lado protegido do vento no meio da ponte. A respiração dele sai calma perto do seu rosto, sem pressa nenhuma de ir embora. “Eu vim pra cá porque conheço a tua cara quando você decide carregar o mundo inteiro na mochila”, ele fala baixo. “Pode estar tudo estranho na cidade, mas você não tá ${aloneAdj} nessa margem.”`;
      }
      return `${guiltNote}Lucas fecha a distância entre vocês dois sem pressa e segura suas duas mãos entre as dele, soprando devagar para tirar o gelo dos seus dedos antes de olhar no fundo dos seus olhos. “Às vezes parece que Westbridge inteira quer que a gente suma dentro do próprio quarto”, ele murmura sereno. “Mas você veio até aqui, e eu tô exatamente aqui na tua frente. Segura isso comigo hoje.”`;
    },
    nextNodeId: 'a19_03b2_loyal_anchor_talk',
  },

  a19_03b2_loyal_anchor_talk: {
    id: 'a19_03b2_loyal_anchor_talk',
    sceneId: 'scene_112b2_cap19_loyal_anchor_talk',
    background: 'bg_rooftop_overlook.png',
    locationLabel: 'Mirante Alto · Vista de Westbridge',
    timeLabel: 'Semana 7 · Sexta, 21:56',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Mirante Alto · Vista de Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const quietAdj = g === 'fem' ? 'calada' : 'calado';

      if (partner === 'olivia') {
        return `Vocês sobem a alameda inclinada que sai da ponte até o mirante alto, onde as luzes quentes das casas e ruas de Westbridge brilham em fileiras mornas lá embaixo. Olivia apoia as costas na grade fria ao seu lado, mantendo a sua mão entre as dela. “Quando você fica ${quietAdj} desse jeito nos corredores do College, eu reconheço na hora porque eu também faço isso”, ela confessa baixo, sem o tom sempre firme de sempre. “Em casa eu sempre fui a filha que não dá trabalho, que resolve tudo quieta para não preocupar ninguém — e às vezes morro de medo de baixar a guarda e descobrir que ninguém fica perto quando eu não tô inteira. Comigo você não precisa fazer força pra parecer bem. Só me deixa bater na porta.”`;
      }
      if (partner === 'maya') {
        return `Vocês sobem da margem do rio até o mirante alto acima do parque, olhando juntos o brilho dourado das janelas de Westbridge lá embaixo. Maya encosta os cotovelos na grade metálica e solta o ar devagar, deixando cair a ironia habitual. “Sabe por que eu passo tanto tempo desenhando todo mundo de fora?”, ela murmura baixo enquanto o vento solta uma mecha de cabelo sobre a gola do casaco. “Porque eu morro de medo de abrir o meu espaço para alguém e depois assistir a pessoa fechar a mala e sumir. Eu prefiro uma ligação tua às três da manhã com a voz quebrada do que te ver desaparecer atrás do vidro.”`;
      }
      if (partner === 'ethan') {
        return `Vocês sobem os degraus de pedra do parque até o mirante alto, de onde Westbridge inteira parece um mapa quente de lâmpadas acesas contra a noite. Ethan ajusta o cachecol perto do seu queixo e baixa a guarda de um jeito que quase nunca mostra na frente do pessoal. “Todo mundo acha que porque eu faço piada e chego inteiro nos lugares, nada me pega por dentro”, ele diz baixo, apertando sua mão sem pressa. “Lá em casa a regra sempre foi engolir o tranco sem fazer barulho, então eu virei o cara que segura o clima pros outros. Só que contigo eu não quero essa armadura. Amanhã a gente toma café no Corner Coffee, vai pro College e divide o peso de verdade.”`;
      }
      return `Vocês sobem da margem úmida até o mirante alto do parque, de onde a cidade inteira brilha em pontos quentes e mornos lá embaixo, longe da neblina do rio. Lucas aproxima o ombro do seu na grade fria e fica um segundo em silêncio antes de falar sobre si mesmo como quase nunca faz. “Eu cresci numa casa sempre cheia de gente, vozes em cima de vozes, e mesmo no meio da sala eu me sentia completamente invisível”, ele conta baixo, olhando para a faixa escura da água lá no fundo. “Foi assim que eu aprendi a vir ficar quieto perto do rio — porque aqui eu não preciso gritar pra caber. Eu sei o que é sumir no próprio silêncio. Enquanto você segurar a minha mão aqui em cima, não precisa carregar essa casa inteira nas costas.”`;
    },
    nextNodeId: 'a19_04b_loyal_promise',
  },

  a19_04b_loyal_promise: {
    id: 'a19_04b_loyal_promise',
    sceneId: 'scene_113b_cap19_loyal_promise',
    background: 'bg_rooftop_overlook.png',
    locationLabel: 'Mirante Alto · Vista de Westbridge',
    timeLabel: 'Semana 7 · Sexta, 22:00',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      return `Olho das luzes mornas de Westbridge espalhadas lá embaixo de volta para o rosto real de ${partnerName} bem à minha frente. Pela primeira vez em dias, o nó apertado na garganta afrouxa o suficiente para deixar passar uma verdade inteira sem precisar ensaiar.`;
    },
    choices: LOYAL_ANCHOR_CHOICES,
  },

  a19_05b_loyal_aftermath: {
    id: 'a19_05b_loyal_aftermath',
    sceneId: 'scene_114b_cap19_loyal_aftermath',
    background: 'bg_rooftop_overlook.png',
    locationLabel: 'Mirante Alto · Vista de Westbridge',
    timeLabel: 'Semana 7 · Sexta, 22:08',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      return `${partnerName} aperta meus dedos uma última vez diante da vista acesa de Westbridge antes de começarmos a descer juntos os degraus do mirante rumo à rua principal, combinando de deixar o celular com som alto a madrugada inteira. O frio não sumiu da noite, mas agora existe uma linha esticada entre este alto e o lado de fora — e eu sei exatamente o nome de quem está segurando a outra ponta.`;
    },
    nextNodeId: 'a19_05b2_loyal_promenade_walk',
  },

  a19_05b2_loyal_promenade_walk: {
    id: 'a19_05b2_loyal_promenade_walk',
    sceneId: 'scene_114b2_cap19_loyal_promenade_walk',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Trilha do Portão',
    timeLabel: 'Semana 7 · Sexta, 22:12',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Trilha do Portão',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      return `Vocês descem do mirante e caminham devagar pela alameda úmida de volta para a rua iluminada, os ombros encostando a cada curva da trilha enquanto o som do rio fica para trás. ${partnerName} solta uma observação simples sobre o frio da semana e o recesso que começa amanhã — e é justamente essa normalidade pequena, quase banal, que devolve nitidez às árvores e ao chão de pedra sob os seus pés.`;
    },
    nextNodeId: 'a19_06_bridge_departure',
  },

  a19_03c_solitary_bridge: {
    id: 'a19_03c_solitary_bridge',
    sceneId: 'scene_112c_cap19_solitary',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Centro da Ponte',
    timeLabel: 'Semana 7 · Sexta, 21:54',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const brokenName = state.romance?.brokenWith
        ? PARTNER_LABELS[state.romance.brokenWith].bare
        : null;
      const coffeeMemory = state.flags.a18_cedeu_ruido
        ? ' O gosto metálico de ter deixado o ruído empurrar quem ainda tentava alcançar você no Corner Coffee ainda arranha na garganta.'
        : state.flags.a18_atravessou_ruido
          ? ' Nem o esforço de ter rompido o ruído no Corner Coffee impediu o vento frio de soprar só de um lado hoje.'
          : '';
      const emptyBeat = brokenName
        ? `A lembrança do último olhar de ${brokenName} ainda pesa no espaço vazio ao lado do meu cotovelo, como se a pedra da ponte guardasse o lugar que não existe mais.${coffeeMemory}`
        : `Não há ninguém vindo do outro lado do parque, nem mensagem esperando para ser respondida no bolso do casaco.${coffeeMemory}`;

      return `Apoio as palmas no parapeito gelado e olho por cima da borda para o rio que corre sem pressa debaixo do arco. ${emptyBeat} A superfície preta quase não devolve a forma das árvores — só um espelho tremido onde o meu próprio contorno parece recortado fora do lugar.`;
    },
    nextNodeId: 'a19_03c2_solitary_dusk_water',
  },

  a19_03c2_solitary_dusk_water: {
    id: 'a19_03c2_solitary_dusk_water',
    sceneId: 'scene_112c2_cap19_solitary_dusk_water',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Parapeito da Ponte',
    timeLabel: 'Semana 7 · Sexta, 21:57',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Continuo com os cotovelos firmes sobre a pedra úmida da ponte, acompanhando com os olhos uma fileira lenta de folhas escuras que a correnteza puxa para baixo do arco e devolve do outro lado já fora de vista. Lá longe, atrás da copa preta dos plátanos, um ônibus passa pela High Street com as janelas acesas feito um aquário distante. A cidade inteira parece funcionar por trás de um vidro grosso onde o som chega atrasado e sem temperatura.',
    nextNodeId: 'a19_04c_water_reflection',
  },

  a19_04c_water_reflection: {
    id: 'a19_04c_water_reflection',
    sceneId: 'scene_113c_cap19_water_reflection',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Água Escura',
    timeLabel: 'Semana 7 · Sexta, 22:01',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando inclino o queixo para enxergar melhor entre as ondulações, o rosto lá embaixo demora um batimento inteiro para acompanhar o movimento dos meus ombros. Sob a luz fria do poste da margem, dois reflexos claros brilham por meio segundo no lugar dos olhos na água escura — imóveis, esperando ver se eu recuo da pedra ou se deixo o silêncio me convencer de que não há mais ninguém para encontrar lá fora.',
    choices: SOLITARY_WATER_CHOICES,
  },

  a19_05c_solitary_aftermath: {
    id: 'a19_05c_solitary_aftermath',
    sceneId: 'scene_114c_cap19_solitary_aftermath',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Saída da Ponte',
    timeLabel: 'Semana 7 · Sexta, 22:08',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.a19_segurou_margem) {
        return 'Aperto a pedra áspera com força suficiente para sentir os dedos doerem no frio e dou dois passos firmes para trás até o centro do piso da ponte. O reflexo na água se desfaz na mesma hora em espuma escura. Ainda estou por conta própria nesta volta para casa, mas os pés continuam firmes no chão.';
      }
      return 'Desvio os olhos do parapeito tarde demais para evitar a sensação de que deixei metade da minha nitidez escorrer junto com a correnteza. Quando desço os degraus da ponte rumo à rua vazia, o casaco parece pesar o dobro nos ombros.';
    },
    nextNodeId: 'a19_05c2_solitary_walk_back',
  },

  a19_05c2_solitary_walk_back: {
    id: 'a19_05c2_solitary_walk_back',
    sceneId: 'scene_114c2_cap19_solitary_walk_back',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Trilha Norte',
    timeLabel: 'Semana 7 · Sexta, 22:12',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.a19_segurou_margem) {
        return 'Caminho pela trilha de pedra molhada mantendo o olhar erguido na linha dos postes baixos até a saída. O parque continua deserto e o frio aperta os dedos dentro dos bolsos, mas cada passo no cascalho soa sólido o bastante para lembrar que ainda há chão real debaixo dos pés.';
      }
      return 'Sigo pelos postes baixos da trilha norte sem olhar outra vez para trás, mas a impressão de ter deixado parte da minha atenção presa à correnteza escura continua colada na nuca. O silêncio entre as árvores parece alto demais, como se estivesse escutando a cadência dos meus próprios passos.';
    },
    nextNodeId: 'a19_06_bridge_departure',
  },

  a19_06_bridge_departure: {
    id: 'a19_06_bridge_departure',
    sceneId: 'scene_115_cap19_departure',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Portão Norte',
    timeLabel: 'Semana 7 · Sexta, 22:18',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Portão Norte',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Ao cruzar o portão de ferro na saída do parque, o sino distante do centro de Westbridge bate uma vez só e se apaga na neblina. O ar da rua noturna muda de densidade de repente — frio demais, parado demais — como se a cidade inteira estivesse deslizando devagar da vigília para o corredor de onde ninguém consegue sair correndo.',
    nextNodeId: 'a19_06b_dusk_iron_gate',
  },

  a19_06b_dusk_iron_gate: {
    id: 'a19_06b_dusk_iron_gate',
    sceneId: 'scene_115b_cap19_dusk_iron_gate',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Grade do Portão',
    timeLabel: 'Semana 7 · Sexta, 22:19',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      if (state.flags.a19_promessa_ancora) {
        return `Mesmo depois de me despedir de ${partnerName} na esquina iluminada e seguir o último quarteirão até casa, olho uma última vez através das barras frias do portão para o arco escuro da ponte. O calor da conversa ainda dura nas mãos, mas a cidade noturna parece respirar mais devagar do que o normal.`;
      }
      if (state.flags.a19_perdao_conquistado) {
        return `Depois de acompanhar ${partnerName} até a dobra da avenida e prometer mandar mensagem ao chegar em casa, paro um instante com os dedos na grade gelada do parque. A cicatriz entre nós continua exposta no ar frio — real, difícil, mas ao menos do lado de fora do silêncio.`;
      }
      if (state.flags.a19_despedida_limpa) {
        return `Seguro a barra fria do portão de ferro por um instante antes de sair de vez do parque. Deixar ${partnerName} ir sem mentira foi a escolha mais limpa que restava, mas o eco dos próprios passos na calçada vazia agora parece cortar o quarteirão inteiro ao meio.`;
      }
      return 'Encosto a palma na grade úmida do portão de ferro por um segundo antes de ganhar a calçada. O frio do metal não desperta — apenas marca com nitidez o limite entre o parque escuro que ficou para trás e as ruas desertas de Westbridge à frente.';
    },
    nextNodeId: 'a19_06c_thin_street_air',
  },

  a19_06c_thin_street_air: {
    id: 'a19_06c_thin_street_air',
    sceneId: 'scene_115c_cap19_thin_street_air',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Calçada do Parque',
    timeLabel: 'Semana 7 · Sexta, 22:20',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Rua Deserta',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Logo nos primeiros metros fora do parque, os postes da calçada zumbem num tom contínuo e seco enquanto os telhados de tijolo se alinham sem uma única janela iluminada. Entre um passo e o seguinte no asfalto molhado, o contorno das fachadas parece esticar alguns centímetros além do normal, preparando o terreno silencioso onde o próximo capítulo já começa antes mesmo de você chegar à porta de casa.',
    nextNodeId: 'a19_07_cap19_end',
  },

  a19_07_cap19_end: {
    id: 'a19_07_cap19_end',
    sceneId: 'scene_116_cap19_end',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Margem',
    timeLabel: 'Semana 7 · Sexta, 22:21',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (state.flags.a19_perdao_conquistado) {
        return `Uma segunda chance cheia de costura agora caminha ao teu lado, e você jura que isso basta para segurar a noite? ${partnerName} ainda olha pro chão antes de encostar na tua mão. Quero ver quanto tempo essa ponte aguenta quando a porta do corredor abrir bem na frente dos teus olhos.`;
      }
      if (state.flags.a19_despedida_limpa) {
        return `Que bonito esse encerramento limpo em cima da ponte. Devolveu a paz de ${partnerName}, virou as costas sem mentir e saiu achando que honestidade fecha ferida sozinha. Olha em volta da rua agora: sobrou só você, o frio e o lugar onde ninguém vai entrar atrás de você.`;
      }
      if (state.flags.a19_promessa_ancora) {
        return `Você segurou a mão de ${partnerName} sobre a água escura e prometeu não sumir no silêncio. Bela âncora pra levar até a esquina — pena que nem quem te ama consegue atravessar a porta quando o chão de Westbridge vira corredor sem relógio.`;
      }
      return `Você ficou ${aloneAdj} na pedra da ponte olhando pra própria cara na água preta — e nem assim enxergou direito o que tava olhando de volta. Agora sobe a rua devagar. O corredor já está esperando desde a última vez que você acordou às 04:02.`;
    },
    endOfChapter: 19,
    nextNodeId: 'a20_arthur_closed_door',
  },

  // =========================================================================
  // CAPÍTULO 20 — O LUGAR ONDE NINGUÉM ESTÁ (FIM DO ATO IV)
  // =========================================================================

  a20_01_return_corridor: {
    id: 'a20_01_return_corridor',
    sceneId: 'scene_117_cap20_dream_street',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Rua Sem Trânsito',
    timeLabel: 'Sem hora · Entre o Sono e a Rua',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      return `Mal dou cinco passos me afastando do degrau do Corner Coffee pela High Street quando o som da chuva some de uma vez sob uma luz pálida que não vem de lâmpada nenhuma. As solas dos meus tênis tocam o asfalto molhado sem produzir o menor ruído. Não deitei na cama nem fechei os olhos — estou ${awakeAdj} dentro de um pedaço da noite onde nenhum carro passa e nenhuma janela de Westbridge tem luz atrás da cortina.`;
    },
    nextNodeId: 'a20_01b_silent_pavement',
  },

  a20_arthur_closed_door: {
    id: 'a20_arthur_closed_door',
    sceneId: 'scene_117a1_cap20_arthur_closed_door',
    background: 'bg_corner_coffee_mourning.png',
    locationLabel: 'High Street · Corner Coffee Fechado',
    timeLabel: 'Primavera · Porta em Luto',
    period: 'evening',
    atmosphere: 'overcast-street',
    audioCue: 'heartbreak',
    flagToSet: 'grief_arthur',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando dobro a esquina esperando encontrar o brilho amarelo do café que nunca me deixou no frio durante toda esta primavera, meu passo trava na calçada úmida. As luzes do Corner Coffee estão completamente apagadas atrás da vitrine escura, as grades baixas até a metade e, encostados no batente de madeira fechada, descansam dois maços de flores brancas amarradas em papel pardo junto a uma folha colada por dentro do vidro.',
    nextNodeId: 'a20_arthur_note_read',
  },

  a20_arthur_note_read: {
    id: 'a20_arthur_note_read',
    sceneId: 'scene_117a2_cap20_arthur_note_read',
    background: 'bg_corner_coffee_mourning.png',
    locationLabel: 'High Street · Corner Coffee Fechado',
    timeLabel: 'Primavera · Bilhete na Porta',
    period: 'evening',
    atmosphere: 'overcast-street',
    flagToSet: 'grief_arthur',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Aviso na Vitrine',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você aproxima o rosto do vidro gelado para ler a caligrafia trêmula assinada pela família e pela equipe do café: Arthur sofreu um infarto súbito e fatal durante a madrugada, sem aviso nem despedida. O bilhete agradece à vizinhança de Westbridge por todos os anos de manhãs divididas no balcão — e deixa claro que amanhã ninguém vai levantar as portas cedo como sempre acontecia.',
    nextNodeId: 'a20_arthur_negative_voice',
  },

  a20_arthur_negative_voice: {
    id: 'a20_arthur_negative_voice',
    sceneId: 'scene_117a3_cap20_arthur_negative_voice',
    background: 'bg_corner_coffee_mourning.png',
    locationLabel: 'High Street · Corner Coffee Fechado',
    timeLabel: 'Primavera · Ruído na Calçada',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    flagToSet: 'grief_arthur',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: () =>
      'O vento frio da primavera passa pelo meio-fio e a voz dentro da sua cabeça se inclina logo atrás da nuca antes mesmo de você terminar de respirar:\n\n“Olha direito pras flores no degrau. Você passou na frente daquela porta semanas inteiras com pressa e fone no ouvido — você nem parava mais pra conversar com ele direito. Agora fica aí fingindo luto na calçada quando não esteve presente nem pra dar um bom-dia inteiro.”',
    nextNodeId: 'a20_arthur_choice',
  },

  a20_arthur_choice: {
    id: 'a20_arthur_choice',
    sceneId: 'scene_117a4_cap20_arthur_choice',
    background: 'bg_corner_coffee_mourning.png',
    locationLabel: 'High Street · Degrau do Café',
    timeLabel: 'Primavera · Flores Brancas',
    period: 'evening',
    atmosphere: 'overcast-street',
    flagToSet: 'grief_arthur',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'As pétalas brancas tremem devagar perto da sua bota enquanto a culpa tenta tomar o lugar inteiro da saudade. Arthur nunca cobrou nada além de saber se você tinha chegado seco da chuva — e você ainda decide o que fazer com o que ficou parado nesse degrau.',
    choices: ARTHUR_GRIEF_CHOICES,
  },

  a20_01b_silent_pavement: {
    id: 'a20_01b_silent_pavement',
    sceneId: 'scene_117b_cap20_silent_pavement',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · High Street Vazia',
    timeLabel: 'Sem hora · Asfalto Mudo',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Tento forçar os calcanhares no meio-fio para ouvir algum estalo de pedra, mas a rua inteira absorve o impacto como feltro grosso. Não há brisa mexendo nas copas das árvores nem zumbido de geladeira saindo dos porões das lojas. Até o vapor da minha própria respiração se desfaz antes de alcançar um palmo da boca, como se a High Street inteira estivesse dentro de uma redoma de vidro.',
    nextNodeId: 'a20_01c_shopfront_glass',
  },

  a20_01c_shopfront_glass: {
    id: 'a20_01c_shopfront_glass',
    sceneId: 'scene_117c_cap20_shopfront_glass',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Fachadas Fechadas',
    timeLabel: 'Sem hora · Reflexo Partido',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Passo diante da vitrine escura da livraria e da farmácia fechada com as placas viradas para dentro. Nos vidros escuros, o meu reflexo acompanha o passo com meio segundo de atraso — não o suficiente para assustar de imediato, mas claro o bastante para mostrar que não sou o único contorno caminhando do lado de lá da película pálida.',
    nextNodeId: 'a20_02_street_threshold',
  },

  a20_02_street_threshold: {
    id: 'a20_02_street_threshold',
    sceneId: 'scene_118_cap20_street_threshold',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Esquina do Corner Coffee',
    timeLabel: 'Relógio parado · 04:02',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Esquina Vazia',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando você chega à esquina do Corner Coffee, a porta de madeira está destrancada e entreaberta um palmo. Só que por trás do vidro não existe mais balcão, nem cheiro de café torrado — apenas a faixa comprida de piso encerado e armários cinzentos do Westbridge Sixth Form College esticando para dentro da noite sem fim.',
    hotspots: DREAM_STREET_CAP20_HOTSPOTS,
    nextNodeId: 'a20_03_corridor_entry',
  },

  a20_03_corridor_entry: {
    id: 'a20_03_corridor_entry',
    sceneId: 'scene_119_cap20_corridor_entry',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Corredor do College · Sem hora',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Passo pela porta e o ar da rua fecha atrás das minhas costas sem clique de fechadura. O corredor do College se estende mais comprido do que qualquer ala do prédio real, com todas as portas das salas trancadas e o relógio redondo da parede congelado. Só que desta vez o fundo não foge quando eu avanço — a cada passo silencioso no linóleo, o outro extremo vem vindo ao meu encontro.',
    nextNodeId: 'a20_03b_endless_lockers',
  },

  a20_03b_endless_lockers: {
    id: 'a20_03b_endless_lockers',
    sceneId: 'scene_119b_cap20_endless_lockers',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Corredor do College · Sem hora',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'As fileiras de armários cinzentos do College desfilam nos dois lados sem números nas portas e sem marcas de adesivos ou arranhões antigos. Tudo foi lixado até perder memória. Passo os dedos pelo metal gelado de uma maçaneta e sinto apenas uma superfície lisa demais, como se nenhuma turma jamais tivesse corrido por este corredor entre uma aula e outra.',
    nextNodeId: 'a20_03c_frozen_clock',
  },

  a20_03c_frozen_clock: {
    id: 'a20_03c_frozen_clock',
    sceneId: 'scene_119c_cap20_frozen_clock',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Corredor do College · 04:02',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor do College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Acima das portas trancadas do fundo, as lâmpadas fluorescentes não piscam nem zumbem; derramam um branco morto e uniforme sobre o piso encerado. No alto da parede central, o relógio redondo do College marca 04:02 exatamente como o da esquina — e bem abaixo dele, onde o corredor antes parecia infinito, uma dobra de sombra começa a tomar forma humana.',
    nextNodeId: 'a20_04_silhouette_appears',
  },

  a20_04_silhouette_appears: {
    id: 'a20_04_silhouette_appears',
    sceneId: 'scene_120_cap20_silhouette_appears',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Corredor do College · 04:02',
    period: 'evening',
    atmosphere: 'dream-night',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'A distância cai até restarem poucos metros. Parada bem debaixo do relógio imóvel está a mesma silhueta escura do primeiro sonho — só que agora consigo ver o caimento exato de um casaco igual ao meu, a altura idêntica dos ombros e, no centro do contorno sem traços, dois pontos claros na cor exata de azul-gelo cravados direto em mim sem piscar.',
    nextNodeId: 'a20_05_face_to_face',
  },

  a20_05_face_to_face: {
    id: 'a20_05_face_to_face',
    sceneId: 'scene_121_cap20_face_to_face',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Face a face',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      const anchorBeat = state.flags.a19_promessa_ancora
        ? `Ainda está com o calor da mão de ${partnerName} na pele e acha que isso muda o fato de você não se aguentar quando a porta fecha?`
        : state.flags.a19_perdao_conquistado
          ? `Voltou da ponte com uma promessa remendada de ${partnerName} e já se convenceu de que ninguém vai cansar de esperar você consertar o que quebrou?`
          : 'Chegou até aqui sem precisar fingir pra ninguém na saída — e olha o tamanho do vazio que sobrou ao redor do teu próprio nome.';

      return `A dois passos de distância, a silhueta não se desfaz em fumaça. Os olhos azul-gelo continuam imóveis na altura exata dos meus, e a voz preenche o corredor inteiro sem mexer boca nenhuma:\n\n“Finalmente parou de correr pelos armários. ${anchorBeat} Fica aqui comigo ${stoppedAdj} onde nenhuma voz de fora cobra nada, onde você não precisa explicar o que acorda de madrugada nem pedir desculpa por existir torto.”`;
    },
    nextNodeId: 'a20_05b_pale_eyes_stare',
  },

  a20_05b_pale_eyes_stare: {
    id: 'a20_05b_pale_eyes_stare',
    sceneId: 'scene_121b_cap20_pale_eyes_stare',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Face a face · Olhos Azul-Gelo',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Não consigo calcular em segundos quanto tempo ficamos imóveis no centro do corredor, separados apenas pela largura de dois armários. Os pontos luminosos azul-gelo não têm íris nem pálpebra — apenas uma frieza limpa que devolve meu próprio medo sem distorção. Cada justificativa que usei nas últimas sete semanas parece escrita no chão entre nós dois.',
    nextNodeId: 'a20_05c_voice_of_frost',
  },

  a20_05c_voice_of_frost: {
    id: 'a20_05c_voice_of_frost',
    sceneId: 'scene_121c_cap20_voice_of_frost',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Face a face · Último aviso',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: () =>
      'Os dois pontos azul-gelo não piscam nem recuam um centímetro quando o ar do corredor aperta contra as suas têmporas.\n\n“Olha direito para o que tem fora dessa porta: casas com caixas fechadas, gente que cansa de esperar, promessas que pesam mais do que você aguenta carregar. Aqui dentro ninguém te mede nem te cobra resposta na hora. Só solta os ombros e me deixa fechar os armários em paz.”',
    nextNodeId: 'a20_06_corridor_pressure',
  },

  a20_06_corridor_pressure: {
    id: 'a20_06_corridor_pressure',
    sceneId: 'scene_122_cap20_corridor_pressure',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Clímax do Corredor',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O corredor inteiro parece inclinar para dentro como um pulmão fechando. O ar gela nos meus dentes enquanto os dois pontos azul-gelo esperam que eu dê um único passo para trás e aceite o silêncio definitivo.',
    choices: CORRIDOR_CLIMAX_CHOICES,
    auraInterference: {
      mode: 'breathe',
      forcedNegativeChoiceId: 'a20_afundar_corredor',
      whisper: 'Fica aqui no corredor. Lá fora ninguém aguenta quem você é de verdade.',
    },
  },

  a20_07a_stood_ground: {
    id: 'a20_07a_stood_ground',
    sceneId: 'scene_123a_cap20_stood_ground',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Corte do Silêncio',
    period: 'evening',
    atmosphere: 'dream-night',
    audioCue: 'warmth',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Solto o ar devagar até sentir o peito descer e sustento os olhos azul-gelo sem dar um milímetro para trás. Pela primeira vez, o contorno escuro oscila como reflexo numa vidraça quando alguém acende a luz do outro lado. A fileira interminável de armários do College começa a encolher de volta ao tamanho comum de um prédio escolar — e lá no fundo do corredor, a barra metálica da porta de saída volta a aparecer.',
    nextNodeId: 'a20_07a2_silhouette_recedes',
  },

  a20_07a2_silhouette_recedes: {
    id: 'a20_07a2_silhouette_recedes',
    sceneId: 'scene_123a2_cap20_silhouette_recedes',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Retorno à Saída',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Dou o primeiro passo na direção da barra metálica de saída sem tirar os olhos da silhueta que vai ficando para trás. Os dois pontos azul-gelo estreitam até virarem duas fendas pálidas na sombra sob o relógio do College — não derrotados para sempre, mas reduzidos ao tamanho de uma lembrança contida enquanto o cheiro real de chuva começa a vazar por baixo da porta.',
    nextNodeId: 'a20_08_door_opens',
  },

  a20_07b_swallowed_silence: {
    id: 'a20_07b_swallowed_silence',
    sceneId: 'scene_123b_cap20_swallowed',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Sem hora',
    period: 'evening',
    atmosphere: 'dream-night',
    audioCue: 'glitch',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Deixo os ombros caírem sem resistir. A silhueta escura não avança para me tocar — ela simplesmente cresce ao redor até o corredor inteiro parecer o único abrigo que não exige explicação. Quando finalmente uma fresta de saída se abre bem longe às minhas costas, não sinto alívio ao caminhar até ela; apenas levo o frio dos olhos azul-gelo guardado por baixo da pele.',
    nextNodeId: 'a20_07b2_frost_echo',
  },

  a20_07b2_frost_echo: {
    id: 'a20_07b2_frost_echo',
    sceneId: 'scene_123b2_cap20_frost_echo',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Sombra na Porta',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando alcanço o vidro fosco da saída, o reflexo da silhueta aparece colado logo atrás do meu ombro, os dois pontos azul-gelo brilhando calmos na altura da minha nuca como se tivessem atravessado comigo até o batente. Não houve rompimento — apenas uma trégua silenciosa em que o corredor concordou em me devolver à rua sem me soltar.',
    nextNodeId: 'a20_08_door_opens',
  },

  a20_08_door_opens: {
    id: 'a20_08_door_opens',
    sceneId: 'scene_124_cap20_door_opens',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 7 · Madrugada, 04:03',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · High Street',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const awakePartner = partner === 'olivia' || partner === 'maya' ? 'acordada' : 'acordado';
      const phoneBeat =
        state.flags.a19_promessa_ancora || state.flags.a19_perdao_conquistado
          ? `No mesmo segundo em que o ar real da rua volta a cortar o rosto, o celular vibra curto dentro do bolso — uma mensagem rápida de ${partnerName} na tela dizendo apenas: “tô ${awakePartner} caso precise, não fica no escuro”.`
          : 'No mesmo segundo em que o ar real da rua volta a cortar o rosto, você ouve de novo o barulho fino da chuva batendo nos telhados de Westbridge — um som comum, pequeno, mas inegavelmente fora da sua cabeça.';

      return `Você empurra a porta pesada e atravessa de volta para a calçada molhada da High Street. O relógio da esquina finalmente salta de 04:02 para 04:03 com um estalo seco lá em cima. ${phoneBeat}`;
    },
    nextNodeId: 'a20_09_threshold_dawn',
  },

  a20_09_threshold_dawn: {
    id: 'a20_09_threshold_dawn',
    sceneId: 'scene_125_cap20_threshold_dawn',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Esquina de Casa',
    timeLabel: 'Semana 7 · Madrugada, 04:07',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.a20_enfrentou_silhueta) {
        return 'Respiro fundo sentindo o cheiro de asfalto molhado e folhas caídas entrar limpo nos pulmões. A voz não foi apagada com mágica, e Westbridge continua sendo a mesma cidade difícil de decifrar — mas o corredor já não decide mais quando eu posso sair dele.';
      }
      return 'Paro em frente ao último poste antes da esquina de casa com as mãos tremendo dentro dos bolsos. Voltei para a calçada real, mas sinto claramente que deixei a porta do corredor encostada apenas por um fio dentro de mim.';
    },
    nextNodeId: 'a20_10_act4_finale',
  },

  a20_10_act4_finale: {
    id: 'a20_10_act4_finale',
    sceneId: 'scene_126_cap20_act4_finale',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Fim do Ato IV',
    timeLabel: 'Semana 7 · Madrugada, 04:10',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (state.flags.a20_enfrentou_silhueta) {
        const bondLine =
          state.flags.a19_promessa_ancora || state.flags.a19_perdao_conquistado
            ? `Ainda tem o nome de ${partnerName} aceso no bolso e o fôlego firme depois de encarar os olhos azul-gelo sem piscar.`
            : `Mesmo atravessando a ponte e o corredor ${aloneAdj}, você recusou virar mobília do meu silêncio quando ninguém estava olhando.`;
        return `${bondLine} Acha que venceu a noite só porque o relógio andou um minuto para 04:03? Pode abrir a porta da tua casa e encarar a manhã que vem aí — mas lembra que eu conheço cada fresta onde você ainda se esconde antes do último ato começar.`;
      }

      return `Você fechou os olhos dentro do corredor e deixou o frio passar para o lado de fora junto com você. Agora está de pé na calçada molhada fingindo que o relógio das 04:03 devolveu o controle da rua — quando nós dois sabemos que, na próxima vez que a casa silenciar, você nem vai lembrar de que lado da porta acordou.`;
    },
    endOfChapter: 20,
  },
};
