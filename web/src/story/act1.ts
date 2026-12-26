import type { ChoiceOption, GameState, Gender, HotspotItem, StoryNode } from '../types';

export const START_NODE_ID = 'a1_00_bedroom_wake';

const BEDROOM_HOTSPOTS: HotspotItem[] = [
  {
    id: 'mala_aberta',
    label: 'Mala aberta no chão',
    xPercent: 24,
    yPercent: 72,
    flagToSet: 'inspected_mala',
    description: () =>
      'A mala de lona continua aberta aos pés da cama, com dois moletons enrolados às pressas e um par de meias preso nos dentes do zíper. Ainda tem o cheiro fraco do sabão em pó da casa antiga.',
  },
  {
    id: 'espelho_quarto',
    label: 'Espelho na cômoda',
    xPercent: 54,
    yPercent: 36,
    flagToSet: 'inspected_espelho',
    description: (_g: Gender, state: GameState) => {
      if (state.aura.selfNegation >= 2) {
        return 'O vidro devolve a mesma cara cansada contra uma parede que ainda não tem nada pendurado. Por um segundo, parece a imagem de alguém tentando ocupar o menor espaço possível dentro do próprio quarto.';
      }
      return 'A luz cinzenta da manhã bate no espelho apoiado sobre a cômoda. O cabelo amassado do travesseiro e a olheira leve lembram que você quase não pregou o olho nesse colchão novo.';
    },
  },
  {
    id: 'escrivaninha_quarto',
    label: 'Escrivaninha com caderno',
    xPercent: 76,
    yPercent: 54,
    flagToSet: 'inspected_escrivaninha',
    description: () =>
      'Uma luminária baixa, o carregador solto esperando um adaptador inglês que sirva na tomada da parede e um caderno de capa dura ainda fechado, sem uma linha escrita.',
  },
];

const LIVING_ROOM_HOTSPOTS: HotspotItem[] = [
  {
    id: 'caixas',
    label: 'Caixas da sala',
    xPercent: 25,
    yPercent: 68,
    flagToSet: 'inspected_caixas',
    description: (g: Gender) =>
      `Pilhas de papelão encostadas perto da lareira fria, com a fita adesiva já soltando nas pontas. No alto, uma etiqueta escrita às pressas ("livros / coisas ${
        g === 'fem' ? 'da minha filha' : 'do meu filho'
      }") deixa entrever a lombada gasta de um caderno antigo e dois casacos dobrados errado.`,
  },
  {
    id: 'janela',
    label: 'Janela de guilhotina',
    xPercent: 52,
    yPercent: 34,
    flagToSet: 'inspected_janela',
    description: () =>
      'A madeira branca da janela empenou um pouco com a umidade. Do outro lado do vidro fino, a garoa de outono escorre sobre telhados de ardósia molhada e tijolos escuros.',
  },
  {
    id: 'canecas',
    label: 'Canecas na mesa',
    xPercent: 76,
    yPercent: 58,
    flagToSet: 'inspected_canecas',
    description: () =>
      'Duas canecas diferentes ao lado da chaleira elétrica: uma lascada que atravessou a mudança enrolada em jornal e outra branca, lisa, comprada às pressas na primeira noite. Alguém já passou café cedo antes de sair.',
  },
  {
    id: 'quadro_parede',
    label: 'Quadro encostado na parede',
    xPercent: 35,
    yPercent: 58,
    flagToSet: 'inspected_quadro',
    description: () =>
      'A moldura de madeira escura continua apoiada no rodapé desde o dia da mudança, ainda com um pedaço de plástico-bolha preso num dos cantos. É uma fotografia antiga da rua de antes — o vidro devolve o cinza desta sala nova, esperando alguém decidir se vale a pena furar a parede.',
  },
];

const WESTBRIDGE_HOTSPOTS: HotspotItem[] = [
  {
    id: 'corner_coffee',
    label: 'Corner Coffee',
    xPercent: 28,
    yPercent: 55,
    flagToSet: 'inspected_corner_coffee',
    description: () =>
      'Luz amarelada atrás do vidro embaçado do Corner Coffee. Um cavalete de giz anuncia pão quente e café filtrado. Lá dentro, duas pessoas de cachecol conversam perto do balcão com a naturalidade de quem já tem mesa fixa.',
  },
  {
    id: 'estacao_placa',
    label: 'Placa da Estação',
    xPercent: 74,
    yPercent: 33,
    flagToSet: 'inspected_estacao_placa',
    auraDelta: { disconnection: 2 },
    description: () =>
      'Uma placa metálica aponta para a Estação de Westbridge a quatrocentos metros dali. Por um segundo passa pela cabeça o quanto seria fácil pegar um trem no sentido contrário, e o quanto isso não resolveria nada.',
  },
];

