import type { ChoiceOption, GameState, Gender, HotspotItem, RelationBand, StoryNode } from '../types';

export const ACT3_START_NODE_ID = 'a3_01_sunday_bedroom';
export const DREAM_START_NODE_ID = 'a3_11a_dream_street';

function hasWarmBand(band: RelationBand | undefined): boolean {
  return band === 'familiar' || band === 'close';
}

function getOliviaWarmth(state: GameState): boolean {
  const toProtag = state.relationships.olivia?.protagonist;
  const fromProtag = state.relationships.protagonist?.olivia;
  return (
    Boolean(state.flags.olivia_sabe_mudanca) ||
    hasWarmBand(toProtag?.proximity) ||
    hasWarmBand(fromProtag?.proximity) ||
    hasWarmBand(toProtag?.trust) ||
    hasWarmBand(fromProtag?.trust)
  );
}

function getMayaWarmth(state: GameState): boolean {
  const toProtag = state.relationships.maya?.protagonist;
  const fromProtag = state.relationships.protagonist?.maya;
  return (
    Boolean(state.flags.maya_conversa_direta) ||
    hasWarmBand(toProtag?.proximity) ||
    hasWarmBand(fromProtag?.proximity)
  );
}

function getFatherWarmth(state: GameState): boolean {
  const toProtag = state.relationships.father?.protagonist;
  const fromProtag = state.relationships.protagonist?.father;
  return (
    Boolean(state.flags.pai_perguntou_sono) ||
    Boolean(state.flags.pai_humor_tomada) ||
    toProtag?.proximity === 'close' ||
    fromProtag?.proximity === 'close' ||
    toProtag?.trust === 'close' ||
    fromProtag?.trust === 'close'
  );
}

const PARK_HOTSPOTS: HotspotItem[] = [
  {
    id: 'agua_rio',
    label: 'Água cinzenta do rio',
    xPercent: 30,
    yPercent: 62,
    flagToSet: 'inspected_agua_rio',
    description: (_g: Gender, state: GameState) => {
      const heavyAura =
        state.aura.isolation + state.aura.disconnection + state.aura.selfNegation >= 7;
      if (heavyAura) {
        return 'A correnteza escura passa rente ao muro de pedra levando folhas molhadas sem fazer barulho. Olhar para a água parada nas bordas dá a sensação incômoda de que a cidade inteira continua correndo no mesmo ritmo enquanto você só observa da margem.';
      }
      return 'A água turva do rio corre devagar entre as pedras da margem, carregando folhas de plátano e pequenos galhos. O cheiro frio de barro molhado mistura com o vento úmido que sobe da ponte.';
    },
  },
  {
    id: 'banco_iniciais',
    label: 'Banco com iniciais antigas',
    xPercent: 56,
    yPercent: 68,
    flagToSet: 'inspected_banco_iniciais',
    description: () =>
      'As tábuas escuras do banco estão úmidas nas pontas e secas no meio, sob a copa baixa de um salgueiro. Perto do encosto, duas ou três iniciais riscadas a canivete há anos já perderam a cor e quase somem nos veios da madeira. Quando você senta ali e abre o caderno no colo, trava por um segundo: no rodapé da folha, na sua própria letra firme, há uma linha curta que você não lembra de ter escrito — “não olha pro vidro depois das nove”.',
  },
  {
    id: 'ponte_pedra',
    label: 'Ponte de pedra ao fundo',
    xPercent: 78,
    yPercent: 40,
    flagToSet: 'inspected_ponte_pedra',
    description: () =>
      'Dois arcos de pedra cinza ligam a trilha do parque ao outro lado de Westbridge. De vez em quando alguém cruza de bicicleta com a gola levantada contra o vento, sumindo atrás das árvores antes mesmo do som dos pneus acabar.',
  },
];

const DREAM_STREET_HOTSPOTS: HotspotItem[] = [
  {
    id: 'vitrine_sonho',
    label: 'Vitrine apagada',
    xPercent: 34,
    yPercent: 54,
    flagToSet: 'inspected_vitrine_sonho',
    description: () =>
      'As luzes da loja estão mortas e a grade interna já desceu até a metade. No vidro escuro, seu contorno aparece com nitidez estranha, mas o reflexo parece demorar meio segundo para acompanhar o passo quando você muda o peso do corpo.',
  },
  {
    id: 'poste_sonho',
    label: 'Poste na calçada vazia',
    xPercent: 64,
    yPercent: 44,
    flagToSet: 'inspected_poste_sonho',
    description: () =>
      'Um cone de luz fria recorta apenas o meio-fio úmido e um trecho curto de asfalto brilhante. Logo acima da calçada, a placa metálica pregada no muro está completamente limpa, sem nome de rua nenhum escrito nela.',
  },
];

const DREAM_CORRIDOR_HOTSPOTS: HotspotItem[] = [
  {
    id: 'relogio_parado',
    label: 'Relógio na parede',
    xPercent: 36,
    yPercent: 32,
    flagToSet: 'inspected_relogio_parado',
    description: () =>
      'O mostrador redondo acima dos armários está pálido e sem tique-taque. Os ponteiros ficam travados no mesmo ângulo, como se a noite inteira coubesse dentro de um único segundo que não termina de passar.',
  },
];

