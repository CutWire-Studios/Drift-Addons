#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform sampler2D background;
uniform vec2 u_resolution;
uniform float backgroundBlur;

void main() {
    float sigma = max(backgroundBlur * 0.01 * min(u_resolution.x, u_resolution.y) * 0.5, 0.5);
    vec4 acc = vec4(0.0);
    float wsum = 0.0;
    for (int i = -12; i <= 12; ++i) {
        float x = float(i) / 12.0 * 2.5 * sigma;
        float w = exp(-0.5 * (x * x) / (sigma * sigma));
        vec4 b = texture(background, v_texCoord + vec2(x / u_resolution.x, 0.0));
        acc += vec4(b.rgb * b.a, b.a) * w;
        wsum += w;
    }
    fragColor = acc / wsum;
}
