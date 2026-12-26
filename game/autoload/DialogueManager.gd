# GDScript type inference warnings are promoted to errors by project settings
# See: Project Settings → GDScript → Validation → Warnings as Errors

# DialogueManager.gd - Autoload
# Gerencia diálogos via arquivos JSON

extends Node

# Referência para UI (atribuído via inspecção ou código)
@export var dialogue_ui: Node = null

# Estado do diálogo
var current_dialogue: Dictionary = {}
var current_block_index: int = 0
var is_active: bool = false

func _ready() -> void:
    pass

func start_dialogue(dialogue_path: String) -> bool:
    var file := FileAccess.open(dialogue_path, FileAccess.READ)
    if not file:
        push_error("DialogueManager: Arquivo não encontrado: " + dialogue_path)
        return false
    
    var content := file.get_as_text()
    file.close()
    
    var data: Dictionary = JSON.parse_string(content)
    if data.has("error") and data["error"] != OK:
        push_error("DialogueManager: JSON inválido em: " + dialogue_path)
        return false
    
    current_dialogue = data.result
    current_block_index = 0
    is_active = true
    
    # Verificar requisitos de flags
    if not _check_required_flags():
        is_active = false
        return false
    
    _show_current_block()
    return true

func _check_required_flags() -> bool:
    if current_dialogue.has("required_flags"):
        # Acessar ChoiceSystem via nó /root
        var choice_system = get_node("/root/ChoiceSystem")
        var flags: Array = current_dialogue.get("required_flags", [])
        for i in range(flags.size()):
            var flag: String = flags[i]
            if not choice_system.has_flag(flag):
                return false
    return true

func _show_current_block() -> void:
    if not is_active:
        return
    
    var blocks: Array = current_dialogue.get("blocks", [])
    if current_block_index >= blocks.size():
        end_dialogue()
        return
    
    var block = blocks[current_block_index]
    var speaker: String = block.get("speaker", "")
    var text: String = block.get("text", "")
    
    if speaker == "choice":
        _show_choices(block.get("choices", []))
    else:
        _display_text(speaker, text)

func _show_choices(choices: Array) -> void:
    if choices.size() == 0:
        current_block_index += 1
        _show_current_block()
        return
    
    if dialogue_ui and dialogue_ui.has_method("show_choices"):
        dialogue_ui.show_choices(choices, Callable(self, "_on_choice_selected"))

func _display_text(speaker: String, text: String) -> void:
    if dialogue_ui and dialogue_ui.has_method("display_text"):
        dialogue_ui.display_text(speaker, text)

func _on_choice_selected(choice: Dictionary) -> void:
    var flag: String = choice.get("flag_set", "")
    if flag != "":
        # Acessar ChoiceSystem via nó /root
        var choice_system = get_node("/root/ChoiceSystem")
        choice_system.set_flag(flag)
    
    current_block_index += 1
    _show_current_block()

func end_dialogue() -> void:
    is_active = false
    current_dialogue = {}
    current_block_index = 0
    if dialogue_ui and dialogue_ui.has_method("hide"):
        dialogue_ui.hide()

func load_dialogue_json(path: String) -> Dictionary:
    var file := FileAccess.open(path, FileAccess.READ)
    if not file:
        return _get_empty_dialogue()
    
    var content := file.get_as_text()
    file.close()
    
    var data: Dictionary = JSON.parse_string(content)
    if data.has("error") and data["error"] == OK:
        return data.result
    return _get_empty_dialogue()

func _get_empty_dialogue() -> Dictionary:
    return {
        "id": "empty",
        "blocks": [],
        "participants": []
    }