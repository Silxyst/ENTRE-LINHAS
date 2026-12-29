import type { ChoiceOption, GameState, Gender, HotspotItem, StoryNode } from '../types';
import { resolveAct4Partner, type Act4Partner } from './act4';

export const ACT7_START_NODE_ID = 'a7_01_wednesday_dawn';

const PARTNER_LABELS: Record<Act4Partner, { bare: string; withArticle: string }> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas' },
};

const SISTER_WITNESS_CHOICES: ChoiceOption[] = [
  {
    id: 'a7_admit_sister',
    text: () =>
      '“Não... eu não lembro de ter saído do quarto. Promete que não conta pra mãe ainda — só me acorda de verdade se me vir lá de novo.”',
    nextNodeId: 'a7_02a_sister_ally',
    flagToSet: 'a7_admitiu_irma',
    relationShift: {
      from: 'protagonist',
      to: 'sister',
      proximity: 'close',
      trust: 'close',
    },
    auraDelta: { isolation: -3, disconnection: -2 },
    decisionId: 'dec_a7_irma_testemunha',
    auditNote:
      'Você não negou o que sua irmã viu no topo da escada e firmou um pacto honesto para ela te acordar caso aconteça outra vez.',
  },
  {
    id: 'a7_brush_off_sister',
    text: () =>
      '“Você tava com sono e confundiu com o pai. Para de inventar coisa logo cedo.”',
    nextNodeId: 'a7_02b_sister_hurt',
    flagToSet: 'a7_negou_irma',
    isNegativeOption: true,
    relationShift: {
      from: 'protagonist',
      to: 'sister',
      proximity: 'guarded',
      trust: 'distant',
    },
    auraDelta: { isolation: 4, disconnection: 3, selfNegation: 2 },
    decisionId: 'dec_a7_irma_testemunha',
    auditNote:
      'Você cortou o aviso da sua irmã como se fosse invenção de sono e fechou a única testemunha dentro de casa.',
  },
];

const HALL_SUMMARY_CHOICES: ChoiceOption[] = [
  {
    id: 'a7_ask_summary',
    text: () =>
      '“Espera... que resumo? Que horas você achou isso na sua carteira?”',
    nextNodeId: 'a7_02e_summary_proof',
    flagToSet: 'a7_perguntou_resumo',
    auraDelta: { isolation: -1, disconnection: -1 },
    decisionId: 'dec_a7_resumo_chloe',
    auditNote:
      'No corredor do College, você não escondeu o susto e pediu para ver a folha que Chloe encontrou na própria carteira.',
  },
  {
    id: 'a7_play_along_summary',
    text: () =>
      '“Imagina... fiz correndo antes de sair de casa, nem tem o que agradecer.”',
    nextNodeId: 'a7_02f_summary_mask',
    flagToSet: 'a7_fingiu_lembrar',
    isNegativeOption: true,
    auraDelta: { isolation: 2, selfNegation: 2, disconnection: 2 },
    decisionId: 'dec_a7_resumo_chloe',
    auditNote:
      'Você fingiu se lembrar de um resumo que não escreveu, sustentando uma normalidade falsa diante de Chloe e Noah.',
  },
];

const DINNER_CHECK_CHOICES: ChoiceOption[] = [
  {
    id: 'a7_dinner_warm',
    text: (g: Gender) =>
      `“Tô só ${g === 'fem' ? 'cansada' : 'cansado'} da semana no College, mãe. A comida tá boa — ${g === 'fem' ? 'obrigada' : 'obrigado'}.”`,
    nextNodeId: 'a7_05e_dinner_soft',
    flagToSet: 'a7_jantar_calmo',
    auraDelta: { isolation: -2, disconnection: -2 },
    decisionId: 'dec_a7_jantar_quarta',
    auditNote:
      'No jantar de quarta à noite, você respondeu com calma aos seus pais e preservou um instante de paz antes de dormir.',
  },
  {
    id: 'a7_dinner_excuse',
    text: () =>
      '“Tô sem muita fome hoje. Vou subir pro quarto pra descansar cedo.”',
    nextNodeId: 'a7_05f_dinner_retreat',
    flagToSet: 'a7_subiu_cedo',
    isNegativeOption: true,
    auraDelta: { isolation: 3, disconnection: 3 },
    decisionId: 'dec_a7_jantar_quarta',
    auditNote:
      'Você deixou o prato quase intacto e subiu cedo para o quarto, deixando sua mãe e seu pai apreensivos na sala.',
  },
];

