#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform float mode; uniform float side; uniform float threshold; uniform float softness;
uniform float amount; uniform vec3 tintColor;
void main() {
    vec4 src = texture(u_currentTexture, v_texCoord);
    vec3 c = src.rgb;
    float s = max(softness, 1e-4);
    vec3 v = mode < 0.5 ? c : vec3(dot(c, vec3(0.2126, 0.7152, 0.0722)));
    vec3 m = smoothstep(vec3(threshold - s), vec3(threshold + s), v);
    if (side > 0.5) m = 1.0 - m;
    vec3 inv = (1.0 - c) * tintColor;
    vec3 res = mix(c, inv, m);
    fragColor = vec4(mix(c, res, amount), src.a);
}
