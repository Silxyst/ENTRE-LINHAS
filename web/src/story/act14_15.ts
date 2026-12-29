import type {
  ChoiceOption,
  GameState,
  Gender,
  RomancePartnerId,
  StoryNode,
} from '../types';
import { resolveAct4Partner } from './act4';

export const CAP14_START_NODE_ID = 'a14_01_storm_afternoon';
export const CAP15_START_NODE_ID = 'a15_01_night_fracture';

const PARTNERS: readonly RomancePartnerId[] = ['olivia', 'maya', 'ethan', 'lucas'];

const PARTNER_LABELS: Record<
  RomancePartnerId,
  { bare: string; withArticle: string; possessive: string }
> = {
  olivia: { bare: 'Olivia', withArticle: 'a Olivia', possessive: 'da Olivia' },
  maya: { bare: 'Maya', withArticle: 'a Maya', possessive: 'da Maya' },
  ethan: { bare: 'Ethan', withArticle: 'o Ethan', possessive: 'do Ethan' },
  lucas: { bare: 'Lucas', withArticle: 'o Lucas', possessive: 'do Lucas' },
};

function resolveActivePartner(state: GameState): RomancePartnerId {
  return state.romance?.activePartner ?? state.romance?.brokenWith ?? resolveAct4Partner(state);
}

function isBetrayedBranch(state: GameState): boolean {
  return Boolean(state.flags.romance_traiu || state.romance?.betrayed);
}

function isLoyalDatingBranch(state: GameState): boolean {
  if (isBetrayedBranch(state)) return false;
  const active = state.romance?.activePartner;
  if (active) {
    return state.romance?.routes[active]?.stage === 'dating';
  }
  return Boolean(state.flags.romance_namorando && !state.flags.romance_terminou);
}

function isSingleBranch(state: GameState): boolean {
  return !isBetrayedBranch(state) && !isLoyalDatingBranch(state);
}

const CAP14_ENTRY_CHOICES: ChoiceOption[] = [
  {
    id: 'a14_route_betrayal',
    text: () => 'Dobrar a esquina do Corner Coffee sob a chuva fechada.',
    condition: isBetrayedBranch,
    nextNodeId: 'a14_02a_betrayal_discovery',
  },
  {
    id: 'a14_route_loyal',
    text: () => 'Empurrar a porta do Corner Coffee antes que o aguaceiro piore.',
    condition: isLoyalDatingBranch,
    nextNodeId: 'a14_02b_loyal_shelter',
  },
  {
    id: 'a14_route_single',
    text: () => 'Atravessar a High Street rápido e seguir direto para casa.',
    condition: isSingleBranch,
    nextNodeId: 'a14_02c_single_street',
  },
];

const BETRAYAL_CONFRONTATION_CHOICES: ChoiceOption[] = PARTNERS.flatMap((partner) => [
  {
    id: 'a14_confess_betrayal',
    text: () =>
      '“É verdade. Eu errei feio com você e não vou inventar desculpa nenhuma pra diminuir o que fiz.”',
    condition: (state: GameState) =>
      resolveActivePartner(state) === partner &&
      !(state.flags.a12_confessou_traicao || state.romance?.affairExposed),
    nextNodeId: 'a14_04a_betrayal_confess',
    flagToSet: 'a14_confessou_traicao',
    betrayalEvent: { type: 'expose' as const },
    trustDelta: { partner, delta: 10 },
    auraDelta: { isolation: -2, selfNegation: -3, disconnection: -1 },
    decisionId: 'dec_a14_traicao_confronto',
    auditNote:
      'Debaixo da chuva na High Street, você assumiu a traição por inteiro sem transferir a culpa nem se esconder atrás de meias-palavras.',
  },
  {
    id: 'a14_confess_betrayal',
    text: () =>
      '“Eu já te contei no sábado e não vou diminuir o estrago agora. Se ainda existir espaço pra consertar isso sem mentira, eu fico e assumo.”',
    condition: (state: GameState) =>
      resolveActivePartner(state) === partner &&
      Boolean(state.flags.a12_confessou_traicao || state.romance?.affairExposed),
    nextNodeId: 'a14_04a_betrayal_confess',
    flagToSet: 'a14_confessou_traicao',
    betrayalEvent: { type: 'expose' as const },
    trustDelta: { partner, delta: 10 },
    auraDelta: { isolation: -2, selfNegation: -3, disconnection: -1 },
    decisionId: 'dec_a14_traicao_confronto',
    auditNote:
      'Debaixo da chuva na High Street, você sustentou a confissão feita no sábado sem minimizar o estrago nem fugir da conversa.',
  },
  {
    id: 'a14_blame_jealousy',
    text: () =>
      '“Você tá fazendo cena por causa de fofoca da Chloe e ciúme seu. Não aconteceu nada do jeito que tão falando.”',
    condition: (state: GameState) =>
      resolveActivePartner(state) === partner &&
      !(state.flags.a12_confessou_traicao || state.romance?.affairExposed),
    nextNodeId: 'a14_04b_betrayal_breakup',
    flagToSet: 'a14_culpou_ciumes',
    isNegativeOption: true,
    betrayalEvent: { type: 'breakup' as const },
    trustDelta: { partner, delta: -20 },
    auraDelta: { isolation: 5, resentment: 5, disconnection: 5 },
    decisionId: 'dec_a14_traicao_confronto',
    auditNote:
      'Mesmo diante da prova na mão, você negou a verdade e jogou o peso da traição nas costas do ciúme de quem gostava de você.',
  },
  {
    id: 'a14_blame_jealousy',
    text: () =>
      '“Eu já falei tudo no sábado. Você tá usando isso pra me cobrar na chuva como se fosse exagero de ciúme meu.”',
    condition: (state: GameState) =>
      resolveActivePartner(state) === partner &&
      Boolean(state.flags.a12_confessou_traicao || state.romance?.affairExposed),
    nextNodeId: 'a14_04b_betrayal_breakup',
    flagToSet: 'a14_culpou_ciumes',
    isNegativeOption: true,
    betrayalEvent: { type: 'breakup' as const },
    trustDelta: { partner, delta: -20 },
    auraDelta: { isolation: 5, resentment: 5, disconnection: 5 },
    decisionId: 'dec_a14_traicao_confronto',
    auditNote:
      'Mesmo depois da confissão de sábado, você reagiu com irritação defensiva na chuva e jogou o desgaste nas costas de quem foi ferido.',
  },
  {
    id: 'a14_walk_away_cold',
    text: () =>
      'Fechar o rosto, não responder uma palavra e continuar andando na chuva.',
    condition: (state: GameState) => resolveActivePartner(state) === partner,
    nextNodeId: 'a14_04b_betrayal_breakup',
    flagToSet: 'a14_virou_costas',
    isNegativeOption: true,
    betrayalEvent: { type: 'breakup' as const },
    trustDelta: { partner, delta: -15 },
    auraDelta: { isolation: 6, selfNegation: 4, disconnection: 6 },
    decisionId: 'dec_a14_traicao_confronto',
    auditNote:
      'Quando o confronto chegou, você fechou o rosto em silêncio frio e deu as costas no meio da calçada.',
  },
]);

const LOYAL_SHELTER_CHOICES: ChoiceOption[] = PARTNERS.flatMap((partner) => [
  {
    id: 'a14_shelter_open',
    text: (g: Gender) =>
      `“A casa tá pesada demais essa semana... ${g === 'fem' ? 'obrigada' : 'obrigado'} por ser o único lugar onde o ar não falta.”`,
    condition: (state: GameState) => resolveActivePartner(state) === partner,
    nextNodeId: 'a14_03b2_loyal_rain_walk',
    flagToSet: 'a14_abrigo_sincero',
    trustDelta: { partner, delta: 6 },
    auraDelta: { isolation: -3, disconnection: -3 },
    decisionId: 'dec_a14_abrigo_chuva',
    auditNote:
      'No calor do Corner Coffee, você admitiu o peso que vem encontrando dentro de casa e aceitou o cuidado sem armadura.',
  },
  {
    id: 'a14_shelter_guard',
    text: () =>
      '“Não é nada demais, só cansaço do College. Vamos aproveitar que a chuva tá segurando a gente aqui.”',
    condition: (state: GameState) => resolveActivePartner(state) === partner,
    nextNodeId: 'a14_03b2_loyal_rain_walk',
    flagToSet: 'a14_poupou_parceiro',
    auraDelta: { isolation: 2, selfNegation: 2 },
    decisionId: 'dec_a14_abrigo_chuva',
    auditNote:
      'Mesmo abrigado junto de quem ama você, preferiu esconder a tensão de casa para não dividir o peso.',
  },
]);