const PARK_CAP7_HOTSPOTS: HotspotItem[] = [
  {
    id: 'banco_cap7',
    label: 'Banco da margem',
    xPercent: 34,
    yPercent: 58,
    flagToSet: 'inspected_banco_cap7',
    description: () =>
      'As tábuas escuras do banco brilham de umidade sob a garoa fina. Bem no centro do encosto molhado de madeira, alguém riscou de leve com ponta de chave as palavras “NÃO DORME” — os sulcos claros da madeira raspada parecem recentes demais para terem passado por uma semana de chuva.',
  },
  {
    id: 'agua_cap7',
    label: 'Margem do rio',
    xPercent: 72,
    yPercent: 64,
    flagToSet: 'inspected_agua_cap7',
    description: () =>
      'A correnteza baixa passa escura entre as pedras da margem, levando folhas molhadas de plátano. Na superfície turva, o reflexo das árvores balança sob os pingos da garoa, mas o contorno do seu rosto na água parece ficar imóvel por um segundo inteiro antes de ondular de novo.',
  },
];

const CAP7_PARTNER_CHOICES: ChoiceOption[] = [
  {
    id: 'a7_partner_repair',
    text: (g: Gender) => {
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      return `“Desculpa se te fechei a cara ontem e sumi hoje na saída... minha irmã me viu ${stoppedAdj} no topo da escada de madrugada sem eu lembrar. Eu não quero atravessar essa semana no escuro.”`;
    },
    nextNodeId: 'a7_05a_partner_stays',
    flagToSet: 'a7_abriu_parque',
    auraDelta: { isolation: -5, disconnection: -5, resentment: -3 },
    decisionId: 'dec_a7_parque_vinculo',
    auditNote:
      'Na trilha do Riverside Park, você baixou a guarda, reparou a distância de ontem e dividiu o que está acontecendo dentro de casa.',
  },
  {
    id: 'a7_partner_push',
    text: () =>
      '“É melhor a gente ficar afastado por uns dias até eu entender o que tá acontecendo na minha cabeça.”',
    nextNodeId: 'a7_05b_partner_leaves',
    flagToSet: 'a7_afastou_parque',
    isNegativeOption: true,
    auraDelta: { isolation: 6, disconnection: 6, resentment: 3 },
    decisionId: 'dec_a7_parque_vinculo',
    auditNote:
      'No parque, você empurrou para longe quem veio te procurar e escolheu atravessar o medo completamente sem apoio.',
  },
];

