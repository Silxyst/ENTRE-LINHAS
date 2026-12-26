# 14 — Arquitetura Técnica

## Visão Geral

Este documento apresenta a análise técnica e a proposta de arquitetura para **ENTRE LINHAS**, um jogo narrativo single-player para PC desenvolvido em Godot 4.

---

## 1. Análise Geral do Projeto

### 1.1 Estrutura Atual

O projeto está na **primeira etapa de implementação** (Fundação visual e movimentação).

- **Documentação criativa**: 15 documentos (01-15) que definem visão, narrativa, personagens, mundo e mecânicas
- **Código**: Estrutura inicial implementada na pasta `game/`
  - Autoloads configurados (GameState, SaveManager, DialogueManager, ChoiceSystem, EventManager)
  - Sistema de personagem com CharacterBody3D + AnimatedSprite3D
  - Cenário 3D de teste criado
- **Assets**: Recursos provisórios (sem assets pagos)

### 1.2 Principais Sistemas Necessários

| Sistema | Descrição | Complexidade |
|---------|-----------|--------------|
| **Gerenciamento de Cenas/Capítulos** | Sistema para carregar, descarregar e sincronizar capítulos com estados persistentes | Média |
| **Sistema de Cronologia** | Gerenciamento de dias, períodos (manhã/tarde/noite), eventos fora de tela | Média-Alta |
| **Sistema de Diálogos** | Interface de conversas com escolhas, personagens múltiplos | Alta |
| **Sistema de Escolhas e Consequências** | Flags, estados relacionais, persistência de decisões | Alta |
| **Gerenciamento de Relacionamentos** | Dimensões: Conhecimento, Proximidade, Confiança (direccionais) | Média-Alta |
| **Sistema de Estados de Personagens** | Personalidades, hábitos, rotinas, objetivos | Média-Alta |
| **Sistema de Eventos** | Eventos programados, estados fora de tela | Média |
| **Sistema de Conhecimento** | O que cada personagem sabe de cada outro | Média |
| **Sistema de Salvamento** | Salvar/carregar estados com versão de schema | Média |
| **Replay de Capítulos** | Sessões separadas que não sobrescrevem save principal | Média |
| **Sistema de Interação** | Objetos, ambientes, pontos de interesse | Baixa-Média |
| **Câmera 3D Lateral** | Controle de câmera para personagens em ambiente 3D | Média |
| **Personagens 3D com sprites 2D** | Integração de sprites 3D em ambientes 3D | Média-Alta |
| **Interface** | Menus, diálogos, HUD | Média |
| **Áudio** | Ambientação, música, VFX de Aura | Média |

### 1.3 Possíveis Dificuldades Técnicas

1. **Sprite 3D com animações 2D**: Personagens com sprites 2D em ambiente 3D requerem spritesheet + UV ou AnimatedSprite3D
2. **Sincronização temporal**: Personagens têm rotinas autônomas que devem ser consistentes com escolhas do jogador
3. **Consequências persistentes**: Sistema de flags e estados deve ser robusto para evitar contradições
4. **Múltiplas perspectivas**: Cenas de outros personagens precisam consultar o mesmo estado global

---

## 2. Proposta de Arquitetura

### 2.1 Correção da Integração 2D/3D

A correção proposta utiliza **`CharacterBody3D`** para todos os aspectos técnicos, com representação visual 2D:

#### Solução: Sprite 3D com animações 2D

```
CharacterBody3D (movimento, colisões)
    │
    └── AnimatedSprite3D (representação visual)
            │
            └── SpriteFrames (spritesheet 2D)
```

**Vantagens:**
- CharacterBody3D oferece física 3D completa
- AnimatedSprite3D permite animações 2D em ambiente 3D
- UV tiling permite spritesheet com múltiplos frames
- Integração natural com Camera3D

**Limitações:**
- Animações 2D podem não ter profundidade real
- Sombra projetada pode exigir setup adicional
- Iluminação afeta mais o visual (configurável via material)

Alternativa: **Sprite3D único** para personagens estáticos (sem animação), com animações via modulação de UV ou frame-by-frame predefinido.

### 2.2 Arquitetura Modular (Sem Duplicação)

