# 19 — Arquitetura Ren'Py 8.6.2

## Visão Geral

Este documento apresenta a arquitetura técnica proposta para o projeto **ENTRE LINHAS** na plataforma Ren'Py 8.6.2, substituindo a base Godot 4.8 mantendo toda a intenção criativa e narrativa preservada.

## 1. Organização de Diretórios

```
ENTRE-LINHAS/
├── README.md
├── docs/
│   ├── 01-VISAO-GERAL.md
│   ├── 02-DIRECAO-CRIATIVA.md
│   ├── 03-UNIVERSO-E-PERSONAGENS.md
│   ├── 04-NARRATIVA-E-ESCOLHAS.md
│   ├── 05-AURA.md
│   ├── 06-DIRECAO-VISUAL.md
│   ├── 07-GAMEPLAY.md
│   ├── 08-ROADMAP.md
│   ├── 09-ESCOPO-DO-JOGO.md
│   ├── 10-CRONOLOGIA-E-TEMPO.md
│   ├── 11-NUCLEO-FAMILIAR.md
│   ├── 12-PROTAGONISTA.md
│   ├── 13-SISTEMA-DE-ESCOLHAS.md
│   ├── 14-ARQUITETURA-TECNICA.md
│   ├── 15-RELATORIO-PROTOTIPO.md
│   ├── 18-MIGRACAO-REN-PY.md      ← Este documento
│   └── 19-ARQUITETURA-REN-PY.md
├── tasks/
│   ├── plan.md
│   └── todo.md
├── godot_legacy/                   ← Backup integral Godot 4.8
├── renpy/
│   ├── game/
│   │   ├── script.rpy             ← Script principal
│   │   ├── __init__.py            ← Inicialização Python
│   │   ├── options.rpy            ← Tela de opções
│   │   └── saves/                 ← Pasta de saves automática
│   │   ├── characters/            ← Definições de personagem
│   │   ├── scenes/                ← Cenas e transições
│   │   ├── images/                ← Imagens e sprites
│   │   ├── audio/                 ← Áudio e BGM
│   │   ├── gui/                   ← Interface e HUD
│   │   └── data/                  ← Dados e flags
│   ├── options.cfg                ← Configurações do usuário
│   └── renpyclear.txt             ← Limpeza do launcher
├── assets/
│   ├── characters/
│   │   ├── protagonist_base.png
│   │   ├── mother_variants/
│   │   ├── olivia_variants/
│   │   └── ethan_variants/
│   ├── environments/
│   │   ├── living_room.jpg
│   │   ├── college_main_hall.jpg
│   │   ├── high_street.jpg
│   │   └── riverside_park.jpg
│   ├── ui/
│   │   ├── dialogue_bg.png
│   │   ├── choice_button.png
│   │   └── hud_elements.png
│   └── audio/
│       ├── bgm_main.wav
│       ├── se_click.ogg
│       └── aura_effect.mp3
└── migration/
    ├── MIGRATION-REPORT.md
    └── migration.log
```

## 2. Sistema de Personagens

### 2.1. Definições de Personagem

No Ren'Py, personagens são definidos usando o conceito `Character`:

```ren'py
define s = Character("Protagonista", kind=CharacterKind.narrator)
define m = Character("Mãe", kind=CharacterKind.female)
define o = Character("Olivia", kind=CharacterKind.female)
define e = Character("Ethan", kind=CharacterKind.male)
```

### 2.2. Sprites e Expressões

Cada personagem terá múltiplos sprites para expressões diferentes:

```ren'py
image protagonist_happy:
    "assets/characters/protagonist_happy.png"

image protagonist_sad:
    "assets/characters/protagonist_sad.png"

image protagonist_thinking:
    "assets/characters/protagonist_thinking.png"

image mother_default:
    "assets/characters/mother_default.png"

image mother_thinking:
    "assets/characters/mother_thinking.png"

image olivia_default:
    "assets/characters/olivia_default.png"

image olivia_happy:
    "assets/characters/olivia_happy.png"

image ethan_default:
    "assets/characters/ethan_default.png"

image ethan_thinking:
    "assets/characters/ethan_thinking.png"
```

### 2.3. Relações Direcionais

As relações são mantidas em um dicionário global:

```python
# Em python.py ou script.rpy
default _relationships = {
    "protagonist": {
        "mother": {"proximity": 0.8, "trust": 0.7, "knowledge": ["ola_rotina", "casa_organizacao"]},
        "olivia": {"proximity": 0.5, "trust": 0.4, "knowledge": []},
        "ethan": {"proximity": 0.3, "trust": 0.2, "knowledge": []}
    }
}
```

Acesso via função Python:

