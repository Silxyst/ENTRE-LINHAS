import type {
  ChoiceOption,
  GameState,
  Gender,
  HotspotItem,
  RomancePartnerId,
  StoryNode,
} from '../types';
import { resolveAct4Partner } from './act4';

export const CAP8_START_NODE_ID = 'a8_01_open_the_door';
export const ACT8_START_NODE_ID = CAP8_START_NODE_ID;

export function resolveActivePartner(state: GameState): RomancePartnerId {
  return state.romance?.activePartner ?? resolveAct4Partner(state);
}

const PARTNER_LABELS: Record<RomancePartnerId, { bare: string; withArticle: string }> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas' },
};

const hasMidnightPartner = (state: GameState): boolean =>
  Boolean(state.flags.romance_namorando || state.flags.a7_abriu_parque);

const DOOR_BRANCH_CHOICES: ChoiceOption[] = [
  {
    id: 'a8_01_open_sister',
    condition: (state: GameState) => Boolean(state.flags.a7_admitiu_irma),
    text: () => 'Girar a maçaneta devagar e abrir a porta para o corredor.',
    nextNodeId: 'a8_02a_sister_hallway',
  },
  {
    id: 'a8_01_open_alone',
    condition: (state: GameState) => !state.flags.a7_admitiu_irma,
    text: () => 'Girar a maçaneta devagar e abrir a porta para o corredor.',
    nextNodeId: 'a8_02b_front_door_open',
  },
];

const LIVING_ROOM_DARK_HOTSPOTS: HotspotItem[] = [
  {
    id: 'botas_molhadas',
    label: 'Botas molhadas no capacho',
    xPercent: 24,
    yPercent: 72,
    flagToSet: 'inspected_botas_molhadas',
    description: () =>
      'O par de botas está alinhado junto ao capacho da entrada, ainda pingando água escura no taco. A sola carrega lama fresca de calçada e folhas esmagadas de plátano — você não saiu de casa depois do jantar, mas o couro gelado ainda guarda o formato recente dos seus tornozelos.',
  },
  {
    id: 'quadro_no_escuro',
    label: 'Quadro encostado na penumbra',
    xPercent: 52,
    yPercent: 46,
    flagToSet: 'inspected_quadro_no_escuro',
    description: () =>
      'No escuro da sala, o vidro do quadro apoiado sobre a caixa devolve apenas o contorno pálido do seu próprio rosto e a fresta da porta lá atrás. Acima dele, a sombra curta do prego torto na parede parece apontar para baixo, como um ponteiro parado no gesso.',
  },
  {
    id: 'caixa_documentos_0402',
    label: 'Pasta de documentos da mudança',
    xPercent: 76,
    yPercent: 62,
    flagToSet: 'inspected_caixa_documentos_0402',
    description: () =>
      'Entre as abas meio abertas da caixa mais antiga, um envelope pardo da mudança está dobrado para fora, com o recibo de embarque da madrugada preso por um clipe enferrujado. Bem no alto do papel amarelado, o carimbo de saída da cidade antiga marca um horário que faz o ar parar no peito: 04:02.',
  },
];

const FAMILY_SABOTAGED_CHOICES: ChoiceOption[] = [
  {
    id: 'confessar_familia',
    text: () =>
      '“Eu não tô dormindo direito... tem horas da madrugada que eu não lembro o que fiz nem o que falei. Eu tô com medo do que tá acontecendo comigo.”',
    nextNodeId: 'a8_08a_family_embrace',
    flagToSet: 'a8_familia_aliada',
    relationShift: {
      from: 'protagonist',
      to: 'mother',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -6, disconnection: -5, selfNegation: -4 },
    decisionId: 'dec_a8_familia_madrugada',
    auditNote:
      'Na sala às escuras, você venceu a interferência na própria voz e confessou aos seus pais os apagões e o medo das madrugadas.',
  },
  {
    id: 'a8_family_push_cold',
    text: () =>
      '“Não começa a fazer drama de madrugada. Eu só levantei pra beber água — vai cada um pro seu quarto.”',
    nextNodeId: 'a8_08b_family_fracture',
    flagToSet: 'a8_familia_fratura',
    isNegativeOption: true,
    relationShift: {
      from: 'protagonist',
      to: 'mother',
      proximity: 'distant',
      trust: 'guarded',
    },
    auraDelta: { isolation: 6, disconnection: 6, resentment: 4 },
    decisionId: 'dec_a8_familia_madrugada',
    auditNote:
      'Você cedeu ao corte seco na frente dos seus pais, fechou a porta por dentro e deixou a sala quebrada em silêncio.',
  },
];

const STREET_MIDNIGHT_HOTSPOTS: HotspotItem[] = [
  {
    id: 'vitrine_madrugada',
    label: 'Vitrine apagada da esquina',
    xPercent: 32,
    yPercent: 48,
    flagToSet: 'inspected_vitrine_madrugada',
    description: () =>
      'O vidro preto da loja de discos reflete o poste amarelo e a chuva cortando o asfalto deserto. Quando você vira os ombros para seguir pela calçada, o seu reflexo dentro da vitrine demora meio segundo inteiro para acompanhar o movimento, ficando parado de frente para a rua.',
  },
  {
    id: 'ponto_onibus_vazio',
    label: 'Abrigo do ponto de ônibus',
    xPercent: 72,
    yPercent: 54,
    flagToSet: 'inspected_ponto_onibus_vazio',
    description: () =>
      'Sob a cobertura de acrílico riscado, o banco metálico brilha molhado de respingos e a tabela de horários vibra baixo ao vento. No canto embaçado do vidro lateral, alguém traçou com a ponta do dedo apenas quatro dígitos que já começam a escorrer com a condensação: 04:02.',
  },
];

const STREET_CROSSROADS_CHOICES: ChoiceOption[] = [
  {
    id: 'a8_street_see_partner',
    condition: hasMidnightPartner,
    text: () => 'Olhar para o fim da calçada quando passos apressados cortam a chuva.',
    nextNodeId: 'a8_11a_partner_in_rain',
  },
  {
    id: 'a8_street_check_phone',
    condition: (state: GameState) => !hasMidnightPartner(state),
    text: () => 'Desbloquear o celular sob o poste para conferir se houve resposta.',
    nextNodeId: 'a8_11b_alone_in_rain',
  },
];

