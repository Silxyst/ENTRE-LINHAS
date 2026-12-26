# InputSetup.gd - Configurações de input
# InputMap já configurado via project.godot
# Este autoload apenas verifica se as ações necessárias estão disponíveis

extends Node

func _ready() -> void:
    # InputActions já configurados em project.godot
    # Apenas verificar existência
    var required_actions := ["move_left", "move_right", "move_up", "move_down", "ui_left", "ui_right", "ui_up", "ui_down", "run"]
    
    for action in required_actions:
        if not InputMap.has_action(action):
            print("INPUT WARNING: Ação '" + action + "' não encontrada no InputMap")