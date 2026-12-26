# GDScript often uses warnings-as-errors project setting; pragmas can suppress specific warnings
# WARNING: These type inference warnings are promoted to errors by project settings

# SaveManager.gd - Autoload
# Gerencia a persistência de dados do jogo

extends Node

const SAVE_DIR := "user://saves/"
const SAVE_FILE := "savegame.json"

func _ready() -> void:
    # Criar diretório de saves se não existir
    var dir := DirAccess.open(SAVE_DIR)
    if dir:
        dir.make_dir_absolute(SAVE_DIR)

func save_game() -> bool:
    var save_path := SAVE_DIR + SAVE_FILE
    var save_data := _gather_save_data()
    
    var file := FileAccess.open(save_path, FileAccess.WRITE)
    if file:
        file.store_string(JSON.stringify(save_data, "\t"))
        file.close()
        return true
    return false

func load_game() -> Dictionary:
    var save_path := SAVE_DIR + SAVE_FILE
    
    if not FileAccess.file_exists(save_path):
        return _get_default_save()
    
    var file := FileAccess.open(save_path, FileAccess.READ)
    if file:
        var content := file.get_as_text()
        file.close()
        var data: Dictionary = JSON.parse_string(content)
        if data.has("error") and data["error"] == OK:
            return data
    return _get_default_save()

func _gather_save_data() -> Dictionary:
    var data: Dictionary = {}
    
    # Estado global - acessar via nó /root/GameState
    var game_state_node = get_node("/root/GameState")
    if game_state_node.has_method("save_state"):
        var game_state = game_state_node.save_state()
        # Obter posição do jogador - pode vir como Vector3 ou Dictionary
        var player_pos = game_state.get("player_position", Vector3.ZERO)
        # Armazenar posição - Godot 4 converte Vector3 para dicionário no JSON automaticamente
        data["player_position"] = player_pos
    
    # Flags de escolhas - acessar via nó /root/ChoiceSystem
    var choice_system = get_node("/root/ChoiceSystem")
    if choice_system:
        data["choices"] = choice_system.get_saved_flags()
    
    return data

func _get_default_save() -> Dictionary:
    return {
        "version": "1.0.0",
        "game_state": {
            "current_chapter": 1,
            "current_day": 1,
            "current_period": "morning",
            "player_position": Vector3.ZERO,
            "has_started": false
        },
        "choices": {}
    }