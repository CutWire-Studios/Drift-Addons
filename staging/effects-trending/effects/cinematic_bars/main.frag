#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution;
uniform float ratio; uniform float customRatio; uniform float amount;
uniform vec3 barColor; uniform float opacity; uniform float softness;
void main() {
    vec2 uv = v_texCoord;
    vec4 src = texture(u_currentTexture, uv);
    float asp = u_resolution.x / u_resolution.y;
    int i = int(clamp(floor(ratio + 0.5), 0.0, 5.0));
    float target = i == 0 ? 2.39 : i == 1 ? 2.35 : i == 2 ? 1.85 : i == 3 ? 2.0 : i == 4 ? 4.0 / 3.0 : customRatio;
    target = max(target, 0.1);
    bool horiz = target > asp;
    float full = horiz ? 0.5 * (1.0 - asp / target) : 0.5 * (1.0 - target / asp);
    float bar = full * clamp(amount, 0.0, 1.0);
    float d = horiz ? min(uv.y, 1.0 - uv.y) : min(uv.x, 1.0 - uv.x);
    float hs = softness * 0.5;
    float m;
    if (hs < 1e-5) {
        m = d < bar ? 1.0 : 0.0;
    } else {
        m = smoothstep(bar + hs, bar - hs, d) * clamp(bar / hs, 0.0, 1.0);
    }
    float at = m * opacity;
    float a = at + src.a * (1.0 - at);
    vec3 rgb = (barColor * at + src.rgb * src.a * (1.0 - at)) / max(a, 1e-5);
    fragColor = vec4(rgb, a);
}
