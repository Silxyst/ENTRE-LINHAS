import type { ChoiceOption, GameState, Gender, HotspotItem, RelationBand, StoryNode } from '../types';

export const ACT2_START_NODE_ID = 'a2_00_bedroom_tuesday';

function hasWarmBand(band: RelationBand | undefined): boolean {
  return band === 'familiar' || band === 'close';
}

function getOliviaProximity(state: GameState): RelationBand {
  const npcToProtag = state.relationships.olivia?.protagonist?.proximity;
  const protagToNpc = state.relationships.protagonist?.olivia?.proximity;
  if (npcToProtag === 'close' || protagToNpc === 'close') return 'close';
  if (npcToProtag === 'familiar' || protagToNpc === 'familiar') return 'familiar';
  if (npcToProtag === 'distant' && protagToNpc === 'distant') return 'distant';
  return protagToNpc ?? npcToProtag ?? 'distant';
}

function getOliviaTrust(state: GameState): RelationBand {
  const npcToProtag = state.relationships.olivia?.protagonist?.trust;
  const protagToNpc = state.relationships.protagonist?.olivia?.trust;
  if (npcToProtag === 'close' || protagToNpc === 'close') return 'close';
  if (npcToProtag === 'familiar' || protagToNpc === 'familiar') return 'familiar';
  return protagToNpc ?? npcToProtag ?? 'guarded';
}

function getSisterTrust(state: GameState): RelationBand {
  const npcToProtag = state.relationships.sister?.protagonist?.trust;
  const protagToNpc = state.relationships.protagonist?.sister?.trust;
  if (npcToProtag === 'close' || protagToNpc === 'close') return 'close';
  if (npcToProtag === 'guarded' || protagToNpc === 'guarded') return 'guarded';
  if (npcToProtag === 'distant' || protagToNpc === 'distant') return 'distant';
  return npcToProtag ?? protagToNpc ?? 'familiar';
}

function getSisterProximity(state: GameState): RelationBand {
  const npcToProtag = state.relationships.sister?.protagonist?.proximity;
  const protagToNpc = state.relationships.protagonist?.sister?.proximity;
  if (npcToProtag === 'close' || protagToNpc === 'close') return 'close';
  if (npcToProtag === 'guarded' || protagToNpc === 'guarded') return 'guarded';
  if (npcToProtag === 'distant' || protagToNpc === 'distant') return 'distant';
  return npcToProtag ?? protagToNpc ?? 'familiar';
}

const HIGH_STREET_AFTERNOON_HOTSPOTS: HotspotItem[] = [
  {
    id: 'mural_cafe',
    label: 'Mural do Corner Coffee',
    xPercent: 26,
    yPercent: 52,
    flagToSet: 'inspected_mural_cafe',
    description: () =>
      'Cortiça cheia de cartões escritos à mão: bicicleta usada à venda, quarto para alugar perto da estação, aula de violão nas quintas e um papel já desbotado procurando gente para o time de quiz de terça à noite.',
  },
  {
    id: 'vitrine_chuva',
    label: 'Vitrine sob a chuva',
    xPercent: 68,
    yPercent: 48,
    flagToSet: 'inspected_vitrine_chuva',
    description: () =>
      'O vidro da loja ao lado devolve a calçada molhada e gente passando rápido de capuz. De perto, dá pra ver o reflexo das duas xícaras vazias no balcão lá dentro e o toldo pingando bem na beira do meio-fio.',
  },
  {
    id: 'banco_rua',
    label: 'Banco molhado na calçada',
    xPercent: 66,
    yPercent: 72,
    flagToSet: 'inspected_banco',
    description: () =>
      'Um banco de madeira escura encostado no meio-fio da High Street, com as ripas brilhando de garoa e folhas úmidas de plátano coladas no assento vazio. Parece um daqueles lugares onde ninguém para entre outubro e março, só marca o passo apressado de quem passa ao lado.',
  },
];

