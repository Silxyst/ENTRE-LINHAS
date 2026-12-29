# Relatório de Playtest Completo — ENTRE LINHAS (Capítulos 1 a 25)

**Data da auditoria:** 2026-12-29  
**Escopo:** Versão Web (`c:\Users\fabya\Desktop\ENTRE-LINHAS\web`) — Grafo narrativo completo (Caps. 1–25), 6 finais, 13 minigames, 41 cutscenes, 18 cenários, 12 personagens (incluindo Leo), sistema de romance/ciúmes/traição/perdão, Escolhas Sabotadas, interferências da Voz Interior e os 9 aplicativos do celular diegético.

---

## 1. Resumo de Cobertura e Saúde Geral

| Eixo Auditado | Resultado | Detalhes |
| :--- | :---: | :--- |
| **Compilação & Build** | **PASSOU** | `tsc --noEmit` (0 erros) e `npm run build` (`vite build`, 31 módulos em 1,00s) sem falhas. |
| **Grafo Narrativo (Caps. 1–25)** | **PASSOU** | **525 nós** totais (`act1.ts` a `act24_25.ts`). **0** IDs duplicados, **0** links quebrados (`nextNodeId` / `choices`), **0** dead-ends, **0** nós inalcançáveis a partir de `START_NODE_ID`, **0** nós com 0 escolhas visíveis por `condition`. |
| **Transições de Capítulos (1–25)** | **PASSOU** | Todos os 25 capítulos possuem início válido e nó final (`isEndOfAct1..7` / `endOfChapter: 8..24` / `endingId` no Cap. 25) conectado ao capítulo seguinte. |
| **6 Finais Desbloqueáveis** | **PASSOU (c/ ressalva de balanço)** | Em simulação Monte Carlo (2.000 runs Cap. 1 → Cap. 25) + rotas dirigidas, **todos os 6 finais** são alcançáveis: `vidro_fechado` (772), `ancora` (526), `eco_compartilhado` (345), `cinzas_no_bolso` (275), `mala_pronta` (72), `corredor_sem_fim` (10). |
| **13 Minigames (11 + 2 Voz)** | **PARCIAL (2 bugs)** | Todos os 11 minigames de `minigames.ts` (incluindo os 4 novos: `clock_0402`, `delete_messages`, `unpack_memories`, `frame_wall`) e os 2 desafios de `auraMinigames.ts` (`breathe`, `wires`) disparam em nós alcançáveis, mas **`delete_messages`** e **`frame_wall`** têm falhas de gatilho/continuidade (ver P0.4 e P1.2). |
| **41 Cutscenes** | **PASSOU** | Todas as 41 cutscenes de `cutscenes.ts` estão ligadas em `main.ts`, com `from`/`to` válidos. |
| **18 Cenários (`bg_*.png`)** | **PASSOU** | Todos os 18 arquivos referenciados nos 525 nós existem em `web/public/art/` e têm perfil em `World2D` + entrada na Galeria. |
| **12 Personagens & Sprites** | **PARCIAL (2 bugs)** | Sprites existem em `web/public/art/`, porém **`leo` falha no palco 2D** (`isNpcId`), **`a10_03c2_library_olivia_past` troca o sprite da Olivia**, e **~20 nós de continuação** nos Caps. 9–25 escondem o sprite do parceiro no meio da conversa. |
| **24 Nós com Hotspots** | **PARCIAL (1 P0)** | 23 de 24 nós estão corretamente em `EXPLORATION_NODES` e `INTERACTABLE_WORLD_COORDS`, mas **`a25_01_dawn_crossroads` ficou de fora de `EXPLORATION_NODES`** (ver P0.2). |
| **3 Escolhas Sabotadas & 14 Interferências** | **PASSOU** | Todas as `sabotagedChoice` (`a8_07_family_sabotaged_choice`, `a8_12_partner_sabotaged_choice`, `a15_07_fracture_choice`) e todas as 14 `auraInterference` apontam para IDs de escolha válidos. |
| **Celular Diegético (9 Apps)** | **PARCIAL (lacunas)** | Todos os 9 apps (`Mensagens`, `Contatos`, `Notas`, `Gravador`, `Relógio`, `Clima`, `Fones`, `Galeria`, `Mapa`) renderizam e respondem bem, mas `Notas`, `Mapa`, `Galeria` e `Contatos` ficam desatualizados nos Atos III–V e há bugs pontuais de gênero/semana (ver P1.5). |

---

## 2. P0 — Bugs Críticos (Quebram Gameplay, Sprite ou Memória Narrativa)

