#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution; uniform float u_time;
uniform float seed; uniform float density; uniform float scale; uniform float speed; uniform float direction; uniform float origin;
uniform float height; uniform float softness; uniform vec3 color; uniform float blend; uniform float opacity;

float hash21(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}
vec3 hsv2rgb(float h, float s, float v) {
    vec3 k = clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
    return v * mix(vec3(1.0), k, s);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// W3C compositing of a straight-alpha particle colour over a straight-alpha source.
vec4 compositeOver(vec4 src, vec3 pc, float pa, float blendMode) {
    int mode = int(blendMode + 0.5);
    vec3 b = pc;
    if (mode == 1) b = src.rgb + pc - src.rgb * pc;
    else if (mode == 2) b = min(src.rgb + pc, vec3(1.0));
    float ao = pa + src.a * (1.0 - pa);
    vec3 co = pa * (1.0 - src.a) * pc + pa * src.a * b + (1.0 - pa) * src.a * src.rgb;
    return vec4(ao > 1e-5 ? co / ao : src.rgb, ao);
}

float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
               mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; ++i) { v += a * vnoise(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return v;
}
float fogLayer(vec2 p, vec2 flow, float t, float so) {
    vec2 q = p + flow * t + so;
    vec2 w = vec2(fbm(q + vec2(0.0, t * 0.15)), fbm(q + vec2(5.2, 1.3) - vec2(t * 0.1, 0.0)));
    return fbm(q + 1.8 * (w - 0.5) * 2.0);
}

void main() {
    vec4 src = texture(u_currentTexture, v_texCoord);
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    float tm = u_time * speed;
    float da = radians(direction);
    vec2 dir = vec2(cos(da), -sin(da));
    float sc = mix(1.2, 4.5, scale);
    vec2 p = vec2(v_texCoord.x * aspect, v_texCoord.y) * sc;
    float so = seed * 3.7;
    float n1 = fogLayer(p, dir * 0.35, tm, so);
    float n2 = fogLayer(p * 1.7 + 3.1, dir * 0.8, tm, so + 40.0);
    float th = mix(0.62, 0.2, density);
    float a1 = smoothstep(th, th + 0.3, n1);
    float a2 = smoothstep(th + 0.03, th + 0.33, n2) * 0.8;

    int o = int(origin + 0.5);
    float t = 1.0;
    if (o == 0) t = v_texCoord.y;
    else if (o == 1) t = 1.0 - v_texCoord.y;
    else if (o == 2) t = 1.0 - v_texCoord.x;
    else if (o == 3) t = v_texCoord.x;
    float edge = 1.0 - height;
    float m = 1.0;
    if (o != 4) m = smoothstep(edge - softness, edge, t + (n1 - 0.5) * 0.35 * softness);

    float a = (a1 + a2 * (1.0 - a1)) * m;
    vec3 col = clamp(color * (0.85 + 0.3 * (a1 * n1 + a2 * n2)), 0.0, 1.0);
    fragColor = compositeOver(src, col, clamp(a, 0.0, 1.0) * opacity, blend);
}
