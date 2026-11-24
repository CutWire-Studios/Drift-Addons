#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; // horizontally blurred alpha in a
uniform sampler2D u_texture1;       // subject
uniform vec2 u_resolution;
uniform vec4 u_contentRect;
uniform float offsetDistance; uniform float angle; uniform float blur; uniform float spread;
uniform vec3 shadowColor; uniform float opacity; uniform float shadowOnly;

void main() {
    vec4 src = texture(u_texture1, v_texCoord);
    // Everything is measured against the clip's own frame, so the look does not change with the padding.
    vec2 content = u_resolution * (u_contentRect.zw - u_contentRect.xy);
    float m = min(content.x, content.y);
    float sigma = max(0.5 * max(blur, abs(spread)) * 0.01 * m, 0.0) + 0.6;
    float offsetPx = offsetDistance * 0.01 * m;
    // The grown margin is the farthest a shadow can reach; keep the taps inside it.
    float pad = min(u_contentRect.x * u_resolution.x, u_contentRect.y * u_resolution.y);
    if (pad > 0.5)
        offsetPx = min(offsetPx, max(pad - 2.5 * sigma - 1.0, 0.0));
    vec2 dir = vec2(cos(radians(angle)), sin(radians(angle)));
    vec2 centre = v_texCoord - dir * offsetPx / u_resolution;

    float acc = 0.0, wsum = 0.0;
    for (int i = -10; i <= 10; ++i) {
        float y = float(i) / 10.0 * 2.5 * sigma;
        float w = exp(-0.5 * (y * y) / (sigma * sigma));
        acc += texture(u_currentTexture, centre + vec2(0.0, y / u_resolution.y)).a * w;
        wsum += w;
    }
    float b = acc / wsum;

    // Spread and choke move the edge of the blurred alpha: the edge sits where it crosses t, and the
    // slope k turns the remaining distance into the soft edge the Blur asks for.
    float s0 = 0.3989 / sigma;
    float soft = 0.5 * blur * 0.01 * m + 0.6;
    float t = 0.5 - spread * 0.01 * m * s0;
    float a = clamp(0.5 + (b - t) * (0.3989 / soft) / s0, 0.0, 1.0);
    a *= clamp(opacity, 0.0, 1.0);

    float sa = a;
    if (shadowOnly > 0.5) {
        fragColor = vec4(shadowColor, sa);
        return;
    }
    float outA = src.a + sa * (1.0 - src.a);
    vec3 rgb = outA > 1e-5 ? (src.rgb * src.a + shadowColor * sa * (1.0 - src.a)) / outA : shadowColor;
    fragColor = vec4(rgb, outA);
}
