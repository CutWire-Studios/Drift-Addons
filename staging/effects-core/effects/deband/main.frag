#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution; uniform int u_frameIndex;
uniform float threshold; uniform float radius; uniform float blurAmount;
uniform float strength; uniform float grainSize; uniform float animate;
float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
void main() {
    vec2 uv = v_texCoord;
    vec2 texel = 1.0 / u_resolution;
    vec4 src = texture(u_currentTexture, uv);
    vec3 c = src.rgb;
    vec3 acc = c; float wsum = 1.0;
    float lo = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, hi = lo;
    float t0 = max(threshold, 1e-4);
    for (int ring = 1; ring <= 2; ++ring) {
        float r = radius * float(ring) * 0.5;
        float rot = float(ring) * 0.39;
        for (int i = 0; i < 8; ++i) {
            float a = 0.7853982 * float(i) + rot;
            vec3 s = texture(u_currentTexture, uv + vec2(cos(a), sin(a)) * r * texel).rgb;
            vec3 d = abs(s - c);
            float diff = max(d.r, max(d.g, d.b));
            float w = 1.0 - smoothstep(t0 * 0.5, t0, diff);
            acc += s * w; wsum += w;
            float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
            lo = min(lo, l); hi = max(hi, l);
        }
    }
    vec3 outc = mix(c, acc / wsum, blurAmount);
    float flatness = 1.0 - smoothstep(t0, 3.0 * t0, hi - lo);
    vec2 g = floor(uv * u_resolution / grainSize);
    float ph = animate > 0.5 ? float(u_frameIndex % 4096) * 7.31 : 0.0;
    vec3 n;
    n.x = hash(g + ph) + hash(g + ph + 31.7) - 1.0;
    n.y = hash(g + ph + 63.1) + hash(g + ph + 94.9) - 1.0;
    n.z = hash(g + ph + 127.3) + hash(g + ph + 158.1) - 1.0;
    vec3 grain = vec3(n.x) * 0.75 + n * 0.25;
    outc += grain * (strength / 255.0) * flatness;
    fragColor = vec4(outc, src.a);
}
