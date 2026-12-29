import type { ChoiceOption, GameState, Gender, HotspotItem, StoryNode } from '../types';
import { resolveAct4Partner, type Act4Partner } from './act4';

export const ACT6_START_NODE_ID = 'a6_01_tuesday_noise';

const PARTNER_LABELS: Record<Act4Partner, { bare: string; withArticle: string }> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas' },
};

const PARENTS_HUSH_CHOICES: ChoiceOption[] = [
  {
    id: 'a6_ask_parents',
    text: () => '“Vocês pararam de falar quando eu desci. Era alguma coisa sobre mim?”',
    nextNodeId: 'a6_02a_parents_honest',
    flagToSet: 'a6_perguntou_pais',
    auraDelta: { isolation: -2, disconnection: -1 },
    decisionId: 'dec_a6_pais_silencio',
    auditNote:
      'Você encarou o silêncio estranho na sala e perguntou diretamente o que seus pais estavam conversando antes de você descer.',
  },
  {
    id: 'a6_ignore_parents',
    text: () => '“Tô sem fome hoje. Já vou saindo pro College.”',
    nextNodeId: 'a6_02b_parents_quiet',
    flagToSet: 'a6_engoliu_desconfianca',
    isNegativeOption: true,
    auraDelta: { isolation: 3, disconnection: 3 },
    decisionId: 'dec_a6_pais_silencio',
    auditNote:
      'Você engoliu a desconfiança na sala e saiu de casa antes de ouvir por que seus pais calaram na sua chegada.',
  },
];

const CORRIDOR_CAP6_HOTSPOTS: HotspotItem[] = [
  {
    id: 'mural_cap6',
    label: 'Mural do corredor',
    xPercent: 32,
    yPercent: 44,
    flagToSet: 'inspected_mural_cap6',
    description: () =>
      'Preso com tachinhas tortas no feltro verde, há apenas um aviso comum da prova de História marcada para a próxima semana — datas, capítulos e assinatura da coordenação. Mas, bem na margem inferior da folha branca, riscado a lápis tão fraco que quase some sob a luz do corredor, alguém rabiscou “04:02” três vezes seguidas.',
  },
  {
    id: 'janela_corredor_cap6',
    label: 'Vidro do corredor',
    xPercent: 72,
    yPercent: 40,
    flagToSet: 'inspected_janela_corredor_cap6',
    description: () =>
      'Você olha através do vidro alto para o pátio lá fora. Por um segundo inteiro, tem a impressão nítida de ver a sua própria silhueta parada junto ao portão de ferro, imóvel sob a garoa e olhando direto para cima — até um ônibus vermelho passar na rua atrás da grade e o vidro devolver só chuva e folhas grudadas no chão.',
  },
];

const CORRIDOR_PARANOIA_CHOICES: ChoiceOption[] = [
  {
    id: 'a6_breathe_check',
    text: () => '“Desculpa interromper — vocês sabem se mudaram a sala da segunda aula?”',
    nextNodeId: 'a6_04b_reality_check',
    flagToSet: 'a6_segurou_paranoia',
    auraDelta: { isolation: -2, resentment: -2 },
    decisionId: 'dec_a6_corredor_paranoia',
    auditNote:
      'Você segurou a suspeita no corredor e testou a realidade com uma pergunta simples antes de acusar Chloe e Noah.',
  },
  {
    id: 'a6_confront_cold',
    text: () =>
      '“Se o assunto sou eu, pode continuar falando alto mesmo. Não precisa baixar a voz quando eu passo.”',
    nextNodeId: 'a6_04a_chloe_shocked',
    flagToSet: 'a6_explodiu_corredor',
    isNegativeOption: true,
    auraDelta: { isolation: 4, resentment: 4, disconnection: 3 },
    decisionId: 'dec_a6_corredor_paranoia',
    auditNote:
      'Você cedeu ao impulso paranoico diante dos armários e atacou Chloe e Noah sem saber sobre o que falavam.',
  },
];

const PARTNER_TENSION_CHOICES: ChoiceOption[] = [
  {
    id: 'a6_partner_stay_close',
    text: () =>
      'Abrir o jogo sobre o nó na cabeça sem descontar o medo em quem veio falar com você.',
    nextNodeId: 'a6_06a_anchor_moment',
    flagToSet: 'a6_vinculo_firme',
    auraDelta: { isolation: -4, disconnection: -3, resentment: -2 },
    decisionId: 'dec_a6_vinculo_parceiro',
    auditNote:
      'Mesmo com o dia inteiro puxando para a desconfiança, você escolheu agir com honestidade sem ferir quem tentava ficar perto.',
  },
  {
    id: 'a6_partner_suspect',
    text: () => '“Você comentou alguma coisa minha com a Chloe ou com o Noah hoje cedo?”',
    nextNodeId: 'a6_06b_crack_in_trust',
    flagToSet: 'a6_desconfiou_parceiro',
    isNegativeOption: true,
    auraDelta: { isolation: 5, resentment: 4, disconnection: 5 },
    decisionId: 'dec_a6_vinculo_parceiro',
    auditNote:
      'Você deixou a paranoia alcançar o seu vínculo mais próximo e questionou a lealdade de quem estava tentando ajudar.',
  },
];

