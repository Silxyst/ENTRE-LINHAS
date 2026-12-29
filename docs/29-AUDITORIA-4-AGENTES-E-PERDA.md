# Relatório Consolidado — Arcos de Perda & Auditoria dos 4 Agentes

**Data:** 2026-12-29  
**Escopo:** Adição de 2 arcos de perda (causas naturais) com 2 novos cenários `960×540` HD Pixel Art + auditoria paralela completa por **4 agentes especializados** (QA Playtester, Crítico Narrativo, Revisor PT-BR e Auditor de Design/Visual) e aplicação integral das correções.

---

## 1. Novos Designs e Arcos de Perda
1. **Perda Familiar — Vó Helena (Cap. 17 · `act16_18.ts`):**
   - Cenário: `web/public/art/bg_kitchen_grief_night.png` (`kitchen_grief_night`, paleta noturna fria, chuva na janela, vinheta fria).
   - Setup semeado antes no Cap. 14 (`a14_05c_tense_dinner`) e início do Cap. 17 (`a17_02c_faded_street_photo`).
   - Sequência: `a17_grief_call_mother` → `a17_grief_kitchen_silence` → `a17_grief_choice` (`cs_a17_grandma_call`), com flags `grief_vo_helena` e `grief_supported_family`.
   - Callbacks pós-Cap. 17: mensagem da Mãe no celular (após revelar a perda), estante das caixas abertas no Cap. 23 (`act21_23.ts`) e epílogo familiar `eco_compartilhado` no Cap. 25 (`act24_25.ts`).
2. **Perda Inesperada — Arthur do Corner Coffee (Cap. 20 · `act19_20.ts`):**
   - Cenário: `web/public/art/bg_corner_coffee_mourning.png` (`corner_coffee_mourning`, fachada apagada, faixa de luto, flores brancas e vela no degrau; chuva dinâmica sem folhas de outono).
   - Presença prévia reforçada no Cap. 11 (`a11_02_coffee_shelter`) para rotas solteira/traição.
   - Sequência posicionada na abertura real do Cap. 20 antes da transição onírica (`a19_07_cap19_end` → `a20_arthur_closed_door` → `a20_arthur_note_read` → `a20_arthur_negative_voice` → `a20_arthur_choice` → `a20_01_return_corridor`), com flags `grief_arthur` e `grief_arthur_honored`.
   - Callbacks pós-Cap. 20: check-in no celular para todos os 4 parceiros (`olivia`, `lucas`, `maya`, `ethan`), cartão de contato do Arthur em memória, Cap. 21 (`a21_06d_high_street_crosswalk`), Cap. 24 (`a24_02b_coffee_shutter_reflection`) e epílogos `ancora` / `cinzas_no_bolso` no Cap. 25.

---

## 2. Principais Correções Aplicadas da Auditoria dos 4 Agentes
- **QA Playtester:**
  - Bloqueio de spoilers no celular/mapa antes do momento exato da revelação no Cap. 17 e Cap. 20.
  - Remoção de vazamento precoce dos contatos `Profa. Clara` e `Arthur` no Cap. 1.
  - Balanceamento justo de pontuação da `Maya` em `resolveAct4Partner` (`act4.ts`, até 4 pontos).
  - Correção da prioridade de `resolveEndingId` em `act24_25.ts` (`!a24_integrou_sombra` em `mala_pronta` e guarda `!isDating` em `vidro_fechado`).
- **Crítico Narrativo:**
  - Ponte Cap. 10 → Cap. 11 sobre o rascunho das 03:42; correção da confissão `"terça-feira"` → `"sábado"` em `act14_15.ts`.
  - Remoção de `rightChar: { id: 'olivia', active: true }` hardcoded em `act19_20.ts` e `act21_23.ts`; leitura de `a18_cedeu_ruido` / `a19_perdao_conquistado`.
  - Alinhamento da cronologia de Primavera / fim de ano letivo em `act21_23.ts`, `act24_25.ts` e `phoneWidget.ts`.
- **Revisor de Linguagem PT-BR:**
  - Remoção de todos os 11 vazamentos hex `#DDEAF2` em `act19_20.ts` → `azul-gelo` / `Azul-Gelo`.
  - Correção de `"a tua da sorte"` → `"a tua caneca da sorte"` (`act16_18.ts`), `"na mesma vinco"` → `"no mesmo vinco"` (`act6.ts`), `"se me ver"` → `"se me vir"` (`act7.ts`).
  - Correção completa de concordância de gênero (`fem`/`masc` e parceiro dinâmico `olivia`/`maya` vs `ethan`/`lucas`) em `act4.ts`..`act24_25.ts`, `phoneWidget.ts` (incluindo `MOOD_REFLECTIONS`) e `main.ts`, além de `auditNote`s neutros.
- **Auditor de Design & Visual:**
  - Remoção das barras letterbox de 30px de `bg_kitchen_home.png` e `bg_kitchen_grief_night.png`, remoção de artefatos e chuva estática duplicada.
  - Reprocessamento limpo dos sprites Era 2/3 sem faixas horizontais de corte e sem pixels cianos residuais; ajuste de altura da Irmã (`+1.5%` / `+3.0%`).
  - Correção de iluminação noturna e vinheta fria de `kitchen_grief_night` e remoção de folhas de outono em `corner_coffee_mourning` (`world2d.ts`).
  - Adição dos 2 novos cenários na Galeria (`main.ts`), contraste WCAG AA em itens bloqueados, barra compacta em landscape mobile e eliminação de scroll aninhado em modais (`styles.css`).

---

## 3. Verificação Final
- `npx tsc --noEmit && npm run build` em `web/`: **exit code 0**.
- Zero `"Aura"` em texto de UI/história, zero `"college"` minúsculo em texto de UI/história, zero `backdrop-filter: blur`, zero links quebrados nos 25 capítulos.