const PARTNER_SABOTAGED_CHOICES: ChoiceOption[] = [
  {
    id: 'a8_honest_partner_vow',
    condition: hasMidnightPartner,
    text: (g: Gender) =>
      `“Não vai embora... eu nem lembro de ter mandado aquela mensagem, mas não quero ficar ${
        g === 'fem' ? 'sozinha' : 'sozinho'
      } com a cabeça tentando me engolir hoje.”`,
    nextNodeId: 'a8_13a_anchor_vow',
    flagToSet: 'a8_promessa_chuva',
    auraDelta: { isolation: -6, disconnection: -5, resentment: -3 },
    decisionId: 'dec_a8_parceiro_chuva',
    auditNote:
      'Debaixo da chuva da High Street, você rompeu a frase sabotada e segurou firme a mão de quem atravessou a madrugada por você.',
  },
  {
    id: 'a8_push_partner_rain',
    condition: hasMidnightPartner,
    text: () =>
      '“Volta pra casa. Não fui eu quem pediu pra você sair na chuva, e você não vai consertar nada ficando aqui.”',
    nextNodeId: 'a8_13b_rain_distance',
    flagToSet: 'a8_afastou_chuva',
    isNegativeOption: true,
    auraDelta: { isolation: 6, disconnection: 6, resentment: 4 },
    decisionId: 'dec_a8_parceiro_chuva',
    auditNote:
      'Mesmo depois de alguém atravessar a cidade na chuva por você, você empurrou o vínculo de volta para o escuro.',
  },
];

const COLLEGE_CAP8_HOTSPOTS: HotspotItem[] = [
  {
    id: 'armario_aberto_cap8',
    label: 'Seu armário metálico',
    xPercent: 72,
    yPercent: 52,
    flagToSet: 'inspected_armario_cap8',
    description: () =>
      'A porta de metal abre sem ranger e revela apenas os cadernos de História, o cachecol ainda úmido da madrugada e a caneta preta jogada no fundo. O pedaço de folha rasgada com o aviso em letra inclinada não está mais em cima dos livros — nem sinal de que alguém mexeu na tranca.',
  },
  {
    id: 'mural_limpo_cap8',
    label: 'Mural do corredor',
    xPercent: 30,
    yPercent: 44,
    flagToSet: 'inspected_mural_limpo_cap8',
    description: () =>
      'Você aproxima o rosto do feltro verde procurando a borda inferior do aviso da prova. O papel branco está completamente intacto: todos os rabiscos fracos de “04:02” a lápis desapareceram sem deixar nem marca de borracha na margem.',
  },
];

