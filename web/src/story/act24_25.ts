import type {
  ChoiceOption,
  EndingId,
  GameState,
  Gender,
  HotspotItem,
  RomancePartnerId,
  StoryNode,
} from '../types';
import { resolveAct4Partner } from './act4';

export const CAP24_START_NODE_ID = 'a24_01_final_confrontation';
export const CAP25_START_NODE_ID = 'a25_01_dawn_crossroads';

export function resolveEndingId(state: GameState): EndingId {
  if (state.flags.romance_traiu && !state.flags.romance_perdoado) {
    return 'cinzas_no_bolso';
  }

  const avgDisconnSelfNeg = (state.aura.disconnection + state.aura.selfNegation) / 2;
  const isDating = Boolean(
    (state.romance?.activePartner || state.flags.romance_namorando) &&
      !state.flags.romance_terminou,
  );

  if (
    !state.flags.a24_cedeu_sombra &&
    isDating &&
    (state.flags.a24_integrou_sombra || avgDisconnSelfNeg < 52)
  ) {
    return 'ancora';
  }

  if (
    !state.flags.a24_integrou_sombra &&
    state.aura.isolation >= 50 &&
    avgDisconnSelfNeg < 72 &&
    state.aura.isolation >= state.aura.selfNegation
  ) {
    return 'mala_pronta';
  }

  if (avgDisconnSelfNeg >= 65 && !state.flags.a24_integrou_sombra) {
    return 'corredor_sem_fim';
  }

  if (
    !state.flags.a24_cedeu_sombra &&
    (state.flags.a24_integrou_sombra ||
      state.flags.a8_familia_aliada ||
      state.flags.a23_endireitou_quadro)
  ) {
    return 'eco_compartilhado';
  }

  if (state.aura.isolation >= 50) {
    return 'mala_pronta';
  }

  if (!isDating) {
    return 'vidro_fechado';
  }

  return 'ancora';
}

const PARTNER_NAMES: Record<RomancePartnerId, { bare: string; withArticle: string }> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas' },
};

function getEffectivePartner(state: GameState): RomancePartnerId {
  return (
    state.romance?.activePartner ??
    state.romance?.brokenWith ??
    resolveAct4Partner(state)
  );
}

const DAWN_CROSSROADS_HOTSPOTS: HotspotItem[] = [
  {
    id: 'janela_manha_cap25',
    label: 'Janela depois da chuva',
    xPercent: 28,
    yPercent: 42,
    flagToSet: 'inspected_janela_cap25',
    description: () =>
      'A chuva da madrugada lavou a poeira do vidro por completo. Lá fora, os telhados de Westbridge brilham sob um céu cinza-claro que começa a abrir perto do rio, sem nenhum vulto parado na calçada.',
  },
  {
    id: 'caderno_escrivaninha_cap25',
    label: 'Caderno e celular na mesa',
    xPercent: 64,
    yPercent: 58,
    flagToSet: 'inspected_caderno_cap25',
    description: (_g: Gender, state: GameState) =>
      state.flags.a24_integrou_sombra
        ? 'O caderno está fechado com a caneta por cima, sem nenhuma anotação riscada às pressas. Na tela do celular, a gravação da madrugada aparece apenas como um arquivo comum — silencioso e sem poder algum sobre o dia que começa.'
        : 'As páginas do caderno continuam marcadas pela dobra funda de quem escreveu apertando demais a ponta da caneta. Ao lado, a tela escura do celular reflete o quarto inteiro em silêncio.',
  },
  {
    id: 'macaneta_quarto_cap25',
    label: 'Maçaneta da porta',
    xPercent: 82,
    yPercent: 52,
    flagToSet: 'inspected_macaneta_cap25',
    description: () =>
      'A chave não está mais girada pelo lado de dentro. Pela fresta inferior da madeira entra o cheiro morno de café passado lá embaixo e o primeiro som real da casa acordando.',
  },
];

const CAP24_SHADOW_CHOICES: ChoiceOption[] = [
  {
    id: 'a24_integrar_sombra',
    text: () =>
      '“Chega de trancar você do lado de fora ou me apagar pra caber aqui dentro. O medo faz parte de mim, mas quem escolhe como viver a manhã sou eu.”',
    nextNodeId: 'a24_07a_integrated',
    flagToSet: 'a24_integrou_sombra',
    auraDelta: {
      isolation: -10,
      disconnection: -12,
      selfNegation: -12,
      resentment: -8,
    },
    decisionId: 'dec_a24_confronto_final',
    auditNote:
      'Na última noite em Westbridge, você enfrentou a própria voz interior sem negá-la nem se submeter, integrando o que sentia à própria história.',
  },
  {
    id: 'a24_ceder_sombra',
    text: () =>
      '“Você tem razão... ninguém aguenta ver o que sobra se eu tirar a máscara. É melhor continuar calando tudo até passar.”',
    nextNodeId: 'a24_07b_yielded',
    flagToSet: 'a24_cedeu_sombra',
    isNegativeOption: true,
    auraDelta: {
      isolation: 10,
      disconnection: 12,
      selfNegation: 12,
      resentment: 6,
    },
    decisionId: 'dec_a24_confronto_final',
    auditNote:
      'Diante da pressão da madrugada, você cedeu ao silêncio e aceitou esconder o que sentia atrás de uma rotina fechada.',
  },
];

const CAP25_DOOR_CHOICES: ChoiceOption[] = [
  {
    id: 'a25_route_ancora',
    text: () => 'Abrir a porta e descer para o último dia',
    nextNodeId: 'a25_end_ancora_1',
    condition: (state: GameState) => resolveEndingId(state) === 'ancora',
  },
  {
    id: 'a25_route_eco',
    text: () => 'Abrir a porta e descer para o último dia',
    nextNodeId: 'a25_end_eco_1',
    condition: (state: GameState) => resolveEndingId(state) === 'eco_compartilhado',
  },
  {
    id: 'a25_route_cinzas',
    text: () => 'Abrir a porta e descer para o último dia',
    nextNodeId: 'a25_end_cinzas_1',
    condition: (state: GameState) => resolveEndingId(state) === 'cinzas_no_bolso',
  },
  {
    id: 'a25_route_vidro',
    text: () => 'Abrir a porta e descer para o último dia',
    nextNodeId: 'a25_end_vidro_1',
    condition: (state: GameState) => resolveEndingId(state) === 'vidro_fechado',
  },
  {
    id: 'a25_route_corredor',
    text: () => 'Abrir a porta e seguir para o último dia',
    nextNodeId: 'a25_end_corredor_1',
    condition: (state: GameState) => resolveEndingId(state) === 'corredor_sem_fim',
  },
  {
    id: 'a25_route_mala',
    text: () => 'Fechar o zíper da mochila e abrir a porta',
    nextNodeId: 'a25_end_mala_1',
    condition: (state: GameState) => resolveEndingId(state) === 'mala_pronta',
  },
];

function getAncoraPartnerOpening(partner: RomancePartnerId, g: Gender): string {
  const readyAdj = g === 'fem' ? 'pronta' : 'pronto';
  switch (partner) {
    case 'olivia':
      return `Na esquina úmida da Westbridge Street, Olivia já está encostada perto do poste apagado, o caderno de esboços preso debaixo do braço e dois copos de papel fumegando nas mãos. Quando você atravessa o último trecho de calçada molhada, ela não pergunta se você dormiu bem — só lê o cansaço nos seus olhos, estende o copo morno e solta o ar devagar. “Eu cheguei dez minutos antes porque sabia que hoje você não ia querer explicar tudo em frase bonita. Só precisava saber que eu ainda tô aqui quando a porta abre.”`;
    case 'maya':
      return `Perto da vitrine ainda fechada da Corner Coffee, Maya ajeita a alça da câmera no ombro enquanto o vento pós-chuva balança a barra do casaco dela. Assim que vê você descendo a rua sem desviar o olhar, o sorriso torto que ela usa de escudo se desfaz num alívio quieto, direto. “Olha só... você veio mesmo sem ensaiar discurso. Acho que essa é a primeira manhã em semanas que a gente não precisa fingir que o céu não caiu ontem à noite.”`;
    case 'ethan':
      return `Ethan espera sentado no murete baixo da calçada, o colarinho da jaqueta levantado contra o resto de neblina que sobe do asfalto. Quando seus passos param na frente dele, ele fica de pé sem pressa e oferece a mão quente, firme como quem não vai soltar no primeiro vento frio. “Passei a madrugada pensando se você ia se trancar de novo hoje. Tô ${readyAdj} pra ouvir o que ficou atravessado aí dentro — sem pressa de consertar nada em cinco minutos.”`;
    case 'lucas':
      return `Com os fones pendurados no pescoço e as mãos enfiadas nos bolsos do moletom escuro, Lucas observa os últimos pingos escorrerem do toldo da esquina até reconhecer seu passo no meio da rua. Ele dá dois passos ao seu encontro, o olhar mais limpo e atento do que em qualquer tarde do semestre. “Fiquei olhando pro celular desde as seis achando que você ia sumir antes do sinal. Que bom que você não sumiu — vamos andar um pouco antes do College.”`;
  }
}

