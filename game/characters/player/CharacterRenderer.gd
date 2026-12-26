# CharacterRenderer.gd - Representação 2D de personagens em 3D
# Gerencia AnimatedSprite3D e sombras

extends Node

# Referência para AnimatedSprite3D
@export var sprite: AnimatedSprite3D

# Referência para sombra (MeshInstance3D com QuadMesh)
@export var shadow: MeshInstance3D = null

# Configuração de animação
@export var default_animation: String = "idle"
@export var flip_h: bool = false

# Estado visual
var _current_state: String = "idle"

func _ready() -> void:
    _initialize_sprite()

func _initialize_sprite() -> void:
    if sprite:
        sprite.flip_h = flip_h
        if default_animation != "":
            sprite.play(default_animation)

func set_animation(animation: String) -> void:
    if sprite and sprite.sprite_frames and sprite.sprite_frames.has_animation(animation):
        if sprite.animation != animation:
            sprite.play(animation)
        _current_state = animation

func set_flip_h(value: bool) -> void:
    if sprite:
        sprite.flip_h = value

func update_shadow_position(character_position: Vector3, character_height: float) -> void:
    if shadow:
        # Posicionar sombra no chão (simples, sem projeção real)
        var shadow_pos := character_position
        shadow_pos.y = 0.1  # Pequena altura para evitar z-fighting
        shadow.global_transform.origin = shadow_pos
        
        # Ajustar tamanho da sombra baseado na altura
        if shadow.mesh is QuadMesh:
            var size := 0.8 * (character_height / 1.7)
            shadow.mesh.size = Vector2(size, size)

func get_current_state() -> String:
    return _current_state

func hide() -> void:
    if sprite:
        sprite.visible = false
    if shadow:
        shadow.visible = false

func show() -> void:
    if sprite:
        sprite.visible = true
    if shadow:
        shadow.visible = true