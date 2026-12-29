import type { ChoiceOption, GameState, Gender, HotspotItem, StoryNode } from '../types';
import { resolveAct4Partner, type Act4Partner } from './act4';

export const ACT5_START_NODE_ID = 'a5_01_monday_clock';

const PARTNER_LABELS: Record<Act4Partner, { bare: string; withArticle: string }> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas' },
};

const CORRIDOR_CAP5_HOTSPOTS: HotspotItem[] = [
  {
    id: 'relogio_cap5',
    label: 'Relógio do corredor',
    xPercent: 48,
    yPercent: 24,
    flagToSet: 'inspected_relogio_cap5',
    description: () =>
      'Você levanta os olhos para o mostrador redondo preso acima das portas duplas. Por dois segundos inteiros o tique-taque desaparece por completo, e o corredor comprido inteiro parece mergulhar num silêncio espesso e oco igual ao do sonho — até o sinal distante do bloco vizinho cortar o ar e devolver o barulho dos passos.',
  },
  {
    id: 'armario_cap5',
    label: 'Seu armário',
    xPercent: 74,
    yPercent: 54,
    flagToSet: 'inspected_armario_cap5',
    description: () =>
      'Você gira o segredo do cadeado que estava fechado desde sexta-feira e puxa a porta metálica. Em cima da pilha de livros, há um pedaço rasgado de folha pautada escrito com a sua própria letra inclinada: “não conta pra ninguém o que você viu no corredor”.',
  },
];

const TRUST_CHOICES: ChoiceOption[] = [
  {
    id: 'a5_tell_truth',
    text: () =>
      '“Aconteceu uma coisa estranha no fim de semana... coisas que eu não lembro de ter feito. Acho que preciso contar pra alguém antes de enlouquecer.”',
    nextNodeId: 'a5_05a_told_truth',
    flagToSet: 'a5_confiou_parceiro',
    auraDelta: { isolation: -4, disconnection: -3 },
    decisionId: 'dec_a5_confianca',
    auditNote:
      'Você rompeu o aviso do bilhete no armário e escolheu confiar o que vem acontecendo a alguém real.',
  },
  {
    id: 'a5_hide_truth',
    text: () =>
      '“Não foi nada, sério. Só dormi mal por causa da chuva. Vamos entrar antes que o sinal bata.”',
    nextNodeId: 'a5_05b_hid_truth',
    flagToSet: 'a5_escondeu_tudo',
    isNegativeOption: true,
    auraDelta: { isolation: 5, selfNegation: 4, disconnection: 4 },
    decisionId: 'dec_a5_confianca',
    auditNote:
      'Você obedeceu ao impulso de calar tudo no pátio e manteve o que aconteceu guardado só para si.',
  },
];

const PARTNER_FOLLOWUP_CHOICES: ChoiceOption[] = [
  {
    id: 'a5_accept_company',
    text: (g: Gender) =>
      `“Aceito... hoje eu realmente não queria voltar pra casa ${
        g === 'fem' ? 'sozinha' : 'sozinho'
      } olhando pro relógio o tempo todo.”`,
    nextNodeId: 'a5_05a3_walk_together',
    flagToSet: 'a5_voltou_acompanhado',
    auraDelta: { isolation: -3, disconnection: -2 },
    decisionId: 'dec_a5_volta',
    auditNote: 'Você aceitou a companhia na volta das aulas em vez de enfrentar a rua quieta por conta própria.',
  },
  {
    id: 'a5_go_solo',
    text: () =>
      '“Valeu mesmo por não achar que eu tô exagerando. Não precisa mudar tua rota — só me manda mensagem mais tarde pra eu não ficar preso no silêncio.”',
    nextNodeId: 'a5_05a4_promise_text',
    flagToSet: 'a5_voltou_sozinho',
    auraDelta: { isolation: -1 },
    decisionId: 'dec_a5_volta',
    auditNote: 'Você pediu para manter contato por mensagem à noite, guardando o apoio sem depender de companhia até a porta.',
  },
];