function getAncoraPartnerCafeBeat(
  partner: RomancePartnerId,
  g: Gender,
  state: GameState,
): string {
  const honestAdj = g === 'fem' ? 'honesta' : 'honesto';
  const arthurBeat = state.flags.grief_arthur_honored
    ? 'A família do Arthur reabriu as portas de manhã cedo em silêncio respeitoso — há um pequeno retrato dele atrás da máquina de espresso e flores frescas junto à vitrine, lembrando a despedida que você não fugiu de escrever.'
    : 'A família do Arthur reabriu o Corner Coffee em ritmo discreto depois do luto — falta a voz grave dele atrás da máquina de espresso, e o retrato pequeno no canto da prateleira ainda aperta a garganta de quem passa.';
  switch (partner) {
    case 'olivia':
      return `Vocês entram por cinco minutos no Corner Coffee recém-aberto só para esquentar as mãos na mesa do fundo, longe da vitrine. ${arthurBeat} Olivia abre o caderno de esboços na metade, mas em vez de mostrar um desenho pronto, vira uma página em branco entre os dois. “Você passou o semestre inteiro tentando não deixar ninguém ver os rascunhos”, ela diz baixo, apoiando o polegar perto do seu punho. “Comigo você não precisa entregar arte-final, tá? Pode falar torto mesmo.”`;
    case 'maya':
      return `No canto mais quieto do Corner Coffee, Maya pede dois cafés sem fazer piada com o próprio sono atrasado — sinal raro de que baixou todas as defesas. ${arthurBeat} Ela gira a tampa de papel entre os dedos antes de olhar direto para você. “Eu também uso humor quando tô com medo de sobrar de fora”, admite num murmúrio quase tímido. “Então se hoje a conversa ficar séria e você tremer na fala, ninguém aqui vai rir nem mudar de assunto. Sigo sendo ${honestAdj} com você se você continuar comigo.”`;
    case 'ethan':
      return `Dentro do Corner Coffee ainda meio vazio, o cheiro de canela e pão quente suaviza o frio da madrugada nos seus ombros. ${arthurBeat} Ethan empurra o açúcar para o canto da mesa e apoia os dois antebraços perto dos seus, sem invadir o espaço. “Eu não entendi metade do que passava na sua cabeça quando você sumia depois da aula”, ele fala com calma firme. “Mas agora entendo que não era indiferença — era peso. Quando bater de novo, me chama antes de fechar a porta.”`;
    case 'lucas':
      return `Sentados perto do balcão de madeira do Corner Coffee, Lucas tira um único fone do bolso e deixa o fio enrolado sobre a mesa como quem oferece silêncio compartilhado. ${arthurBeat} “Eu costumava achar que estar presente era só ficar quieto do lado sem atrapalhar”, ele confessa, olhando o vapor subir da xícara. “Mas contigo eu aprendi a ficar de verdade, mesmo quando dá medo dizer a coisa errada. Não precisa filtrar o que tá sentindo hoje.”`;
  }
}

function getAncoraPartnerParkBeat(partner: RomancePartnerId, g: Gender): string {
  const calmAdj = g === 'fem' ? 'calma' : 'calmo';
  switch (partner) {
    case 'olivia':
      return `Quando sobem até o mirante alto sobre Westbridge, o parapeito de pedra ainda tem gotas de chuva nos cantos, mas o sol fraco já seca a mureta enquanto os telhados e o rio brilham lá embaixo. Você aponta para a margem distante e conta para Olivia o que ouviu ontem à meia-noite — sem enfeitar nada. Ela escuta inteira, passa a ponta dos dedos pelos seus nós dos dedos frios e respira junto até o seu peito ficar ${calmAdj}.`;
    case 'maya':
      return `No terraço alto do mirante sobre Westbridge, Maya para diante da vista aberta dos telhados lavados e ergue a câmera por hábito diante do horizonte limpo — mas desiste do clique e deixa a lente cair de volta contra o casaco. “Essa manhã não é pra foto”, diz ela, encostando o ombro no seu enquanto você explica a vigília de ontem à noite. “É só nossa.” O riso leve que escapa entre vocês dois parece estranho e bom no ar aberto.`;
    case 'ethan':
      return `Encostados na grade do mirante alto sobre Westbridge, vocês enxergam lá embaixo a ponte do parque onde a correnteza carrega folhas soltas da tempestade. Você mostra onde parou ontem às 23:57 achando que não havia volta do cansaço. Ethan não interrompe com promessa fácil; só fica ao seu lado olhando a cidade respirar até você terminar a frase. “Agora esse lugar não tem só a sua madrugada”, ele diz baixo. “Tem essa manhã também.”`;
    case 'lucas':
      return `Junto ao parapeito úmido do mirante sobre Westbridge, o vento limpo traz o cheiro da terra molhada e da cidade inteira acordando lá embaixo. Lucas escuta em silêncio atento enquanto você resume as últimas semanas no College e a conversa que finalmente atravessou no quarto. Quando você termina, ele solta um sorriso pequeno, aliviado, e aperta sua mão com firmeza quieta. “Parece que pela primeira vez a gente tá respirando no mesmo ritmo.”`;
  }
}

function getAncoraPartnerClosing(partner: RomancePartnerId, g: Gender): string {
  const wholeAdj = g === 'fem' ? 'inteira' : 'inteiro';
  switch (partner) {
    case 'olivia':
      return `No alto do mirante, Olivia apoia a cabeça por um instante no seu ombro enquanto a luz clara abre sobre os telhados e o rio lá embaixo. Você não sente que virou outra pessoa de repente — sente que não precisa mais dividir quem é para caber no mesmo dia. Quando começam a descer de volta para a rua do College com os dedos entrelaçados, o silêncio entre vocês já não pesa: respira.`;
    case 'maya':
      return `Sentada ao seu lado no parapeito seco pelo sol fraco do mirante, Maya deixa a câmera desligada descansar entre vocês dois pela primeira vez em meses. Você conta em voz baixa o que antes só escrevia entre linhas, e ela segura a sua mão sem transformar sua dor em piada nem em drama. Pela primeira vez, estar ${wholeAdj} diante de alguém acima da cidade inteira não parece uma ameaça — parece chão.`;
    case 'ethan':
      return `Olhando Westbridge lavada lá do alto do mirante, Ethan acompanha o seu silêncio sem tentar preencher cada pausa com conselho pronto. A voz que durante semanas tentou convencer você a desaparecer no próprio quarto perdeu a força que parecia ter no escuro quando foi dita em voz alta sob o céu aberto da manhã. Você aperta a mão dele, sabendo que segunda-feira no College ainda terá ruído — mas agora você volta pra ela ${wholeAdj}.`;
    case 'lucas':
      return `Junto à mureta do mirante que dá para a curva do rio cortando Westbridge, Lucas entrelaça os dedos nos seus e aponta o primeiro reflexo limpo das árvores na água depois da chuva. Nada do que aconteceu nas últimas semanas foi apagado, mas nada disso manda mais no seu passo. O vínculo que vocês seguraram no meio do temporal vira âncora — e pela primeira vez, você escolhe ficar.`;
  }
}

