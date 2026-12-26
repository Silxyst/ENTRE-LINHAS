# ChoiceSystem.gd - Autoload
# Gerencia registro e avaliação de escolhas

extends Node

# Armazena todas as flags definidas por escolhas
var _flags: Dictionary = {}

# Cache para flags de salvamento rápido
var _flag_cache: Array = []

func _ready() -> void:
    # Carregar flags salvas se disponíveis
    pass

func set_flag(flag_id: String, value: bool = true) -> void:
    _flags[flag_id] = value
    _update_cache(flag_id)

func has_flag(flag_id: String) -> bool:
    return _flags.get(flag_id, false)

func get_flag_value(flag_id: String) -> bool:
    return _flags.get(flag_id, false)

func get_saved_flags() -> Dictionary:
    return _flags.duplicate()

func load_flags_from_save(flags: Dictionary) -> void:
    _flags = flags.duplicate()
    _rebuild_cache()

func check_conditions(conditions: Array) -> bool:
    for condition in conditions:
        if not has_flag(condition):
            return false
    return true

func _update_cache(flag_id: String) -> void:
    if flag_id not in _flag_cache:
        _flag_cache.append(flag_id)

func _rebuild_cache() -> void:
    _flag_cache = []
    for key in _flags.keys():
        _flag_cache.append(key)

func clear_flags() -> void:
    _flags.clear()
    _flag_cache.clear()

func get_all_flags() -> Array:
    return _flag_cache.duplicate()

func get_flag_count() -> int:
    return _flags.size()