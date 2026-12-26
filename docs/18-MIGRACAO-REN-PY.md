# 18 — Relatório de Migração Godot → Ren'Py 8.6.2

## Status: Em Progresso

### Data: 22/12/2026

## 1. Visão Geral da Migração

Este documento registra a migração do projeto **ENTRE LINHAS** da Godot 4.8 para o Ren'Py 8.6.2.

### 1.1. Objetivo

Preservar todo o trabalho narrativo, criativo e conceitual já realizado e estabelecer uma nova base técnica funcional para continuarmos o desenvolvimento em Ren'Py.

### 1.2. Estado Atual

- **Projeto original**: Godot 4.8 (validado console, exit code 1 com mensagem de sucesso)
- **Projeto migratório**: Estrutura Ren'Py 8.6.2 em criação
- **Backup preservado**: `godot_legacy/` com cópia integral do projeto Godot

## 2. Inventário dos Arquivos Preservados

### 2.1. Scripts Godot (.gd)

| Arquivo | Função | Status Migração |
|---------|--------|-----------------|
| `game/autoload/GameState.gd` | Estado global (capítulo, dia, progresso) | Pendente |
| `game/autoload/SaveManager.gd` | Persistência de dados JSON | Pendente |
| `game/autoload/DialogueManager.gd` | Gerenciamento de diálogos via JSON | Pendente |
| `game/autoload/ChoiceSystem.gd` | Registro e avaliação de escolhas | Pendente |
| `game/autoload/EventManager.gd` | Sistema de eventos e disparos | Pendente |
| `game/autoload/GameEntry.gd` | Ponto de entrada do jogo | Pendente |
| `game/characters/CharacterController.gd` | Base CharacterBody3D com movimentação | Pendente |
| `game/characters/CharacterRenderer.gd` | Renderização 2D em 3D (AnimatedSprite3D) | Pendente |
| `game/characters/player/PlayerController.gd` | Controle do protagonista | Pendente |

### 2.2. Cenas Godot (.tscn)

| Arquivo | Descrição | Status Migração |
|---------|-----------|-----------------|
| `game/characters/player/PlayerController.tscn` | Cena do personagem + SpriteFrames | Pendente |
| `game/world/scenes/Home/LivingRoom.tscn` | Cenário 3D (Chão + Câmera + Luz) | Pendente |
| `game/scenes/Main.tscn` | Cena principal única | Pendente |

### 2.3. Configuração

| Arquivo | Descrição | Status Migração |
|---------|-----------|-----------------|
| `game/project.godot` | Config Godot 4.8 com autoloads | Pendente |
| `game/shaders/shadow_shader.gdshader` | Sombra falsa no chão | Pendente |

### 2.4. Assets (Provisórios)

| Arquivo | Descrição | Status Migração |
|---------|-----------|-----------------|
| `game/characters/player/placeholder_sprite.png` | Sprite sheet do jogador (96x32, 3 frames) | Pendente |
| `game/characters/player/placeholder_sprite_frames.tres` | SpriteFrames (idle/walk/run) | Pendente |
| `game/characters/placeholder_sprite.png` | Versão alternativa do sprite | Pendente |
| `game/characters/CharacterRenderer.gd` | Render script (com class_name removido) | Pendente |
| `game/characters/CharacterController.gd` | Movement script | Pendente |

### 2.5. Documentação Criativa (Preservada)

| Documento | Conteúdo |
|-----------|----------|
| `docs/01-VISAO-GERAL.md` | Visão geral do projeto |
| `docs/02-DIRECAO-CRIATIVA.md` | Direção artística e visual |
| `docs/03-UNIVERSO-E-PERSONAGENS.md` | Mundo, cidade, personagens |
| `docs/04-NARRATIVA-E-ESCOLHAS.md` | Estrutura narrativa e escolhas |
| `docs/05-AURA.md` | Conceito de Aura |
| `docs/06-DIRECAO-VISUAL.md` | Direção visual detalhada |
| `docs/07-GAMEPLAY.md` | Sistemas de gameplay |
| `docs/08-ROADMAP.md` | Roadmap do projeto |
| `docs/09-ESCOPO-DO-JOGO.md` | Escopo definido |
| `docs/10-CRONOLOGIA-E-TEMPO.md` | Cronologia de 10 semanas |
| `docs/11-NUCLEO-FAMILIAR.md` | Núcleo familiar |
| `docs/12-PROTAGONISTA.md` | Ficha do protagonista |
| `docs/13-SISTEMA-DE-ESCOLHAS.md` | Sistema de escolhas detalhado |
| `docs/14-ARQUITETURA-TECNICA.md` | Arquitetura técnica completa |
| `docs/15-RELATORIO-PROTOTIPO.md` | Relatório de validação Godot 4.8 |

## 3. Adaptar a Direção Visual

### 3.1. Personagens

- **Estilo**: Anime semi-realista
- **Proporções**: Humanas naturais
- **Expressões**: Sutis, variadas
- **Olhos**: Naturais, sem exageros
- **Roupas/Cabelos**: Naturais, adequados à idade

### 3.2. Cenários

- **Estilo**: Realistas
- **Arquitetura**: Inglesa
- **Materiais**: Naturais
- **Iluminação**: Natural, cinematográfica
- **Ambientes**: Acolhedores, cotidianos, melancólicos

### 3.3. Apresentação no Ren'Py

