# Roteiro de Dublagem — ENTRE LINHAS (Atos 1 e 2)

> **Como enviar os arquivos:** salve cada gravação com o **ID exato do arquivo** (`.ogg`) na pasta `web/public/audio/voices/` — por exemplo: `a1_03_mother_entrance.ogg`. O jogo detecta automaticamente quais falas já estão gravadas; as que ainda não existirem continuam funcionando normalmente com o som de digitação.

---

## Guia Rápido: 5 Dicas para Gravar Limpo em Casa

1. **Mate o eco do quarto:** grave com o celular dentro ou de frente para um **guarda-roupa aberto cheio de roupas**, ou com um **cobertor/edredom atrás de você** (nunca encostado na parede lisa). Isso elimina aquela reverberação de banheiro/sala vazia.
2. **Distância de 1 palmo:** segure o microfone do celular a cerca de **15–20 cm (1 palmo)** da boca, levemente **de lado (45°)** em vez de falar reto em cima dele. Assim o ar de letras como *P* e *B* não estoura o áudio.
3. **Silêncio antes e depois:** aperte gravar, espere **1 segundo em silêncio**, fale com naturalidade sem pressa, e espere **1 segundo em silêncio** antes de parar. Nunca grave ventilador, TV ou geladeira perto.
4. **Fale baixo e íntimo na Voz Interior (`aura`):** **não grite e não tente fazer "voz de monstro"**. O próprio jogo aplica um filtro íntimo em tempo real (`320Hz–2800Hz` + eco curto de `55ms`) para soar como pensamento dentro da cabeça. Grave limpo, perto, seco e cortante.
5. **Exporte leve para GitHub Pages (`.ogg` Mono 96 kbps):** no Audacity (grátis) ou conversor online, corte os silêncios extras das pontas, normalize para pico em `-1 dB` e exporte como **OGG Vorbis, Mono, 96 kbps** (cada fala fica com ~20–60 KB).

---

## 1. Mãe (`mother`)

| ID do arquivo | Contexto / Tom de voz | Resumo da fala |
|---|---|---|
| `a1_03_mother_entrance.ogg` | **Ato 1 · Sala, 07:54.** Tom acolhedor, cansado da mudança, falando baixo pela manhã. *(Varia se você inspecionou as canecas)* | Dá bom dia, pergunta se dormiu bem com o vento, comenta que o pai saiu antes de ir pro escritório e que ela ainda precisa responder dois e-mails do hospital antes das nove. |
| `a1_04_mother_choice.ogg` | **Ato 1 · Sala, 07:56.** Prática e gentil, sem querer cobrar demais no primeiro dia. | Avisa que a recepção dos novatos no college é só às 9h30 e pergunta se você quer ajudar a tirar duas caixas do corredor ou prefere sair com calma. |
| `a1_05a_mother_help.ogg` | **Ato 1 · Sala, 08:03** *(se ajudou com as caixas)*. Aliviada, carinhosa. | Concorda que senão as caixas viram parte da casa, agradece pelo corredor liberado até a estante e manda comer algo antes da chuva apertar. |
| `a1_05b_mother_space.ogg` | **Ato 1 · Sala, 07:59** *(se pediu espaço)*. Compreensiva, tranquila. | Diz que tudo bem, que não quer transformar seu primeiro dia numa faxina, e pede só para pegar o guarda-chuva perto da porta. |
| `a1_05c_mother_care.ogg` | **Ato 1 · Sala, 08:00** *(se perguntou se ela dormiu)*. Um segundo vulnerável, tocada pela atenção. | Confessa que fez três listas ontem e rasgou duas tentando não parecer perdida na equipe nova do hospital, e agradece por você reparar nisso antes de todo mundo. |

---

## 2. Irmã (`sister`)

| ID do arquivo | Contexto / Tom de voz | Resumo da fala |
|---|---|---|
| `a1_06_sister_entrance.ogg` | **Ato 1 · Sala, 08:11.** Irritada, apressada, ainda ressentida com a mudança *(ou brevemente grata pelos fones se você arrumou as caixas)*. | Procura a caixa preta onde estava o carregador dela e reclama que ninguém pediu pra mudar pra lá e ainda somem com as coisas dela. |
| `a1_07_sister_choice.ogg` | **Ato 1 · Sala, 08:13.** Defensiva, insegurança disfarçada de sarcasmo. | Diz que para você é fácil entrar numa turma cheia de gente nova, enquanto ela está entrando no meio do semestre com todo mundo já olhando torto. |
| `a1_08a_sister_share.ogg` | **Ato 1 · Sala, 08:16** *(se chamou para o chá)*. Cedendo aos poucos, provocação leve de irmã. | Aceita ir pra cozinha, mas avisa que se você queimar a torrada igual da última vez não come, e apressa antes que acabe o pão. |
| `a1_08b_sister_space.ogg` | **Ato 1 · Sala, 08:16** *(se deu espaço)*. Seca, fechada, autossuficiente. | Diz que a caixa é a preta com fita azul na tampa e que ela mesma procura daqui a pouco, sem precisar ficar em cima. |
| `a2_01b_sister_morning.ogg` | **Ato 2 · Sala, Semana 2 · Terça, 08:13.** Cotidiano de manhã; mais solta se houve proximidade no Ato 1, mais seca se houve distância. *(Texto dinâmico)* | Fala rápido antes de sair pro ônibus — comenta sobre o pão de forma no armário / fone reserva / chave no gancho verde ou avisa para não mexer na mochila azul. |