```
┌─────────────────────────────────────────────────────────────────┐
│                        Main Scene                               │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐           │
│  │   Gameplay   │  │  Narrative   │  │   Camera     │           │
│  │    State     │  │    Engine    │  │    System    │           │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘           │
│         │                 │                 │                   │
│         └────────┬────────┴────────┬────────┘                   │
│                  │                 │                              │
│  ┌──────────────▼──────┐  ┌──────▼──────────────┐              │
│  │   World Manager     │  │    Dialogue System  │              │
│  │  (Chapters/Days)    │  │   (Choices UI)      │              │
│  └─────────────────────┘  └─────────────────────┘              │
│                  │                 │                              │
│  ┌──────────────▼──────┐  ┌──────▼──────────────┐              │
│  │   Character Sims    │  │   Relationship DB   │              │
│  │  (Agn'ty/States)    │  │ (Dimensional states)│              │
│  └─────────────────────┘  └─────────────────────┘              │
│                  │                 │                              │
│  ┌──────────────▼─────────────────▼──────────────┐              │
│  │              Save System                       │              │
│  │  (Versioned JSON + Schema Migration)          │              │
│  └───────────────────────────────────────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

### 2.3 Organização de Autoloads (Sem Duplicação)

| Autoload | Responsabilidade | Localização |
|----------|-------------------|-------------|
| `GameState` | Estado global (capítulo, dia, progresso) | `autoload/GameState.gd` |
| `SaveManager` | Persistência de dados | `autoload/SaveManager.gd` |
| `EventManager` | Sistema de eventos com prioridades | `autoload/EventManager.gd` |
| `DialogueManager` | Gerenciamento de diálogos | `autoload/DialogueManager.gd` |
| `ChoiceSystem` | Registro e avaliação de escolhas | `autoload/ChoiceSystem.gd` |

**Nota:** Não há necessidade de classes-base separadas. Cada sistema autoload é autossuficiente e pode exportar interfaces comuns via `class_name` se necessário.

### 2.4 Estrutura de Diretórios (Corrigida)

```
game/
├── main.tscn                          # Cena principal
├── autoload/                          # Singletons globais
│   ├── GameState.gd                   # Estado global (auto-load)
│   ├── SaveManager.gd                 # Sistema de save (auto-load)
│   ├── EventManager.gd                # Gerenciador de eventos (auto-load)
│   ├── DialogueManager.gd             # Gerenciamento de diálogos (auto-load)
│   └── ChoiceSystem.gd                # Registro de escolhas (auto-load)
│
├── characters/                        # Personagens
│   ├── CharacterData.gd
│   ├── CharacterController.gd         # CharacterBody3D base
│   ├── CharacterAI.gd
│   ├── CharacterRenderer.gd           # Lógica de Sprite3D/AnimatedSprite3D
│   ├── player/                        # Protagonista
│   │   ├── PlayerController.gd        # Extension of CharacterController
│   │   └── PlayerData.gd
│   └── npcs/                          # NPCs
│       ├── Olivia.gd
│       ├── Ethan.gd
│       └── ...                        # Scripts para cada NPC
│
├── narrative/                         # Sistema narrativo
│   ├── ChapterManager.gd
│   ├── AuraSystem.gd
│   └── dialogue/                       # Arquivos de diálogo (JSON)
│       ├── chapter1/
│       │   ├── morning.dialogue.json
│       │   └── college.dialogue.json
│       └── shared.dialogue.json
│
├── world/                             # Mundo e ambiente
│   ├── WorldManager.gd
│   ├── TimeSystem.gd
│   ├── InteractionSystem.gd
│   └── scenes/                       # Cenas 3D
│       ├── Home/
│       │   ├── LivingRoom.tscn
│       │   └── Bedroom.tscn
│       ├── College/
│       │   ├── MainHall.tscn
│       │   └── Classroom.tscn
│       └── Westbridge/
│           ├── HighStreet.tscn
│           └── RiversidePark.tscn
│
├── ui/                                # Interface do usuário
│   ├── menus/
│   │   ├── MainMenu.tscn
│   │   ├── SaveMenu.tscn
│   │   └── SettingsMenu.tscn
│   ├── dialogue/
│   │   ├── DialogueUI.tscn
│   │   └── ChoicePopup.tscn
│   ├── hud/
│   │   ├── HUD.tscn
│   │   └── Clock.tscn
│   └── UIController.gd
│
├── tests/                             # Testes automatizados
│   ├── TestSaveSystem.gd
│   ├── TestDialogue.gd
│   └── TestIntegration.gd
│
└── resources/                         # Recursos não-code
    ├── characters/
    │   ├── protagonist.tres
    │   └── olivia.tres
    └── aura/
        └── effects.tres
