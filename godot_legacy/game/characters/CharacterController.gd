# CharacterController.gd - Base para personagens
# Extensão de CharacterBody3D com movimentação lateral

extends CharacterBody3D

class_name CharacterController

# Configurações de movimento
@export var speed: float = 4.0
@export var acceleration: float = 10.0

# Estado interno
var velocity_2d: Vector2 = Vector2.ZERO

func _physics_process(delta: float) -> void:
    _process_movement(delta)
    move_and_slide()

func _process_movement(delta: float) -> void:
    # Movimento apenas no plano X-Z (2D lateral em 3D)
    var input := _get_input()
    
    # Aplicar aceleração
    velocity_2d = velocity_2d.lerp(input * speed, acceleration * delta)
    
    # Converter para 3D (ignorar eixo Y)
    velocity = Vector3(velocity_2d.x, 0, velocity_2d.y)

func _get_input() -> Vector2:
    var input_vector := Vector2.ZERO
    
    # Input WASD ou Setas
    input_vector.x = Input.get_action_strength("ui_right") - Input.get_action_strength("ui_left")
    input_vector.y = Input.get_action_strength("ui_down") - Input.get_action_strength("ui_up")
    
    return input_vector.normalized()

func move_to(position: Vector3) -> void:
    # Mover personagem para posição específica (sem câmera)
    global_transform.origin = position
    velocity_2d = Vector2.ZERO

func get_floor_position() -> float:
    # Retornar altura do chão (placeholder)
    return global_transform.origin.y

func get_velocity_2d() -> Vector2:
    return velocity_2d

func is_moving() -> bool:
    return velocity_2d.length() > 0.1