const ETHAN_CHOICES: ChoiceOption[] = [
  {
    id: 'ethan_joke',
    text: () => '“Se o formulário aceitar ‘ainda decidindo desde os doze anos’, você já tá na frente.”',
    nextNodeId: 'a2_04a_joke',
    flagToSet: 'ethan_piada',
    relationShift: {
      from: 'protagonist',
      to: 'ethan',
      proximity: 'familiar',
    },
    auraDelta: { isolation: -2, disconnection: -1 },
    decisionId: 'dec_a2_ethan_futuro',
    auditNote:
      'Você entrou na brincadeira do Ethan em vez de cobrar resposta séria sobre o ano que vem.',
  },
  {
    id: 'ethan_press',
    text: () => '“Você tá fugindo da pergunta faz dois minutos. Ainda não escolheu nada, né?”',
    nextNodeId: 'a2_04b_press',
    flagToSet: 'ethan_cutucado',
    knowledgePair: {
      from: 'protagonist',
      to: 'ethan',
      fact: 'evita_falar_futuro',
    },
    relationShift: {
      from: 'protagonist',
      to: 'olivia',
      trust: 'familiar',
    },
    auraDelta: { disconnection: 1 },
    decisionId: 'dec_a2_ethan_futuro',
    auditNote:
      'Você cutucou a fuga do Ethan sobre faculdade e prazos, e a Olivia percebeu na hora.',
  },
  {
    id: 'ethan_quiet',
    text: () => 'Ficar só ouvindo os dois sem puxar assunto.',
    nextNodeId: 'a2_04c_quiet',
    flagToSet: 'ethan_distante',
    isNegativeOption: true,
    auraDelta: { isolation: 2, disconnection: 1 },
    decisionId: 'dec_a2_ethan_futuro',
    auditNote:
      'Você deixou a conversa correr entre os dois e ficou na borda, sem entrar na piada nem na cobrança.',
  },
];

const ETHAN_UCAS_CHOICES: ChoiceOption[] = [
  {
    id: 'ucas_quiet',
    text: () => 'Devolver o envelope dobrado sem comentar nada.',
    nextNodeId: 'a2_04g_tuesday_night_bedroom',
    flagToSet: 'ethan_ucas_devolvido',
    relationShift: {
      from: 'protagonist',
      to: 'ethan',
      trust: 'familiar',
    },
    decisionId: 'dec_a2_ethan_ucas',
    auditNote:
      'Você devolveu o envelope da UCAS dobrado no corredor sem expor nem cobrar o Ethan.',
  },
  {
    id: 'ucas_ask',
    text: () => '“Caiu da tua mochila. Já decidiu pelo menos o curso?”',
    nextNodeId: 'a2_04g_tuesday_night_bedroom',
    flagToSet: 'ethan_ucas_perguntado',
    knowledgePair: {
      from: 'protagonist',
      to: 'ethan',
      fact: 'envelope_ucas',
    },
    decisionId: 'dec_a2_ethan_ucas',
    auditNote:
      'Você devolveu o envelope e perguntou de leve se o Ethan já tinha escolhido o curso.',
  },
  {
    id: 'ucas_ignore',
    text: () => 'Deixar ele perceber sozinho e seguir pro armário.',
    nextNodeId: 'a2_04g_tuesday_night_bedroom',
    flagToSet: 'ethan_ucas_ignorado',
    isNegativeOption: true,
    auraDelta: { disconnection: 1 },
    decisionId: 'dec_a2_ethan_ucas',
    auditNote:
      'Você viu o envelope da UCAS no chão do corredor e seguiu para o armário sem avisar.',
  },
];

const MAYA_CHOICES: ChoiceOption[] = [
  {
    id: 'maya_direct',
    text: () => '“Não tô tentando puxar papo simpático. Só queria saber se o café daqui presta mesmo.”',
    nextNodeId: 'a2_07a_maya_direct',
    flagToSet: 'maya_conversa_direta',
    knowledgePair: {
      from: 'protagonist',
      to: 'maya',
      fact: 'Prefere conversa sem rodeio nem simpatia ensaiada.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'maya',
      proximity: 'familiar',
      trust: 'familiar',
    },
    auraDelta: { isolation: -2, disconnection: -1 },
    decisionId: 'dec_a2_maya_contato',
    auditNote:
      'Você cortou a gentileza automática e falou direto com a Maya em frente ao Corner Coffee.',
  },
  {
    id: 'maya_respect',
    text: () => '“Chuva chata hoje. Bom desenho aí, vou pegar um lugar lá dentro.”',
    nextNodeId: 'a2_07b_maya_respect',
    flagToSet: 'maya_espaco',
    isNegativeOption: true,
    knowledgePair: {
      from: 'protagonist',
      to: 'maya',
      fact: 'Desenha em um caderno gasto sob o toldo do Corner Coffee e não gosta de ser interrompida.',
    },
    relationShift: {
      from: 'maya',
      to: 'protagonist',
      trust: 'familiar',
    },
    decisionId: 'dec_a2_maya_contato',
    auditNote:
      'Você respeitou o espaço da Maya sem insistir e seguiu para a sua mesa.',
  },
];