---

## 3. Olivia Bennett (`olivia`)

| ID do arquivo | Contexto / Tom de voz | Resumo da fala |
|---|---|---|
| `a1_12_olivia_meet.ogg` | **Ato 1 · Pátio do College, 09:11.** Prática, observadora, simpática sem exagero (sotaque/cadência seca). *(Texto varia conforme rota/café)* | Indica que a secretaria do Year 12 fica no corredor da esquerda porque a placa caiu semana passada e ninguém teve pressa de pendurar de novo. |
| `a1_13a_olivia_honest.ogg` | **Ato 1 · Pátio, 09:13** *(se disse que acabou de se mudar)*. Acolhedora com humor leve. | Diz que deu pra notar pela pasta dobrada em três, se apresenta como Olivia e avisa que o aquecedor do canto na cantina é o único lugar bom em dia de chuva. |
| `a1_13b_olivia_brief.ogg` | **Ato 1 · Pátio, 09:13** *(se respondeu breve)*. Educada, direta, apressada pelo sinal. | Completa que é a segunda porta depois da escada, diz que se chama Olivia caso precise depois e avisa que o sinal já está batendo. |
| `a1_13c_olivia_weather.ogg` | **Ato 1 · Pátio, 09:13** *(se ironizou o clima)*. Divertida na mesma ironia seca. | Concorda que "provisório" define bem outubro em Westbridge, se apresenta como Olivia, aponta a esquerda e avisa para não esperar muito do chá da máquina. |
| `a2_02b_olivia_greet.ogg` | **Ato 2 · Pátio, Semana 2 · Terça, 09:05.** Mais familiar se conversaram bem no Ato 1, ou apenas educada se foi breve. *(Texto dinâmico)* | Cumprimenta na segunda semana e comenta que você já não dobra o corredor errado / pergunta se achou as salas e como está sobrevivendo ao tempo de Westbridge. |
| `a2_03_ethan_intro.ogg` | **Ato 2 · Pátio, Semana 2 · Terça, 09:07.** Provocação amigável de quem já conhece o Ethan faz tempo. | Apresenta o Ethan (do Year 13) e entrega que ele tenta convencê-la desde as oito e meia de que dá pra escrever a inscrição da faculdade em uma tarde só. |
| `a2_04c_quiet.ogg` | **Ato 2 · Pátio, Semana 2 · Terça, 09:10** *(se você ficou em silêncio)*. Prática, encerrando o papo para ir à aula. | Diz pro Ethan mostrar quando finalmente abrir o site e chama para irem entrando antes que fechem a porta do bloco B. |

---

## 4. Ethan Parker (`ethan`)

| ID do arquivo | Contexto / Tom de voz | Resumo da fala |
|---|---|---|
| `a2_04_ethan_choice.ogg` | **Ato 2 · Pátio, Semana 2 · Terça, 09:08.** Descontraído, falante, disfarçando preocupação com piada. | Cumprimenta, brinca que a Olivia faz planilha até pra escolher sanduíche e diz que todo mundo surta com universidade em outubro quando ainda tem tempo de sobra. |
| `a2_04a_joke.ogg` | **Ato 2 · Pátio, Semana 2 · Terça, 09:10** *(se entrou na brincadeira)*. Animado, rindo aliviado por achar cúmplice. | Diz que finalmente alguém entendeu o método dele e brinca com a Olivia que vai colocar a frase na primeira linha do formulário só pra testar a banca. |
| `a2_04b_press.ogg` | **Ato 2 · Pátio, Semana 2 · Terça, 09:10** *(se você o pressionou)*. Pego de surpresa, levemente defensivo tentando manter a pose. | Rebate perguntando se você chegou agora e já está do lado dela; diz que tem três ideias na cabeça, só não faz discurso antes da aula, e puxa para entrar antes do sinal. |

---

## 5. Maya Collins (`maya`)

