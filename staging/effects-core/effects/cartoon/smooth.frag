#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution;
uniform float smoothing; uniform float spread;
void main() {
    vec2 texel = spread / u_resolution;
    vec4 c0 = texture(u_currentTexture, v_texCoord);
    vec3 acc = vec3(0.0); float wsum = 0.0;
    float inv2r = 1.0 / (2.0 * smoothing * smoothing);
    for (int y = -2; y <= 2; ++y)
        for (int x = -2; x <= 2; ++x) {
            vec3 s = texture(u_currentTexture, v_texCoord + vec2(x, y) * texel).rgb;
            vec3 d = s - c0.rgb;
            float w = exp(-float(x * x + y * y) * 0.2) * exp(-dot(d, d) * inv2r);
            acc += s * w; wsum += w;
        }
    fragColor = vec4(acc / max(wsum, 1e-5), c0.a);
}