export const ACT7_NODES: Record<string, StoryNode> = {
  a7_01_wednesday_dawn: {
    id: 'a7_01_wednesday_dawn',
    sceneId: 'scene_42_wednesday_dawn',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Quarta, 06:50',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const sisterFlagNote = state.flags.a6_perguntou_pais
        ? 'O peso do que meu pai contou ontem ainda não saiu do peito, então acordo antes mesmo do despertador tocar.'
        : 'Acordo antes do despertador com a garganta seca e a sensação de que o quarto ficou gelado durante a madrugada.';

      return `${sisterFlagNote} Olho primeiro para o assoalho perto da janela: as marcas úmidas de ontem já secaram na madeira, sem deixar nem sombra da meia molhada. Só que, quando me levanto para fechar a cortina, paro com a mão no ar — a trava da janela está aberta meio dedo, deixando um fio cortante de ar frio entrar pelo vidro, e eu tenho certeza absoluta de que ela estava fechada antes de dormir.\n\nVisto o casaco por cima da camisa e desço a escada devagar tentando não acordar a casa inteira. Na sala ainda meio escura, perto do quadro apoiado em cima da caixa ao lado do aquecedor, minha irmã mais nova já está de pé junto à mesa — quieta demais para uma quarta-feira cedo.`;
    },
    nextNodeId: 'a7_02_sister_witness',
  },

  a7_02_sister_witness: {
    id: 'a7_02_sister_witness',
    sceneId: 'scene_43_sister_witness',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quarta, 07:38',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: (g: Gender) => {
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      return `Lá dentro da cozinha, o clique distante da chaleira anuncia que a mãe acabou de acender o fogão. Antes que ela apareça na porta da sala, sua irmã deixa de lado o tom implicante de sempre, olha rápido para o corredor e fala baixo, quase sem mexer os ombros: “Ei... ontem à noite eu levantei pra beber água e você tava ${stoppedAdj} no topo da escada olhando pro escuro. Eu te chamei e você só falou ‘não abre a janela ainda’. Você lembra disso?”`;
    },
    choices: SISTER_WITNESS_CHOICES,
  },

  a7_02a_sister_ally: {
    id: 'a7_02a_sister_ally',
    sceneId: 'scene_43a_sister_ally',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quarta, 07:40',
    period: 'morning',
    atmosphere: 'warm-morning',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      'Ela engole seco, visivelmente assustada por um instante ao perceber que você não está brincando, mas firma o olhar sem recuar na direção da escada. “Tá... eu não falo nada pra ela hoje”, promete em voz baixa, segurando a alça da mochila perto da mesa. “Mas se você aparecer no corredor de novo às três da manhã, eu jogo água fria na tua cara até você acordar.” Mesmo com o medo no ar, pela primeira vez em semanas alguém dentro desta casa está olhando para o mesmo lado que você.',
    nextNodeId: 'a7_02c_morning_walk',
  },

  a7_02b_sister_hurt: {
    id: 'a7_02b_sister_hurt',
    sceneId: 'scene_43b_sister_hurt',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quarta, 07:40',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      'Ela fecha a cara na mesma hora, com os ombros travando de raiva e vergonha por ter se preocupado em voz alta. Sem discutir mais uma linha, puxa a mochila com força de cima da cadeira perto das caixas e sai batendo o pé para a cozinha, resmungando baixo que não vai mais perder tempo tentando avisar nada para quem finge que está tudo normal.',
    nextNodeId: 'a7_02c_morning_walk',
  },

  a7_02c_morning_walk: {
    id: 'a7_02c_morning_walk',
    sceneId: 'scene_43c_morning_walk',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Quarta, 08:22',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const sisterNote = state.flags.a7_admitiu_irma
        ? 'O pacto sussurrado com minha irmã ainda pesa no fundo da garganta'
        : 'O jeito seco com que cortei minha irmã na sala ainda atravessa o meu peito';

      return `${sisterNote} enquanto desço a High Street devagar sob uma garoa fina que molha a gola do casaco. Ao redor, a cidade inteira funciona no piloto automático: toldos verdes subindo nas fachadas antigas, o cheiro quente de pão assado e café forte escapando da padaria da esquina, vizinhos apressados desviando das poças no meio-fio a caminho do trabalho.\n\nDepois de descobrir que estive de pé no topo da escada sem lembrar, essa normalidade comum chega a irritar. Todo mundo segue a quarta-feira como se a noite não tivesse deixado fresta nenhuma aberta.`;
    },
    nextNodeId: 'a7_02d_college_hall',
  },

  a7_02d_college_hall: {
    id: 'a7_02d_college_hall',
    sceneId: 'scene_43d_college_hall',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Quarta, 11:45',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: (_g: Gender, state: GameState) => {
      const explodedCorridor = Boolean(state.flags.a6_explodiu_corredor);
      const intro = explodedCorridor
        ? 'No intervalo do almoço, o burburinho dos armários do College diminui por um segundo quando Chloe e Noah passam perto do bloco B. Noah mantém uma distância educada e só faz um aceno curto de cabeça depois do clima tenso de ontem, mas Chloe quebra o gelo sem guardar mágoa, ajeitando a alça da pasta no ombro.'
        : 'No intervalo do almoço, o corredor do College ganha um ritmo quase leve entre os armários abertos. Chloe e Noah diminuem o passo ao passarem por você com as pastas debaixo do braço, trocando comentários rápidos sobre a aula de História antes de Chloe sorrir tranquila.';

      return `${intro} “Ei, ainda bem que te achei! Ah, valeu por ter deixado aquele resumo manuscrito na minha carteira antes da primeira aula! Ficou super bem feito — nem te vi entrar na sala.”\n\nSeu corpo esfria no lugar antes da resposta sair: você chegou direto para o segundo horário e não escreveu nem entregou resumo nenhum hoje.`;
    },
    choices: HALL_SUMMARY_CHOICES,
  },

  a7_02e_summary_proof: {
    id: 'a7_02e_summary_proof',
    sceneId: 'scene_43e_summary_proof',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Quarta, 11:47',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: () =>
      'Chloe franze um pouco a testa, abre o zíper da pasta e tira uma folha pautada dobrada ao meio. “Esse aqui, ó — tava em cima da minha carteira quando entrei às oito e dez.” Você baixa os olhos para o papel e o ar foge do peito: cada letra inclinada, cada traço de caneta preta nas margens é a sua caligrafia exata, limpa e firme, com a data de hoje no topo e uma anotação minúscula no canto superior direito: “04:15”. Ao lado de Chloe, Noah olha de relance para a folha e depois para o seu rosto, estranhando o seu silêncio pálido no meio do corredor.',
    nextNodeId: 'a7_03_park_escape',
  },

  a7_02f_summary_mask: {
    id: 'a7_02f_summary_mask',
    sceneId: 'scene_43f_summary_mask',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Quarta, 11:47',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: () =>
      'Chloe sorri agradecida, acena uma última vez e segue com Noah pelo corredor rumo à cantina. Assim que os dois viram a esquina, você encosta as costas no metal frio do armário com o estômago embrulhado — fingir que lembra de uma coisa que você sabe que não fez deixa um gosto ainda pior do que admitir o branco na frente deles.',
    nextNodeId: 'a7_03_park_escape',
  },

  a7_03_park_escape: {
    id: 'a7_03_park_escape',
    sceneId: 'scene_44_park_escape',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Margem',
    timeLabel: 'Semana 5 · Quarta, 15:40',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Westbridge',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Depois das aulas, você evita o caminho habitual de volta e desvia os passos até o Riverside Park, tentando puxar ar frio para os pulmões longe das paredes fechadas de casa e do corredor estreito do College. Sob a garoa mansa da tarde, o parque está quase vazio entre as árvores escuras e a beira do rio.',
    hotspots: PARK_CAP7_HOTSPOTS,
    nextNodeId: 'a7_04_partner_crossroads',
  },

  a7_04_partner_crossroads: {
    id: 'a7_04_partner_crossroads',
    sceneId: 'scene_45_partner_crossroads',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Trilha de Cascalho',
    timeLabel: 'Semana 5 · Quarta, 16:05',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Trilha',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const dating = Boolean(state.flags.romance_namorando);
      const suspectedYesterday = Boolean(state.flags.a6_desconfiou_parceiro);

      if (dating && suspectedYesterday) {
        if (partner === 'olivia') {
          return 'Passos apressados rangem no cascalho molhado atrás de você. Olivia aparece entre as árvores sem o guarda-chuva aberto, com o cachecol torto de quem saiu do College correndo assim que percebeu que você não estava no portão. Quando para à sua frente, a mágoa do pátio de ontem ainda está nítida nos olhos dela — misturada com um medo sincero de te perder no meio do caminho. “Você sumiu na saída sem mandar uma mensagem”, ela diz baixo, com a voz falhando por um segundo. “Eu ainda tô magoada com ontem... mas não consigo ficar parada vendo você desaparecer assim.”';
        }
        if (partner === 'maya') {
          return 'O cascalho estala sob passos firmes até Maya alcançar a trilha da margem, segurando a pasta contra o peito para proteger da garoa. Ela veio direto do College atrás de você, mesmo depois do silêncio ferido de ontem no almoço. Os olhos dela sustentam os seus sem rodeios. “Você saiu sem falar com ninguém quando o sinal bateu”, ela fala baixo, contendo a própria defesa. “Ontem doeu pra caramba ouvir aquilo de você, tá? Mas se alguma coisa tá te puxando pro fundo, eu não vou só assistir de longe.”';
        }
        if (partner === 'ethan') {
          return 'Ethan vem descendo a trilha de cascalho rápido demais, com as mãos enfiadas no casaco e os ombros tensos de quem rodou o entorno do College inteiro antes de pensar no parque. A decepção de ontem ainda pesa entre vocês dois quando ele para a um metro de distância, respirando fundo no ar frio. “Você sumiu no portão sem olhar pra trás”, ele diz sem nenhuma tentativa de piada. “Ainda tô tentando digerir o que você jogou em cima de mim ontem... mas eu namoro contigo de verdade, não só nos dias fáceis. Me diz o que tá rolando.”';
        }
        return 'Lucas surge na curva de cascalho com a respiração curta de quem subiu e desceu a rua do College procurando seu casaco na saída. A rachadura de ontem no pátio ainda está marcada no jeito cauteloso como ele para a um passo de você, sem tocar antes de saber se pode. “Eu vi que você não foi pra parada do ônibus”, ele diz baixo, os olhos cansados mas inteiros. “O que você perguntou ontem ainda tá aqui atravessado em mim... só que eu não vou virar as costas e te deixar sumir desse jeito.”';
      }

      if (dating) {
        if (partner === 'olivia') {
          return 'Passos leves apressam no cascalho molhado até Olivia alcançar você perto das árvores, segurando os dois lados do próprio casaco contra a garoa. Ela não perde tempo com bronca — apenas encontra sua mão fria e segura com cuidado urgente. “Você sumiu na saída do College sem avisar nada”, ela diz baixo, olhando de perto sua cara pálida. “Eu vim direto pra cá porque lembrei do que você me contou ontem. O que aconteceu hoje?”';
        }
        if (partner === 'maya') {
          return 'Maya atravessa a trilha de cascalho sem pressa fingida, parando bem perto de você na beira do caminho onde o vento bate mais fraco. Ela veio direto do College assim que percebeu que você não passou pelo portão principal, e encosta os dedos nos seus para checar se você está ali de verdade. “Sumiu na saída por quê?”, ela pergunta baixo, a voz firme e carinhosa ao mesmo tempo. “Não precisa explicar bonito — só fala comigo.”';
        }
        if (partner === 'ethan') {
          return 'Ethan aparece descendo a trilha de cascalho com o capuz molhado e o olhar atento antes mesmo de chegar perto. Ele desacelera assim que te vê junto ao rio e para a meio passo de distância, apoiando de leve a mão quente no seu antebraço. “Te procurei no portão inteiro do College”, ele fala baixo, sem o tom leve de sempre. “Você parece que não tá inteiro aqui. Aconteceu mais alguma coisa em casa hoje?”';
        }
        return 'Lucas caminha rápido pela trilha de cascalho até parar na sua frente, aliviado por um segundo ao te encontrar perto da água antes de notar o cansaço fundo no seu rosto. Ele segura de leve seus dedos gelados entre os dele, tentando aquecer sua mão no vento do parque. “Você saiu do College antes de todo mundo hoje”, ele murmura perto. “Eu sabia que devia te procurar aqui. Tá tudo pesado demais agora, né?”';
      }

      if (suspectedYesterday) {
        return `Passos pausados quebram o silêncio da trilha de cascalho até ${partnerName} parar a dois passos de distância, vindo direto da direção do College. Ainda há uma reserva visível no rosto depois da acusação de ontem no almoço, mas a preocupação falou mais alto do que o orgulho. “Você saiu pelos fundos do College sem avisar ninguém”, ${partnerName} diz em voz baixa e contida. “Eu sei que ontem ficou um clima horrível entre a gente... só queria saber se você tá bem mesmo antes de ir embora.”`;
      }

      return `O cascalho range atrás de você e ${partnerName} aparece na curva da trilha, vindo da direção do College com o casaco fechado contra a garoa fina. “Imaginei que você tivesse descido pro rio depois de sumir na saída”, ${partnerName} comenta baixo, parando ao seu lado sem invadir seu espaço. “Você passou o dia inteiro longe. Quer conversar um pouco antes de voltar pra casa?”`;
    },
    choices: CAP7_PARTNER_CHOICES,
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'a7_partner_push',
      whisper:
        'Olha o trabalho que você já deu até aqui. Se contar o que sua irmã viu na escada, vão olhar pra você como alguém quebrado — e se o pior acontecer de madrugada, você vai arrastar quem ficou perto. Empurra agora enquanto ainda dá tempo.',
    },
  },

  a7_05a_partner_stays: {
    id: 'a7_05a_partner_stays',
    sceneId: 'scene_45a_partner_stays',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Margem',
    timeLabel: 'Semana 5 · Quarta, 16:12',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Margem',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const suspectedYesterday = Boolean(state.flags.a6_desconfiou_parceiro);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const lockedAdj = g === 'fem' ? 'trancada' : 'trancado';

      const repairLead = suspectedYesterday
        ? 'A confissão sai sem desculpa pronta — você admite que o medo de ontem fez você desconfiar de quem só tentava ajudar, e conta da janela entreaberta e do que sua irmã viu no topo da escada.'
        : 'Você não esconde mais nada: fala da trava da janela aberta de manhã e da frase estranha que sua irmã ouviu você dizer no topo da escada durante a madrugada.';

      if (dating) {
        if (partner === 'olivia') {
          return `${repairLead} Olivia fica em silêncio por dois segundos enquanto a garoa fina cai nos ombros dela, então puxa você pela manga do casaco para um abraço firme, apertado o bastante para você sentir o coração dela bater calmo contra o seu peito. “Eu tava com medo de você fechar essa porta e me deixar do lado de fora”, ela murmura encostada no seu pescoço, sem soltar sua mão depois de afastar o rosto. “Não importa o quanto essa semana esteja assustadora — eu não vou soltar você agora. Hoje à noite eu fico acordada com você no telefone até você dormir direito.”`;
        }
        if (partner === 'maya') {
          return `${repairLead} Maya respira fundo, solta a pasta no banco molhado por um segundo e segura o seu rosto com as duas mãos mornas, obrigando seus olhos a pararem de fugir para o rio. “Obrigada por falar a verdade antes de sumir de vez”, ela diz baixo, com uma firmeza rara que aquece mais do que qualquer promessa vazia. “Eu fico com medo por você também, tá? Mas você não vai virar fantasma na própria casa enquanto eu estiver contigo. A gente vai atravessar isso junto, passo por passo.”`;
        }
        if (partner === 'ethan') {
          return `${repairLead} Ethan solta o ar devagar pelo nariz e dá um passo curto para passar o braço firme pelos seus ombros, puxando você para perto do casaco dele contra o vento que sobe do rio. O sorriso pequeno que ele abre é cansado, mas inteiro. “Eu tava puto ontem e preocupado pra caramba hoje”, ele admite baixo, encostando a lateral da cabeça na sua por um segundo. “Mas eu não entro numa coisa contigo pra pular fora na primeira madrugada estranha. Se você ficar ${lockedAdj} no escuro, me liga. Eu não desligo.”`;
        }
        return `${repairLead} Lucas escuta até a última palavra sem interromper e então entrelaça os dedos firme nos seus, trazendo sua mão junto ao peito dele por um momento quieto sob a garoa. Há uma clareza calma nos olhos dele que segura a margem inteira no lugar. “Ontem doeu achar que você não confiava em mim”, ele diz baixo, sem mágoa restante na voz. “Mas ouvir você agora me devolve o chão. A gente não vai deixar isso virar silêncio entre nós. Você não tá ${aloneAdj} nessa casa.”`;
      }

      if (partner === 'olivia') {
        return `${repairLead} Olivia assente devagar, o olhar suavizando na mesma hora enquanto ela toca de leve o seu punho com os dedos mornos. “Ainda bem que você falou”, ela responde baixo e firme. “Não é coisa pequena pra carregar ${aloneAdj}. Se precisar sair do quarto ou só ouvir outra voz à noite, me chama a hora que for.”`;
      }
      if (partner === 'maya') {
        return `${repairLead} Maya solta os ombros tensos e sustenta seu olhar com seriedade limpa, sem medo nem pena. “Valeu por não engolir isso outra vez”, ela diz em tom firme. “Eu fico por perto essa semana. Se o quarto pesar de noite, me manda mensagem antes de ficar olhando pra parede.”`;
      }
      if (partner === 'ethan') {
        return `${repairLead} Ethan concorda com um aceno sério, encostando a mão firme no seu ombro por dois segundos inteiros. “Foi bom você abrir o jogo, mesmo tarde”, ele diz baixo. “Não tenta bancar o forte com isso. Qualquer coisa hoje de madrugada, chama no celular que eu respondo.”`;
      }
      return `${repairLead} Lucas respira fundo e apoia a mão firme no seu ombro, devolvendo um pouco de calma ao ar frio da margem. “Obrigado por confiar em mim com isso”, ele diz sereno. “A gente vai descobrir como segurar essa barra sem você se isolar de todo mundo.”`;
    },
    nextNodeId: 'a7_05c_dusk_street',
  },

  a7_05b_partner_leaves: {
    id: 'a7_05b_partner_leaves',
    sceneId: 'scene_45b_partner_leaves',
    background: 'bg_riverside_park_dusk.png',
    locationLabel: 'Riverside Park · Margem',
    timeLabel: 'Semana 5 · Quarta, 16:12',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Riverside Park · Margem',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const dating = Boolean(state.flags.romance_namorando);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (dating) {
        if (partner === 'olivia') {
          return 'As palavras caem secas no cascalho molhado. Olivia congela por um instante, os dedos dela soltando devagar a borda da própria manga enquanto uma tristeza funda toma conta do rosto inteiro. “Ficar afastado?”, ela repete quase sem voz, dando um passo atrás sob a garoa fria. “Eu achei que estar junto servia exatamente pra quando a cabeça pesa... mas se você quer trancar essa porta até pra mim, não posso ficar batendo nela à força.” Ela vira e sobe a trilha devagar, deixando o relacionamento suspenso por um fio gelado sobre o parque.';
        }
        if (partner === 'maya') {
          return 'Maya fica imóvel por três segundos inteiros, e quando responde a voz sai baixa, dura para segurar o tremor na garganta. “Então era isso? Na hora que fica difícil você simplesmente me tira da sala?”, ela pergunta olhando direto nos seus olhos antes de apertar a pasta contra o peito. “Eu vim até aqui porque gosto de você de verdade. Mas não vou disputar espaço com o seu silêncio.” Ela gira nos calcanhares e some entre as árvores sem olhar para trás, deixando uma crise aberta e fria entre vocês dois.';
        }
        if (partner === 'ethan') {
          return 'O olhar de Ethan fecha devagar — não com raiva de corredor, mas com o peso de quem levou um golpe limpo onde não esperava. Ele tira a mão do bolso, passa pelos cabelos molhados e solta um riso curto, sem humor algum. “Certo. Entendi”, ele diz baixo, recuando dois passos na trilha. “Se pra você resolver as coisas significa me mandar embora, então fica aí com o teu silêncio. Quando lembrar por que a gente começou isso, vê se ainda tem alguém esperando.” Ele sobe a escada de pedra rápido, deixando o parque inteiro mais frio.';
        }
        return 'O rosto de Lucas perde qualquer resto de cor debaixo da luz cinzenta da tarde. Ele respira fundo, olha para a água escura do rio por um segundo inteiro antes de encarar você com decepção limpa e pesada. “Você não me deixa ajudar, não me deixa ficar perto e ainda pede distância bem agora”, ele diz baixo, a voz contida quase quebrando no final. “Eu não sei o que vai sobrar da gente se você continuar me empurrando pra fora toda vez que sentir medo.” Ele dá as costas devagar e segue pela trilha de volta, deixando o vínculo partido no meio da garoa.';
      }

      return `${partnerName} baixa os olhos para o cascalho molhado e assente uma única vez, com a expressão fechada e ferida pelo corte seco. “Se é assim que você quer lidar com isso, não vou ficar insistindo”, ${partnerName} responde baixo, recuando um passo antes de virar para a saída do parque. Em poucos segundos, você fica ${aloneAdj} de novo na beira do rio escuro, ouvindo apenas a chuva fina cair sobre a água.`;
    },
    nextNodeId: 'a7_05c_dusk_street',
  },

  a7_05c_dusk_street: {
    id: 'a7_05c_dusk_street',
    sceneId: 'scene_45c_dusk_street',
    background: 'bg_westbridge_street_night.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 5 · Quarta, 17:45',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const openedPark = Boolean(state.flags.a7_abriu_parque);
      const pushedPark = Boolean(state.flags.a7_afastou_parque);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      const parkEcho = openedPark
        ? 'Ainda sinto o peso aliviado da conversa perto da ponte — como se dividir metade do medo na margem do rio tivesse devolvido ar limpo aos pulmões.'
        : pushedPark
          ? `Volto para casa ${aloneAdj} sob a luz macia do fim de tarde, tentando convencer a cabeça de que o silêncio ao meu redor significa segurança, e não distância.`
          : 'Subo a rua de volta para casa no passo sem pressa de quem passou tempo demais perto da água fria.';

      return `Os postes amarelos da High Street começam a acender um por um sob a garoa mansa, derramando reflexos dourados no asfalto molhado e nas vitrines que fecham sem pressa. ${parkEcho}\n\nPor alguns quarteirões inteiros, o barulho dentro da cabeça abaixa até quase virar silêncio comum. Dá vontade de respirar fundo e acreditar, mesmo que só até dormir, que hoje a noite vai passar tranquila.`;
    },
    nextNodeId: 'a7_05d_quiet_dinner',
  },

  a7_05d_quiet_dinner: {
    id: 'a7_05d_quiet_dinner',
    sceneId: 'scene_45d_quiet_dinner',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quarta, 20:15',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: false },
    text: (g: Gender) =>
      `A sala está aquecida sob a luz baixa do abajur, com o quadro ainda apoiado em cima da caixa ao lado do aquecedor e pratos fundos fumegando sobre a mesa. Sua mãe gira a colher devagar, solta um suspiro curto ao falar do plantão dobrado no hospital e da pilha de prontuários atrasados desde segunda. Do outro lado da mesa, seu pai ergue os olhos para o seu prato quase intacto antes de ajeitar os óculos com cuidado. “A semana no hospital acabou comigo hoje”, ela comenta com um sorriso cansado voltado para você. “Mas você tá com a cara branca, ${
        g === 'fem' ? 'filha' : 'filho'
      }... mal mexeu na comida desde que sentou.”`,
    choices: DINNER_CHECK_CHOICES,
  },

  a7_05e_dinner_soft: {
    id: 'a7_05e_dinner_soft',
    sceneId: 'scene_45e_dinner_soft',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quarta, 20:22',
    period: 'evening',
    atmosphere: 'warm-morning',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'father', active: true },
    text: (_g: Gender, state: GameState) => {
      const sisterGlance = state.flags.a7_admitiu_irma
        ? ' Antes de todo mundo se recolher, você percebe sua irmã parada dois degraus acima na escada, trocando um olhar rápido e vigilante contigo como quem não esqueceu a promessa da manhã.'
        : '';

      return `Seu pai solta um meio sorriso cansado de alívio e dá duas batidinhas leves na borda da mesa: “Vai devagar, então. Amanhã você tenta dormir umas horas a mais depois do College.” Ao lado dele, sua mãe relaxa um pouco os ombros tensos e aceita a resposta sem insistir.${sisterGlance}`;
    },
    nextNodeId: 'a7_06_night_door',
  },

  a7_05f_dinner_retreat: {
    id: 'a7_05f_dinner_retreat',
    sceneId: 'scene_45f_dinner_retreat',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Quarta, 20:22',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Escada',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: false },
    text: () =>
      'Você afasta a cadeira sem fazer barulho e sobe a escada sentindo o olhar preocupado dos dois acompanhando suas costas em silêncio até o patamar. Lá embaixo, ninguém volta a puxar assunto — a casa inteira parece segurar a respiração antes da meia-noite.',
    nextNodeId: 'a7_06_night_door',
  },

  a7_06_night_door: {
    id: 'a7_06_night_door',
    sceneId: 'scene_46_night_door',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Quarta, 23:58',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';
      const sisterAlly = Boolean(state.flags.a7_admitiu_irma);
      const parkPushed = Boolean(state.flags.a7_afastou_parque);

      const vigilIntro = sisterAlly
        ? `Desta vez eu não apago a luz nem deito para esperar a madrugada escolher por mim. Mesmo sabendo que minha irmã prometeu ficar atenta ao corredor, fico ${awakeAdj} de propósito — ${seatedAdj} na beira da cama, costas apoiadas na cabeceira, os olhos fixos na porta fechada do quarto.`
        : parkPushed
          ? `Depois de fechar a última porta que ainda estava aberta no parque, o silêncio da casa inteira parece dobrar de tamanho. Decido ficar ${awakeAdj} de propósito — ${seatedAdj} na beira da cama, olhando direto para a porta fechada do quarto para ter certeza absoluta de que ninguém vai girar a maçaneta sem eu ver.`
          : `Quase meia-noite. A casa inteira já apagou as luzes há quase uma hora, e eu decido ficar ${awakeAdj} de propósito — ${seatedAdj} na beira da cama, com os pés no chão frio e os olhos cravados na porta fechada do quarto.`;

      return `${vigilIntro}\n\nO relógio da escrivaninha marca 23:58 quando o silêncio do corredor muda de peso. Sem passo nenhum no assoalho antes, ouço dois toques baixos e calmos na madeira da minha porta — vindos pelo lado de fora. A pele do pescoço arrepia inteira. Endireito o corpo na hora e chamo firme, ainda sem levantar do colchão: “Mãe? Irmã?”\n\nNinguém responde. Nem respiração do outro lado, nem rangido na escada. No mesmo segundo, o celular em cima da escrivaninha vibra uma única vez contra a madeira. A tela acende sozinha dentro do aplicativo Gravador, exibindo uma faixa nova de 0:04 salva exatamente um minuto atrás.`;
    },
    nextNodeId: 'a7_07_act7_aura_finale',
  },

  a7_07_act7_aura_finale: {
    id: 'a7_07_act7_aura_finale',
    sceneId: 'scene_46_night_door',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Quarta, 23:59',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const sisterAlly = Boolean(state.flags.a7_admitiu_irma);
      const parkKept = Boolean(state.flags.a7_abriu_parque);
      const dating = Boolean(state.flags.romance_namorando);
      const partnerName = PARTNER_LABELS[resolveAct4Partner(state)].bare;
      const lockedAdj = g === 'fem' ? 'trancada' : 'trancado';
      const seatedAdj = g === 'fem' ? 'sentada' : 'sentado';
      const awakeAdj = g === 'fem' ? 'acordada' : 'acordado';
      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';

      const sisterLine = sisterAlly
        ? 'Você pediu à sua irmã para vigiar o corredor, como se o problema fosse sair do quarto sem perceber.'
        : 'Você chamou sua irmã de mentirosa de manhã cedo para não ter que olhar para o que disse no topo da escada.';

      const parkLine = parkKept
        ? dating
          ? `À tarde, no parque, ainda correu para segurar a mão de ${partnerName} tentando fingir que carinho segura o que já rachou.`
          : `À tarde, no parque, dividiu o medo com ${partnerName} achando que contar em voz alta mudaria o lado em que você dorme.`
        : dating
          ? `À tarde, no parque, você teve coragem até de quebrar o que tinha com ${partnerName} só para não dividir este quarto com mais ninguém.`
          : `À tarde, no parque, você afastou ${partnerName} e garantiu que não sobrasse ninguém esperando resposta tua quando a noite caísse.`;

      return `${sisterLine} ${parkLine} E agora está aí, ${lockedAdj} e ${seatedAdj} na beira da cama, olhando para uma porta de madeira como se o perigo viesse do corredor. Aperta o play nesse áudio de quatro segundos se tiver coragem. Não adianta ficar ${awakeAdj} vigiando a porta quando quem bate do outro lado está falando com a sua própria voz — e sabe exatamente o que você esconde de si ${selfPronoun}.`;
    },
    isEndOfAct7: true,
  },
};