const SINGLE_FAMILY_CHOICES: ChoiceOption[] = [
  {
    id: 'a14_family_face',
    text: () =>
      '“A gente tá morando aqui há semanas e ninguém consegue ficar dez minutos na mesma sala sem medir cada palavra.”',
    nextNodeId: 'a14_04c_single_sister',
    flagToSet: 'a14_familia_encarou',
    relationShift: {
      from: 'protagonist',
      to: 'father',
      proximity: 'familiar',
      trust: 'close',
    },
    auraDelta: { isolation: -2, disconnection: -2 },
    decisionId: 'dec_a14_tensao_casa',
    auditNote:
      'Na sala de casa, você nomeou o silêncio sufocante que tomou conta da família em vez de fingir normalidade.',
  },
  {
    id: 'a14_family_shut',
    text: (g: Gender) =>
      `“Eu acabei de chegar do College ${g === 'fem' ? 'molhada' : 'molhado'}. Não quero começar mais uma conversa sobre essa casa agora.”`,
    nextNodeId: 'a14_04c_single_sister',
    flagToSet: 'a14_familia_fechou',
    isNegativeOption: true,
    relationShift: {
      from: 'protagonist',
      to: 'father',
      proximity: 'guarded',
      trust: 'guarded',
    },
    auraDelta: { isolation: 3, disconnection: 3 },
    decisionId: 'dec_a14_tensao_casa',
    auditNote:
      'Você cortou a tentativa de conversa com seu pai e sua irmã antes que o desconforto da casa pudesse ser dito.',
  },
];

const BOX_MEMORY_CHOICES: ChoiceOption[] = [
  {
    id: 'a15_read_box_note',
    text: () =>
      'Abrir o papel dobrado no fundo da caixa e ler o que ficou escondido ali.',
    nextNodeId: 'a15_04a_box_note',
    flagToSet: 'a15_leu_bilhete_caixa',
    auraDelta: { selfNegation: -2, isolation: -1 },
    decisionId: 'dec_a15_caixa_memorias',
    auditNote:
      'Na sala escura, você não recuou diante das lembranças guardadas e leu o bilhete com a sua própria letra.',
  },
  {
    id: 'a15_shut_box',
    text: () =>
      'Empurrar as abas de papelão de volta e subir antes que alguém acorde.',
    nextNodeId: 'a15_04b_box_shut',
    flagToSet: 'a15_empurrou_caixa',
    isNegativeOption: true,
    auraDelta: { selfNegation: 3, isolation: 3 },
    decisionId: 'dec_a15_caixa_memorias',
    auditNote:
      'Você fechou a caixa às pressas ao lado do quadro torto para não encarar o que deixou guardado desde a mudança.',
  },
];

const FRACTURE_FINAL_CHOICES: ChoiceOption[] = [
  {
    id: 'a15_pedir_ajuda',
    text: (g: Gender) =>
      `“Eu não aguento mais segurar tudo ${g === 'fem' ? 'sozinha' : 'sozinho'} no escuro. Preciso de ajuda de verdade.”`,
    nextNodeId: 'a15_08a_asked_help',
    flagToSet: 'a15_pediu_ajuda',
    auraDelta: { isolation: -7, disconnection: -6, selfNegation: -5 },
    decisionId: 'dec_a15_fissura_aberta',
    auditNote:
      'No ponto mais escuro do Ato III, você atravessou a interferência e pediu ajuda real em vez de trancar o quarto.',
  },
  {
    id: 'a15_fechar_portas',
    text: () =>
      'Trancar a porta por dentro, virar o celular para baixo na escrivaninha e prometer que ninguém mais entra.',
    nextNodeId: 'a15_08b_sealed_walls',
    flagToSet: 'a15_fechou_portas',
    isNegativeOption: true,
    auraDelta: { isolation: 8, disconnection: 7, selfNegation: 6 },
    decisionId: 'dec_a15_fissura_aberta',
    auditNote:
      'Na madrugada de sexta-feira, você cedeu ao impulso de selar as paredes e enfrentar a fissura no isolamento total.',
  },
];