```ren'py
python:
    def get_proximity(char_a, char_b):
        return _relationships.get(char_a, {}).get(char_b, {}).get("proximity", 0.0)

    def set_proximity(char_a, char_b, value):
        if char_a not in _relationships:
            _relationships[char_a] = {}
        _relationships[char_a][char_b] = _relationships[char_a].get(char_b, {"proximity": 0.0})
        _relationships[char_a][char_b]["proximity"] = value
```

### 2.4. Conhecimento Individual

Flags de conhecimento por par:

```python
default _knowledge = {
    ("protagonist", "mother"): ["rotina_diaria", "localizacao_quarto"],
    ("protagonist", "olivia"): ["nome_professor", "horario_aula"],
    ("protagonist", "ethan"): []
}
```

## 3. Sistema Narrativo

### 3.1. Estrutura de Cenas

As cenas seguem o padrão Ren'Py com rótulos e transições:

```ren'py
label cena_inicial:
    play bg_living_room
    show protagonist_happy
    s "Bem-vindo a ENTRE LINHAS."
    
    menu:
        "Opção A":
            jump rota_a
        "Opção B":
            jump rota_b
```

### 3.2. Diálogos

Os diálogos utilizam o sistema nativo do Ren'Py com `show` e `hide`:

```ren'py
label dialogo_exemplo:
    m "Bom dia. Vamos organizar as caixas do seu quarto hoje."
    
    menu:
        "Concordar e ajudar":
            set flag "ajuda_materna_sim"
            m "Obrigado. Isso significa muito."
            jump continuar
        
        "Preferir focar no meu espaço":
            set flag "ajuda_materna_nao"
            m "Entendo. Talvez mais tarde."
            jump continuar
    
    label continuar:
    s "A manhã segue seu curso."
```

### 3.3. Choices with Consequences

Cada escolha registra identificador, contexto e alterações:

```ren'py
label escolha_exemplo:
    s "Qual é a sua decisão?"
    
    menu:
        "Concordar imediatamente":
            set flag "decisao_sim_imediato"
            "# Consequência imediata"
            s "Entendido. Agirei conforme isso."
            jump continuar
        
        "Refletir antes de decidir":
            set flag "decisao_refletir"
            "# Consequência adiada (será verificada mais tarde)"
            s "Vou pensar sobre isso."
            jump continuar
    
    label continuar:
    "# Mais tarde no jogo..."
    if has_flag("decisao_sim_imediato"):
        "# Consequência específica"
        pass
    if has_flag("decisao_refletir"):
        "# Caminho alternativo"
        pass
```

### 3.4. Eventos Fora da Presença do Protagonist

Scheduler para eventos que ocorrem mesmo quando o jogador não está presente:

```ren'py
# Eventos programados
define _event_scheduler = None

python:
    def schedule_event(event_id, time, callback, persistent=False):
        # Implementação simplificada
        pass
    
    def trigger_outscreen_event(event_id):
        # Eventos que acontecem quando o jogador não está presente
        pass
```

### 3.5. Rotinas Diárias

Cada personagem tem uma rotina que pode ser consultada:

```python
python:
    default _daily_routines = {
        "mother": {
            "morning": "organizar_caixas_e_cafe",
            "afternoon": "check_casa",
            "evening": "jantar_familiar"
        },
        "olivia": {
            "morning": "chegada_escola",
            "afternoon": "estudo_biblioteca",
            "evening": "encontro_familia"
        }
    }
    
    def get_routine(character, period):
        return _daily_routines.get(character, {}).get(period, "rotina_padrao")
```

## 4. Sistema de Salvamento

### 4.1. Estrutura de Saves

O Ren'Py utiliza sistema nativo de saves. A estrutura de dados é versionada:

```python
# Schema de salvamento (versão 1.0.0)
default _save_schema = "1.0.0"

# Estado salvo
default _save_data = {
    "version": _save_schema,
    "current_chapter": 1,
    "current_day": 1,
    "current_period": "morning",
    "player_position": "living_room",  # ou coordenadas
    "flags": _flags.duplicate(),
    "relationships": _relationships.duplicate(),
    "knowledge": _knowledge.duplicate(),
    "occurred_events": []  # Eventos fora de tela
}
```

### 4.2. Funções de Save/Load

```python
python:
    def save_current_game():
        """Salva o estado atual com schema versionado."""
        save_data = {
            "version": _save_schema,
            "current_chapter": current_chapter,
            "current_day": current_day,
            "current_period": current_period,
            "flags": _flags.duplicate(),
            "relationships": _relationships.duplicate(),
            "knowledge": _knowledge.duplicate(),
            "occurred_events": list(_occurred_events)
        }
        renpy.save_game(json.dumps(save_data))
        return True
    
    def load_saved_game(save_data):
        """Carrega um estado salvo validando o schema."""
        global _flags, _relationships, _knowledge, _occurred_events
        
        if save_data.get("version") != _save_schema:
            # Migration logic for old saves
            pass
        
        _flags = save_data.get("flags", {}).duplicate()
        _relationships = save_data.get("relationships", {}).duplicate()
        _knowledge = save_data.get("knowledge", {}).duplicate()
        _occurred_events = save_data.get("occurred_events", [])
        
        current_chapter = save_data.get("current_chapter", 1)
        current_day = save_data.get("current_day", 1)
        current_period = save_data.get("current_period", "morning")
        
        return True
```

