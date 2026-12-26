# GameEntry.gd - Ponto de entrada do jogo
# Inicializa o projeto Godot (autoloads já configurados no project.godot)

extends Node

func _ready() -> void:
    # Autoloads já são carregados via project.godot
    # Apenas inicializar estado inicial
    print("ENTRE LINHAS - Protótipo Técnico")
    print("Fundação visual e movimentação inicializada.")
    
    # Verificar se já existe estado salvo
    # Se não, criar novo jogo