### P0.1 — Sprite do Leo não aparece no palco 2D durante o flashback de 04:02 (Cap. 8)
- **Arquivo e linhas:** `web/src/main.ts#L1270-L1282`
- **Nós afetados:** `a8_15b_flashback_old_city_street` e `a8_15c_flashback_station_leo` (`web/src/story/act8.ts`)
- **Problema:** `world2d.ts` já declara `'leo'` em `NpcId`, `NPC_SPRITE_PATHS` (`./art/pixel_leo.png`) e `NPC_HEIGHT_PCTS`, e o arquivo `web/public/art/pixel_leo.png` existe. Porém, a função `isNpcId(id: CharacterId)` em `main.ts` lista apenas 9 NPCs (`mother`, `sister`, `olivia`, `ethan`, `maya`, `father`, `noah`, `lucas`, `chloe`) e **omite `'leo'`**.
- **Impacto:** Nos dois nós centrais do flashback da madrugada das 04:02, `rightChar: { id: 'leo' }` é ignorado por `buildNpcSpecsForNode`, deixando a rua antiga e a estação de trem vazias do amigo que o protagonista deixou para trás.
- **Correção:** Adicionar `id === 'leo'` ao `return` de `isNpcId` em `web/src/main.ts`.

### P0.2 — Exploração do Cap. 25 (`a25_01_dawn_crossroads`) inacessível
- **Arquivos e linhas:** `web/src/story/act24_25.ts#L604-L629` e `web/src/main.ts#L251-L436`
- **Nó afetado:** `a25_01_dawn_crossroads`
- **Problema:** O nó define `hotspots: DAWN_CROSSROADS_HOTSPOTS` (`janela_manha_cap25`, `caderno_escrivaninha_cap25`, `macaneta_quarto_cap25`), o texto do protagonista diz explicitamente *"Antes de girar a maçaneta pela última vez, olho uma vez mais ao redor do quarto — para a janela lavada, para a mesa e para o espaço silencioso antes do corredor"*, e `INTERACTABLE_WORLD_COORDS` já possui as coordenadas dos três itens (`main.ts#L251-L253`). Contudo, `a25_01_dawn_crossroads` **não foi adicionado a `EXPLORATION_NODES`** (nem possui `exit_a25_bedroom` em `INTERACTABLE_WORLD_COORDS`).
- **Impacto:** Ao iniciar o capítulo final, o modo de exploração 2D nunca ativa e os 3 hotspots de fechamento do quarto são completamente ignorados.
- **Correção:** Registrar `a25_01_dawn_crossroads` em `EXPLORATION_NODES` (com `hotspots: ACT24_25_NODES.a25_01_dawn_crossroads?.hotspots ?? []` e saída `exit_a25_bedroom` em `INTERACTABLE_WORLD_COORDS`).

### P0.3 — Substituição cega de `'olivia'` por `activePartner` corrompe cena fixa da Olivia no Cap. 10
- **Arquivos e linhas:** `web/src/main.ts#L1619-L1628` e `web/src/story/act9_10.ts#L861-L872`
- **Nó afetado:** `a10_03c2_library_olivia_past`
- **Problema:** Para suportar nós que usaram `rightChar: { id: 'olivia' }` como placeholder, `buildNpcSpecsForNode` em `main.ts` substitui **qualquer** NPC `'olivia'` pelo `activePartner` em nós `a8_*` a `a25_*`. Porém, `a10_03c2_library_olivia_past` é uma cena dedicada **à própria Olivia** (`speaker: 'olivia'`, `speakerDisplay: () => 'Olivia'`, texto descrevendo Olivia apertando a caneta).
- **Impacto:** Se o jogador estiver namorando Maya, Ethan ou Lucas, o palco 2D exibe o sprite do parceiro ativo enquanto a caixa de diálogo mostra o retrato e as falas da Olivia.
- **Correção:** Excluir explicitamente `a10_03c2_library_olivia_past` da substituição em `main.ts#L1619` (ou listar apenas os 4 nós placeholder explícitos: `a19_03a2_scar_accounting`, `a19_03b2_loyal_anchor_talk`, `a19_05b2_loyal_promenade_walk`, `a22_05b_partner_extended_talk`).