## 5. Sistema de Aura ( Conceito Psicológico )

### 5.1. Definição

A Aura não é uma entidade sobrenatural ou física no universo de ENTRE LINHAS. Ela representa:

- **Isolamento**: Sensação de estar separado dos outros
- **Resentimento**: Amargura por eventos passados não resolvidos
- **Autonegação**: Descuidar de próprias necessidades
- **Desconexão**: Falta de conexão emocional com o entorno

### 5.2. Manifestation

A Aura se manifesta através:

- **Sintomas psicológicos** no diálogo e comportamento do personagem
- **Efeitos atmosféricos** em cenas (iluminação, sons, texto)
- **Decisões do jogador** que afetam o nível de Aura
- **Relações** que podem aumentar ou diminuir os aspectos da Aura

### 5.3. Sistema de Níveis

```python
default _aura_levels = {
    "isolation": 0.0,    # 0.0 a 1.0
    "resentment": 0.0,   # 0.0 a 1.0
    "self_negation": 0.0,# 0.0 a 1.0
    "disconnection": 0.0 # 0.0 a 1.0
}

def update_aura(aspect, value):
    """Atualiza um aspecto da Aura, limitando entre 0.0 e 1.0."""
    current = _aura_levels.get(aspect, 0.0)
    _aura_levels[aspect] = max(0.0, min(1.0, current + value))
```

### 5.3. Efeitos da Aura

- Níveis altos de `isolation` afetam quais escolhas estão disponíveis
- Níveis altos de `resentment` podem causar diálogos mais amargos
- Níveis altos de `self_negation` podem impedir certas ações de autocuidado
- Níveis altos de `disconnection` podem afetar relações com outros personagens

## 6. Interface do Usuário

### 5.1. Diálogo UI

Interface personalizada para diálogos:

```ren'py
screen dialogue_screen():
    tag menu
    
    window:
        "ENTRE LINHAS"
        vbox:
            text id dialogue_text
    
    hbox:
        menu:
            "Continuar"
            return
```

### 5.2. Choice UI

Interface para escolhas:

```ren'py
screen choice_screen(choices, callback):
    tag menu
    
    vbox:
        text "Escolha uma opção:"
        hbox:
            button "Opção 1":
                jump callback["opcao1"]
            button "Opção 2":
                jump callback["opcao2"]
    
    hbox:
        button "Cancelar":
            return
```

## 7. Áudio

### 7.1. BGM (Background Music)

```ren'py
music bgm_main:
    "assets/audio/bgm_main.mp3"

music bgm_school:
    "assets/audio/bgm_school.mp3"

music bgm_emotional:
    "assets/audio/bgm_emotional.mp3"
```

### 7.2. SFX (Sound Effects)

```ren'py
sound se_click:
    "assets/audio/se_click.ogg"

sound se_sigh:
    "assets/audio/se_sigh.ogg"

sound se_aura:
    "assets/audio/aura_effect.mp3"
```

### 7.3. Aura Audio Effects

Quando a Aura está presente, efeitos de áudio sutis podem ser reproduzidos:

```ren'py
if _aura_levels["isolation"] > 0.5:
    play sound se_aura fadein 0.5
```

## 8. Roadmap da Migração

### Fase 1: Protótipo Base (Concluída)

- [x] Estrutura de pastas criada
- [x] Script inicial funcionando
- [x] Menu principal criado
- [x] Sistema de flags implementado
- [x] Diálogos básicos funcionando
- [x] Sistema de save/load básico

### Fase 2: Conteúdo Narrativo

- [ ] Os cinco capítulos completos
- [ ] Todos os diálogos definitivos
- [ ] Todos os personagens com artes finais
- [ ] Todos os cenários ilustrados
- [ ] Finais da história

### Fase 3: Sistemas Avançados

- [ ] Sistema de Aura completo
- [ ] Sistema de relacionamentos avançado
- [ ] Eventos fora da presença do protagonista
- [ ] Replay de capítulos
- [ ] Nova apresentação técnica

### Fase 4: Polimento e Launch

- [ ] QA em todas as rotas
- [ ] Otimização de desempenho
- [ ] Build para desktop/mobile
- [ ] Publicação na itch.io/Steam

---

**Documento gerado**: 22/12/2026  
**Versão**: 1.0.0 (planejamento inicial)  
**Próxima revisão**: Após implementação do protótipo