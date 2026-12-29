import type {
  ChoiceOption,
  GameState,
  Gender,
  HotspotItem,
  RomancePartnerId,
  StoryNode,
} from '../types';
import { resolveAct4Partner } from './act4';

export const CAP16_START_NODE_ID = 'a16_01_loop_morning';
export const CAP17_START_NODE_ID = 'a17_01_old_boxes';
export const CAP18_START_NODE_ID = 'a18_01_hijack_corridor';

function resolvePartner(state: GameState): RomancePartnerId {
  return (
    state.romance?.activePartner ??
    state.romance?.brokenWith ??
    resolveAct4Partner(state)
  );
}

function isPartnerBrokenUp(state: GameState): boolean {
  return Boolean(
    state.flags.romance_terminou ||
      (!state.romance?.activePartner && state.romance?.brokenWith),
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

const CAP16_COURTYARD_HOTSPOTS: HotspotItem[] = [
  {
    id: 'portao_a16',
    label: 'Portão de ferro',
    xPercent: 26,
    yPercent: 52,
    flagToSet: 'inspected_portao_a16',
    description: () =>
      'O ferro preto da grade está seco apesar do céu baixo e cinzento. Quando você encosta os dedos na barra gelada para ter certeza de que chegou andando até o College, o metal não devolve vibração alguma — nem dos passos no pátio, nem dos ônibus passando na avenida atrás do muro.',
  },
  {
    id: 'poca_a16',
    label: 'Poça junto ao meio-fio',
    xPercent: 68,
    yPercent: 72,
    flagToSet: 'inspected_poca_a16',
    description: () =>
      'Uma poça rasa entre as lajes do pátio reflete a fachada de tijolos vermelhos com nitidez exagerada. Duas folhas de plátano boiam paradas exatamente no mesmo ângulo em que estavam na primeira manhã de setembro, sem um único tremor na superfície da água.',
  },
];

const CAP16_CORRIDOR_HOTSPOTS: HotspotItem[] = [
  {
    id: 'relogio_a16',
    label: 'Relógio da parede',
    xPercent: 50,
    yPercent: 22,
    flagToSet: 'inspected_relogio_a16',
    description: () =>
      'Acima das portas duplas do bloco, o mostrador branco do relógio marca exatamente 04:02. O ponteiro fino dos segundos não vibra, não avança e não recua — fica travado no traço do minuto como se alguém tivesse arrancado a pilha depois da última madrugada.',
  },
  {
    id: 'armario_a16',
    label: 'Seu armário aberto',
    xPercent: 76,
    yPercent: 56,
    flagToSet: 'inspected_armario_a16',
    description: () =>
      'O cadeado está pendurado na argola sem chave nem segredo girado, e a porta metálica já está meio aberta. Lá dentro não há livros nem casaco — apenas a prateleira cinza riscada e um cheiro fraco de papel guardado há tempo demais.',
  },
];

const CAP16_CHLOE_CHOICES: ChoiceOption[] = [
  {
    id: 'a16_call_out_chloe',
    text: () =>
      '“Chloe... a gente já tá aqui faz semanas. E o meu armário já tá aberto — olha pro relógio ali em cima.”',
    nextNodeId: 'a16_05a_chloe_static',
    flagToSet: 'a16_questionou_repeticao',
    auraDelta: { disconnection: -2, selfNegation: -2 },
    decisionId: 'dec_a16_chloe_eco',
    auditNote:
      'Você recusou o roteiro repetido no corredor do College e apontou que o relógio continuava parado em 04:02.',
  },
  {
    id: 'a16_nod_along_chloe',
    text: () =>
      '“Ah... valeu. Segunda-feira acima da média, então.”',
    nextNodeId: 'a16_05b_chloe_hollow',
    flagToSet: 'a16_repetiu_roteiro',
    isNegativeOption: true,
    auraDelta: { disconnection: 3, selfNegation: 3 },
    decisionId: 'dec_a16_chloe_eco',
    auditNote:
      'Você aceitou a fala deslocada de Chloe sem contestar e deixou o corredor parecer mais irreal ainda.',
  },
];

const CAP16_GROUNDING_CHOICES: ChoiceOption[] = [
  {
    id: 'a16_anchor_senses',
    text: () =>
      'Pressionar a palma na quina fria da mesa, sentir o pulso no próprio punho e recusar a sensação de vidro.',
    nextNodeId: 'a16_07_corridor_fracture',
    flagToSet: 'a16_ancorou_sentidos',
    auraDelta: { disconnection: -3, isolation: -2 },
    decisionId: 'dec_a16_desrealizacao',
    auditNote:
      'Mesmo com o corredor fora de eixo, você se agarrou a sensações físicas reais para não desligar por inteiro.',
  },
  {
    id: 'a16_dissociate_drift',
    text: () =>
      'Soltar os ombros e deixar a cena passar como um filme mudo até o corredor esvaziar sozinho.',
    nextNodeId: 'a16_07_corridor_fracture',
    flagToSet: 'a16_soltou_fio',
    isNegativeOption: true,
    auraDelta: { disconnection: 4, selfNegation: 3, isolation: 2 },
    decisionId: 'dec_a16_desrealizacao',
    auditNote:
      'Você deixou a dormência tomar conta diante do relógio parado para não sentir o peso do dia.',
  },
];

const CAP17_BOX_HOTSPOTS: HotspotItem[] = [
  {
    id: 'caixa_lacrada_a17',
    label: 'Última caixa lacrada',
    xPercent: 30,
    yPercent: 66,
    flagToSet: 'inspected_caixa_lacrada_a17',
    description: () =>
      'É a menor das caixas que vieram da cidade antiga, ainda fechada com duas camadas de fita marrom grossa. Na aba superior, a letra apressada do seu pai escreveu apenas “SALA / MIUDEZAS” — o tipo de rótulo que todo mundo evita abrir até não restar mais desculpa.',
  },
  {
    id: 'quadro_a17',
    label: 'Quadro apoiado na parede',
    xPercent: 64,
    yPercent: 48,
    flagToSet: 'inspected_quadro_a17',
    description: () =>
      'A moldura escura com a foto antiga da rua de antes ainda descansa encostada no rodapé. O vidro reflete a sala de Westbridge pela metade, como se nenhum dos dois lugares coubesse inteiro dentro da mesma casa.',
  },
];

const CAP17_LIVING_ROOM_CHOICES: ChoiceOption[] = [
  {
    id: 'a17_name_grief',
    text: () =>
      '“Eu também sinto falta de lá... a gente só entrou no trem e teve que fingir no dia seguinte que nada tinha ficado pra trás.”',
    nextNodeId: 'a17_04a_shared_memory',
    flagToSet: 'a17_nomeou_luto',
    relationShift: {
      from: 'protagonist',
      to: 'sister',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -4, disconnection: -4, selfNegation: -3 },
    decisionId: 'dec_a17_luto_mudanca',
    auditNote:
      'Diante da última caixa da mudança, você finalmente nomeou a dor de ter sido arrancado da cidade antiga.',
  },
  {
    id: 'a17_minimize_move',
    text: () =>
      '“Não adianta ficar revirando isso agora. Mudança é assim mesmo, logo a gente nem lembra.”',
    nextNodeId: 'a17_04b_locked_away',
    flagToSet: 'a17_minimizou_mudanca',
    isNegativeOption: true,
    relationShift: {
      from: 'protagonist',
      to: 'sister',
      proximity: 'guarded',
      trust: 'familiar',
    },
    auraDelta: { isolation: 3, disconnection: 3, selfNegation: 4 },
    decisionId: 'dec_a17_luto_mudanca',
    auditNote:
      'Você fechou o assunto perto da caixa para não chorar na frente da sua irmã e do seu pai.',
  },
];

const CAP17_MEMORY_CHOICES: ChoiceOption[] = [
  {
    id: 'a17_keep_on_desk',
    text: () =>
      'Deixar o bilhete de trem e a foto antiga em cima da escrivaninha, sem esconder no fundo da gaveta.',
    nextNodeId: 'a17_06_catharsis_room',
    flagToSet: 'a17_guardou_lembranca',
    auraDelta: { selfNegation: -4, disconnection: -3 },
    decisionId: 'dec_a17_lembranca_quarto',
    auditNote:
      'Você aceitou guardar à vista o que sobrou da cidade antiga em vez de apagar a própria história.',
  },
  {
    id: 'a17_bury_in_drawer',
    text: () =>
      'Enfiar tudo no fundo da última gaveta da cômoda para não encarar isso amanhã de manhã.',
    nextNodeId: 'a17_06_catharsis_room',
    flagToSet: 'a17_enterrou_lembranca',
    isNegativeOption: true,
    auraDelta: { selfNegation: 4, isolation: 2 },
    decisionId: 'dec_a17_lembranca_quarto',
    auditNote:
      'Você trancou as lembranças da antiga casa na gaveta tentando calar a saudade à força.',
  },
];

const CAP17_GRIEF_CHOICES: ChoiceOption[] = [
  {
    id: 'a17_grief_hug_sister',
    text: () =>
      'Atravessar a cozinha e abraçar sua irmã apertado perto da cadeira, deixando que ela chore no seu ombro sem tentar consertar nada.',
    nextNodeId: 'a17_07_after_box_end',
    flagToSet: 'grief_supported_family',
    relationShift: {
      from: 'protagonist',
      to: 'sister',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -4, disconnection: -4, selfNegation: -2 },
    decisionId: 'dec_a17_luto_vo_helena',
    auditNote:
      'Quando chegou a notícia da partida da Vó Helena, você abraçou sua irmã na cozinha e sustentou o luto junto da família.',
  },
  {
    id: 'a17_grief_hold_mother',
    text: () =>
      'Chegar perto da pia, segurar a mão fria da sua mãe entre as suas e ficar ali firme enquanto o telefone ainda pesa sobre o balcão.',
    nextNodeId: 'a17_07_after_box_end',
    flagToSet: 'grief_supported_family',
    relationShift: {
      from: 'protagonist',
      to: 'mother',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -4, disconnection: -4, selfNegation: -2 },
    decisionId: 'dec_a17_luto_vo_helena',
    auditNote:
      'Diante da ligação da antiga cidade sobre a Vó Helena, você segurou a mão da sua mãe na cozinha em vez de recuar para o silêncio.',
  },
  {
    id: 'a17_grief_retreat_silence',
    text: () =>
      'Recuar um passo até o batente da cozinha, cruzar os braços em silêncio e engolir o nó na garganta sem conseguir tocar ninguém.',
    nextNodeId: 'a17_07_after_box_end',
    flagToSet: 'grief_vo_helena',
    isNegativeOption: true,
    auraDelta: { isolation: 4, disconnection: 4, selfNegation: 3 },
    decisionId: 'dec_a17_luto_vo_helena',
    auditNote:
      'Quando soube que a Vó Helena partiu durante o sono, você travou no batente da cozinha e se fechou no próprio silêncio.',
  },
];

const CAP18_INVITE_CHOICES: ChoiceOption[] = [
  {
    id: 'a18_aceitar_cafe',
    text: () =>
      'Assentir devagar e atravessar a rua junto até o Corner Coffee antes que o ruído feche a garganta.',
    nextNodeId: 'a18_03a_walk_coffee',
    flagToSet: 'a18_aceitou_cafe',
    auraDelta: { isolation: -2, disconnection: -2 },
    decisionId: 'dec_a18_convite_cafe',
    auditNote:
      'Mesmo com a voz interna puxando para o corte seco, você aceitou conversar no Corner Coffee.',
  },
  {
    id: 'a18_recusar_no_corredor',
    text: () =>
      '“Eu tô sem tempo agora. Não precisa ficar tentando resolver nada por mim.”',
    nextNodeId: 'a18_03b_pulled_coffee',
    flagToSet: 'a18_tentou_fugir_corredor',
    isNegativeOption: true,
    auraDelta: { isolation: 2, disconnection: 2 },
    decisionId: 'dec_a18_convite_cafe',
    auditNote:
      'Você tentou cortar o encontro logo no corredor do College antes de ir parar na esquina.',
  },
];

const CAP18_COFFEE_HOTSPOTS: HotspotItem[] = [
  {
    id: 'xicara_a18',
    label: 'Xícara na mesa',
    xPercent: 44,
    yPercent: 64,
    flagToSet: 'inspected_xicara_a18',
    description: () =>
      'A cerâmica quente solta um fio leve de vapor entre vocês dois. Diferente do corredor sem som de ontem, o calor real da xícara arde de leve na ponta dos seus dedos e lembra que o tempo voltou a correr.',
  },
  {
    id: 'vidro_cafe_a18',
    label: 'Vidro embaçado da esquina',
    xPercent: 22,
    yPercent: 38,
    flagToSet: 'inspected_vidro_cafe_a18',
    description: () =>
      'Pelo vidro molhado do Corner Coffee, a High Street segue úmida e comum. O seu reflexo ali parece pálido, mas pela primeira vez em dias não está sozinho no quadro.',
  },
];

const CAP18_HIJACK_CHOICES: ChoiceOption[] = [
  {
    id: 'a18_atravessar_ruido',
    text: () =>
      '“Não me escuta pelo que eu tô travando... sou eu aqui ainda. Eu tô com medo, mas não quero te empurrar pra fora.”',
    nextNodeId: 'a18_06a_broke_static',
    flagToSet: 'a18_atravessou_ruido',
    auraDelta: { isolation: -5, disconnection: -5, selfNegation: -4 },
    decisionId: 'dec_a18_sequestro_voz',
    auditNote:
      'Você rompeu os fios do sequestro interno no Corner Coffee e falou com a própria voz através da estática.',
  },
  {
    id: 'a18_ceder_ruido',
    text: () =>
      '“Vai embora. Eu não preciso de você na minha cabeça também.”',
    nextNodeId: 'a18_06b_ceded_noise',
    flagToSet: 'a18_cedeu_ruido',
    isNegativeOption: true,
    auraDelta: { isolation: 6, disconnection: 6, selfNegation: 4 },
    decisionId: 'dec_a18_sequestro_voz',
    auditNote:
      'Você cedeu a garganta no Corner Coffee e deixou o outro lado pronunciar a frase fria no seu lugar.',
  },
];

export const ACT16_18_NODES: Record<string, StoryNode> = {
  // =========================================================================
  // CAPÍTULO 16 — O RELÓGIO PARADO
  // =========================================================================
  a16_01_loop_morning: {
    id: 'a16_01_loop_morning',
    sceneId: 'scene_90_cap16_loop_morning',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Capítulo 16 · Sem Hora Marcada',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const lostAdj = g === 'fem' ? 'perdida' : 'perdido';
      return `Não lembro de ter descido a High Street nem de ter passado pela esquina do mercado hoje. Quando dou por mim, já estou no meio do pátio do Westbridge College, com a alça da mochila apertando o ombro e os pés parados na frente dos bicicletários molhados.\n\nO ar não tem vento. Tem gente conversando perto dos degraus de tijolo vermelho, mas os sons chegam abafados, como se alguém tivesse colocado uma placa de vidro grosso entre o meu rosto e o resto do mundo. Fico ${lostAdj} por dois segundos tentando lembrar em que dia da semana estamos — e nenhum número vem à cabeça.`;
    },
    nextNodeId: 'a16_01b_high_street_signs',
  },

  a16_01b_high_street_signs: {
    id: 'a16_01b_high_street_signs',
    sceneId: 'scene_90b_cap16_high_street_signs',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Caminho do College',
    timeLabel: 'Capítulo 16 · Lembrança Recente',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      return `Se eu forço a memória a voltar três minutos, a High Street inteira aparece fora de foco na cabeça. Lembro do toldo verde da padaria e da placa do Corner Coffee refletida no vidro escuro de um ponto de ônibus, mas todas as letras pareciam trocadas de lugar — legíveis de longe, borradas no segundo em que eu tentava ler sílaba por sílaba.\n\nNo painel da parada, o horário do próximo ônibus mostrava dois algarismos inclinados que não formavam hora nenhuma. Atravessei a faixa sem ouvir o próprio tênis tocar o asfalto úmido e só recuperei o contorno das coisas quando já estava ${stoppedAdj} dentro do pátio do College.`;
    },
    nextNodeId: 'a16_02_courtyard_echo',
  },

  a16_02_courtyard_echo: {
    id: 'a16_02_courtyard_echo',
    sceneId: 'scene_91_cap16_courtyard_echo',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Entrada',
    timeLabel: 'Capítulo 16 · Pátio',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Sob a marquise úmida, o pátio inteiro parece uma fotografia antiga colocada de volta no lugar errado. Nenhum casaco balança, nenhuma folha cai das árvores atrás do muro, e a luz cinzenta não muda de intensidade mesmo enquanto você atravessa a soleira de pedra para entrar no prédio.',
    hotspots: CAP16_COURTYARD_HOTSPOTS,
    nextNodeId: 'a16_02b_courtyard_greeting_loop',
  },

  a16_02b_courtyard_greeting_loop: {
    id: 'a16_02b_courtyard_greeting_loop',
    sceneId: 'scene_91b_cap16_courtyard_greeting_loop',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Degraus',
    timeLabel: 'Capítulo 16 · Pátio',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Perto dos degraus de entrada, um garoto do Year 12 ergue a mão para alguém atrás do seu ombro e diz “bom dia, frio hoje, né?” com um sorriso rápido. Dois segundos depois, uma garota ao lado dele faz exatamente o mesmo gesto de ajeitar o cachecol e repete “bom dia, frio hoje, né?” na mesma nota exata — só meio tom mais baixo.\n\nNenhuma das duas respirações solta vapor no ar cinzento. Quando você empurra a porta pesada do College, a dobradiça não range e o barulho do pátio desaparece atrás do vidro antes mesmo de a folha fechar.',
    nextNodeId: 'a16_03_corridor_clock',
  },

  a16_03_corridor_clock: {
    id: 'a16_03_corridor_clock',
    sceneId: 'scene_92_cap16_corridor_clock',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Lá dentro, as lâmpadas brancas do corredor zumbem num único tom contínuo. Tudo cheira levemente a papel frio e linóleo limpo, mas quando levanto os olhos para o mostrador redondo preso acima das portas duplas, o peito fecha na hora.\n\nO relógio da parede está cravado em 04:02. Não há tique-taque nenhum — só o zumbido plano das lâmpadas e o corredor comprido se repetindo até o bloco B como se a manhã tivesse engasgado no mesmo segundo.',
    hotspots: CAP16_CORRIDOR_HOTSPOTS,
    nextNodeId: 'a16_03b_frozen_0402_study',
  },

  a16_03b_frozen_0402_study: {
    id: 'a16_03b_frozen_0402_study',
    sceneId: 'scene_92b_cap16_frozen_0402_study',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Westbridge Sixth Form College · Biblioteca',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Empurro a porta da biblioteca do College esperando encontrar barulho de páginas e cadeiras arrastadas, mas lá dentro o silêncio pesa como vidro espesso. Fileiras inteiras de estantes escuras se alinham sob a luz fria, com cadernos abertos sobre as mesas vazias como se todo mundo tivesse evaporado no meio da mesma frase.\n\nTiro o celular do bolso para conferir o horário: sem barra de sinal, travado no mesmo 04:02 do relógio redondo na parede acima do balcão. No quadro de avisos perto da entrada, todos os comunicados do Westbridge College ainda trazem datas da primeira semana de setembro, e quando encosto a palma no radiador branco esperando algum calor da manhã, o metal está frio feito pedra de cemitério.',
    nextNodeId: 'a16_03c_clara_eerie_loop',
  },

  a16_03c_clara_eerie_loop: {
    id: 'a16_03c_clara_eerie_loop',
    sceneId: 'scene_92c_cap16_clara_eerie_loop',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Westbridge Sixth Form College · Biblioteca',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'clara',
    speakerDisplay: () => 'Profa. Clara',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'clara', active: true },
    text: (g: Gender) => {
      const welcomeAdj = g === 'fem' ? 'Bem-vinda' : 'Bem-vindo';
      return `Sem que a porta de vidro tenha rangido, a Profa. Clara está parada à frente da mesa principal, exatamente sob o mostrador branco travado em 04:02. Os ombros dela não sobem nem descem com respiração alguma, e os olhos mantêm um sorriso imóvel de primeiro dia de aula.\n\n“${welcomeAdj} a Westbridge Sixth Form College”, ela repete com a entonação idêntica à da sua primeira manhã de setembro, limpa demais para o silêncio morto da sala. “Se dobrar o corredor errado esta semana, não se preocupe — quase todo mundo se perde antes da primeira aula de Literatura.”\n\nPor trás dela, os ponteiros do relógio continuam imóveis em 04:02.`;
    },
    nextNodeId: 'a16_04_chloe_repeat',
  },

  a16_04_chloe_repeat: {
    id: 'a16_04_chloe_repeat',
    sceneId: 'scene_93_cap16_chloe_repeat',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Armários',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe Martin',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'chloe', active: true },
    text: (g: Gender) => {
      const newbieWord = g === 'fem' ? 'novata' : 'novato';
      return `Sem som de passos antes, Chloe surge ao lado da fileira de armários segurando dois copos de papel dos quais não sobe nenhum fio de vapor. Ela inclina a cabeça exatamente no mesmo ângulo da sua primeira segunda-feira no College e sorri meio segundo tarde demais.\n\n“Se você bater na porta desse armário mais uma vez, ele vai pedir transferência de bloco”, ela diz numa cadência limpa e um pouco oca, como áudio gravado perto de uma parede. “Puxa a trava pra cima antes de girar a chave, ${newbieWord}. Sou a Chloe, do Year 13. Se esse cadeado abrir antes do sinal, já dá pra considerar uma segunda-feira acima da média.”\n\nO seu armário está completamente aberto desde que você entrou no corredor — e não existe cadeado nenhum preso na trava.`;
    },
    choices: CAP16_CHLOE_CHOICES,
  },

  a16_05a_chloe_static: {
    id: 'a16_05a_chloe_static',
    sceneId: 'scene_93a_cap16_chloe_static',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Armários',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe Martin',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'chloe', active: true },
    text: () =>
      'Chloe pisca uma única vez, e por uma fração de segundo os lábios dela congelam no meio do sorriso antes de voltarem para a mesma linha educada. Ela não olha para o relógio acima da porta nem responde à sua pergunta. Apenas vira os ombros e dobra o fim do corredor sem que os tênis façam um único ruído no piso.',
    nextNodeId: 'a16_05c_chloe_microshift',
  },

  a16_05b_chloe_hollow: {
    id: 'a16_05b_chloe_hollow',
    sceneId: 'scene_93b_cap16_chloe_hollow',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Armários',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'chloe', active: false },
    text: () =>
      'As palavras saem da minha boca já prontas demais, como se outra pessoa tivesse empurrado a língua no lugar certo para não quebrar a cena. Chloe acena com a cabeça sem olhar nos meus olhos e segue pelo fim do corredor em silêncio absoluto, deixando a certeza gelada de que eu acabei de ajudar o erro a se repetir.',
    nextNodeId: 'a16_05c_chloe_microshift',
  },

  a16_05c_chloe_microshift: {
    id: 'a16_05c_chloe_microshift',
    sceneId: 'scene_93c_cap16_chloe_microshift',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Bloco A',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe Martin',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'chloe', active: true },
    text: (g: Gender) => {
      const newbieWord = g === 'fem' ? 'novata' : 'novato';
      return `Você dá sete passos em direção ao bloco seguinte e para de golpe antes da curva. Vindo da direção oposta — pelo mesmo caminho de onde não existia saída — Chloe cruza a porta envidraçada de novo carregando exatamente os mesmos dois copos frios de papel.\n\n“Se esse cadeado abrir antes do terceiro sinal... já dá pra considerar uma terça, ou segunda acima da média, ${newbieWord}”, ela diz ao passar pelo seu ombro sem diminuir o passo.\n\nO sorriso dura meio segundo a menos que antes, a voz falha numa sílaba seca de gravação arranhada, e o corredor volta a fechar atrás dela sem deixar rastro de cheiro de café no ar.`;
    },
    nextNodeId: 'a16_05d_noah_approach',
  },

  a16_05d_noah_approach: {
    id: 'a16_05d_noah_approach',
    sceneId: 'scene_93d_cap16_noah_approach',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Ala de Salas',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const plantedAdj = g === 'fem' ? 'plantada' : 'plantado';
      return `Continuo andando só para não ficar ${plantedAdj} no meio da fileira de armários. Atrás das janelinhas foscas das salas de aula, parece haver vultos sentados e um murmúrio baixo de giz no quadro — mas toda vez que me aproximo de uma porta, o som de dentro corta na hora, como se o prédio inteiro pausasse à espera de eu passar.\n\nQuando dobro para a área de estudo do College, o piso de linóleo parece mais comprido do que ontem, e a única figura nítida no fim da luz branca é Noah inclinado sobre a mesa estreita.`;
    },
    nextNodeId: 'a16_06_noah_repeat',
  },

  a16_06_noah_repeat: {
    id: 'a16_06_noah_repeat',
    sceneId: 'scene_94_cap16_noah_repeat',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Área de Estudo',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'noah',
    speakerDisplay: () => 'Noah Williams',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'noah', active: true },
    text: () =>
      'Dois metros à frente, na mesa estreita do corredor, Noah está sentado com a pasta alinhada na beira e a caneta destampada pairando sobre um caderno completamente em branco. Ele não ergue o rosto quando você para perto da cadeira.\n\n“A banca quer dado objetivo e referência fechada”, Noah repete num tom monótono, quase sem pausar para respirar. “Eu já separei o cronograma da semana em três partes: vocês trazem os levantamentos até quarta cedo e eu monto o roteiro final da apresentação. Fecha assim pra ninguém perder nota.”\n\nO sinal do College não bate. Lá em cima, os ponteiros de 04:02 continuam imóveis contra o vidro.',
    choices: CAP16_GROUNDING_CHOICES,
  },

  a16_07_corridor_fracture: {
    id: 'a16_07_corridor_fracture',
    sceneId: 'scene_95_cap16_corridor_fracture',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const anchored = Boolean(state.flags.a16_ancorou_sentidos);
      const smallAdj = g === 'fem' ? 'pequena' : 'pequeno';
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';
      const lead = anchored
        ? 'Pode apertar a quina da mesa até doer a mão — isso não muda o fato de que ninguém aqui lembra de quem você era antes do portão.'
        : 'Viu como é mais simples deixar tudo correr sem resistência? Quando você para de puxar o fio, ninguém exige resposta nenhuma.';
      return `${lead} Olha bem para esse corredor: você chegou em Westbridge tentando caber num papel que já estava escrito sem o seu nome. Se o relógio parar aqui no meio, quem vai notar que falta uma pessoa na carteira? Fica ${smallAdj}, fica ${quietAdj}, e ninguém descobre que você já nem pertence a lugar nenhum.`;
    },
    nextNodeId: 'a16_07b_empty_stairwell',
  },

  a16_07b_empty_stairwell: {
    id: 'a16_07b_empty_stairwell',
    sceneId: 'scene_95b_cap16_empty_stairwell',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Escadaria Vazia',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const stuckAdj = g === 'fem' ? 'presa' : 'preso';
      return `Empurro a porta corta-fogo do fundo tentando achar uma saída do corredor e entro na escadaria de concreto. Não há ninguém nos lances de cima nem no patamar de baixo. Só o piscar irregular de uma lâmpada no teto e o eco seco da porta batendo atrás das minhas costas.\n\nNo instante em que o ar fechado me cerca, o pânico sobe mudo pelo peito. Não é vontade de gritar — é uma falta de ar quieta e absurda, os joelhos fraquejando no degrau frio enquanto olho para as duas mãos tentando ter certeza de que ainda sou eu ${stuckAdj} dentro desse uniforme.`;
    },
    nextNodeId: 'a16_07c_stairwell_0402',
  },

  a16_07c_stairwell_0402: {
    id: 'a16_07c_stairwell_0402',
    sceneId: 'scene_95c_cap16_stairwell_0402',
    background: 'bg_train_station_0402.png',
    locationLabel: 'Patamar · Estação 04:02',
    timeLabel: 'Capítulo 16 · 04:02',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Escadaria / Plataforma · 04:02',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você senta um segundo no degrau inferior, apoia a nuca na parede cinza e fecha os olhos para contar quatro respirações curtas pelo nariz. Quando torna a abrir as pálpebras diante do vidro aramado da porta corta-fogo, o concreto do patamar parece abrir espaço para uma plataforma molhada de madrugada sob pilares de ferro e neblina espessa — o painel de partidas acima dos trilhos vazios cravado no mesmo 04:02, como se o trem que trouxe sua família nunca tivesse terminado de sair da estação.\n\nO pulso dispara contra o punho até você cravar os dedos no corrimão gelado da escada e se levantar à força. Quando empurra a folha pesada de volta para o corredor do bloco, nenhum aluno sobrou à vista.',
    nextNodeId: 'a16_08_chapter16_end',
  },

  a16_08_chapter16_end: {
    id: 'a16_08_chapter16_end',
    sceneId: 'scene_96_cap16_end',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Capítulo 16 · Fim da Manhã',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const anchored = Boolean(state.flags.a16_ancorou_sentidos);
      const anchorLine = anchored
        ? 'A ardência fria do metal nos seus dedos ainda dói o suficiente para impedir que o corredor engula você inteiro.'
        : 'Você pisca devagar e percebe que o corredor inteiro esvaziou sem nenhum barulho de porta abrindo ou fechando.';
      return `${anchorLine} No vidro alto do fim do bloco, em vez do pátio de tijolos vermelhos, passa por um segundo o contorno borrado de uma fita adesiva marrom rasgando papelão — e um apito distante de trem cortando a chuva de outra cidade.`;
    },
    endOfChapter: 16,
  },

  // =========================================================================
  // CAPÍTULO 17 — O QUE FICOU NO TREM
  // =========================================================================
  a17_01_old_boxes: {
    id: 'a17_01_old_boxes',
    sceneId: 'scene_97_cap17_old_boxes',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Fim de Tarde',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando chego em casa, não há corredor parado nem zumbido de lâmpada branca — só o som baixo da chuva batendo na janela de guilhotina e o cheiro familiar de papelão seco. Perto do aquecedor, sobrou apenas uma última caixa lacrada com fita marrom, encostada ao lado do quadro que nunca foi para a parede.\n\nMeu pai está ajoelhado no tapete segurando um estilete fechado na mão, e minha irmã está sentada de pernas cruzadas do outro lado, olhando para a caixa como se dentro dela morasse um animal assustado.',
    hotspots: CAP17_BOX_HOTSPOTS,
    nextNodeId: 'a17_01b_mother_arrives',
  },

  a17_01b_mother_arrives: {
    id: 'a17_01b_mother_arrives',
    sceneId: 'scene_97b_cap17_mother_arrives',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Sala',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: false },
    text: () =>
      'A porta da frente abre devagar e sua mãe entra com o casaco úmido de garoa e a bolsa do hospital pesando no ombro. Ela para no arco da sala assim que vê a última caixa de papelão no meio do tapete, com seu pai ajoelhado diante da fita marrom.\n\nPor um instante ela parece pronta para dizer que vai fazer café ou adiantar o jantar — o reflexo automático de quem passou semanas mantendo a casa funcionando no piloto. Em vez disso, ela solta a bolsa perto da estante, tira o cachecol devagar e senta no chão ao seu lado.\n\n“Não abre isso sem mim”, ela pede baixo, olhando para as letras gastas na aba da caixa.',
    nextNodeId: 'a17_02_father_tape',
  },

  a17_02_father_tape: {
    id: 'a17_02_father_tape',
    sceneId: 'scene_98_cap17_father_tape',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Sala',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'sister', active: false },
    text: () =>
      'Seu pai passa a lâmina devagar pela emenda da fita adesiva. O som do papelão abrindo quebra o silêncio da sala. Lá dentro, enrolados em folhas amassadas do jornal da cidade antiga, aparecem objetos pequenos demais para ocuparem tanta memória: um bilhete de trem dobrado no bolso de uma jaqueta velha, o chaveiro riscado da antiga porta de entrada, uma foto meio torta de vocês dois na calçada de antes.\n\nEle segura o bilhete de trem por dois segundos sem falar nada, depois solta o ar devagar pelo nariz. “Eu também fui empurrando essa caixa pro canto desde o primeiro sábado”, admite baixo, sem olhar para cima. “Enquanto ela ficasse fechada, parecia que a gente ainda tava só passando um tempo fora.”',
    nextNodeId: 'a17_02b_childhood_mug',
  },

  a17_02b_childhood_mug: {
    id: 'a17_02b_childhood_mug',
    sceneId: 'scene_98b_cap17_childhood_mug',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Sala',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'sister', active: false },
    text: () =>
      'Debaixo de duas camadas de jornal amarelado, sua mãe desenrola uma caneca pequena de cerâmica azul-clara com um lascado antigo perto da alça e um desenho já desbotado de nuvens na lateral. Ela passa o polegar pela borda trincada como se conferisse se o esmalte ainda está inteiro.\n\n“Olha o que veio escondido no fundo”, ela murmura com um meio sorriso cansado que não chega aos olhos. “Vocês dois brigavam por essa caneca antes das sete da manhã nos dias de chuva lá em casa. Eu achei que tinha quebrado no dia da mudança... não sabia que seu pai tinha embrulhado ela à mão.”',
    nextNodeId: 'a17_02c_faded_street_photo',
  },

  a17_02c_faded_street_photo: {
    id: 'a17_02c_faded_street_photo',
    sceneId: 'scene_98c_cap17_faded_street_photo',
    background: 'bg_old_city_street.png',
    locationLabel: 'Lembrança · Rua da Cidade Antiga',
    timeLabel: 'Memória · Tarde de Sol',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'mother', active: true },
    text: () =>
      'Seu pai estende a fotografia antiga entre vocês, e por um instante inteiro a sala de Westbridge parece recuar diante da luz dourada do papel desbotado: a calçada estreita da cidade antiga banhada pelo sol de fim de tarde, o toldo listrado da padaria da esquina, as fachadas de tijolo quente, o poste torto em frente ao prédio e vocês dois menores de mochila nas costas — até o portão baixo onde a Vó Helena costumava esperar vocês da escola antes de qualquer caixa ou bilhete de trem existir.\n\nNa borda da lembrança viva, sua mãe encosta a testa um segundo no ombro do seu pai e fecha os olhos. “Sabe o que é pior?”, ela confessa baixo, sem a voz firme de plantão. “Às vezes eu saio do turno de noite e viro pra esquerda na rua errada esperando encontrar exatamente essa esquina no sol da tarde — e hoje mesmo olhei pro telefone querendo ligar pra Vó Helena só pra ouvir a voz dela antes de dormir. A gente trouxe tudo que cabia no vagão... e ainda assim parece que deixou metade da pele naquela calçada.”',
    nextNodeId: 'a17_03_sister_grief',
  },

  a17_03_sister_grief: {
    id: 'a17_03_sister_grief',
    sceneId: 'scene_99_cap17_sister_grief',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Sala',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      'Sua irmã puxa de dentro da caixa um moletom dobrado que ainda tem o cheiro fraco do sabão em pó da casa antiga e aperta o tecido entre os dedos antes de falar. Pela primeira vez, não há nenhuma ironia na voz dela.\n\n“Todo mundo aqui age como se a gente só tivesse trocado de rua”, ela diz baixo, com o queixo tremendo um pouco antes de firmar o olhar em você. “A mãe tem o hospital, o College tem gente nova... mas ninguém perguntou do que a gente teve que largar na plataforma antes daquele trem sair. Eu odeio dormir achando que tudo lá atrás sumiu de um dia pro outro.”',
    choices: CAP17_LIVING_ROOM_CHOICES,
  },

  a17_04a_shared_memory: {
    id: 'a17_04a_shared_memory',
    sceneId: 'scene_100a_cap17_shared_memory',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Sala',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'sister', active: true },
    text: (g: Gender) => {
      const childWord = g === 'fem' ? 'filha' : 'filho';
      return `Sua irmã solta um suspiro curto e encosta o ombro no seu no meio das folhas de jornal, como não fazia desde antes da viagem. Do outro lado da caixa aberta, seu pai tira os óculos para passar as costas da mão nos olhos cansados — não tentando esconder, apenas deixando o peso existir na sala.\n\n“Desculpa por achar que silêncio significava adaptação, ${childWord}”, ele diz com a voz embargada, apoiando a mão firme no seu joelho e no da sua irmã ao mesmo tempo. “Vocês não têm que apagar a casa de antes pra caber nesta aqui. A gente arrancou a vida de vocês pela raiz rápido demais.”`;
    },
    nextNodeId: 'a17_04c_mother_grief_share',
  },

  a17_04b_locked_away: {
    id: 'a17_04b_locked_away',
    sceneId: 'scene_100b_cap17_locked_away',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Sala',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      'Sua irmã olha para você por dois segundos compridos, engole o que ia dizer e dobra o moletom de volta com cuidado rígido demais. Seu pai não discute — apenas separa a foto torta da rua antiga junto com o bilhete de trem e entrega na sua mão num silêncio pesado, como quem sabe que você ainda não consegue falar disso sem quebrar.',
    nextNodeId: 'a17_04c_mother_grief_share',
  },

  a17_04c_mother_grief_share: {
    id: 'a17_04c_mother_grief_share',
    sceneId: 'scene_100c_cap17_mother_grief_share',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Sala',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'sister', active: true },
    text: (g: Gender, state: GameState) => {
      const namedGrief = Boolean(state.flags.a17_nomeou_luto);
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';
      if (namedGrief) {
        return `Sua mãe envolve você e sua irmã pelo ombro ao mesmo tempo, sem pressa nenhuma de desfazer o abraço no meio da bagunça de jornal. “Eu passei semanas me cobrando pra parecer forte quando chegava do hospital”, ela diz com a voz embargada perto do seu cabelo. “Achei que se eu chorasse pela nossa cidade antiga na frente de vocês, a casa ia afundar junto. Mas o que afunda a gente é fingir que não doeu ir embora.”`;
      }
      return `Mesmo diante do seu silêncio fechado, sua mãe pousa a mão quente por cima da sua e dos dedos da sua irmã entre os jornais abertos. “Você não precisa dar conta disso tudo ficando ${quietAdj} o tempo inteiro”, ela murmura baixo, os olhos marejados refletindo a luz fraca da janela. “Eu também sinto uma saudade que aperta o peito todo fim de tarde. Mesmo quando você não quer falar, a falta existe pra nós quatro na mesma sala.”`;
    },
    nextNodeId: 'a17_04d_ticket_and_kettle',
  },

  a17_04d_ticket_and_kettle: {
    id: 'a17_04d_ticket_and_kettle',
    sceneId: 'scene_100d_cap17_ticket_and_kettle',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Capítulo 17 · Início da Noite',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'sister', active: false },
    text: () =>
      'Quando a tarde cai de vez atrás da vidraça, vocês vão para a cozinha sob a luz morna do balcão. Sua mãe abre a torneira devagar e lava a poeira de papelão da caneca lascada com nuvens desbotadas entre as duas mãos, como se devolvesse um pedaço intacto de antes à casa nova, enquanto seu pai dobra as folhas de jornal já vazias ao lado da chaleira.\n\nNa beira da mesa, sua irmã estende para você o bilhete gasto do trem e a fotografia ensolarada da rua antiga. “Leva isso lá pra cima”, ela pede baixo, com o rosto ainda vermelho mas sem a dureza dos últimos dias. “Não deixa voltar pro fundo de uma caixa.”',
    nextNodeId: 'a17_04e_stairs_quiet',
  },

  a17_04e_stairs_quiet: {
    id: 'a17_04e_stairs_quiet',
    sceneId: 'scene_100e_cap17_stairs_quiet',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Escada',
    timeLabel: 'Capítulo 17 · Noite',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Corredor de Cima',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No caminho da escada até o seu quarto, o som baixo da chaleira sendo ligada na cozinha e as vozes calmas dos seus pais e da sua irmã lá embaixo sobem pelo corrimão de madeira. Pela primeira vez desde a chegada em Westbridge, a casa não parece um alojamento provisório esperando a próxima mala — parece apenas um lugar tentando aprender a carregar o que ficou para trás.',
    nextNodeId: 'a17_05_bedroom_relocation',
  },

  a17_05_bedroom_relocation: {
    id: 'a17_05_bedroom_relocation',
    sceneId: 'scene_101_cap17_bedroom_relocation',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Capítulo 17 · Início da Noite',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Subo para o quarto com a fotografia antiga e o bilhete amassado do trem na mão. O papel da passagem ainda mostra a data exata da mudança e o horário de partida na plataforma cinzenta — o minuto em que o quarto onde eu cresci deixou de ser meu enquanto o trem ganhava velocidade.\n\nParo diante da escrivaninha debaixo da luminária acesa. Tudo em Westbridge pareceu exigir que eu começasse do zero sem carregar peso nenhum; só agora sinto o tamanho exato do buraco que ficou no lugar da despedida que nunca aconteceu direito.',
    choices: CAP17_MEMORY_CHOICES,
  },

  a17_06_catharsis_room: {
    id: 'a17_06_catharsis_room',
    sceneId: 'scene_102_cap17_catharsis_room',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Capítulo 17 · Noite',
    period: 'evening',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const keptOpen = Boolean(state.flags.a17_guardou_lembranca);
      const placementLine = keptOpen
        ? 'Quando você apoia a fotografia antiga contra a base da luminária e deixa o bilhete do trem ali à vista, a garganta finalmente solta o nó que vinha apertando desde setembro.'
        : 'Mesmo depois de empurrar a fotografia e o bilhete para o fundo da gaveta, o peso guardado não desaparece — ele sobe de uma vez só pelo peito, quente e atrasado demais para segurar.';

      return `${placementLine} Você senta no chão encostado na beira da cama e chora sem pressa nem vergonha — não o pânico seco da madrugada, nem o vidro frio do College, mas a tristeza inteira e real por cada esquina, voz e manhã que ficou do outro lado dos trilhos.\n\nPela primeira vez em semanas, quando a respiração desacelera e as mãos param de tremer, o quarto não parece emprestado nem vazio. O silêncio aqui dentro tem o seu tamanho.`;
    },
    nextNodeId: 'a17_06b_mother_door_knock',
  },

  a17_06b_mother_door_knock: {
    id: 'a17_06b_mother_door_knock',
    sceneId: 'scene_102b_cap17_mother_door_knock',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Capítulo 17 · Noite',
    period: 'evening',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: (g: Gender) => {
      const childWord = g === 'fem' ? 'filha' : 'filho';
      return `Duas batidas leves soam na madeira da porta antes que sua mãe entre devagar trazendo nas duas mãos a caneca azul lascada, agora limpa e fumegando chá quente. Ela não faz comentário algum sobre os seus olhos inchados — apenas pousa a caneca na beira da escrivaninha e afasta o cabelo da sua testa com a palma morna.\n\n“Tomei emprestada a tua caneca da sorte de antigamente”, ela sussurra com ternura cansada. “Fica no teu tempo aqui em cima, ${childWord}. Quando quiser descer, a gente tá na sala.”`;
    },
    nextNodeId: 'a17_grief_call_mother',
  },

  a17_grief_call_mother: {
    id: 'a17_grief_call_mother',
    sceneId: 'scene_102c_cap17_grief_call_mother',
    background: 'bg_kitchen_grief_night.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Capítulo 17 · Noite, 22:35',
    period: 'evening',
    atmosphere: 'quiet-offscreen',
    audioCue: 'dread',
    flagToSet: 'grief_vo_helena',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: () =>
      'Mais tarde, quando a casa já parecia quieta debaixo da garoa, o toque agudo do telefone lá de baixo corta o corredor antes do terceiro sinal. Quando você desce e encontra a cozinha iluminada só pela luz fraca do exaustor, sua mãe está encostada no balcão escuro com o aparelho apertado contra o ouvido e o rosto branco.\n\nEla desliga devagar e precisa apoiar as duas mãos na pia para não ceder o peso. “Era da nossa cidade antiga...”, ela sussurra com a voz partida pela metade. “A Vó Helena partiu em paz durante o sono agora à noite, lá no hospital. Foi tranquilo... sem dor.”',
    nextNodeId: 'a17_grief_kitchen_silence',
  },

  a17_grief_kitchen_silence: {
    id: 'a17_grief_kitchen_silence',
    sceneId: 'scene_102d_cap17_grief_kitchen_silence',
    background: 'bg_kitchen_grief_night.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Capítulo 17 · Noite',
    period: 'evening',
    atmosphere: 'quiet-offscreen',
    flagToSet: 'grief_vo_helena',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Cozinha',
    leftChar: { id: 'father', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      'Por alguns segundos ninguém encontra ar dentro da cozinha. Sua irmã afunda na cadeira da mesa e chora aberto, escondendo o rosto nas mangas ao lembrar da avó que guardava cada foto da infância de vocês dentro dos álbuns de capa gasta.\n\nPerto da janela escura, seu pai permanece imóvel segurando uma caneca já fria entre as duas mãos em silêncio absoluto — como se a notícia tivesse arrancado o último pedaço da casa antiga antes mesmo de vocês aprenderem a morar nesta.',
    nextNodeId: 'a17_grief_choice',
  },

  a17_grief_choice: {
    id: 'a17_grief_choice',
    sceneId: 'scene_102e_cap17_grief_choice',
    background: 'bg_kitchen_grief_night.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Capítulo 17 · Noite',
    period: 'evening',
    atmosphere: 'quiet-offscreen',
    flagToSet: 'grief_vo_helena',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'mother', active: false },
    text: () =>
      'A chaleira desligada estala uma vez no silêncio da pia. O quarto de cima onde você chorou há pouco parece pequeno diante da perda real parada no meio da cozinha — e pela primeira vez a dor inteira está ali às claras entre vocês quatro.',
    choices: CAP17_GRIEF_CHOICES,
  },

  a17_07_after_box_end: {
    id: 'a17_07_after_box_end',
    sceneId: 'scene_103_cap17_end',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Capítulo 17 · Fim da Noite',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'sister', active: false },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const broken = isPartnerBrokenUp(state);
      const phoneHint = broken
        ? `Só quando pego o celular em cima do braço do sofá vejo uma notificação curta de ${partnerName} na tela bloqueada — uma mensagem hesitante perguntando se podemos conversar cinco minutos amanhã antes da segunda aula.`
        : `Em cima do braço do sofá, o celular vibra uma única vez com o nome de ${partnerName} na tela: “amanhã cedo não some de mim no corredor, tá? preciso te olhar de perto antes das aulas”.`;

      return `Quando passamos para a sala com os olhos ainda ardendo, a última caixa finalmente está desmontada e dobrada junto à parede. Minha irmã deixa duas canecas quentes perto do aquecedor; meu pai encosta o quadro na altura do prego no gesso como quem mede o lugar onde ele vai ficar amanhã — ainda sem saber como guardar também a falta da Vó Helena.\n\nO luto não fechou — mas agora ele é meu, não um ruído escondido debaixo da pele. ${phoneHint}`;
    },
    endOfChapter: 17,
  },

  // =========================================================================
  // CAPÍTULO 18 — DUAS VOZES NA MESMA SALA
  // =========================================================================
  a18_01_hijack_corridor: {
    id: 'a18_01_hijack_corridor',
    sceneId: 'scene_104_cap18_hijack_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Capítulo 18 · Manhã, 08:47',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando cruzo as portas do Westbridge College nesta manhã, o relógio acima do corredor voltou a mexer os ponteiros normalmente — 08:47, passos apressados no piso, vozes de verdade misturadas ao som de armários batendo.\n\nMesmo assim, antes de eu alcançar a saída lateral, um peso frio sobe pela nuca e fecha o espaço atrás da minha garganta. Não é o corredor que está travado hoje: há uma segunda voz alinhando respostas secas na minha própria boca antes mesmo de alguém chamar o meu nome.',
    nextNodeId: 'a18_01b_high_street_rehearsal',
  },

  a18_01b_high_street_rehearsal: {
    id: 'a18_01b_high_street_rehearsal',
    sceneId: 'scene_104b_cap18_high_street_rehearsal',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Trajeto da Manhã',
    timeLabel: 'Capítulo 18 · 08:38',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O cerco não começou agora no College — ele já vinha andando comigo dez minutos atrás pela High Street molhada. Entre o ponto de ônibus e a vitrine acesa do Corner Coffee, cada passo no meio-fio parecia dividido em dois trilhos.\n\nEnquanto metade da cabeça ainda guardava o calor da caneca de ontem à noite, a outra metade já ensaiava respostas curtas e duras para afastar qualquer pessoa que olhasse para o meu rosto antes do portão.',
    nextNodeId: 'a18_01c_corridor_siege',
  },

  a18_01c_corridor_siege: {
    id: 'a18_01c_corridor_siege',
    sceneId: 'scene_104c_cap18_corridor_siege',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Westbridge Sixth Form College · Biblioteca',
    timeLabel: 'Capítulo 18 · 08:49',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: () =>
      'Você até tentou fugir do barulho entrando neste canto quieto da biblioteca antes do sinal, mas silêncio fechado só me dá mais espaço. Fecha a cara antes de sair para o bloco B e antes que alguém leia o que sobrou da noite passada nos seus olhos. Se cruzarem contigo perto dos armários, não deixa ninguém puxar conversa de cinco minutos. Responde seco, vira as costas e segue para a sala. Ninguém suporta ficar perto quando você mostra o quanto está rachando por dentro.',
    nextNodeId: 'a18_02_corridor_intercept',
  },

  a18_02_corridor_intercept: {
    id: 'a18_02_corridor_intercept',
    sceneId: 'scene_105_cap18_corridor_intercept',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Bloco B',
    timeLabel: 'Capítulo 18 · 08:50',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const broken = isPartnerBrokenUp(state);
      const paleAdj = g === 'fem' ? 'pálida' : 'pálido';

      if (broken) {
        if (partner === 'olivia') {
          return `Olivia para a dois passos da sua frente perto da porta lateral, mantendo as mãos nos bolsos do casaco com um cuidado tenso de quem sabe que o chão entre vocês dois ainda está rachado. Mesmo depois do término, o olhar dela lê o seu rosto ${paleAdj} em um segundo. “Ei... eu sei que a gente não tá mais junto e prometi não ficar te cercando”, ela diz baixo, com a voz falhando de leve. “Mas olha pra tua cara hoje. Vem ali no Corner Coffee cinco minutos antes da aula. Só pra eu saber que você ainda tá aqui.”`;
        }
        if (partner === 'maya') {
          return `Maya intercepta você perto do fim do corredor sem tocar no seu braço — respeitando a distância do término, ainda que o olhar dela venha direto e preocupado demais para fingir indiferença. “Eu sei que tudo entre a gente quebrou feio”, ela fala baixo, apertando o caderno contra o casaco. “Não tô pedindo pra voltar nada aqui no meio do corredor. Só não vou fingir que não tô vendo você sumir por dentro. Vem pro Corner Coffee cinco minutos comigo.”`;
        }
        if (partner === 'ethan') {
          return `Ethan encosta perto da saída lateral e tira o boné devagar entre os dedos, com uma seriedade cansada que ainda guarda o peso do que acabou entre vocês dois. “Olha, eu jurei pra mim mesmo que não ia correr atrás depois do jeito que fechou”, ele admite baixo, sem desviar o olhar do seu rosto ${paleAdj}. “Mas ontem você parecia um fantasma no pátio e hoje tá pior. Cinco minutos no Corner Coffee, sem cobrança. Só vem falar comigo fora desse corredor.”`;
        }
        return `Lucas diminui o passo ao cruzar com você perto dos armários e para a meio metro de distância, com os dedos apertando a alça da mochila como quem tenta medir se ainda pode se aproximar depois do término. “Eu sei que a gente encerrou o que tinha”, ele diz baixo, a voz doída mas firme. “Mas eu conheço esse teu olhar fechado demais pra simplesmente passar reto. Atravessa a rua comigo pro Corner Coffee por cinco minutos. Por favor.”`;
      }

      if (partner === 'olivia') {
        return `Olivia alcança você perto da porta lateral e segura a manga do seu casaco com cuidado firme antes que o sinal toque, analisando suas olheiras sem pressa. “Ei... eu vi tua cara de longe e não vou deixar você entrar na aula assim”, ela murmura perto, os olhos atentos nos seus. “Vamos atravessar ali pro Corner Coffee cinco minutos antes da segunda aula. Quero ouvir tua voz de verdade, fora desse barulho.”`;
      }
      if (partner === 'maya') {
        return `Maya fecha o caderno debaixo do braço e para bem diante de você na saída do bloco B, sem aceitar desvio nenhum. “Nem inventa de dizer que dormiu tarde de novo”, ela diz baixo, tocando de leve o seu punho frio com os dedos mornos. “Bora sair desse corredor cinco minutos e sentar no Corner Coffee antes da aula. Você tá segurando coisa demais hoje.”`;
      }
      if (partner === 'ethan') {
        return `Ethan aparece ao lado da porta dupla e apoia a mão firme no seu ombro, largando qualquer piada no mesmo segundo em que vê sua expressão travada. “Ei, respira comigo. Você tá branco igual papel desde que entrou pelo portão”, ele fala baixo e sério. “Esquece a chamada da primeira aula — vamos atravessar pro Corner Coffee cinco minutos que eu pago um chá quente pra você.”`;
      }
      return `Lucas encontra você perto da saída lateral e segura devagar a sua mão gelada antes de soltar só o bastante para não chamar atenção do corredor cheio. “Eu te esperei desde as oito e meia”, ele diz baixo, com calma urgente nos olhos. “Vem atravessar a rua comigo até o Corner Coffee por cinco minutos. Quero saber como você tá de verdade depois de ontem.”`;
    },
    choices: CAP18_INVITE_CHOICES,
  },

  a18_03a_walk_coffee: {
    id: 'a18_03a_walk_coffee',
    sceneId: 'scene_106a_cap18_walk_coffee',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 08:56',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const broken = isPartnerBrokenUp(state);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const toneNote = broken
        ? `Vocês atravessam a esquina quase sem trocar palavra, dividindo o mesmo guarda-chuva estreito com um cuidado dolorido até empurrar a porta do Corner Coffee. Lá dentro, ${partnerName} escolhe a mesa menor do fundo, longe do balcão.`
        : `Vocês atravessam a High Street juntos sob a garoa mansa e entram pelo sininho quente da porta do Corner Coffee. ${partnerName} puxa duas cadeiras na mesa do fundo perto do vidro embaçado e pede duas bebidas quentes sem te largar ${aloneAdj} no silêncio.`;
      return `${toneNote} Enquanto o vapor começa a subir entre vocês, o aperto frio volta a se enrolar na sua garganta como arame apertado.`;
    },
    nextNodeId: 'a18_03c_coffee_counter_wait',
  },

  a18_03b_pulled_coffee: {
    id: 'a18_03b_pulled_coffee',
    sceneId: 'scene_106b_cap18_pulled_coffee',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 08:56',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const broken = isPartnerBrokenUp(state);
      return broken
        ? `Mesmo depois da sua resposta seca no corredor, você sai pela porta lateral sem rumo certo e acaba entrando no Corner Coffee só para fugir da chuva fina na esquina. Dois minutos depois, o sininho da porta toca de novo: ${partnerName} entrou atrás de você, parou diante da mesa com o maxilar travado e puxou a cadeira da frente sem pedir permissão. “Não fecha a cara desse jeito comigo de novo. Só me escuta cinco minutos.”`
        : `Você tenta cortar o assunto e sai pela porta lateral até a esquina para respirar fora do College, mas a garoa empurra seus passos direto para dentro do Corner Coffee. O sininho da porta toca logo atrás: ${partnerName} seguiu até a mesa do fundo com expressão séria e sentou à sua frente, recusando o muro que você tentou levantar no corredor.`;
    },
    nextNodeId: 'a18_03c_coffee_counter_wait',
  },

  a18_03c_coffee_counter_wait: {
    id: 'a18_03c_coffee_counter_wait',
    sceneId: 'scene_106c_cap18_coffee_counter_wait',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 08:59',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'arthur',
    speakerDisplay: () => 'Arthur',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'arthur', active: true },
    text: () =>
      'Atrás do balcão, Arthur passa o pano limpo pelo metal quente da máquina de espresso, observando em silêncio suas mãos dobrando o guardanapo com força perto da vitrine molhada. Antes que o seu par atravesse o salão até a mesa do fundo, ele apoia os dedos na borda da madeira por um instante e fala baixo, sem invadir espaço: “Respira um segundo antes de responder qualquer coisa. O chão aqui dentro ainda é firme.”',
    nextNodeId: 'a18_04_coffee_booth',
  },

  a18_04_coffee_booth: {
    id: 'a18_04_coffee_booth',
    sceneId: 'scene_107_cap18_coffee_booth',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 09:02',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Mesa do Fundo',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const broken = isPartnerBrokenUp(state);
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';
      const wholeAdj = g === 'fem' ? 'inteira' : 'inteiro';

      if (broken) {
        return `${partnerName} apoia os cotovelos na madeira da mesa, mantendo distância entre as mãos como quem ainda lembra exatamente onde a confiança quebrou entre vocês dois. Mesmo assim, não desvia o olhar quando vê você olhando para a própria xícara sem conseguir responder.\n\n“Eu conheço o teu jeito ${quietAdj} e conheço o jeito como você me cortou quando tudo desandou”, ${partnerName} fala baixo acima do chiado distante da máquina de café. “São duas pessoas diferentes falando pela mesma boca. Me diz agora, antes de eu levantar dessa mesa: com quem eu tô falando neste minuto?”`;
      }

      return `${partnerName} aproxima a xícara morna dos seus dedos na mesa de madeira e sustenta seus olhos com uma mistura de medo e teimosia calma, percebendo que você está travando para formar uma única frase.\n\n“Eu noto toda vez que você fica assim”, ${partnerName} diz muito baixo para não competir com o som da rua lá fora. “Tem horas que você olha pra mim e tá aqui ${wholeAdj}... e tem horas que parece que outra voz toma a tua frente e responde por você pra me manter longe. Não deixa ela responder por você agora. Fala comigo.”`;
    },
    hotspots: CAP18_COFFEE_HOTSPOTS,
    nextNodeId: 'a18_04b_booth_crossfire',
  },

  a18_04b_booth_crossfire: {
    id: 'a18_04b_booth_crossfire',
    sceneId: 'scene_107b_cap18_booth_crossfire',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 09:03',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const weakAdj = g === 'fem' ? 'fraca' : 'fraco';
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      return `Se abrir a boca pra falar da caixa, da foto ou do medo de ontem à noite, vai parecer ${weakAdj} no meio da mesa — e amanhã no corredor do College tudo isso vira pena na boca dos outros. Corta agora enquanto ainda dá tempo. Diz que está sem paciência, empurra a cadeira e acaba com essa conversa antes que ${partnerName} veja o resto.`;
    },
    nextNodeId: 'a18_05_two_voices_hijack',
  },

  a18_05_two_voices_hijack: {
    id: 'a18_05_two_voices_hijack',
    sceneId: 'scene_108_cap18_two_voices_hijack',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 09:04',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const broken = isPartnerBrokenUp(state);
      const relationHint = broken
        ? `Você já quebrou o que tinha com ${partnerName} uma vez — o que acha que vai sobrar se abrir essa porta agora?`
        : `${partnerName} vai olhar para a tua cara e finalmente ver o tamanho do estrago que você esconde.`;
      return `No instante em que você puxa ar para responder, o som do café afunda para longe como água fechando sobre os ouvidos. A língua cola no céu da boca; as palavras reais tremem e recuam enquanto a frase fria já sobe pronta até os seus dentes.\n\n“${relationHint} Abaixa os olhos. Se abrir a boca agora, só vai sair o que eu escrevi.”`;
    },
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'a18_ceder_ruido',
      whisper:
        'Não responde. Se você abrir a boca agora, só vai sair o que eu escrevi.',
    },
    choices: CAP18_HIJACK_CHOICES,
  },

  a18_06a_broke_static: {
    id: 'a18_06a_broke_static',
    sceneId: 'scene_109a_cap18_broke_static',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 09:07',
    period: 'school',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Mesa do Fundo',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const broken = isPartnerBrokenUp(state);
      const trappedAdj = g === 'fem' ? 'presa' : 'preso';
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const wholeAdj = g === 'fem' ? 'inteira' : 'inteiro';

      const ownVoiceLead =
        'Sua garganta arde como se você estivesse puxando ar através de metal frio, mas a frase sai torta, trêmula — e inteiramente sua. Você admite que ontem abriu a última caixa da mudança, que hoje quase deixou outra voz expulsar todo mundo de perto, e que tem passado dias inteiros tentando não desaparecer dentro da própria cabeça.';

      if (broken) {
        if (partner === 'olivia') {
          return `${ownVoiceLead}\n\nOlivia solta o ar devagar, e os olhos dela ficam marejados no mesmo segundo — não de pena, mas de alívio doído por ouvir a sua voz real depois de tanto silêncio duro. Ela encosta a ponta dos dedos na borda da sua xícara sem forçar um toque maior. “Mesmo depois de tudo o que quebrou entre nós... eu precisava saber que era com você que eu tava falando”, ela murmura baixo. “Não some outra vez.”`;
        }
        if (partner === 'maya') {
          return `${ownVoiceLead}\n\nMaya pisca forte, abaixando os ombros tensos pela primeira vez desde que sentou à sua frente. Há mágoa antiga no olhar dela, mas também uma clareza limpa quando ela assente devagar. “Obrigada por não deixar essa coisa falar no teu lugar hoje”, ela responde baixo. “A gente não apaga o que aconteceu... mas eu ainda quero você ${wholeAdj} aqui fora, tá?”`;
        }
        if (partner === 'ethan') {
          return `${ownVoiceLead}\n\nEthan fica imóvel por dois segundos, olhando fundo nos seus olhos como quem finalmente reconhece a pessoa por trás da armadura fria. Ele passa a mão pelo rosto e solta um suspiro pesado, sem raiva nenhuma sobrando na voz. “Valeu por lutar pra dizer isso. Mesmo depois de a gente ter errado feio, eu não queria ver você ${trappedAdj} ${aloneAdj} nessa sala.”`;
        }
        return `${ownVoiceLead}\n\nLucas respira fundo, e a tensão nos ombros dele cede devagar enquanto ele escuta cada palavra trêmula sua até o final. “Era essa voz que eu vim procurar aqui”, ele diz baixo, sincero mesmo através da dor do que terminou. “Você ainda tá aí. Não deixa o ruído te convencer do contrário.”`;
      }

      if (partner === 'olivia') {
        return `${ownVoiceLead}\n\nOlivia não espera você terminar a última sílaba — ela estende as duas mãos por cima da mesa e segura os seus dedos gelados com força firme e quente contra o frio da manhã. “Pronto... eu tô ouvindo você”, ela murmura, olhando firme nos seus olhos até a estática recuar. “As duas vozes não mandam aqui quando você fala comigo. Eu não vou soltar você.”`;
      }
      if (partner === 'maya') {
        return `${ownVoiceLead}\n\nMaya desliza a mão firme sobre a madeira da mesa até fechar os dedos nos seus, segurando o olhar direto sem nenhum susto. “É isso. É com você que eu tô falando agora”, ela afirma baixo, com uma firmeza rara que ancora a mesa inteira. “Pode tremer, pode demorar pra falar — eu espero o tempo que precisar, só não me entrega essa voz de mentira.”`;
      }
      if (partner === 'ethan') {
        return `${ownVoiceLead}\n\nEthan inclina o corpo para frente e segura o seu punho firme por cima da mesa, os olhos atentos segurando você no mesmo lugar até a respiração estabilizar. “Boa. Fica aqui comigo”, ele diz baixo e sério, sem soltar seu braço. “Quando essa coisa tentar escrever frase na tua boca, olha pra minha cara antes. A gente quebra isso junto.”`;
      }
      return `${ownVoiceLead}\n\nLucas entrelaça os dedos firmes nos seus entre as duas xícaras mornas, trazendo a sua mão para perto até o tremor nos seus ombros diminuir. “Eu sabia que você tava aí atrás”, ele murmura baixo, calmo e inteiro. “Não importa o quanto fique difícil — você venceu o silêncio agora.”`;
    },
    nextNodeId: 'a18_06c_aftermath_breath',
  },

  a18_06b_ceded_noise: {
    id: 'a18_06b_ceded_noise',
    sceneId: 'scene_109b_cap18_ceded_noise',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 09:07',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Mesa do Fundo',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolvePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const broken = isPartnerBrokenUp(state);

      if (broken) {
        return `A frase sai seca e uniforme da sua boca, quase sem ritmo humano — exatamente do jeito que a voz dentro da cabeça ensaiou. Do outro lado da mesa, ${partnerName} recua as costas contra a cadeira como se tivesse levado um corte frio no meio do peito.\n\n“Certo...”, ${partnerName} murmura quase sem voz, levantando devagar e pegando o casaco sem olhar para a xícara intocada. “Eu achei que ainda sobrasse alguma coisa tua pra conversar cinco minutos. Me enganei.” A porta do café bate com um tilintar agudo, deixando apenas o gosto metálico de ter assistido outra pessoa falar com a sua boca.`;
      }

      if (partner === 'olivia') {
        return `As palavras saem planas e cortantes antes que você consiga segurar os lábios. Olivia congela com a xícara a meio caminho da mesa, os olhos escurecendo de dor e alarme ao ouvir o tom irreconhecível da sua voz. “Isso não foi você... foi?”, ela pergunta baixo, recuando devagar enquanto o medo aparece no rosto dela. “Eu não sei como te alcançar se você fechar a porta desse jeito na minha cara.” Ela deixa a xícara intacta e sai na chuva antes que você consiga pedir desculpa.`;
      }
      if (partner === 'maya') {
        return `A frase fria cai seca sobre a mesa de madeira. Maya não grita — ela apenas fecha o caderno num golpe curto, os olhos queimando de decepção e susto por ver a parede subir outra vez diante dela. “Beleza. Se você prefere deixar isso falar no teu lugar, eu não vou ficar aqui ouvindo”, ela diz baixo, levantando rápido. O sininho da porta toca frio atrás dela.`;
      }
      if (partner === 'ethan') {
        return `A resposta pronta escapa da sua garganta sem o menor tremor seu. Ethan fica quieto por três segundos inteiros, o maxilar travando enquanto a decepção limpa apaga qualquer calor do rosto dele. “Caramba... você realmente deixou isso ganhar dessa vez”, ele murmura baixo, empurrando a cadeira para trás. Ele sai pelo vidro molhado sem olhar para a mesa.`;
      }
      return `A frase sai gelada e exata demais, fazendo Lucas soltar o ar num corte seco de dor. Ele olha bem para os seus olhos parados e balança a cabeça devagar antes de se levantar da mesa. “Eu vim tentando te puxar de volta... mas não posso brigar contra alguém que me empurra pra fora da sala”, ele diz baixo, saindo pelo sininho frio da porta.`;
    },
    nextNodeId: 'a18_06c_aftermath_breath',
  },

  a18_06c_aftermath_breath: {
    id: 'a18_06c_aftermath_breath',
    sceneId: 'scene_109c_cap18_aftermath_breath',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 09:10',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Janela da Esquina',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const brokeStatic = Boolean(state.flags.a18_atravessou_ruido);
      if (brokeStatic) {
        return 'Aos poucos, o barulho comum do Corner Coffee volta a ocupar o espaço inteiro: o chiado do leite vaporizado, o tilintar distante de uma colher no pires, os pneus molhados passando lá fora na High Street. O aperto na sua garganta ainda arranha, mas pela primeira vez o quarto da sua cabeça não é o único lugar habitado.';
      }
      return 'A cadeira à sua frente fica vazia, torta a poucos centímetros da mesa de madeira. Pela vitrine molhada, o trânsito da High Street corre normal sob a garoa enquanto o sininho da porta para de balançar. A sua própria mão continua pousada sobre o guardanapo amassado, fria demais para quem acabou de ganhar o silêncio que supostamente queria.';
    },
    nextNodeId: 'a18_06d_two_voices_reckoning',
  },

  a18_06d_two_voices_reckoning: {
    id: 'a18_06d_two_voices_reckoning',
    sceneId: 'scene_109d_cap18_two_voices_reckoning',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Capítulo 18 · 09:12',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const brokeStatic = Boolean(state.flags.a18_atravessou_ruido);
      const satisfiedAdj = g === 'fem' ? 'satisfeita' : 'satisfeito';
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      if (brokeStatic) {
        return `Ficou ${satisfiedAdj} achando que me calou por cinco minutos? Eu não fui embora daqui. Só recuei pro fundo da sala até o próximo corredor onde você cansar de segurar o próprio peso.`;
      }
      return `Viu como foi rápido? Bastou você soltar a língua meio segundo e a sala inteira obedeceu. Fica ${quietAdj} aí na mesa, toma o resto desse café frio ${aloneAdj} — da próxima vez nem vai precisar fazer força para me deixar falar.`;
    },
    nextNodeId: 'a18_07_coffee_silence_end',
  },

  a18_07_coffee_silence_end: {
    id: 'a18_07_coffee_silence_end',
    sceneId: 'scene_110_cap18_end',
    background: 'bg_library_westbridge.png',
    locationLabel: 'Westbridge Sixth Form College · Biblioteca',
    timeLabel: 'Capítulo 18 · 09:20',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const brokeStatic = Boolean(state.flags.a18_atravessou_ruido);
      const partnerName = PARTNER_LABELS[resolvePartner(state)].bare;
      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (brokeStatic) {
        return `Saio do Corner Coffee e entro na biblioteca quase vazia do College antes do próximo sinal, sentando perto da janela alta onde a chuva escorre pelo vidro. Fico ali alguns instantes sentindo o gosto real do ar quente voltar aos pulmões depois de ter enfrentado ${partnerName} com a minha própria voz. A outra voz não desapareceu — continua encolhida entre as estantes silenciosas da minha cabeça — mas pela primeira vez desde que o relógio parou em 04:02 ela não conseguiu escrever o final da conversa.`;
      }

      return `Depois que a silhueta de ${partnerName} sumiu na calçada molhada, voltei em silêncio para a biblioteca vazia do College e fiquei ${seatedAdj} ${aloneAdj} numa mesa afastada, ouvindo só a chuva riscar os vidros altos. A pior parte não é a solidão da sala quieta — é saber exatamente que a voz dentro de mim acabou de testar a minha garganta no meio do dia, e descobriu o quanto é fácil tomar a sala inteira quando eu não respondo.`;
    },
    endOfChapter: 18,
  },
};
