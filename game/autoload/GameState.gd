# GameState.gd - Autoload
# Gerencia o estado global do jogo (capítulo, dia, progresso)

extends Node

# Estado atual do jogo
var current_chapter: int = 1
var current_day: int = 1
var current_period: String = "morning"  # morning, afternoon, evening, night

# Progresso do jogador
var player_position: Vector3 = Vector3.ZERO
var has_started: bool = false

func _ready() -> void:
    # Inicializar estado padrão
    pass

func save_state() -> Dictionary:
    return {
        "version": "1.0.0",
        "current_chapter": current_chapter,
        "current_day": current_day,
        "current_period": current_period,
        "player_position": player_position,
        "has_started": has_started
    }

func load_state(data: Dictionary) -> void:
    current_chapter = data.get("current_chapter", 1)
    current_day = data.get("current_day", 1)
    current_period = data.get("current_period", "morning")
    var pos_data = data.get("player_position", Vector3.ZERO)
    # Vector3 pode vir como Dictionary com x,y,z ou como Vector3
    if typeof(pos_data) == TYPE_DICTIONARY:
        player_position = Vector3(pos_data.get("x", 0), pos_data.get("y", 0), pos_data.get("z", 0))
    else:
        player_position = pos_data
    has_started = data.get("has_started", false)