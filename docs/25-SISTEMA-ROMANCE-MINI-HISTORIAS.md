# 25 — Sistema de Romance, Mini-Histórias & Impacto nos Finais

> Em **ENTRE LINHAS**, o jogador pode **namorar de verdade** um dos 4 colegas do *Westbridge Sixth Form College* (**Olivia**, **Maya**, **Ethan** ou **Lucas**) — sempre com desenvolvimento humano, lento e crível, sem barras numéricas de "coraçãozinho". Cada romance tem sua **mini-história própria** e altera diretamente **diálogos da história principal, mensagens no celular, ataques da Voz Interior e os Finais do jogo**.

---

## 1. Estágios do Relacionamento (`GameState.romance`)

| Estágio | Significado | Como acontece |
|---|---|---|
| `none` | Conhecido / colega | Contato inicial padrão. |
| `spark` | Faísca | Escolhas honestas e atentas nos **Caps 1–2**. |
| `close` | Proximidade real | Dividir vulnerabilidade nos **Caps 3–4** e resistir à sabotagem da Voz Interior. |
| `dating` | **Namorando** | Aceitar o passo a dois na **Mini-História de Encontro (Cap 4+)** — exclusivo para 1 parceiro ativo (`activePartner`). |
| `broken` | Vínculo sabotado | Ceder à Voz Interior no ápice emocional e afastar a pessoa de forma fria. |

---

## 2. As 4 Mini-Histórias de Romance (Caps 1 → 25)

### 1. **Olivia Bennett** — *"O Fone Dividido na Chuva"*
- **Início (Caps 1–4):** Da primeira dica no pátio até dividir um lado do fone sob o toldo do *Corner Coffee* e caminhar pela High Street sem pressa.
- **Conflito Central (Caps 6–15):** Olivia odeia sentir que está sendo deixada do lado de fora; quando o protagonista começa a ter lapsos de memória e se fecha, ela tenta segurar firme, mas cobra verdade crua.
- **Impacto na História & Finais:** Se estiverem namorando, Olivia aparece na casa/corredor nos momentos de ruptura do Ato IV e é a principal âncora no **Final Âncora (Integração + Namoro)**.

### 2. **Maya Collins** — *"As Fachadas que Ninguém Olha"*
- **Início (Caps 2–4):** Da grosseria defensiva na porta do café até deslizar o caderno de desenho aberto para você tocar na página — e te convidar pra ficar na mesa do fundo até a chuva diminuir.
- **Conflito Central (Caps 6–15):** Duas pessoas acostumadas a se protegerem sozinhas; a Voz Interior sussurra que ela vai cansar e sumir assim que você abaixar a guarda.
- **Impacto na História & Finais:** Desbloqueia desenhos exclusivos no caderno/galeria, cenas noturnas na High Street e um final de **Namoro em Construção** baseado em honestidade sem máscaras.

### 3. **Ethan Parker** — *"Depois da Piada"*
- **Início (Caps 2–4):** Do envelope da UCAS caído no corredor até fugir do barulho de casa num sábado chuvoso e admitir que só consegue tirar a armadura do humor perto de você.
- **Conflito Central (Caps 6–15):** A pressão de sair de Westbridge para a universidade vs. o medo de perder o único lugar onde se sente ouvido; a Voz Interior usa o medo de abandono para provocar brigas.
- **Impacto na História & Finais:** Muda a dinâmica com a Olivia e a decisão da faculdade no Ato III/IV, alterando diretamente o epílogo no **Final Âncora** ou **Mala Pronta**.

### 4. **Lucas Reed** — *"O Silêncio que Não Pesa"*
- **Início (Caps 3–4):** Da defesa no trabalho em grupo contra o Noah e o banco no Riverside Park até voltar ao rio num sábado à tarde onde o silêncio finalmente não machuca.
- **Conflito Central (Caps 6–15):** Lucas respeita espaço até demais — quando o terror psicológico piora, ele recua por medo de invadir, exigindo que o protagonista cruze a ponte para não deixá-lo escapar.
- **Impacto na História & Finais:** Altera o arco do grupo escolar com Noah, desbloqueia cenas extras no Riverside Park e muda a sequência de confronto no Ato V.

---

## 3. Como o Romance Muda a História Principal e o Terror Psicológico

1. **Ciúme e Sabotagem da Voz Interior:** quando `activePartner` vira `'dating'`, o Lado Negativo passa a atacar diretamente o namoro (*"quanto tempo até ela/ele descobrir o que você faz no escuro?"*), elevando a tensão emocional dos minigames de garganta/respiração.
2. **Celular Vivo (`Mensagens`):** a pessoa com quem você namora manda mensagens reais de cuidado, checagem e boa noite — contrastando diretamente com os **Rascunhos Fantasmas** que surgem de madrugada.
3. **Múltiplos Finais (Cap 25):** o parceiro ativo define a cena climática do Ato V e destrava epílogos específicos no **Final 1 (Âncora + Namoro)**, além de variações dolorosas caso o jogador deixe o Lado Negativo quebrar o namoro no Ato IV.