const NOAH_CONFLICT_CHOICES: ChoiceOption[] = [
  {
    id: 'noah_defend_lucas',
    text: () =>
      '“Espera aí. A ideia do Lucas de ouvir gente do bairro faz sentido pro tema. Dá pra dividir as duas partes sem descartar o que ele trouxe.”',
    nextNodeId: 'a3_04a_defend_lucas',
    flagToSet: 'noah_defendeu_lucas',
    knowledgePair: {
      from: 'protagonist',
      to: 'lucas',
      fact: 'Defendeu a sugestão dele quando Noah tentou fechar o cronograma sozinho.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'lucas',
      proximity: 'familiar',
      trust: 'familiar',
    },
    auraDelta: { isolation: -2, disconnection: -1 },
    decisionId: 'dec_a3_noah_conflito',
    auditNote:
      'Você entrou no meio da conversa para sustentar a ideia do Lucas quando Noah cortou ele no corredor.',
  },
  {
    id: 'noah_challenge',
    text: () =>
      '“Você montou o cronograma inteiro antes mesmo de perguntar o que a gente acha. Trabalho em grupo não funciona assim.”',
    nextNodeId: 'a3_04b_challenge_noah',
    flagToSet: 'noah_desafiado',
    knowledgePair: {
      from: 'protagonist',
      to: 'noah',
      fact: 'Questionou diretamente o controle unilateral dele sobre o grupo.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'noah',
      proximity: 'guarded',
      trust: 'guarded',
    },
    auraDelta: { resentment: 1, isolation: -1 },
    decisionId: 'dec_a3_noah_conflito',
    auditNote:
      'Você confrontou Noah diretamente por ter tomado conta do cronograma sem consultar o grupo.',
  },
  {
    id: 'noah_calado',
    text: () => 'Olhar para o caderno em silêncio e deixar Noah fechar a divisão sozinho.',
    nextNodeId: 'a3_04c_stay_silent',
    flagToSet: 'noah_calado',
    isNegativeOption: true,
    relationShift: {
      from: 'protagonist',
      to: 'lucas',
      proximity: 'distant',
      trust: 'guarded',
    },
    auraDelta: { isolation: 2, selfNegation: 2, disconnection: 1 },
    decisionId: 'dec_a3_noah_conflito',
    auditNote:
      'Você engoliu o desconforto e deixou Noah assumir o comando inteiro sem responder.',
  },
];

const PARK_CHOICES: ChoiceOption[] = [
  {
    id: 'park_honesto',
    text: () =>
      '“Pra falar a verdade, tá mais pesado do que eu achei que ia ser. Quase um mês e eu ainda sinto que tô ocupando lugar emprestado.”',
    nextNodeId: 'a3_07c_park_after',
    flagToSet: 'park_abriu_lucas',
    knowledgePair: {
      from: 'protagonist',
      to: 'lucas',
      fact: 'Admitiu perto do rio que a adaptação em Westbridge está pesando mais do que parece.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'lucas',
      proximity: 'close',
      trust: 'familiar',
    },
    auraDelta: { isolation: -3, disconnection: -2 },
    decisionId: 'dec_a3_park_lucas',
    auditNote:
      'No banco do Riverside Park, você baixou a guarda por um minuto e contou a verdade para o Lucas.',
  },
  {
    id: 'park_fechar',
    text: () =>
      '“Tá tranquilo, só cansaço de fim de tarde mesmo. Já tô acostumando com a rotina daqui.”',
    nextNodeId: 'a3_07c_park_after',
    flagToSet: 'park_fechou',
    isNegativeOption: true,
    relationShift: {
      from: 'protagonist',
      to: 'lucas',
      proximity: 'guarded',
      trust: 'guarded',
    },
    auraDelta: { isolation: 2, selfNegation: 2, disconnection: 1 },
    decisionId: 'dec_a3_park_lucas',
    auditNote:
      'Você deu a resposta educada de sempre no parque e fechou a conversa antes que fosse além.',
  },
];

const FATHER_EVENING_CHOICES: ChoiceOption[] = [
  {
    id: 'father_honest',
    text: () =>
      '“Não sei, pai. Parece que todo mundo lá já tem história pronta e eu fico tentando adivinhar onde pisar pra não atrapalhar.”',
    nextNodeId: 'a3_08c_father_reply',
    flagToSet: 'pai_conversa_honesta',
    knowledgePair: {
      from: 'protagonist',
      to: 'father',
      fact: 'Dividiu com o pai o peso de ainda se sentir deslocado em Westbridge.',
    },
    relationShift: {
      from: 'protagonist',
      to: 'father',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -3, selfNegation: -2, disconnection: -2 },
    decisionId: 'dec_a3_pai_noite',
    auditNote:
      'Você falou aberto com seu pai na sala sobre o peso de ainda não se sentir parte do lugar.',
  },
  {
    id: 'father_fine',
    text: () =>
      '“Tá tudo bem, pai. Só semana cheia de trabalho no College mesmo, nada demais.”',
    nextNodeId: 'a3_08c_father_reply',
    flagToSet: 'pai_disse_tudo_bem',
    isNegativeOption: true,
    relationShift: {
      from: 'protagonist',
      to: 'father',
      proximity: 'familiar',
      trust: 'guarded',
    },
    auraDelta: { selfNegation: 2, disconnection: 2 },
    decisionId: 'dec_a3_pai_noite',
    auditNote:
      'Você respondeu que estava tudo bem para não colocar mais um peso em cima do seu pai.',
  },
];

