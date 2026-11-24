#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform vec2 u_resolution;
uniform vec4 u_contentRect;
uniform float blur; uniform float spread;

void main() {
    vec2 content = u_resolution * (u_contentRect.zw - u_contentRect.xy);
    float m = min(content.x, content.y);
    float sigma = max(0.5 * max(blur, abs(spread)) * 0.01 * m, 0.0) + 0.6;
    float acc = 0.0, wsum = 0.0;
    for (int i = -10; i <= 10; ++i) {
        float x = float(i) / 10.0 * 2.5 * sigma;
        float w = exp(-0.5 * (x * x) / (sigma * sigma));
        acc += texture(u_currentTexture, v_texCoord + vec2(x / u_resolution.x, 0.0)).a * w;
        wsum += w;
    }
    fragColor = vec4(0.0, 0.0, 0.0, acc / wsum);
}
