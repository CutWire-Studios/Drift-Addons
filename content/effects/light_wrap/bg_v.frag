#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform vec2 u_resolution;
uniform float backgroundBlur;

void main() {
    float sigma = max(backgroundBlur * 0.01 * min(u_resolution.x, u_resolution.y) * 0.5, 0.5);
    vec4 acc = vec4(0.0);
    float wsum = 0.0;
    for (int i = -12; i <= 12; ++i) {
        float y = float(i) / 12.0 * 2.5 * sigma;
        float w = exp(-0.5 * (y * y) / (sigma * sigma));
        acc += texture(u_currentTexture, v_texCoord + vec2(0.0, y / u_resolution.y)) * w;
        wsum += w;
    }
    fragColor = acc / wsum;
}