export const ACT3_NODES: Record<string, StoryNode> = {
  a3_01_sunday_bedroom: {
    id: 'a3_01_sunday_bedroom',
    sceneId: 'scene_13_sunday_bedroom',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Quarto',
    timeLabel: 'Semana 4 · Domingo, 22:15',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Quarto',
    leftChar: { id: 'protagonist', active: false },
    text: () =>
      'Quase um mês desde a chegada a Westbridge. A mala de lona já foi guardada no alto do guarda-roupa, mas as paredes do quarto continuam lisas, só com a luminária baixa acesa sobre a escrivaninha. Lá embaixo a casa entrou no silêncio de domingo à noite, com o relógio da cozinha marcando o tempo devagar e uma garoa fina batendo na calha do telhado. Em cima do caderno fechado, a tela do celular acende sozinha.',
    nextNodeId: 'a3_01b_leo_message',
  },

  a3_01b_leo_message: {
    id: 'a3_01b_leo_message',
    sceneId: 'scene_13_sunday_bedroom',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Quarto',
    timeLabel: 'Semana 4 · Domingo, 22:17',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Dez dias sem uma única mensagem da cidade antiga, e agora aparece o nome do Leo na tela clara demais pro quarto escuro: "E aí, sobreviveu aí?". Fico olhando o cursor piscar na caixa de texto com o polegar parado em cima do teclado, tentando decidir quanto cabe em duas linhas sem parecer drama.',
    nextNodeId: 'a3_01c_after_message',
  },

  a3_01c_after_message: {
    id: 'a3_01c_after_message',
    sceneId: 'scene_13_sunday_bedroom',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Quarto',
    timeLabel: 'Semana 4 · Domingo, 22:21',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      if (state.flags.mg_msg_verdade) {
        return `Deixo a resposta ir antes de me arrepender e apagar de novo. Não escrevi nada grandioso, só que ainda é estranho passar o intervalo sem saber direito onde encostar. O celular vibra uma vez com a confirmação de envio, e por um segundo o peito pesa menos, mesmo sabendo que amanhã cedo a vida dele continua acontecendo a horas de distância.`;
      }
      if (state.flags.mg_msg_seca) {
        return `Mandei só duas palavras curtas dizendo que tá tudo corrido por causa das aulas. É mais fácil do que explicar por mensagem o gosto de entrar numa cantina onde ninguém ainda chama teu nome sem pensar. O "visualizado" demora pra aparecer, e eu largo o aparelho virado pra baixo na escrivaninha.`;
      }
      if (state.flags.mg_msg_apagada) {
        return `Escrevi metade de um parágrafo sincero e apaguei letra por letra até sobrar só o cursor vazio. Se eu mandar isso agora, vou virar ${
          g === 'fem' ? 'a garota' : 'o cara'
        } que só aparece pra reclamar da mudança enquanto todo mundo lá segue normal. Bloqueio a tela sem responder nada hoje.`;
      }
      return 'Fico mais alguns segundos olhando para a notificação antes de bloquear o celular. Responder direito exigiria explicar coisa demais para caber numa tela antes de dormir.';
    },
    nextNodeId: 'a3_02_corridor_chloe',
  },

  a3_02_corridor_chloe: {
    id: 'a3_02_corridor_chloe',
    sceneId: 'scene_14_monday_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Segunda, 09:15',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe Martin',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'chloe', active: true },
    text: (g: Gender) =>
      `“Se você bater na porta desse armário mais uma vez, ele vai pedir transferência de bloco. Puxa a trava pra cima antes de girar a chave, ${
        g === 'fem' ? 'novata' : 'novato'
      }. Sou a Chloe, do Year 13. Se esse cadeado abrir antes do sinal, já dá pra considerar uma segunda-feira acima da média em Westbridge.”`,
    nextNodeId: 'a3_02b_chloe_fade',
  },

  a3_02b_chloe_fade: {
    id: 'a3_02b_chloe_fade',
    sceneId: 'scene_14_monday_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Segunda, 09:17',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'chloe', active: false },
    text: () =>
      'A trava realmente cede de primeira quando puxo pra cima. Quando olho pro lado pra agradecer, Chloe já está dobrando o fim do corredor com dois copos de papel na mão e o cabelo preso de qualquer jeito, deixando para trás uma sensação rara de que nem todo mundo aqui anda com um roteiro rígido debaixo do braço.',
    nextNodeId: 'a3_03_group_noah_lucas',
  },

  a3_03_group_noah_lucas: {
    id: 'a3_03_group_noah_lucas',
    sceneId: 'scene_14_monday_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Segunda, 09:24',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge College · Corredor',
    leftChar: { id: 'noah', active: false },
    rightChar: { id: 'lucas', active: false },
    text: () =>
      'Logo depois da primeira aula, a professora divide a turma em trios para o projeto de estudos locais. Antes que você alcance a carteira do fundo, Noah Williams, sempre com a pasta alinhada na beira da mesa e a caneta destampada, puxa duas cadeiras perto da área de estudo do corredor. Do outro lado, Lucas Reed segura um caderno cheio de post-its tortos, esperando uma brecha para falar sem interromper.',
    nextNodeId: 'a3_04_noah_conflict',
  },

  a3_04_noah_conflict: {
    id: 'a3_04_noah_conflict',
    sceneId: 'scene_14_monday_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Segunda, 09:27',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'noah',
    speakerDisplay: () => 'Noah Williams',
    leftChar: { id: 'lucas', active: false },
    rightChar: { id: 'noah', active: true },
    text: () =>
      '“Lucas, para de tentar enfiar entrevista de rua no meio disso. A banca quer dado objetivo e referência fechada, não conversa solta de morador. Eu já separei o cronograma da semana em três partes: vocês dois trazem os levantamentos até quarta cedo e eu monto o roteiro final da apresentação. Fecha assim pra ninguém perder nota.”',
    choices: NOAH_CONFLICT_CHOICES,
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'noah_calado',
      whisper: 'Fica na sua, idiota. Você acabou de chegar, vai passar vergonha discutindo com ele.',
    },
  },

  a3_04a_defend_lucas: {
    id: 'a3_04a_defend_lucas',
    sceneId: 'scene_14_monday_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Segunda, 09:29',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'lucas',
    speakerDisplay: () => 'Lucas Reed',
    leftChar: { id: 'noah', active: false },
    rightChar: { id: 'lucas', active: true },
    text: () =>
      '“É, eu já tinha até separado duas perguntas curtas pra não tomar tempo... Valeu. Se o Noah cuidar dos gráficos, a gente junta as duas coisas na terça sem atrasar nada.”',
    nextNodeId: 'a3_04_aura_remark',
  },

  a3_04b_challenge_noah: {
    id: 'a3_04b_challenge_noah',
    sceneId: 'scene_14_monday_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Segunda, 09:29',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'noah',
    speakerDisplay: () => 'Noah Williams',
    leftChar: { id: 'lucas', active: false },
    rightChar: { id: 'noah', active: true },
    text: () =>
      '“Eu não tô tentando mandar em ninguém, só não quero ver minha média cair porque o grupo ficou batendo cabeça. Traz o que você acha que funciona pra sala de estudo amanhã às duas e a gente vê no painel.”',
    nextNodeId: 'a3_04_aura_remark',
  },

  a3_04c_stay_silent: {
    id: 'a3_04c_stay_silent',
    sceneId: 'scene_14_monday_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Segunda, 09:29',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'noah',
    speakerDisplay: () => 'Noah Williams',
    leftChar: { id: 'lucas', active: false },
    rightChar: { id: 'noah', active: true },
    text: () =>
      '“Ótimo, fechado então. Amanhã às duas e vinte na sala de estudo do corredor eu trago o painel em branco pra gente já travar a ordem dos tópicos.”',
    nextNodeId: 'a3_04_aura_remark',
  },

  a3_04_aura_remark: {
    id: 'a3_04_aura_remark',
    sceneId: 'scene_14_monday_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Segunda, 09:31',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      if (state.flags.noah_defendeu_lucas) {
        return `Olha só que ${
          g === 'fem' ? 'heroína' : 'herói'
        } de corredor. Mal sabe o nome de metade da sala e já saiu comprando briga por um garoto que mal consegue terminar uma frase. O Noah já marcou tua cara como peso morto, e o Lucas só vai sorrir sem jeito quando a nota cair no teu colo.`;
      }
      if (state.flags.noah_desafiado) {
        return `Parabéns, conseguiu transformar um trabalho idiota numa guerrinha de ego em menos de dois minutos. Agora ele vai ficar esperando qualquer erro teu só pra provar que ${
          g === 'fem' ? 'a novata metida' : 'o novato metido'
        } só sabe reclamar sem entregar nada.`;
      }
      return `Ficou ${
        g === 'fem' ? 'quietinha' : 'quietinho'
      } olhando pro caderno enquanto o cara pisava no moleque do lado, né? Que covardia patética. Nem pra abrir a boca você serve quando o clima aperta. Amanhã você vai lá obedecer o cronograma dele igual ${
        g === 'fem' ? 'uma figurante' : 'um figurante'
      } de papelão.`;
    },
    nextNodeId: 'a3_05_study_session',
  },

  a3_05_study_session: {
    id: 'a3_05_study_session',
    sceneId: 'scene_15_tuesday_study',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Sala de Estudo',
    timeLabel: 'Semana 4 · Terça, 14:20',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'noah',
    speakerDisplay: () => 'Noah Williams',
    leftChar: { id: 'lucas', active: false },
    rightChar: { id: 'noah', active: true },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.noah_defendeu_lucas) {
        return '“Já deixei a cartolina aberta e as fichas em cima da mesa. Já que ontem você insistiu em incluir a parte do Lucas, mostra aí como você quer organizar esse painel sem virar uma colcha de retalhos.”';
      }
      if (state.flags.noah_desafiado) {
        return '“Tá tudo em cima da mesa: minhas fichas, os recortes e as anotações do Lucas. Já que você achou que eu tava fechando demais o grupo ontem, monta a ordem do painel aí e me prova que fica melhor.”';
      }
      return '“Trouxe o painel quase pronto, só falta encaixar os blocos na ordem certa antes de colar. Puxa os cartões aí enquanto eu confiro os prazos da folha da professora.”';
    },
    nextNodeId: 'a3_05b_after_board',
  },

  a3_05b_after_board: {
    id: 'a3_05b_after_board',
    sceneId: 'scene_15_tuesday_study',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Sala de Estudo',
    timeLabel: 'Semana 4 · Terça, 14:38',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'lucas',
    speakerDisplay: () => 'Lucas Reed',
    leftChar: { id: 'noah', active: false },
    rightChar: { id: 'lucas', active: true },
    text: (_g: Gender, state: GameState) => {
      const united = Boolean(state.flags.mg_painel_unido);
      const tense = Boolean(state.flags.mg_painel_tenso);
      const defended = Boolean(state.flags.noah_defendeu_lucas);

      if (united && defended) {
        return '“Ele até foi entregar a folha na secretaria sem bufar hoje. Ficou bem melhor com as duas partes juntas do jeito que você encaixou. Sério, se você não tivesse falado nada ontem eu ia só ter guardado meu caderno na mochila.”';
      }
      if (united) {
        return '“Olha, pelo menos no painel deu pra encaixar tudo sem parecer briga. O Noah não elogia ninguém, mas quando ele para de mexer nas fichas é porque achou que funcionou.”';
      }
      if (tense && defended) {
        return '“Ficou meio apertado nos cantos porque ele não quis tirar os gráficos de cima, mas ainda bem que entrou pelo menos uma ficha minha. Valeu por tentar segurar a onda ontem e hoje.”';
      }
      if (tense) {
        return '“Desculpa se eu fiquei travado na hora de passar as anotações... Quando o Noah começa a bater a caneta na mesa desse jeito eu acabo perdendo a linha do que ia falar.”';
      }
      return defended
        ? '“Pelo menos conseguimos deixar a estrutura de pé antes da quarta aula. Valeu mesmo por não ter deixado ele cortar minha parte ontem.”'
        : '“Bom, pelo menos o painel ficou pronto antes do sinal. Acho que na sexta a gente só precisa apresentar sem tropeçar um no outro.”';
    },
    nextNodeId: 'a3_06_park_explore',
  },

  a3_06_park_explore: {
    id: 'a3_06_park_explore',
    sceneId: 'scene_16_wednesday_park',
    background: 'bg_riverside_park.png',
    locationLabel: 'Riverside Park · Margem do Rio',
    timeLabel: 'Semana 4 · Quarta, 16:10',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Margem do Rio',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quarta-feira no fim da tarde você evita voltar direto para casa e desce pelo caminho de cascalho do Riverside Park. A grama está pesada da garoa da manhã, alguns patos boiam perto do muro de pedra e quase não há ninguém nos bancos ao longo do rio.',
    hotspots: PARK_HOTSPOTS,
    nextNodeId: 'a3_07_park_companion',
  },

  a3_07_park_companion: {
    id: 'a3_07_park_companion',
    sceneId: 'scene_16_wednesday_park',
    background: 'bg_riverside_park.png',
    locationLabel: 'Riverside Park · Banco do Rio',
    timeLabel: 'Semana 4 · Quarta, 16:18',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Banco do Rio',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'lucas', active: true },
    text: (_g: Gender, state: GameState) => {
      const warmOlivia = getOliviaWarmth(state);
      const warmMaya = getMayaWarmth(state);

      let extraBeat =
        'Ele segura um saco de papel da padaria da esquina e para a dois passos do banco antes de perguntar com cuidado se pode sentar na outra ponta.';
      if (warmOlivia && warmMaya) {
        extraBeat =
          'Ele traz os fones pendurados no pescoço e comenta que cruzou com a Olivia perto do ponto e viu a Maya rabiscando na vitrine do café, antes de perguntar sem rodeio se pode sentar na outra ponta do banco.';
      } else if (warmOlivia) {
        extraBeat =
          'Ele conta sem jeito que a Olivia tinha mencionado que muita gente nova acaba descendo pro parque quando quer fugir da High Street, e pergunta se pode sentar na outra ponta do banco.';
      } else if (warmMaya) {
        extraBeat =
          'Ele comenta que passou em frente ao Corner Coffee e viu a Maya fechando o caderno dela sob o toldo antes de descer pra ponte, e pergunta se pode sentar na outra ponta do banco.';
      }

      return `O som de passos devagar no cascalho molhado quebra o silêncio atrás de você. Lucas Reed vem caminhando pela margem com as mãos enfiadas no bolso do casaco e o crachá do College ainda torto na gola. ${extraBeat}`;
    },
    nextNodeId: 'a3_07b_park_choice',
  },

  a3_07b_park_choice: {
    id: 'a3_07b_park_choice',
    sceneId: 'scene_16_wednesday_park',
    background: 'bg_riverside_park.png',
    locationLabel: 'Riverside Park · Banco do Rio',
    timeLabel: 'Semana 4 · Quarta, 16:20',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'lucas',
    speakerDisplay: () => 'Lucas Reed',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'lucas', active: true },
    text: (_g: Gender, state: GameState) => {
      const warmOlivia = getOliviaWarmth(state);
      const warmMaya = getMayaWarmth(state);
      const defended = Boolean(state.flags.noah_defendeu_lucas);

      if (defended && warmOlivia) {
        return '“Desculpa se apareci do nada. É que ontem você segurou aquela bronca do Noah por mim e hoje a Olivia comentou que você também chegou de fora faz pouco tempo. Como é que tá sendo aguentar essa cidade toda cinza logo de cara?”';
      }
      if (warmMaya) {
        return '“Não quero atrapalhar teu sossego não. A Maya até comentou outro dia no café que quem chega em Westbridge no outono leva um susto com o silêncio daqui. Tá dando pra levar ou tá pesando mais do que parece?”';
      }
      return '“Desculpa invadir teu canto. Eu costumo passar por essa ponte pra evitar o ônibus lotado das quatro. Só queria perguntar direito: como você tá lidando com tudo aqui desde que mudou?”';
    },
    choices: PARK_CHOICES,
    auraInterference: {
      mode: 'breathe',
      forcedNegativeChoiceId: 'park_fechar',
      whisper: 'Para de se abrir pra qualquer um que pergunta se tá tudo bem. Você vai se arrepender.',
    },
  },

  a3_07c_park_after: {
    id: 'a3_07c_park_after',
    sceneId: 'scene_16_wednesday_park',
    background: 'bg_riverside_park.png',
    locationLabel: 'Riverside Park · Margem do Rio',
    timeLabel: 'Semana 4 · Quarta, 16:24',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'lucas', active: false },
    text: (_g: Gender, state: GameState) => {
      if (state.flags.park_abriu_lucas) {
        return 'Lucas não tentou responder com frase pronta de otimismo nem disse que semana que vem passa. Só assentiu devagar, dividiu meio biscoito amanteigado do saco de papel e disse que morar aqui a vida inteira também cansa quando todo mundo espera que você nunca mude de lugar. Quando ele seguiu para a ponte, fiquei mais alguns minutos olhando a água cinzenta correr antes de puxar o fôlego fundo e voltar pra casa.';
      }
      return 'Lucas percebeu o limite na hora e não insistiu. Falou qualquer coisa rápida sobre o trabalho de sexta, levantou do banco e atravessou a ponte de pedra com as mãos nos bolsos. Fiquei só no banco gelado ouvindo o rio passar, tentando entender por que dá tanto alívio e tanta raiva responder sempre que está tudo certo.';
    },
    nextNodeId: 'a3_08_father_evening',
  },

  a3_08_father_evening: {
    id: 'a3_08_father_evening',
    sceneId: 'scene_17_thursday_father',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 4 · Quinta, 20:30',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'father', active: true },
    text: (_g: Gender, state: GameState) => {
      const warmFather = getFatherWarmth(state);
      const helpedMom = Boolean(state.flags.mae_ajuda_imediata);
      const sharedSister = Boolean(state.flags.irma_momento_juntos);

      const familyBridge = helpedMom && sharedSister
        ? 'Sua mãe pegou o turno da noite no hospital e sua irmã finalmente foi dormir sem brigar com a caixa do carregador.'
        : 'Sua mãe saiu pro turno da noite no hospital e sua irmã já subiu pro quarto de fone no ouvido.';

      if (warmFather) {
        return `“${familyBridge} Peguei duas xícaras de chá fraco pra não perder o sono. Vou te falar uma coisa que eu não digo na frente da sua mãe porque ela já carrega culpa demais com essa mudança: hoje errei a saída do estacionamento do escritório de novo e fiquei cinco minutos parado olhando pro mapa feito idiota. A gente finge pra vocês que adulto chega pronto, mas não chega não. Como você tá segurando essas semanas?”`;
      }
      return `“${familyBridge} Deixei a chaleira ligada caso você queira alguma coisa quente. Quase um mês aqui e eu ainda erro o ponto da esquina quando volto do escritório na chuva. A gente tenta segurar a rotina em pé pra ninguém surtar dentro de casa, mas dá pra ver na tua cara quando você entra pela porta que os dias estão longos. Tá tudo bem por lá mesmo?”`;
    },
    nextNodeId: 'a3_08b_father_choice',
  },

  a3_08b_father_choice: {
    id: 'a3_08b_father_choice',
    sceneId: 'scene_17_thursday_father',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 4 · Quinta, 20:33',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    rightChar: { id: 'father', active: false },
    text: () =>
      'Meu pai apoia a caneca no joelho sem me apressar. O som da geladeira na cozinha preenche a sala devagar, dando espaço para eu escolher se abro a porta dessa conversa ou se deixo a noite seguir leve para ele.',
    choices: FATHER_EVENING_CHOICES,
  },

  a3_08c_father_reply: {
    id: 'a3_08c_father_reply',
    sceneId: 'scene_17_thursday_father',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 4 · Quinta, 20:36',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'father', active: true },
    text: (g: Gender, state: GameState) => {
      const aloneLabel = g === 'fem' ? 'sozinha' : 'sozinho';
      if (state.flags.pai_conversa_honesta) {
        return '“É justo que pese. Ninguém vira morador de um lugar em vinte e poucos dias, e quem diz que se encaixou na primeira semana geralmente só aprendeu a copiar o sotaque. Eu não tenho como apagar o desconforto de segunda-feira pra você, mas aqui dentro de casa você não precisa fazer cara de quem já resolveu tudo. Vai descansar que amanhã ainda tem sexta.”';
      }
      return `“Se você diz, eu respeito. Só lembra que eu ainda puxo essa maçaneta da entrada duas vezes pra ter certeza de que trancou porque não confio na casa nova ainda. Se alguma hora essa semana cheia virar peso demais pra carregar no quarto ${aloneLabel}, eu tô aqui na sala até tarde.”`;
    },
    nextNodeId: 'a3_09_offscreen_corridor',
  },

  a3_09_offscreen_corridor: {
    id: 'a3_09_offscreen_corridor',
    sceneId: 'scene_18_offscreen_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 4 · Sexta, 13:10',
    period: 'afternoon',
    atmosphere: 'quiet-offscreen',
    isOffscreen: true,
    offscreenTitle: 'Enquanto isso — Corredor do College',
    speaker: 'narrator',
    speakerDisplay: () => 'Enquanto isso · Corredor do College',
    leftChar: { id: 'noah', active: false },
    rightChar: { id: 'olivia', active: false },
    text: (g: Gender, state: GameState) => {
      const defended = Boolean(state.flags.noah_defendeu_lucas);
      const challenged = Boolean(state.flags.noah_desafiado);
      const unitedBoard = Boolean(state.flags.mg_painel_unido);
      const oliviaWarm = getOliviaWarmth(state);
      const newcomerNoun = g === 'fem' ? 'a garota nova' : 'o garoto novo';
      const pron = g === 'fem' ? 'ela' : 'ele';

      let noahLine =
        'Encostado perto dos armários depois da apresentação da manhã, Noah fecha a pasta com um estalo seco. “Pelo menos o trabalho não afundou a nota do grupo. Mas trabalhar com gente que fica olhando pro teto e deixa tudo na minha mão cansa.”';

      if (defended && unitedBoard) {
        noahLine = `Encostado perto dos armários depois da apresentação da manhã, Noah dobra a folha de avaliação com cuidado antes de responder. “Confesso que na segunda eu achei que ${newcomerNoun} ia bagunçar o cronograma por pura teimosia. Mas o painel fechou bem com as notas do Lucas, e a professora até marcou a parte das entrevistas como ponto alto.”`;
      } else if (defended) {
        noahLine = `Encostado perto dos armários depois da apresentação da manhã, Noah apoia a pasta contra o peito. “Não gostei de ser cortado na frente do Lucas segunda, mas pelo menos ${pron} não deixou a ideia solta sem ajudar a montar na terça.”`;
      } else if (challenged && unitedBoard) {
        noahLine = `Encostado perto dos armários depois da apresentação da manhã, Noah solta o ar devagar pelo nariz. “Que ${newcomerNoun} tem pavio curto na reunião eu já entendi. Pelo menos na hora de montar o painel na terça segurou a bronca e entregou coisa decente.”`;
      } else if (challenged) {
        noahLine = `Encostado perto dos armários depois da apresentação da manhã, Noah aperta o zíper da mochila mais forte do que precisa. “Eu tento manter o grupo no prazo e ainda levo resposta atravessada de quem mal conhece o sistema de notas daqui.”`;
      }

      const oliviaReply = oliviaWarm
        ? defended || unitedBoard
          ? 'Olivia ajeita a alça da mochila no ombro com um meio sorriso discreto. “Talvez porque você às vezes esqueça que dividir trabalho não é só mandar folha pronta pros outros, Noah. E se quiser um conselho, para de tratar quem chegou agora como se tivesse que provar valor todo dia.”'
          : 'Olivia olha para Noah por cima do caderno antes de abrir a porta do pátio. “Você cobra todo mundo no mesmo ritmo que cobra a si mesmo, Noah. Nem todo mundo que fica em silêncio no começo tá tentando fugir do trabalho, às vezes só tá tentando entender onde cabe.”'
        : 'Olivia confere o horário no celular e dá de ombros antes de seguir para a saída. “Desde que a nota feche para o Year 12, vocês resolvem o próximo sem precisar transformar o corredor em reunião de diretoria.”';

      return `${noahLine}\n\n${oliviaReply}`;
    },
    nextNodeId: 'a3_10_pre_dream_bedroom',
  },

  a3_10_pre_dream_bedroom: {
    id: 'a3_10_pre_dream_bedroom',
    sceneId: 'scene_19_friday_night_bedroom',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Quarto',
    timeLabel: 'Semana 4 · Sexta, 23:12',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const msgBeat = state.flags.mg_msg_verdade
        ? 'O Leo nem respondeu mais depois daquela mensagem sincera de domingo, só deixou um polegar no dia seguinte.'
        : 'A conversa com o Leo morreu lá no domingo sem nenhuma mensagem nova a semana inteira.';

      const weekBeat = state.flags.park_abriu_lucas && state.flags.pai_conversa_honesta
        ? 'Mesmo tendo conseguido falar aberto com o Lucas perto do rio e com meu pai ontem na sala, o corpo chega no fim da sexta-feira exausto de vigiar cada passo fora de casa.'
        : state.flags.park_fechou && state.flags.pai_disse_tudo_bem
          ? 'Fechei a conversa no parque na quarta, fechei a conversa com meu pai na quinta e atravessei a semana inteira no automático para ninguém encostar demais.'
          : 'A semana inteira foi feita de pequenos desvios: um corredor onde você mede cada palavra, uma ponte de pedra cinza e uma sala onde todo mundo finge cansaço normal.';

      return `${msgBeat} ${weekBeat}\n\nAntes de deitar, passo os olhos pelo celular apoiado na escrivaninha: na conversa antiga com o Leo há um rascunho não-enviado parado no campo de texto — palavras curtas que eu juro não ter digitado: “não olha atrás da cortina”.\n\nApago a luminária e deito de lado olhando para o contorno frio da janela. Lá fora a chuva voltou a bater devagar nas telhas, e no vidro escuro, bem no canto molhado pela garoa, dois pontos claros parecem piscar por meio segundo antes de sumirem na chuva — num ritmo baixo e contínuo que vai puxando as pálpebras para baixo antes que eu perceba o quarto escurecer de vez.`;
    },
    nextNodeId: 'a3_11a_dream_street',
  },

  a3_11a_dream_street: {
    id: 'a3_11a_dream_street',
    sceneId: 'scene_20_dream_street',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · Rua Vazia',
    timeLabel: 'Sem hora',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Não lembro de ter saído da cama, mas já estou caminhando pela rua de Westbridge à noite. O asfalto brilha com chuva fina, todas as lojas estão fechadas e os postes iluminam só poças curtas de calçada. Meus passos não fazem som nenhum no chão molhado.',
    hotspots: DREAM_STREET_HOTSPOTS,
    nextNodeId: 'a3_11b_dream_corridor',
  },

  a3_11b_dream_corridor: {
    id: 'a3_11b_dream_corridor',
    sceneId: 'scene_21_dream_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Relógio parado',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Sem corte nenhum, a rua se esticou para dentro de um corredor impossivelmente comprido, parecido com o do Westbridge Sixth Form College, só que grande demais para caber num prédio. Todas as portas estão fechadas, o relógio da parede está parado e meus pés continuam sem som. Lá no fundo, parada e imóvel, existe uma silhueta escura e abstrata com dois pontos pálidos.',
    hotspots: DREAM_CORRIDOR_HOTSPOTS,
    nextNodeId: 'a3_11c_dream_eyes',
  },

  a3_11c_dream_eyes: {
    id: 'a3_11c_dream_eyes',
    sceneId: 'scene_21_dream_corridor',
    background: 'bg_college_corridor.png',
    locationLabel: 'O Lugar Onde Ninguém Está',
    timeLabel: 'Relógio parado',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Mesmo andando adiante, a distância até a silhueta nunca diminuiu — parecia que cada passo empurrava o fundo do corredor na mesma medida. Os dois pontos claros permanecem fixos por um instante... então se apagam devagar, e a forma escura se desfaz no ar parado. Fico olhando o espaço vazio sem saber explicar o que acabei de ver, só com a impressão incômoda de que talvez eu já conhecesse aquilo de algum lugar.',
    nextNodeId: 'a3_11d_wake_up',
  },

  a3_11d_wake_up: {
    id: 'a3_11d_wake_up',
    sceneId: 'scene_22_saturday_wake_up',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 4 · Sábado, 08:14',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O sonho se desfaz de uma vez, sem sobressalto. A luz cinzenta normal da manhã atravessa a cortina do quarto, e lá de baixo sobem os sons comuns da casa — uma xícara encostando na pia, passos curtos no corredor, o chiado leve da chaleira. Ninguém fala do sonho, nada no quarto parece fora do lugar; fica só um peso quieto encostado no peito.',
    nextNodeId: 'a3_11_ep3_aura_finale',
  },

  a3_11_ep3_aura_finale: {
    id: 'a3_11_ep3_aura_finale',
    sceneId: 'scene_19_friday_night_bedroom',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Quarto',
    timeLabel: 'Semana 4 · Sábado, 08:16',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const closedCount =
        (state.flags.mg_msg_apagada || state.flags.mg_msg_seca ? 1 : 0) +
        (state.flags.noah_calado ? 1 : 0) +
        (state.flags.park_fechou ? 1 : 0) +
        (state.flags.pai_disse_tudo_bem ? 1 : 0);

      const aloneLabel = g === 'fem' ? 'sozinha' : 'sozinho';
      const foolLabel = 'trouxa';

      if (closedCount >= 3) {
        return `Sábado de manhã e nem o sono tirou esse peso de cima de você. Um mês inteiro em Westbridge e olha o tamanho do buraco que você cavou ao redor da própria cama. Apagou o que sentia pro teu melhor amigo, engoliu sapo no corredor, mentiu pro moleque no parque e deu sorriso cansado pro teu pai na sala. Todo mundo lá embaixo toma café achando que você se vira bem, e você fica aqui olhando pra cortina antes de descer porque tem pavor de alguém olhar de verdade e ver que não tem nada dentro de você.`;
      }

      if (state.flags.park_abriu_lucas || state.flags.pai_conversa_honesta) {
        return `Acordou com o barulho da chaleira achando bonito que desabafou essa semana? Contou metade do peso pro Lucas no banco, largou umas frases sinceras pro teu pai na sala e agora tá aí na beira da cama achando que mudou alguma porra? Nem dormindo esse incômodo saiu do lugar. Hoje lá fora ninguém resolve tua vida por você, e o Leo lá atrás já nem lembra direito qual era a tua voz. Você só espalhou tua fraqueza por aí feito ${foolLabel}, e quando descer pra cozinha ninguém vai notar metade do que ficou preso aqui em cima.`;
      }

      return `Sábado de manhã, oito e pouco, e você acordou exatamente onde começou: ${aloneLabel} num quarto sem nada teu nas paredes. Nem no sono esse peso quieto foi embora. O Noah já te mediu da cabeça aos pés, os antigos amigos já seguiram a semana deles sem você e tua própria casa anda na ponta dos pés lá embaixo tentando não pisar nos cacos. Levanta logo e desce pra cozinha antes que perguntem por que você demorou.`;
    },
    isEndOfAct3: true,
  },
};