export const ACT5_NODES: Record<string, StoryNode> = {
  a5_01_monday_clock: {
    id: 'a5_01_monday_clock',
    sceneId: 'scene_29_monday_clock',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Segunda, 07:12',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const wokenAdj = g === 'fem' ? 'acordada' : 'acordado';
      return `Abro os olhos já ${wokenAdj} antes de qualquer som cortar o quarto, com a testa pesada e o lençol torcido nos tornozelos como se tivesse caminhado a noite inteira sem sair do colchão. Pego o celular na cabeceira estranhando o silêncio da casa às sete e doze — e o visor mostra que o alarme das sete não falhou: ele foi desligado manualmente às 04:02. Exatamente o mesmo minuto cravado na nota fantasma de sábado. Sento na beira da cama sentindo os dedos frios e me visto rápido para descer.`;
    },
    nextNodeId: 'a5_01a_0402_bed_edge',
  },

  a5_01a_0402_bed_edge: {
    id: 'a5_01a_0402_bed_edge',
    sceneId: 'scene_29_monday_clock',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Segunda, 07:14',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';
      return `Continuo ${seatedAdj} na beira do colchão segurando o aparelho gelado entre as mãos, tentando puxar qualquer imagem solta das 04:02 — o som de um dedo deslizando no vidro, o clarão branco da tela no escuro, o estalo do piso perto da porta. Não vem nada. Mas a sola das minhas meias está úmida de orvalho ou condensação perto do calcanhar, e uma marca apagada de palma ainda mancha o lado de dentro da vidraça fria, como se eu tivesse ficado ${awakeAdj} ali em pé na madrugada inteira esperando alguma coisa do lado de fora passar.`;
    },
    nextNodeId: 'a5_01a2_dawn_window',
  },

  a5_01a2_dawn_window: {
    id: 'a5_01a2_dawn_window',
    sceneId: 'scene_29_monday_clock',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Segunda, 07:18',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Seu Quarto · Amanhecer',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando você puxa a borda da cortina, a aurora cinza de segunda-feira entra devagar pelo vidro embaçado e acende apenas as quinas dos móveis. Lá fora, os telhados de ardósia estão imóveis debaixo de uma névoa baixa que apaga o fim da rua. O aquecedor do quarto dá dois estalos metálicos secos e para outra vez; você veste o casaco depressa sobre a camisa amassada e abre a porta antes que o silêncio do andar de cima ganhe peso.',
    nextNodeId: 'a5_01b_living_room_nail',
  },

  a5_01b_living_room_nail: {
    id: 'a5_01b_living_room_nail',
    sceneId: 'scene_29b_living_room_nail',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Segunda, 07:22',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando você chega ao último degrau da escada, para antes mesmo de entrar na cozinha. A sala ainda está na penumbra cinza da manhã chuvosa, e o quadro que ontem à noite estava pendurado na parede principal voltou para cima da caixa — encostado com cuidado na parede, vidro intacto, exatamente na mesma posição dos primeiros dias em Westbridge. Acima dele, no meio do papel claro da parede, o prego torto continua cravado fundo no gesso, cercado por um anel fino de pó branco que ninguém varreu.',
    nextNodeId: 'a5_01c_kitchen_kettle_tension',
  },

  a5_01c_kitchen_kettle_tension: {
    id: 'a5_01c_kitchen_kettle_tension',
    sceneId: 'scene_29b_living_room_nail',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Cozinha e Sala',
    timeLabel: 'Semana 5 · Segunda, 07:28',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: (g: Gender) => {
      const term = g === 'fem' ? 'filha' : 'meu bem';
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      return `Na cozinha, sua mãe já está de pé diante da bancada passando manteiga numa fatia de pão com cuidado exagerado demais para uma segunda de manhã. Quando percebe você ${stoppedAdj} na soleira, ela olha primeiro para o relógio do fogão, depois para as suas olheiras, e só então força um sorriso curto — evitando olhar para a sala logo atrás de você. “Bom dia, ${term}. Passou chá pra você... dormiu alguma coisa hoje ou o vento não deixou?”`;
    },
    nextNodeId: 'a5_01d_father_plaster_silence',
  },

  a5_01d_father_plaster_silence: {
    id: 'a5_01d_father_plaster_silence',
    sceneId: 'scene_29b_living_room_nail',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Segunda, 07:34',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'father', active: true },
    text: () =>
      'Seu pai dobra o jornal ao meio com uma precisão seca perto da ponta da mesa. Os olhos dele escorregam por um segundo para o prego nu na parede branca e descem de volta para a moldura intacta encostada na caixa, mas nenhuma palavra sobre sábado à noite sai da boca dele. “O ônibus das oito costuma atrasar quando chove assim”, diz em voz baixa e medida, pegando a pasta junto da cadeira. “Se agasalha direito antes de sair.” Você engole o gole quente de chá que mal desce pela garganta, puxa a mochila e fecha a porta da rua atrás de si.',
    nextNodeId: 'a5_02_corridor_echo',
  },

  a5_02_corridor_echo: {
    id: 'a5_02_corridor_echo',
    sceneId: 'scene_30_corridor_echo',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Segunda, 08:48',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Bloco B',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'A manhã de segunda-feira no Westbridge Sixth Form College cheira a lã molhada e café barato das máquinas do hall, mas o cansaço nos seus olhos estica as paredes claras do corredor até o fundo parecer longe demais para alcançar andando. Mochilas passam roçando nos seus ombros, vozes sobem e descem, e mesmo assim tudo lembra o corredor do sonho — só que desta vez você está de olhos abertos.',
    hotspots: CORRIDOR_CAP5_HOTSPOTS,
    nextNodeId: 'a5_02b_stairwell_threshold',
  },

  a5_02b_stairwell_threshold: {
    id: 'a5_02b_stairwell_threshold',
    sceneId: 'scene_30_corridor_echo',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor do Bloco B',
    timeLabel: 'Semana 5 · Segunda, 08:56',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Caminho até o fim do corredor com a folha dobrada do armário apertada dentro do bolso do casaco, sentindo o papel seco riscar a palma a cada passo. A lâmpada fluorescente perto das portas duplas zumbe exatamente na mesma frequência grave do aquecedor do meu quarto às sete da manhã. Empurro a barra metálica da saída para o pátio buscando ar frio — e, no vidro escuro da porta antes de abrir, meu próprio rosto parece piscar um instante depois de mim.',
    nextNodeId: 'a5_03_partner_check',
  },

  a5_03_partner_check: {
    id: 'a5_03_partner_check',
    sceneId: 'scene_31_partner_check',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Segunda, 09:04',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const sabotaged = Boolean(state.flags.romance_act4_sabotaged);
      const lostAdj = g === 'fem' ? 'perdida' : 'perdido';
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';

      if (dating) {
        if (partner === 'olivia') {
          return 'No pátio cinza antes da primeira aula, Olivia atravessa os bancos úmidos direto na sua direção sem precisar procurar muito. Ela para perto, desliza a mão quente para dentro da sua por um segundo escondida entre os casacos e ajeita a gola do seu zíper contra o vento. Os olhos dela descem logo para as olheiras fundas no seu rosto. “Ei”, ela murmura baixo, quase encostada no seu ombro. “Você dormiu direito depois das nossas mensagens de ontem? Tá com a cara de quem não pregou o olho.”';
        }
        if (partner === 'maya') {
          return `Maya te espera perto da mureta coberta do pátio, longe do grupo mais barulhento. Assim que você se aproxima, ela estica os dedos para endireitar a gola dobrada do seu casaco e deixa a palma descansar de leve contra a sua mão fria. O olhar dela percorre suas olheiras sem fingir leveza. “Você ficou ${awakeAdj} até tarde depois de ontem à noite?”, pergunta baixo, com uma atenção quieta que não divide com mais ninguém. “Chegou parecendo que atravessou a cidade a pé.”`;
        }
        if (partner === 'ethan') {
          return 'Ethan larga a conversa perto da entrada assim que te vê cruzar o portão e vem encontrar você no meio do pátio. Sem piada nenhuma hoje, ele acerta a gola do seu casaco contra a garoa e segura de leve a lateral da sua mão antes de alguém olhar. “Ei, olha pra mim”, ele pede num tom bem mais baixo do que o de corredor, reparando nas sombras fundas debaixo dos seus olhos. “Você dormiu alguma coisa depois que a gente parou de se falar ontem?”';
        }
        return 'Lucas sai de perto dos degraus no segundo em que você aparece no pátio. Ele ajusta devagar a gola do seu casaco para fechar o vento frio e encosta os dedos quentes na sua mão, trazendo de volta a calma de sábado. Mas o sorriso dele diminui assim que repara nas olheiras escuras no seu rosto. “Você não dormiu nada depois das mensagens de ontem, né?”, pergunta baixo, segurando sua mão com cuidado firme.';
      }

      if (sabotaged) {
        if (partner === 'olivia') {
          return 'Olivia cruza com você perto do pátio coberto e para a um passo de distância — educada, cuidadosa, ainda com a marca fria do corte de sábado entre vocês dois. Ela segura a alça da mochila com as duas mãos, hesita um segundo olhando seu rosto cansado e solta baixo: “Desculpa perguntar depois de sábado, mas... tá tudo bem mesmo com você hoje?”';
        }
        if (partner === 'maya') {
          return 'Maya desacelera ao passar por você no pátio, mantendo distância segura depois da resposta seca de sábado. Os olhos dela batem rápido nas suas olheiras e na rigidez dos seus ombros; ela hesita com o caderno contra o peito antes de perguntar sem rodeios: “Não quero me meter onde você fechou a porta, mas... aconteceu alguma coisa? Você parece ter levado um susto feio.”';
        }
        if (partner === 'ethan') {
          return 'Ethan diminui o passo perto dos bancos do pátio, sem nenhuma das brincadeiras fáceis de sempre. O corte de sábado ainda pesa entre vocês dois, então ele mantém espaço respeitoso e coça a nuca antes de falar baixo: “Olha, eu sei que sábado não foi bom... mas você chegou com uma cara péssima agora. Tá tudo bem mesmo contigo?”';
        }
        return 'Lucas para a dois passos de distância perto da escada do pátio, ainda ressentido e cauteloso depois de sábado embaixo do toldo. Ele evita se aproximar demais, mas não consegue ignorar o jeito pálido com que você olha para o chão. “Sei que você pediu espaço”, ele diz baixo, hesitando antes de completar. “Mas você chegou estranho hoje. Tá tudo bem mesmo?”';
      }

      if (partner === 'olivia') {
        return `Olivia alcança você no canto mais seco do pátio antes do sinal das nove, inclinando o rosto com cuidado para ler sua expressão ${lostAdj}. “Ei, tudo bem?”, ela pergunta em voz baixa e próxima, ajeitando um fio solto do cachecol contra o vento. “Você passou pelo corredor quase sem piscar agora há pouco. Aconteceu alguma coisa em casa?”`;
      }
      if (partner === 'maya') {
        return 'Maya encosta no pilar ao seu lado no pátio, observando seu perfil em silêncio por alguns segundos antes de baixar a voz para ninguém em volta ouvir. “Você entrou no bloco olhando pros cantos como quem procura alguma coisa errada”, ela comenta sem julgamento, atenta de verdade. “Dormiu pouco ou tem mais coisa pesando hoje?”';
      }
      if (partner === 'ethan') {
        return 'Ethan para ao seu lado perto das mesas molhadas do pátio, deixando a pose agitada de lado assim que percebe seu silêncio. Ele baixa a voz, atento de um jeito raro. “Ei, você tá meio longe hoje desde que entrou pelo portão. Dormiu mal de novo ou rolou alguma coisa pesada nesse fim de semana?”';
      }
      return 'Lucas caminha devagar até parar ao seu lado na beira do pátio, respeitando o seu ritmo sem pressionar. Ele olha para o seu rosto cansado com atenção genuína e pergunta baixo: “Você chegou meio desligado hoje, bem diferente de sábado. Aconteceu alguma coisa ontem à noite?”';
    },
    nextNodeId: 'a5_03b_yard_walk',
  },

  a5_03b_yard_walk: {
    id: 'a5_03b_yard_walk',
    sceneId: 'scene_31_partner_check',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Segunda, 09:05',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const sabotaged = Boolean(state.flags.romance_act4_sabotaged);
      const partnerName = PARTNER_LABELS[partner].bare;
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';

      if (dating) {
        return `Em vez de deixar você ${stoppedAdj} no meio da corrente de vento do portão, ${partnerName} acerta o passo ao seu lado pela lateral coberta do pátio do College, longe dos grupos ruidosos do Year 13. Os ombros de vocês encostam de leve debaixo da marquise enquanto poças cinzentas refletem o tijolo úmido dos prédios; a presença firme perto do seu braço dá uma trégua curta ao barulho dentro da sua cabeça antes que o último sinal comece a empurrar todo mundo para dentro.`;
      }
      if (sabotaged) {
        return `Vocês caminham por alguns metros na beira coberta do pátio do College mantendo um palmo cuidadoso entre as mangas dos casacos. Mesmo com a distância que ficou de sábado, ${partnerName} não apressa o passo nem deixa você para trás no meio do fluxo de alunos entrando no bloco B — como quem espera para ver se você vai sustentar a máscara mais um dia ou finalmente falar alguma coisa.`;
      }
      return `${partnerName} acompanha o seu passo devagar pela passarela coberta do pátio do College, desviando das mochilas molhadas e das poças perto dos degraus de pedra. O barulho das conversas em volta parece distante e abafado pela chuva fina, e a calma constante com que ${partnerName} caminha ao seu lado torna cada vez mais difícil sustentar a resposta automática de que está tudo normal.`;
    },
    nextNodeId: 'a5_03c_corridor_shelter',
  },

  a5_03c_corridor_shelter: {
    id: 'a5_03c_corridor_shelter',
    sceneId: 'scene_32_trust_choice',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Entrada Lateral',
    timeLabel: 'Semana 5 · Segunda, 09:06',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const partnerName = PARTNER_LABELS[partner].bare;

      return `Perto da entrada lateral do corredor, onde o quadro de avisos esconde a gente da fila da cantina, ${partnerName} para de andar e encosta de costas na parede fria para me dar um segundo sem ninguém olhando. Os alunos passam rápido lá atrás pelas portas de vidro, mas aqui dentro do vão o ar fica quieto demais — e percebo meus dedos amassando sem querer o bilhete rasgado dentro do bolso.`;
    },
    nextNodeId: 'a5_04_trust_choice',
  },

  a5_04_trust_choice: {
    id: 'a5_04_trust_choice',
    sceneId: 'scene_32_trust_choice',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Segunda, 09:07',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const partnerName = PARTNER_LABELS[partner].bare;

      return `${partnerName} sustenta o olhar firme nos meus olhos, esperando sem pressa por uma resposta de verdade. Sinto no bolso do casaco a dobra seca da folha arrancada do armário e, no mesmo instante, alguma coisa gelada aperta por trás das minhas costelas. Minha garganta fecha antes da primeira sílaba — como se dizer uma palavra em voz alta fosse quebrar alguma regra invisível aqui dentro.`;
    },
    choices: TRUST_CHOICES,
    auraInterference: {
      mode: 'breathe',
      forcedNegativeChoiceId: 'a5_hide_truth',
      whisper:
        'Não conta pra ninguém. Se você falar em voz alta sobre o relógio, sobre o prego e sobre a sua própria letra, vão olhar pra você como se estivesse perdendo o juízo. Engole isso e sorri antes que seja tarde.',
    },
  },

  a5_05a_told_truth: {
    id: 'a5_05a_told_truth',
    sceneId: 'scene_33a_told_truth',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Segunda, 09:10',
    period: 'school',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const sabotaged = Boolean(state.flags.romance_act4_sabotaged);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const crazyAdj = g === 'fem' ? 'maluca' : 'maluco';
      const crazyAltAdj = g === 'fem' ? 'doida' : 'doido';

      if (dating) {
        if (partner === 'olivia') {
          return `Olivia não ri nem tenta diminuir o que você acabou de soltar. Os olhos dela arregalam por um instante ao ouvir sobre o alarme às quatro e dois e o bilhete no armário, mas a mão dela fecha firme nos seus dedos sem hesitar um segundo. “Ei — você não tá enlouquecendo”, ela diz baixo e firme, encostando perto para proteger vocês dois do vento do pátio. “Eu tô aqui contigo. A gente vai descobrir o que tá acontecendo passo por passo, e eu não vou te deixar atravessar isso ${aloneAdj} nem a pau.”`;
        }
        if (partner === 'maya') {
          return `Maya escuta cada frase sem interromper, e o susto passa rápido pelos olhos dela antes de virar decisão firme. Ela fecha a mão com força na sua e puxa você meio passo mais perto da cobertura do pátio. “Você fez bem de me contar em vez de guardar no bolso”, ela responde baixo, sem sombra de dúvida na voz. “Se tem coisa acontecendo que você não lembra, então a gente anota tudo junto. Eu não vou largar a tua mão pra você descobrir isso ${aloneAdj}.”`;
        }
        if (partner === 'ethan') {
          return `O jeito inquieto de Ethan zera por completo enquanto você fala. Ele fica sério, assustado na medida de quem entende que não é exagero nenhum, e segura seu antebraço firme antes de entrelaçar os dedos nos seus. “Ei, respira comigo aqui. Você não tá ficando ${crazyAdj}”, ele garante baixo, olhando direto nos seus olhos. “Eu prometo que não vou sair do teu lado com isso. Depois da última aula eu volto contigo se precisar — não enfrenta essa casa ${aloneAdj} hoje.”`;
        }
        return `Lucas solta o ar devagar ao ouvir cada detalhe, com o rosto tenso de preocupação real — mas zero desconfiança. Ele aperta sua mão com as duas dele, aquecendo seus dedos frios contra o vento da manhã. “Obrigado por não esconder isso de mim”, ele diz baixo, firme como âncora. “Você não tá enlouquecendo. Eu tô do teu lado nisso inteiro, tá me ouvindo? A gente não vai deixar você passar por isso ${aloneAdj}.”`;
      }

      if (sabotaged) {
        const partnerName = PARTNER_LABELS[partner].bare;
        return `A frieza de sábado quebra na hora no rosto de ${partnerName}. O susto é visível quando você fala dos apagões curtos e das coisas fora do lugar, mas não há zombaria nenhuma — só cuidado sério de quem entende a coragem que custou admitir isso agora. “Eu não vou te tratar como ${crazyAdj}”, ${partnerName} diz baixo, segurando firme seu ombro por um segundo antes do sinal. “Mesmo depois de sábado, eu tô aqui. Não passa por isso ${aloneAdj}.”`;
      }

      if (partner === 'olivia') {
        return `Olivia escuta quieta, um pouco pálida no fim, mas sem soltar seu olhar nem por um segundo. Ela toca firme o seu antebraço com a mão quente. “Você não tá ficando ${crazyAdj}”, ela diz baixo e decidida. “Ainda bem que falou comigo antes de guardar tudo. A gente vai ficar de olho nisso junto — não vou deixar você passar por isso ${aloneAdj}.”`;
      }
      if (partner === 'maya') {
        return `Maya franze a testa de leve ao ouvir sobre o alarme e o papel no armário, claramente mexida, mas firme na resposta. Ela encosta o ombro no seu junto à parede. “Se isso tá acontecendo de verdade contigo, guardar segredo só piora tudo”, ela fala baixo e séria. “Não vou te deixar ${aloneAdj} com essa bagunça na cabeça.”`;
      }
      if (partner === 'ethan') {
        return `Ethan fica sério na hora, sem tentar aliviar o clima com piada boba. Ele dá um aperto firme no seu ombro e sustenta o olhar. “Caramba... ainda bem que você abriu o jogo comigo agora. Você não tá ficando ${crazyAltAdj}, e não vai ter que lidar com isso ${aloneAdj} por aqui.”`;
      }
      return `Lucas ouve tudo em silêncio atento, com uma mistura clara de susto e cuidado nos olhos escuros. Ele segura firme seu pulso por um instante antes de você puxar a manga. “Você fez a coisa certa em contar”, diz baixo e firme. “A partir de hoje eu fico por perto. Não vou deixar você passar por isso ${aloneAdj}.”`;
    },
    nextNodeId: 'a5_05a2_partner_followup',
  },

  a5_05a2_partner_followup: {
    id: 'a5_05a2_partner_followup',
    sceneId: 'scene_33a_told_truth',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Segunda, 09:11',
    period: 'school',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      if (partner === 'ethan') {
        return 'Ethan ainda mantém a mão no meu ombro, esperando a minha resposta antes de o último sinal bater — o jeito agitado dele sumiu por inteiro, deixando só a oferta sincera de voltar comigo depois da aula.';
      }
      if (partner === 'olivia') {
        return 'Olivia continua perto, com a mão quente sobre o meu antebraço enquanto os últimos alunos entram no bloco B. Ela inclina a cabeça de leve, perguntando em silêncio se eu quero que ela me acompanhe até a esquina na saída.';
      }
      if (partner === 'maya') {
        return 'Maya guarda o caderno na mochila e olha firme para mim sob a marquise, deixando claro que, se eu disser uma palavra, ela atravessa a High Street comigo no fim do turno sem reclamar da chuva.';
      }
      return 'Lucas não solta a atenção do meu rosto enquanto o pátio esvazia devagar. Ele ajeita a alça da mochila pronto para combinar a saída juntos, se eu quiser companhia até perto de casa.';
    },
    choices: PARTNER_FOLLOWUP_CHOICES,
  },

  a5_05a3_walk_together: {
    id: 'a5_05a3_walk_together',
    sceneId: 'scene_33a_told_truth',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Saída das Aulas',
    timeLabel: 'Semana 5 · Segunda, 16:25',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const dating = Boolean(state.flags.romance_namorando);
      if (partner === 'ethan') {
        return dating
          ? 'No fim da tarde, Ethan cumpre a promessa sem fazer drama: caminha ao seu lado pela High Street com os dedos entrelaçados nos seus dentro do bolso do casaco dele, falando de coisas bobas do Year 13 só para manter o ar leve até a esquina da sua rua. “Qualquer coisa estranha lá dentro, você me liga sem pensar duas vezes, combinado?”, ele pede baixo antes de dar um beijo rápido na sua testa e esperar você dobrar a esquina.'
          : 'No fim da tarde, Ethan espera você no portão e caminha ao seu lado pela High Street sob a garoa fina, fazendo comentários secos sobre as vitrines só para quebrar o peso do dia. Na esquina da sua rua, ele para e olha sério: “Se aquele quadro mexer de novo ou der algum apagão, me chama na hora. Combinado?”';
      }
      if (partner === 'olivia') {
        return dating
          ? 'Na saída do turno, Olivia divide o guarda-chuva com você pela High Street, andando devagar e segurando sua mão até a esquina de casa. “Eu vou deixar o celular com som ligado hoje à noite”, ela avisa baixo, encostando o rosto no seu ombro por um segundo antes de se despedir.'
          : 'Na saída das aulas, Olivia acompanha você pela calçada molhada da High Street em um silêncio confortável que corta metade da tensão da manhã. Na esquina da sua rua, ela acena firme: “Qualquer coisa diferente em casa, me manda mensagem sem hesitar.”';
      }
      if (partner === 'maya') {
        return dating
          ? 'Maya espera você no portão de ferro e segue junto pela High Street, encostando o ombro no seu debaixo do toldo das lojas. Antes da esquina de casa, ela aperta sua mão com firmeza rara: “Não apaga o que você sentir hoje à noite. Me escreve se o quarto ficar estranho.”'
          : 'Maya caminha ao seu lado pela High Street até a esquina de casa, mantendo o ritmo calmo e atento. Antes de virar para o ponto, ela solta baixo: “Anota o horário se qualquer coisa sair do lugar de novo. Amanhã a gente compara.”';
      }
      return dating
        ? 'Lucas acompanha você sem pressa pela High Street até quase a porta de casa, segurando sua mão aquecida contra o vento frio do fim de tarde. “Eu não vou dormir cedo hoje”, ele promete baixo com um sorriso calmo. “Se precisar de voz do outro lado, é só chamar.”'
        : 'Lucas caminha ao seu lado até a esquina da sua rua num silêncio tranquilo que faz a tarde parecer normal por alguns minutos. Antes de seguir para o parque, ele diz baixo: “Promete que me avisa se o quarto ficar pesado hoje à noite.”';
    },
    nextNodeId: 'a5_05c_rain_walk_home',
  },

  a5_05a4_promise_text: {
    id: 'a5_05a4_promise_text',
    sceneId: 'scene_33a_told_truth',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Segunda, 09:12',
    period: 'school',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      if (partner === 'ethan') {
        return 'Ethan assente devagar, puxando o celular do bolso só para confirmar que o seu número está no topo das conversas. “Fechado. Mas se eu mandar mensagem às nove e você sumir, eu apareço batendo naquela porta amanhã cedo com café frio”, ele brinca baixo, tentando devolver um pouco de cor ao seu rosto antes de entrarem juntos no bloco B.';
      }
      return `${partnerName} assente com calma, respeitando o seu limite sem deixar a preocupação sumir do olhar. “Combinado — mas responde mesmo quando eu mandar mensagem à noite, sem inventar que tá tudo bem se não estiver”, diz baixo antes de acompanhar você até a porta do bloco B.`;
    },
    nextNodeId: 'a5_05c_rain_walk_home',
  },

  a5_05b_hid_truth: {
    id: 'a5_05b_hid_truth',
    sceneId: 'scene_33b_hid_truth',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Segunda, 09:10',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const sabotaged = Boolean(state.flags.romance_act4_sabotaged);
      const partnerName = PARTNER_LABELS[partner].bare;

      if (dating) {
        return `${partnerName} sustenta o olhar mais dois segundos, vendo claramente que a desculpa da chuva não cobre metade do cansaço no seu rosto. Ainda assim, não força a porta que você acabou de encostar. “Se você quiser me contar depois das aulas, eu vou estar aqui”, diz baixo, soltando sua mão devagar antes de puxar a alça da mochila e seguir para o bloco B um passo à frente.`;
      }
      if (sabotaged) {
        return `${partnerName} acena uma única vez, sem tentar cavar além da resposta curta. O olhar que sobra por um segundo antes de virar o corpo diz claramente que ninguém engoliu a história da chuva — mas o recado já tinha sido dado no sábado. ${partnerName} ajusta a mochila no ombro e sobe os degraus do bloco B um passo à frente de você.`;
      }
      return `${partnerName} pisca devagar, percebendo na hora que há coisa demais escondida atrás da desculpa do sono curto. Mesmo assim, respeita o limite que você levantou no pátio. “Certo... se precisar depois, você sabe onde me achar”, responde sem insistir, e segue para as portas do bloco B um passo à frente no corredor cheio.`;
    },
    nextNodeId: 'a5_05c_rain_walk_home',
  },

  a5_05c_rain_walk_home: {
    id: 'a5_05c_rain_walk_home',
    sceneId: 'scene_34_rain_walk_home',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Caminho de Casa · Westbridge',
    timeLabel: 'Semana 5 · Segunda, 21:55',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const trusted = Boolean(state.flags.a5_confiou_parceiro);
      const walkedTogether = Boolean(state.flags.a5_voltou_acompanhado);
      const dating = Boolean(state.flags.romance_namorando);
      const partnerName = PARTNER_LABELS[resolveAct4Partner(state)].bare;

      if (walkedTogether && dating) {
        return `Horas depois da volta juntos sob a chuva, já tarde da noite, o celular vibra no bolso com outra mensagem curta de ${partnerName}: “tô aqui acordado ainda. qualquer barulho estranho aí em cima, me chama na hora”. A tela acesa aquece os dedos por alguns segundos — mas assim que passo pela sala vazia onde o quadro continua apoiado em cima da caixa, encostado na parede, o silêncio do andar de cima parece esperar exatamente pelo meu passo na escada.`;
      }
      if (walkedTogether) {
        return `Mesmo tendo voltado da aula com ${partnerName} até a esquina mais cedo, a noite cai pesada e silenciosa sobre Westbridge. Quando passo pela sala escura para subir ao quarto e vejo o quadro apoiado em cima da caixa, encostado na parede debaixo do prego torto, o frio da manhã retorna inteiro para a nuca.`;
      }
      if (trusted && dating) {
        return `Quando volto para casa à noite debaixo de chuva fina, o celular vibra no bolso com uma mensagem curta de ${partnerName}: “chegou bem? me avisa quando subir pro quarto, não some hoje”. A tela acesa aquece os dedos molhados por alguns segundos — mas assim que giro a chave da porta de casa e passo pela sala vazia onde o quadro continua em cima da caixa, encostado na parede, o silêncio lá de cima parece esperar exatamente pelo meu passo na escada.`;
      }
      if (trusted) {
        return `A chuva cai fina e constante na volta para casa tarde da noite. Lembrar que ${partnerName} sabe pelo menos parte do que está acontecendo tira um pouco do peso dos ombros na subida da rua, mas assim que cruzo a porta e vejo o quadro apoiado em cima da caixa, encostado na parede debaixo do prego torto na sala escura, o frio volta inteiro para a nuca.`;
      }
      return 'Volto para casa tarde sob uma chuva fina que cola o casaco nos ombros. No bolso, o pedaço rasgado da folha pautada pesa mais do que deveria, e não chega nenhuma notificação no celular durante o caminho inteiro. Ao passar pela sala às escuras, o prego torto no gesso acima do quadro apoiado na caixa parece apenas o começo de uma noite comprida demais.';
    },
    nextNodeId: 'a5_06_evening_mirror',
  },

  a5_06_evening_mirror: {
    id: 'a5_06_evening_mirror',
    sceneId: 'scene_35_evening_mirror',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Segunda, 22:40',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const frozenAdj = g === 'fem' ? 'paralisada' : 'paralisado';
      return `Às dez e quarenta, a chuva bate em gotas pesadas contra o vidro do meu quarto com a luz do abajur ainda apagada. Tiro o casaco molhado, dou dois passos diante do espelho comprido da cômoda e travo no meio do movimento — porque o meu reflexo dentro do vidro demora meio segundo inteiro para parar junto comigo. O ar some do peito enquanto fico ${frozenAdj}. Quando arranco os olhos do espelho e viro rápido para o vidro escuro da janela, dois pontos pálidos, de um azul-gelo quase branco, ficam acesos do lado de fora, imóveis na noite molhada — sem piscar, sem apagar nem quando fecho e abro os olhos com força.`;
    },
    nextNodeId: 'a5_06a_mirror_lag',
  },

  a5_06a_mirror_lag: {
    id: 'a5_06a_mirror_lag',
    sceneId: 'scene_35_evening_mirror',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Segunda, 22:41',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Seguro o fôlego e ergo devagar a mão direita na direção do espelho da cômoda só para provar que foi cansaço de segunda-feira. Meus dedos já subiram até a altura do peito quando o reflexo dentro do vidro finalmente começa a levantar o braço — atrasado meio segundo inteiro, com a expressão parada num cansaço que eu não sinto no meu próprio rosto. Abaixo a mão rápido e meu coração bate alto contra o osso do peito, enquanto lá fora a chuva engrossa no escuro.',
    nextNodeId: 'a5_06b_window_points',
  },

  a5_06b_window_points: {
    id: 'a5_06b_window_points',
    sceneId: 'scene_35_evening_mirror',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Janela do Quarto',
    timeLabel: 'Semana 5 · Segunda, 22:41',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Seu Quarto · Noite',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Sem tirar os olhos da vidraça preta, você dá um passo curto até sentir o frio da madeira do peitoril atravessar a calça. Não há nenhum carro na rua, nenhuma janela acesa na casa vizinha além da cerca viva — só aqueles dois pontos pálidos, de um azul-gelo quase branco, parados na altura exata dos seus olhos além da chuva. Quando o seu próprio hálito embaça um círculo pequeno por dentro do vidro, os dois pontos continuam nítidos por trás da névoa, sem tremer nem por um segundo.',
    nextNodeId: 'a5_07_act1_finale_aura',
  },

  a5_07_act1_finale_aura: {
    id: 'a5_07_act1_finale_aura',
    sceneId: 'scene_35_evening_mirror',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Segunda, 22:42',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (_g: Gender, state: GameState) => {
      const trusted = Boolean(state.flags.a5_confiou_parceiro);
      const dating = Boolean(state.flags.romance_namorando);
      const partnerName = PARTNER_LABELS[resolveAct4Partner(state)].bare;

      if (trusted && dating) {
        return `Você contou tudo no pátio, segurou a mão de ${partnerName} e acreditou que amar alguém do lado de fora bastava para fechar a porta atrás de você. Mas olha para o espelho da cômoda e olha para os dois pontos pálidos do outro lado da janela. O corredor não espera mais você dormir para começar — agora ele respira no mesmo quarto que você, e nem o seu namoro vai conseguir segurar o que já está andando sob a tua pele.`;
      }
      if (trusted) {
        return `Você quebrou o próprio bilhete e entregou o segredo para ${partnerName} lá no pátio, achando que dividir a história em voz alta ia fazer o ruído diminuir. Só esqueceu de olhar o espelho antes de apagar a luz. O corredor não fica mais só dentro do sono — ele atravessou o vidro, entrou no teu horário acordado, e amanhã vai cobrar cada passo que você tentou esconder.`;
      }
      return `Você obedeceu direitinho ao papel no armário, mentiu com a cara limpa sobre a chuva e fechou a boca antes que alguém pudesse te segurar por fora. Agora está aqui no escuro, olhando o próprio reflexo atrasado e esses dois pontos pálidos do outro lado do vidro. O corredor não fica mais só no sonho — ele já mora deste lado da porta, e a segunda parte da travessia começa debaixo da tua própria pele.`;
    },
    isEndOfAct5: true,
  },
};