export const ACT14_15_NODES: Record<string, StoryNode> = {
  a14_01_storm_afternoon: {
    id: 'a14_01_storm_afternoon',
    sceneId: 'scene_80_storm_afternoon',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · High Street',
    timeLabel: 'Semana 7 · Sexta, 16:40',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Saio do prédio do Westbridge Sixth Form College com a mochila colada nas costas e o céu já baixo demais para quatro e meia da tarde. Um vento gelado varre as folhas molhadas da calçada segundos antes da tempestade abrir de vez sobre os telhados de ardósia. A chuva cai grossa, batendo nas placas das lojas e apagando a distância entre os postes da High Street.\n\nNo bolso do casaco, o celular vibra curto uma vez contra o tecido encharcado. Com o capuz pingando na testa, abaixo o olhar para a esquina logo adiante.',
    choices: CAP14_ENTRY_CHOICES,
  },

  a14_02a_betrayal_discovery: {
    id: 'a14_02a_betrayal_discovery',
    sceneId: 'scene_81a_betrayal_discovery',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Sob a Tempestade',
    timeLabel: 'Semana 7 · Sexta, 16:46',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Sob a Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const affair = state.romance?.affairPartner;
      const affairName = affair ? PARTNER_LABELS[affair].bare : 'outra pessoa';
      const alreadyConfessed = Boolean(
        state.flags.a12_confessou_traicao || state.romance?.affairExposed,
      );

      if (alreadyConfessed) {
        if (partner === 'olivia') {
          return `Olivia não está debaixo do toldo — está parada no meio da calçada molhada, sem guarda-chuva, com o cabelo colado no rosto e os olhos cansados fixos em você. Desde que você confessou tudo no sábado sobre ${affairName}, vocês mal trocaram três mensagens curtas. “Eu passei a semana inteira tentando digerir o que você me disse no sábado”, ela fala baixo, a voz limpa contra o barulho da água. “Vim aqui debaixo dessa chuva pra saber de frente se ainda sobrou alguma coisa pra salvar entre a gente.”`;
        }
        if (partner === 'maya') {
          return `Maya surge na frente da vitrine fechada bloqueando o caminho com o casaco encharcado e os dedos apertando a alça da bolsa. Não há surpresa nenhuma no rosto dela — a confissão de sábado sobre ${affairName} já assentou feito vidro quebrado entre vocês dois. “Desde sábado eu tô tentando decidir se você só contou pra aliviar a consciência ou porque quer consertar alguma coisa”, ela diz firme, segurando a garganta fechada. “Fala agora: sobrou alguma coisa de verdade pra salvar aqui?”`;
        }
        if (partner === 'ethan') {
          return `Ethan está encostado perto da esquina sem capuz, deixando a chuva escorrer pelo rosto enquanto gira as chaves entre os dedos com força. Desde que você abriu o jogo no sábado sobre ${affairName}, o silêncio dele pesou mais que qualquer briga. “Eu não vim aqui fingir que não ouvi o que você confessou no sábado”, ele fala baixo e rasgado quando você para na frente dele. “Tô nessa chuva porque preciso olhar na tua cara e saber se ainda existe algo pra salvar — ou se acabou ali.”`;
        }
        return `Lucas espera na beira da faixa de pedestres debaixo da tempestade, o peito subindo devagar como quem atravessou a cidade carregando o mesmo nó desde sábado. Quando encontra o seu olhar, a mágoa da sua confissão sobre ${affairName} ainda está inteira no rosto dele. “Desde que você me contou tudo no sábado, eu não dormi uma noite inteira tentando entender a gente”, ele diz quase sem fôlego na chuva. “Me olha e me diz se ainda tem alguma coisa pra salvar aqui.”`;
      }

      if (partner === 'olivia') {
        return `Olivia não está debaixo do toldo — está parada no meio da calçada molhada, sem guarda-chuva, com o cabelo colado no rosto e os olhos vermelhos fixos em você. Quando você para a dois passos dela, ela levanta o próprio celular com a tela tremendo na chuva. “Apareceu a notificação do rascunho apagado quando você deixou o tablet sincronizado no café... e a Chloe acabou de me perguntar desde quando você e ${affairName} tão saindo escondidos depois da aula.” A voz dela quebra no meio da última palavra, limpa demais contra o barulho da água.`;
      }
      if (partner === 'maya') {
        return `Maya surge na frente da vitrine fechada bloqueando o caminho com o casaco encharcado e os dedos brancos de força em volta da alça da bolsa. Não há ironia nenhuma na boca dela desta vez — só uma lucidez cortante que dói mais do que grito. “A Chloe me falou no intervalo o que viu ontem perto do parque, e antes que você negue eu mesma vi a notificação de rascunho apagado pulando na sua tela quando você foi pegar água”, ela diz baixo, firme demais para disfarçar a garganta fechada. “Você tava com ${affairName}?”`;
      }
      if (partner === 'ethan') {
        return `Ethan está encostado perto da esquina sem capuz, deixando a chuva escorrer pelo rosto enquanto gira as chaves entre os dedos com força até a junta ficar branca. Assim que você se aproxima, ele desencosta devagar e para na sua frente. “Passei quinze minutos tentando achar uma explicação pra notificação de rascunho apagado que subiu no seu celular na sala de estudos... até a Chloe comentar que viu você e ${affairName} saindo juntos pelo portão dos fundos.” Ele olha direto nos seus olhos, a voz baixa e rasgada. “Me fala na cara se é verdade.”`;
      }
      return `Lucas espera na beira da faixa de pedestres debaixo da tempestade, o peito subindo rápido como se tivesse atravessado a cidade inteira correndo antes de esfriar ali parado. Quando encontra o seu olhar, o rosto inteiro dele parece ter perdido o chão. “Eu vi a notificação do rascunho apagado na hora em que você me mostrou o horário... e depois a Chloe veio perguntar se a gente tinha terminado porque te viu com ${affairName}”, ele diz quase sem fôlego, a chuva escorrendo pelos cílios. “Eu confiei em você em tudo nessa cidade. Fala que eu entendi errado.”`;
    },
    nextNodeId: 'a14_02a2_betrayal_phone_proof',
  },

  a14_02a2_betrayal_phone_proof: {
    id: 'a14_02a2_betrayal_phone_proof',
    sceneId: 'scene_81a2_betrayal_phone_proof',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Sob os Postes',
    timeLabel: 'Semana 7 · Sexta, 16:47',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Sob a Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const affair = state.romance?.affairPartner;
      const affairName = affair ? PARTNER_LABELS[affair].bare : 'outra pessoa';
      const alreadyConfessed = Boolean(
        state.flags.a12_confessou_traicao || state.romance?.affairExposed,
      );

      if (alreadyConfessed) {
        if (partner === 'olivia' || partner === 'maya') {
          const opener =
            partner === 'olivia'
              ? 'Olivia vira o celular de lado só o suficiente para a luz âmbar do poste bater na tela cheia de gotas.'
              : 'Maya destrava a tela do celular com o polegar rígido e segura o aparelho entre vocês dois debaixo da chuva.';
          return `${opener} “Olha a hora em que você me mandou ‘tô indo dormir cedo’ sábado à noite — dez minutos depois de ter parado na esquina com ${affairName}”, ela fala baixo, sem erguer um tom sequer. “Desde a sua confissão eu reli cada conversa nossa tentando achar onde foi que eu parei de te conhecer. Não é só o que você fez. É o jeito que você conseguia me responder normal cinco minutos depois.”`;
        }
        const opener =
          partner === 'ethan'
            ? 'Ethan tira o celular do bolso do casaco e apaga a tela com um clique curto depois de olhar o horário.'
            : 'Lucas segura o celular contra o peito por um instante antes de virar o brilho fraco na sua direção.';
        return `${opener} “Eu guardei todas as mensagens dessa semana desde sábado, tentando encaixar o que você confessou sobre ${affairName} com o jeito que você falava comigo todo dia”, ele solta, o maxilar travado contra o vento frio. “Cada desculpa de horário, cada demora pra responder... agora tudo faz sentido junto. Eu só não sei se você percebe o quanto isso desmonta a cabeça de quem tava do outro lado.”`;
      }

      if (partner === 'olivia' || partner === 'maya') {
        const speakerLabel = partner === 'olivia' ? 'Olivia' : 'Maya';
        return `${speakerLabel} dá meio passo para perto até o vapor frio da respiração cruzar entre vocês, virando a tela do celular para o seu rosto. Ali estão a captura do rascunho apagado com o nome de ${affairName} e a mensagem da Chloe perguntando sobre ontem perto do portão dos fundos do College. “Não tenta dizer que foi só trabalho de grupo”, ela murmura com os olhos rasos de água da chuva e cansaço. “Olha o horário aqui embaixo. Você tava comigo na linha dizendo que tinha ficado até tarde na biblioteca enquanto saía daqui com ${affairName}.”`;
      }

      const speakerLabel = partner === 'ethan' ? 'Ethan' : 'Lucas';
      return `${speakerLabel} vira o celular na sua direção sem tirar os olhos do seu rosto; a chuva pinga direto no vidro rachado da película, borrando o horário da notificação de rascunho apagado e o print que a Chloe mandou às quatro e dez. “Eu não quis acreditar na primeira hora”, ele diz, a voz falhando um milímetro no meio da garganta. “Fiquei olhando o relógio da sala de estudos esperando você aparecer e me explicar. Aí vejo esse horário bater certinho com a hora em que você saiu com ${affairName}. Fala alguma coisa, por favor — qualquer coisa que não seja mentira.”`;
    },
    nextNodeId: 'a14_02a3_betrayal_streetlamp_silence',
  },

  a14_02a3_betrayal_streetlamp_silence: {
    id: 'a14_02a3_betrayal_streetlamp_silence',
    sceneId: 'scene_81a3_betrayal_streetlamp_silence',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Sob os Postes',
    timeLabel: 'Semana 7 · Sexta, 16:48',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
      return `Ninguém fala por dez segundos inteiros. Um ônibus passa longe pela esquina levantando um leque de água suja da sarjeta, e o farol amarelo varre o rosto de ${partnerName} antes de devolver os dois para a luz fria do poste.\n\nA barra do meu casaco pesa contra os joelhos. Dá para ouvir o zumbido fino da lâmpada elétrica lá em cima e cada gota batendo na tela ainda acesa do celular na mão de ${partnerName}, esperando o primeiro som que sair da minha boca.`;
    },
    nextNodeId: 'a14_03a_betrayal_confrontation',
  },

  a14_03a_betrayal_confrontation: {
    id: 'a14_03a_betrayal_confrontation',
    sceneId: 'scene_82a_betrayal_confrontation',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Sob a Tempestade',
    timeLabel: 'Semana 7 · Sexta, 16:49',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
      const alreadyConfessed = Boolean(
        state.flags.a12_confessou_traicao || state.romance?.affairExposed,
      );
      if (alreadyConfessed) {
        return `O barulho dos carros passando nas poças parece longe, abafado por uma pressão surda nos ouvidos. A água gelada escorre pela nuca dentro da gola enquanto ${partnerName} continua ali na sua frente esperando saber se ainda existe algo real para reconstruir depois de sábado — com o último fio de confiança suspenso na tempestade.`;
      }
      return `O barulho dos carros passando nas poças parece longe, abafado por uma pressão surda nos ouvidos. A água gelada escorre pela nuca dentro da gola enquanto ${partnerName} continua ali na sua frente esperando uma única resposta sem máscara — com o resto de confiança que ainda existe suspenso por um fio na tempestade.`;
    },
    choices: BETRAYAL_CONFRONTATION_CHOICES,
  },

  a14_04a_betrayal_confess: {
    id: 'a14_04a_betrayal_confess',
    sceneId: 'scene_83a_betrayal_confess',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Sob a Tempestade',
    timeLabel: 'Semana 7 · Sexta, 16:53',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Sob a Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (partner === 'olivia') {
        return `Olivia fecha os olhos por dois segundos inteiros sob a chuva, deixando uma lágrima quente misturar com a água fria no rosto. Quando abre os olhos de novo, não há mais raiva cega — só um cansaço fundo que parte o peito ao meio. “Pelo menos você não mentiu olhando na minha cara dessa vez”, ela murmura baixo, abraçando os próprios braços. “Mas eu não consigo fingir que não doeu até o osso. Me dá espaço pra respirar antes que eu decida o que sobrou da gente.” Ela recua pela calçada, deixando você ${aloneAdj} com o estrago aberto.`;
      }
      if (partner === 'maya') {
        return `Maya solta o ar devagar pelo nariz, o queixo tremendo um segundo antes de ela travar a mandíbula outra vez. “Você finalmente parou de me dar meia história”, ela diz com a voz seca e baixa, os olhos brilhando de mágoa limpa. “Obrigada por não me chamar de maluca. Só... não aparece na minha frente hoje. Eu preciso ficar longe dessa chuva toda pra saber se ainda dá pra olhar pra você sem lembrar disso.” Ela vira na esquina rápida, deixando uma ferida aberta que não fechou em mentira.`;
      }
      if (partner === 'ethan') {
        return `Ethan passa a mão pelo cabelo molhado, dá um passo para trás no meio-fio e fica em silêncio por um tempo longo demais antes de conseguir falar. “Eu queria ter ouvido isso de você antes da cidade inteira saber... mas valeu por não inventar história agora”, ele solta baixo, a voz rachada. “Só não me pede pra ficar bem hoje. Preciso ir embora antes de falar coisa que não tem volta.” Ele segue rua abaixo sem olhar para trás, deixando tudo por um fio frágil.`;
      }
      return `${partnerName} baixa a cabeça devagar e respira fundo como quem levou um corte limpo no peito e só agora sente o frio entrar. “É a primeira vez hoje que eu reconheço quem eu conheci no parque”, Lucas diz baixo, segurando a voz com custo. “Não tô pronto pra perdoar isso agora... e nem sei se vou conseguir. Mas obrigado por não mentir no final.” Ele se afasta sob os postes cinzentos, deixando entre vocês um acerto de contas ainda em aberto.`;
    },
    nextNodeId: 'a14_04a2_betrayal_confess_fallout',
  },

  a14_04a2_betrayal_confess_fallout: {
    id: 'a14_04a2_betrayal_confess_fallout',
    sceneId: 'scene_83a2_betrayal_confess_fallout',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Depois da Confissão',
    timeLabel: 'Semana 7 · Sexta, 16:57',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
      const aloneAdj = g === 'fem' ? 'parada' : 'parado';
      return `Fico ${aloneAdj} na beira da calçada vendo as costas de ${partnerName} diminuírem sob os postes até dobrarem a rua da livraria fechada. A água fria continua descendo pela gola do casaco, e só agora os ombros percebem o quanto estavam tensos — um tremor curto corre pelos braços sem ter onde encostar.\n\nAbro a tela do celular uma vez no caminho de volta; não há resposta, nem “digitando”. Guardo o aparelho no bolso pesado e sigo para casa com o peito em carne viva.`;
    },
    nextNodeId: 'a14_05_house_arrival',
  },

  a14_04b_betrayal_breakup: {
    id: 'a14_04b_betrayal_breakup',
    sceneId: 'scene_83b_betrayal_breakup',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Rompimento',
    timeLabel: 'Semana 7 · Sexta, 16:53',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    audioCue: 'heartbreak',
    speaker: 'narrator',
    speakerDisplay: () => 'High Street · Rompimento',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const blamedJealousy = Boolean(state.flags.a14_culpou_ciumes);
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';

      if (blamedJealousy) {
        return `Algo desliga no rosto de ${partnerName} na mesma hora. A mágoa dá lugar a uma frieza limpa, definitiva, sem nem espaço para grito. “Você sabe o que fez, e ainda tem coragem de jogar na minha conta”, ${partnerName} responde baixo, guardando o celular no bolso com um clique seco. “Acabou aqui. Não me procura amanhã, não manda mensagem de madrugada e não finge que foi exagero meu.” Em cinco passos, a chuva fecha atrás da silhueta que vai embora, deixando você ${aloneAdj} na calçada vazia.`;
      }
      return `O seu silêncio frio responde tudo antes de qualquer frase. ${partnerName} fica ${partner === 'olivia' || partner === 'maya' ? 'parada' : 'parado'} por dois segundos no aguaceiro vendo você virar os ombros e seguir andando sem olhar para trás. “Certo... entendi”, vem a voz abafada pela chuva atrás de você, já quebrada e distante. “Se é assim que você resolve o que quebrou, então acabou de vez.” Quando você dobra a esquina de casa, já não há ninguém esperando do outro lado da linha.`;
    },
    nextNodeId: 'a14_04b2_betrayal_breakup_fallout',
  },

  a14_04b2_betrayal_breakup_fallout: {
    id: 'a14_04b2_betrayal_breakup_fallout',
    sceneId: 'scene_83b2_betrayal_breakup_fallout',
    background: 'bg_westbridge_street.png',
    locationLabel: 'High Street · Calçada Vazia',
    timeLabel: 'Semana 7 · Sexta, 16:57',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
      return `Dois quarteirões adiante, tiro o celular do bolso com os dedos duros de frio. Na janela de conversa com ${partnerName}, o cursor pisca vazio por três segundos; chego a digitar duas palavras para tentar consertar o tom — e apago letra por letra antes de travar a tela.\n\nA rua parece mais larga e mais cinza do que há dez minutos. Cada passo até o portão de casa soa oco na poça rasa da calçada.`;
    },
    nextNodeId: 'a14_05_house_arrival',
  },

  a14_02b_loyal_shelter: {
    id: 'a14_02b_loyal_shelter',
    sceneId: 'scene_81b_loyal_shelter',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Interior',
    timeLabel: 'Semana 7 · Sexta, 16:46',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Abrigo da Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);

      if (partner === 'olivia') {
        return 'O sino pequeno da porta toca abafado quando você entra sacudindo o casaco encharcado, e no mesmo instante o cheiro de canela e café moído substitui o vento cortante da rua. Olivia já está na mesa do fundo com duas canecas quentes fumegando junto ao vidro embaçado. Assim que vê suas mãos roxas de frio, ela levanta, pega guardanapos do balcão e envolve seus dedos entre os dela sem pressa nenhuma. “Vem cá, senta aqui perto do aquecedor”, ela murmura sorrindo de leve, encostando a testa na sua por um segundo inteiro enquanto a tempestade despenca lá fora sem conseguir encostar em vocês.';
      }
      if (partner === 'maya') {
        return 'Você empurra a porta pesada e o calor amarelo do Corner Coffee abraça o rosto na hora. Maya levanta o olhar do caderno aberto na mesa do canto, fecha a caneta e puxa a cadeira de madeira para o lado dela com o pé antes mesmo de você tirar a mochila. Ela empurra uma xícara ainda quente na sua direção e cobre sua mão molhada com a palma seca e firme sobre a mesa. “Achei que a chuva ia te prender no College”, diz baixo, os olhos tranquilos segurando os seus. Lá fora o temporal açoita a vitrine embaçada, mas ali dentro o tempo parece respirar devagar.';
      }
      if (partner === 'ethan') {
        return 'Assim que você entra pingando pela porta do café, Ethan já está de pé perto do balcão segurando dois copos de papel e um guardanapo dobrado. Ele joga o próprio cachecol seco por cima dos seus ombros sem fazer graça nenhuma e conduz você até o banco estofado no canto menos barulhento. Quando vocês sentam lado a lado, ele apoia os dedos quentes sobre os seus até o tremor do frio baixar. “Fica aqui comigo até essa água dar trégua”, ele fala baixo, quase no seu ouvido. Por vinte minutos inteiros, o mundo volta a ter contorno seguro.';
      }
      return 'O calor macio do Corner Coffee envolve seus ombros assim que a porta fecha atrás de você. Lucas está na mesa perto do vidro escorrendo chuva, olhando a rua até o instante em que te vê e o alívio inteiro abre no rosto dele. Ele puxa um lenço seco da mochila para enxugar as gotas do seu rosto e segura suas duas mãos sobre a mesa gasta de madeira. “Tava olhando o temporal cair pensando se você tinha saído sem guarda-chuva”, ele admite baixo, com a voz calma que ancora o peito. Lá fora chove forte; ali dentro, há paz real.';
    },
    nextNodeId: 'a14_02b1_arthur_shelter',
  },

  a14_02b1_arthur_shelter: {
    id: 'a14_02b1_arthur_shelter',
    sceneId: 'scene_81b1_arthur_shelter',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Interior',
    timeLabel: 'Semana 7 · Sexta, 16:50',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'arthur',
    speakerDisplay: () => 'Arthur',
    leftChar: { id: 'protagonist', active: false },
    rightChar: { id: 'arthur', active: true },
    text: () =>
      'Enquanto a tempestade castiga o vidro da vitrine lá fora, Arthur desliza em silêncio duas canecas extras bem quentes por cima da madeira gasta até parar perto das suas mãos. Ele não faz perguntas nem estica conversa: apenas assente de leve, deixa o vapor subir entre vocês e recua para o balcão, garantindo espaço quente até o aguaceiro baixar.',
    nextNodeId: 'a14_02b2_loyal_table_talk',
  },

  a14_02b2_loyal_table_talk: {
    id: 'a14_02b2_loyal_table_talk',
    sceneId: 'scene_81b2_loyal_table_talk',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Mesa do Canto',
    timeLabel: 'Semana 7 · Sexta, 16:56',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'narrator',
    speakerDisplay: () => 'Corner Coffee · Abrigo da Chuva',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);

      if (partner === 'olivia') {
        return 'Por dez minutos vocês não falam de College, prova nem mudança. Olivia desenha pequenos círculos na condensação do vidro com a ponta do dedo e te entrega metade do bolinho de canela antes que esfrie, reparando em silêncio no jeito lento como você segura a caneca com as duas mãos. “Você anda carregando a semana inteira nos ombros”, ela observa baixo, encostando o joelho no seu debaixo da mesa. “Aqui dentro ninguém tá cobrando nada de você.”';
      }
      if (partner === 'maya') {
        return 'Maya empurra o prato de papel com um pedaço de bolo dividido ao meio e gira a caneca entre as palmas, olhando você recuperar a cor no rosto perto do aquecedor. “Você mal piscou desde que entrou”, ela comenta sem pressa, com aquela calma rara de quem observa antes de falar. “Se precisar ficar aqui até a última hora do turno do café, eu fico. Não tenho pressa nenhuma de voltar pra rua.”';
      }
      if (partner === 'ethan') {
        return 'Ethan encosta o ombro no seu no banco estofado, o calor do moletom seco passando devagar pelo casaco úmido enquanto a cafeteira chiava no fundo do salão. Ele pega um guardanapo e enxuga com cuidado um pingo de água que escorreu perto da sua têmpora. “Tua mão ainda tá gelada”, ele murmura baixo, entrelaçando os dedos nos seus sobre a madeira gasta. “Respira fundo aqui comigo um pouco.”';
      }
      return 'Lucas apoia os cotovelos na mesa estreita e empurra a caneca de chocolate quente mais perto das suas mãos, ouvindo a chuva tamborilar no toldo lá fora. “Eu percebi a semana inteira que você tava distante na saída do College”, ele diz sem cobrança nenhuma, com a voz macia de quem só quer abrir espaço. “Não precisa explicar tudo agora. Só não fica sumindo dentro da própria cabeça quando o dia pesa.”';
    },
    nextNodeId: 'a14_03b_loyal_moment',
  },

  a14_03b_loyal_moment: {
    id: 'a14_03b_loyal_moment',
    sceneId: 'scene_82b_loyal_moment',
    background: 'bg_corner_coffee_interior.png',
    locationLabel: 'Corner Coffee · Interior',
    timeLabel: 'Semana 7 · Sexta, 17:08',
    period: 'afternoon',
    atmosphere: 'warm-morning',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
      return `A luz âmbar das luminárias reflete nas gotas que descem pelo vidro da frente. Quando o celular vibra uma vez na mesa com o nome da minha mãe na tela, ${partnerName} percebe na hora o jeito automático como meus ombros enrijecem — e aperta meus dedos de leve antes de perguntar baixo se eu estou bem para voltar para casa agora.`;
    },
    choices: LOYAL_SHELTER_CHOICES,
  },

  a14_03b2_loyal_rain_walk: {
    id: 'a14_03b2_loyal_rain_walk',
    sceneId: 'scene_82b2_loyal_rain_walk',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · Caminho na Chuva Fina',
    timeLabel: 'Semana 7 · Sexta, 17:38',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    audioCue: 'warmth',
    speaker: 'narrator',
    speakerDisplay: () => 'Caminho de Volta · Sob a Garoa',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const partnerLabel = PARTNER_LABELS[partner];
      const openedUp = Boolean(state.flags.a14_abrigo_sincero);
      const walkMood = openedUp
        ? `Depois do que você dividiu no café, o passo ${partnerLabel.possessive} acompanha o seu bem de perto — ombro encostado em ombro debaixo da garoa mais mansa, dividindo o mesmo espaço pequeno para fugir do vento frio.`
        : `Mesmo sem dizer tudo sobre a casa, você desacelera o passo ao lado ${partnerLabel.possessive} pelas poças da calçada, aproveitando o último trecho longe das paredes fechadas.`;
      return `Quando vocês deixam o calor do Corner Coffee para trás, o aguaceiro virou uma chuva fina e constante que tinge os tijolos das casas de escuro e reflete os postes nas poças.\n\n${walkMood} Ao dobrar a rua residencial onde o movimento some, ninguém apressa o passo para chegar primeiro ao portão.`;
    },
    nextNodeId: 'a14_03b3_loyal_gate_goodbye',
  },

  a14_03b3_loyal_gate_goodbye: {
    id: 'a14_03b3_loyal_gate_goodbye',
    sceneId: 'scene_82b3_loyal_gate_goodbye',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Casa em Westbridge · Portão',
    timeLabel: 'Semana 7 · Sexta, 17:58',
    period: 'evening',
    atmosphere: 'overcast-street',
    speaker: 'narrator',
    speakerDisplay: () => 'Portão de Casa · Despedida',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const openedUp = Boolean(state.flags.a14_abrigo_sincero);

      if (openedUp) {
        return `Diante do portão de ferro molhado, ${partnerName} segura o seu rosto com uma mão fria de chuva e beija devagar o canto da sua testa antes de soltar a trava. “Me manda mensagem mais tarde se a casa continuar difícil hoje à noite, tá?”, pede baixo, os olhos presos na fachada apagada atrás de você por um segundo a mais. “Eu não vou desligar o celular.”`;
      }
      return `Diante do portão de ferro molhado, ${partnerName} ajeita a gola do seu casaco para fechar o vento e aperta seus dedos uma última vez antes de você girar a chave. “Descansa hoje à noite”, diz suave, ainda sem soltar a mão de imediato. “Amanhã a gente se vê longe dessa chuva toda.”`;
    },
    nextNodeId: 'a14_05_house_arrival',
  },

  a14_02c_single_street: {
    id: 'a14_02c_single_street',
    sceneId: 'scene_81c_single_street',
    background: 'bg_westbridge_street.png',
    locationLabel: 'Westbridge · Caminho de Casa',
    timeLabel: 'Semana 7 · Sexta, 16:48',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const soakedAdj = g === 'fem' ? 'encharcada' : 'encharcado';
      return `Puxo a alça da mochila mais firme e sigo pela calçada vazia enquanto a água transborda pelas sarjetas cinzentas. As lojas baixam as placas mais cedo por causa do temporal, e cada poste acende pálido demais contra a tarde escura. Chego ao portão de casa ${soakedAdj} até os punhos do casaco, já sentindo antes mesmo de girar a chave que a sala lá dentro está silenciosa do jeito que antecede tempestade pior.`;
    },
    nextNodeId: 'a14_03c_single_family_tension',
  },

  a14_03c_single_family_tension: {
    id: 'a14_03c_single_family_tension',
    sceneId: 'scene_82c_single_family_tension',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 7 · Sexta, 17:15',
    period: 'afternoon',
    atmosphere: 'subtle-aura',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'sister', active: false },
    text: () =>
      'Quando você empurra a porta, a sala ainda está na penumbra cinzenta da chuva sem ninguém ter acendido o abajur. Seu pai está sentado na borda da poltrona com o envelope de contas dobrado no joelho; perto da escada, sua irmã segura um copo vazio olhando para o quadro apoiado em cima da caixa ao lado do aquecedor. Sua mãe ligou avisando que vai dobrar turno no hospital de novo. “Senta um minuto, por favor”, seu pai pede baixo, esfregando os olhos cansados por baixo dos óculos. “Tua mãe quase não para mais aqui, tua irmã anda acordando de madrugada... e parece que quanto mais o tempo passa, mais essa casa pesa em cima de nós quatro.”',
    choices: SINGLE_FAMILY_CHOICES,
  },

  a14_04c_single_sister: {
    id: 'a14_04c_single_sister',
    sceneId: 'scene_83c_single_sister',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 7 · Sexta, 17:24',
    period: 'afternoon',
    atmosphere: 'overcast-street',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'father', active: false },
    rightChar: { id: 'sister', active: true },
    text: (_g: Gender, state: GameState) => {
      const faced = Boolean(state.flags.a14_familia_encarou);
      if (faced) {
        return 'Sua irmã engole seco no degrau da escada, e pela primeira vez não há implicância nenhuma no jeito que ela olha para você e para o seu pai. “Eu não tenho medo da chuva lá fora”, ela diz baixo, apertando o copo com as duas mãos. “Eu tenho medo de todo mundo aqui dentro fingir que não ouve a porta rangendo de madrugada e ir dormir como se fosse normal.” Seu pai assente devagar, sem encontrar resposta pronta, antes de levantar pesado para o escritório.';
      }
      return 'Sua irmã aperta os lábios até ficarem brancos, olha para o seu pai como quem já esperava exatamente esse corte e sobe dois degraus sem falar mais nada. “Todo mundo aqui só sabe dizer que tá cansado”, ela solta baixo do patamar, antes de fechar a própria porta lá em cima. Seu pai solta um suspiro curto e recolhe os papéis da mesa em silêncio.';
    },
    nextNodeId: 'a14_05_house_arrival',
  },

  a14_05_house_arrival: {
    id: 'a14_05_house_arrival',
    sceneId: 'scene_84_house_arrival',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 7 · Sexta, 18:10',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      if (isLoyalDatingBranch(state)) {
        const partner = PARTNER_LABELS[resolveActivePartner(state)];
        return `O contraste bate como água gelada no instante em que você fecha a porta da rua atrás de si. Lá atrás, no Corner Coffee e na caminhada devagar até o portão, havia vapor quente, a mão ${partner.possessive} segurando a sua e a sensação rara de caber no próprio corpo. Aqui dentro, a sala inteira está fria e imóvel, com a luz pálida da tarde morrendo nas paredes sem quadro e o bilhete curto da sua mãe na cozinha avisando que o plantão vai até tarde. Tudo que era calor lá fora parece parar do lado de fora da soleira.`;
      }
      if (isBetrayedBranch(state)) {
        const confessed = Boolean(state.flags.a14_confessou_traicao);
        const acheNote = confessed
          ? 'Você pendura o casaco pingando no cabideiro com o peito rasgado pela confissão na chuva'
          : 'Você pendura o casaco pingando no cabideiro com o gosto amargo do rompimento ainda queimando na garganta';
        return `${acheNote} e entra na sala vazia. Nos primeiros minutos ninguém aparece no corredor; só a goteira regular na calha de zinco lá fora marca o tempo enquanto o papel de parede escuro absorve a última claridade cinza da janela.`;
      }
      return `Quando o escritório fecha com um clique suave e o andar de cima fica quieto, você permanece ${aloneAdj} no centro da sala à medida que a tarde vira noite. A chuva bate contínua na vidraça da frente, e o aquecedor estala duas vezes ao esfriar.`;
    },
    nextNodeId: 'a14_05b_kitchen_prep',
  },

  a14_05b_kitchen_prep: {
    id: 'a14_05b_kitchen_prep',
    sceneId: 'scene_84b_kitchen_prep',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Semana 7 · Sexta, 18:28',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'father',
    speakerDisplay: () => 'Pai',
    leftChar: { id: 'father', active: true },
    rightChar: { id: 'sister', active: false },
    text: () =>
      'Vinte minutos depois, a porta do escritório destranca e seu pai entra na cozinha com as mangas da camisa dobradas até o cotovelo, mostrando os calos antigos nos dedos que nem meses de papelada conseguiram apagar. Ele pega a colher de pau no automático, com o mesmo jeito metódico de quem antes passava o fim de tarde entre serras, cedro e bancadas de marcenaria — antes de fechar a própria oficina de bairro sem reclamar para acompanhar a mudança.\n\nNa boca do fogão, a panela de sopa começa a chiar em fogo baixo enquanto sua irmã desce devagar e coloca três pratos fundos sobre a mesa, parando um segundo com o quarto prato ainda na mão antes de devolvê-lo ao armário.\n\n“Tua mãe mandou mensagem dizendo que só larga às onze”, seu pai avisa baixo, mexendo a panela sem olhar diretamente para ninguém. “Desde aquela crise na ala antiga do hospital ela não sabe mais desligar quando um turno aperta. Lavem as mãos. Vamos comer antes que esfrie.”',
    nextNodeId: 'a14_05c_tense_dinner',
  },

  a14_05c_tense_dinner: {
    id: 'a14_05c_tense_dinner',
    sceneId: 'scene_84c_tense_dinner',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Mesa da Cozinha',
    timeLabel: 'Semana 7 · Sexta, 18:45',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'narrator',
    speakerDisplay: () => 'Mesa da Cozinha',
    leftChar: { id: 'father', active: false },
    rightChar: { id: 'sister', active: true },
    text: (_g: Gender, state: GameState) => {
      const guardedAtDoor = Boolean(state.flags.a14_familia_fechou);
      const silenceNote = guardedAtDoor
        ? 'Desde o corte na sala mais cedo, nem sua irmã tenta puxar assunto.'
        : 'Mesmo com a tentativa de conversa de antes, nenhuma palavra encontra onde pousar.';
      return `Sentados sob a luminária baixa da cozinha, o som das colheres encostando na porcelana parece alto demais para três pessoas. ${silenceNote} Seu pai pergunta duas coisas curtas sobre os horários do College na semana que vem; você responde o mínimo com a boca seca enquanto ele passa o polegar distraído pela cicatriz antiga perto da palma.\n\nNinguém na mesa diz em voz alta o motivo real da pressa de setembro: a transferência da sua mãe não veio por promoção nenhuma, e sim depois do esgotamento extremo e de uma crise pesada na antiga enfermaria que quase a derrubou de vez. Para recomeçar em Westbridge do zero, seu pai fechou a pequena marcenaria onde respirava de verdade e aceitou planilhas num escritório apertado — tudo num pacto mudo de que ninguém cobraria a conta de quem ficou para trás, nem das últimas notícias que chegaram da antiga cidade sobre a saúde frágil da Vó Helena passando por mais exames no hospital.\n\nEntre uma frase educada e outra, a geladeira estala no canto e o encanamento atrás da pia vibra baixo. A cozinha inteira dá a impressão física de estar prendendo o som — não vazia, mas escutando com paciência cada pausa longa demais ao redor da mesa.`;
    },
    nextNodeId: 'a14_05d_dinner_clearing',
  },

  a14_05d_dinner_clearing: {
    id: 'a14_05d_dinner_clearing',
    sceneId: 'scene_84d_dinner_clearing',
    background: 'bg_kitchen_home.png',
    locationLabel: 'Casa em Westbridge · Cozinha',
    timeLabel: 'Semana 7 · Sexta, 19:08',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'sister',
    speakerDisplay: () => 'Irmã',
    leftChar: { id: 'father', active: false },
    rightChar: { id: 'sister', active: true },
    text: () =>
      'Quando os pratos voltam para a pia sem ninguém repetir, seu pai seca os braços no pano de prato, olha um segundo para o bilhete da sua mãe preso na geladeira e murmura um “qualquer coisa tô no escritório” antes de cruzar a porta outra vez. Sua irmã demora na soleira da cozinha olhando de relance para a sala escura onde a caixa de mudança continua encostada perto do aquecedor.\n\n“Você também ouviu o estalo no corredor agora há pouco, né?”, ela pergunta quase sem voz, antes de subir antes que você responda.',
    nextNodeId: 'a14_06_house_listening',
  },

  a14_06_house_listening: {
    id: 'a14_06_house_listening',
    sceneId: 'scene_85_house_listening',
    background: 'bg_living_room.png',
    locationLabel: 'Casa em Westbridge · Sala',
    timeLabel: 'Semana 7 · Sexta, 19:22',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const stoppedAdj = g === 'fem' ? 'parada' : 'parado';
      return `Fico ${stoppedAdj} perto da caixa encostada no aquecedor ouvindo a água correr pelos canos da parede. O quadro antigo apoiado ali continua fora do prumo — só que o vidro escuro da moldura parece inclinado alguns centímetros mais para a esquerda do que estava de manhã, devolvendo meu reflexo torto contra o corredor sem luz.\n\nNão é só impressão de quem voltou cansado da rua. Cada tábua do assoalho estala devagar quando o vento aperta, e a casa inteira parece prender o fôlego como se estivesse escutando quem vai falar primeiro quando a madrugada cair.`;
    },
    endOfChapter: 14,
    nextNodeId: 'a15_01_night_fracture',
  },

  a15_01_night_fracture: {
    id: 'a15_01_night_fracture',
    sceneId: 'scene_86_night_fracture',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala à Noite',
    timeLabel: 'Semana 7 · Sexta, 01:42',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const barefootAdj = g === 'fem' ? 'descalça' : 'descalço';
      return `Não consigo pregar o olho lá em cima depois da meia-noite; cada vez que viro para o lado da parede, o estalo fino do assoalho parece vir do andar de baixo. Desço a escada ${barefootAdj} sem acender o interruptor do corredor, guiado apenas pela faixa âmbar do poste atravessando a cortina fina da sala.\n\nParo diante do aquecedor apagado. De perto, sob a luz noturna da rua, a moldura do quadro apoiado na caixa está mesmo torta — apoiada sobre a aba entreaberta do papelão como se alguém a tivesse movido no escuro para tirar alguma coisa de dentro.`;
    },
    nextNodeId: 'a15_01b_locks_and_hallway',
  },

  a15_01b_locks_and_hallway: {
    id: 'a15_01b_locks_and_hallway',
    sceneId: 'scene_86b_locks_and_hallway',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Hall e Sala',
    timeLabel: 'Semana 7 · Sexta, 01:44',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Hall de Entrada · Madrugada',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Antes de ir até o aquecedor, você confere por instinto o trinco da porta da frente. O ferrolho está passado, a corrente de metal também — mesmo assim, o tapete fino da entrada está dobrado num canto como se alguém tivesse girado o calcanhar ali há pouco tempo.\n\nNo aparador estreito ao lado do corredor, a caneca de chá da sua irmã não está mais sobre o porta-cortiça onde ela deixou no jantar, e o molho de chaves do seu pai aparece alinhado paralelo à parede. Nenhum barulho de fora entrou pela rua; tudo que mudou de lugar mudou aqui dentro.',
    nextNodeId: 'a15_02_crooked_frame',
  },

  a15_02_crooked_frame: {
    id: 'a15_02_crooked_frame',
    sceneId: 'scene_87_crooked_frame',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala à Noite',
    timeLabel: 'Semana 7 · Sexta, 01:46',
    period: 'evening',
    atmosphere: 'dream-night',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Sala · Quadro e Caixas',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você ajoelha devagar na madeira fria e afasta a moldura pesada para o lado. No vidro empoeirado da fotografia antiga da família, uma trinca fina corta o canto superior direito bem em cima do espaço vazio entre o ombro do seu pai e o seu; atrás da tela, a fita marrom da caixa de mudança já foi rasgada até a metade.\n\nLá dentro descansam envelopes amarrados com elástico ressecado, passagens antigas de trem que ninguém jogou fora, fotografias de antes de Westbridge e um bloco de notas meio enterrado sob um cachecol antigo.',
    nextNodeId: 'a15_02b_moved_objects',
  },

  a15_02b_moved_objects: {
    id: 'a15_02b_moved_objects',
    sceneId: 'scene_87b_moved_objects',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala à Noite',
    timeLabel: 'Semana 7 · Sexta, 01:48',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Olho por cima do ombro para o centro da sala antes de mexer no cachecol. A cadeira de madeira da ponta da mesa não está encostada — está virada meio palmo na direção da escada, projetando na parede uma sombra comprida que se mexe devagar toda vez que o galho lá fora corta a luz do poste.\n\nEntre as passagens velhas de trem dentro da caixa, um lápis sem ponta e um chaveiro de outra casa aparecem em cima dos envelopes quando deveriam estar no fundo. Alguém esteve procurando alguma coisa aqui no escuro — ou fui eu mesmo em alguma madrugada que apaguei da cabeça.',
    nextNodeId: 'a15_03_boxed_memories',
  },

  a15_03_boxed_memories: {
    id: 'a15_03_boxed_memories',
    sceneId: 'scene_88_boxed_memories',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala à Noite',
    timeLabel: 'Semana 7 · Sexta, 01:50',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Quando levanto a borda do cachecol, vejo uma folha solta dobrada em quatro presa contra o papelão — meu próprio nome riscado por fora a caneta preta, com dois traços fortes em cima como quem desistiu de entregar. A respiração trava no alto do peito. Posso abrir essa folha agora no escuro ou fechar a caixa antes de encontrar mais coisa que eu preferia não lembrar.',
    choices: BOX_MEMORY_CHOICES,
  },

  a15_04a_box_note: {
    id: 'a15_04a_box_note',
    sceneId: 'scene_89a_box_note',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala à Noite',
    timeLabel: 'Semana 7 · Sexta, 01:54',
    period: 'evening',
    atmosphere: 'dream-night',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Bilhete da Caixa',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const quietAdj = g === 'fem' ? 'quieta' : 'quieto';
      return `Você desdobra o papel amassado devagar debaixo da luz fraca da janela. A letra inclinada é inconfundivelmente a sua, escrita meses antes da mudança para Westbridge, com a tinta falhando pela força na ponta da caneta: “se eu ficar ${quietAdj} o bastante e não pedir nada a ninguém, ninguém vai notar o quanto eu já fui embora antes da hora”. A frase inteira bate como um trovão mudo dentro dos ouvidos. Nunca foi a casa que começou o silêncio — você trouxe a fechadura pronta dentro das malas.`;
    },
    nextNodeId: 'a15_04c_living_room_shadows',
  },

  a15_04b_box_shut: {
    id: 'a15_04b_box_shut',
    sceneId: 'scene_89b_box_shut',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala à Noite',
    timeLabel: 'Semana 7 · Sexta, 01:54',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Sala à Noite',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Seus dedos fecham a tampa de papelão num golpe rápido e encostam o quadro torto outra vez na frente, como se tapar a caixa devolvesse o peso para o fundo do cômodo. Mesmo assim, a sensação quente na garganta não baixa — porque fugir do papel dobrado não apaga a certeza de que você já sabia exatamente o que estava escrito ali dentro.',
    nextNodeId: 'a15_04c_living_room_shadows',
  },

  a15_04c_living_room_shadows: {
    id: 'a15_04c_living_room_shadows',
    sceneId: 'scene_89c_living_room_shadows',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Sala à Noite',
    timeLabel: 'Semana 7 · Sexta, 01:57',
    period: 'evening',
    atmosphere: 'dream-night',
    audioCue: 'dread',
    speaker: 'narrator',
    speakerDisplay: () => 'Sala · Sombras na Madrugada',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Ao levantar da madeira gelada, o barulho da chuva contra o vidro muda de timbre e passa a soar como um sussurro entrecortado correndo pelo rodapé e pelas dobras da cortina. Não há palavra inteira ali — só a pressão familiar atrás das têmporas imitando murmúrios nos cantos escuros onde a luz da rua não alcança.\n\nO reflexo pálido da sala no vidro da janela parece meio segundo atrasado em relação ao seu movimento, como se a casa estivesse guardando o seu lugar mesmo depois de você decidir subir.',
    nextNodeId: 'a15_04d_staircase_ascent',
  },

  a15_04d_staircase_ascent: {
    id: 'a15_04d_staircase_ascent',
    sceneId: 'scene_89d_staircase_ascent',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Escada',
    timeLabel: 'Semana 7 · Sexta, 02:01',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) => {
      const carefulAdj = g === 'fem' ? 'encolhida' : 'encolhido';
      return `Subo degrau por degrau com a palma deslizando pelo corrimão frio, pisando nos cantos da madeira para pular o terceiro degrau que sempre denuncia quem passa de madrugada. Mesmo assim, o estalo responde dois degraus abaixo depois que eu já tirei o pé.\n\nParo ${carefulAdj} na curva da escada olhando para baixo. Lá embaixo a sala já ficou outra vez igualzinha — silenciosa, fechada nas sombras — mas o ar que sobe pelo vão da escada vem carregado da mesma sensação de peso que ninguém nomeou no jantar.`;
    },
    nextNodeId: 'a15_04e_landing_listen',
  },

  a15_04e_landing_listen: {
    id: 'a15_04e_landing_listen',
    sceneId: 'scene_89e_landing_listen',
    background: 'bg_living_room_night.png',
    locationLabel: 'Casa em Westbridge · Patamar Superior',
    timeLabel: 'Semana 7 · Sexta, 02:04',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'No patamar estreito do andar de cima, a porta do quarto da minha irmã continua encostada por dois dedos, deixando vazar a luz amarela de um abajur pequeno e a respiração inquieta dela do outro lado. A porta do quarto dos nossos pais segue fechada, com o escuro absoluto por baixo da fresta.\n\nMinha mão chega a subir até o batente de madeira para bater devagar — mas o medo de derrubar tudo em cima dela trava o gesto no ar. Viro o ombro devagar e empurro a porta do meu próprio quarto.',
    nextNodeId: 'a15_05_stairs_up',
  },

  a15_05_stairs_up: {
    id: 'a15_05_stairs_up',
    sceneId: 'scene_90_stairs_up',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 02:08',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'knock',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
      const phoneCue = isLoyalDatingBranch(state)
        ? `Em cima da escrivaninha, a tela do celular pisca silenciosa com uma última mensagem de boa-noite de ${partnerName} esperando resposta.`
        : isBetrayedBranch(state)
          ? `Em cima da escrivaninha, o celular escuro guarda só o último rastro frio da conversa partida com ${partnerName} debaixo da chuva.`
          : 'No corredor lá fora, a porta do quarto da minha irmã continua encostada por um dedo de luz fraca, perto demais daqui.';

      return `Subo a escada devagar e fecho a porta do quarto atrás de mim enquanto a tempestade bate um galho contra a vidraça num toque seco que faz o ombro saltar. O espelho diante da cama devolve o contorno do quarto inteiro partido em sombras cinzentas.\n\n${phoneCue} A cabeça lateja atrás dos olhos, e o quarto parece encolher meio passo para dentro de si mesmo.`;
    },
    nextNodeId: 'a15_05b_bedroom_mirror_and_latch',
  },

  a15_05b_bedroom_mirror_and_latch: {
    id: 'a15_05b_bedroom_mirror_and_latch',
    sceneId: 'scene_90b_bedroom_mirror_and_latch',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 02:11',
    period: 'evening',
    atmosphere: 'dream-night',
    audioCue: 'glitch',
    speaker: 'narrator',
    speakerDisplay: () => 'Seu Quarto · Madrugada',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'Você confere o trinco da janela primeiro; o metal está travado, mas a folha de vidro vibra sob a rajada de vento como se estivesse solta na massa. Em cima da escrivaninha, o caderno escolar está aberto numa página em branco que você não lembra de ter deixado aberta antes de deitar.\n\nNo canto entre o guarda-roupa e a cortina, as sombras se alongam e se retraem a cada lampejo distante de farol na rua, enquanto um sussurro baixo — metade estática, metade pensamento seu — começa a tomar forma bem atrás do seu ouvido.',
    nextNodeId: 'a15_06_bedroom_confrontation',
  },

  a15_06_bedroom_confrontation: {
    id: 'a15_06_bedroom_confrontation',
    sceneId: 'scene_91_bedroom_confrontation',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 02:14',
    period: 'evening',
    atmosphere: 'dream-night',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const partner = resolveActivePartner(state);
      const partnerName = PARTNER_LABELS[partner].bare;
      const aloneAdj = g === 'fem' ? 'sozinha' : 'sozinho';
      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';

      const dayWound = isBetrayedBranch(state)
        ? state.flags.a14_confessou_traicao
          ? `Olha o que sobrou quando você resolveu abrir a boca na chuva: você estragou o que tinha com ${partnerName} e ainda entregou a sua própria ruína de bandeja.`
          : `Você já cortou ${partnerName} na chuva e viu o jeito rápido com que todo vínculo quebra quando aperta. Não tem mais nada esperando por você do lado de fora.`
        : isLoyalDatingBranch(state)
          ? `Você passou vinte minutos fingindo calor ao lado de ${partnerName} no café, e bastou cruzar a porta de casa para o frio engolir tudo outra vez. Se contar o quanto isso está rachando por dentro, vai perder o único lugar onde ainda te olham inteiro.`
          : 'Você viu na sala hoje à tarde: seu pai carrega cansaço demais, sua mãe foge para o hospital e sua irmã já tem medo bastante. Ninguém nessa casa aguenta segurar mais o teu peso.';

      return `${dayWound} Para de encostar nessa maçaneta. Gira a chave por dentro, apaga o celular e fecha a cortina antes que o vento entre. Você sempre atravessou tudo ${aloneAdj} — e ninguém conhece a fissura que você esconde de si ${selfPronoun} melhor do que o silêncio desse quarto.`;
    },
    nextNodeId: 'a15_06b_bedroom_pressure',
  },

  a15_06b_bedroom_pressure: {
    id: 'a15_06b_bedroom_pressure',
    sceneId: 'scene_91b_bedroom_pressure',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 02:16',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'O quarto inteiro parece encolher até a borda do meu campo de visão. O pulso bate rápido nos dedos enquanto olho da chave espetada na fechadura para a tela acesa do celular em cima da escrivaninha — duas saídas opostas separadas por três passos de madeira fria.\n\nA pressão atrás dos olhos tenta puxar minha mão de volta para dentro da porta fechada, mas pela primeira vez o nó na garganta não obedece sozinho sem que eu decida.',
    nextNodeId: 'a15_07_fracture_choice',
  },

  a15_07_fracture_choice: {
    id: 'a15_07_fracture_choice',
    sceneId: 'scene_92_fracture_choice',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 02:18',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: () =>
      'A mão paira no ar entre a chave fria na fechadura e a tela acesa do celular em cima da escrivaninha. Cada batida no peito empurra os dedos para longe da verdade, tentando dobrar as palavras antes mesmo que elas saiam. Só resta um segundo para escolher se essa fissura abre para alguém entrar — ou se a porta fecha de vez.',
    choices: FRACTURE_FINAL_CHOICES,
    sabotagedChoice: {
      choiceId: 'a15_pedir_ajuda',
      corruptedText: '“Eu não preciso de ninguém. Tranca a porta e me deixa em paz.”',
      holdMs: 1300,
    },
  },

  a15_08a_asked_help: {
    id: 'a15_08a_asked_help',
    sceneId: 'scene_93a_asked_help',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 02:23',
    period: 'evening',
    atmosphere: 'warm-morning',
    audioCue: 'catharsis',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
      const selfPronoun = g === 'fem' ? 'mesma' : 'mesmo';

      if (isLoyalDatingBranch(state)) {
        return `Com os dedos ainda tremendo, ignoro a trava da porta, pego o celular e ligo direto para ${partnerName} — e no segundo toque, quando a voz sonolenta atende sem cobrar explicação pronta, solto de verdade o nó preso desde o College até o quadro torto na sala. Não conserta a casa num minuto, mas pela primeira vez a noite inteira não me engole em silêncio.`;
      }
      if (isBetrayedBranch(state)) {
        return `Sei que perdi o direito de bater na porta que eu ${selfPronoun} quebrei na chuva — então destranco o quarto, atravesso o corredor curto e bato devagar na porta encostada da minha irmã, chamando baixo pelo meu pai logo em seguida. Quando a luz do patamar acende e eu admito em voz alta que não estou dando conta de atravessar essas madrugadas, a vergonha arde forte, mas a parede de vidro finalmente racha para o ar entrar.`;
      }
      return 'Em vez de girar a chave, abro a porta do quarto devagar e chamo minha irmã e meu pai no corredor iluminado só pelo abajur da escada. Quando os dois aparecem e eu falo sem máscara sobre as noites perdidas, a caixa na sala e o medo constante de sumir dentro da própria cabeça, o silêncio da casa inteira muda de peso na mesma hora.';
    },
    nextNodeId: 'a15_09_aftermath_breath',
  },

  a15_08b_sealed_walls: {
    id: 'a15_08b_sealed_walls',
    sceneId: 'scene_93b_sealed_walls',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 02:23',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'protagonist',
    speakerDisplay: () => 'Você',
    leftChar: { id: 'protagonist', active: true },
    text: (g: Gender) =>
      `Giro a chave duas vezes na fechadura até o metal travar seco. Puxo as cortinas até selar a última fresta de luz amarela da rua, viro o celular de tela para baixo em cima do caderno fechado e sento ${g === 'fem' ? 'encostada' : 'encostado'} na madeira da cama. A chuva continua açoitando o vidro do lado de fora, mas aqui dentro não entra mais som de ninguém — só o espaço oco entre quatro paredes fechadas por escolha própria.`,
    nextNodeId: 'a15_09_aftermath_breath',
  },

  a15_09_aftermath_breath: {
    id: 'a15_09_aftermath_breath',
    sceneId: 'scene_93c_aftermath_breath',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Seu Quarto',
    timeLabel: 'Semana 7 · Sexta, 02:27',
    period: 'evening',
    atmosphere: 'subtle-aura',
    speaker: 'narrator',
    speakerDisplay: () => 'Casa em Westbridge · Madrugada',
    leftChar: { id: 'protagonist', active: true },
    text: (_g: Gender, state: GameState) => {
      const askedHelp = Boolean(state.flags.a15_pediu_ajuda);
      if (askedHelp) {
        if (isLoyalDatingBranch(state)) {
          const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
          return `Do outro lado da linha, ${partnerName} não desliga nem apressa sua respiração; apenas fica ali ouvindo o barulho da chuva diminuir aos poucos nas telhas enquanto a porta do quarto continua destrancada pela primeira vez em dias. O quarto ainda está escuro, mas o ar finalmente circula.`;
        }
        return 'Com a luz do patamar vazando pela porta aberta do quarto, a casa inteira perde aquela aparência de armadilha imóvel. Seu pai puxa uma cadeira para perto do vão da escada e sua irmã traz dois copos de água sem fazer piada nem julgamento — o tremor no peito ainda não passou, mas pela primeira vez não precisa se esconder no escuro.';
      }
      return 'A tela virada para baixo apaga até o último reflexo azulado em cima da madeira, e o ferro frio da chave na fechadura brilha fraco contra a fresta mínima da cortina. Lá fora a tempestade começa a perder força, deixando no quarto apenas um silêncio espesso que parece responder cada batida lenta do relógio de parede.';
    },
    nextNodeId: 'a15_10_act3_finale',
  },

  a15_10_act3_finale: {
    id: 'a15_10_act3_finale',
    sceneId: 'scene_94_act3_finale',
    background: 'bg_bedroom_night.png',
    locationLabel: 'Casa em Westbridge · Fim do Ato III',
    timeLabel: 'Semana 7 · Sexta, 02:30',
    period: 'evening',
    atmosphere: 'subtle-aura',
    audioCue: 'dread',
    speaker: 'aura',
    speakerDisplay: () => 'Voz Interior',
    leftChar: { id: 'protagonist', active: false },
    text: (g: Gender, state: GameState) => {
      const partnerName = PARTNER_LABELS[resolveActivePartner(state)].bare;
      const askedHelp = Boolean(state.flags.a15_pediu_ajuda);
      const readBox = Boolean(state.flags.a15_leu_bilhete_caixa);
      const lockedAdj = g === 'fem' ? 'trancada' : 'trancado';
      const nakedAdj = g === 'fem' ? 'exposta' : 'exposto';

      const afternoonThread = isBetrayedBranch(state)
        ? state.flags.a14_confessou_traicao
          ? `Na chuva da High Street você finalmente confessou o que fez com ${partnerName}, mas confissão não cola caco no chão — só mostra o tamanho exato do estrago.`
          : `Você deixou ${partnerName} na calçada molhada culpando o ciúme ou virando as costas, e agora o silêncio da rua entrou pelo vão debaixo da porta.`
        : isLoyalDatingBranch(state)
          ? `O café morno com ${partnerName} durou só até a esquina; bastou voltar para essa sala fria para lembrar que nenhum abraço desfaz o que já rachou aqui dentro.`
          : 'Na sala lá embaixo você viu o cansaço do seu pai e o susto da sua irmã — e mesmo assim a casa inteira continuou suspensa sobre o mesmo vão aberto.';

      const boxThread = readBox
        ? 'Você tirou o papel dobrado da caixa e leu com os próprios olhos o plano antigo de desaparecer sem fazer barulho.'
        : 'Você empurrou a caixa para debaixo do quadro torto achando que papel fechado não cobra conta quando o dia amanhecer.';

      const endingThread = askedHelp
        ? `Agora a fissura está ${nakedAdj} porque você chamou alguém para dentro dela. Só falta descobrir na luz da manhã o que sobra em pé quando você parar de se esconder.`
        : `Agora você está ${lockedAdj} do jeito que sempre achou mais seguro, com as paredes seladas e nenhuma mão batendo do lado de fora. Resta ver até quando o silêncio aguenta o peso antes do chão ceder inteiro.`;

      return `${afternoonThread} ${boxThread} ${endingThread}`;
    },
    endOfChapter: 15,
  },
};
