# Relatório de Playtest Exhaustivo & Auditoria Estrutural — ENTRE LINHAS (Capítulos 1–25 · 6 Finais)

**Data:** 2026-12-29  
**Escopo Auditado:** `web/src/story/act1.ts` .. `act24_25.ts`, `web/src/state.ts`, `web/src/main.ts`, `web/src/world2d.ts`, `web/src/cutscenes.ts`, `web/src/minigames.ts`, `web/src/auraMinigames.ts`, `web/src/phoneWidget.ts`, `web/src/pocketSystems.ts`, `web/src/audio.ts` e ativos em `web/public/art/`.

---

## 1. Cobertura Executada

A simulação automatizada avaliou o grafo real compilado em TypeScript via `esbuild` + Node.js (v26.13.1), executando o motor real de estado (`createInitialState`, `applyChoiceEffects`, `applyHotspotEffects`, `resolveAct4Partner`, `resolveSecondaryPartner`, `resolveEndingId`) e espelhando os ganchos de transição, minigames, cutscenes e escolha sabotada de `web/src/main.ts`.

### 1.1 Métricas Globais do Grafo e Conteúdo
- **Total de nós (`ALL_NODES`):** `530` nós únicos (`0` IDs duplicados, `530/530` estruturalmente alcançáveis a partir de `a1_00_bedroom_wake`).
- **Capítulos:** `25/25` capítulos completos (Atos I–V).
- **Escolhas (`ChoiceOption`):** `253` objetos de escolha (`147` pares únicos `nodeId:choiceId`); `253/253` testados diretamente sem exceções em `text(gender)`, `condition(state)` ou `auditNote`; `146/147` pares únicos percorridos em simulações reais (o 147º é um bug de condição inalcançável detalhado na Seção 2).
- **Hotspots:** `56/56` hotspots testados em ambos os gêneros (`fem` e `masc`) e estado completo sem erros de runtime.
- **Minigames (`13/13`):** Todos os 11 minigames de `minigames.ts` (`mg_unpack_boxes`, `mg_make_tea`, `mg_westbridge_map`, `mg_coffee_notes`, `mg_write_erase`, `mg_group_board`, `mg_river_breath`, `clock_0402`, `delete_messages`, `unpack_memories`, `frame_wall`) + os 2 minigames de interferência em `auraMinigames.ts` (`breathe` e `wires`, em 14 nós) acionaram normalmente em rotas alcançáveis.
- **Escolhas Sabotadas (`3/3`):** `a8_07_family_sabotaged_choice`, `a8_12_partner_sabotaged_choice` e `a15_07_fracture_choice` alcançadas e válidas.
- **Cutscenes (`37/41` acionadas em jogo real; `4/41` bloqueadas por bug):** Todas as 41 definições em `CUTSCENES` possuem backdrops válidos em `web/public/art/`, porém 4 cutscenes dos Capítulos 5 e 6 nunca disparam devido a regras `from` desatualizadas em `TRANSITION_CUTSCENES` (ver Bug P1-2).
- **Personagens (`14/14`) e Cenários (`18/18`):** Todos os 14 personagens (incluindo `leo`, `clara` e `arthur`) possuem sprites em `web/public/art/` e mapeamentos completos em `main.ts`, `world2d.ts`, `state.ts`, `types.ts` e `audio.ts`. Todos os 18 cenários possuem `bg_*.png` em `public/art/`, mapeamento em `ENV_BG_PATHS` (`world2d.ts`) e entrada na Galeria principal (`main.ts`).

### 1.2 Os 9+ Playtests Completos (Capítulo 1 → Capítulo 25) e Todos os 6 Finais

