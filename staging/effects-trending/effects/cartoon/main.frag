#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform sampler2D u_texture1;
uniform float levels; uniform float bandSoftness; uniform float saturation;
uniform float lineStrength; uniform vec3 lineColor;
void main() {
    vec4 src = texture(u_currentTexture, v_texCoord);
    vec3 c = src.rgb;
    float L = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float n = max(floor(levels + 0.5) - 1.0, 1.0);
    float x = L * n;
    float i = floor(x);
    float hw = max(bandSoftness * 0.5, 0.01);
    float q = clamp((i + smoothstep(0.5 - hw, 0.5 + hw, fract(x))) / n, 0.0, 1.0);
    c += q - L;
    float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = clamp(mix(vec3(g), c, saturation), 0.0, 1.0);
    float m = texture(u_texture1, v_texCoord).r * lineStrength;
    fragColor = vec4(mix(c, lineColor, m), src.a);
}