### P0.4 — Minigame `delete_messages` (Cap. 12) dispara em rota leal quando há ciúme
- **Arquivos e linhas:** `web/src/main.ts#L3221-L3231` e `web/src/story/act11_13.ts#L774-L794`
- **Nó afetado:** `a12_02_living_room_table`
- **Problema:** `main.ts` aciona o minigame `delete_messages` se `gameState.flags['romance_traiu'] || gameState.flags['romance_ciumes_ativo']`. Entretanto, no texto de `a12_02_living_room_table`, o jogo testa apenas `isPlayerBetrayed(state)` (`romance_traiu || romance?.betrayed`). Se o jogador disparou ciúme no Cap. 9 (`romance_ciumes_ativo = true`) mas recusou o beijo e foi fiel no Cap. 11 (`romance_traiu = false`), o minigame força o jogador a apagar/manter mensagens comprometedoras de uma traição que nunca aconteceu, e logo depois a irmã pergunta sobre *"tinta azul no caderno do College"*.
- **Impacto:** Quebra grave de coerência psicológica e de rota para quem ficou leal após um desentendimento no Cap. 9.
- **Correção:** Remover `|| gameState.flags['romance_ciumes_ativo']` da condição de `delete_messages` em `web/src/main.ts#L3223`, mantendo apenas `Boolean(gameState.flags['romance_traiu'] || gameState.romance?.betrayed)`.

### P0.5 — Quatro flags checadas em `act21_23.ts` e `main.ts` nunca são setadas (memória quebrada)
- **`a6_admitiu_chloe` e `a7_honesto_amigos`** (`web/src/story/act21_23.ts#L728`): O Cap. 22 verifica `state.flags.a6_admitiu_chloe || state.flags.a7_honesto_amigos` para definir se o protagonista foi honesto com Chloe e Noah antes. Nenhuma das duas flags existe (`act6.ts` seta `a6_segurou_paranoia` / `a6_explodiu_corredor` e `act7.ts` seta `a7_perguntou_resumo` / `a7_fingiu_lembrar`). Resultado: `honestBackThen` é **sempre `false`**.
- **`a9_silenciou_celular`** (`web/src/story/act21_23.ts#L814`): Na despedida do amigo secundário no Cap. 22, o texto verifica `state.flags.a9_silenciou_celular || state.flags.a9_flerte_secreto`, mas o Cap. 9 seta `a9_escondeu_encontro` (`act9_10.ts#L57`). Quem silenciou o celular sem flertar não recebe o reconhecimento da tensão.
- **`a11_beijo_secreto`** (`web/src/story/act21_23.ts#L810,L848`): Nunca é setada (`act11_13.ts#L66` seta `a11_traiu`). Mitigado hoje porque `romance_traiu` é checado em conjunto no `||`.
- **`a23_deixou_quadro_torto`** (`web/src/main.ts#L4542`): `buildEndingRecapItems` verifica `state.flags.a8_familia_fratura || state.flags.a23_deixou_quadro_torto`, mas `act21_23.ts#L361` seta **`a23_deixou_torto`**. Resultado: se a família não teve fratura no Cap. 8 e o jogador deixou o quadro torto no Cap. 23, o resumo do epílogo cai no ramo neutro.

---

## 3. P1 — Problemas Importantes (Design, Continuidade e UI)

### P1.1 — Olivia sem pontuação própria em `resolveAct4Partner` e roteamento torto de rascunho
- **Arquivos e linhas:** `web/src/story/act4.ts#L7-L23` e `web/src/phoneWidget.ts#L2858-L2881`
- **Problema:**
  1. Em `resolveAct4Partner(state)`, apenas `lucasScore`, `mayaScore` e `ethanScore` são calculados (`olivia` só é escolhida se `maxScore === 0`). Mesmo se o jogador escolher falar de forma honesta/próxima com Olivia nos Caps. 1 e 2 (`olivia_sabe_mudanca`, `olivia_ajuda`), basta ter **qualquer** ponto positivo com Ethan, Maya ou Lucas (como defender Lucas no Cap. 3 ou elogiar o esboço de Maya no Cap. 2) para perder a rota da Olivia automaticamente.
  2. Em `phoneWidget.ts#L2869`, `resolveGhostDraftTarget` replica a fórmula, mas quando `lucasScore === maxScore && maxScore > 0` retorna `{ threadId: 'leo', recipientName: 'Leo' }` em vez de `'lucas'`/`'Lucas'`.

