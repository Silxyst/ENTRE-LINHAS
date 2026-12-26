# ENTRE LINHAS — Checklist de Migração e Desenvolvimento

## Status Atual: Fase 1 — Protótipo Base (Migração Godot → Ren'Py) — EM AJUSTE

### ✅ Concluído (Technical Validation)

- [x] Estrutura de pastas Ren'Py criada
  - `renpy/game/` com subpastas (scripts, characters, scenes, images, audio, gui, data)
  - `assets/` com subpastas (characters, environments, ui, audio)
  - `migration/` com relatório e documentação
  - `godot_legacy/` com cópia integral do projeto Godot 4.8

- [x] Script inicial (`script.rpy`) criado e validado no Ren'Py 8.6.2 SDK
  - Projeto abre sem erros críticos
  - Script compila e roda (76ms de loading)
  - Interface inicializa corretamente
  - OpenGL renderer inicializado (GTX 1650)
  - Nenhum LabelNotFound após adição de `jump start`

- [x] Módulo Python (`__init__.py`) criado com:
  - Funções `set_flag`, `has_flag`, `get_flag_value`
  - Função `get_saved_flags`, `load_flags_from_save`
  - Função `check_conditions`
  - Sistema de flags globais `_flags`

- [x] Documentação de migração criada
  - `docs/18-MIGRACAO-REN-PY.md` ✅
  - `docs/19-ARQUITETURA-REN-PY.md` ✅

- [x] Relatório de migração `migration/MIGRATION-REPORT.md` ✅

- [x] Plano de migração `tasks/plan.md` ✅

- [x] Checklist de tarefas `tasks/todo.md` ✅

---

### 🔧 Em Ajuste (Awaiting User Validation)

These are the areas that need adjustment/validation before Fase 1 approval:

#### 1. Teste de Interação no Ren'Py ⏳
- [ ] Navegar no menu principal com teclas de seta/Enter
- [ ] Selecionar "Novo Jogo" e confirmar transição
- [ ] Selecionar "Carregar Jogo" (mostrar mensagem quando sem saves)
- [ ] Selecionar "Sair" e fechar o jogo
- [ ] **Status**: Código pronto, precisa de teste visual real

#### 2. Sistema de Diálogos e Choices ⏳
- [ ] Dialogues aparecem com formatação de nome + texto (já funciona - `s`, `m`, `o`, `e` Characters definidas)
- [ ] Escolhas funcionam ao selecionar (labels saltam corretamente)
- [ ] Flags são registradas quando `set flag "nome"` é executado
- [ ] Consequência de escolha é visível posteriormente (ex: `if has_flag("ajuda_materna_sim")` no label `explore_campus`)
- **Status**: Lógica implementada, precisa de teste de fluxo completo

#### 3. Save/Load Funcional ⏳
- [ ] Salvar jogo cria arquivo em `user://saves/`
- [ ] Carregar jogo restaura flags (`_flags` dictionary) e estado
- [ ] Dados persistem entre sessões de jogo
- [ ] `renpy.show_load_screen()` funciona corretamente
- **Status**: Schema versionado implementado (`_save_schema = "1.0.0"`), precisa de teste efetivo de save/load cycle

#### 4. Arte de Personagem Placeholder ⏳
- [ ] Criar sprite baseado no `placeholder_sprite.png` Godot (96x32, 3 frames: idle/walk/run)
- [ ] Sprites de expressões diferentes (happy, sad, thinking) para protagonist
- [ ] Sprites para mãe, olivia, ethan
- [ ] Posicionamento sobre fundos de cena
- **Status**: Apenas referência ao arquivo Godot existente, artes ainda não criadas em formato Ren'Py

#### 5. Fundo de Cena Placeholder ⏳
- [ ] Inserir imagem de sala de estar inglesa para `bg_living_room`
- [ ] Inserir imagem de hall de college para `bg_college_main_hall`
- [ ] Formato compatível com Ren'Py (jpg/png)
- **Status**: Caminhos definidos no script, imagens ainda não inseridas

#### 6. Sistema de Aura Básico ⏳
- [ ] `_aura_levels` dict com 4 aspectos: isolation, resentment, self_negation, disconnection
- [ ] Efeitos sutis quando níveis estão altos
- [ ] Integração com escolhas ou diálogos
- **Status**: Conceito e estrutura Python implementados, efeitos práticos não testados

---

## 📋 Próximos Passos Imediatos (Prioridade)

### Alta Prioridade - Validar Funcionalidade