const MOTHER_CHOICES: ChoiceOption[] = [
  {
    id: 'ajudar_agora',
    text: () => '“Pego duas agora. Se deixar tudo pra noite, essas caixas viram mobília da sala.”',
    nextNodeId: 'a1_05a_mother_help',
    flagToSet: 'mae_ajuda_imediata',
    relationShift: {
      from: 'protagonist',
      to: 'mother',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { disconnection: -4, isolation: -2 },
    decisionId: 'dec_ajuda_mae',
    auditNote:
      'Você tirou duas caixas do caminho antes de sair, só para a sala não continuar parecendo provisória.',
  },
  {
    id: 'pedir_espaco',
    text: () => '“Deixa pra depois da aula. Se eu começar a mexer em caixa agora, me atraso.”',
    nextNodeId: 'a1_05b_mother_space',
    flagToSet: 'mae_pediu_espaco',
    isNegativeOption: true,
    relationShift: {
      from: 'protagonist',
      to: 'mother',
      proximity: 'familiar',
      trust: 'familiar',
    },
    auraDelta: { disconnection: 3, isolation: 2 },
    decisionId: 'dec_ajuda_mae',
    auditNote:
      'Você preferiu ganhar uns minutos para sair com calma e deixou a pilha de caixas para o fim do dia.',
  },
  {
    id: 'perguntar_dela',
    text: () => '“Antes das caixas: você dormiu alguma coisa ou ficou até tarde fazendo lista?”',
    nextNodeId: 'a1_05c_mother_care',
    flagToSet: 'mae_perguntou_dela',
    knowledgePair: {
      from: 'protagonist',
      to: 'mother',
      fact: 'Notou o cansaço da mãe com a mudança e o novo trabalho.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'mother',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -3, selfNegation: 1 },
    decisionId: 'dec_ajuda_mae',
    auditNote:
      'Em vez de pegar nas caixas, você reparou no cansaço dela antes mesmo de colocar o casaco.',
  },
];

const FATHER_CHOICES: ChoiceOption[] = [
  {
    id: 'pai_humor_tomada',
    text: () => '“Pelo menos, se faltar calço pra porta da frente, já temos dois reservas.”',
    nextNodeId: 'a1_05g_father_humor',
    flagToSet: 'pai_humor_tomada',
    knowledgePair: {
      from: 'protagonist',
      to: 'father',
      fact: 'Fez piada com o pai sobre o tamanho exagerado das tomadas inglesas.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'father',
      proximity: 'close',
      trust: 'familiar',
    },
    auraDelta: { isolation: -2, disconnection: -2 },
    decisionId: 'dec_pai_manha',
    auditNote:
      'Você entrou no humor seco do seu pai sobre os adaptadores antes de o dia começar a correr.',
  },
  {
    id: 'pai_perguntou_sono',
    text: () => '“Você dormiu alguma coisa ou também ficou ouvindo o vento bater na janela?”',
    nextNodeId: 'a1_05h_father_sleep',
    flagToSet: 'pai_perguntou_sono',
    knowledgePair: {
      from: 'protagonist',
      to: 'father',
      fact: 'Perguntou se o pai conseguiu descansar na primeira noite na casa nova.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'father',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -3, disconnection: -1 },
    decisionId: 'dec_pai_manha',
    auditNote:
      'Você perguntou como ele tinha passado a noite antes que todo mundo saísse às pressas.',
  },
  {
    id: 'pai_resposta_curta',
    text: () => '“Valeu pelo adaptador. Eu pego um quando subir pro quarto depois.”',
    nextNodeId: 'a1_05i_father_brief',
    flagToSet: 'pai_resposta_curta',
    isNegativeOption: true,
    knowledgePair: {
      from: 'protagonist',
      to: 'father',
      fact: 'Agradeceu de forma breve e manteve a conversa curta antes da saída do pai.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'father',
      proximity: 'guarded',
      trust: 'familiar',
    },
    auraDelta: { disconnection: 2, isolation: 1 },
    decisionId: 'dec_pai_manha',
    auditNote:
      'Você agradeceu curto e deixou o silêncio da sala segurar o resto da manhã.',
  },
];

const SISTER_CHOICES: ChoiceOption[] = [
  {
    id: 'ajudar_torrada',
    text: () => '“Para de chutar o tapete. Vem pra cozinha, eu esquento água pro chá e a gente procura isso.”',
    nextNodeId: 'a1_08a_sister_share',
    flagToSet: 'irma_momento_juntos',
    knowledgePair: {
      from: 'protagonist',
      to: 'sister',
      fact: 'Chamou a irmã para tomar chá antes de procurar a caixa.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'sister',
      proximity: 'close',
      trust: 'familiar',
    },
    auraDelta: { isolation: -3, resentment: -2 },
    decisionId: 'dec_irma_caixa',
    auditNote:
      'Você puxou sua irmã para a cozinha antes que o mau humor fechasse a manhã inteira.',
  },
  {
    id: 'dar_espaco_irma',
    text: () => '“Se não estiver perto da escada, deve estar na cozinha. Só não vou revirar suas coisas.”',
    nextNodeId: 'a1_08b_sister_space',
    flagToSet: 'irma_espaco',
    isNegativeOption: true,
    knowledgePair: {
      from: 'protagonist',
      to: 'sister',
      fact: 'Deixou a irmã lidar com a própria caixa sem insistir.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'sister',
      proximity: 'guarded',
      trust: 'familiar',
    },
    auraDelta: { disconnection: 2, isolation: 2 },
    decisionId: 'dec_irma_caixa',
    auditNote:
      'Você não insistiu nem mexeu nas coisas dela, deixando cada um resolver sua parte em silêncio.',
  },
];

const OLIVIA_CHOICES: ChoiceOption[] = [
  {
    id: 'olivia_honest',
    text: () => '“Valeu. Cheguei em Westbridge faz três dias e já dobrei o corredor errado duas vezes.”',
    nextNodeId: 'a1_13a_olivia_honest',
    flagToSet: 'olivia_sabe_mudanca',
    knowledgePair: {
      from: 'protagonist',
      to: 'olivia',
      fact: 'Sabe que o protagonista acabou de se mudar para Westbridge.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'olivia',
      proximity: 'familiar',
      trust: 'familiar',
    },
    auraDelta: { isolation: -3, disconnection: -2 },
    decisionId: 'dec_olivia_contato',
    auditNote:
      'Você não disfarçou que era novidade por ali, mesmo sem saber o que esperar do primeiro dia.',
  },
  {
    id: 'olivia_brief',
    text: (g: Gender) =>
      `“Ah, certo. ${g === 'fem' ? 'Obrigada' : 'Obrigado'} pela direção.”`,
    nextNodeId: 'a1_13b_olivia_brief',
    flagToSet: 'olivia_contato_breve',
    knowledgePair: {
      from: 'protagonist',
      to: 'olivia',
      fact: 'Manteve o primeiro contato breve e reservado no pátio.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'olivia',
      proximity: 'distant',
      trust: 'guarded',
    },
    auraDelta: { isolation: 3, disconnection: 2 },
    decisionId: 'dec_olivia_contato',
    auditNote:
      'Você respondeu no automático e fechou a conversa antes que ela rendesse outro assunto.',
  },
  {
    id: 'olivia_weather',
    text: () => '“Placa caída combina bem com o resto do lugar hoje. Tudo meio provisório.”',
    nextNodeId: 'a1_13c_olivia_weather',
    flagToSet: 'olivia_comentou_chuva',
    knowledgePair: {
      from: 'protagonist',
      to: 'olivia',
      fact: 'Comentou com ironia sobre o clima provisório do pátio.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'olivia',
      proximity: 'familiar',
      trust: 'guarded',
    },
    auraDelta: { isolation: -1 },
    decisionId: 'dec_olivia_contato',
    auditNote:
      'Você testou o terreno com um comentário seco sobre o dia cinzento, sem entregar muito.',
  },
];

export const ACT1_NODES: Record<string, StoryNode> = {
  a1_00_bedroom_wake: {
    id: 'a1_00_bedroom_wake',
    sceneId: 'scene_00_bedroom_morning',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 1 · 07:20 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Abro os olhos antes do despertador, olhando para o teto mais baixo e para as duas malas encostadas perto do rodapé. O aquecedor estala devagar debaixo da janela embaciada pela chuva. Em cima da escrivaninha, o celular vibra duas vezes seguidas: mensagens do Leo lá da cidade antiga, no horário exato em que todo mundo já está indo para o ponto de ônibus sem mim.',
    nextNodeId: 'a1_00b_bedroom_explore',
  },

  a1_00b_bedroom_explore: {
    id: 'a1_00b_bedroom_explore',
    sceneId: 'scene_00_bedroom_morning',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: '07:24 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O quarto ainda tem cara de hospedagem provisória: caixas baixas num canto, cortina clara filtrando a garoa de Westbridge e nenhum pôster ou foto nas paredes brancas. Lá embaixo, alguém abre e fecha a porta da cozinha.',
    hotspots: BEDROOM_HOTSPOTS,
    nextNodeId: 'a1_01_morning_intro',
  },

  a1_01_morning_intro: {
    id: 'a1_01_morning_intro',
    sceneId: 'scene_01_morning_house',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '07:42 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    text: () =>
      'A chuva de outono bate miúda contra as janelas de guilhotina, deixando a sala com cheiro de papelão úmido e chá recém-passado. Metade do tapete entre o sofá e o corredor ainda está tomada por caixas da mudança de última hora para o novo trabalho da sua mãe.',
    nextNodeId: 'a1_02_living_room_explore',
  },

  a1_02_living_room_explore: {
    id: 'a1_02_living_room_explore',
    sceneId: 'scene_01_morning_house',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '07:45 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) =>
      `Desço para a sala ainda meio ${
        g === 'fem' ? 'perdida' : 'perdido'
      } com a luz cinzenta que entra de outro jeito por essas janelas. Meu pai saiu rápido para comprar pão e adaptadores de tomada; da cozinha vem o som baixo de louça sendo empilhada.`,
    hotspots: LIVING_ROOM_HOTSPOTS,
    nextNodeId: 'a1_03_mother_entrance',
  },

  a1_03_mother_entrance: {
    id: 'a1_03_mother_entrance',
    sceneId: 'scene_02_mother_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '07:54 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: (g: Gender, state: GameState) => {
      const greeting = `“Bom dia, ${g === 'fem' ? 'querida' : 'meu bem'}. Dormiu alguma coisa com esse vento?`;
      if (state.flags.inspected_canecas) {
        return `${greeting} Se for passar chá, a caneca branca tá limpa perto da chaleira. Seu pai passou na ferragem da esquina antes de ir pro escritório, e eu ainda tenho dois e-mails do hospital pra responder antes das nove.”`;
      }
      return `${greeting} Seu pai passou na ferragem da esquina antes de ir pro escritório, e eu ainda preciso responder dois e-mails do hospital antes das nove.”`;
    },
    nextNodeId: 'a1_04_mother_choice',
  },

  a1_04_mother_choice: {
    id: 'a1_04_mother_choice',
    sceneId: 'scene_02_mother_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '07:56 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.inspected_caixas) {
        return '“Vi que você já ficou encarando aquela pilha perto da lareira. Você não precisa estar no college antes das nove e meia hoje, é só a recepção dos novatos. Quer me ajudar a tirar duas caixas do corredor ou prefere sair com calma?”';
      }
      return '“Você não precisa chegar no college antes das nove e meia hoje, é só a recepção dos novatos. Quer me ajudar a tirar pelo menos duas dessas caixas do corredor antes de sair, ou prefere ir com calma?”';
    },
    choices: MOTHER_CHOICES,
    auraInterference: {
      mode: 'breathe',
      forcedNegativeChoiceId: 'pedir_espaco',
      whisper: 'Para de fingir que ajuda pra alguma porra. Você só atrapalha quando tenta — inventa uma desculpa e sai logo daí.',
    },
  },

  a1_05a_mother_help: {
    id: 'a1_05a_mother_help',
    sceneId: 'scene_02_mother_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:03 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: () =>
      '“Tem razão. Se deixar pro fim da semana, a gente começa a desviar disso como se fosse parede. Pronto, já dá pra passar até a estante. Vai comer alguma coisa antes da chuva apertar.”',
    nextNodeId: 'a1_05_aura_remark',
  },

  a1_05b_mother_space: {
    id: 'a1_05b_mother_space',
    sceneId: 'scene_02_mother_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '07:59 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: () =>
      '“Tudo bem, eu me viro por aqui. Não quero transformar seu primeiro dia numa faxina. Só pega o guarda-chuva perto da porta, porque essa garoa não vai parar.”',
    nextNodeId: 'a1_05_aura_remark',
  },

  a1_05c_mother_care: {
    id: 'a1_05c_mother_care',
    sceneId: 'scene_02_mother_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:00 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: () =>
      '“Fiz três listas ontem e rasguei duas. Só tô tentando não parecer perdida na equipe nova do hospital. Obrigada por perguntar, você sempre repara nisso antes de todo mundo.”',
    nextNodeId: 'a1_05_aura_remark',
  },

  a1_05_aura_remark: {
    id: 'a1_05_aura_remark',
    sceneId: 'scene_02_mother_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:05 · Outono',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      if (state.flags.mae_pediu_espaco) {
        return 'Que desculpa esfarrapada do caralho. Ela nem insistiu porque já sabe que depender de você não serve pra porra nenhuma — e você ainda sai achando que se livrou bonito.';
      }
      if (state.flags.mae_ajuda_imediata) {
        return 'Duas caixas de papelão e você já quer aplauso? Que papelão patético. Ela tá se virando com a mudança inteira sozinha e você aí se sentindo o máximo por fazer o mínimo do mínimo.';
      }
      const role = g === 'fem' ? 'filha boazinha' : 'filho bonzinho';
      return `Olha que ${role} da porra. Jogando frase ensaiada pra pagar de sensível enquanto ela se fode sozinha com a casa — você não ajuda em nada, só quer limpar a própria consciência.`;
    },
    nextNodeId: 'a1_05d_living_room_pause',
  },

  a1_05d_living_room_pause: {
    id: 'a1_05d_living_room_pause',
    sceneId: 'scene_02_mother_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:08 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Por alguns segundos a casa inteira fica suspensa nesse intervalo entre um cômodo e outro. Na cozinha, a chaleira elétrica dá um estalo seco ao desligar sozinha; lá fora, uma nuvem rala abre espaço no céu e uma faixa de luz pálida escorrega devagar pelas tábuas do assoalho até encostar na borda do tapete.',
    nextNodeId: 'a1_05e_father_arrival',
  },

  a1_05e_father_arrival: {
    id: 'a1_05e_father_arrival',
    sceneId: 'scene_02b_father_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:09 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'father', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.mae_ajuda_imediata) {
        return '“Olha só, alguém realmente abriu caminho até a estante antes das oito e meia. Passei na ferragem antes de ir pro escritório e trouxe este saco de pão quente e dois adaptadores ingleses de três pinos. Esse tijolo branco na parede parece feito pra ligar geladeira, não carregador de celular.”';
      }
      return '“Voltei correndo antes de ir pro escritório, senão ninguém carregava o celular hoje. Trouxe um saco de pão da esquina e dois adaptadores ingleses de três pinos. Quem inventou uma tomada desse tamanho para um fio tão fino devia pelo menos pagar o café da casa.”';
    },
    nextNodeId: 'a1_05f_father_exchange',
  },

  a1_05f_father_exchange: {
    id: 'a1_05f_father_exchange',
    sceneId: 'scene_02b_father_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:10 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'father', active: false },
    text: () =>
      'Meu pai apoia o saco de papel com o pão na ponta da mesa e deixa os dois adaptadores brancos ao lado da chaleira, com os ombros da jaqueta ainda úmidos da garoa.',
    choices: FATHER_CHOICES,
  },

  a1_05g_father_humor: {
    id: 'a1_05g_father_humor',
    sceneId: 'scene_02b_father_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:10 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'father', active: true },
    text: () =>
      'Ele solta uma risada curta pelo nariz e empurra um dos adaptadores na sua direção pela madeira da mesa. “Guarda esse pro seu quarto antes que sua irmã confisque. E olha... não precisa entrar naquele college hoje achando que tem que resolver o ano inteiro na primeira manhã. Só entra, respira e vê como o lugar funciona.”',
    nextNodeId: 'a1_05j_father_goodbye',
  },

  a1_05h_father_sleep: {
    id: 'a1_05h_father_sleep',
    sceneId: 'scene_02b_father_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:10 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'father', active: true },
    text: () =>
      'Por dois segundos ele deixa a postura prática de lado, apoiando a mão na borda da mesa. “Acordei às quatro ouvindo a calha pingar e acabei relendo o contrato da casa no escuro... Acho que ninguém dorme direito na primeira noite num endereço novo. Valeu por perguntar. Se o primeiro dia lá fora pesar, a gente conversa à noite sem pressa.”',
    nextNodeId: 'a1_05j_father_goodbye',
  },

  a1_05i_father_brief: {
    id: 'a1_05i_father_brief',
    sceneId: 'scene_02b_father_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:10 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'father', active: true },
    text: () =>
      'Ele apenas assente, sem insistir nem cobrar entusiasmo, e encosta o adaptador perto do saco de pão. “Deixo aqui na ponta pra você não esquecer. A chave reserva tá no gancho verde da entrada. Come alguma coisa antes de sair nessa garoa, combinado?”',
    nextNodeId: 'a1_05j_father_goodbye',
  },

  a1_05j_father_goodbye: {
    id: 'a1_05j_father_goodbye',
    sceneId: 'scene_02b_father_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:11 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'father', active: false },
    text: () =>
      'Seu pai fecha o zíper da jaqueta até o colarinho, acena breve perto da porta da entrada e sai outra vez para a chuva fina de Westbridge. Logo que a fechadura estala atrás dele, passos apressados descem a escada do andar de cima.',
    nextNodeId: 'a1_06_sister_entrance',
  },

  a1_06_sister_entrance: {
    id: 'a1_06_sister_entrance',
    sceneId: 'scene_03_sister_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:11 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.mg_caixas_organizadas) {
        return '“Você achou meus fones reservas? Valeu... sério. Mas alguém viu a caixa preta? Tinha meu carregador lá dentro.”';
      }
      return '“Alguém viu a caixa preta? Tinha meu carregador lá dentro. Ninguém pediu pra vir pra cá e ainda somem com as minhas coisas.”';
    },
    nextNodeId: 'a1_07_sister_choice',
  },

  a1_07_sister_choice: {
    id: 'a1_07_sister_choice',
    sceneId: 'scene_03_sister_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:13 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      '“Fácil pra você, né. Vai entrar numa turma cheia de gente nova. Eu tô indo pro meio do semestre com todo mundo já olhando torto.”',
    choices: SISTER_CHOICES,
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'dar_espaco_irma',
      whisper: 'Ela não te suporta nem dentro de casa, porra. Cala a boca, para de forçar intimidade e vaza.',
    },
  },

  a1_08a_sister_share: {
    id: 'a1_08a_sister_share',
    sceneId: 'scene_03_sister_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:16 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      '“Tá, vai. Mas se você queimar a torrada igual da última vez, eu não como. Vamos logo pra cozinha antes que acabe o pão.”',
    nextNodeId: 'a1_09_westbridge_walk',
  },

  a1_08b_sister_space: {
    id: 'a1_08b_sister_space',
    sceneId: 'scene_03_sister_talk',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '08:16 · Outono',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      '“É a preta com fita azul na tampa. Eu mesma procuro daqui a pouco, não precisa ficar em cima.”',
    nextNodeId: 'a1_09_westbridge_walk',
  },

  a1_09_westbridge_walk: {
    id: 'a1_09_westbridge_walk',
    sceneId: 'scene_04_westbridge_street',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Westbridge',
    timeLabel: '08:44 · Outono',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const streetLead =
        'Na rua, o ar cheira a pedra molhada, café moído e lã úmida. As lajes irregulares da High Street brilham sob a garoa, com folhas de plátano coladas no meio-fio.';
      if (state.flags.mg_cha_perfeito) {
        return `${streetLead} Ainda tô com o gosto quente do chá e da torrada no ponto que fiz antes de bater a porta.`;
      }
      if (state.flags.mg_cha_feito) {
        return state.flags.irma_momento_juntos
          ? `${streetLead} A torrada saiu meio queimada nas bordas lá na cozinha, mas minha irmã acabou rindo mesmo assim antes de eu sair.`
          : `${streetLead} Queimei um pouco a borda da torrada antes de sair, mas o chá quente já tirou o frio da manhã.`;
      }
      return streetLead;
    },
    nextNodeId: 'a1_10_westbridge_observe',
  },

  a1_10_westbridge_observe: {
    id: 'a1_10_westbridge_observe',
    sceneId: 'scene_04_westbridge_street',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Caminho do College',
    timeLabel: '08:52 · Outono',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) =>
      `Cidades pequenas têm um jeito esquisito de receber quem chega: ninguém te olha torto, mas ninguém abre espaço também. Todo mundo já sabe onde as poças juntam na calçada, e eu sou só mais ${
        g === 'fem' ? 'uma pessoa' : 'um rosto'
      } tentando não pisar no lugar errado antes da esquina do college.`,
    hotspots: WESTBRIDGE_HOTSPOTS,
    nextNodeId: 'a1_11_college_arrival',
  },

  a1_11_college_arrival: {
    id: 'a1_11_college_arrival',
    sceneId: 'scene_05_college_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: '09:08 · Outono',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge Sixth Form College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O pátio de tijolos vermelhos já tem movimento antes das aulas começarem. Perto dos bicicletários molhados, pequenos grupos conversam num ritmo rápido de quem se conhece há anos. Sob a marquise do mural, uma garota da sua idade protege um caderno espiral da garoa.',
    nextNodeId: 'a1_11b_college_gate_pause',
  },

  a1_11b_college_gate_pause: {
    id: 'a1_11b_college_gate_pause',
    sceneId: 'scene_05_college_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão',
    timeLabel: '09:10 · Outono',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) =>
      `Paro por dois segundos junto ao portão de ferro trabalhado antes de cruzar a soleira de pedra. O pátio molhado devolve passos apressados, risadas curtas perto dos degraus e correntes de bicicleta batendo no metal frio. Seguro a alça da mochila mais firme — daqui pra dentro, ninguém ainda sabe quem eu era antes de chegar ${
        g === 'fem' ? 'sozinha' : 'sozinho'
      } aqui.`,
    nextNodeId: 'a1_12_olivia_meet',
  },

  a1_12_olivia_meet: {
    id: 'a1_12_olivia_meet',
    sceneId: 'scene_05_college_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: '09:11 · Outono',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'olivia',
    speakerDisplay: () => 'Estudante no pátio',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'olivia', active: true },
    text: (_g: Gender, state: GameState) => {
      const base =
        '“Se estiver procurando a secretaria do Year 12, é no corredor da esquerda. A placa caiu semana passada e ninguém teve muita pressa de pendurar de novo.”';
      if (state.flags.inspected_corner_coffee && state.flags.mg_rota_decorada) {
        return '“Você dobrou a rua direto como se já soubesse o caminho, mas todo mundo trava nessa entrada. Se tiver passado no Corner Coffee ali na esquina, já saiu no lucro comparado à cantina. Secretaria do Year 12 é no corredor da esquerda.”';
      }
      if (state.flags.inspected_corner_coffee) {
        return `“Se você veio do Corner Coffee ali da esquina, já fez melhor escolha que o pessoal do café da cantina. ${base.slice(1)}`;
      }
      if (state.flags.mg_rota_decorada) {
        return `“Você veio direto da High Street sem nem olhar o mapa direito, e ainda assim travou bem aqui na entrada. ${base.slice(1)}`;
      }
      return base;
    },
    choices: OLIVIA_CHOICES,
  },

  a1_13a_olivia_honest: {
    id: 'a1_13a_olivia_honest',
    sceneId: 'scene_05_college_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: '09:13 · Outono',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'olivia',
    speakerDisplay: () => 'Olivia Bennett',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'olivia', active: true },
    text: () =>
      '“Dava pra notar pela pasta dobrada em três. Sou a Olivia. Se a fila da secretaria tiver grande, o aquecedor do canto na cantina é o único lugar que presta em dia de chuva.”',
    nextNodeId: 'a1_13_aura_remark',
  },

  a1_13b_olivia_brief: {
    id: 'a1_13b_olivia_brief',
    sceneId: 'scene_05_college_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: '09:13 · Outono',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'olivia',
    speakerDisplay: () => 'Olivia Bennett',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'olivia', active: true },
    text: () =>
      '“Segunda porta depois da escada. Sou a Olivia, se precisar depois. O sinal já tá batendo.”',
    nextNodeId: 'a1_13_aura_remark',
  },

  a1_13c_olivia_weather: {
    id: 'a1_13c_olivia_weather',
    sceneId: 'scene_05_college_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: '09:13 · Outono',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'olivia',
    speakerDisplay: () => 'Olivia Bennett',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'olivia', active: true },
    text: () =>
      '“Provisório define bem outubro em Westbridge. Sou a Olivia. Secretaria ali pela esquerda, e não espere muito do chá da máquina.”',
    nextNodeId: 'a1_13_aura_remark',
  },

  a1_13_aura_remark: {
    id: 'a1_13_aura_remark',
    sceneId: 'scene_05_college_courtyard',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: '09:14 · Outono',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      if (state.flags.olivia_contato_breve) {
        return 'Que interação constrangedora do caralho. Parecia um robô travado pedindo informação na rua — ela só faltou rir da sua cara seca e já vai esquecer que você existe antes do sinal.';
      }
      if (state.flags.olivia_sabe_mudanca) {
        return `Parabéns, ${
          g === 'fem' ? 'desesperada' : 'desesperado'
        }. Mal pisou no pátio e já saiu vomitando carência e história triste de mudança. Ela tá rindo por dentro da sua cara de ${
          g === 'fem' ? 'coitada perdida' : 'coitado perdido'
        } com a pasta amassada.`;
      }
      return `Que comentário idiota, sério. Tentando bancar ${
        g === 'fem' ? 'a irônica misteriosa' : 'o irônico misterioso'
      } com piadinha sobre o tempo? Você soa ${
        g === 'fem' ? 'forçada' : 'forçado'
      } pra caralho e ela só te deu uma resposta educada pra você sair da frente.`;
    },
    nextNodeId: 'a1_14_offscreen_home',
  },

  a1_14_offscreen_home: {
    id: 'a1_14_offscreen_home',
    sceneId: 'scene_06_offscreen_home',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '14:30 · Outono',
    period: 'afternoon',
    atmosphere: 'quiet-offscreen',
    isOffscreen: true,
    offscreenTitle: 'Enquanto isso — Casa em Westbridge',
    speaker: 'narrator',
    speakerDisplay: () => 'Enquanto isso · Casa em Westbridge',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'sister', active: true },
    text: (g: Gender, state: GameState) => {
      const siblingWord = g === 'fem' ? 'sua irmã' : 'seu irmão';
      const siblingPronoun = g === 'fem' ? 'ela' : 'ele';
      const siblingCap = g === 'fem' ? 'Ela' : 'Ele';

      let motherLine =
        'Sua mãe apoia o notebook na ponta da mesa da sala entre duas canecas frias. “Pelo menos o corredor está menos apertado agora”, comenta para a sala.';

      if (state.flags.mae_ajuda_imediata) {
        motherLine = state.flags.mg_caixas_organizadas
          ? 'Com o corredor livre e as caixas já separadas por quarto, sua mãe senta cinco minutos perto da mesa entre um relatório e outro. “Pelo menos dá pra andar até a cozinha sem tropeçar em nada”, diz, olhando o espaço vazio perto da estante.'
          : 'Com o corredor mais livre, sua mãe senta cinco minutos perto da mesa entre um relatório e outro. “Pelo menos dá pra andar até a cozinha sem tropeçar”, diz para a filha, mais aliviada do que esperava.';
      } else if (state.flags.mae_perguntou_dela) {
        motherLine = `Sua mãe fecha o notebook por um segundo, massageando a nuca. “Você acredita que ${siblingWord} perguntou hoje cedo se eu tinha dormido direito antes mesmo de pegar o casaco?” Ela solta um sorriso cansado. “Às vezes esqueço o quanto ${siblingPronoun} repara nisso.”`;
      } else if (state.flags.mae_pediu_espaco) {
        motherLine = state.flags.mg_caixas_organizadas
          ? 'Sua mãe olha para as caixas que ainda sobraram no canto, mas já separadas por etiqueta. “Pelo menos organizaram a pilha antes de sair”, diz mais para si mesma do que para a sala.'
          : 'Sua mãe olha para as caixas ainda fechadas no corredor e respira fundo antes de voltar ao e-mail do trabalho. “Vou tentar não cobrar todo mundo no primeiro dia”, murmura.';
      }

      let sisterLine =
        'Perto do aquecedor, sua irmã separa cabos dentro da caixa preta com fita azul, com o fone encostado numa orelha só. “Se o ônibus passar no horário amanhã, já é lucro”, resmunga.';

      if (state.flags.irma_momento_juntos) {
        if (state.flags.mg_cha_perfeito) {
          sisterLine = `Sentada perto do aquecedor com a caixa preta aberta ao lado, sua irmã dobra o fone reserva no bolso do moletom. “${siblingCap} acertou até a torrada hoje cedo e me ajudou a achar o carregador”, responde para a mãe, menos fechada do que de manhã. “Amanhã eu mesma vou a pé até a esquina.”`;
        } else {
          sisterLine = `Sentada perto do aquecedor com a caixa preta aberta ao lado, sua irmã passa as páginas do caderno. “${siblingCap} quase queimou a torrada, mas me ajudou a achar o carregador antes de sair”, responde para a mãe, menos fechada do que de manhã.`;
        }
      } else if (state.flags.irma_espaco) {
        sisterLine = state.flags.mg_caixas_organizadas
          ? 'De pernas cruzadas perto do aquecedor, sua irmã puxa a caixa preta para perto sem olhar para o resto da pilha. “Pelo menos deixaram meus fones fáceis de achar. O resto do quarto eu mesma arrumo depois.”'
          : 'De pernas cruzadas perto do aquecedor, sua irmã puxa a caixa preta para o próprio canto sem olhar para a pilha maior. “Não precisa mexer no resto, mãe. Eu mesma arrumo meu quarto quando tiver vontade.”';
      }

      return `${motherLine}\n\n${sisterLine}`;
    },
    nextNodeId: 'a1_14b_family_dinner',
  },

  a1_14b_family_dinner: {
    id: 'a1_14b_family_dinner',
    sceneId: 'scene_06b_family_dinner',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '19:30 · Outono',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Jantar',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'father', active: false },
    text: (_g: Gender, state: GameState) => {
      const boxesNote = state.flags.mae_ajuda_imediata
        ? 'As duas caixas que saíram do caminho pela manhã ainda deixam espaço livre perto da estante, embora o restante da mudança continue empilhado junto à parede.'
        : 'As caixas da mudança continuam encostadas perto da parede, estreitando a passagem atrás das cadeiras enquanto o cheiro de massa quente ocupa a sala.';

      const parentsNote =
        'Sua mãe apoia o garfo na borda do prato para anotar o horário do próximo plantão antes que esqueça, e seu pai comenta sem drama que a fechadura da entrada só trava direito se puxar a maçaneta para cima. É uma conversa cansada, prática, de quem ainda está decorando a planta da própria casa.';

      const sisterNote = state.flags.irma_momento_juntos
        ? 'Na ponta da mesa, sua irmã come com um fone só no ouvido e a outra orelha livre, empurrando o saleiro na sua direção sem precisar que ninguém peça antes de perguntar se você ao menos achou a cantina do college.'
        : 'Na ponta da mesa, sua irmã come rápido com um fone enfiado no ouvido e o olhar preso no celular apoiado no copo, respondendo aos pais com acenos curtos até pedir licença para subir.';

      return `${boxesNote} ${parentsNote}\n\n${sisterNote}`;
    },
    nextNodeId: 'a1_15_evening_window',
  },

  a1_15_evening_window: {
    id: 'a1_15_evening_window',
    sceneId: 'scene_07_evening_window',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '21:18 · Outono',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const guardedDay =
        state.aura.isolation + state.aura.disconnection > 4 ||
        Boolean(state.flags.olivia_contato_breve);
      const subtleDetail = guardedDay
        ? 'Por um segundo curto, o rosto no vidro escuro parece meio passo atrasado em relação ao meu movimento, quieto demais contra a luz do abajur.'
        : 'Por um instante, o vidro escuro devolve meu rosto contra a luz amarela do abajur, igual ao de sempre, só deslocado no meio da sala nova.';

      return `À noite, a chuva voltou a riscar a janela de guilhotina. Lá em cima, o baixo abafado da música da minha irmã vibra no teto; o casaco do meu pai pinga devagar no cabideiro da entrada.\n\nPasso pela sala para apagar a luz e paro diante da janela por dois segundos. ${subtleDetail} A chaleira clica na cozinha ao lado, e eu sigo ${
        g === 'fem' ? 'sozinha' : 'sozinho'
      } para o corredor.`;
    },
    nextNodeId: 'a1_16_ep1_aura_finale',
  },

  a1_16_ep1_aura_finale: {
    id: 'a1_16_ep1_aura_finale',
    sceneId: 'scene_07_evening_window',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: '21:20 · Outono',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (_g: Gender, state: GameState) => {
      const pulledAway =
        state.aura.isolation + state.aura.disconnection > 4 ||
        Boolean(state.flags.olivia_contato_breve) ||
        (Boolean(state.flags.mae_pediu_espaco) && Boolean(state.flags.irma_espaco));

      if (pulledAway) {
        return 'Apaga a luz mesmo. Três dias em Westbridge e você já repetiu o mesmo roteiro de sempre: deu desculpa pra sua mãe, deixou sua irmã falando sozinha e respondeu feito uma porta pra única pessoa que olhou pra você no pátio. Achou mesmo que mudar de cidade ia consertar quem você é? Você só trocou de janela pra continuar carregando esse mesmo vazio.';
      }
      if (state.flags.olivia_sabe_mudanca) {
        return 'Deitou a cabeça achando que teve um bom primeiro dia, né? Tirou duas caixas do caminho pra aliviar a culpa, abriu a boca demais no pátio pra primeira garota que te deu direção e agora fica aí encarando o vidro escuro como se tivesse recomeçado a vida. Que piada. Cidade nova nenhuma apaga o jeito que você se arrasta atrás de migalha — amanhã todo mundo aqui já saca quem você é.';
      }
      return 'Pode apagar o abajur e fingir que sobreviveu ao primeiro dia. Você realmente achou que bastava pegar um trem, empurrar papelão numa sala estranha e ensaiar educação no pátio pra virar outra pessoa? Westbridge tem o mesmo chão frio de sempre, e você trouxe a mesma cabeça podre na mala — só mudou a parede onde vai bater de cara.';
    },
    isEndOfAct1: true,
  },
};