### P1.2 — Redundância e contradição entre o minigame `frame_wall` e a escolha do Cap. 23
- **Arquivos e linhas:** `web/src/main.ts#L3243-L3253`, `web/src/minigames.ts#L5331-L5352`, `web/src/story/act21_23.ts#L338-L368,L1300-L1315`
- **Problema:** Ao entrar em `a23_05_crooked_frame`, o jogo abre o minigame `frame_wall`, no qual o jogador já decide e executa alinhar o quadro (`mg_quadro_alinhado`) ou deixá-lo torto (`mg_quadro_torto`). Porém, nenhuma linha do jogo lê `mg_quadro_alinhado` ou `mg_quadro_torto`. Logo após concluir o minigame, o texto de `a23_05_crooked_frame` afirma que o quadro *"continua pendurado vários graus torto"* e apresenta novamente `CAP23_FRAME_CHOICES`, permitindo até contradizer o resultado do minigame. Adicionalmente, `main.ts#L3244` checa um nó inexistente (`a23_05_frame_choice`).
- **Correção recomendada:** Ao completar `frame_wall` em `main.ts`, encaminhar diretamente conforme `mg_quadro_alinhado` / `mg_quadro_torto` (ou adaptar `a23_05_crooked_frame` para reagir à flag do minigame e manter a decisão unificada).

### P1.3 — Personagens desaparecem do palco 2D no meio de cenas em Caps. 9–25
- **Arquivos e linhas:** `web/src/main.ts#L645-L702` (`ACTIVE_PARTNER_NODES_CAP8_25` e `SECONDARY_PARTNER_NODES_CAP8_25`)
- **Problema:** Diversos nós de continuação mostram o protagonista conversando ou caminhando lado a lado com o parceiro ativo ou secundário, mas ficaram fora dos sets de injeção de NPC e não possuem `rightChar`:
  - **Epílogo `Âncora` (Cap. 25):** `a25_end_ancora_3` e `a25_end_ancora_4` (`act24_25.ts`) — o parceiro está no `bg_rooftop_overlook.png` segurando a mão do protagonista, mas o sprite some após `a25_end_ancora_2`.
  - **Cap. 22 (Ateliê):** `a22_04b_secondary_friend_closure` e `a22_04c_secondary_friend_parting` — o amigo secundário conversa no ateliê, mas o palco fica vazio.
  - **Cap. 14:** `a14_02a2_betrayal_phone_proof`, `a14_02a3_betrayal_streetlamp_silence`, `a14_04a2_betrayal_confess_fallout`, `a14_02b2_loyal_table_talk`, `a14_03b2_loyal_rain_walk`, `a14_03b3_loyal_gate_goodbye` — o parceiro aparece em `a14_02a`/`a14_02b`, some na continuação e reaparece depois.
  - **Cap. 12:** `a12_05a2_lie_pushback` e `a12_05a3_confession_fallout` — continuações imediatas da cobrança de `a12_05a_jealousy_ask` onde o parceiro some do portão.
  - **Cap. 9 e Cap. 11:** `a9_01a_rain_on_glass`, `a9_01b_sketchbook_table`, `a9_02a_lingering_glances`, `a9_07c_high_street_walk`, `a9_07d_shopwindow_reflection`, `a9_07e_parting_corner`, `a11_02b_steamed_window`, `a11_02c_threshold_hesitation`.

### P1.4 — Inconsistências de cronologia e semanas (`timeLabel` vs `CHAPTER_META` vs Celular)
- **Cap. 4 (`act4.ts`):** Os horários dos nós ramificados alternam entre tarde (`15:25–15:44`) e noite (`19:22–19:44`) em sequência.
- **Cap. 5 (`act5.ts`):** A sequência de `timeLabel` salta de `Segunda, 21:55` para `16:25`, volta para `09:12` e termina em `22:40`.
- **Cap. 9 (`act9_10.ts` vs `main.ts#L494`):** Todos os nós do Cap. 9 marcam `Semana 5 · Sexta`, mas `CHAPTER_META[9]` exibe `Semana 6 · Sexta-feira`.
- **Cap. 15 (`act14_15.ts`):** Todos os nós marcam `Semana 7 · Sexta, 01:42..02:30` **depois** do Cap. 14 (`Semana 7 · Sexta, 16:40..19:22`), quando a madrugada pós-sexta deveria ser `Sábado, 01:42`.
- **Caps. 16–23 (`act16_18.ts`, `act19_20.ts`, `act21_23.ts` vs `main.ts#L554-L625`):**
  - Caps. 16–18 usam `"Capítulo 16/17/18 · ..."` sem número de semana nos nós (`CHAPTER_META` marca `Semana 8`).
  - Caps. 19–20 voltam para `Semana 7 · Sexta` / `Semana 7 · Madrugada` (`CHAPTER_META` marca `Semana 8`).
  - Caps. 21–23 usam `Semana 8 · Sexta`, enquanto `CHAPTER_META[21..23]` marca `Semana 9`.