| ID do arquivo | Contexto / Tom de voz | Resumo da fala |
|---|---|---|
| `a2_07_maya_choice.ogg` | **Ato 2 · High Street (Corner Coffee), Semana 2 · Terça, 15:48.** Fechada, cortante, zero paciência pra papo furado debaixo do toldo. | Corta antes de você puxar assunto: avisa que se for perguntar o que ela está desenhando, nem comece — a porta do café está logo ali. |
| `a2_07a_maya_direct.ogg` | **Ato 2 · High Street, Semana 2 · Terça, 15:50** *(se respondeu direto sem rodeio)*. Ainda seca, mas baixando um milímetro a guarda. | Responde que o café filtrado é decente (e o cappuccino sai aguado depois das três), se apresenta como Maya e agradece por não fingir interesse no caderno dela. |
| `a2_07b_maya_respect.ogg` | **Ato 2 · High Street, Semana 2 · Terça, 15:50** *(se respeitou o espaço)*. Mínima, neutra, voltando ao caderno. | Solta um "É. Boa sorte com a mesa lá dentro." |

---

## 6. Protagonista / Você (`protagonist`)

> **Nota para quem gravar:** as falas do Protagonista são pensamentos/monólogo em primeira pessoa, em tom baixo e natural. Algumas têm pequenas variações de gênero (`perdida/perdido`, `sozinha/sozinho`) ou lembrança de minigames — grave a variação principal que combina com a sua leitura.

| ID do arquivo | Contexto / Tom de voz | Resumo da fala |
|---|---|---|
| `a1_02_living_room_explore.ogg` | **Ato 1 · Sala, 07:45.** Sonolento, íntimo, observando a casa nova. | Acorda antes do alarme estranhando a luz cinzenta da sala; comenta que o pai saiu para comprar pão e adaptadores enquanto ouve louça na cozinha. |
| `a1_09_westbridge_walk.ogg` | **Ato 1 · High Street, 08:44.** Sensorial, andando no frio úmido da manhã. *(Varia se fez chá/torrada)* | Descreve o cheiro de pedra molhada, café moído e lã úmida na High Street sob a garoa, com folhas de plátano no meio-fio. |
| `a1_10_westbridge_observe.ogg` | **Ato 1 · High Street, 08:52.** Reflexivo, deslocado, calmo. | Pensa em como cidades pequenas não olham torto nem abrem espaço, e tenta não pisar no lugar errado antes da esquina do college. |
| `a1_11b_college_gate_pause.ogg` | **Ato 1 · Portão do College, 09:10.** Tensão contida por dois segundos antes de entrar. | Para junto ao portão de ferro ouvindo passos e correntes de bicicleta, segura firme a alça da mochila sabendo que ali dentro ninguém ainda sabe quem você era. |
| `a1_15_evening_window.ogg` | **Ato 1 · Sala à noite, 21:18.** Exausto, baixo, introspectivo no fim do dia. | Ouve a chuva na janela, o baixo abafado da música da irmã no teto e o casaco do pai pingando; encara brevemente o próprio reflexo no vidro escuro antes de ir para o corredor. |
| `a2_04d_courtyard_breath.ogg` | **Ato 2 · Pátio, Semana 2 · Terça, 09:14.** Cansado, precisando de um minuto longe de todo mundo. | Deixa os grupos entrarem no bloco B, senta um minuto no banco molhado com as mãos nos bolsos ouvindo o vento nas folhas antes de entrar atrasado(a) na sala. |
| `a2_09_evening_rain_edge.ogg` | **Ato 2 · Sala à noite, Semana 2 · Terça, 22:05.** Quietude pesada de fim de noite, fazendo balanço do dia. *(Texto dinâmico)* | Ouve o silêncio da casa e a geladeira zumbindo, repassa como falou com Ethan e Maya durante o dia e nota o reflexo na janela demorar meio segundo a mais ao apagar o abajur. |

---

## 7. Voz Interior (`aura`)

> **Atenção ao tom:** a Voz Interior **não é um vilão de fantasia**. Ela soa como a **própria voz da cabeça do protagonista nos piores momentos** — íntima, rápida, ácida, cruel e muito próxima do ouvido. **Grave seco e sem efeitos** (o jogo aplica o filtro de cabeça automaticamente). *(Obs.: estes nós mudam de texto conforme a escolha anterior — o ideal é gravar uma leitura fluida que capture o ataque da cena, ou combinar com o criador qual rota priorizar.)*

