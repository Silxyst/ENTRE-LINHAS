// Shader simples para sombra de personagem
// Sombra falsa projetada no chão

shader_type spatial;
render_mode unshaded, cull_back;

uniform vec4 shadow_color : hint_color = vec4(0.0, 0.0, 0.0, 0.5);
uniform float shadow_intensity = 0.7;

void vertex() {
    // Simplesmente projetar no plano
    VERTEX.y = 0.0;
}

void fragment() {
    ALBEDO = shadow_color.rgb;
    ALPHA = shadow_color.a * shadow_intensity;
}