| Run | Rota Simulada | Gênero | Passos | Caps | Parceiro / Estado Final | Aura Final (Iso / Res / Neg / Disc) | Final Alcançado |
|---|---|---|---:|---:|---|---|---|
| **Run 1** | Fiel **Olivia** | `fem` | 427 | 25/25 | `activePartner: olivia` | `0 / 0 / 0 / 0` | `ancora` (`a25_end_ancora_4`) |
| **Run 2** | Fiel **Maya** | `masc` | 427 | 25/25 | `activePartner: maya` | `0 / 0 / 0 / 0` | `ancora` (`a25_end_ancora_4`) |
| **Run 3** | Fiel **Ethan** | `fem` | 427 | 25/25 | `activePartner: ethan` | `0 / 0 / 0 / 0` | `ancora` (`a25_end_ancora_4`) |
| **Run 4** | Fiel **Lucas** | `masc` | 427 | 25/25 | `activePartner: lucas` | `0 / 0 / 0 / 0` | `ancora` (`a25_end_ancora_4`) |
| **Run 5** | Solteiro Família/Amigos | `fem` | 415 | 25/25 | `activePartner: null`, `brokenWith: lucas` | `0 / 0 / 0 / 0` | `eco_compartilhado` (`a25_end_eco_4`) |
| **Run 6** | Traição Cap 11 → Confissão/Término | `fem` | 430 | 25/25 | `betrayed: true`, `affairPartner: maya`, `brokenWith: olivia` | `0 / 9 / 0 / 0` | `cinzas_no_bolso` (`a25_end_cinzas_4`) |
| **Run 7** | Traição Cap 11 → Confissão → Perdão Cap 19 | `fem` | 430 | 25/25 | `activePartner: olivia`, `betrayed: true`, `forgiven: true` | `0 / 7 / 0 / 0` | `ancora` cicatrizado (`a25_end_ancora_4`) |
| **Run 8a** | Piloto automático frio | `masc` | 415 | 25/25 | `activePartner: null`, `brokenWith: lucas` | `10 / 7 / 12 / 23` | `vidro_fechado` (`a25_end_vidro_4`) |
| **Run 8b** | Isolamento alto (`isolation >= 50`, `avg < 65`) | `fem` | 411 | 25/25 | `activePartner: null`, `brokenWith: olivia` | `100 / 31 / 29 / 100` | `mala_pronta` (`a25_end_mala_4`) |
| **Run 9** | Desconexão + Auto-negação altas | `fem` | 411 | 25/25 | `activePartner: null`, `brokenWith: olivia` | `100 / 31 / 91 / 100` | `corredor_sem_fim` (`a25_end_corredor_4`) |

> [!NOTE]
> Além das 10 rotas acima, a varredura de cobertura executou 250 simulações exploratórias + 4 runs direcionadas para validar desvios condicionais (mentira no Cap 12, reação hostil no Cap 14 e amizade slow-burn pós-`a4_date_slow` no Cap 22). Todos os **6 finais** (`ancora`, `eco_compartilhado`, `cinzas_no_bolso`, `vidro_fechado`, `corredor_sem_fim`, `mala_pronta`) foram alcançados e verificados até seu nó final.

---

## 2. Bugs / Falhas Encontradas

### Prioridade P1 (Quebram conteúdo importante, rotas ou consistência direta)

1. **[P1] Flag fantasma `olivia_abriu_corredor` torna matematicamente impossível namorar Olivia ou Maya se o jogador for gentil com Ethan no Cap 2**
   - **Arquivo:** `web/src/story/act4.ts` (linhas `7-25`, `resolveAct4Partner`).
   - **Detalhes:** `resolveAct4Partner` soma `oliviaScore` usando `state.flags.olivia_sabe_mudanca ? 2 : 0` + `state.flags.olivia_abriu_corredor ? 1 : 0`. Contudo, **`olivia_abriu_corredor` não é setada em nenhum nó ou escolha de `act1.ts`, `act2.ts` ou `act3.ts`**.
   - **Impacto:** O teto de `oliviaScore` e `mayaScore` é `2` pontos, enquanto `ethanScore` atinge `3` (`ethan_ucas_devolvido` + `ethan_piada`) e `lucasScore` atinge `4`. Se o jogador fizer escolhas amigáveis normais com Ethan na Semana 2 e ajudar Olivia na Semana 1, Ethan rouba a rota de romance no Cap 4 automaticamente. Além disso, em empate `2 x 2` entre Olivia e Maya, Olivia sempre vence pelo desempate.