export const ACT6_NODES: Record<string, StoryNode> = {
  a6_01_tuesday_noise: {
    id: 'a6_01_tuesday_noise',
    sceneId: 'scene_36_tuesday_noise',
    background: 'bg_bedroom.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Terça, 07:35',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Acordo com os olhos ardendo e o abajur ainda aceso ao lado da cama, derramando uma luz amarela fraca sobre o quarto já claro pela fresta da cortina. A imagem do espelho de ontem à noite volta antes mesmo de eu sentar no colchão, deixando o pescoço duro e a boca seca. Calço os tênis rápido e abro a porta do quarto. Lá embaixo, na sala, ouço a voz baixa da minha mãe e do meu pai conversando rápido demais perto da mesa — mas no instante exato em que o primeiro degrau da escada range sob o meu pé, os dois param de falar ao mesmo tempo.',
    nextNodeId: 'a6_02_parents_hush',
  },

  a6_02_parents_hush: {
    id: 'a6_02_parents_hush',
    sceneId: 'scene_37_parents_hush',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Terça, 07:42',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: false },
    text: (g: Gender) =>
      `Quando você chega ao pé da escada, a sala parece imóvel demais, com o quadro ainda apoiado em cima da caixa perto do aquecedor. Sua mãe segura a xícara morna entre as duas mãos e troca um olhar rápido demais com o seu pai antes de virar para você com um sorriso arrumado às pressas. “Bom dia, ${
        g === 'fem' ? 'querida' : 'querido'
      }... quer café? Já deixei tudo passado lá na cozinha.”`,
    choices: PARENTS_HUSH_CHOICES,
    auraInterference: {
      mode: 'breathe',
      forcedNegativeChoiceId: 'a6_ignore_parents',
      whisper:
        'Olha esse sorriso ensaiado. Eles não estavam falando do tempo — estavam falando de você, e vão mentir se você perguntar. Pega a mochila e sai dessa sala antes que inventem outra desculpa.',
    },
  },

  a6_02a_parents_honest: {
    id: 'a6_02a_parents_honest',
    sceneId: 'scene_37a_parents_honest',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Terça, 07:44',
    period: 'morning',
    atmosphere: 'subtle-aura',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'father', active: true },
    text: (g: Gender) => {
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      return `Sua mãe abre a boca e fecha de novo, olhando para a mesa. Seu pai hesita um segundo inteiro, pousa o jornal dobrado e escolhe as palavras com cuidado pesado demais para uma terça comum. “A gente não queria te assustar logo cedo... mas nós dois ouvimos você andando devagar pelo corredor de cima às três e pouco da manhã. Você ficou ${stoppedAdj} diante do topo da escada no escuro. Quando tua mãe chamou seu nome, você não respondeu e voltou pro quarto.” O estômago afunda de golpe: você não tem a menor lembrança de ter saído da cama depois de fechar os olhos.`;
    },
    nextNodeId: 'a6_02c_breakfast_silence',
  },

  a6_02b_parents_quiet: {
    id: 'a6_02b_parents_quiet',
    sceneId: 'scene_37b_parents_quiet',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 5 · Terça, 07:44',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'mother',
    speakerDisplay: () => 'Mãe',
    leftChar: { id: 'mother', active: true },
    rightChar: { id: 'father', active: false },
    text: () =>
      '“Ei, espera um pouquinho—”, sua mãe começa a dizer, dando um passo na sua direção sem insistir muito quando vê seu ombro fechado perto da entrada. Você gira a maçaneta e puxa a porta da frente com força seca, levando rua abaixo a certeza azeda e paranoica de que eles estão escondendo alguma coisa sobre esta casa — ou sobre o que anda acontecendo com você.',
    nextNodeId: 'a6_02d_drizzle_walk',
  },

  a6_02c_breakfast_silence: {
    id: 'a6_02c_breakfast_silence',
    sceneId: 'scene_37c_breakfast_silence',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala e Cozinha',
    timeLabel: 'Semana 5 · Terça, 07:50',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Manhã',
    leftChar: { id: 'mother', active: false },
    rightChar: { id: 'father', active: false },
    text: (g: Gender) => {
      const stillAdj = g === 'fem' ? 'parada' : 'parado';
      return `Nos minutos seguintes, ninguém encontra assunto para preencher a sala. Sua mãe serve chá quente em duas canecas com cuidado exagerado, como se o menor barulho de porcelana pudesse quebrar o resto da manhã, enquanto seu pai dobra o jornal duas vezes no mesmo vinco sem realmente ler nenhuma linha.\n\nVocê fica ${stillAdj} perto da mesa mordendo só um canto da torrada fria. O silêncio entre os três pesa mais do que a revelação das três da manhã — cada olhar rápido que eles trocam por cima do vapor parece perguntar se você lembra de mais alguma coisa que não quer dizer.`;
    },
    nextNodeId: 'a6_02d_drizzle_walk',
  },

  a6_02d_drizzle_walk: {
    id: 'a6_02d_drizzle_walk',
    sceneId: 'scene_37d_drizzle_walk',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · Caminho para o College',
    timeLabel: 'Semana 5 · Terça, 08:16',
    period: 'morning',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const parentsTold = Boolean(state.flags.a6_perguntou_pais);
      const openingThought = parentsTold
        ? 'Saio de casa com a frase do meu pai presa atrás dos dentes: andando no corredor de cima às três da manhã sem lembrar de nada.'
        : 'Desço a calçada com a mochila apertada nos ombros, ainda sentindo o corte seco da conversa dos dois quando pisei na escada.';

      return `${openingThought}\n\nUma garoa fina e gelada cobre Westbridge de cinza, deixando os tijolos das casas mais escuros e o capuz úmido antes mesmo da esquina da padaria. Cada pessoa que passa apressada com guarda-chuva parece caminhar em outro ritmo — mais leve, mais inteiro — enquanto meus passos parecem atrasar meio compasso no asfalto molhado até o College.`;
    },
    nextNodeId: 'a6_02e_college_gate_pause',
  },

  a6_02e_college_gate_pause: {
    id: 'a6_02e_college_gate_pause',
    sceneId: 'scene_37e_college_gate_pause',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Portão',
    timeLabel: 'Semana 5 · Terça, 08:48',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Paro por três segundos diante do portão de ferro do Westbridge Sixth Form College antes de atravessar o pátio. Folhas molhadas grudam na sola dos tênis e pingos frios escorrem da marquise do bloco principal enquanto grupos entram rindo baixo com mochilas encharcadas.\n\nOlho uma vez para o vidro alto do segundo andar, sem motivo nenhum, só com a impressão incômoda de que entrar pelas portas duplas hoje exige segurar o ar antes de encarar qualquer rosto conhecido.',
    nextNodeId: 'a6_03_corridor_whispers',
  },

  a6_03_corridor_whispers: {
    id: 'a6_03_corridor_whispers',
    sceneId: 'scene_38_corridor_whispers',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Terça, 09:18',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'narrator',
    speakerDisplay: () => 'Corredor · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O corredor do Westbridge Sixth Form College parece mais estreito e ruidoso hoje do que em qualquer outro dia desde setembro. Gente encostada nos armários ri baixo, cadernos batem, tênis arrastam no linóleo cinza — e cada conversa cortada ao meio quando você passa soa como se o assunto fosse exatamente o seu nome.',
    hotspots: CORRIDOR_CAP6_HOTSPOTS,
    nextNodeId: 'a6_04_chloe_noah_misread',
  },

  a6_04_chloe_noah_misread: {
    id: 'a6_04_chloe_noah_misread',
    sceneId: 'scene_39_chloe_noah_misread',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Terça, 09:24',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Armários · Bloco B',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: (_g: Gender, state: GameState) => {
      const trusted = Boolean(state.flags.a5_confiou_parceiro);
      const partnerName = PARTNER_LABELS[resolveAct4Partner(state)].bare;

      if (trusted) {
        return `Perto dos armários do bloco B, Chloe e Noah estão inclinados um para o outro falando em tom baixo. Assim que seus passos chegam mais perto, Noah fecha o caderno de espiral num golpe seco e abaixa ainda mais a voz; Chloe levanta os olhos para você com um sorriso rápido demais. No mesmo instante, algo sob a sua pele sussurra que ${partnerName} já comentou ontem à tarde o que você contou no pátio — e que agora o corredor inteiro sabe que você anda perdendo a noção das horas.`;
      }
      return 'Perto dos armários do bloco B, Chloe e Noah estão inclinados um para o outro falando em tom baixo. Assim que você se aproxima, Noah fecha o caderno de espiral num movimento seco e abaixa a voz; Chloe olha na sua direção e abre um sorriso rápido demais antes de disfarçar. O sangue sobe quente para a nuca enquanto a Voz Interior sussurra que eles já notaram alguma coisa errada em você — e estão falando exatamente disso pelas suas costas.';
    },
    choices: CORRIDOR_PARANOIA_CHOICES,
    auraInterference: {
      mode: 'wires',
      forcedNegativeChoiceId: 'a6_confront_cold',
      whisper:
        'Olha como fecharam o caderno na hora que você chegou. Todo mundo aqui já repara no seu jeito estranho. Corta essa risadinha falsa antes que te façam de idiota.',
    },
  },

  a6_04a_chloe_shocked: {
    id: 'a6_04a_chloe_shocked',
    sceneId: 'scene_39a_chloe_shocked',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Terça, 09:26',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: () =>
      'Um silêncio seco e constrangedor cai entre os armários, fazendo dois alunos ao lado virarem o pescoço. Chloe pisca devagar, genuinamente surpresa com o tom da sua voz, segurando uma folha grampeada no meio da pasta. “Oi? A gente tava só dividindo as cópias do seminário de sexta... tá tudo bem contigo?” Ao lado dela, Noah franze a testa sem responder nada e desvia o olhar. A paranoia estava errada do começo ao fim — e a vergonha quente no rosto queima mais fundo do que qualquer briga.',
    nextNodeId: 'a6_04c_group_work_table',
  },

  a6_04b_reality_check: {
    id: 'a6_04b_reality_check',
    sceneId: 'scene_39b_reality_check',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Terça, 09:26',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'chloe',
    speakerDisplay: () => 'Chloe',
    leftChar: { id: 'chloe', active: true },
    rightChar: { id: 'noah', active: false },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveAct4Partner(state)].bare;
      return `Chloe ergue as sobrancelhas com naturalidade e abre a pasta para conferir a lista impressa enquanto Noah continua anotando uma data na capa do caderno. “Mesma sala, no segundo andar — só mudaram a turma de Biologia hoje. Ah, e ${partnerName} perguntou por você antes do sinal das nove, caso não tenham se cruzado ainda.” O peito afrouxa um milímetro de golpe ao perceber que o corredor não estava armado contra você.`;
    },
    nextNodeId: 'a6_04c_group_work_table',
  },

  a6_04c_group_work_table: {
    id: 'a6_04c_group_work_table',
    sceneId: 'scene_39c_group_work_table',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Bancada do Bloco B',
    timeLabel: 'Semana 5 · Terça, 11:05',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Trabalho em Grupo · Bloco B',
    leftChar: { id: 'chloe', active: false },
    rightChar: { id: 'noah', active: true },
    text: (_g: Gender, state: GameState) => {
      const exploded = Boolean(state.flags.a6_explodiu_corredor);
      if (exploded) {
        return 'Na hora da atividade em grupo no corredor largo do bloco B, o clima ainda está duro como pedra fria. Chloe separa três cópias da ficha de História e desliza uma para você sem o sorriso fácil de antes, mantendo a voz estritamente prática. Noah gira a caneta entre os dedos, evita cruzar olhar e responde só com sílabas curtas quando precisa conferir um prazo — cada pausa entre os papéis parece confirmar que o seu corte de mais cedo deixou um muro ali.';
      }
      return 'Na atividade em grupo perto da bancada do bloco B, Chloe espalha as folhas grampeadas de História enquanto Noah tenta resumir as datas no canto da margem. Mesmo depois da resposta tranquila perto dos armários, o ritmo da conversa pesa: Noah batuca a borracha no tampo sem parar e Chloe suspira duas vezes ao refazer a divisão das páginas, deixando um atrito miúdo e incômodo no ar enquanto a lâmpada do teto zumbe sem descanso.';
    },
    nextNodeId: 'a6_04d_bell_relief',
  },

  a6_04d_bell_relief: {
    id: 'a6_04d_bell_relief',
    sceneId: 'scene_39d_bell_relief',
    background: 'bg_college_corridor.png',
    locationLabel: 'Westbridge Sixth Form College · Corredor',
    timeLabel: 'Semana 5 · Terça, 11:50',
    period: 'school',
    atmosphere: 'autumn-college',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const exploded = Boolean(state.flags.a6_explodiu_corredor);
      const closingBeat = exploded
        ? 'Guardo as folhas amassadas na mochila antes mesmo de o sinal terminar de tocar, tentando não olhar quando Chloe e Noah seguem para o pátio sem me chamar.'
        : 'Quando o sinal finalmente corta o zumbido da manhã, dobro a folha do seminário devagar e deixo Chloe e Noah seguirem na frente enquanto ajeito a alça da mochila.';

      return `${closingBeat} O corredor esvazia aos poucos e os passos dos outros viram eco distante perto da escada. Ainda assim, fica a sensação estranha de ter gasto o dobro de energia só para parecer normal durante cinquenta minutos.`;
    },
    nextNodeId: 'a6_04e_lunch_courtyard_wait',
  },

  a6_04e_lunch_courtyard_wait: {
    id: 'a6_04e_lunch_courtyard_wait',
    sceneId: 'scene_39e_lunch_courtyard_wait',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Terça, 13:10',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveAct4Partner(state)].bare;
      return `No início do almoço, escolho a ponta mais seca do banco sob a marquise e seguro o copo morno de chá entre as palmas frias. O pátio cheira a chuva pisada no concreto e marmita quente, e a cabeça não para de medir o silêncio da manhã inteira.\n\nOlho para a saída do bloco principal bem na hora em que ${partnerName} aparece na porta procurando alguém entre as mesas — e, por um segundo rápido e amargo, me pergunto o que realmente vou ouvir quando chegar perto.`;
    },
    nextNodeId: 'a6_05_partner_tension',
  },

  a6_05_partner_tension: {
    id: 'a6_05_partner_tension',
    sceneId: 'scene_40_partner_tension',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Terça, 13:15',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const dating = Boolean(state.flags.romance_namorando);
      const exploded = Boolean(state.flags.a6_explodiu_corredor);
      const nervousAdj = g === 'fem' ? 'tensa' : 'tenso';

      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const exhaustedAdj = g === 'fem' ? 'exausta' : 'exausto';

      if (exploded) {
        if (dating) {
          return `No intervalo do almoço, o pátio cinza está cheio de mochilas molhadas e vapor de comida quente, mas o ar parece fino demais ao redor do banco coberto. ${partnerName} atravessa o pátio direto até você e toca de leve no seu antebraço antes de sentar perto, olhando com atenção preocupada para o seu rosto ainda fechado. “Ei... acabei de cruzar com a Chloe no bloco B e ela me perguntou se você estava bem depois de mais cedo”, ${partnerName} diz baixo, segurando a sua mão sem acusação nenhuma na voz. “O que aconteceu lá dentro? Você parece ${nervousAdj} desde que chegou.”`;
        }
        return `No intervalo do almoço, ${partnerName} encontra você perto da mureta do pátio, longe do resto do grupo. A expressão é cautelosa e preocupada — nada parecida com fofoca. “A Chloe comentou agora há pouco que você respondeu atravessado pra ela e pro Noah perto dos armários”, ${partnerName} fala baixo, sem levantar o tom. “Não tô aqui pra cobrar nada, só quero saber se aconteceu alguma coisa hoje cedo.”`;
      }

      if (dating) {
        return `No intervalo do almoço, ${partnerName} aparece perto da saída do bloco e desliza os dedos com calma para encontrar os seus antes mesmo de vocês sentarem sob a marquise do pátio. O toque é quente contra o vento de terça, mas o olhar de ${partnerName} lê o cansaço nos seus ombros em dois segundos. “Ei... você sumiu a manhã inteira e tá com os olhos distantes desde cedo. Tá segurando alguma coisa ${aloneAdj} de novo?”`;
      }
      return `No intervalo do almoço, ${partnerName} alcança você perto dos bancos molhados do pátio, segurando a alça da mochila e observando o seu rosto sem pressa. “Ei, tentei te achar antes da segunda aula e só consegui agora”, ${partnerName} comenta num tom baixo e tranquilo. “Você parece ${exhaustedAdj} hoje. Conseguiu dormir alguma coisa ontem à noite?”`;
    },
    choices: PARTNER_TENSION_CHOICES,
  },

  a6_06a_anchor_moment: {
    id: 'a6_06a_anchor_moment',
    sceneId: 'scene_40a_anchor_moment',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Terça, 13:19',
    period: 'school',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const parentsTold = Boolean(state.flags.a6_perguntou_pais);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const crazyAdj = g === 'fem' ? 'louca' : 'louco';

      const confessionDetail = parentsTold
        ? 'Você solta o ar devagar e admite tudo em voz baixa — a sensação de que todo mundo no corredor olha torto e o que seus pais acabaram de contar sobre ouvirem passos seus no corredor de cima depois das três da manhã, sem você lembrar de ter levantado da cama.'
        : 'Você solta o ar devagar e admite a verdade sem levantar muro — que a cabeça está barulhenta desde cedo, que quase todo mundo no corredor parece falar pelas suas costas e que o medo de perder o controle das próprias horas não sai do peito.';

      if (dating) {
        if (partner === 'olivia') {
          return `${confessionDetail} Olivia não recua um centímetro sequer. Ela puxa sua mão para dentro do bolso do próprio casaco para aquecer seus dedos e encosta a testa de leve na sua têmpora, ignorando qualquer olhar em volta do pátio. “Escuta bem o que eu vou te dizer: você não tá ficando ${crazyAdj}, e eu não vou soltar tua mão no meio de um dia ruim”, ela murmura firme e carinhosa. “Hoje à noite você me liga se não conseguir pregar o olho, combinado?” Pela primeira vez desde que abriu os olhos às sete e meia, você respira fundo de verdade.`;
        }
        if (partner === 'maya') {
          return `${confessionDetail} Maya escuta quieta até a última palavra, então fecha os dedos firme nos seus e traz você meio passo mais perto da parede abrigada do vento. O olhar dela tem uma doçura rara, direta e sem pena. “Obrigada por não descontar em mim e por me deixar entrar nisso”, ela diz baixo, passando o polegar pelas costas da sua mão. “Não precisa dar conta disso ${aloneAdj}. Eu tô aqui com você de verdade — no corredor e fora dele.” O nó na garganta finalmente cede espaço para ar real.`;
        }
        if (partner === 'ethan') {
          return `${confessionDetail} Ethan fica absolutamente sério enquanto você fala, sem nenhum vestígio de piada para desviar do peso. Ele passa o braço pelos seus ombros e aperta firme, trazendo você contra o casaco quente dele por alguns segundos inteiros. “Ei — olha pra mim. Você não tá ${aloneAdj} nessa merda”, ele diz baixo, com uma firmeza limpa que segura o mundo no lugar. “Se você acordar estranho ou achar que o quarto tá girando, me chama a hora que for. Eu atendo no primeiro toque.” Pela primeira vez no dia, seus pulmões enchem até o fundo.`;
        }
        return `${confessionDetail} Lucas solta o ar devagar, segura seu rosto de leve com uma mão morna por um instante e entrelaça os dedos da outra nos seus sem pressa. Há um cuidado firme no jeito calmo como ele olha nos seus olhos. “Obrigado por falar comigo em vez de fechar a porta”, ele murmura perto. “Eu tô aqui inteiro contigo, tá? Não importa o que tenha acontecido de madrugada, você não vai atravessar isso ${aloneAdj}.” Pela primeira vez em horas, o ruído da cidade recua.`;
      }

      if (partner === 'olivia') {
        return `${confessionDetail} Olivia ouve tudo em silêncio atento e aperta firme o seu antebraço com a mão quente. “Ainda bem que você falou em vez de engolir isso ${aloneAdj}”, ela responde baixo, firme e gentil. “O corredor não tá contra você — e eu também não. Se precisar sair mais cedo ou só respirar no pátio depois da aula, me chama.” Você puxa ar fundo pela primeira vez desde manhã.`;
      }
      if (partner === 'maya') {
        return `${confessionDetail} Maya apoia o caderno contra o peito e sustenta seu olhar com calma firme, sem nenhum susto exagerado. “Você fez certo em dizer o que tá sentindo antes de virar bola de neve”, ela diz baixo, encostando o ombro no seu junto à parede. “Eu fico por perto hoje. Não carrega isso ${aloneAdj}.” O peito finalmente afrouxa um pouco.`;
      }
      if (partner === 'ethan') {
        return `${confessionDetail} Ethan assente devagar, deixando qualquer pressa de lado e dando um aperto firme no seu ombro. “Valeu por abrir o jogo comigo em vez de cortar todo mundo”, ele fala baixo, sério de verdade. “Qualquer coisa mais tarde, me manda mensagem sem pensar duas vezes.” Pela primeira vez no dia, você respira fundo sem sentir o peito travar.`;
      }
      return `${confessionDetail} Lucas escuta cada detalhe sem julgar e apoia a mão firme no seu ombro por um instante tranquilo. “Você não precisa esconder quando a cabeça pesa assim”, ele diz baixo e sincero. “Eu tô do teu lado. A gente vai passo por passo hoje.” Pela primeira vez em horas, o ar entra limpo nos pulmões.`;
    },
    nextNodeId: 'a6_06c_lunch_aftermath',
  },

  a6_06b_crack_in_trust: {
    id: 'a6_06b_crack_in_trust',
    sceneId: 'scene_40b_crack_in_trust',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Terça, 13:19',
    period: 'school',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveAct4Partner(state);
      const dating = Boolean(state.flags.romance_namorando);
      const partnerName = PARTNER_LABELS[partner].bare;

      if (dating) {
        if (partner === 'olivia') {
          return 'O silêncio que cai entre vocês dois é pior do que qualquer discussão alta. Olivia solta a sua mão devagar — sem raiva, só com uma mágoa quieta e nítida que apaga o brilho inteiro dos olhos dela. “Eu não contei nada pra ninguém”, ela diz muito baixo, dando meio passo atrás sob o vento do pátio. “Se você acha que eu faria isso contigo, então talvez eu não saiba mais como ficar perto.” Ela ajeita a alça da mochila e entra no bloco sem olhar para trás.';
        }
        if (partner === 'maya') {
          return 'Maya fica imóvel por dois segundos inteiros, e quando responde a voz sai baixa e ferida de um jeito que você nunca tinha ouvido nela. “Eu não contei nada pra ninguém”, ela diz olhando direto nos seus olhos antes de apertar o caderno contra o casaco. “Se você acha que eu faria isso contigo, então talvez eu não saiba mais como ficar perto.” Sem esperar resposta, ela vira para a escada do bloco B, deixando uma rachadura funda no ar frio entre vocês.';
        }
        if (partner === 'ethan') {
          return 'A expressão aberta de Ethan fecha devagar, dando lugar a uma dor quieta que ele nem tenta esconder atrás de piada. Ele tira a mão do bolso e recua um passo no piso molhado. “Eu não contei nada pra ninguém”, ele fala baixo, quase incrédulo. “Se você acha que eu faria isso contigo, então talvez eu não saiba mais como ficar perto.” Ele passa por você em silêncio na direção das portas duplas, deixando o pátio inteiro mais gelado.';
        }
        return 'O rosto de Lucas perde a cor na hora — não de raiva, mas de decepção limpa e pesada. Ele baixa os olhos por um segundo antes de sustentar os seus sem recuar da verdade. “Eu não contei nada pra ninguém”, ele diz muito baixo, soltando a respiração devagar. “Se você acha que eu faria isso contigo, então talvez eu não saiba mais como ficar perto.” Ele ajusta a mochila e segue para dentro do bloco, deixando a distância aberta pela primeira vez.';
      }

      return `${partnerName} pisca devagar, e uma mágoa silenciosa cruza o rosto antes que a postura volte a se fechar por inteiro. “Eu não contei nada pra ninguém”, ${partnerName} responde baixo, dando um passo atrás perto da mureta do pátio. “Se você acha que eu faria isso contigo, então talvez eu não saiba mais como ficar perto.” Sem discutir nem levantar a voz, ${partnerName} segue de volta para o bloco B — deixando para trás a primeira rachadura séria no único lugar onde você ainda conseguia respirar.`;
    },
    nextNodeId: 'a6_06c_lunch_aftermath',
  },

  a6_06c_lunch_aftermath: {
    id: 'a6_06c_lunch_aftermath',
    sceneId: 'scene_40c_lunch_aftermath',
    background: 'bg_college.png',
    locationLabel: 'Westbridge Sixth Form College · Pátio',
    timeLabel: 'Semana 5 · Terça, 13:28',
    period: 'school',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Pátio · Westbridge College',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const cracked = Boolean(state.flags.a6_desconfiou_parceiro);
      const partnerName = PARTNER_LABELS[resolveAct4Partner(state)].bare;

      if (cracked) {
        return `Quando o sinal do fim do almoço corta o pátio, o copo de papel já esfriou inteiro entre seus dedos sem que você tenha bebido um gole. Você fica ali mais dez segundos olhando para a porta por onde ${partnerName} sumiu, sentindo o peso tardio da própria acusação enquanto os outros grupos correm da garoa para dentro do College.`;
      }

      return `Quando o sinal da tarde soa pelo pátio, ${partnerName} ainda demora um segundo para levantar, ajeitando a mochila e lançando um último olhar firme que segura o chão debaixo dos seus pés. Você entra nas duas últimas aulas com a garganta menos apertada — embora a dúvida sobre as madrugadas desta semana continue esperando em casa.`;
    },
    nextNodeId: 'a6_06d_evening_stairs',
  },

  a6_06d_evening_stairs: {
    id: 'a6_06d_evening_stairs',
    sceneId: 'scene_40d_evening_stairs',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala e Escada',
    timeLabel: 'Semana 5 · Terça, 22:18',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const parentsTold = Boolean(state.flags.a6_perguntou_pais);
      const stairThought = parentsTold
        ? 'Subo devagar, testando o primeiro degrau com a ponta do pé só para ouvir o rangido exato que fez minha mãe e meu pai calarem na sala hoje cedo.'
        : 'Quando subo para dormir, cada degrau da escada parece estalar mais alto do que o normal na casa já apagada.';

      return `A noite cai silenciosa demais sobre Westbridge. Lá embaixo, só a luz fraca da cozinha fica acesa por alguns minutos antes de meus pais subirem para o quarto deles, deixando a sala inteira entregue às sombras do aquecedor e ao quadro ainda encostado na caixa.\n\n${stairThought} No corredor de cima, o piso frio parece guardar eco até depois que tiro os tênis.`;
    },
    nextNodeId: 'a6_06e_bedroom_lock_ritual',
  },

  a6_06e_bedroom_lock_ritual: {
    id: 'a6_06e_bedroom_lock_ritual',
    sceneId: 'scene_40e_bedroom_lock_ritual',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Terça, 23:41',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No quarto, com o abajur ainda aceso, confiro duas vezes o trinco metálico da janela batida de garoa antes de sentar na beira da cama. Tiro as meias secas do dia e deixo os pares alinhados ao lado do caderno perto da cadeira, ouvindo só o tique lento do aquecedor esfriando.\n\nTudo parece imóvel demais atrás da porta — exatamente o silêncio pesado que dá vontade de trancar pelo lado de dentro antes de fechar os olhos.',
    nextNodeId: 'a6_07_tuesday_night_steps',
  },

  a6_07_tuesday_night_steps: {
    id: 'a6_07_tuesday_night_steps',
    sceneId: 'scene_41_tuesday_night_steps',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Terça, 23:48',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const parentsTold = Boolean(state.flags.a6_perguntou_pais);
      const lockReason = parentsTold
        ? 'Depois daquela conversa na sala sobre as três da manhã, não confio nem nos meus próprios pés. Giro a chave na porta do quarto pelo lado de dentro e tiro da fechadura para ter certeza absoluta de que não vou abrir e sair andando pelo corredor enquanto durmo.'
        : 'Com a cabeça pesada demais no fim dessa terça-feira, giro a chave na porta do quarto pelo lado de dentro para garantir que nada — nem ninguém — cruze a soleira enquanto eu estiver dormindo.';

      return `${lockReason}\n\nApago o abajur e já estou quase puxando o cobertor quando olho para o assoalho perto da janela fechada. A luz fria do poste lá fora corta o escuro do quarto e bate direto em duas marcas úmidas de meia molhada na madeira, alinhadas uma na frente da outra, indo exatamente da janela trancada até a beira da minha cama.\n\nAntes que eu consiga dar um passo para trás, a tela do celular acende sozinha em cima da escrivaninha silenciosa. Não é ligação nem mensagem de ninguém: é o aplicativo de notas aberto em um arquivo novo, salvo há exatos dois minutos, com uma única linha escrita sem erro algum — “você ouviu o degrau antes de acordar”.`;
    },
    nextNodeId: 'a6_08_act6_aura_finale',
  },

  a6_08_act6_aura_finale: {
    id: 'a6_08_act6_aura_finale',
    sceneId: 'scene_41_tuesday_night_steps',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 5 · Terça, 23:50',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const exploded = Boolean(state.flags.a6_explodiu_corredor);
      const cracked = Boolean(state.flags.a6_desconfiou_parceiro);
      const dating = Boolean(state.flags.romance_namorando);
      const partnerName = PARTNER_LABELS[resolveAct4Partner(state)].bare;
      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';
      const trappedAdj = g === 'fem' ? 'presa' : 'preso';
      const lockedAdj = g === 'fem' ? 'trancada' : 'trancado';

      const corridorRead = exploded
        ? `Hoje de manhã você atacou duas pessoas no corredor que só falavam de papel de seminário, e provou pra si ${selfPronoun} o quanto a tua cabeça já mistura ameaça com barulho de aula.`
        : 'Hoje de manhã você até conseguiu engolir a dúvida perto dos armários e fingir que estava tudo sob controle quando a Chloe olhou para o lado.';

      if (cracked && dating) {
        return `${corridorRead} E depois, no pátio, bastou um minuto de silêncio para você mirar a desconfiança bem no rosto de ${partnerName} — a única pessoa que segurou tua mão até aqui. Agora olha para essa chave girada na porta e para as marcas molhadas na madeira do teu próprio quarto. Trancar a porta por dentro não mantém ninguém do lado de fora. Só deixa você ${trappedAdj} aqui dentro com quem já está andando no escuro usando os teus pés.`;
      }
      if (cracked) {
        return `${corridorRead} No almoço, fez o favor de empurrar ${partnerName} para longe também, abrindo a rachadura que faltava para ninguém mais tentar entrar quando você desandar. Olha bem para essas pegadas úmidas da janela até a cama e para o celular aceso na mesa. Trancar a porta por dentro não protege você de nada — só garante que, quando a madrugada chegar, não vai ter ninguém do lado de fora para ouvir.`;
      }
      if (dating) {
        return `${corridorRead} No pátio, você ainda tentou se agarrar em ${partnerName} como se uma conversa mansa no almoço fosse bastante para conter o que está acordando debaixo da tua pele. Só esqueceu de olhar o chão antes de apagar o abajur. Trancar a porta por dentro não deixa o perigo no corredor — só deixa você ${lockedAdj} aqui dentro com quem já está andando neste quarto.`;
      }
      return `${corridorRead} E mesmo tendo dividido o peso no pátio com ${partnerName} antes do sinal bater, olha onde a noite te trouxe agora: duas pegadas molhadas da janela fechada até o pé da cama e uma nota gravada no teu celular há dois minutos. Trancar a porta por dentro não impede ninguém de entrar. Só deixa você ${trappedAdj} no mesmo quarto que quem já mora aqui.`;
    },
    isEndOfAct6: true,
  },
};
