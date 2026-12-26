# EventManager.gd - Autoload
# Gerencia eventos e sistemas de disparo

extends Node

# Sinal para eventos genéricos
signal event_fired(event_id: String, data: Dictionary)

# Registro de eventos ativos
var _events: Dictionary = {}

func _ready() -> void:
    pass

func fire_event(event_id: String, data: Dictionary = {}) -> void:
    _events[event_id] = true
    emit_signal("event_fired", event_id, data)

func has_event_occurred(event_id: String) -> bool:
    return _events.get(event_id, false)

func get_event_data(event_id: String) -> Dictionary:
    return _events.get(event_id, {})

func clear_event(event_id: String) -> void:
    if _events.has(event_id):
        _events.erase(event_id)