| ID do arquivo | Contexto / Tom de voz | Resumo da fala |
|---|---|---|
| `a1_05_aura_remark.ogg` | **Ato 1 · Sala, 08:05.** Ácida, debochada, logo após falar com a mãe. *(3 variações conforme escolha)* | Desqualifica qualquer atitude tomada com a mãe: chama de desculpa esfarrapada, de papelão patético por duas caixas, ou de encenação de filho(a) bonzinho(a) pra limpar a própria culpa. |
| `a1_13_aura_remark.ogg` | **Ato 1 · Pátio, 09:14.** Cruel, seca, rindo da sua tentativa social com a Olivia. *(3 variações)* | Ataca o contato com a Olivia: diz que parecia um robô travado, ou desesperado(a) vomitando história triste de mudança, ou forçando ironia idiota sobre o tempo. |
| `a1_16_ep1_aura_finale.ogg` | **Ato 1 · Sala no escuro, 21:20.** Fria, implacável, encerramento do Ato 1. *(3 variações)* | Fecha o primeiro dia dizendo que mudar de cidade não apaga quem você é — Westbridge tem o mesmo chão frio e você trouxe a mesma cabeça na mala. |
| `a2_04_aura_remark.ogg` | **Ato 2 · Pátio, Semana 2 · Terça, 09:11.** Rápida, venenosa, logo após Ethan e Olivia irem pra aula. *(3 variações)* | Aponta que você ficou feito um poste transparente, ou bancou o(a) chato(a) dando lição de moral no garoto, ou forçou piadinha sem graça enquanto eles vão rir pelas costas. |
| `a2_07_aura_remark.ogg` | **Ato 2 · High Street, Semana 2 · Terça, 15:51.** Cortante, humilhante, debaixo da chuva após falar com Maya. *(2 variações)* | Ataca o encontro com a Maya: ou covarde por sair abanando o rabo após levar um fora, ou patético(a) tentando parecer durão(ona) quando está implorando aceitação. |
| `a2_10_ep2_aura_finale.ogg` | **Ato 2 · Sala no escuro, 22:08.** Sussurro firme e definitivo no fim do Ato 2. *(Texto dinâmico)* | Resume os encontros com Ethan, Olivia e Maya para cravar que ninguém em Westbridge está abrindo espaço — só estão te tolerando até enjoarem da sua cara. |

---

## 8. Bônus Opcional: Narrador / Cenas de Passagem (`narrator`)

Se quiserem dublar também as descrições de cena e os cortes *"Enquanto isso"* (quando o protagonista não está presente), os IDs são:

| ID do arquivo | Contexto / Cena | Resumo da fala |
|---|---|---|
| `a1_01_morning_intro.ogg` | Ato 1 · Abertura na sala (07:42) | Chuva miúda na janela de guilhotina, cheiro de papelão úmido e chá, caixas da mudança no tapete. |
| `a1_05d_living_room_pause.ogg` | Ato 1 · Pausa na sala (08:08) | Casa suspensa por segundos; chaleira desliga com estalo seco e uma faixa de luz pálida toca o assoalho. |
| `a1_11_college_arrival.ogg` | Ato 1 · Chegada ao pátio (09:08) | Pátio de tijolos vermelhos, bicicletários molhados, grupos conversando e uma garota protegendo o caderno sob a marquise. |
| `a1_14_offscreen_home.ogg` | Ato 1 · *Enquanto isso* em casa (14:30) | Cena paralela entre Mãe e Irmã na sala à tarde comentando sobre o corredor, as caixas e o carregador. *(Texto dinâmico)* |
| `a2_01_week2_morning.ogg` | Ato 2 · Manhã da semana 2 (08:12) | Segunda semana em Westbridge; caixas reduzidas na sala e irmã amarrando o tênis perto da porta. |
| `a2_01c_morning_coffee_smell.ogg` | Ato 2 · Saída de casa (08:16) | Cheiro de café no corredor, chave girando duas vezes na fechadura e o ar úmido da terça-feira na rua. |
| `a2_02_college_yard.ogg` | Ato 2 · Pátio na semana 2 (09:04) | Pátio já familiar sob garoa; Olivia fecha o zíper da jaqueta conversando com um garoto alto no corrimão. |
| `a2_05_high_street_afternoon.ogg` | Ato 2 · Tarde na High Street (15:40) | Chuva aperta no asfalto espelhado; sob o toldo verde do Corner Coffee, uma garota risca um caderno gasto no joelho. |
| `a2_06_maya_encounter.ogg` | Ato 2 · Aproximação do café (15:48) | Maya fecha o caderno só pela metade com o lápis preso dentro; crachá do college no bolso, claramente sem buscar companhia. |
| `a2_08_offscreen_college.ogg` | Ato 2 · *Enquanto isso* no pátio (16:15) | Cena paralela entre Ethan e Olivia depois da aula sobre o medo dele de escolher faculdade e sair de Westbridge. *(Texto dinâmico)* |
