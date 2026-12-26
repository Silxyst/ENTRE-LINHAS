# Guia de Dublagem para Amigos via Discord — ENTRE LINHAS

Guia simples para convidar amigos (mesmo quem **nunca dublou nada na vida**) para gravar vozes reais pelo celular ou PC e mandar direto pelo **Discord**.

---

## 1. Mensagem pronta para copiar e mandar pra sua amiga no Discord

> Oi! Tô fazendo um jogo indie de história (*Entre Linhas*) e queria muito testar sua voz numa personagem!
> Não precisa saber dublar nem ter microfone profissional — pode gravar pelo próprio celular ou fone do PC mesmo, falando normal como se estivesse conversando comigo.
>
> **Dicas rapidinhas pra ficar com som de estúdio mesmo no celular:**
> 1. Grava num quarto fechado (se puder, perto de uma cama, cortina ou guarda-roupa aberto — isso tira o eco da parede).
> 2. Deixa o celular/microfone a uns **15 cm da boca** (um palmo, um pouco de lado, pra não estourar o vento do "P" e do "B").
> 3. **Respira 1 segundo em silêncio antes** de começar a falar e **1 segundo depois** de terminar.
> 4. **Não precisa "atuar exagerado" nem fazer voz de rádio!** O jogo é super realista e calmo — fala natural, no seu ritmo, como se fosse uma conversa de verdade.
> 5. Se errar ou travar, tá 100% de boa: pode mandar 2 ou 3 tentativas seguidas no mesmo áudio ou em áudios separados e eu escolho a melhor!
>
> **Como mandar pelo Discord:**
> - Pode gravar no gravador de voz do celular e mandar o arquivo aqui no chat (`.m4a`, `.mp3`, `.ogg`, `.wav`), **OU** mandar direto como **mensagem de voz do Discord** mesmo!
> - Só me diz qual número/fala você está gravando (ex.: *"Fala 1 da Olivia"*).

---

## 2. Pacote Inicial Recomendado para Começar: **OLIVIA** (4 falas curtas)

A **Olivia** é perfeita para quem nunca dublou: tem 17 anos, fala calmo, natural, levemente irônica, sem grito e sem drama exagerado.

### Fala 1 — `a1_12_olivia_meet`
- **Clima:** Você está no pátio da escola num dia frio de garoa, vê alguém perdido procurando a secretaria e dá a dica de boa, com um humor seco bem leve.
- **Texto:**
  > *"Se estiver procurando a secretaria do Year 12, é no corredor da esquerda... A placa caiu semana passada e ninguém teve muita pressa de pendurar de novo."*

### Fala 2 — `a1_13a_olivia_honest`
- **Clima:** Meio sorriso discreto, simpática sem forçar.
- **Texto:**
  > *"Dava pra notar pela pasta dobrada em três... Sou a Olivia. Se a fila da secretaria tiver grande, o aquecedor do canto na cantina é o único lugar que presta em dia de chuva."*

### Fala 3 — `a1_13b_olivia_brief`
- **Clima:** Curta, educada, já virando para ir embora porque o sinal está tocando.
- **Texto:**
  > *"Segunda porta depois da escada... Sou a Olivia, se precisar depois. O sinal já tá batendo."*

### Fala 4 — `a1_13c_olivia_weather`
- **Clima:** Levemente irônica, comentando o clima cinzento da cidade.
- **Texto:**
  > *"Provisório define bem outubro em Westbridge... Sou a Olivia. Secretaria ali pela esquerda, e não espere muito do chá da máquina."*

---

## 3. Outras Personagens Femininas da Parte 1 (se ela curtir e quiser fazer mais)

### **IRMÃ** (13 anos — mal-humorada de manhã, rápida, meio implicante mas se importa)
- **`a1_06_sister_entrance`:** *"Alguém viu a caixa preta? Tinha meu carregador lá dentro... Ninguém pediu pra vir pra cá e ainda somem com as minhas coisas."*
- **`a1_07_sister_choice`:** *"Fácil pra você, né... Vai entrar numa turma cheia de gente nova. Eu tô indo pro meio do semestre com todo mundo já olhando torto."*
- **`a1_08a_sister_share`:** *"Tá, vai... Mas se você queimar a torrada igual da última vez, eu não como. Vamos logo pra cozinha antes que acabe o pão."*
- **`a1_08b_sister_space`:** *"É a preta com fita azul na tampa... Eu mesma procuro daqui a pouco, não precisa ficar em cima."*

### **MÃE** (40 anos — cansada da mudança, voz quente, carinhosa e prática)
- **`a1_03_mother_entrance`:** *"Bom dia, meu bem... Dormiu alguma coisa com esse vento? Seu pai passou na ferragem da esquina antes de ir pro escritório... e eu ainda preciso responder dois e-mails do hospital antes das nove."*
- **`a1_04_mother_choice`:** *"Você não precisa chegar no college antes das nove e meia hoje, é só a recepção dos novatos... Quer me ajudar a tirar pelo menos duas dessas caixas do corredor antes de sair, ou prefere ir com calma?"*
- **`a1_05a_mother_help`:** *"Tem razão. Se deixar pro fim da semana, a gente começa a desviar disso como se fosse parede... Pronto, já dá pra passar até a estante. Vai comer alguma coisa antes da chuva apertar."*
- **`a1_05b_mother_space`:** *"Tudo bem, eu me viro por aqui. Não quero transformar seu primeiro dia numa faxina... Só pega o guarda-chuva perto da porta, porque essa garoa não vai parar."*
- **`a1_05c_mother_care`:** *"Fiz três listas ontem e rasguei duas... Só tô tentando não parecer perdida na equipe nova do hospital. Obrigada por perguntar... você sempre repara nisso antes de todo mundo."*

*(Mais falas das Partes 2 e 3 — incluindo Maya, Chloe e continuação da Olivia — estão listadas em `docs/21-ROTEIRO-DUBLAGEM.md`.)*

---

## 4. Como colocar no jogo o áudio que ela mandar no Discord

1. Baixe o áudio que ela enviou no Discord (clicando com botão direito → **Salvar áudio** ou baixando o anexo).
   - Mensagens de voz do Discord vêm em `.ogg` (Opus), e gravações de celular vêm em `.m4a`, `.mp3` ou `.wav`.
2. Rode o importador automático no terminal da pasta do projeto:
   ```powershell
   python web\scripts\import_discord_voice.py "C:\caminho\do\audio.ogg" a1_12_olivia_meet
   ```
   - O script **substitui automaticamente** a voz de IA daquela fala pela voz real dela, normaliza o volume (se o `ffmpeg` estiver instalado) ou copia direto no formato suportado pelo navegador (`.ogg`, `.mp3`, `.wav`).
3. Recompile para testar no navegador:
   ```powershell
   Set-Location web; npm run build
   ```
4. Recarregue `http://127.0.0.1:4173/` e a voz real da sua amiga já vai tocar direto no jogo!