```

---

## 3. Sistema de Diálogos em JSON

### 3.1 Estrutura de Arquivos

```json
{
  "id": "ch1_morning_01",
  "version": "1.0.0",
  "location": "home_livingroom",
  "time": "morning",
  "participants": ["protagonist", "mother"],
  "required_flags": [],
  "blocks": [
    {
      "id": "block_01",
      "speaker": "mother",
      "text": "Vamos organizar as caixas do seu quarto hoje.",
      "conditions": [],
      "effects": []
    },
    {
      "id": "block_02",
      "speaker": "protagonist",
      "text": "Agora? Ainda preciso empacotar os livros.",
      "conditions": [],
      "effects": []
    },
    {
      "id": "block_03",
      "speaker": "choice",
      "choices": [
        {
          "text": "Concordar e ajudar",
          "flag_set": "ajuda_materna_sim",
          "required_flags": []
        },
        {
          "text": "Preferi focar no meu espaço",
          "flag_set": "ajuda_materna_nao",
          "required_flags": []
        }
      ]
    }
  ],
  "metadata": {
    "author": "ENTRE_LINHAS",
    "status": "prototype"
  }
}
```

### 3.2 Validação e Tratamento de Erros

- **Schema validation**: Verificar estrutura JSON antes de carregar
- **Missing conditions**: Se flag requerida não existe, considerar como `false`
- **Unknown speakers**: Substituir por texto padrão ou pular linha
- **Invalid choices**: Desabilitar ou remover escolhas disponíveis

**Nota:** Exemplos de diálogo em testes são conteúdo fictício exclusivamente para validação técnica, sem incorporá-los à história oficial.

---

## 4. Preservação da Complexidade Narrativa

O sistema preserva todos os elementos criativos definidos:

| Elemento | Implementação |
|----------|---------------|
| **Relacionamentos direcionais** | Dicionário `relationships[char_a][char_b].dimension` |
| **Conhecimento individual** | Flags específicas por par (ex: `olivia_sabe_sobre_exame`) |
| **Consequências imediatas/adiadas** | Flags com timestamp + event schedules |
| **Estados individuais** | CharacterState.gd (state machine) |
| **Eventos fora de tela** | Scheduler que dispara quando o jogador está ausente |
| **Rotinas planejadas** | DailySchedule.gd com check-ins |
| **Flags de acontecimentos** | Set de strings com namespace |
| **Estados internos do protagonista** | AuraSystem (isolation, resentment, self-negation, disconnection) |
| **Ramificações controladas** | Branching narrative com reconvergência |

---

## 5. Ordem de Desenvolvimento (Protótipo)

### Primeira Etapa: Fundação visual e movimentação (AUTORIZADO)

1. **Projeto Godot inicializável** - Estrutura base de pastas
2. **Cenário 3D de teste** - LivingRoom.tscn com objetos básicos
3. **Personagem 2D no cenário 3D** - Player como CharacterBody3D + AnimatedSprite3D
4. **Câmera lateral** - Camera3D com following suave
5. **Movimentação e colisões** - CharacterBody3D com limites do ambiente
6. **Sombra visual simples** - Sombra falsa projetada no chão

### Fase 2: Sistema Narrativo (Sobre apresentação)

7. **Sistema de diálogos** - DialogueManager carregando JSON
8. **Escolha com consequência** - ChoiceSystem registrando flags
9. **Salvamento e carregamento** - SaveManager persistindo estado
10. **Testes de integração** - Verificar caminhos críticos

---

## 6. Estimativa de Complexidade

| Componente | Esforço | Risco |
|------------|---------|-------|
| Save System | Médio | Baixo |
| Movimentação 3D | Médio | Médio |
| Sprite 3D/Anim | Médio-Alto | Médio |
| Câmera Lateral | Baixo-Médio | Baixo |
| Diálogo JSON | Médio | Baixo |
| Escolhas | Alto | Alto |
| **Total Estimado** | **Muito Alto** | - |

---

## 7. Decisões Técnicas Aprovadas

- **Versão Godot**: Última versão estável da Godot 4.x (a ser definida no início do desenvolvimento)
- **Formato de diálogo**: JSON (protótipo)
- **Personagens**: IDs temporários até nomes definidos
- **Integração 2D/3D**: CharacterBody3D + AnimatedSprite3D
- **Não reduzir escopo criativo** para fins técnicos
- **Sombra**: Sombra falsa simples no chão (projeção 2D como plano com cor escura)

---

## 8. Perguntas Pendentes (após primeira etapa)

1. **Pipeline de animações 2D** - AnimatedSprite3D ou Sprite3D com modulação de UV?
2. **Sombra projetada** - Usar ShadowPlane ou projeção via material?

**Nota após primeira etapa:** Decisão sobre sombra falsa simples foi aprovada para protótipo inicial.

---

## 9. Arquivos Criados (Primeira Etapa - Concluído)

- [x] `game/autoload/GameState.gd`
- [x] `game/autoload/SaveManager.gd`
- [x] `game/autoload/DialogueManager.gd`
- [x] `game/autoload/ChoiceSystem.gd`
- [x] `game/autoload/EventManager.gd`
- [x] `game/main.tscn`
- [x] `game/characters/CharacterController.gd`
- [x] `game/characters/CharacterRenderer.gd`
- [x] `game/characters/player/PlayerController.gd`
- [x] `game/world/scenes/Home/LivingRoom.tscn`

---

## 10. Referências

- Documento 01-13: Fundamentos narrativos e criativos
- Godot 4 Documentation: https://docs.godotengine.org/