export const ACT2_NODES: Record<string, StoryNode> = {
  a2_00_bedroom_tuesday: {
    id: 'a2_00_bedroom_tuesday',
    sceneId: 'scene_08_week2_bedroom',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Quarto',
    timeLabel: 'Semana 2 · Terça, 07:50',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Acordo antes do despertador tocar pela segunda vez, com a luz cinza entrando torta pela cortina do quarto novo. Pego o celular no criado-mudo e vejo a notificação de ontem às 23h14 — só duas linhas curtas do Leo pedindo desculpa pela demora e dizendo que a galera foi na praça no sábado. Bloqueio a tela antes de pensar numa resposta e desço para a sala.',
    nextNodeId: 'a2_01_week2_morning',
  },

  a2_01_week2_morning: {
    id: 'a2_01_week2_morning',
    sceneId: 'scene_08_week2_morning',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 2 · Terça, 08:12',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'sister', active: false },
    text: (_g: Gender, state: GameState) => {
      const boxesNote = state.flags.mg_caixas_organizadas
        ? 'Restam só duas caixas fechadas perto da estante, com fita já marcada por quarto.'
        : 'Ainda há três caixas encostadas perto da parede, mas já dá para atravessar a sala sem desviar de papelão.';
      return `Segunda semana em Westbridge. ${boxesNote} A sua irmã termina de amarrar o tênis perto da porta com a mochila pendurada num ombro só.`;
    },
    nextNodeId: 'a2_01b_sister_morning',
  },

  a2_01b_sister_morning: {
    id: 'a2_01b_sister_morning',
    sceneId: 'scene_08_week2_morning',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 2 · Terça, 08:13',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: (_g: Gender, state: GameState) => {
      const sisterTrust = getSisterTrust(state);
      const sisterProx = getSisterProximity(state);
      const sharedTea = Boolean(state.flags.irma_momento_juntos);
      const goodTea = Boolean(state.flags.mg_cha_perfeito);
      const foundPhones = Boolean(state.flags.mg_caixas_organizadas);

      if (sharedTea && goodTea && (hasWarmBand(sisterTrust) || sisterProx === 'close')) {
        return '“Tem pão de forma no armário de cima, não deixa queimar igual ontem. E se meu fone reserva sumir de novo da cozinha, não fui eu que larguei perto da chaleira. Vai pegar o ônibus das oito e vinte?”';
      }
      if (sharedTea && foundPhones) {
        return '“Pelo menos hoje não precisei revirar três caixas pra achar o carregador. Deixei a chave reserva no gancho verde se você voltar mais tarde.”';
      }
      if (sharedTea) {
        return '“Se for fazer chá hoje, vê se não torra o pão até sair fumaça. Tô indo andando até a esquina antes que o ônibus lote.”';
      }
      if (foundPhones && hasWarmBand(sisterTrust)) {
        return '“Meus fones ainda tão onde você deixou, então pelo menos não vou ouvir o pessoal do ônibus hoje. Tô saindo.”';
      }
      return '“Não mexe na mochila azul perto da escada, tá? Só peguei meu guarda-chuva. Te vejo à noite.”';
    },
    nextNodeId: 'a2_01c_morning_coffee_smell',
  },

  a2_01c_morning_coffee_smell: {
    id: 'a2_01c_morning_coffee_smell',
    sceneId: 'scene_08_week2_morning',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 2 · Terça, 08:16',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Antes de sair, o cheiro de café passado cedo ainda segura um resto de calor perto do corredor. A chave gira duas vezes na fechadura de ferro, num clique seco que ecoa na rua quieta, e o ar úmido dessa terça-feira bate no rosto já na soleira do degrau.',
    nextNodeId: 'a2_02_college_yard',
  },

  a2_02_college_yard: {
    id: 'a2_02_college_yard',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:04',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge Sixth Form College · Pátio',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'olivia', active: false },
    text: () =>
      'O pátio continua úmido de garoa fina, mas o caminho até o bloco principal já não parece estranho. Perto dos degraus de tijolo, Olivia fecha o zíper da jaqueta enquanto conversa com um garoto mais alto apoiado no corrimão.',
    nextNodeId: 'a2_02b_olivia_greet',
  },

  a2_02b_olivia_greet: {
    id: 'a2_02b_olivia_greet',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:05',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'olivia',
    speakerDisplay: () => 'Olivia Bennett',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'olivia', active: true },
    text: (_g: Gender, state: GameState) => {
      const oliviaProx = getOliviaProximity(state);
      const knowsMove = Boolean(state.flags.olivia_sabe_mudanca);

      if (knowsMove && hasWarmBand(oliviaProx)) {
        return 'Ela abre um sorriso fácil e dá um meio passo na sua direção, sem pressa de cortar a conversa. “Olha só, já não tá dobrando o corredor errado hoje. A segunda semana costuma ser menos confusa — e, se o dia apertar, você já sabe onde me achar perto do aquecedor.”';
      }
      if (knowsMove) {
        return '“Oi. Já conseguiu achar todas as salas sem a placa caída da secretaria? Se quiser, a gente sobe junto pelo corredor do bloco B.”';
      }
      if (hasWarmBand(oliviaProx)) {
        return '“Oi. Ainda sobrevivendo ao tempo de Westbridge?”';
      }
      return '“Bom dia. Tudo certo com a sala de hoje?”';
    },
    nextNodeId: 'a2_03_ethan_intro',
  },

  a2_03_ethan_intro: {
    id: 'a2_03_ethan_intro',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:07',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'olivia',
    speakerDisplay: () => 'Olivia Bennett',
    leftChar: { id: 'olivia', active: true },
    rightChar: { id: 'ethan', active: false },
    text: () =>
      '“Esse é o Ethan, do Year 13. Ele tá tentando me convencer desde as oito e meia de que dá pra escrever a inscrição da faculdade em uma tarde só no mês que vem.”',
    nextNodeId: 'a2_04_ethan_choice',
  },

  a2_04_ethan_choice: {
    id: 'a2_04_ethan_choice',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:08',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'ethan',
    speakerDisplay: () => 'Ethan Parker',
    leftChar: { id: 'olivia', active: false },
    rightChar: { id: 'ethan', active: true },
    text: () =>
      '“Prazer. Não escuta a Olivia, ela faz planilha até pra escolher sabor de sanduíche. Pessoal fica falando de universidade e ano que vem em outubro como se o mundo fosse acabar na sexta-feira. Eu ainda tenho tempo de sobra pra pensar nisso.”',
    choices: ETHAN_CHOICES,
    auraInterference: {
      mode: 'breathe',
      forcedNegativeChoiceId: 'ethan_quiet',
      whisper: 'Ninguém liga pra porra nenhuma do que você acha. Eles só estão te tolerando por educação — fecha a boca e não passa vergonha.',
    },
  },

  a2_04a_joke: {
    id: 'a2_04a_joke',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:10',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'ethan',
    speakerDisplay: () => 'Ethan Parker',
    leftChar: { id: 'olivia', active: false },
    rightChar: { id: 'ethan', active: true },
    text: () =>
      'Ele solta uma risada curta e real, inclinando o ombro mais perto por um instante com o olhar preso no seu antes de voltar para a Olivia. “Exatamente. Alguém finalmente entendeu meu método. Olha aí, Olivia, vou colocar isso na primeira linha do formulário só pra testar a banca — e depois você me ajuda a defender essa ideia.”',
    nextNodeId: 'a2_04_aura_remark',
  },

  a2_04b_press: {
    id: 'a2_04b_press',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:10',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'ethan',
    speakerDisplay: () => 'Ethan Parker',
    leftChar: { id: 'olivia', active: false },
    rightChar: { id: 'ethan', active: true },
    text: () =>
      '“Calma, chegou agora e já tá do lado dela? Tenho umas três ideias na cabeça, só não fico fazendo discurso no pátio antes da primeira aula. Vem, o sinal vai tocar.”',
    nextNodeId: 'a2_04_aura_remark',
  },

  a2_04c_quiet: {
    id: 'a2_04c_quiet',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:10',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'olivia',
    speakerDisplay: () => 'Olivia Bennett',
    leftChar: { id: 'olivia', active: true },
    rightChar: { id: 'ethan', active: false },
    text: () =>
      '“Tá bom, Ethan, depois você me mostra quando finalmente abrir o site. Vamos entrando antes que fechem a porta do bloco B.”',
    nextNodeId: 'a2_04_aura_remark',
  },

  a2_04_aura_remark: {
    id: 'a2_04_aura_remark',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:11',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      if (state.flags.ethan_distante) {
        return `Ficou igual um poste no canto sem abrir a boca, que papelão do caralho. Nem precisavam fingir que você tava ali — mais transparente que vidro, e ainda assim conseguiu parecer ${
          g === 'fem' ? 'esquisita' : 'esquisito'
        } pra porra.`;
      }
      if (state.flags.ethan_cutucado) {
        return `Você é insuportável quando tenta parecer ${
          g === 'fem' ? 'esperta' : 'esperto'
        }, sabia? Acabou de conhecer o cara e já chegou dando lição de moral igual ${
          g === 'fem' ? 'uma chata' : 'um chato'
        } do caralho. Deu pra ver na cara dele que já se arrependeu de ter te dado oi.`;
      }
      return `Que piadinha sem graça do caralho. Você fica forçando risada pra se enturmar e dá pena de ver — acha mesmo que virou ${
        g === 'fem' ? 'amiga' : 'amigo'
      } deles? Quando você virar as costas, os dois vão comentar o quanto você é ${
        g === 'fem' ? 'forçada' : 'forçado'
      } e carente.`;
    },
    nextNodeId: 'a2_04d_courtyard_breath',
  },

  a2_04d_courtyard_breath: {
    id: 'a2_04d_courtyard_breath',
    sceneId: 'scene_09_college_yard_week2',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Terça, 09:14',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) =>
      `Quando o sinal toca e as portas do bloco B engolem o resto dos grupos, não entro logo atrás. Sento por um minuto no banco de madeira úmida no canto do pátio, com as mãos enfiadas nos bolsos do casaco, ouvindo o vento passar pelas folhas quase secas antes de entrar ${
        g === 'fem' ? 'atrasada' : 'atrasado'
      } na sala.`,
    nextNodeId: 'a2_04e_corridor_ucas',
  },

  a2_04e_corridor_ucas: {
    id: 'a2_04e_corridor_ucas',
    sceneId: 'scene_09b_college_corridor_ucas',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 2 · Terça, 11:18',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge College · Corredor',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'ethan', active: true },
    text: () =>
      'Entre a segunda e a terceira aula, o corredor dos armários esvazia rápido. Na pressa de puxar um caderno da mochila aberta, Ethan deixa escorregar um envelope dobrado da UCAS — papel timbrado de inscrição universitária com metade dos campos preenchidos a lápis — bem perto da ponta do seu tênis.',
    nextNodeId: 'a2_04f_ucas_choice',
  },

  a2_04f_ucas_choice: {
    id: 'a2_04f_ucas_choice',
    sceneId: 'scene_09b_college_corridor_ucas',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 2 · Terça, 11:19',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge College · Corredor',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'ethan', active: true },
    text: () =>
      'Ethan fecha o zíper da mochila com o ombro encostado no armário de metal e ainda não notou o envelope no chão. Ele olha para você por cima do caderno, meio sem graça.',
    choices: ETHAN_UCAS_CHOICES,
  },

  a2_04g_tuesday_night_bedroom: {
    id: 'a2_04g_tuesday_night_bedroom',
    sceneId: 'scene_09c_tuesday_night_bedroom',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Quarto',
    timeLabel: 'Semana 2 · Terça, 21:40',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      let corridorNote =
        'Lembro do envelope no corredor do College antes de almoçar — do jeito que eu só passei direto pro armário sem falar nada, como se não quisesse esbarrar em assunto nenhum.';
      if (state.flags.ethan_ucas_devolvido) {
        corridorNote =
          'Ainda tenho na cabeça o gesto rápido do Ethan pegando o envelope dobrado da minha mão no corredor — os dedos dele encostando de leve nos meus e aquele segundo de silêncio em que ele baixou os ombros com um meio sorriso sem defesa nenhuma, só dizendo baixo que era bom ter alguém ali que não cobrava nada.';
      } else if (state.flags.ethan_ucas_perguntado) {
        corridorNote =
          'Fico pensando na resposta curta do Ethan sobre o envelope da UCAS no corredor — ele falou de dois cursos sem convicção nenhuma, mais para encerrar o assunto do que para escolher.';
      }

      return `Terça termina cedo neste quarto. ${corridorNote} A tela do celular acende uma vez em cima da escrivaninha só para mostrar o horário, sem mensagem nova de lugar nenhum, antes de apagar outra vez no silêncio do andar de cima.`;
    },
    nextNodeId: 'a2_05_high_street_afternoon',
  },

  a2_05_high_street_afternoon: {
    id: 'a2_05_high_street_afternoon',
    sceneId: 'scene_10_high_street_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 2 · Quinta, 15:40',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Corner Coffee',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'maya', active: false },
    text: () =>
      'No meio da tarde de quinta a chuva aperta na High Street e o asfalto fica espelhado perto da faixa de pedestres. Debaixo do toldo verde do Corner Coffee, uma garota de jaqueta larga apoia um caderno gasto no joelho e risca com grafite sem olhar pra rua.',
    hotspots: HIGH_STREET_AFTERNOON_HOTSPOTS,
    nextNodeId: 'a2_06_maya_encounter',
  },

  a2_06_maya_encounter: {
    id: 'a2_06_maya_encounter',
    sceneId: 'scene_10_high_street_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 2 · Quinta, 15:48',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Corner Coffee',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'maya', active: false },
    text: () =>
      'Quando você se aproxima da entrada do café, ela fecha o caderno só pela metade, deixando o lápis preso entre as folhas. Maya Collins tem o crachá do primeiro ano do College enfiado no bolso lateral da mochila, mas claramente não está ali procurando companhia.',
    nextNodeId: 'a2_07_maya_choice',
  },

  a2_07_maya_choice: {
    id: 'a2_07_maya_choice',
    sceneId: 'scene_10_high_street_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 2 · Quinta, 15:48',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'maya',
    speakerDisplay: () => 'Maya Collins',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'maya', active: true },
    text: () =>
      '“Se for perguntar o que eu tô desenhando, nem começa. A porta do café tá logo ali.”',
    choices: MAYA_CHOICES,
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'maya_respect',
      whisper: 'Ela já te deu um fora na cara dura, porra. Vai ficar se humilhando na chuva ou vai entrar antes de passar mais vergonha?',
    },
  },

  a2_07a_maya_direct: {
    id: 'a2_07a_maya_direct',
    sceneId: 'scene_10_high_street_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 2 · Quinta, 15:50',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'maya',
    speakerDisplay: () => 'Maya Collins',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'maya', active: true },
    text: () =>
      'Um canto da boca dela cede num sorriso quase escondido, e ela recua meio passo para abrir espaço sob o toldo seco ao lado dela. “O filtrado é decente. O cappuccino sai aguado depois das três. Sou a Maya. E valeu por não fingir interesse no meu caderno.”',
    nextNodeId: 'a2_07c_maya_sketches',
  },

  a2_07b_maya_respect: {
    id: 'a2_07b_maya_respect',
    sceneId: 'scene_10_high_street_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 2 · Quinta, 15:50',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'maya',
    speakerDisplay: () => 'Maya Collins',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'maya', active: true },
    text: () =>
      '“É. Boa sorte com a mesa lá dentro.”',
    nextNodeId: 'a2_07c_maya_sketches',
  },

  a2_07c_maya_sketches: {
    id: 'a2_07c_maya_sketches',
    sceneId: 'scene_10_high_street_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 2 · Quinta, 15:52',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'maya',
    speakerDisplay: () => 'Maya Collins',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'maya', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.maya_conversa_direta) {
        return 'Ela vira uma folha do caderno com o polegar antes de guardar o lápis no bolso — perto o bastante para você notar o cheiro de grafite e tecido úmido de chuva — deixando ver o traço firme da papelaria fechada na esquina e da antiga banca de jornal em frente ao ponto. “Tô rabiscando as fachadas da High Street antes que troquem todas por loja de celular. Ninguém daqui repara quando uma porta fecha de vez.”';
      }
      return 'Antes de você puxar a maçaneta do café, Maya abre mais uma vez o caderno só para conferir o ângulo da rua oposta — meia página tomada por toldos antigos e vitrines já vazias de Westbridge. “Todo mês fecha uma fachada velha nessa calçada”, ela murmura quase para a chuva, “e semana seguinte ninguém nem lembra o que tinha antes.”';
    },
    nextNodeId: 'a2_07_aura_remark',
  },

  a2_07_aura_remark: {
    id: 'a2_07_aura_remark',
    sceneId: 'scene_10_high_street_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Corner Coffee',
    timeLabel: 'Semana 2 · Quinta, 15:53',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      if (state.flags.maya_espaco) {
        return 'Que covarde do caralho. Ela te chutou da porta com duas frases e você ainda saiu abanando o rabo desejando bom desenho? Engole o orgulho e entra logo antes que ela ria da sua cara.';
      }
      return `Para de se enganar, caralho. Ela respondeu duas linhas secas só pra você parar de encher o saco dela — esse papel de ${
        g === 'fem' ? 'durona indiferente' : 'durão indiferente'
      } não engana ninguém, você tá morrendo de vontade de ser ${
        g === 'fem' ? 'aceita' : 'aceito'
      } e é ridículo de assistir.`;
    },
    nextNodeId: 'a2_08_offscreen_college',
  },

  a2_08_offscreen_college: {
    id: 'a2_08_offscreen_college',
    sceneId: 'scene_11_offscreen_college',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 2 · Quinta, 16:15',
    period: 'afternoon',
    atmosphere: 'quiet-offscreen',
    isOffscreen: true,
    offscreenTitle: 'Enquanto isso — Pátio do College',
    speaker: 'narrator',
    speakerDisplay: () => 'Enquanto isso · Pátio do College',
    leftChar: { id: 'olivia', active: true },
    rightChar: { id: 'ethan', active: true },
    text: (_g: Gender, state: GameState) => {
      const pressed = Boolean(state.flags.ethan_cutucado);
      const joked = Boolean(state.flags.ethan_piada);
      const ucasReturned = Boolean(state.flags.ethan_ucas_devolvido);
      const ucasAsked = Boolean(state.flags.ethan_ucas_perguntado);
      const oliviaKnowsMove = Boolean(state.flags.olivia_sabe_mudanca);
      const oliviaTrust = getOliviaTrust(state);

      let ethanOpening =
        'No pátio quase vazio depois da última aula, Ethan gira o molho de chaves no dedo por um segundo antes de guardar a mão no bolso.';
      if (pressed) {
        ethanOpening =
          'No pátio quase vazio depois da última aula, Ethan encosta no muro perto das bicicletas e solta o ar devagar. “O pessoal novo repara rápido demais, né? Todo mundo aqui parece que já tem roteiro pronto pro ano que vem, e eu nem sei se quero sair de Westbridge.”';
      } else if (joked) {
        ethanOpening =
          'No pátio quase vazio depois da última aula, o sorriso rápido de Ethan dura só até o portão bater lá atrás. “Foi bom rir na terça, mas sério: todo mundo da nossa turma já sabe o que vai colocar na inscrição, e eu continuo enrolando.”';
      } else {
        ethanOpening =
          'No pátio quase vazio depois da última aula, Ethan para de brincar com as chaves por alguns segundos. “Todo mundo já tá fechando lista de curso e eu não faço ideia do que botar naquela folha.”';
      }

      let ucasBeat = '';
      if (ucasReturned) {
        ucasBeat =
          ' Ele bate de leve no bolso lateral da mochila onde guardou o envelope dobrado. “Pelo menos quem achou meu formulário no corredor terça devolveu na moral, sem ficar dando sermão.”';
      } else if (ucasAsked) {
        ucasBeat =
          ' Ele mexe na alça da mochila sem olhar direto pra Olivia. “Até o envelope da UCAS caiu no corredor na terça e me perguntaram qual curso eu ia escolher — aí bateu que eu tava só empurrando papel vazio pra lá e pra cá.”';
      }

      const oliviaBoundary = oliviaKnowsMove || hasWarmBand(oliviaTrust)
        ? ucasReturned || ucasAsked
          ? 'Olivia puxa a alça da mochila pro ombro e sorri de lado. “É um começo. Se quiser olhar os cursos amanhã na biblioteca antes do almoço, eu vou junto. Mas eu não vou escolher por você.”'
          : 'Olivia puxa a alça da mochila pro ombro. “Ethan, para de jogar isso pra mim. Se quiser olhar os cursos amanhã na biblioteca, eu vou junto. Mas eu não vou escolher por você.”'
        : 'Olivia olha o relógio acima da porta do bloco e bufa curto. “Te mando os prazos hoje à noite, tá? Só não espera que eu monte a lista por você amanhã.”';

      return `${ethanOpening}${ucasBeat}\n\n${oliviaBoundary}`;
    },
    nextNodeId: 'a2_09_evening_rain_edge',
  },

  a2_09_evening_rain_edge: {
    id: 'a2_09_evening_rain_edge',
    sceneId: 'scene_12_evening_rain_edge',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 2 · Quinta, 22:05',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const cafeNote = state.flags.mg_caderno_cafe
        ? 'Em cima da mesa, o caderno que abri mais cedo no café ainda tem duas páginas secando da garoa na beira da capa.'
        : 'Minha mochila ainda tá encostada perto do cabideiro, pesada de apostila e umidade da rua.';

      const ethanKey = state.flags.ethan_cutucado
        ? 'cutucado'
        : state.flags.ethan_piada
          ? 'piada'
          : 'distante';
      const mayaKey = state.flags.maya_conversa_direta ? 'direta' : 'espaco';

      const eveningCombinations: Record<string, string> = {
        'cutucado:direta':
          'Falei direto demais duas vezes nessa semana — primeiro cobrando uma resposta do Ethan no pátio na terça, depois cortando o gelo com a Maya na porta do café hoje. Pelo menos ninguém ficou no teatro educado de sempre.',
        'cutucado:espaco':
          'Na terça apertei o Ethan onde ele claramente não queria mexer; hoje fiz o oposto e deixei a Maya quieta debaixo do toldo com o caderno dela. Dá pra sentir quem quer conversa e quem só quer passar ileso pela semana.',
        'piada:direta':
          'Entrei na piada do Ethan pra aliviar o clima na terça, mas hoje na porta do café preferi falar sem rodeio com a Maya. Um ri pra escapar do assunto; a outra agradece quando ninguém finge simpatia.',
        'piada:espaco':
          'Na terça acompanhei a brincadeira do Ethan no pátio e hoje deixei a Maya em paz na calçada do café. Cada pessoa por aqui parece guardar um pedaço diferente atrás da porta.',
        'distante:direta':
          'Passei pelo pátio na terça só ouvindo o Ethan e a Olivia discutirem prazo, mas hoje na porta do café resolvi responder à altura pra Maya. Foi a única conversa da semana em que ninguém desviou o olhar.',
        'distante:espaco':
          'Passei pela terça e por esta quinta quase sem deixar marca nenhuma — só escutando o Ethan enrolar no pátio e deixando a Maya no canto dela debaixo da chuva na frente do café.',
      };

      const dayLine = eveningCombinations[`${ethanKey}:${mayaKey}`];

      return `${cafeNote} A casa já entrou no silêncio de fim de noite, só a geladeira zumbindo baixo na cozinha.\n\n${dayLine} Quando apago a luz da sala, olho de relance para o vidro escuro da janela antes de subir. Lá fora, o poste da esquina corta a chuva em linhas tortas, e o reflexo no canto do vidro demora meio segundo a mais para apagar junto com o abajur.`;
    },
    nextNodeId: 'a2_10_ep2_aura_finale',
  },

  a2_10_ep2_aura_finale: {
    id: 'a2_10_ep2_aura_finale',
    sceneId: 'scene_12_evening_rain_edge',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 2 · Quinta, 22:08',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const novatoLabel = g === 'fem' ? 'a novata metida' : 'o novato metido';
      const caladoLabel = g === 'fem' ? 'calada' : 'calado';
      const ethanCut = state.flags.ethan_cutucado
        ? `O Ethan já deve estar rindo com a Olivia de como ${novatoLabel} chegou cobrando prazo sem nem saber onde fica o próprio armário`
        : state.flags.ethan_piada
          ? 'O Ethan sorriu por dois segundos pra tua piadinha boba e voltou pras próprias dúvidas assim que você virou a esquina — nem a Olivia caiu nessa de que você já faz parte do grupo'
          : 'A Olivia e o Ethan nem notaram quando você saiu do pátio — você podia ter evaporado no meio da conversa e os dois não iam nem parar a frase';

      const mayaCut = state.flags.maya_conversa_direta
        ? 'E não se ilude com aquelas duas linhas secas da Maya na chuva: ela só te deu o nome do café pra você sair de cima do caderno dela'
        : `E a Maya? Te despachou da porta do café com três palavras e você ainda saiu ${caladoLabel} achando que foi educação`;

      const aloneLabel = g === 'fem' ? 'sozinha' : 'sozinho';
      return `Segunda semana inteira e é isso que você leva pro quarto? ${ethanCut}. ${mayaCut}.\n\nNinguém em Westbridge tá abrindo espaço pra você — eles só estão te tolerando até enjoarem da tua cara. Vai dormir ${aloneLabel} no escuro, porque amanhã eles continuam com a vida deles e você continua tentando caber onde ninguém te chamou.`;
    },
    isEndOfAct2: true,
  },
};
