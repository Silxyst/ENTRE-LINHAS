import type { ChoiceOption, GameState, Gender, HotspotItem, StoryNode } from '../types';

export const ACT4_START_NODE_ID = 'a4_01_saturday_notebook';

export type Act4Partner = 'olivia' | 'maya' | 'ethan' | 'lucas';

export function resolveAct4Partner(state: GameState): Act4Partner {
  const oliviaScore =
    (state.flags.olivia_sabe_mudanca ? 2 : 0) +
    (state.relationships.protagonist?.olivia?.proximity === 'close' ||
    state.relationships.protagonist?.olivia?.trust === 'close'
      ? 1
      : 0) +
    ((state.romance?.routes.olivia?.moments ?? 0) >= 1 ? 1 : 0);
  const lucasScore =
    (state.flags.park_abriu_lucas ? 2 : 0) +
    (state.flags.noah_defendeu_lucas ? 2 : 0);
  const mayaScore =
    (state.flags.maya_conversa_direta ? 2 : 0) +
    (state.relationships.protagonist?.maya?.proximity === 'close' ||
    state.relationships.protagonist?.maya?.trust === 'close'
      ? 1
      : 0) +
    ((state.romance?.routes.maya?.moments ?? 0) >= 1 ? 1 : 0);
  const ethanScore =
    (state.flags.ethan_ucas_devolvido ? 2 : 0) +
    (state.flags.ethan_piada ? 1 : 0);

  const maxScore = Math.max(oliviaScore, lucasScore, mayaScore, ethanScore);
  if (maxScore === 0 || oliviaScore === maxScore) return 'olivia';
  if (lucasScore === maxScore) return 'lucas';
  if (mayaScore === maxScore) return 'maya';
  return 'ethan';
}

const HIGH_STREET_ECHO_HOTSPOTS: HotspotItem[] = [
  {
    id: 'vitrine_eco',
    label: 'Vitrine molhada',
    xPercent: 34,
    yPercent: 50,
    flagToSet: 'inspected_vitrine_eco',
    description: () =>
      'O vidro escuro da loja de discos devolve a calçada encharcada e a faixa cinza do céu de sábado. Quando você vira o rosto para seguir andando, por meio segundo o seu reflexo parece ficar imóvel dentro da vitrine, ainda olhando direto para você.',
  },
  {
    id: 'recado_mural',
    label: 'Folha dobrada no mural',
    xPercent: 68,
    yPercent: 46,
    flagToSet: 'inspected_recado_mural',
    description: () =>
      'Preso entre os cartões de cortiça do café, um bilhete sem assinatura diz apenas “você trouxe o corredor junto”. Quando você pisca para ler a linha de novo sob a garoa, o papel não passa de um panfleto desbotado de aulas de piano.',
  },
];

const ROMANCE_CHOICES: ChoiceOption[] = [
  {
    id: 'a4_romance_abrir',
    text: () =>
      'Sustentar o olhar sem recuar, encostar mais perto sob o toldo e admitir que estar ali faz o ruído baixar.',
    nextNodeId: 'a4_05a_bond_held',
    flagToSet: 'romance_act4_held',
    auraDelta: { isolation: -4, disconnection: -3, selfNegation: -2 },
    decisionId: 'dec_a4_romance_vinculo',
    auditNote:
      'No momento em que tudo tentou travar sua garganta, você sustentou a proximidade real e deixou alguém entrar.',
  },
  {
    id: 'a4_romance_sincero',
    text: (g: Gender) =>
      `“Essa semana pesou demais. Pra ser ${g === 'fem' ? 'sincera' : 'sincero'}, quase não consegui sair de casa hoje.”`,
    nextNodeId: 'a4_05a_bond_held',
    flagToSet: 'romance_act4_honest',
    auraDelta: { isolation: -3, disconnection: -2, selfNegation: -3 },
    decisionId: 'dec_a4_romance_vinculo',
    auditNote:
      'Você escolheu falar a verdade sobre o peso da semana em vez de fechar a porta na chuva.',
  },
  {
    id: 'a4_romance_afastar',
    text: () =>
      '“Não começa a achar que a gente tem alguma coisa a resolver. Eu só saí pra pegar ar.”',
    nextNodeId: 'a4_05b_bond_sabotaged',
    flagToSet: 'romance_act4_sabotaged',
    isNegativeOption: true,
    auraDelta: { isolation: 5, disconnection: 4, selfNegation: 2 },
    decisionId: 'dec_a4_romance_vinculo',
    auditNote:
      'Você cedeu ao impulso frio na última hora e cortou o clima antes que o vínculo ficasse real.',
  },
];

const ACT4_PARTNERS: Act4Partner[] = ['olivia', 'maya', 'ethan', 'lucas'];

const ACT4_PARTNER_LABELS: Record<Act4Partner, { bare: string; withArticle: string }> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas' },
};