- Fundos ilustrados de ambientes
- Personagens em camadas sobre os cenários
- Sprites com expressões diferentes
- Transições cinematográficas
- Interface de diálogos personalizada
- **Não**: Tentativa de reproduzir movimentação 3D da versão antiga

## 4. Nova Arquitetura no Ren'Py

### 4.1. Narrativa

- Diálogos via arquivos JSON ou definições inline
- Personagens com `Character` define
- Cenas com fundos e sprites
- Capítulos com transições
- Eventos com condições e consequências

### 4.2. Relacionamentos

- Dicionário `relationships[char_a][char_b].dimension`
- Conhecimento individual por par (ex: `olivia_sabe_sobre_exame`)
- Proximidade e confiança como estados dimensionais (sem pontuação universal)
- Alterações persistentes entre saves

### 4.3. Sistema de Escolhas

Cada escolha importante registra:
- Identificador único
- Cena de origem
- Opção selecionada
- Contexto
- Alterações imediatas
- Consequências adiadas

### 4.4. Rotinas e Eventos

- Rotinas individuais por personagem
- Eventos programados (daily schedule)
- Eventos fora da presença do protagonista
- Condições temporais (hora do dia, período)
- Eventos condicionados a decisões anteriores

### 4.5. Salvamento

- Sistema nativo do Ren'Py (`$ Ren'Py saving`)
- Estados importantes da narrativa preservados
- Compatibilidade de saves entre versões planejada
- Estrutura versionada com migration schema

### 4.6. Aura

- Conceito psicológico e simbólico preservado
- **Não**: Entidade sobrenatural, monstro ou personagem físico
- **Não**: Eventos narrativos definitivos nesta etapa

## 5. Primeiro Protótipo Ren'Py

### 5.1. Conteúdo Inicial

1. ✅ Inicialização correta do Ren'Py
2. ✅ Menu principal personalizado
3. ✅ Cena inicial de demonstração
4. ⏳ Fundo de cenário provisório
5. ⏳ Personagem de demonstração
6. ⏳ Sistema de diálogos
7. ⏳ Duas ou mais opções de escolha
8. ⏳ Registro de escolha em variável persistente
9. ⏳ Demonstração de consequência baseada nessa escolha
10. ⏳ Transições entre cenas
11. ⏳ Sistema de save/load funcional
12. ⏳ Interface visual inicial coerente

### 5.2. Identificação do Protótipo

A cena de demonstração deve ser claramente identificada como **conteúdo técnico provisório**.

Não invente acontecimentos definitivos para a história principal.

Use imagens placeholder identificadas como placeholders quando ainda não existirem assets aprovados.

## 6. Organização do Código

- ✅ Sintaxe compatível com Ren'Py 8.6.2
- ✅ Python apenas quando necessário
- ✅ Sistemas nativos do Ren'Py para diálogos, imagens, telas e escolhas
- ⏅ Evite criar sistemas complexos antes de existir necessidade real
- ✅ Separe narrativa, dados, interface e lógica
- ⏅ Evite duplicação de código
- ⏅ Documente sistemas importantes
- ⏅ Não introduza dependências externas desnecessárias

## 7. Validação Obrigatória

### 7.1. Testes no SDK Ren'Py 8.6.2

- [ ] Validar sintaxe dos scripts
- [ ] Detectar erros de Python
- [ ] Detectar erros de Ren'Py
- [ ] Identificar imagens e arquivos ausentes
- [ ] Testar inicialização do jogo
- [ ] Testar menu principal
- [ ] Testar diálogos
- [ ] Testar escolhas
- [ ] Testar consequências
- [ ] Testar save/load

### 7.2. Execução no Launcher

- [ ] Abrir projeto no launcher do Ren'Py
- [ ] Executar protótipo
- [ ] Verificar funcionamento completo

### 7.3. Critérios de Validação

- [ ] Projeto abre no Ren'Py 8.6.2
- [ ] Menu principal funciona
- [ ] Cena de demonstração funciona
- [ ] Diálogos aparecem corretamente
- [ ] Escolhas alteram estados
- [ ] Consequências condicionais funcionam
- [ ] Save/load funciona
- [ ] Não existam erros críticos conhecidos
- [ ] Documentação reflete estado real
- [ ] Projeto Godot original preservado

## 8. Limites desta Etapa

### 6.1. NÃO implementar ainda:

- Os cinco capítulos completos
- Todos os diálogos definitivos
- Todos os personagens com artes finais
- Todos os cenários
- Finais da história
- Eventos narrativos definitivos da Aura
- Sistemas complexos que não sejam necessários ao protótipo

### 6.2. NÃO inventar conteúdo para preencher lacunas

- História não deve ser inventada
- Personagens não devem ser substituídos por genéricos
- Cenários não devem ser placeholders sem propósito

## 9. Conclusão

A migração inicial só poderá ser considerada aprovada quando:

- [ ] O projeto abrir no Ren'Py 8.6.2
- [ ] O menu principal funcionar
- [ ] A cena de demonstração funcionar
- [ ] Os diálogos aparecerem corretamente
- [ ] As escolhas alterarem estados
- [ ] As consequências condicionais funcionarem
- [ ] O save/load funcionar
- [ ] Não existirem erros críticos conhecidos
- [ ] A documentação refletir o estado real do projeto
- [ ] O projeto antigo do Godot continuar preservado

---

**Próximos passos**: Implementar o protótipo funcional e validar testes.