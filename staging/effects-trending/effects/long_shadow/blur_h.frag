#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform vec2 u_resolution;
uniform vec4 u_contentRect;
uniform float softness;

void main() {
    vec2 content = u_resolution * (u_contentRect.zw - u_contentRect.xy);
    float sigma = 0.4 * softness * 0.01 * min(content.x, content.y);
    if (sigma < 0.3) {
        fragColor = texture(u_currentTexture, v_texCoord);
        return;
    }
    float acc = 0.0, wsum = 0.0;
    for (int i = -8; i <= 8; ++i) {
        float x = float(i) / 8.0 * 2.0 * sigma;
        float w = exp(-0.5 * (x * x) / (sigma * sigma));
        acc += texture(u_currentTexture, v_texCoord + vec2(x / u_resolution.x, 0.0)).a * w;
        wsum += w;
    }
    fragColor = vec4(0.0, 0.0, 0.0, acc / wsum);
}
