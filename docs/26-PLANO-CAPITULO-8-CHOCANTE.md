# 26 — Planejamento do Capítulo 8: "A Porta Aberta" (Versão Longa — 5 Blocos / 32–36 Nós)

> **Ato II — O Ruído Sob a Pele (Clímax Emocional e Psicológico — Capítulo Maratona)**
> Planejado para ser **o capítulo mais longo, chocante e emocionante** de *ENTRE LINHAS* até aqui: **32 a 36 nós conectados**, **5 blocos completos** atravessando da meia-noite (`00:01`) até o entardecer de quinta-feira (`17:20`), **3 explorações jogáveis**, **nova mecânica de interface sabotada** e consequências permanentes para a família, o namoro e os **5 Finais**.
> *(Respeitando integralmente o cânone: zero jumpscare barato, zero menção visível à palavra "Aura", zero incentivo ou romantização de autolesão/suicídio.)*

---

## 1. Os 3 Choques Centrais do Capítulo 8

1. **Choque 1 (`00:01`) — A pessoa do outro lado da porta era você:**
   - Se fechou aliança com sua **Irmã** no Cap 7 (`a7_admitiu_irma`), ela está tremendo no corredor revelando que **foi você quem bateu na porta dela às `23:55`** falando *"o corredor tá fechando"* antes de voltar correndo pro quarto sem lembrar.
   - Se negou a irmã (`a7_negou_irma`), você encontra a **porta da frente da casa destrancada e entreaberta para a chuva** com suas **botas molhadas de lama** no capacho.
2. **Choque 2 (`00:16–01:25`) — Catarse Emocional Dupla (Família + Namoro na Madrugada):**
   - **Família:** sua **Mãe** desmorona a armadura forte pela 1ª vez na sala, confessando o medo de ter destruído a paz dos filhos com a mudança — e o **Pai** desce logo depois, transformando o silêncio da casa num confronto honesto.
   - **Romance/Vínculo:** quem você está namorando ou manteve perto (**Olivia / Maya / Ethan / Lucas**) atravessa a chuva de madrugada depois de receber uma mensagem incompleta sua das `23:57` que você não lembra de ter enviado — ou, se você afastou a pessoa no Cap 7, o celular mostra apenas `"Visto há 2h"` enquanto você caminha sozinho pela High Street deserta.
3. **Choque 3 (`04:02`) — A Revelação Real do Horário `04:02` + A Interface Traidora:**
   - Você atravessa o relógio das **`04:02` acordado** e descobre o significado real do horário que assombra o celular, o gravador e o mural: **o minuto exato em que o trem/carro saiu da cidade antiga na madrugada da mudança**, quando você sentiu que deixou metade de si mesmo para trás.

---

## 2. Nova Mecânica Exclusiva: **"A Escolha Sabotada"**

- No ápice emocional com a **Mãe** (Bloco 2) e com o(a) **Namorado(a)** (Bloco 3), ao passar o mouse ou tocar na opção honesta, **a Voz Interior apaga o texto letra por letra na sua frente** e reescreve com uma frase cruel de afastamento (`playMemoryGlitch()`).
- O jogador precisa **segurar/insistir no botão** (*"Segure para recuperar sua voz"*) sob `.is-psych-dread` para rasgar a frase falsa e forçar a frase verdadeira a aparecer de volta antes de confirmar.

---

## 3. Estrutura Longa em 5 Blocos (~32–36 Nós)

### Bloco 1 — `00:01 a 00:15` · *"O Que Estava Do Outro Lado"* (6 nós + Exploração 1)
- `a8_01_open_the_door`: gira a maçaneta no quarto escuro após os dois toques do Cap 7.
- `a8_02a_sister_hallway` *(se `a7_admitiu_irma`)* / `a8_02b_front_door_open` *(se `a7_negou_irma`)*.
- `a8_03_living_room_dark_explore` (**Exploração 1 — Sala no escuro**): 3 hotspots tensos (`botas_molhadas`, `quadro_no_escuro`, `caixa_documentos_0402` — primeira pista física do horário `04:02`!).
- `a8_04_hallway_steps_down`: luz da cozinha acende de repente; alguém desceu a escada.