2. **[P1] 4 cutscenes dos Capítulos 5 e 6 nunca disparam devido a regras `from` obsoletas**
   - **Arquivo:** `web/src/main.ts` (`TRANSITION_CUTSCENES`, linhas `2826-2860`).
   - **Nós exatos afetados:**
     - `cs_a5_nail_in_wall` (linhas `2827-2831`): exige `from: ['a5_01_monday_clock']` → `to: 'a5_01b_living_room_nail'`. Na versão atual de `act5.ts` (linhas `104-149`), o fluxo passa antes por `a5_01a_0402_bed_edge` → `a5_01a2_dawn_window` → `a5_01b_living_room_nail`.
     - `cs_a5_corridor_and_yard` (linhas `2833-2837`): exige `from: ['a5_01b_living_room_nail']` → `to: 'a5_02_corridor_echo'`, mas `act5.ts` (linhas `154-199`) passa por `a5_01c_kitchen_kettle_tension` → `a5_01d_father_plaster_silence` → `a5_02_corridor_echo`.
     - `cs_a6_corridor_whispers` (linhas `2849-2853`): exige `from: ['a6_02a_parents_honest', 'a6_02b_parents_quiet']` → `to: 'a6_03_corridor_whispers'`, mas `act6.ts` (linhas `144-228`) passa por `a6_02c_breakfast_silence` → `a6_02d_drizzle_walk` → `a6_02e_college_gate_pause` → `a6_03_corridor_whispers`.
     - `cs_a6_locked_door_steps` (linhas `2855-2859`): exige `from: ['a6_06a_anchor_moment', 'a6_06b_crack_in_trust']` → `to: 'a6_07_tuesday_night_steps'`, mas `act6.ts` (linhas `510-578`) passa por `a6_06c_*` → `a6_06d_evening_stairs` → `a6_06e_bedroom_lock_ritual` → `a6_07_tuesday_night_steps`.
   - **Correção direta:** Atualizar `from` para os nós predecessores imediatos (`a5_01a2_dawn_window`, `a5_01d_father_plaster_silence`, `a6_02e_college_gate_pause`, `a6_06e_bedroom_lock_ritual`) ou omitir `from`.

3. **[P1] Quebra cronológica de semanas e horários entre Capítulos 9–23 e `CHAPTER_META` / Celular**
   - **Arquivos:** `web/src/story/act14_15.ts` (linha `823`), `web/src/story/act19_20.ts`, `web/src/story/act21_23.ts`, `web/src/main.ts` (`CHAPTER_META`, linhas `502-645`) e `web/src/phoneWidget.ts` (linhas `2790-2805` e `3113-3129`).
   - **Detalhes observados:**
     - **Cap 9:** `CHAPTER_META[9]` (`main.ts:506`) anuncia `Semana 6 · Sexta-feira`, mas todos os nós do Cap 9 em `act9_10.ts` exibem `Semana 5 · Sexta, 15:40..23:12`.
     - **Cap 13 (`act11_13.ts`):** Cap 12 ocorre na `Semana 7 · Sábado`, porém Cap 13 começa na `Segunda, 11:40` ainda rotulado como **`Semana 7`** (regredindo ou congelando a semana na virada de sábado para segunda).
     - **Cap 14 → Cap 15 (`act14_15.ts:803, 823`):** Cap 14 termina na `Semana 7 · Sexta, 19:22` (`a14_06_house_listening`) e Cap 15 inicia imediatamente em `a15_01_night_fracture` com **`Semana 7 · Sexta, 01:42`** (deveria ser **Sábado, 01:42**).
     - **Cap 16–20:** `CHAPTER_META[16..20]` (`main.ts:555-597`) marca `Semana 8`, mas em `act19_20.ts` os nós do Cap 19 e do fim do Cap 20 voltam para **`Semana 7 · Sexta / Madrugada`**.
     - **Cap 21–23:** `CHAPTER_META[21..23]` (`main.ts:605-629`) marca **`Semana 9`**, mas todos os nós de `act21_23.ts` exibem **`Semana 8 · Sexta`**, e `PhoneWidget.renderHome()` (`phoneWidget.ts:2791-2795`) também pula de `Semana 8` direto para `Semana 10` (enquanto `renderMessages()` exibe `SEM 9` no Cap 18–20 e `ATO V · SEM 10` já no Cap 21).

### Prioridade P2 (Bugs localizados de UI, equilíbrio de final e escolhas mortas/desalinhadas)