- **Celular `Home` (`web/src/phoneWidget.ts#L2789-L2805`):** O cálculo de semana pula da `Semana 7` para `Semana 8` (Cap. 21+) e `Semana 10` (Cap. 24+), omitindo a `Semana 9` e divergindo de `CHAPTER_META`.

### P1.5 — Lacunas do Celular Diegético (`phoneWidget.ts` e `pocketSystems.ts`) nos Atos III–V
- **Aba `Notas` (`phoneWidget.ts#L3393,L3465-L3505`):**
  - As notas-fantasma (Caps. 3–7), `revelationNote0402Html` e `actVReflectionNoteHtml` são renderizadas **também quando a aba `Pessoas` está selecionada** (deveriam aparecer apenas na aba `Semana`).
  - `revelationNote0402Html` contém texto inacabado com barra: `'04:02 — O minuto em que o trem/carro saiu da cidade antiga'` (`phoneWidget.ts#L3393`).
  - `pocketSystems.ts` não adiciona novas notas de rotina/pessoas para os Caps. 9–20 nem entradas para os 4 minigames novos (`clock_0402`, `delete_messages`, `unpack_memories`, `frame_wall`).
- **App `Contatos` (`phoneWidget.ts#L2079-L2164,L4027`):**
  - A resposta automática de sinal para a `Mãe` usa masculino fixo: `'"obrigada por avisar, querido. não esquece do casaco."'` mesmo com `state.gender === 'fem'`.
  - **Leo** está presente no app `Mensagens`, mas não tem entrada em `CONTACT_DEFINITIONS` (`Contatos`) nem sprite desbloqueável em `Galeria -> Arte` (mesmo após o Cap. 8).
- **Apps `Mapa` e `Galeria -> Rolo da Câmera` (`phoneWidget.ts#L3629-L3956`):**
  - `Mapa` exibe apenas 4 pontos (Casa Nova, High Street, College, Riverside Park) e conta apenas os hotspots dos Caps. 1–3, sem incorporar Biblioteca, Cozinha, Ateliê da Maya, Estação 04:02 ou Mirante.
  - `Rolo da Câmera` só desbloqueia fotos de hotspots dos Caps. 1–2 + pátio do College.

### P1.6 — Curva de alcance muito estreita para `corredor_sem_fim` e `mala_pronta`
- **Arquivo e linhas:** `web/src/story/act24_25.ts#L10-L43`
- **Observação:** Em 2.000 runs aleatórias (Cap. 1 → Cap. 25), `corredor_sem_fim` ocorreu em apenas **0,5% (10/2000)** e `mala_pronta` em **3,6% (72/2000)**. Isso ocorre porque quase todas as escolhas negativas elevam `isolation`, `disconnection` e `selfNegation` juntas, empurrando quem tenta isolar-se para `corredor_sem_fim` ou mantendo `isolation` abaixo de `50` (`vidro_fechado`). Além disso, escolher `a24_integrar_sombra` no Cap. 24 bloqueia `corredor_sem_fim` mesmo com dissociação >= 65. O funcionamento lógico é válido, mas o ajuste fino dos limiares (`avgDisconnSelfNeg >= 65` / `isolation >= 50`) é rigoroso para jogadores orgânicos.

---

## 4. P2 — Polimento & Detalhes Menores

1. **Gênero fixo no masculino em `a24_08b_yielded_aftermath`** (`web/src/story/act24_25.ts#L552`): `"quase convencido de que não sentir nada"` não flexiona para `fem` (`convencida`).
2. **Gênero fixo em `auditNote` de `SOLITARY_WATER_CHOICES`** (`web/src/story/act19_20.ts#L153`): `"Sozinho diante da água escura..."` é exibido na tela de Reflexão (`main.ts#L4399-L4401`) sem flexionar para `fem`.
3. **Aba `Conceituais` da Galeria Geral (`web/src/main.ts#L3630-L3656`):** Lista apenas 4 artes conceituais (`Protagonista`, `Mãe`, `Irmã`, `Olivia`) — os outros 8 personagens aparecem apenas na aba `Pixel-Art`.
4. **Flags legadas em `pocketSystems.ts#L563-L564`:** `aura_finale_seen` e `aura_forced_choice` são lidas em `hasAuraRasuras`, mas nunca setadas (a função ainda funciona por meio de `auraCore >= 3` e `history`).
5. **Cutscenes de inspeção (`hotspotCutscenes.ts`):** Apenas os 15 hotspots dos Caps. 1–3 possuem mini-cutscene ilustrada ao clicar; os hotspots dos Caps. 4–25 usam somente o card textual padrão.