export const ACT8_NODES: Record<string, StoryNode> = {
  a8_01_open_the_door: {
    id: 'a8_01_open_the_door',
    sceneId: 'scene_47_open_the_door',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Quinta, 00:01',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'knock',
    text: (g: Gender) =>
      `A tela do celular escurece de volta depois do áudio curto de quatro segundos, deixando apenas a claridade pálida do poste da rua cortando o assoalho. O coração bate alto contra as costelas, mas ficar ${
        g === 'fem' ? 'parada' : 'parado'
      } olhando para a madeira fechada não muda mais nada.\n\nLevanto da beira da cama sem acender o abajur, atravesso o quarto devagar e fecho os dedos no metal gelado da maçaneta. Antes de puxar, prendo a respiração para ouvir qualquer passo no patamar — do outro lado da porta, só há o estalo seco da casa velha sob a chuva.`,
    choices: DOOR_BRANCH_CHOICES,
  },

  a8_02a_sister_hallway: {
    id: 'a8_02a_sister_hallway',
    sceneId: 'scene_48a_sister_hallway',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Corredor Superior',
    timeLabel: 'Semana 5 · Quinta, 00:03',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    audioCue: 'dread',
    text: (g: Gender) => {
      const wokenAdj = g === 'fem' ? 'acordada' : 'acordado';
      return `Assim que a porta abre meio palmo, você recua um passo no susto. Sua irmã está encolhida no corredor escuro bem diante da sua soleira, abraçando os próprios cotovelos por cima do pijama e tremendo dos pés à cabeça — com os olhos cheios de água brilhando no escuro.\n\n“Para de olhar pra mim como se eu fosse aparecer aí dentro!”, ela sussurra com a voz quebrada pelo choro preso, segurando o seu pulso com a mão gelada para ter certeza de que você está ${wokenAdj} de verdade. “Às onze e cinquenta e cinco você bateu na minha porta. Eu abri e você tava olhando pro nada dizendo ‘o corredor tá fechando, não entra no quarto’. Depois deu dois passos pra trás, entrou aqui e bateu na própria madeira pelo lado de fora antes de fechar. Eu fiquei parada no escuro com medo de te acordar errado.”\n\nLá de baixo, uma lufada de ar frio sobe a escada carregando cheiro nítido de chuva batendo no piso.`;
    },
    nextNodeId: 'a8_03_living_room_dark_explore',
  },

  a8_02b_front_door_open: {
    id: 'a8_02b_front_door_open',
    sceneId: 'scene_48b_front_door_open',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Corredor e Entrada',
    timeLabel: 'Semana 5 · Quinta, 00:03',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Entrada',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'dread',
    text: () =>
      'O corredor superior está vazio e silencioso; a porta da sua irmã continua fechada até o batente, sem nem uma fresta de luz por baixo. Só que, ao dar dois passos na direção da escada, um vento úmido e cortante sobe pelos degraus e bate direto nos seus tornozelos descalços.\n\nVocê desce devagar sentindo a madeira gelar cada vez mais. Lá embaixo, na penumbra da sala, a porta da frente da casa está destrancada e entreaberta uns quatro dedos para a chuva da madrugada — deixando entrar o chiado fino da água na calçada e um rastro escuro de respingos ao lado das suas botas enlameadas no capacho.',
    nextNodeId: 'a8_03_living_room_dark_explore',
  },

  a8_03_living_room_dark_explore: {
    id: 'a8_03_living_room_dark_explore',
    sceneId: 'scene_49_living_room_dark',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala no Escuro',
    timeLabel: 'Semana 5 · Quinta, 00:08',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const sisterFollow = state.flags.a7_admitiu_irma
        ? 'Sua irmã desce logo atrás segurando a barra da camisa junto ao corrimão, sem acender a luz do teto, e para no último degrau quando vê a porta da rua destrancada.'
        : 'Você encosta a porta da frente sem fazer barulho, mas o frio que ficou na sala parece pesar muito além da chuva lá fora.';

      return `${sisterFollow} Na penumbra cortada apenas pelo poste distante através da cortina fina, três pontos diferentes da sala parecem guardar as peças do que aconteceu antes da meia-noite.`;
    },
    hotspots: LIVING_ROOM_DARK_HOTSPOTS,
    nextNodeId: 'a8_04_hallway_steps_down',
  },

  a8_04_hallway_steps_down: {
    id: 'a8_04_hallway_steps_down',
    sceneId: 'scene_50_hallway_steps_down',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quinta, 00:14',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'dread',
    text: (g: Gender, state: GameState) => {
      const paleAdj = g === 'fem' ? 'pálida' : 'pálido';
      const sisterPresence = state.flags.a7_admitiu_irma
        ? 'Sua irmã prende a respiração no pé da escada sem soltar a ponta da sua manga.'
        : 'Seus dedos ainda estão gelados sobre o papel dobrado da pasta quando o som corta o silêncio.';

      return `${sisterPresence} De repente, o interruptor da cozinha estala seco e um retângulo de luz amarela atravessa o chão da sala. Passos apressados descem os últimos degraus antes de você conseguir se afastar das caixas.\n\nSua mãe para no batente vestindo o roupão fino por cima da roupa do plantão, segurando a xícara vazia na altura do peito. Quando os olhos dela encontram você ${paleAdj}, de pé no meio da sala escura perto da porta molhada à meia-noite e quinze, a xícara treme contra o pires e quase escapa dos dedos dela.`;
    },
    nextNodeId: 'a8_05_mother_breaks',
  },

  a8_05_mother_breaks: {
    id: 'a8_05_mother_breaks',
    sceneId: 'scene_51_mother_breaks',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quinta, 00:16',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'protagonist', active: false },
    audioCue: 'catharsis',
    text: (g: Gender) => {
      const childWord = g === 'fem' ? 'filha' : 'filho';
      return `Ela não dá bronca, não pergunta o que você está fazendo fora da cama e nem tenta ajeitar a postura firme que segura desde o primeiro dia em Westbridge. A xícara vai para cima da mesa com um baque surdo, e os ombros da sua mãe despencam de uma vez só.\n\n“Para de tentar me convencer de que tá tudo bem...”, a voz dela falha no meio da frase, sem força nenhuma para fingir controle enquanto ela leva a mão trêmula à boca. “Eu passo doze horas no hospital cuidando de gente que eu não conheço e volto pra casa vendo você sumir devagar na frente do meu nariz. Eu achei que trazer vocês pra cá era proteger a família... e agora eu tô morrendo de medo de ter quebrado vocês no meio da mudança, ${childWord}.”`;
    },
    nextNodeId: 'a8_06_father_joins',
  },

  a8_06_father_joins: {
    id: 'a8_06_father_joins',
    sceneId: 'scene_52_father_joins',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quinta, 00:22',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'father', active: true },
    text: (_g: Gender, state: GameState) => {
      const sisterSupport = state.flags.a7_admitiu_irma
        ? 'No pé da escada, sua irmã não foge nem baixa os olhos; ela olha firme para o seu pai e balança a cabeça uma única vez, confirmando em silêncio que não é só cansaço de aula.'
        : 'A sala inteira parece menor sob a única lâmpada amarela vinda da cozinha.';

      return `Um minuto depois, os degraus rangem outra vez e seu pai entra na sala sem os óculos, com o cabelo amassado do travesseiro e o olhar imediatamente aceso pela voz embargada da sua mãe. Ele olha para as botas molhadas no capacho, para a pasta de documentos aberta e depois para você.\n\n“Ei... ninguém aqui vai apontar dedo nem mandar você calar a boca”, ele diz baixo, colocando a mão firme nas costas da sua mãe enquanto mantém os olhos limpos nos seus, cansados mas inteiros. “Se tá acontecendo alguma coisa contigo de noite, fala com a gente agora. A gente aguenta ouvir qualquer verdade, só não aguenta mais esse muro no meio da sala.”\n\n${sisterSupport}`;
    },
    nextNodeId: 'a8_07_family_sabotaged_choice',
  },

  a8_07_family_sabotaged_choice: {
    id: 'a8_07_family_sabotaged_choice',
    sceneId: 'scene_53_family_sabotaged',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quinta, 00:27',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'father', active: false },
    audioCue: 'glitch',
    sabotagedChoice: {
      choiceId: 'confessar_familia',
      corruptedText: '“Eu não tenho nada pra falar com vocês. Para de olhar pra mim assim.”',
      holdMs: 1200,
    },
    text: () =>
      'No instante em que sua garganta abre para responder com verdade, o zumbido fino dispara atrás das têmporas como se a própria casa estivesse tentando arrancar as palavras da sua boca antes que elas alcancem os dois.\n\nOlhando para os olhos vermelhos da sua mãe e para as mãos apertadas do seu pai, uma força fria tenta dobrar a sua língua para a saída mais cruel — basta ceder um segundo para trancar a porta outra vez, ou segurar firme até recuperar a própria voz.',
    choices: FAMILY_SABOTAGED_CHOICES,
  },

  a8_08a_family_embrace: {
    id: 'a8_08a_family_embrace',
    sceneId: 'scene_54a_family_embrace',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quinta, 00:33',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: true },
    flagToSet: 'a8_familia_aliada',
    audioCue: 'warmth',
    text: (g: Gender, state: GameState) => {
      const childWord = g === 'fem' ? 'filha' : 'filho';
      const sisterJoin = state.flags.a7_admitiu_irma
        ? ' Sem esperar convite, sua irmã atravessa os dois metros que faltavam e encosta a testa no seu braço, soltando o choro preso desde a meia-noite.'
        : '';

      return `As palavras saem aos tropeços — os lapsos, a janela destravada, o bilhete escrito com a sua própria letra, o horário 04:02 e a porta batida do lado de fora. Antes mesmo de você terminar a última frase, sua mãe atravessa a sala e puxa você para um abraço apertado, quente de verdade, escondendo o rosto no seu ombro enquanto chora baixo sem soltar.\n\nSegundos depois, o braço largo do seu pai fecha por cima dos dois, segurando tudo junto no meio da sala quieta. “Acabou, ${childWord}. Você não carrega isso escondido nem mais uma noite”, ela murmura contra o seu casaco.${sisterJoin} Pela primeira vez desde que a mudança começou, o ar dentro desta casa não cheira mais a poeira parada.`;
    },
    nextNodeId: 'a8_09_phone_buzz_midnight',
  },

  a8_08b_family_fracture: {
    id: 'a8_08b_family_fracture',
    sceneId: 'scene_54b_family_fracture',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quinta, 00:33',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: false },
    flagToSet: 'a8_familia_fratura',
    audioCue: 'heartbreak',
    text: () =>
      'A frase seca corta a sala como vidro quebrado. Sua mãe dá um passo para trás como se tivesse levado um empurrão no peito, enxugando o rosto rápido com a manga do roupão enquanto a expressão inteira dela fecha de dor contida. Ao lado dela, o maxilar do seu pai trava duro e os olhos dele descem para o chão sem saber mais onde apoiar a mão.\n\n“Certo”, ele responde baixo, com a voz apagada de quem entendeu que não tem permissão para entrar. “Se é assim que você quer fechar essa porta.” Você não espera mais um segundo — pega o casaco do gancho e sai pela entrada para puxar ar antes que o peito exploda.',
    nextNodeId: 'a8_09_phone_buzz_midnight',
  },

  a8_09_phone_buzz_midnight: {
    id: 'a8_09_phone_buzz_midnight',
    sceneId: 'scene_55_phone_buzz',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Varanda da Entrada',
    timeLabel: 'Semana 5 · Quinta, 00:39',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'glitch',
    text: (g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const partnerWithArticle = PARTNER_LABELS[partner].withArticle;
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      const aftermathNote = state.flags.a8_familia_aliada
        ? 'Saio um minuto até o degrau da varanda só para o ar frio da chuva limpar a tontura do abraço ainda quente nos ombros, prometendo aos meus pais que volto já para dentro.'
        : 'Fecho a porta da frente atrás de mim sob o som fino da chuva, fugindo do silêncio ferido que deixei na sala.';

      return `${aftermathNote} No mesmo segundo, o celular dentro do bolso do casaco começa a vibrar sem parar contra a costura.\n\nPuxo o aparelho e o sangue gela nos dedos: há uma conversa aberta com ${partnerWithArticle} e uma mensagem minha enviada exatamente às 23:57 — dois minutos antes dos toques na minha porta. Eu não lembro de ter digitado uma única letra daquilo: “a porta abriu pra rua e eu tô ${stoppedAdj} no escuro sem saber se consigo esperar até 04:02”.`;
    },
    nextNodeId: 'a8_10_midnight_street_explore',
  },

  a8_10_midnight_street_explore: {
    id: 'a8_10_midnight_street_explore',
    sceneId: 'scene_56_midnight_street',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · High Street (Madrugada)',
    timeLabel: 'Semana 5 · Quinta, 00:48',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · 00:48',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerBare = PARTNER_LABELS[resolveActivePartner(state)].bare;
      const waitingHint = hasMidnightPartner(state)
        ? `A mensagem não-lembrada das 23:57 já aparece como visualizada na conversa com ${partnerBare}, mas o trânsito da madrugada está morto e você anda até a esquina dos postes amarelos para tentar entender o que o seu corpo fez antes da meia-noite.`
        : `A tela acende de novo sem nenhuma notificação nova além da última leitura antiga na conversa com ${partnerBare}. Você anda uns passos pela calçada brilhando de chuva tentando respirar longe das paredes de casa.`;

      return `${waitingHint} Às 00:48, a High Street parece uma maquete vazia debaixo da garoa contínua.`;
    },
    hotspots: STREET_MIDNIGHT_HOTSPOTS,
    nextNodeId: 'a8_10b_street_rain_crossroads',
  },

  a8_10b_street_rain_crossroads: {
    id: 'a8_10b_street_rain_crossroads',
    sceneId: 'scene_56b_street_crossroads',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Quinta, 00:54',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Esquina',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'A chuva fina engrossa contra os postes amarelos, formando halos alaranjados sobre o asfalto preto. Você para perto do meio-fio com o aparelho úmido na palma da mão e o vento frio atravessando o tecido do casaco.',
    choices: STREET_CROSSROADS_CHOICES,
  },

  a8_11a_partner_in_rain: {
    id: 'a8_11a_partner_in_rain',
    sceneId: 'scene_57a_partner_in_rain',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Quinta, 01:02',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Na Chuva',
    leftChar: { id: 'protagonist', active: false },
    audioCue: 'catharsis',
    text: (g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const wholeAdj = g === 'fem' ? 'inteira' : 'inteiro';
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (partner === 'olivia') {
        return `Um vulto dobra a esquina da padaria correndo sem guarda-chuva, com o cachecol encharcado batendo contra o casaco aberto. É Olivia — respirando curto da corrida pela rua inteira desde que leu a mensagem das 23:57. Ela nem tenta manter pose quando freia na sua frente; segura os dois lados da sua jaqueta com os dedos gelados de chuva para checar se você está ${wholeAdj} mesmo. “Você me deu o maior susto da minha vida com aquela mensagem”, ela ofega baixo, encostando a testa molhada no seu ombro por um segundo antes de olhar direto nos seus olhos. “${
          dating
            ? 'Eu atravessaria essa cidade inteira de madrugada quantas vezes precisasse, tá ouvindo? Só não some sem me chamar.'
            : `Eu não ia conseguir ficar deitada na cama vendo você mandar aquilo ${aloneAdj} no escuro.`
        }”`;
      }
      if (partner === 'maya') {
        return `Passos rápidos estalam nas poças até Maya cruzar a faixa amarela do poste, de capuz caído e cabelo grudado no rosto pela chuva. Ela veio quase correndo de casa assim que viu o horário da mensagem incompleta, e não para até segurar firme o seu punho debaixo da luz da esquina. “Que merda foi aquela mensagem às onze e cinquenta e sete?!”, ela dispara primeiro com o coração na boca, mas a raiva dura meio segundo antes de virar alívio puro nos olhos dela. Ela puxa ar fundo e segura o seu rosto com as duas mãos molhadas. “${
          dating
            ? 'Eu tô aqui, tá vendo? Não importa que hora seja — se o escuro apertar, você fala comigo antes de sair na rua assim.'
            : 'Você achou mesmo que eu ia ler aquilo e voltar a dormir como se nada tivesse acontecido?'
        }”`;
      }
      if (partner === 'ethan') {
        return `Um farol distante não passa pela avenida, mas uma silhueta familiar vem subindo a ladeira a passo largo com o moletom encharcado e o tênis pisando direto nas poças sem desviar. Ethan para a meio passo de você, respirando pesado do trote no frio, sem sombra nenhuma de brincadeira no rosto molhado. Ele apoia as duas mãos firmes nos seus ombros, te olhando de cima a baixo como se precisasse provar pros próprios olhos que você está ali. “Cara... quando eu li aquela mensagem das vinte e três e cinquenta e sete meu estômago virou do avesso”, ele diz com a voz rouca e sincera. “${
          dating
            ? 'Eu não tô aqui só pro café de sábado. De madrugada, na chuva, no que der — eu não te largo na calçada.'
            : 'Tô encharcado, morrendo de frio e vim correndo porque não ia te deixar atravessar essa madrugada sem ninguém aqui.'
        }”`;
      }
      return `Passos firmes descem a calçada molhada até Lucas sair debaixo da sombra das árvores com o casaco escuro pingando água nos ombros e a respiração visível no ar gelado. Ele atravessou a cidade a pé assim que abriu a mensagem das 23:57, e quando alcança você, os olhos dele encontram os seus com uma mistura nítida de medo contido e cuidado inteiro. Ele toma sua mão fria entre as duas mãos quentes dele dentro do bolso do próprio casaco. “Quando vi ‘04:02’ na tua mensagem, eu só peguei a chave e saí”, ele diz baixo e claro acima da chuva. “${
        dating
          ? 'Eu prometi que não ia soltar você na primeira tempestade. E eu cumpro o que eu prometo, mesmo à uma da manhã.'
          : 'Você não precisa carregar o resto dessa noite sem ter outra pessoa olhando pra mesma rua contigo.'
      }”`;
    },
    nextNodeId: 'a8_12_partner_sabotaged_choice',
  },

  a8_11b_alone_in_rain: {
    id: 'a8_11b_alone_in_rain',
    sceneId: 'scene_57b_alone_in_rain',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Quinta, 01:02',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'heartbreak',
    text: (g: Gender, state: GameState) => {
      const partnerBare = PARTNER_LABELS[resolveActivePartner(state)].bare;
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      return `A tela fria brilha entre gotas de chuva: nenhuma ligação perdida, nenhuma bolha digitando, apenas o selo cinza seco abaixo do nome de ${partnerBare} — “Visto há 2h”. Depois do corte que dei ontem à tarde no parque, ninguém levantou da cama para conferir se a mensagem das 23:57 era real ou erro.\n\nOlho de um lado ao outro da High Street esperando algum passo dobrar a esquina, mas só o vento arrasta folhas molhadas pelo meio-fio. Pela primeira vez na semana inteira, percebo o tamanho exato do silêncio que eu ${
        g === 'fem' ? 'mesma' : 'mesmo'
      } cavei ao redor de mim — ${aloneAdj} sob o poste amarelo à uma da manhã.`;
    },
    nextNodeId: 'a8_13b_rain_distance',
  },

  a8_12_partner_sabotaged_choice: {
    id: 'a8_12_partner_sabotaged_choice',
    sceneId: 'scene_58_partner_sabotaged',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Quinta, 01:12',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Chuva',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'glitch',
    sabotagedChoice: {
      choiceId: 'a8_honest_partner_vow',
      corruptedText: '“Vai embora. Eu não preciso de ninguém vigiando minha porta de madrugada.”',
      holdMs: 1200,
    },
    text: (_g: Gender, state: GameState) => {
      const partnerBare = PARTNER_LABELS[resolveActivePartner(state)].bare;
      if (!hasMidnightPartner(state)) {
        return 'O frio da madrugada aperta os ombros e o celular pesa no bolso sem resposta nenhuma vinda da esquina.';
      }
      return `A chuva escorre pelo cabelo de ${partnerBare}, que continua ali a centímetros de você esperando a resposta verdadeira depois de atravessar Westbridge no escuro. Nesse exato segundo, a pressão gelada volta a apertar o fundo da sua nuca tentando apagar a frase sincera antes que ela chegue à boca — basta deixar escapar a defesa fria para afastar quem veio, ou segurar firme até rasgar o ruído.`;
    },
    choices: PARTNER_SABOTAGED_CHOICES,
  },

  a8_13a_anchor_vow: {
    id: 'a8_13a_anchor_vow',
    sceneId: 'scene_59a_anchor_vow',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Portão de Casa',
    timeLabel: 'Semana 5 · Quinta, 01:24',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Na Chuva',
    leftChar: { id: 'protagonist', active: true },
    flagToSet: 'a8_promessa_chuva',
    audioCue: 'warmth',
    text: (g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';

      if (partner === 'olivia') {
        return `Olivia solta o ar que estava segurando e puxa você para perto debaixo da gola molhada do casaco, entrelaçando os dedos nos seus até caminharem juntos de volta ao seu portão. “Então faz um trato comigo”, ela murmura baixo com a bochecha fria encostada na sua têmpora antes de você entrar. “Fica no telefone comigo até passar das quatro da manhã. Se o seu olho pesar, eu te chamo pelo nome até você continuar ${awakeAdj}. Eu não vou embora daqui.”`;
      }
      if (partner === 'maya') {
        return `Maya aperta a sua mão com força suficiente para devolver calor aos seus dedos e acompanha o seu passo firme até a calçada da sua casa, sem desviar o olhar da sua cara. “Fechado”, ela diz baixo na frente do portão, limpando a chuva da testa com as costas da mão. “Eu vou ficar no meu quarto de luz acesa e fone no ouvido até amanhecer. Se der quatro horas e você piscar estranho, me liga na hora — a gente atravessa essa madrugada junto.”`;
      }
      if (partner === 'ethan') {
        return `Ethan solta um sorriso pequeno e aliviado no meio da chuva e passa o braço firme pelos seus ombros no caminho de volta até o portão da frente, garantindo que você chegue ${
          g === 'fem' ? 'inteira' : 'inteiro'
        } à varanda. “Isso aí. Agora sim você falou comigo”, ele murmura encostando de leve a testa na sua por um instante antes de recuar um passo. “Deixa o celular carregado na cabeceira. Eu fico de olho na tela até dar quatro e pouco — hoje você não fica no escuro.”`;
      }
      return `Lucas não apressa o caminho de volta; caminha devagar ao seu lado com os dedos entrelaçados nos seus até a sombra da varanda protegida da chuva. Na hora de abrir o portão, ele segura a sua mão mais dois segundos com uma firmeza tranquila que assenta o peito inteiro. “Promete que não tranca a cabeça pro mundo quando entrar lá”, ele pede baixo. “Eu vou ficar acordado esperando tua mensagem depois das quatro e dois. Hoje você tem pra quem voltar.”`;
    },
    nextNodeId: 'a8_14_bedroom_vigil',
  },

  a8_13b_rain_distance: {
    id: 'a8_13b_rain_distance',
    sceneId: 'scene_59b_rain_distance',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Caminho de Volta',
    timeLabel: 'Semana 5 · Quinta, 01:24',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'heartbreak',
    text: (g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const partnerBare = PARTNER_LABELS[partner].bare;
      const partnerAlone = partner === 'olivia' || partner === 'maya' ? 'sozinha' : 'sozinho';
      const soakedAdj = g === 'fem' ? 'encharcada' : 'encharcado';

      if (state.flags.a8_afastou_chuva) {
        return `O rosto de ${partnerBare} congela por dois segundos sob a água do poste antes de qualquer resposta sair — não há mais discussão, só o peso limpo de quem recebeu uma porta na cara depois de correr na chuva. Sem insistir mais uma palavra, ${partnerBare} vira as costas e desce a High Street ${partnerAlone} na direção oposta.\n\nSubo o resto da calçada ${soakedAdj}, giro a chave na entrada e tranco a casa por dentro sentindo o frio entrar direto nos ossos.`;
      }

      return `Desligo a tela úmida e faço o caminho de volta ${soakedAdj} pela High Street vazia, ouvindo apenas a sola dos meus tênis batendo nas poças pretas. Quando empurro o portão e giro a chave da porta da frente por dentro, o silêncio da casa inteira parece maior do que a rua inteira lá fora.`;
    },
    nextNodeId: 'a8_14_bedroom_vigil',
  },

  a8_14_bedroom_vigil: {
    id: 'a8_14_bedroom_vigil',
    sceneId: 'scene_60_bedroom_vigil',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Quinta, 03:55',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';
      const familyAnchor = state.flags.a8_familia_aliada
        ? 'Minha mãe só aceitou subir quando prometi deixar a porta encostada e avisar qualquer coisa'
        : 'A casa inteira embaixo está em silêncio duro depois do jeito como fechei a sala';
      const partnerAnchor = state.flags.a8_promessa_chuva
        ? `, e uma chamada silenciosa ou tela acesa com ${PARTNER_LABELS[resolveActivePartner(state)].bare} ainda pulsa baixo no criado-mudo`
        : '';

      return `${familyAnchor}${partnerAnchor}. Troco o casaco molhado por uma blusa seca e me recuso a apagar a luz ou fechar os olhos antes da hora que assombra cada bloco dessa semana.\n\nFico ${seatedAdj} no chão ${
        g === 'fem' ? 'encostada' : 'encostado'
      } na beira da cama, com o caderno velho aberto no colo ao lado do recibo amarelado da mudança que peguei na caixa lá embaixo. O relógio digital da escrivaninha vira devagar: 03:56... 03:59... 04:01. Desta vez, eu vou estar ${awakeAdj} para ver o que mora dentro desse minuto.`;
    },
    nextNodeId: 'a8_15_alarm_0402_triggers',
  },

  a8_15_alarm_0402_triggers: {
    id: 'a8_15_alarm_0402_triggers',
    sceneId: 'scene_61_alarm_0402',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Quinta, 04:02',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Seu Quarto · 04:02',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'dread',
    text: () =>
      'Quando os dígitos vermelhos mudam para 04:02, o som da chuva lá fora parece secar de golpe atrás da vidraça. Sem você ter programado nada para a madrugada, a tela do celular explode em luz branca e dispara o toque agudo do despertador por dois segundos inteiros antes de cortar sozinho para um zumbido oco que faz vibrar a própria madeira do quarto.\n\nSeus dedos tremem quando você desliza o papel pardo da pasta para fora da capa do caderno e abre uma folha dobrada em quatro que estava colada na contracapa desde a primeira semana — escrita com a sua letra apressada da noite em que vocês fecharam a outra casa.',
    nextNodeId: 'a8_15b_flashback_old_city_street',
  },

  a8_15b_flashback_old_city_street: {
    id: 'a8_15b_flashback_old_city_street',
    sceneId: 'scene_61b_flashback_old_city_street',
    background: 'bg_old_city_street.png',
    locationLabel: 'Cidade Antiga · Rua de Casa (Memória)',
    timeLabel: 'Memória · Madrugada da Mudança, 03:40',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você · Memória',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'leo', active: true },
    text: (g: Gender) => {
      const stuckAdj = g === 'fem' ? 'parada' : 'parado';
      return `O papel pardo escorrega do meu colo e o quarto inteiro apaga atrás do cheiro repentino de asfalto lavado e fumaça fria de escapamento.\n\nSão 03:40 da madrugada na nossa rua antiga. As caixas já estão amarradas no porta-malas do carro e as luzes da casa vazia foram apagadas pelo lado de dentro pela última vez. Antes de entrar no banco de trás, paro no meio-fio diante do poste de luz alaranjada e do ponto de ônibus onde eu e o Leo nos encontrávamos toda manhã antes da escola.\n\nMeu polegar segura o celular aceso com uma mensagem começada para ele — “já estamos saindo, não consigo dormir” — que nunca chega a ser enviada porque meu pai chama baixo do banco da frente, e fico ${stuckAdj} na calçada sabendo que não vai haver tempo para uma despedida inteira.`;
    },
    nextNodeId: 'a8_15c_flashback_station_leo',
  },

  a8_15c_flashback_station_leo: {
    id: 'a8_15c_flashback_station_leo',
    sceneId: 'scene_61c_flashback_station_leo',
    background: 'bg_train_station_0402.png',
    locationLabel: 'Estação Ferroviária · Plataforma 2 (Memória)',
    timeLabel: 'Memória · Embarque, 04:02',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Plataforma · 04:02',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'leo', active: true },
    text: (g: Gender) => {
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';
      return `Vinte minutos depois, sob a cobertura metálica da estação quase deserta, o painel amarelo muda com um estalo seco para 04:02. O vagão já range pronto para partir quando passos apressados ecoam pela passarela e Leo aparece perto da catraca com o moletom encharcado nos ombros — ele atravessou dois quarteirões correndo debaixo de chuva só para não deixar você embarcar sem olhar para trás.\n\nVocês dois ficam frente a frente com menos de trinta segundos antes do apito do guarda. Você força um sorriso curto, entrega a ele apenas um “eu te mando mensagem assim que chegar, não vamos perder o ritmo” e engole a única frase real que queimava na garganta: que estava com pavor de ir embora e deixar o seu melhor amigo para trás.\n\nQuando as portas do trem deslizam e travam às 04:02 em ponto, Leo levanta a mão ainda ofegante do outro lado do vidro embaciado. Você permanece ${quietAdj} com a testa encostada na janela fria enquanto a plataforma inteira — e tudo o que ficou sem ser dito entre vocês dois — encolhe na chuva atrás do trem.`;
    },
    nextNodeId: 'a8_16_truth_of_0402',
  },

  a8_16_truth_of_0402: {
    id: 'a8_16_truth_of_0402',
    sceneId: 'scene_62_truth_of_0402',
    background: 'bg_train_station_0402.png',
    locationLabel: 'Casa em Westbridge · Memória das 04:02',
    timeLabel: 'Semana 5 · Quinta, 04:02',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    flagToSet: 'a8_verdade_0402',
    audioCue: 'catharsis',
    text: (g: Gender) => {
      const stuckAdj = g === 'fem' ? 'presa' : 'preso';
      return `No instante em que o meu olho bate no carimbo de embarque ao lado da anotação antiga do caderno, o corredor inteiro dentro da cabeça abre de uma vez — sem névoa, sem vulto nenhum, só a memória limpa e cortante que eu enterrei debaixo de todas as caixas.\n\n04:02 nunca foi um aviso sobrenatural nem uma hora amaldiçoada desta casa. 04:02 foi o minuto exato em que o carro e o primeiro trem da mudança saíram da cidade antiga debaixo de chuva fechada — quando eu encostei a testa no vidro frio da estação, vi o Leo ficar parado na plataforma vazia e o poste da nossa rua sumir para trás pela última vez, sentindo metade inteira de mim ficar lá no meio-fio enquanto meu corpo viajava para cá.\n\nCada nota fantasma no celular, cada caminhada no escuro até a janela, cada frase falando em corredor que fecha... era a minha própria cabeça tentando voltar à força para o minuto antes da partida, com pavor de desaparecer dentro de um quarto novo onde eu ainda não cabia. Um nó antigo rebenta no fundo do peito e as lágrimas caem quentes sobre o papel sem eu tentar segurar. Eu não estava ficando ${stuckAdj} em outra pessoa — eu estava tentando voltar para casa antes de admitir o quanto doeu ir embora sem dizer adeus direito.`;
    },
    nextNodeId: 'a8_17_first_light_breath',
  },

  a8_17_first_light_breath: {
    id: 'a8_17_first_light_breath',
    sceneId: 'scene_63_first_light',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Quinta, 04:03 → 05:15',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    audioCue: 'warmth',
    text: (g: Gender) => {
      const wholeAdj = g === 'fem' ? 'inteira' : 'inteiro';
      const leanedAdj = g === 'fem' ? 'encostada' : 'encostado';
      return `Olho devagar para a escrivaninha quando a respiração finalmente volta ao ritmo do peito. O mostrador marca 04:03 — e pela primeira vez em semanas o quarto não gira, a porta não bate sozinha e o meu nome não soa estranho quando penso nele em voz baixa.\n\nFico ali ${leanedAdj} na beira da cama vendo a chuva perder força até o cinza pálido das 05:15 desenhar a borda da cortina no assoalho. O cansaço pesa fundo nos olhos e nos ossos, mas o chão está firme debaixo dos meus pés. Pela primeira vez, o relógio atravessou a madrugada comigo ainda ${wholeAdj} dentro do meu próprio corpo.`;
    },
    nextNodeId: 'a8_18_thursday_college_explore',
  },

  a8_18_thursday_college_explore: {
    id: 'a8_18_thursday_college_explore',
    sceneId: 'scene_64_thursday_college',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Quinta, 09:10',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Chegar ao College depois de quase não pregar o olho faz cada passo no corredor parecer mais lento, como se o ar pesasse o dobro nos ombros e a luz fluorescente do bloco B ardesse nos olhos cansados. Ainda assim, quando os alunos passam entre os armários, o som ao redor não tem mais o eco oco dos últimos dias — só mochilas raspando, conversas comuns e o cheiro leve de chuva nos casacos.\n\nAntes de entrar para a aula, você para por um minuto diante do próprio armário e do mural de cortiça perto da curva do corredor.',
    hotspots: COLLEGE_CAP8_HOTSPOTS,
    nextNodeId: 'a8_19_chloe_noah_check',
  },

  a8_19_chloe_noah_check: {
    id: 'a8_19_chloe_noah_check',
    sceneId: 'scene_65_chloe_noah_check',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Quinta, 12:15',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: (g: Gender, state: GameState) => {
      const explodedCorridor = Boolean(state.flags.a6_explodiu_corredor);
      const askedSummary = Boolean(state.flags.a7_perguntou_resumo);
      const leanedAdj = g === 'fem' ? 'encostada' : 'encostado';
      const exhaustedAdj = g === 'fem' ? 'exausta' : 'exausto';
      const missingAdj = g === 'fem' ? 'sumida' : 'sumido';

      if (explodedCorridor) {
        return `No intervalo do almoço, Chloe diminui o passo ao te ver ${leanedAdj} perto da coluna do bloco B, enquanto Noah para dois passos atrás mantendo uma distância cautelosa depois da explosão de terça. Mesmo assim, quando Chloe repara nas olheiras fundas e no seu rosto ${exhaustedAdj} sob a luz do corredor, o receio dela dá lugar a uma preocupação sincera.\n\n“Ei... você parece que não dormiu um minuto sequer ontem à noite”, ela fala baixo, olhando rápido para Noah antes de estender uma barra de cereal da mochila sem forçar conversa longa. “Eu não sei o que tá rolando contigo essa semana, mas come alguma coisa antes da próxima aula, tá?”`;
      }

      const summaryEcho = askedSummary
        ? 'Noah troca um olhar curto com ela, ainda lembrando da sua reação pálida quando viu a própria caligrafia no resumo de ontem, e apoia a mão leve no seu braço sem fazer interrogatório.'
        : 'Noah encosta ao lado dela ajeitando a alça da pasta e solta um comentário calmo sobre a lista de leitura ter sido adiada para sexta.';

      return `Na saída da terceira aula, Chloe desacelera o passo assim que vê o cansaço visível no seu rosto e nas olheiras fundas de quem atravessou a madrugada inteira em claro. ${summaryEcho}\n\n“Nossa, você tá com cara de quem correu uma maratona às três da manhã”, Chloe murmura com cuidado real na voz, passando uma garrafa fechada de água para a sua mão. “Senta com a gente no pátio hoje — não precisa falar nada se não tiver com cabeça, só não fica ${missingAdj} pelos cantos.”`;
    },
    nextNodeId: 'a8_20_park_dusk_aftermath',
  },

  a8_20_park_dusk_aftermath: {
    id: 'a8_20_park_dusk_aftermath',
    sceneId: 'scene_66_park_dusk_aftermath',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Ponte de Pedra',
    timeLabel: 'Semana 5 · Quinta, 17:10',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Entardecer',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const partnerBare = PARTNER_LABELS[partner].bare;
      const stoodByPartner = Boolean(state.flags.a8_promessa_chuva);
      const familyAllied = Boolean(state.flags.a8_familia_aliada);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      const houseLine = familyAllied
        ? 'Depois daquela madrugada na sala, o jeito como sua mãe deixou um bilhete calmo na mesa antes do plantão e seu pai avisou que estaria em casa cedo mudou o peso dentro do peito.'
        : 'A lembrança da sala congelada de madrugada ainda queima na memória toda vez que você pensa em voltar para casa quando escurecer.';

      if (stoodByPartner) {
        return `${houseLine} No fim da tarde, o vento sopra frio sobre a ponte de pedra do Riverside Park enquanto as luzes da margem começam a acender no rio escuro. ${partnerBare} está bem ao seu lado no parapeito, com o ombro encostado no seu e os dedos ainda quentes nos seus — sem pedir explicação perfeita para o que vocês atravessaram na chuva.\n\n“A gente não resolveu a vida inteira numa madrugada”, ${partnerBare} diz baixo olhando a água correr limpa abaixo da ponte. “Mas você ainda tá aqui hoje. E eu continuo aqui também.”`;
      }

      return `${houseLine} No fim da tarde, você apoia os antebraços na pedra úmida da ponte do Riverside Park observando a água escura correr por baixo do arco. Não há ninguém ao seu lado no parapeito desta vez — apenas o barulho constante do rio, o vento nas folhas caídas e a clareza pesada de ter atravessado ${aloneAdj} a noite que finalmente revelou de onde vinha a marca das 04:02.`;
    },
    nextNodeId: 'a8_21_act8_aura_finale',
  },

  a8_21_act8_aura_finale: {
    id: 'a8_21_act8_aura_finale',
    sceneId: 'scene_66_park_dusk_aftermath',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Ponte de Pedra',
    timeLabel: 'Semana 5 · Quinta, 17:20',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    audioCue: 'dread',
    text: (g: Gender, state: GameState) => {
      const partnerBare = PARTNER_LABELS[resolveActivePartner(state)].bare;
      const familyAllied = Boolean(state.flags.a8_familia_aliada);
      const stoodByPartner = Boolean(state.flags.a8_promessa_chuva);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const exhaustedAdj = g === 'fem' ? 'exausta' : 'exausto';

      const familyRead = familyAllied
        ? 'Você entregou o próprio segredo para a sua mãe e para o seu pai na sala e achou que um abraço às zero e trinta e três fechava a fresta que carregou desde a outra cidade.'
        : 'Você quebrou a última ponte dentro da sala ontem à meia-noite e mandou quem te ama voltar para o quarto enquanto você fingia não precisar de ninguém.';

      const bondRead = stoodByPartner
        ? `E ainda segurou a mão de ${partnerBare} debaixo da chuva, tentando transformar outra pessoa em parede contra o que já mora atrás dos seus olhos.`
        : `Na rua molhada, garantiu também que não sobrasse ${partnerBare} nenhum segurando a barra quando o cansaço apertasse de verdade.`;

      return `${familyRead} ${bondRead} Parabéns pela vigília das quatro e dois: agora você sabe dar nome ao minuto exato em que partiu a sua vida no meio e deixou metade no acostamento debaixo de chuva.\n\nSó não confunda entender uma cicatriz com curar a ferida, porque saber de onde veio 04:02 não impediu você de acordar ${exhaustedAdj} hoje — nem vai impedir o resto da cidade de cobrar o que você ainda esconde quando a última noite da semana chegar. Pode continuar olhando para a água escura ou voltar para casa ${aloneAdj}; eu continuo exatamente dentro da mesma pele que a tua, esperando o próximo passo em falso.`;
    },
    endOfChapter: 8,
  },
};