1. **Teste visual no Ren'Py SDK** (já executado - projeto roda)
   - Confirmar que o menu principal aparece e é navegável
   - Confirmar que escolhas saltam para os labels corretos
   - Confirmar que `has_flag()` retorna valores esperados

2. **Teste de fluxo de escolha → flag → consequência**
   - Executar: selecionar "Concordar e ajudar" → set flag "ajuda_materna_sim"
   - Avançar até label `explore_campus`
   - Confirmar que a mensagem "Sua mãe comentou que apreciou sua ajuda ontem." aparece

3. **Teste de save/load cycle**
   - Salvar jogo na tela inicial
   - Fechar e reabrir o Ren'Py
   - Carregar o save
   - Confirmar que flags e estado são restaurados

### Média Prioridade - Criar Assets Placeholder

4. **Desenvolver arte de personagem placeholder**
   - Converter o sprite Godot `placeholder_sprite.png` (96x32, 3 frames) para formato Ren'Py
   - Criar imagens `protagonist_happy.png`, `protagonist_sad.png`, `protagonist_thinking.png`
   - Dimensionar e formatar corretamente para Ren'Py

5. **Inserir fundos de cena placeholder**
   - Capturar/criar imagens de ambientes ingleses simples
   - Salvar como `assets/environments/living_room.jpg`, `assets/environments/college_main_hall.jpg`
   - Testar no Ren'Py com `play bg_living_room`

### Baixa Prioridade - Enriquecimento

6. **Sistema de Aura visual/sonoro**
   - Testar efeitos quando `_aura_levels` estiverem acima de 0.5
   - Adicionar sons sutis ou mudanças de atmosfera

7. **Enriquecer diálogos e escolhas**
   - Adicionar mais blocos de diálogo
   - Mais variadas consequências baseadas em flags

---

## 📊 Resumo da Validação Atual

| Critério | Godot 4.8 | Ren'Py 8.6.2 | Ajuste Necessário |
|----------|-----------|--------------|-------------------|
| **Projeto abre** | ✅ (console headless) | ✅ (SDK execute) | ✅ Já validado |
| **Script compila** | ✅ | ✅ | ✅ Já validado |
| **Menu principal** | N/A | ✅ (interface init) | ⏳ Testar navegação |
| **Choices funcionam** | ✅ (actions InputMap) | ⚠️ (labels implementados) | ⏳ Testar fluxo |
| **Flags registram** | ✅ (ChoiceSystem.gd) | ✅ (`_flags` Python) | ⏳ Testar consequências |
| **Save/Load** | ✅ (JSON user://) | ✅ (schema versionado) | ⏳ Testar ciclo completo |
| **Personagem visual** | ✅ (Body3D + AnimatedSprite3D) | ⚠️ (labels + Characters definidas) | ⏳ Criar arts placeholder |
| **Fundos de cena** | ✅ (BoxMesh/StaticBody3D) | ⚠️ (caminhos definidos no script) | ⏳ Inserir imagens |
| **Aura system** | ✅ (conceito definido) | ✅ (`_aura_levels` Python) | ⏳ Efeitos práticos |

---

## ⚠️ Itens Críticos para Aprovação da Fase 1

A Fase 1 só será considerada **APROVADA** quando:

- [ ] **Visual**: Menu principal navegável no Ren'Py SDK
- [ ] **Funcional**: Choices saltam labels corretamente
- [ ] **Funcional**: Flags alteram o fluxo do jogo (consequências visíveis)
- [ ] **Funcional**: Save/Load cycle Completo (salvar → fechar → carregar restaura estado)
- [ ] **Assets**: Pelo menos arts placeholder de personagens e 1 fundo de cena inseridos
- [ ] **Documentação**: `docs/18` e `docs/19` refletem implementação atual
- [ ] **Aprovação**: Usuário aprova explicitamente

---

## 🎯 Próxima Ação Recomendada

**Executar teste visual no Ren'Py e reportar resultados.**

Isso inclui:
1. Abrir o projeto no `C:\Games\renpy-8.6.2-sdk\renpy.exe`
2. Navegar no menu com setas do teclado e Enter
3. Testar uma escolha completa (ex: "Concordar e ajudar")
4. Verificar se a flag é registrada e se afeta conteúdo posterior
5. Testar save/load se possível

**Após o teste, apresentar resultados e solicitar aprovação do usuário para avançar à Fase 2.**

---

*Checklist atualizado em 23/12/2026 | Fase: 1 - Protótipo Base (Em Ajuste)*