export const ACT24_25_NODES: Record<string, StoryNode> = {
  // =========================================================================
  // CAPÍTULO 24 — ENTRE LINHAS (20 NODES)
  // =========================================================================

  a24_01_final_confrontation: {
    id: 'a24_01_final_confrontation',
    sceneId: 'scene_24_01_final_confrontation',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 10 · Sexta, 23:42',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';
      const familyNote = state.flags.a8_familia_aliada
        ? 'Mesmo com a casa tentando segurar a rotina por você desde que a verdade começou a vazar na sala, esta última noite parece ter suspendido todo o resto do mundo.'
        : 'A casa inteira dorme atrás de portas fechadas, como se todas as conversas adiadas das últimas semanas tivessem se acumulado aqui dentro.';
      const frameNote = state.flags.a23_endireitou_quadro
        ? 'Lá embaixo, o quadro finalmente alinhado na parede ainda parece lembrar o quanto você evitou olhar de frente para o próprio reflexo.'
        : 'Lá embaixo, o quadro ligeiramente torto na sala continua exatamente como você deixou — um aviso mudo de tudo o que preferiu não tocar.';

      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      return `${familyNote} ${frameNote}\n\nFico ${awakeAdj} enquanto a chuva fina bate contra o vidro escuro da janela. O peso acumulado de semanas fingindo normalidade no College chega ao ponto em que não cabe mais dentro de caderno nenhum. Se eu ficar ${stoppedAdj} esperando o sono vencer, amanhã vai amanhecer igual a todas as fugas anteriores.\n\nVisto o casaco em silêncio e desço a escada antes de prometer outra mentira a mim ${selfPronoun}.`;
    },
    nextNodeId: 'a24_01b_hall_stairs_silence',
  },

  a24_01b_hall_stairs_silence: {
    id: 'a24_01b_hall_stairs_silence',
    sceneId: 'scene_24_01b_hall_stairs_silence',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala Escura',
    timeLabel: 'Semana 10 · Sexta, 23:46',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Sala em Silêncio',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const boxDetail = state.flags.a23_endireitou_quadro
        ? 'Na penumbra azulada da sala, o contorno do quadro reto e das caixas finalmente vazias parece um rascunho de paz que você ainda não sabe se merece habitar.'
        : 'Na penumbra azulada da sala, os móveis parecem guardar o eco de cada resposta curta que você deu à mesa durante o jantar.';

      return `${boxDetail}\n\nO relógio da parede marca os segundos contra o zumbido fraco da geladeira na cozinha. Você apoia a mão na maçaneta fria da entrada, hesitando um instante entre voltar para o quarto aquecido ou encarar a chuva lá fora — até girar o trinco devagar para não acordar ninguém.`;
    },
    nextNodeId: 'a24_02_night_street',
  },

  a24_02_night_street: {
    id: 'a24_02_night_street',
    sceneId: 'scene_24_02_night_street',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge Street · Madrugada',
    timeLabel: 'Semana 10 · Sexta, 23:51',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge Street',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      return `A rua principal de Westbridge está deserta sob os postes âmbar, o asfalto preto devolvendo faixas tremidas de luz entre poças de chuva. As vitrines fechadas do caminho até o College passam ao seu lado como quadros antigos de uma rotina que você decorou passo a passo para ninguém perguntar o que havia por trás.\n\nAndando ${aloneAdj} na garoa fria, cada som da cidade diminui até restar apenas o estalo regular dos seus passos na calçada — e a certeza desconfortável de que o lugar para onde suas pernas estão levando você não é a rua, mas o ponto onde tudo começou a partir.`;
    },
    nextNodeId: 'a24_02b_coffee_shutter_reflection',
  },

  a24_02b_coffee_shutter_reflection: {
    id: 'a24_02b_coffee_shutter_reflection',
    sceneId: 'scene_24_02b_coffee_shutter_reflection',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge Street · Vitrine Apagada',
    timeLabel: 'Semana 10 · Sexta, 23:53',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const soakedAdj = g === 'fem' ? 'encharcada' : 'encharcado';
      const arthurMemory = state.flags.grief_arthur_honored
        ? 'No degrau molhado ainda restam as pétalas secas das flores brancas pelo Arthur — e o alívio quieto de não ter virado as costas sem despedida quando a porta fechou.'
        : 'No degrau molhado ainda restam as pétalas secas das flores brancas pelo Arthur, lembrando tudo o que ficou sem dizer antes da porta abaixar.';
      return `Paro por dois segundos diante da vitrine escura do Corner Coffee. Por trás da grade abaixada e do balcão quieto sem o Arthur para acender a luz cedo, o vidro molhado devolve meu vulto ${soakedAdj} em meio ao brilho amarelo do poste. ${arthurMemory}\n\nQuantas tardes passei aqui dentro tentando parecer leve, medindo cada frase para que Noah, Chloe ou qualquer outra pessoa achasse que eu estava no controle da minha própria mudança? A rua inteira dorme, mas meu reflexo na vitrine parece esperar que eu pare de encenar.`;
    },
    nextNodeId: 'a24_02c_river_path_rain',
  },

  a24_02c_river_path_rain: {
    id: 'a24_02c_river_path_rain',
    sceneId: 'scene_24_02c_river_path_rain',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Entrada do Riverside Park · Chuva Fina',
    timeLabel: 'Semana 10 · Sexta, 23:55',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Trilha do Parque',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando você dobra a esquina do cruzamento em direção ao portão baixo do Riverside Park, o calçamento dá lugar ao cascalho escuro coberto de folhas caídas. Os postes escasseiam sob as copas molhadas dos plátanos. A cada passo, o cheiro de terra fria e água corrente fica mais forte que o cheiro de asfalto da cidade — como se você estivesse descendo para o fundo de todas as semanas que deixou passar sem nome.',
    nextNodeId: 'a24_03_park_dusk_memory',
  },

  a24_03_park_dusk_memory: {
    id: 'a24_03_park_dusk_memory',
    sceneId: 'scene_24_03_park_dusk_memory',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Margem Escura',
    timeLabel: 'Semana 10 · Sexta, 23:57',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const seenAdj = g === 'fem' ? 'vista' : 'visto';
      const partnerName = PARTNER_NAMES[getEffectivePartner(state)].bare;
      const betrayalClause =
        state.flags.romance_traiu && !state.flags.romance_perdoado
          ? `A lembrança do olhar ferido de ${partnerName} volta sem pedir licença — o gosto seco de ter quebrado a única ponte que alguém estendeu de boa-fé.`
          : state.flags.romance_namorando
            ? `Penso em ${partnerName} esperando por um sinal honesto pela manhã, e em quantas vezes quase empurrei essa mão para longe por medo de ser ${seenAdj} de verdade.`
            : `Penso em ${partnerName}, na minha irmã, nos corredores do College — em todas as vezes que respondi “tá tudo bem” antes mesmo de ouvir a pergunta.`;

      return `Paro perto do banco úmido na margem do Riverside Park. A água escura corre lenta levando folhas de plátano sob a neblina baixa.\n\n${betrayalClause}\n\nOlho para a superfície quieta do rio e percebo o que estive tentando evitar desde o primeiro alarme às 04:02 da manhã: não há ninguém me perseguindo do lado de fora. Tudo o que bati a porta para deixar fora de casa veio andando nos meus próprios sapatos até aqui.`;
    },
    nextNodeId: 'a24_03b_bridge_waterline',
  },

  a24_03b_bridge_waterline: {
    id: 'a24_03b_bridge_waterline',
    sceneId: 'scene_24_03b_bridge_waterline',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Beira do Rio',
    timeLabel: 'Semana 10 · Sexta, 23:59',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Margem do Rio',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você apoia as palmas no metal gelado da grade próxima à ponte de pedra. A chuva miúda desenha centenas de anéis rápidos na água preta antes de desaparecer na correnteza. Por um minuto inteiro, nenhum carro passa na avenida acima e nenhum galho range — até a ausência de ruído começar a responder de dentro dos seus próprios ouvidos, exata demais para ser vento.',
    nextNodeId: 'a24_04_voice_surfaces',
  },

  a24_04_voice_surfaces: {
    id: 'a24_04_voice_surfaces',
    sceneId: 'scene_24_04_voice_surfaces',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Entre Linhas',
    timeLabel: 'Semana 10 · Sábado, 00:01',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender) => {
      const tiredAdj = g === 'fem' ? 'cansada' : 'cansado';
      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';
      return `“Demorou esse ano inteiro para você parar de correr de uma porta pra outra. Olha ao redor: não tem vulto nenhum no banco, não tem passos atrás das árvores. Sou tudo o que você trancou para fora da conversa toda vez que sorriu no corredor do College.\n\nVocê tá ${tiredAdj} de carregar o peso de parecer estável pra todo mundo enquanto se apaga por dentro. Se voltar pro quarto agora, vai ter que decidir se continua me tratando como um erro a esconder de si ${selfPronoun} — ou se admite que não sobrou espaço para mais uma mentira.”`;
    },
    nextNodeId: 'a24_04b_voice_audit_past',
  },

  a24_04b_voice_audit_past: {
    id: 'a24_04b_voice_audit_past',
    sceneId: 'scene_24_04b_voice_audit_past',
    background: 'bg_train_station_0402.png',
    locationLabel: 'Estação de Westbridge · Plataforma 04:02',
    timeLabel: 'Semana 10 · Sábado, 00:04',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender) => {
      const safeAdj = g === 'fem' ? 'protegida' : 'protegido';
      return `Ao redor da margem escura, a neblina se abre na plataforma deserta da estação sob o painel congelado em 04:02 — o fantasma da partida de madrugada que você ensaiou em silêncio desde a chegada.\n\n“Lembra por que eu apareci na primeira noite em Westbridge? Porque ninguém te perguntou quanto custou deixar sua cidade antiga para trás, e você decidiu que não ia dar trabalho pra ninguém. Fui eu quem fechou sua garganta antes que você chorasse na sala. Fui eu quem ensinou você a anotar o horário dos outros para nunca errar o tom.\n\nEnquanto você manteve todo mundo do lado de fora, ficou ${safeAdj}. Se baixar a guarda agora, quem garante que eles não vão se afastar do que sobrar por baixo?”`;
    },
    nextNodeId: 'a24_04c_protagonist_answer_river',
  },

  a24_04c_protagonist_answer_river: {
    id: 'a24_04c_protagonist_answer_river',
    sceneId: 'scene_24_04c_protagonist_answer_river',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Resposta na Chuva',
    timeLabel: 'Semana 10 · Sábado, 00:07',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const frozenAdj = g === 'fem' ? 'paralisada' : 'paralisado';
      return `Respiro fundo no ar gelado da margem, sentindo a chuva escorrer pelo queixo sem tentar limpar o rosto. Pela primeira vez não tento abafar a voz com música, passo apressado ou distração no celular.\n\n“Eu sei que você nasceu tentando me poupar de mais perda”, respondo baixo, olhando para a água preta. “Mas você não me manteve a salvo — só me deixou ${frozenAdj} fora da minha própria vida. Essa conversa termina lá em cima, no meu quarto.”`;
    },
    nextNodeId: 'a24_05_room_return',
  },

  a24_05_room_return: {
    id: 'a24_05_room_return',
    sceneId: 'scene_24_05_room_return',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 10 · Sábado, 00:12',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'knock',
    speaker: 'narrator',
    speakerDisplay: () => 'Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando o som da cidade volta aos poucos, você já está de volta ao quarto com o casaco encharcado nas mãos. A porta não está trancada; o celular sobre a mesa vibra baixo uma última vez e silencia. No vidro escuro da janela, o contorno do seu próprio rosto permanece nítido contra a noite, sem piscar primeiro, aguardando a única resposta que nunca foi gravada em nota alguma.',
    nextNodeId: 'a24_05b_mirror_and_notebook',
  },

  a24_05b_mirror_and_notebook: {
    id: 'a24_05b_mirror_and_notebook',
    sceneId: 'scene_24_05b_mirror_and_notebook',
    background: 'bg_train_station_0402.png',
    locationLabel: 'Estação 04:02 · Entre Linhas',
    timeLabel: 'Semana 10 · Sábado, 00:14',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'narrator',
    speakerDisplay: () => 'Plataforma 04:02',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No instante em que suas mãos tocam o caderno aberto onde anotou horários, desvios e silêncios desde o primeiro dia em Westbridge, o quarto inteiro cede lugar à plataforma vazia sob o relógio parado em 04:02. Os trilhos molhados estendem-se diante do vidro frio da cabine enquanto os fios da hesitação apertam ao redor dos ombros — o fantasma da fuga de madrugada tentando fazer você engolir a voz antes que o sábado amanheça.',
    nextNodeId: 'a24_06_shadow_choice',
  },

  a24_06_shadow_choice: {
    id: 'a24_06_shadow_choice',
    sceneId: 'scene_24_06_shadow_choice',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Confronto Final',
    timeLabel: 'Semana 10 · Sábado, 00:15',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: true },
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'a24_ceder_sombra',
      whisper: 'Depois de tudo que você escondeu, não sobra nada pra mostrar de manhã.',
    },
    text: (g: Gender, state: GameState) => {
      const hiddenAdj = g === 'fem' ? 'escondida' : 'escondido';
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';
      const partnerName = PARTNER_NAMES[getEffectivePartner(state)].bare;
      const betrayalLine =
        state.flags.romance_traiu && !state.flags.romance_perdoado
          ? `Você já viu o que sobrou quando ${partnerName} descobriu o que você ocultava.`
          : `Mesmo quem estendeu a mão como ${partnerName} ou sua família só conheceu a metade polida que você deixou passar pela porta.`;

      return `“${betrayalLine} Fica ${quietAdj}, engole o nó na garganta e dorme. Amanhã você volta pro College, responde na hora certa e ninguém descobre o quanto você viveu ${hiddenAdj} dentro do próprio peito. Dizer a verdade agora só vai mostrar o que tá quebrado.”`;
    },
    choices: CAP24_SHADOW_CHOICES,
  },

  a24_07a_integrated: {
    id: 'a24_07a_integrated',
    sceneId: 'scene_24_07a_integrated',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 10 · Sábado, 00:18',
    period: 'evening',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const wholeAdj = g === 'fem' ? 'inteira' : 'inteiro';
      const imperfectAdj = g === 'fem' ? 'imperfeita' : 'imperfeito';
      return `Os fios que apertavam minha garganta cedem de uma vez quando digo a frase em voz alta dentro do quarto vazio. O reflexo na janela não desaparece com mágica — ele apenas deixa de parecer um estranho do outro lado do vidro.\n\nNão preciso vencer minha própria sombra nem apagar o que doeu até aqui. Pela primeira vez em meses, o medo, a culpa e o cansaço assentam no mesmo corpo sem rasgar o chão. Posso acordar amanhã ${imperfectAdj}, com marcas nos olhos, mas ${wholeAdj}.`;
    },
    nextNodeId: 'a24_08a_integrated_aftermath',
  },

  a24_08a_integrated_aftermath: {
    id: 'a24_08a_integrated_aftermath',
    sceneId: 'scene_24_08a_integrated_aftermath',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Ar da Noite',
    timeLabel: 'Semana 10 · Sábado, 00:21',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Seu Quarto',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você destrava o trinco da janela e abre dois dedos do caixilho. Uma lufada fria com cheiro de asfalto lavado invade o quarto e espalha o ar abafado das últimas semanas. Em cima da mesa, você fecha o caderno sem arrancar nenhuma página — aceitando cada linha torta que trouxe você até aqui como parte legítima da sua própria história.',
    nextNodeId: 'a24_09_midnight_stillness',
  },

  a24_07b_yielded: {
    id: 'a24_07b_yielded',
    sceneId: 'scene_24_07b_yielded',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 10 · Sábado, 00:18',
    period: 'evening',
    atmosphere: 'quiet-offscreen',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender) => {
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';
      return `A frase morre antes de atravessar os dentes. Você abaixa os ombros, senta na beira da cama e concorda em silêncio com o que sempre manteve a porta fechada.\n\n“Isso. Fica ${quietAdj}. Ninguém precisa ouvir o barulho que faz quando a madrugada cai. Amanhã você levanta no horário, veste o casaco e segue exatamente como se nada tivesse rachado.”`;
    },
    nextNodeId: 'a24_08b_yielded_aftermath',
  },

  a24_08b_yielded_aftermath: {
    id: 'a24_08b_yielded_aftermath',
    sceneId: 'scene_24_08b_yielded_aftermath',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Porta Fechada',
    timeLabel: 'Semana 10 · Sábado, 00:21',
    period: 'evening',
    atmosphere: 'quiet-offscreen',
    speaker: 'narrator',
    speakerDisplay: () => 'Seu Quarto',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender) => {
      const convincedAdj = g === 'fem' ? 'convencida' : 'convencido';
      return `Você fecha o caderno depressa e o empurra para o fundo da gaveta, como se esconder o papel apagasse o tremor dos dedos. No reflexo escuro do vidro fechado, ensaia por um segundo o olhar neutro de segunda-feira no College — quase ${convincedAdj} de que não sentir nada é a mesma coisa que estar em paz.`;
    },
    nextNodeId: 'a24_09_midnight_stillness',
  },

  a24_09_midnight_stillness: {
    id: 'a24_09_midnight_stillness',
    sceneId: 'scene_24_09_midnight_stillness',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Madrugada',
    timeLabel: 'Semana 10 · Sábado, 00:25',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge · Silêncio',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) =>
      state.flags.a24_integrou_sombra
        ? 'Você pendura o casaco úmido na cadeira e apaga o abajur sem trancar a porta nem revisar o celular. Quando deita, a respiração alcança o fundo do peito pela primeira vez sem pressa, deixando a chuva fora da janela terminar o que começou.'
        : 'Você apaga o abajur sem tirar o casaco úmido até o último instante, deitando de lado contra a parede fria. Lá fora a chuva continua caindo sobre os telhados de Westbridge, e o quarto fica silencioso demais para saber onde termina o sono e onde começa a manhã.',
    nextNodeId: 'a24_09b_rain_before_dawn',
  },

  a24_09b_rain_before_dawn: {
    id: 'a24_09b_rain_before_dawn',
    sceneId: 'scene_24_09b_rain_before_dawn',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Antes das 04:02',
    timeLabel: 'Semana 10 · Sábado, 03:58',
    period: 'evening',
    atmosphere: 'dream-night',
    speaker: 'narrator',
    speakerDisplay: () => 'Antes do Amanhecer',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) =>
      state.flags.a24_integrou_sombra
        ? 'Quando os últimos pingos diminuem nas calhas por volta das quatro da manhã, o visor do celular no criado-mudo acende apenas com a hora comum — 04:02 — e volta a apagar sem nenhum alarme. Pela primeira vez em dez semanas, o horário atravessa o quarto sem arrancar o seu fôlego.'
        : 'Às 04:02, o quarto permanece rígido na meia-luz azulada. O temporal já vai longe pelo vale de Westbridge, mas os olhos abertos no travesseiro continuam vigiando a linha da porta — esperando o amanhecer como quem se prepara para outro turno longo.',
    nextNodeId: 'a24_10_end',
  },

  a24_10_end: {
    id: 'a24_10_end',
    sceneId: 'scene_24_10_end',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Entre Linhas · Fim do Capítulo 24',
    timeLabel: 'Semana 10 · Madrugada',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Entre Linhas',
    text: (_g: Gender, state: GameState) =>
      state.flags.a24_integrou_sombra
        ? 'Entre as linhas escritas no escuro e tudo o que ficou sem dizer ao longo do semestre, uma única verdade permaneceu de pé quando o relógio cruzou a madrugada: o dia seguinte finalmente pertence a quem decidiu acordar.'
        : 'Quando o silêncio fechou a cortina de novo, cada escolha guardada ao longo das últimas dez semanas ficou esperando do outro lado da porta pelo primeiro passo da manhã.',
    endOfChapter: 24,
    nextNodeId: 'a25_01_dawn_crossroads',
  },

  // =========================================================================
  // CAPÍTULO 25 — DEPOIS DA CHUVA + 6 EPÍLOGOS CINEMATOGRÁFICOS (29 NODES)
  // =========================================================================

  a25_01_dawn_crossroads: {
    id: 'a25_01_dawn_crossroads',
    sceneId: 'scene_25_01_dawn_crossroads',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 10 · Sábado, 08:15',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    hotspots: DAWN_CROSSROADS_HOTSPOTS,
    text: (_g: Gender, state: GameState) => {
      const ending = resolveEndingId(state);
      const moodLine =
        ending === 'ancora' || ending === 'eco_compartilhado'
          ? 'A luz limpa da manhã depois da chuva entra pela janela sem ferir os olhos. Pela primeira vez em semanas, o quarto parece apenas um quarto comum onde a noite finalmente terminou.'
          : ending === 'corredor_sem_fim'
            ? 'A luz clara da manhã entra pela janela, mas chega como se atravessasse uma lâmina grossa de vidro fosco. O corpo levanta no horário por puro hábito, ainda distante de tudo que está ao alcance das mãos.'
            : 'A chuva parou antes do amanhecer, deixando o vidro da janela frio e nítido. Lá embaixo a casa já respira no ritmo do sábado, e tudo o que você escolheu — ou calou — aguarda atrás desta porta.';

      return `${moodLine}\n\nAntes de girar a maçaneta pela última vez, olho uma vez mais ao redor do quarto — para a janela lavada, para a mesa e para o espaço silencioso antes do corredor.`;
    },
    nextNodeId: 'a25_02_morning_weight',
  },

  a25_02_morning_weight: {
    id: 'a25_02_morning_weight',
    sceneId: 'scene_25_02_morning_weight',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Primeira Hora',
    timeLabel: 'Semana 10 · Sábado, 08:20',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Manhã em Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const ending = resolveEndingId(state);
      if (ending === 'ancora') {
        const partnerName = PARTNER_NAMES[getEffectivePartner(state)].bare;
        return `Ao pegar o celular da mesa, há uma mensagem simples de ${partnerName} enviada cedo: sem cobrança, apenas um aviso curto de que o dia já começou lá fora. Você veste o moletom seco sem pressa, sentindo o peso normal da manhã nos ombros.`;
      }
      if (ending === 'eco_compartilhado') {
        return 'Você calça os tênis devagar enquanto ouve o som baixo da chaleira sendo apoiada no fogão lá embaixo. Pela primeira vez em meses, os barulhos da própria casa não dão vontade de trancar a porta antes que alguém suba.';
      }
      if (ending === 'cinzas_no_bolso') {
        return 'Na tela do celular, nenhuma notificação nova espera por você — só conversas antigas que ficaram interrompidas na última linha honesta ou no último silêncio. Você guarda o aparelho no bolso como quem carrega algo frio demais para esquentar.';
      }
      if (ending === 'mala_pronta') {
        return 'Você olha para a mochila encostada perto da cadeira e confere no automático se os documentos, o carregador e o dinheiro estão no bolso frontal. Tudo organizado como numa viagem curta — embora ninguém tenha pedido para você partir.';
      }
      if (ending === 'corredor_sem_fim') {
        return 'Seus dedos abotoam a manga da camisa e amarram o cadarço sem que você precise pensar na ordem dos gestos. É como assistir a alguém muito parecido com você se preparar para sair em uma manhã clara demais.';
      }
      return 'Você ajeita o colarinho no pequeno espelho da cômoda e testa um rosto neutro — descansado o bastante para ninguém fazer perguntas na escada, fechado o bastante para nada escapar sem permissão.';
    },
    nextNodeId: 'a25_03_bedroom_last_look',
  },

  a25_03_bedroom_last_look: {
    id: 'a25_03_bedroom_last_look',
    sceneId: 'scene_25_03_bedroom_last_look',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Memória do Quarto',
    timeLabel: 'Semana 10 · Sábado, 08:25',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const readyAdj = g === 'fem' ? 'pronta' : 'pronto';
      const ending = resolveEndingId(state);
      if (ending === 'ancora' || ending === 'eco_compartilhado') {
        return `Olho mais uma vez para as paredes deste quarto que guardou meus piores sustos desde o primeiro dia em Westbridge. Hoje ele parece menor, mais claro — não um esconderijo, só o ponto de onde finalmente estou ${readyAdj} para sair sem apagar metade de mim.`;
      }
      return `Olho para o tapete claro e para a escrivaninha onde passei tantas noites tentando organizar por fora o que desandava por dentro. Cada canto deste quarto sabe exatamente quanto eu falei — e quanto preferi deixar sem resposta.`;
    },
    nextNodeId: 'a25_04_hallway_breath',
  },

  a25_04_hallway_breath: {
    id: 'a25_04_hallway_breath',
    sceneId: 'scene_25_04_hallway_breath',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Soleira',
    timeLabel: 'Semana 10 · Sábado, 08:28',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Entre Linhas',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const ending = resolveEndingId(state);
      const outsideCue =
        ending === 'ancora'
          ? 'Do outro lado da janela, um pássaro canta no fio molhado em frente à rua que leva ao parque.'
          : ending === 'eco_compartilhado'
            ? 'Da sala lá embaixo sobe o murmúrio calmo da sua mãe e da sua irmã conversando perto da mesa.'
            : ending === 'cinzas_no_bolso'
              ? 'Lá fora, Westbridge já despertou sob um céu cinza-pálido que não devolve o que foi perdido.'
              : 'Lá fora, a cidade segue seu sábado comum — indiferente ao peso exato que você decidiu carregar pela escada.';

      return `${outsideCue} Você dá dois passos até a porta, inspira o ar fresco da manhã pela última vez dentro do quarto e deixa todo o semestre assentar atrás de si.`;
    },
    nextNodeId: 'a25_05_door_threshold',
  },

  a25_05_door_threshold: {
    id: 'a25_05_door_threshold',
    sceneId: 'scene_25_05_door_threshold',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Maçaneta',
    timeLabel: 'Semana 10 · Sábado, 08:30',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    choices: CAP25_DOOR_CHOICES,
    text: () =>
      'Minha mão encosta no metal frio da maçaneta. Não há mais vozes atrás da porta nem alarmes por tocar — apenas o primeiro passo real do dia depois da chuva.',
  },

  // -------------------------------------------------------------------------
  // EPÍLOGO 1 — ÂNCORA: INTEGRAÇÃO & NAMORO (4 NODES)
  // -------------------------------------------------------------------------

  a25_end_ancora_1: {
    id: 'a25_end_ancora_1',
    sceneId: 'scene_25_end_ancora_1',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge Street · Depois da Chuva',
    timeLabel: 'Semana 10 · Sábado, 09:05',
    period: 'morning',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = getEffectivePartner(state);
      return `${getAncoraPartnerOpening(partner, g)}\n\nSem tentar encurtar a resposta com um “tá tudo certo”, conto o quanto a madrugada pesou e o alívio estranho de não precisar mais esconder o tremor nas mãos.`;
    },
    nextNodeId: 'a25_end_ancora_2',
  },

  a25_end_ancora_2: {
    id: 'a25_end_ancora_2',
    sceneId: 'scene_25_end_ancora_2',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa do Fundo',
    timeLabel: 'Semana 10 · Sábado, 09:20',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = getEffectivePartner(state);
      return getAncoraPartnerCafeBeat(partner, g, state);
    },
    nextNodeId: 'a25_end_ancora_3',
  },

  a25_end_ancora_3: {
    id: 'a25_end_ancora_3',
    sceneId: 'scene_25_end_ancora_3',
    background: 'bg_rooftop_overlook.png',
    locationLabel: 'Mirante sobre Westbridge · Manhã Aberta',
    timeLabel: 'Semana 10 · Sábado, 09:42',
    period: 'morning',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = getEffectivePartner(state);
      return getAncoraPartnerParkBeat(partner, g);
    },
    nextNodeId: 'a25_end_ancora_4',
  },

  a25_end_ancora_4: {
    id: 'a25_end_ancora_4',
    sceneId: 'scene_25_end_ancora_4',
    background: 'bg_rooftop_overlook.png',
    locationLabel: 'Mirante sobre Westbridge · Manhã Clara',
    timeLabel: 'Semana 10 · Sábado, 10:00',
    period: 'morning',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'narrator',
    speakerDisplay: () => 'Depois da Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = getEffectivePartner(state);
      return getAncoraPartnerClosing(partner, g);
    },
    endOfChapter: 25,
    endingId: 'ancora',
  },

  // -------------------------------------------------------------------------
  // EPÍLOGO 2 — ECO COMPARTILHADO: ABERTURA VULNERÁVEL (4 NODES)
  // -------------------------------------------------------------------------

  a25_end_eco_1: {
    id: 'a25_end_eco_1',
    sceneId: 'scene_25_end_eco_1',
    background: 'bg_living_room_settled.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 10 · Sábado, 08:45',
    period: 'morning',
    atmosphere: 'warm-morning',
    audioCue: 'warmth',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'mother', active: true },
    text: (g: Gender, state: GameState) => {
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const frameDetail = state.flags.a23_endireitou_quadro
        ? 'O quadro já repousa reto na parede da sala, sem o desnível que incomodava os olhos havia semanas.'
        : 'Antes mesmo de sentar à mesa, você encosta de leve no quadro da parede e o coloca no prumo certo pela primeira vez.';
      const helenaDetail = state.flags.grief_supported_family
        ? 'Na prateleira alta, a foto da Vó Helena apanha o primeiro raio claro da manhã — lembrança quieta da noite em que você não soltou a mão da sua família na cozinha.'
        : 'Na prateleira alta, o retrato antigo da Vó Helena finalmente divide a luz da sala sem nenhuma caixa fechada em volta.';

      return `${frameDetail} ${helenaDetail} Sua mãe pousa duas canecas sobre a mesa e sua irmã aparece na porta da cozinha sem aquele tom apressado de defesa. Quando ela pergunta baixinho se você finalmente conseguiu descansar, você não desvia o rosto nem inventa desculpa de trabalho do College.\n\n“Eu não estive bem nessas últimas semanas — e tentei segurar tudo ${aloneAdj} por tempo demais. Não quero mais fingir que a porta tá fechada quando tô mal.” Sua mãe não apressa conselho nenhum: apenas puxa a cadeira ao lado da sua e fica.`;
    },
    nextNodeId: 'a25_end_eco_2',
  },

  a25_end_eco_2: {
    id: 'a25_end_eco_2',
    sceneId: 'scene_25_end_eco_2',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Semana 10 · Sábado, 09:05',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'father', active: false },
    rightChar: { id: 'sister', active: true },
    text: (_g: Gender, state: GameState) => {
      const kitchenMemory = state.flags.grief_supported_family
        ? 'A mesma cozinha que ouviu o choro pela Vó Helena agora recebe a manhã sem peso escondido. '
        : 'A mesma cozinha onde a notícia da Vó Helena chegou no silêncio da noite agora abre espaço para respirar junto. ';
      return `${kitchenMemory}Na luz clara da manhã, sua irmã divide o prato de torradas no centro da mesa sem fazer piada nervosa, enquanto seu pai enche as quatro canecas com chá quente direto do bule e senta na ponta sem celular na mão. “Se precisar faltar um dia no trabalho de campo ou remarcar coisa do College pra respirar”, ele diz simples, ajustando os óculos, “a gente resolve junto desta vez.” A conversa não conserta tudo de uma vez — mas pela primeira vez tem espaço para caber dentro da mesma casa.`;
    },
    nextNodeId: 'a25_end_eco_3',
  },

  a25_end_eco_3: {
    id: 'a25_end_eco_3',
    sceneId: 'scene_25_end_eco_3',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge Street · Manhã Aberta',
    timeLabel: 'Semana 10 · Sábado, 09:32',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Mais tarde, saio para dar uma volta curta pela calçada lavada da Westbridge Street. Quando o vento frio bate no rosto diante das vitrines que abrem para o sábado, mando uma mensagem honesta para Noah confirmando o horário do estudo de segunda — sem prometer presença onde não aguento, dizendo apenas o que consigo entregar com calma.',
    nextNodeId: 'a25_end_eco_4',
  },

  a25_end_eco_4: {
    id: 'a25_end_eco_4',
    sceneId: 'scene_25_end_eco_4',
    background: 'bg_riverside_park.png',
    locationLabel: 'Riverside Park · Depois da Chuva',
    timeLabel: 'Semana 10 · Sábado, 09:55',
    period: 'morning',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'narrator',
    speakerDisplay: () => 'Depois da Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const readyAdj = g === 'fem' ? 'pronta' : 'pronto';
      return `Perto da grade do Riverside Park, o sol fura as nuvens baixas e ilumina a água rápida depois da tempestade. Você ainda tem dias difíceis pela frente no College e conversas que vão exigir coragem peça por peça, mas a casa deixou de ser um palco de silêncios educados.\n\nNada se resolveu num passe de mágica — você apenas ficou ${readyAdj} para ser ouvido de verdade.`;
    },
    endOfChapter: 25,
    endingId: 'eco_compartilhado',
  },

  // -------------------------------------------------------------------------
  // EPÍLOGO 3 — CINZAS NO BOLSO: O PREÇO DA TRAIÇÃO (4 NODES)
  // -------------------------------------------------------------------------

  a25_end_cinzas_1: {
    id: 'a25_end_cinzas_1',
    sceneId: 'scene_25_end_cinzas_1',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Manhã Cinza',
    timeLabel: 'Semana 10 · Sábado, 09:20',
    period: 'morning',
    atmosphere: 'overcast-street',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = getEffectivePartner(state);
      const partnerLabel = PARTNER_NAMES[partner].bare;
      const honestAdj = g === 'fem' ? 'honesta' : 'honesto';
      const arthurNote = state.flags.grief_arthur_honored
        ? 'O Corner Coffee reabriu quieto pela família do Arthur — há flores frescas perto do retrato dele atrás do balcão, lembrando que você soube honrar a despedida ali na porta, mesmo quando falhou onde mais importava.'
        : 'O Corner Coffee reabriu em silêncio pela família do Arthur — e a ausência dele atrás do balcão deixa a manhã ainda mais vazia do que parecia da calçada.';
      const hadHonesty = Boolean(
        state.flags.a19_despedida_limpa || state.flags.a14_confessou_traicao,
      );
      if (hadHonesty) {
        return `Você entra no Corner Coffee achando que o movimento discreto da manhã vai disfarçar o peso nos ombros, mas trava a dois passos do balcão. ${arthurNote}\n\nPerto da janela molhada, ${partnerLabel} recolhe a mochila e ergue os olhos por um segundo exato — sem raiva escandalosa, sem cena, apenas a distância serena e definitiva de quem fechou a porta por dentro.\n\n“Eu sei que no fim você parou de mentir e foi ${honestAdj} comigo”, a voz sai baixa antes de a porta de vidro bater atrás de quem você escolheu trair. “Mas mesmo a verdade que chega por último não consegue reconstruir a confiança que quebrou no caminho.”`;
      }
      return `Você entra no Corner Coffee achando que o movimento discreto da manhã vai disfarçar o peso nos ombros, mas trava a dois passos do balcão. ${arthurNote}\n\nPerto da janela molhada, ${partnerLabel} recolhe a mochila e ergue os olhos por um segundo exato — sem raiva escandalosa, sem cena, apenas o vazio limpo de quem não espera mais explicação nenhuma.\n\n“Eu não vim pedir nada, nem ouvir desculpa atrasada”, a voz sai baixa antes de a porta de vidro bater atrás de quem você escolheu trair. “Só não finge que não sabe o que ficou no meio do caminho.”`;
    },
    nextNodeId: 'a25_end_cinzas_2',
  },

  a25_end_cinzas_2: {
    id: 'a25_end_cinzas_2',
    sceneId: 'scene_25_end_cinzas_2',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa Vazia',
    timeLabel: 'Semana 10 · Sábado, 09:28',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';
      const counterDetail = state.flags.grief_arthur_honored
        ? 'O jovem da família do Arthur apoia um copo morno no balcão ao lado do guardanapo dobrado, passando de leve os olhos pelo bilhete comemorativo perto da caixa'
        : 'O jovem da família do Arthur apoia um copo morno no balcão vazio onde antes o próprio Arthur servia sem pedir explicação';
      return `O sino pequeno acima da porta de vidro balança mais duas vezes e para. Pela vitrine embaçada, vejo suas costas cruzarem a faixa de pedestres sem olhar uma única vez para trás. ${counterDetail}, e eu deixo a nota ali sem tocar no café — incapaz de ficar ${seatedAdj} onde antes havia conversa inteira.`;
    },
    nextNodeId: 'a25_end_cinzas_3',
  },

  a25_end_cinzas_3: {
    id: 'a25_end_cinzas_3',
    sceneId: 'scene_25_end_cinzas_3',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge Street · Calçada Fria',
    timeLabel: 'Semana 10 · Sábado, 09:42',
    period: 'morning',
    atmosphere: 'overcast-street',
    audioCue: 'dread',
    speaker: 'narrator',
    speakerDisplay: () => 'Westbridge Street',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      return `Do lado de fora, a chuva parou, mas o vento traz o cheiro frio de folha queimada pelo meio-fio. Você enfia as mãos nos bolsos do casaco e caminha ${aloneAdj} na direção oposta à do centro. Cada esquina de Westbridge parece guardar a marca exata de um atalho covarde que parecia pequeno na hora em que você o escolheu.`;
    },
    nextNodeId: 'a25_end_cinzas_4',
  },

  a25_end_cinzas_4: {
    id: 'a25_end_cinzas_4',
    sceneId: 'scene_25_end_cinzas_4',
    background: 'bg_riverside_park.png',
    locationLabel: 'Riverside Park · Margem Cinza',
    timeLabel: 'Semana 10 · Sábado, 09:58',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Depois da Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const stoppedAdj = g === 'fem' ? 'Parada' : 'Parado';
      return `${stoppedAdj} perto da grade do parque enquanto desconhecidos atravessam a ponte sob o céu fechado, você entende o que sobra quando a poeira assenta. Algumas perdas não permitem atalho nem segunda tomada: o College abre na segunda-feira, a cidade continua no mesmo lugar, e a confiança quebrada fica com você como cinza fria — impossível de apagar, impossível de devolver a quem pagou por ela.`;
    },
    endOfChapter: 25,
    endingId: 'cinzas_no_bolso',
  },

  // -------------------------------------------------------------------------
  // EPÍLOGO 4 — VIDRO FECHADO: SOBREVIVÊNCIA FRIA (4 NODES)
  // -------------------------------------------------------------------------

  a25_end_vidro_1: {
    id: 'a25_end_vidro_1',
    sceneId: 'scene_25_end_vidro_1',
    background: 'bg_college.png',
    locationLabel: 'Westbridge College · Pátio',
    timeLabel: 'Semana 10 · Segunda, 08:10',
    period: 'school',
    atmosphere: 'autumn-college',
    audioCue: 'glitch',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No pátio seco do College depois do fim de semana chuvoso, tudo parece funcionar exatamente dentro do esperado. Cumprimento Noah na entrada com um aceno preciso, confirmo o horário do grupo de estudo com Chloe e sigo em frente sem deixar ninguém se demorar no meu rosto mais do que dois segundos.\n\nNinguém pergunta o que aconteceu nas madrugadas das últimas semanas porque não deixei nenhuma ponta solta à vista. Por fora, está tudo intacto.',
    nextNodeId: 'a25_end_vidro_2',
  },

  a25_end_vidro_2: {
    id: 'a25_end_vidro_2',
    sceneId: 'scene_25_end_vidro_2',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Entrada da Ala',
    timeLabel: 'Semana 10 · Segunda, 08:18',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor do College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No corredor principal, um grupo ri perto da escada e alguém pergunta se você terminou a lista de leitura. Sua resposta sai educada, na medida exata para encerrar o assunto com simpatia sem abrir convite. As pessoas sorriem de volta e passam adiante — satisfeitas com a superfície lisa que você treinou o semestre inteiro para oferecer.',
    nextNodeId: 'a25_end_vidro_3',
  },

  a25_end_vidro_3: {
    id: 'a25_end_vidro_3',
    sceneId: 'scene_25_end_vidro_3',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Mural de Vidro',
    timeLabel: 'Semana 10 · Segunda, 08:24',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Passo diante da porta envidraçada do mural de avisos e encaro meu reflexo por meio segundo antes de virar a chave do armário. Não há olheira exagerada, não há tremor nas mãos, não há nada que entregue o frio seco atrás das costelas. Tudo funciona no horário — como um relógio fechado a vácuo que nunca atrasa porque nada de fora consegue tocá-lo.',
    nextNodeId: 'a25_end_vidro_4',
  },

  a25_end_vidro_4: {
    id: 'a25_end_vidro_4',
    sceneId: 'scene_25_end_vidro_4',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor',
    timeLabel: 'Semana 10 · Segunda, 08:30',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Depois da Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const protectedAdj = g === 'fem' ? 'protegida' : 'protegido';
      return `Encostando a porta do armário no corredor do College, você observa o movimento das aulas passar como quem olha uma rua movimentada através de uma vitrine grossa. Você não desmoronou, não brigou com ninguém e não deixou rastros no caderno. Apenas ergueu um vidro transparente e firme entre o que sente e o mundo inteiro.\n\nEstá ${protectedAdj}. E completamente impossível de alcançar.`;
    },
    endOfChapter: 25,
    endingId: 'vidro_fechado',
  },

  // -------------------------------------------------------------------------
  // EPÍLOGO 5 — CORREDOR SEM FIM: DISSOCIAÇÃO EMOCIONAL (4 NODES)
  // -------------------------------------------------------------------------

  a25_end_corredor_1: {
    id: 'a25_end_corredor_1',
    sceneId: 'scene_25_end_corredor_1',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Corredor Leste',
    timeLabel: 'Semana 10 · Segunda, 08:25',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'As luzes brancas do corredor do College zumbem acima da minha cabeça como se viessem de três andares acima. Alguém diz meu nome perto dos armários; minha boca responde no automático, na entonação certa, mas a voz soa distante — como um áudio tocando dentro de outro cômodo.\n\nSigo andando em linha reta pelo piso liso, vendo minhas próprias mãos segurarem a alça da mochila sem sentir o peso dela contra o ombro. Tudo ao redor continua acontecendo, só que sem mim dentro da cena.',
    nextNodeId: 'a25_end_corredor_2',
  },

  a25_end_corredor_2: {
    id: 'a25_end_corredor_2',
    sceneId: 'scene_25_end_corredor_2',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Banco do Corredor',
    timeLabel: 'Semana 10 · Segunda, 08:30',
    period: 'school',
    atmosphere: 'quiet-offscreen',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor Leste',
    leftChar: { id: 'protagonist', active: false },
    text: () =>
      'Você apoia as costas nos azulejos frios ao lado da porta da sala e abre o caderno sobre os joelhos. Os olhos percorrem três vezes a mesma linha de anotações da semana passada, mas as letras parecem desenhos soltos sem significado. Passos ecoam perto dos seus pés, risadas se cruzam no ar, e cada som chega abafado como se o corredor inteiro estivesse debaixo de água parada.',
    nextNodeId: 'a25_end_corredor_3',
  },

  a25_end_corredor_3: {
    id: 'a25_end_corredor_3',
    sceneId: 'scene_25_end_corredor_3',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Sinal da Primeira Aula',
    timeLabel: 'Semana 10 · Segunda, 08:36',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: false },
    text: () =>
      'Quando o primeiro sinal toca alto no teto, os estudantes ao redor recolhem as mochilas e atravessam as portas das salas em blocos apressados. Eu me levanto junto, fecho o caderno e fecho o armário no mesmo compasso mecânico, mas continuo observando o gesto como se fosse espectador atrás de um vidro fosco — presente no horário, ausente de todo o resto.',
    nextNodeId: 'a25_end_corredor_4',
  },

  a25_end_corredor_4: {
    id: 'a25_end_corredor_4',
    sceneId: 'scene_25_end_corredor_4',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge College · Silêncio Branco',
    timeLabel: 'Semana 10 · Segunda, 08:42',
    period: 'school',
    atmosphere: 'subtle-aura',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Depois da Chuva',
    leftChar: { id: 'protagonist', active: false },
    text: () =>
      'Quando as portas das salas se fecham uma por uma, o corredor comprido fica vazio e silencioso. A tempestade de Westbridge passou lá fora, mas dentro de você o tempo simplesmente deixou de marcar diferença entre segunda-feira e madrugada.\n\nEm pé diante dos armários alinhados, você permanece ausente de si no próprio caminho — esperando em silêncio pelo momento em que terá coragem de bater na porta por dentro e voltar a responder.',
    endOfChapter: 25,
    endingId: 'corredor_sem_fim',
  },

  // -------------------------------------------------------------------------
  // EPÍLOGO 6 — MALA PRONTA: FUGA E REPETIÇÃO (4 NODES)
  // -------------------------------------------------------------------------

  a25_end_mala_1: {
    id: 'a25_end_mala_1',
    sceneId: 'scene_25_end_mala_1',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Quarto Vazio',
    timeLabel: 'Semana 10 · Sábado, 08:20',
    period: 'morning',
    atmosphere: 'overcast-street',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const convincedAdj = g === 'fem' ? 'convencida' : 'convencido';
      return `Coloco apenas o necessário dentro da mochila — carregador, documentos, duas mudas de roupa — enquanto a casa ainda hesita em começar o sábado. Deixo um bilhete curto em cima da mesa dizendo que vou passar uns dias fora para respirar antes de retomar as aulas do College.\n\nRepito para mim que mudar de CEP, apagar contatos antigos e começar em uma rua nova vai desligar de vez tudo o que pesou nestas dez semanas, quase ${convincedAdj} de que o problema morava apenas nas paredes deste bairro.`;
    },
    nextNodeId: 'a25_end_mala_2',
  },

  a25_end_mala_2: {
    id: 'a25_end_mala_2',
    sceneId: 'scene_25_end_mala_2',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala Silenciosa',
    timeLabel: 'Semana 10 · Sábado, 08:36',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Sala em Silêncio',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você desce a escada com as alças firmes nos ombros e apoia a chave reserva da casa em cima do aparador da sala, evitando olhar por mais de um segundo para o quadro na parede ou para a porta da cozinha. Tudo ali dentro parece um cenário que outra pessoa pode arrumar depois que você já estiver longe do bairro.',
    nextNodeId: 'a25_end_mala_3',
  },

  a25_end_mala_3: {
    id: 'a25_end_mala_3',
    sceneId: 'scene_25_end_mala_3',
    background: 'bg_train_station_0402.png',
    locationLabel: 'Estação de Westbridge · Plataforma',
    timeLabel: 'Semana 10 · Sábado, 08:50',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Depois de cruzar a Westbridge Street sem olhar para trás, entro na plataforma quase vazia da estação enquanto a neblina fina escorre pela cobertura metálica. No celular, silenciei os grupos do College e arquivei as últimas mensagens antes mesmo de passar pela catraca — chamando de recomeço o hábito antigo de cortar qualquer fio que possa puxar meu nome para trás.',
    nextNodeId: 'a25_end_mala_4',
  },

  a25_end_mala_4: {
    id: 'a25_end_mala_4',
    sceneId: 'scene_25_end_mala_4',
    background: 'bg_train_station_0402.png',
    locationLabel: 'Estação de Westbridge · Trilhos de Partida',
    timeLabel: 'Semana 10 · Sábado, 09:05',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Depois da Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Na beira da plataforma de Westbridge, você ajusta a alça da mochila no ombro e confere o horário do próximo trem na tela do celular. Ninguém corre até o portão para segurar seu braço — porque você já fechou cada ponte antes mesmo de sair do bairro.\n\nQuando entra no vagão que deixa a estação para trás, a chuva antiga secou nos trilhos, mas o mesmo silêncio fechado segue viajando bem encostado nas suas costas.',
    endOfChapter: 25,
    endingId: 'mala_pronta',
  },
};