const CONFESSION_CHOICES: ChoiceOption[] = ACT4_PARTNERS.flatMap((partner) => [
  {
    id: 'a4_date_accept',
    text: () =>
      "“Se você quiser... eu não quero que isso fique só em 'a gente se esbarrou na chuva'. Quero ficar com você de verdade.”",
    condition: (state: GameState) => resolveAct4Partner(state) === partner,
    nextNodeId: 'a4_05d_dating_accepted',
    flagToSet: 'romance_namorando',
    romanceShift: {
      partner,
      stage: 'dating',
      beat: 'a4_05d_dating_accepted',
    },
    auraDelta: { isolation: -5, disconnection: -5, selfNegation: -3 },
    decisionId: 'dec_a4_namoro',
    auditNote: 'Você assumiu o sentimento e decidiu começar um namoro real em Westbridge.',
  },
  {
    id: 'a4_date_slow',
    text: () =>
      '“Eu gosto muito de estar com você... só preciso ir um pouco mais devagar com tudo o que tá acontecendo na minha cabeça.”',
    condition: (state: GameState) => resolveAct4Partner(state) === partner,
    nextNodeId: 'a4_05e_stay_close',
    flagToSet: 'romance_devagar',
    romanceShift: {
      partner,
      stage: 'close',
      beat: 'a4_05e_stay_close',
    },
    auraDelta: { isolation: -3, disconnection: -2, selfNegation: -2 },
    decisionId: 'dec_a4_namoro',
    auditNote:
      'Você falou com sinceridade sobre gostar da pessoa, mas pediu calma antes de dar um passo maior.',
  },
]);