4. **[P2] Saída de exploração `exit_a25_morning` sem coordenadas em `INTERACTABLE_WORLD_COORDS`**
   - **Arquivo:** `web/src/main.ts` (linhas `193-347` e `444-451`, nó `a25_01_dawn_crossroads`).
   - **Detalhes:** `EXPLORATION_NODES.a25_01_dawn_crossroads` define `exitId: 'exit_a25_morning'`, que não existe em `INTERACTABLE_WORLD_COORDS`. O fallback `{ x: 0, y: 1.5, z: -0.5 }` coloca o botão `"Seguir para o corredor"` exatamente no centro do quarto em cima da posição inicial do jogador, em vez de junto à porta/maçaneta (`x ~ 2.75`).

5. **[P2] Opção morta / inalcançável `a8_solo_rain_return` no Capítulo 8**
   - **Arquivo:** `web/src/story/act8.ts` (linhas `176-180`, nó `a8_12_partner_sabotaged_choice`).
   - **Detalhes:** A opção `a8_solo_rain_return` possui `condition: (state) => !hasMidnightPartner(state)`. Porém, o único nó que leva a `a8_12_partner_sabotaged_choice` é `a8_11a_partner_in_rain`, que só pode ser alcançado quando `hasMidnightPartner(state) === true` (quem está sem parceiro vai para `a8_11b_alone_in_rain` → `a8_13b_rain_distance`). Essa escolha nunca aparece em jogo.

6. **[P2] Janela excessivamente estreita para o Final 6 (`mala_pronta`) frente a `corredor_sem_fim`**
   - **Arquivo:** `web/src/story/act24_25.ts` (`resolveEndingId`, linhas `15-46`).
   - **Detalhes:** `corredor_sem_fim` dispara antes de `mala_pronta` quando `(disconnection + selfNegation) / 2 >= 65 && !a24_integrou_sombra`. Como quase todas as escolhas negativas de isolamento ao longo dos Atos I–V também somam `disconnection` e `selfNegation` quase na mesma proporção (inclusive `+12/+12` em `a24_cedeu_sombra`), um jogador isolacionista natural atinge `avg >= 65` e cai em `corredor_sem_fim` (como ocorreu inicialmente na Run 8b). Na nossa simulação, `mala_pronta` exigiu `isolation: 100`, `disconnection: 100` e `selfNegation <= 29` (`avg = 64.5`), uma margem de 0.5 ponto!

7. **[P2] App Mapa do Celular desatualizado e com falso positivo de "Casa Nova" nos novos cenários**
   - **Arquivo:** `web/src/phoneWidget.ts` (`renderMapApp`, linhas `3844-3936`).
   - **Detalhes:** O mapa lista apenas 4 locais (`Casa Nova`, `High Street`, `Westbridge College`, `Riverside Park`) e define `isHouse = !isStreet && !isCollege && !isPark`. Ao visitar a **Estação de Trem (04:02)**, **Rua da Cidade Antiga**, **Biblioteca de Westbridge**, **Ateliê da Maya** ou **Mirante do Terraço** nos capítulos 8–25, o celular exibe `"Casa Nova — Você está aqui"`.

8. **[P2] Novos personagens (`Leo`, `Profa. Clara`, `Arthur`) ausentes no Celular (Contatos e Galeria)**
   - **Arquivo:** `web/src/phoneWidget.ts` (`CONTACT_DEFINITIONS`, linhas `2098-2180`; `renderGalleryApp`, linhas `3755-3773`).
   - **Detalhes:** Os 3 novos personagens aparecem na cena 2D e na Galeria principal (`main.ts`), mas não entram em `CONTACT_DEFINITIONS` nem em `castSprites` dentro da aba `Arte` do celular (onde apenas 10 dos 14 personagens aparecem). Além disso, `buildUnlockedPhotos` (`phoneWidget.ts:3608-3747`) só desbloqueia fotos de hotspots dos Capítulos 1 e 2.

9. **[P2] Flexão de gênero fixa no masculino em `a22_friend_need_rest` e penalidade moral ao recusar namoro no Cap 11**
   - **Arquivo 1:** `web/src/story/act21_23.ts` (linha `272`, `a22_friend_need_rest`): usa `text: () => '“Obrigado por perguntar... uns dias mais quieto...”'` fixo no masculino mesmo quando `gender === 'fem'`.
   - **Arquivo 2:** `web/src/story/act11_13.ts` (linhas `95-105`, `a11_recusar_solteiro`): recusar uma declaração no Cap 11 estando solteiro está marcado como `isNegativeOption: true` com `auraDelta: { isolation: 5, disconnection: 4 }`, penalizando quem joga intencionalmente pela rota de amizade/família (`eco_compartilhado`).