### Bloco 2 — `00:16 a 00:40` · *"Quando a Armadura Cai"* (7 nós + Escolha Sabotada #1)
- `a8_05_mother_breaks`: a Mãe vê você pálido(a) na sala e deixa a fachada forte desmoronar pela primeira vez.
- `a8_06_father_joins`: o Pai desce ouvindo a conversa; tensão e amor real entre os três (e a Irmã na escada, se aliada).
- `a8_07_family_sabotaged_choice`: **Nova Mecânica "A Escolha Sabotada"** — segurar para confessar os apagões/lapsos para a família vs. ceder à frase cruel da Voz Interior.
- `a8_08a_family_embrace` / `a8_08b_family_fracture`: consequência profunda (abraço que muda o clima da casa inteira vs. silêncio gelado que parte o coração da Mãe).
- `a8_09_phone_buzz_midnight`: o celular vibra sem parar no bolso — você vê a mensagem enviada às `23:57` que não lembra de ter escrito.

### Bloco 3 — `00:42 a 01:30` · *"Na Chuva Por Você"* (7 nós + Exploração 2 + Escolha Sabotada #2)
- `a8_10_midnight_street_explore` (**Exploração 2 — High Street deserta às 00:48**): chuva fina, postes amarelos, 2 hotspots (`vitrine_madrugada` com reflexo atrasado e `ponto_onibus_vazio`).
- `a8_11a_partner_in_rain` *(se `romance_namorando` ou `a7_abriu_parque`)*: cena longa, íntima e de nó na garganta com **Olivia / Maya / Ethan / Lucas** que veio até a rua sob a chuva por você!
- `a8_11b_alone_in_rain` *(se `a7_afastou_parque`)*: ninguém aparece; apenas `"Visto há 2h"` na tela do celular sob a chuva fria.
- `a8_12_partner_sabotaged_choice`: segunda tentativa feroz da Voz Interior de sabotar o namoro/vínculo + promessa real sob a chuva (`a8_13a_anchor_vow` / `a8_13b_rain_distance`).

### Bloco 4 — `03:55 a 05:15` · *"O Minuto 04:02"* (6 nós + Vigília Jogável)
- `a8_14_bedroom_vigil`: de volta ao quarto, você decide atravessar `04:02` acordado.
- `a8_15_alarm_0402_triggers`: às `04:02` exatas, o alarme do celular toca sozinho, o som da casa seca (`playPsychologicalDread(0.95)`) e você abre o bilhete antigo no caderno.
- `a8_16_truth_of_0402`: **A Revelação Emocional** — a memória da madrugada em que deixaram a cidade antiga às `04:02`, conectando todos os lapsos, o corredor e o medo de desaparecer.
- `a8_17_first_light_breath`: amanhecer cinzento; pela primeira vez o relógio marca `04:03` com você ainda inteiro no quarto.

### Bloco 5 — `09:10 a 17:20` · *"O Dia Depois da Noite Longa"* (7 nós + Exploração 3 + Fechamento)
- `a8_18_thursday_college_explore` (**Exploração 3 — Corredor do College na quinta**): cansaço físico real, 2 hotspots (`armario_aberto_cap8`, `mural_limpo_cap8` — os rabiscos `"04:02"` sumiram como se nunca tivessem existido!).
- `a8_19_chloe_noah_check`: Chloe e Noah reagem ao seu estado visível (consequência direta dos Caps 6 e 7).
- `a8_20_park_dusk_aftermath`: fim de tarde no **Riverside Park** com seu(sua) Namorado(a)/Amigo(a) (ou sozinho diante da ponte) — balanço emocional da noite que mudou tudo.
- `a8_21_act8_aura_finale` (`isEndOfAct8: true`): o monólogo mais intenso da Voz Interior até agora, reagindo à família, ao namoro e à descoberta de `04:02` — preparando o terreno para os **Capítulos 9 e 10 (Clímax do Ato II)**.

---

## 4. Extras Técnicos Previstos para o Capítulo 8
- **Mecânica "Escolha Sabotada"** em `types.ts` + `main.ts` + `styles.css` (apagamento letra por letra + segurar para recuperar a frase).
- **Novo cue musical em `audio.ts`:** `playEmotionalCatharsis()` (piano de feltro lento e profundo para a cena da Mãe e do reencontro na chuva).
- **Celular (`phoneWidget.ts`):** mensagem não-lembrada das `23:57` em **Mensagens**, revelação `04:02` em **Notas** e áudio **`Voz_no_Corredor_23h55.m4a`** no **Gravador**.