export const ACT4_NODES: Record<string, StoryNode> = {
  a4_01_saturday_notebook: {
    id: 'a4_01_saturday_notebook',
    sceneId: 'scene_23_saturday_notebook',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 4 · Sábado, 10:15',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Acordo tarde depois daquele sonho sem som, com o quarto ainda cinza atrás da cortina e o gosto seco de quem dormiu travado. Sento na beira da escrivaninha para pegar o caderno, e quando abro a capa dura a página em branco não está mais vazia. No canto inferior, rabiscada com a sua própria letra inclinada, há uma frase curta: “não adianta andar mais rápido no corredor”. A tinta esferográfica ainda cheira recente na folha — e você não tem nenhuma lembrança de ter encostado na caneta desde ontem à noite.',
    nextNodeId: 'a4_01a_desk_tea_kettle',
  },

  a4_01a_desk_tea_kettle: {
    id: 'a4_01a_desk_tea_kettle',
    sceneId: 'scene_23_saturday_notebook',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 4 · Sábado, 10:18',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      return `Passo o polegar devagar pelo canto da folha, esperando que a tinta borre e prove que foi rabiscada dias atrás, mas o traço azul já secou liso dentro da fibra do papel. A esferográfica continua alinhada ao lado da luminária, com a tampa encaixada do jeito que eu sempre deixo. Olho para os nós dos meus dedos, para a manga dobrada do moletom procurando qualquer mancha perdida, e não encontro nada — só o silêncio da casa lá embaixo e a certeza incômoda de que talvez eu não tenha ficado ${awakeAdj} para escrever o que está na minha frente.`;
    },
    nextNodeId: 'a4_01a2_hallway_tea',
  },

  a4_01a2_hallway_tea: {
    id: 'a4_01a2_hallway_tea',
    sceneId: 'scene_23b_house_departure',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Corredor e Cozinha',
    timeLabel: 'Semana 4 · Sábado, 10:23',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor de Cima · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No corredor estreito do andar de cima, o piso ainda guarda o frio da madrugada sob as meias. Você segura no corrimão até a cozinha, enche a chaleira devagar na pia para ter algum som real preenchendo o silêncio e observa o vapor fino embaçar o vidro acima do jardim molhado. Quando a água ferve e você envolve a caneca quente com as duas mãos, o calor demora a atravessar a pele — e a porta encostada do escritório do seu pai parece observar do outro lado da sala.',
    nextNodeId: 'a4_01b_house_departure',
  },

  a4_01b_house_departure: {
    id: 'a4_01b_house_departure',
    sceneId: 'scene_23b_house_departure',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 4 · Sábado, 10:28',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'A casa está quieta quando você desce a escada de casaco. Sua mãe deixou um bilhete rápido perto da chaleira avisando que saiu para comprar mantimentos na esquina; lá dentro do escritório, a porta encostada mostra só a luz da luminária do seu pai sobre papéis abertos. Perto do aquecedor, a moldura escura do quadro antigo continua apoiada em cima da caixa, encostada na parede, exatamente onde ficou desde o primeiro dia da mudança. Você gira a maçaneta duas vezes e sai para a rua antes que o ar parado da sala aperte mais.',
    nextNodeId: 'a4_02_high_street_echo',
  },

  a4_02_high_street_echo: {
    id: 'a4_02_high_street_echo',
    sceneId: 'scene_24_high_street_echo',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Westbridge',
    timeLabel: 'Semana 4 · Sábado, 14:20',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Saio para a High Street tentando respirar ar frio e tirar o corredor parado da cabeça. As pedras da calçada brilham entre uma pancada de garoa e outra, mas a rua parece comprida demais para um sábado à tarde, como se cada vitrine devolvesse o meu contorno um instante antes ou depois da hora.',
    hotspots: HIGH_STREET_ECHO_HOTSPOTS,
    nextNodeId: 'a4_02a2_high_street_rain',
  },

  a4_02a2_high_street_rain: {
    id: 'a4_02a2_high_street_rain',
    sceneId: 'scene_24_high_street_echo',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Westbridge',
    timeLabel: 'Semana 4 · Sábado, 14:26',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Sigo devagar pela calçada escura passando pela vitrine gradeada do açougue e pelo sebo de portas fechadas, com a gola do casaco erguida contra a garoa fria que escorre das calhas. Cada poça rasa entre as lajotas quebra o cinza das nuvens em pedaços trêmulos quando meu tênis passa perto. Sem pressa para chegar a lugar nenhum, conto os passos entre um poste e outro só para ter certeza de que o espaço aqui fora obedece ao tamanho que meus olhos enxergam.',
    nextNodeId: 'a4_02a3_wet_crosswalk',
  },

  a4_02a3_wet_crosswalk: {
    id: 'a4_02a3_wet_crosswalk',
    sceneId: 'scene_24_high_street_echo',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Faixa de Pedestres',
    timeLabel: 'Semana 4 · Sábado, 14:31',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Cruzamento',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Na faixa de pedestres antes da subida suave da rua, você para alguns segundos enquanto um ônibus vermelho corta o asfalto molhado num jato rápido de água e vapor de freio. Quando o cheiro de diesel se dissolve na chuva, as luzes amarelas das lojas da esquina já estão acesas cedo demais para o meio da tarde, desenhando um brilho morno na vidraça distante do Corner Coffee.',
    nextNodeId: 'a4_02b_corner_shelter',
  },

  a4_02b_corner_shelter: {
    id: 'a4_02b_corner_shelter',
    sceneId: 'scene_24_high_street_echo',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 4 · Sábado, 14:36',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Corner Coffee',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'A garoa fecha de vez em cima das telhas de ardósia, obrigando você a puxar o capuz e encostar sob o toldo verde do Corner Coffee. O vidro embaçado do café solta calor fraco contra o ombro molhado e abafa por um minuto o barulho da água batendo na sarjeta — até que passos conhecidos param na beira da calçada ao seu lado.',
    nextNodeId: 'a4_03_connection_meet',
  },

  a4_03_connection_meet: {
    id: 'a4_03_connection_meet',
    sceneId: 'scene_25_connection_meet',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 4 · Sábado, 14:40',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Sob o Toldo · Corner Coffee',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const leaningAdj = g === 'fem' ? 'encostada' : 'encostado';

      if (partner === 'lucas') {
        return `Lucas fecha o guarda-chuva dobrável rápido antes de entrar debaixo do toldo, sacudindo gotas frias da manga do casaco. Quando vê que é você ${leaningAdj} perto da vitrine, o rosto tenso dele relaxa na hora. “Eu jurei que era o único idiota andando nessa chuva de sábado”, ele diz baixo, parando perto o bastante para você notar o vapor fino da respiração no ar frio. “Fui buscar um livro no centro e não esperava trombar contigo aqui fora.”`;
      }
      if (partner === 'maya') {
        return 'Maya aparece dobrando a esquina com o capuz puxado até a testa e o caderno apertado debaixo do braço para não molhar a lombada. Ela estaca por meio segundo ao te ver sob o toldo e deixa escapar um sopro curto pelo nariz. “Se você veio testar o cappuccino aguado depois das três, eu te avisei na quinta”, provoca de leve, encostando o ombro na parede de tijolo molhado ao seu lado.';
      }
      if (partner === 'ethan') {
        return `Ethan atravessa a faixa quase correndo com dois copos de papel na mão e para debaixo do toldo antes que a chuva afogue o tênis. Ao te reconhecer, ele levanta um dos copos como quem já sabia que ia te encontrar ali. “Sábado morto em Westbridge e você também veio se esconder na frente do café? Se quiser, esse chá de gengibre ainda tá quente — peguei dois porque achei que ia encontrar alguém menos ${g === 'fem' ? 'ocupada' : 'ocupado'} do que eu.”`;
      }
      return 'Olivia sai pela porta de madeira do Corner Coffee segurando um guarda-chuva fechado e um copo quente entre as duas mãos. Ela para no degrau ao notar você ali, com um brilho surpreso e sincero que desmancha a pressa de sábado. “Ei... você tá aqui há muito tempo tomando vento? Eu ia só pegar um chá antes de voltar pra casa, mas fiquei feliz de não ter dobrado a esquina antes de te ver.”';
    },
    nextNodeId: 'a4_04_romance_moment',
  },

  a4_04_romance_moment: {
    id: 'a4_04_romance_moment',
    sceneId: 'scene_26_romance_moment',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 4 · Sábado, 14:48',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';

      if (partner === 'lucas') {
        return `A chuva aperta lá fora e empurra nós dois um pouco mais para dentro da faixa seca sob o toldo. Lucas encosta o ombro devagar no meu — firme, sem pedir licença demais — e abaixa a voz para perguntar se eu dormi direito essa semana, com os olhos presos nos meus como se já soubesse que a resposta curta de sempre não ia colar hoje. Por dois segundos, o frio da rua inteira parece recuar.`;
      }
      if (partner === 'maya') {
        return `Sem dizer uma palavra, Maya tira o caderno debaixo do braço, abre numa página nova cheia de linhas da rua e desliza o papel na minha direção só para eu encostar os dedos na folha junto com ela. A mão dela fica a centímetros da minha na capa gasta, quente contra a tarde úmida, num convite silencioso que não precisa de frase bonita para existir.`;
      }
      if (partner === 'ethan') {
        return `Ethan para de fazer piada pela primeira vez desde que o conheci. Ele gira o copo quente entre os dedos, olha para a calçada molhada e solta devagar que a semana inteira fica menos sufocante quando a gente conversa sem ter que provar nada para ninguém. Quando levanta os olhos para mim, não tem ironia nenhuma no jeito que ele fica ali esperando.`;
      }
      return `Olivia desenrola um lado do fone de ouvido que estava no bolso do casaco e estende para mim, oferecendo junto o copo morno de chá para dividirmos embaixo da mesma marquise enquanto a chuva cai. Ela fica perto o bastante para eu sentir o cheiro de chuva e hortelã na gola dela, observando o meu rosto ${quietAdj} com uma paciência rara.`;
    },
    choices: ROMANCE_CHOICES,
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'a4_romance_afastar',
      whisper: 'Corta isso agora antes de passar vergonha. Você não sabe ficar perto de ninguém sem estragar tudo — responde seco e sai logo daí.',
    },
  },

  a4_05a_bond_held: {
    id: 'a4_05a_bond_held',
    sceneId: 'scene_26_romance_moment',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 4 · Sábado, 14:53',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Corner Coffee',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const lockedAdj = g === 'fem' ? 'trancada' : 'trancado';

      if (partner === 'lucas') {
        return 'Lucas não tenta encher o silêncio com conselho pronto. Ele só aproxima o ombro mais firme do seu e aperta de leve a ponta do seu casaco entre os dedos antes de soltar. “Então não precisa fingir nada hoje”, ele responde baixo, com um sorriso calmo que segura o olhar até você respirar fundo de verdade. “Fica aqui comigo até essa chuva aliviar. Se quiser andar depois, eu vou junto até a sua esquina.” Por alguns minutos inteiros, o frio de Westbridge recua de verdade.';
      }
      if (partner === 'maya') {
        return 'Maya não tira o caderno de perto de você; em vez disso, deixa a lateral da mão encostar na sua sobre a folha seca e solta um meio sorriso real, sem a armadura de sempre. “Eu também quase não saí hoje”, ela admite baixo, olhando a rua escorrer pelo meio-fio. “Ainda bem que você veio. A cidade fica menos cinza quando tem alguém que olha para o mesmo lugar sem pressa.” Por alguns minutos inteiros, o ruído lá dentro baixa até quase sumir.';
      }
      if (partner === 'ethan') {
        return `O sorriso de Ethan vem devagar, diferente de todos os outros que você já viu nele — quieto, verdadeiro, sem nenhum truque para escapar do assunto. Ele dá meio passo mais perto e encosta de leve o antebraço no seu sob o toldo. “Se a semana pesar de novo, me chama antes de ficar ${lockedAdj} em casa”, ele diz sem desviar os olhos. “Sério. Eu prefiro caminhar nessa chuva contigo do que fingir que tá tudo leve lá no pátio.” Por alguns minutos, Westbridge parece um lugar habitável.`;
      }
      return 'Olivia inclina a cabeça devagar até quase encostar na sua enquanto a música baixa divide o fone entre vocês dois, e os dedos dela tocam a borda da sua mão no copo quente de chá sem recuar. “Fico feliz que você não tenha corrido pra casa hoje”, ela murmura acima do som da chuva. “Eu também precisava de um intervalo onde não tivesse que explicar nada.” Por alguns minutos inteiros, o frio da cidade recua de verdade.';
    },
    nextNodeId: 'a4_05a2_rain_walk_transition',
  },

  a4_05a2_rain_walk_transition: {
    id: 'a4_05a2_rain_walk_transition',
    sceneId: 'scene_26_romance_moment',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Westbridge',
    timeLabel: 'Semana 4 · Sábado, 15:04',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);

      if (partner === 'olivia') {
        return 'Quando a chuva finalmente perde força, Olivia não fecha o momento com pressa. Ela ajusta o fone devagar para a música continuar baixa entre nós dois e acerta o passo ao meu lado sem soltar a distância curta, deixando os casacos roçarem a cada esquina molhada enquanto o centro de Westbridge desacelera ao redor.';
      }
      if (partner === 'maya') {
        return 'Em vez de nos despedirmos debaixo da chuva, Maya empurra a porta de madeira do café com o ombro e faz um sinal discreto para a mesa mais afastada da vitrine. O sininho de latão toca baixo acima da nossa cabeça, e o cheiro de café moído e madeira quente cobre em segundos o frio que trazíamos nos casacos.';
      }
      if (partner === 'ethan') {
        return 'Ethan amassa os dois copos vazios no lixo da calçada e, pela primeira vez, não inventa nenhuma piada para preencher o intervalo enquanto atravessamos a rua. Ele caminha com as mãos nos bolsos bem perto do meu braço, diminuindo o passo no meu ritmo até o barulho dos carros ficar para trás perto das árvores.';
      }
      return 'Lucas abre o guarda-chuva uma única vez só para cobrir o trecho aberto até a alameda arborizada e inclina a haste devagar para o meu lado, mantendo os nossos ombros quase encostados na descida de pedra. Sem o barulho da High Street, até a garoa fina batendo nas folhas caídas soa calma.';
    },
    nextNodeId: 'a4_05b_date_scene',
  },

  a4_05b_date_scene: {
    id: 'a4_05b_date_scene',
    sceneId: 'scene_26b_date_scene',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Westbridge · Sábado à Tarde',
    timeLabel: 'Semana 4 · Sábado, 15:25',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Sábado à Tarde',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);

      if (partner === 'olivia') {
        return 'Quando a chuva afina para uma névoa mansa sobre os telhados, nenhum dos dois quer encerrar a tarde na porta do café. Vocês esticam a caminhada pela High Street com um lado do fone cada um, acertando o passo devagar entre as poças claras da calçada. Perto da vitrine quente de uma livraria fechada para o balanço de sábado, Olivia diminui o passo até parar, guarda as mãos nos bolsos do casaco e ri baixo olhando o reflexo de vocês dois no vidro. “Sabe que é a primeira vez desde setembro que eu não fico olhando o relógio pra ir embora mais cedo?”';
      }
      if (partner === 'maya') {
        return 'Em vez de sair para o vento da avenida, vocês entram e ficam na mesa do fundo do Corner Coffee, bem perto do vidro embaçado sob o toldo quente. A luz amarela da luminária bate nas bordas gastas do caderno aberto entre duas xícaras quase vazias. Maya passa o polegar por uma página dobrada, respira fundo e vira na sua direção uma folha que nunca mostrou a ninguém — um esboço rápido seu olhando a chuva na esquina, desenhado em traços curtos de grafite. Sem desviar o olhar do seu rosto, ela apoia o cotovelo na mesa e diz baixo: “Eu odeio fingir que não reparo nas pessoas.”';
      }
      if (partner === 'ethan') {
        return 'Quando a água começa a escorrer mais devagar das calhas, Ethan não puxa nenhuma distração nem inventa caminho de volta. Ele larga as piadas de vez e caminha sem rumo ao seu lado até o fim da calçada da High Street, onde o asfalto encontra o muro baixo perto dos plátanos sem folhas. Ele para encostado no tijolo úmido, olha as gotas pingarem da aba do boné e admite em voz baixa que com todo mundo precisa fazer papel de quem tem tudo sob controle — só que com você o silêncio não cobra nada.';
      }
      return 'Assim que a garoa dá uma trégua curta, Lucas faz um sinal leve com a cabeça na direção das árvores e vocês descem juntos pelas escadas molhadas até o banco de madeira perto da ponte de pedra no Riverside Park. O rio passa escuro e calmo logo abaixo do muro, cheirando a musgo e folha caída. Lucas senta sem deixar distância sobrando, encosta a mão bem perto da sua no encosto úmido do banco e olha a água correr antes de virar para você. “Desde segunda-feira eu só consegui respirar de verdade quando você estava por perto.”';
    },
    nextNodeId: 'a4_05b2_date_subtext',
  },

  a4_05b2_date_subtext: {
    id: 'a4_05b2_date_subtext',
    sceneId: 'scene_26b_date_scene',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Westbridge · Sábado à Tarde',
    timeLabel: 'Semana 4 · Sábado, 15:28',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Sábado à Tarde',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);

      if (partner === 'olivia') {
        return 'Olivia tira o outro lado do fone para ouvir você respirar sem música no meio e apoia o queixo na gola alta do casaco. “Todo mundo aqui no College fala como se tivesse um roteiro pronto pra semana inteira”, ela murmura olhando para as gotas escorrendo no vidro da livraria. “Com você eu nunca sinto que tô atrasada pra alguma conversa que já começou sem mim.”';
      }
      if (partner === 'maya') {
        return 'Maya passa o dedo devagar pela margem da folha antes de virar o caderno um pouco mais para você ver os traços apagados e refeitos no canto. “Eu desenho gente no pátio o tempo inteiro pra não precisar conversar”, ela confessa baixo, sem tirar os olhos da mesa. “Só que contigo eu comecei a prestar atenção pra lembrar, não pra me esconder.”';
      }
      if (partner === 'ethan') {
        return 'Ethan passa a mão pelo cabelo úmido embaixo da aba do boné e solta um riso curto, quase cansado. “No Year 13 todo mundo acha que se eu parar de falar por cinco minutos é porque deu algum problema”, diz baixo, olhando para a ponta do próprio tênis no meio-fio. “Aqui fora com você é o único lugar onde ficar quieto não parece erro nenhum.”';
      }
      return 'Lucas inclina a cabeça para trás contra o encosto úmido do banco e acompanha uma folha seca rodando na correnteza escura do rio. “Eu passo quase toda tarde livre nesse banco tentando organizar a cabeça”, admite baixo antes de virar o rosto na sua direção. “E desde que você apareceu aqui na segunda, tudo que eu escrevo ou penso volta sempre pro mesmo ponto.”';
    },
    nextNodeId: 'a4_05b3_shared_silence',
  },

  a4_05b3_shared_silence: {
    id: 'a4_05b3_shared_silence',
    sceneId: 'scene_26b_date_scene',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Westbridge · Sábado à Tarde',
    timeLabel: 'Semana 4 · Sábado, 15:31',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const stillAdj = g === 'fem' ? 'parada' : 'parado';

      if (partner === 'maya') {
        return `Fico ${stillAdj} olhando os dedos manchados de grafite dela a poucos centímetros dos meus na madeira gasta da mesa. Pela primeira vez desde o começo da semana, o caderno fechado na minha mochila em casa e a sala silenciosa não conseguem invadir esse metro quadrado de luz amarela — só existe o som baixo da chaleira atrás do balcão e a respiração calma da Maya perto da minha.`;
      }
      if (partner === 'lucas') {
        return `A chuva fina desenha círculos rápidos na água escura logo abaixo da ponte, e eu percebo que meus ombros finalmente desceram sem que eu precisasse mandar. O casaco úmido do Lucas encosta no meu a cada movimento mínimo, e aquele zumbido de tensão que vinha desde a manhã inteira parece ter ficado do outro lado das árvores.`;
      }
      if (partner === 'ethan') {
        return `Observo um pingo frio escorrer da aba do boné do Ethan até a gola da jaqueta dele e sinto uma leveza estranha por não precisar inventar resposta rápida nenhuma. Entre nós dois, o silêncio da tarde não pesa nem acusa — ele apenas abre espaço no meio do cinza de Westbridge.`;
      }
      return `Vejo gotículas presas nos fios soltos perto da têmpora da Olivia e sinto o calor do copo morno voltando devagar para os meus dedos. Pela primeira vez desde a mudança, estar ${stillAdj} numa calçada desconhecida não me dá vontade de apressar o passo nem de olhar por cima do ombro.`;
    },
    nextNodeId: 'a4_05b4_unspoken_question',
  },

  a4_05b4_unspoken_question: {
    id: 'a4_05b4_unspoken_question',
    sceneId: 'scene_26c_confession_choice',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Westbridge · Sábado à Tarde',
    timeLabel: 'Semana 4 · Sábado, 15:33',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Sábado à Tarde',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);

      if (partner === 'olivia') {
        return 'Olivia gira o copo de papel quase vazio uma última vez, morde o lábio por um instante como quem mede o peso da próxima pergunta e levanta os olhos para você sem desviar. “Posso te perguntar uma coisa sem estragar a tarde?”, pede baixo. “Isso aqui... é só a gente fugindo da chuva, ou você também sente que mudou alguma coisa hoje?”';
      }
      if (partner === 'maya') {
        return 'Maya apoia a palma aberta na borda do caderno entre vocês dois, tão perto que o calor da pele atravessa o espaço curto sobre a mesa. “Eu sou péssima com meias palavras”, ela diz baixo, com a voz firme apesar do leve rubor na bochecha. “Então me diz direito: o que você quer que a gente faça com isso depois que sair dessa mesa?”';
      }
      if (partner === 'ethan') {
        return 'Ethan se desencosta do muro devagar e fica de frente para você na calçada quieta, sem nenhuma pressa no gesto. “Eu tô tentando não falar besteira agora”, ele solta com um meio sorriso vulnerável que não combina com nada do que mostra no College. “Mas se eu disser que não quero mais que isso seja só esbarrão no corredor, você fica ou recua?”';
      }
      return 'Lucas fecha o espaço pequeno no banco e apoia os cotovelos nos joelhos, virando o rosto para encarar o seu com franqueza calma. “Eu não quero fingir que sábado foi acaso quando chegar segunda-feira”, diz baixo. “Me diz com sinceridade: você quer tentar ficar comigo de verdade, ou prefere ir devagar?”';
    },
    nextNodeId: 'a4_05c_confession_choice',
  },

  a4_05c_confession_choice: {
    id: 'a4_05c_confession_choice',
    sceneId: 'scene_26c_confession_choice',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Westbridge · Sábado à Tarde',
    timeLabel: 'Semana 4 · Sábado, 15:34',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const partnerLabel = ACT4_PARTNER_LABELS[partner].bare;

      return `O som da cidade parece ficar um pouco mais distante, sem nenhuma pressa empurrando a hora. ${partnerLabel} continua ali na sua frente esperando sem pressão, com o mesmo cuidado sincero que segurou a tarde inteira. Dessa vez não há nenhum ruído tentando fechar sua garganta — só a chance rara de dizer em voz alta o que você realmente quer fazer com o que começou entre vocês.`;
    },
    choices: CONFESSION_CHOICES,
  },

  a4_05d_dating_accepted: {
    id: 'a4_05d_dating_accepted',
    sceneId: 'scene_26d_dating_accepted',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Westbridge · Sábado à Tarde',
    timeLabel: 'Semana 4 · Sábado, 15:36',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Sábado à Tarde',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);

      if (partner === 'olivia') {
        return 'Olivia pisca devagar antes de deixar escapar um sorriso verdadeiro — daqueles que desmancham o cansaço inteiro nos ombros. Ela desliza os dedos pelo fio do fone até encontrar a sua mão no ar frio da High Street e entrelaça os dedos nos seus sem hesitar. “Eu também não queria que ficasse só nisso”, ela diz baixo, apertando sua mão de leve debaixo da garoa fina. Antes de cada um seguir para o próprio lado da rua, ela ainda olha para trás na esquina e pede para você mandar mensagem assim que cruzar a porta de casa.';
      }
      if (partner === 'maya') {
        return 'Maya sustenta o olhar por um segundo inteiro, e então os cantos da boca dela cedem num sorriso pequeno e real, sem nenhuma defesa no meio. Ela fecha o caderno devagar sobre o esboço e passa os dedos quentes sobre os seus em cima da mesa de madeira até segurar sua mão por inteiro. “Ainda bem que você falou primeiro”, murmura, com o rosto perto do seu no canto quieto do café. Na hora de se despedir na calçada molhada, ela ajeita a alça da bolsa e combina de você mandar mensagem quando chegar em casa — só para ter certeza de que o sábado não acabou ali.';
      }
      if (partner === 'ethan') {
        return 'Ethan solta o ar devagar pelo nariz e abre um sorriso quieto, quase tímido, tão distante das piadas de corredor que chega a parecer outra pessoa. Ele desencosta do muro de tijolo, encosta as costas dos dedos na sua mão fria e fecha os dedos nos seus com cuidado firme na chuva mansa de Westbridge. “Então a gente para de fingir que foi só coincidência na frente do café”, ele responde baixo. Quando a rua começa a escurecer e você precisa voltar, ele acompanha até o cruzamento e avisa que vai esperar sua mensagem assim que você entrar em casa.';
      }
      return 'O sorriso de Lucas aparece aos poucos, aliviado e inteiro, tirando de vez a tensão dos ombros dele. Ele move a mão aqueles últimos centímetros no encosto do banco até segurar a sua de verdade, aquecendo seus dedos contra o vento frio que sobe do rio. “Eu não sabia como dizer isso sem parecer apressado”, ele confessa baixo, encostando de leve a testa na lateral da sua por um instante. Na saída do parque, enquanto a chuva fina volta a pontilhar a calçada, ele pede para você mandar mensagem assim que chegar em casa.';
    },
    nextNodeId: 'a4_05f_parting_corner',
  },

  a4_05e_stay_close: {
    id: 'a4_05e_stay_close',
    sceneId: 'scene_26e_stay_close',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Westbridge · Sábado à Tarde',
    timeLabel: 'Semana 4 · Sábado, 15:36',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Sábado à Tarde',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);

      if (partner === 'olivia') {
        return 'Olivia assente sem nenhuma sombra de decepção no rosto; em vez de recuar, ela encosta o ombro com calma no seu e aperta de leve seu antebraço através do casaco. “Não tem pressa nenhuma”, ela diz em voz baixa e firme. “Eu gosto de estar aqui contigo do jeito que dá hoje. Quando a tua cabeça estiver menos barulhenta, eu continuo aqui.” A caminhada de volta até a esquina segue leve, com o mesmo cuidado intacto entre vocês.';
      }
      if (partner === 'maya') {
        return 'Maya não puxa o caderno para longe nem fecha a expressão. Ela só apoia o queixo na mão livre e concorda com um gesto tranquilo, mantendo a folha virada entre vocês dois na mesa do fundo. “Eu entendo mais do que você imagina”, ela responde sem rodeio. “Não vou a lugar nenhum por causa disso. A gente vai no teu tempo.” Quando vocês saem para a garoa fina, o olhar dela continua perto e inteiro.';
      }
      if (partner === 'ethan') {
        return 'Ethan concorda na hora, sem tentar forçar graça para cobrir o momento. Ele dá um toque leve com o ombro no seu na calçada e mantém o tom sereno. “Obrigado por me dizer isso direito. Prefiro ir devagar contigo do que correr e estragar o que começou a fazer sentido.” Ele espera você dobrar o cachecol contra o vento e combina de mandar um oi mais tarde, sem cobrança nenhuma.';
      }
      return 'Lucas respira fundo e assente devagar, deixando a mão perto da sua no banco de madeira sem pressionar nem afastar. “Eu respeito isso de verdade”, ele responde calmo, olhando o rio correr devagar sob a ponte. “Não precisa decidir nada hoje. Só não some de mim quando a semana apertar de novo, tá?” Antes de vocês subirem a escada do parque, o cuidado entre os dois continua firme no ar frio.';
    },
    nextNodeId: 'a4_05f_parting_corner',
  },

  a4_05f_parting_corner: {
    id: 'a4_05f_parting_corner',
    sceneId: 'scene_26e_stay_close',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Esquina da High Street · Westbridge',
    timeLabel: 'Semana 4 · Sábado, 15:44',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Esquina da High Street',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const dating = Boolean(state.flags.romance_namorando);
      const partner = resolveAct4Partner(state);
      const partnerName = ACT4_PARTNER_LABELS[partner].bare;

      if (dating) {
        return `Na esquina onde os caminhos finalmente se separam, o céu já começa a escurecer atrás das chaminés de tijolo. ${partnerName} segura sua mão por mais dois segundos além do necessário, como se testar o peso novo desse gesto no ar frio ainda parecesse bom demais para soltar rápido. Só quando o primeiro poste pisca na rua paralela vocês se afastam devagar — e a certeza daquele último aperto continua morna nos seus dedos enquanto você dobra rumo a casa.`;
      }
      return `Na esquina onde os caminhos se separam sob a garoa mansa, nenhum dos dois apressa a despedida. ${partnerName} ajeita a alça da mochila e lança um último olhar sereno para ter certeza de que você está ${g === 'fem' ? 'inteira' : 'inteiro'} antes de atravessar a rua. A distância que vocês combinaram guardar ainda deixa um fio quente e nítido estendido no ar frio quando o primeiro poste acende ao longo da calçada.`;
    },
    nextNodeId: 'a4_05c_dusk_return',
  },

  a4_05b_bond_sabotaged: {
    id: 'a4_05b_bond_sabotaged',
    sceneId: 'scene_26_romance_moment',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 4 · Sábado, 14:53',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Corner Coffee',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (partner === 'lucas') {
        return 'O rosto do Lucas fecha na mesma hora. Ele desencosta o ombro devagar, dá um passo para trás na calçada molhada e apenas assente uma vez, sem tentar discutir. “Entendi. Desculpa atrapalhar teu sossego, então.” Antes mesmo de você responder qualquer coisa, ele abre o guarda-chuva e some para o lado da ponte, deixando só o barulho da água no toldo.';
      }
      if (partner === 'maya') {
        return 'A expressão da Maya endurece num segundo. Ela puxa o caderno de volta com um estalo seco, fecha a capa contra o peito e dá um passo para fora da faixa seca do toldo. “Erro meu”, ela corta no mesmo tom frio de quem fecha uma porta. “Bom ar pra você, então.” Ela enfia as mãos nos bolsos e atravessa a faixa sem olhar para trás.';
      }
      if (partner === 'ethan') {
        return 'O olhar aberto do Ethan apaga na hora e dá lugar àquela mesma máscara educada e distante de corredor. Ele dá um passo atrás sob a garoa, segura o copo perto do peito e força um aceno curto. “Justo. Foi mal insistir. Te vejo segunda por aí.” Ele dobra a esquina rápido, deixando o silêncio cair outra vez sobre a calçada.';
      }
      return `O rosto da Olivia fecha no mesmo instante. Ela puxa o fio do fone de volta devagar, enrola ao redor dos dedos sem olhar para você e dá um passo para trás na chuva fina. “Certo. Desculpa invadir teu espaço.” Ela abre o guarda-chuva com um clique seco e segue pela High Street, deixando você ${aloneAdj} sob o toldo.`;
    },
    nextNodeId: 'a4_05c_dusk_return',
  },

  a4_05c_dusk_return: {
    id: 'a4_05c_dusk_return',
    sceneId: 'scene_27_dusk_return',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Caminho de Casa · Westbridge',
    timeLabel: 'Semana 4 · Sábado, 19:22',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const dating = Boolean(state.flags.romance_namorando);
      const held = Boolean(
        state.flags.romance_act4_held ||
          state.flags.romance_act4_honest ||
          state.flags.romance_devagar ||
          dating,
      );
      if (dating) {
        return 'Passo o resto da tarde caminhando sem pressa pelas ruas de Westbridge enquanto os postes acendem em amarelo pálido contra o céu roxo do entardecer. A cada poucos passos, sinto o celular aquecer no bolso do casaco junto com a lembrança dos dedos entrelaçados na chuva — pela primeira vez em semanas, voltar para casa não parece entrar num quarto trancado.';
      }
      if (held) {
        return 'Passo o resto da tarde caminhando sem pressa pelas ruas de Westbridge enquanto os postes acendem em amarelo pálido contra o céu roxo do entardecer. Pela primeira vez em semanas, o peito não parece um quarto trancado — o calor daquela conversa ainda segura um espaço firme contra o frio da garoa quando dobro finalmente na minha rua.';
      }
      return 'Ando sem rumo até escurecer só para adiar a volta para casa. Os postes acendem em amarelo pálido sobre o asfalto molhado, e quanto mais eu caminho para longe do centro, mais a frase seca que escolhi responder no café volta a ecoar nos ouvidos, gelada e limpa como vidro.';
    },
    nextNodeId: 'a4_06_evening_frame',
  },

  a4_06_evening_frame: {
    id: 'a4_06_evening_frame',
    sceneId: 'scene_28_evening_frame',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 4 · Sábado, 19:40',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const dating = Boolean(state.flags.romance_namorando);
      const partner = resolveAct4Partner(state);
      const partnerName = ACT4_PARTNER_LABELS[partner].bare;

      const intro = dating
        ? `Você destranca a porta da frente com o celular ainda morno no bolso do casaco — a última mensagem de ${partnerName} acabou de acender na tela confirmando que vocês estão juntos de verdade — e, no segundo seguinte, ao tirar a chave da fechadura, seus olhos travam no meio da sala antes mesmo de acender o abajur.`
        : 'Quando você destranca a porta da frente e tira o casaco na entrada, seus olhos travam no meio da sala antes mesmo de acender o abajur.';

      return `${intro}\n\nO quadro antigo que estava apoiado em cima da caixa desde o primeiro dia da mudança — e que ainda estava lá, encostado na parede, quando você saiu às dez e meia da manhã — agora está pendurado na parede principal, ligeiramente torto, sustentado por um prego novo cravado no gesso claro. Há um pouco de pó branco no tapete logo abaixo.\n\nSua mãe aparece na porta da cozinha enxugando as mãos e jura que não encostou nele o dia inteiro; seu pai sai do escritório com a caneta ainda na mão garantindo que não levantou da mesa desde o almoço. Os dois olham da parede para você em silêncio — ninguém admite ter subido numa cadeira para pendurar o quadro.`;
    },
    nextNodeId: 'a4_07_ep4_aura_finale',
  },

  a4_07_ep4_aura_finale: {
    id: 'a4_07_ep4_aura_finale',
    sceneId: 'scene_28_evening_frame',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 4 · Sábado, 19:44',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const dating = Boolean(state.flags.romance_namorando);
      const held = Boolean(
        state.flags.romance_act4_held ||
          state.flags.romance_act4_honest ||
          state.flags.romance_devagar,
      );
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      const partner = resolveAct4Partner(state);
      const partnerBare = ACT4_PARTNER_LABELS[partner].bare;
      const partnerName = ACT4_PARTNER_LABELS[partner].withArticle;

      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';

      if (dating) {
        return `Que bonito esse namoro novo que você trouxe no bolso. Você passou a tarde inteira de mãos dadas na chuva achando que encontrou alguém para te salvar de Westbridge, e agora entra na sala com o celular quente enquanto encara um prego torto que ninguém aqui dentro admite ter batido no gesso. Olha para o pó branco no tapete e responde pra você ${selfPronoun}: você acha mesmo que ${partnerBare} vai ficar quando descobrir que você não lembra nem do que suas mãos fazem quando a luz apaga?`;
      }

      if (held) {
        return `Olha bem para esse prego torto no gesso e respira fundo. Você passou a tarde acreditando que segurou alguma coisa real lá fora com ${partnerName}, que o barulho tinha finalmente baixado porque alguém encostou o ombro no teu debaixo da chuva. Mas quem escreve no teu caderno enquanto você dorme? Quem abre rascunho no teu celular? Se você não lembra o que escreveu hoje cedo nem quem subiu numa cadeira para pendurar esse quadro na parede, talvez não seja mais você quem está no comando quando a luz apaga.`;
      }

      return `Você fechou a porta na cara de quem tentou chegar perto na rua, voltou para casa achando que pelo menos tinha controle sobre a própria distância — e agora fica aí ${stoppedAdj} olhando um prego novo no gesso que ninguém admite ter batido. Olha para o pó branco no tapete. Se você não lembra o que escreveu no próprio caderno nem quem pendurou esse quadro na parede, talvez faça tempo que não é você quem está no comando quando a luz apaga.`;
    },
    isEndOfAct4: true,
  },
};