---

## 3. O Que Dá Para Melhorar e Deixar Ainda Mais Incrível

1. **Galeria de Finais & Persistência Cross-Save (Replayabilidade):**
   - Persistir em `localStorage` um registro leve (ex.: `entre_linhas_endings_v1`) com os finais desbloqueados, parceiro final de cada rota e data de conclusão.
   - Exibir no Menu Principal e no modal de Capítulos um painel **"Finais Desbloqueados (X/6)"** com cartões estilo editorial (visíveis após desbloqueio e com dica sutil dos bloqueados, ex.: *"E se você não escondesse a noite no café..."* para `cinzas_no_bolso` ou *"Quando o silêncio vira fuga..."* para `mala_pronta`). Isso transforma os 6 finais e as 4 rotas de romance em um objetivo claro de rejogabilidade.

2. **Reequilíbrio de `resolveAct4Partner` e `resolveEndingId` (`mala_pronta`):**
   - Substituir `olivia_abriu_corredor` por uma flag real do Cap 1–3 (ex.: `olivia_contato_breve` / `a3_falou_olivia`) ou adicionar um nó de escolha de afinidade com **Olivia** e **Maya** no Cap 3 para que todos os 4 pretendentes tenham teto equivalente (`4` pontos).
   - Em `resolveEndingId` (`act24_25.ts`), ajustar a condição de `mala_pronta` (ex.: `state.aura.isolation >= 55 && state.aura.isolation >= state.aura.selfNegation + 10`) ou criar uma escolha temática no Cap 24/25 (*"arrumar a mochila para partir"*), tornando o Final 6 alcançável organicamente por quem joga focado em fuga/isolamento sem cair acidentalmente em `corredor_sem_fim`.

3. **Evolução do Celular nos Atos III–V (Caps 9–25):**
   - **Gravador (`RECORDER_CLIPS`):** Adicionar 3–4 faixas pós-Cap 8 (ex.: `Chuva_Corner_Coffee_Cap11.m4a`, `Ponte_Madrugada_Cap19.m4a`, `Relogio_0403_Cap20.m4a`, `Manha_Limpa_Cap25.m4a`) — especialmente porque o próprio texto de `a25_01_dawn_crossroads` menciona ouvir a gravação da madrugada como arquivo comum.
   - **Mapa & Rolo da Câmera:** Expandir `renderMapApp` para reconhecer os cenários chave dos Atos II–V (Estação 04:02, Biblioteca, Ateliê da Maya, Mirante do Terraço) e adicionar fotos desbloqueáveis dos hotspots dos Capítulos 8–25 em `buildUnlockedPhotos`.
   - **Contatos:** Incluir `Leo` (Cidade Antiga, presente desde o Ato I com memória que muda após o Cap 8), `Arthur` (Corner Coffee) e `Profa. Clara` (Westbridge College).

4. **Consistência de `CHAPTER_META` (Capítulos 1–25 unificados) e Salto de Capítulo:**
   - Unificar os Capítulos 1–7 dentro de `CHAPTER_META` (atualmente só tem `8..25`) para que o modal de Capítulos, títulos de reflexão e `startFreshChapter` sigam uma única fonte de verdade.
   - No `startFreshChapter(8..25)` (`main.ts:7167`), permitir selecionar no menu de salto rápido se o jogador quer iniciar o capítulo **namorando** (e com qual dos 4 parceiros) ou **solteiro / em crise**, facilitando testar ou rejogar qualquer capítulo avançado sem repetir o Ato I.

5. **Polimento de Cutscenes, Áudio e Feedback:**
   - Corrigir os 4 `from` em `TRANSITION_CUTSCENES` para restaurar imediatamente as 4 cutscenes hoje invisíveis nos Capítulos 5 e 6.
   - Adicionar um aviso visual discreto no botão de `SabotagedChoice` antes do jogador clicar (ex.: pulso sutil + micro-rótulo `"segure para sustentar sua voz"`) para evitar que o primeiro clique seco pareça um botão travado em telas touch.
   - Revisar `timeLabel` dos Capítulos 9, 13, 15, 19, 20 e 21–23 para manter a linha do tempo (Semanas 1 → 10) coerente entre os diálogos, `CHAPTER_META` e o relógio do celular.
