# PlayerController.gd - Controle do protagonista
# Extensão de CharacterController com lógica específica do jogador

extends CharacterController

class_name PlayerController

# Referência para renderer - definida em _ready via get_node
@onready var renderer: CharacterRenderer = $CharacterRenderer

# Configuração inicial
@export var move_speed: float = 4.0
@export var run_speed_multiplier: float = 1.5

func _ready() -> void:
    speed = move_speed
    renderer.default_animation = "idle"
    renderer.flip_h = false
    
    # Configurar sprite frames se disponível
    if renderer.sprite and renderer.sprite.sprite_frames:
        pass  # SpriteFrames já configurado no editor

func _process(delta: float) -> void:
    _update_visual_state(delta)
    _update_shadow()

func _physics_process(delta: float) -> void:
    _process_movement(delta)
    move_and_slide()
    _update_player_rotation()

func _process_movement(delta: float) -> void:
    # Movimento apenas no plano X-Z (2D lateral em 3D)
    var input := _get_input()
    
    # Aplicar aceleração
    velocity_2d = velocity_2d.lerp(input * speed, 10.0 * delta)
    
    # Converter para 3D (ignorar eixo Y)
    velocity = Vector3(velocity_2d.x, 0, velocity_2d.y)

func _get_input() -> Vector2:
    var input_vector := Vector2.ZERO
    
    # Input via InputMap (actions definidas em project.godot: move_left, move_right, move_up, move_down, run)
    input_vector.x = Input.get_action_strength("move_right") - Input.get_action_strength("move_left")
    input_vector.y = Input.get_action_strength("move_down") - Input.get_action_strength("move_up")
    
    return input_vector.normalized()

func _update_player_rotation() -> void:
    # Rotacionar sprite baseado na direção de movimento
    if velocity_2d.x != 0:
        # Inverter flip_h baseado na direção
        renderer.flip_h = velocity_2d.x < 0
        renderer.set_flip_h(renderer.flip_h)

func _update_visual_state(delta: float) -> void:
    # Atualizar animação baseada no movimento
    var speed := velocity_2d.length()
    
    if speed > 0.1:
        if Input.is_action_pressed("run"):
            renderer.set_animation("run")
        else:
            renderer.set_animation("walk")
    else:
        renderer.set_animation("idle")

func _update_shadow() -> void:
    # Atualizar posição da sombra
    renderer.update_shadow_position(global_transform.origin, 1.7)

func get_position_3d() -> Vector3:
    return global_transform.origin

func set_position_3d(pos: Vector3) -> void:
    global_transform.origin = pos