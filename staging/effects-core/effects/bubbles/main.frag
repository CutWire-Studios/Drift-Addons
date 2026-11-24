#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution; uniform float u_time;
uniform float seed; uniform float amount; uniform float size; uniform float speed; uniform float wobble;
uniform vec3 tint; uniform float iridescence; uniform float blend; uniform float opacity;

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

void main() {
    vec4 src = texture(u_currentTexture, v_texCoord);
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    float tm = u_time * speed;
    float sd = seed * 7.31;
    vec3 acc = vec3(0.0);
    float accA = 0.0;
    for (int layer = 0; layer < 3; ++layer) {
        float fl = float(layer);
        float dens = mix(11.0, 4.5, fl / 2.0);
        float lspeed = mix(0.5, 1.0, fl / 2.0);
        float lvis = mix(0.7, 1.0, fl / 2.0);
        float px = dens / max(u_resolution.y, 1.0);
        vec2 uv = vec2(v_texCoord.x * aspect, v_texCoord.y) * dens;
        uv.y += tm * lspeed * 0.4;
        vec2 ci = floor(uv);
        vec2 f = uv - ci;
        for (int j = -1; j <= 1; ++j) {
            for (int i = -1; i <= 1; ++i) {
                vec2 g = vec2(float(i), float(j));
                vec2 id = ci + g + fl * 31.0 + sd;
                if (hash21(id) > mix(0.04, 0.4, amount)) continue;
                vec2 r1 = hash22(id + 1.7);
                vec2 r2 = hash22(id + 5.3);
                float rad = mix(0.12, 0.34, size) * (0.45 + 0.55 * r1.x);
                vec2 c = g + 0.5 + (r1 - 0.5) * (0.9 - 2.0 * rad);
                c.x += 0.12 * wobble * sin(tm * (1.2 + r2.x) + r2.y * 6.2832);
                vec2 p = f - c;
                float sq = 0.07 * wobble * sin(tm * (2.5 + r1.y * 2.0) + r2.x * 6.2832);
                p *= vec2(1.0 / (1.0 + sq), 1.0 / (1.0 - sq));
                float n = length(p) / rad;
                float pxr = px / rad;
                float inside = 1.0 - smoothstep(1.0 - pxr, 1.0 + pxr, n);
                if (inside <= 0.0) continue;
                vec2 u = p / rad;
                float edge = smoothstep(0.82, 1.0, n);
                float hl = 1.0 - smoothstep(0.0, 0.2, length((u - vec2(-0.4, -0.42)) * vec2(1.0, 1.7)));
                float cres = edge * smoothstep(0.35, 1.0, dot(normalize(u + 1e-4), vec2(0.707, 0.707))) * 0.5;
                float a = clamp(inside * (0.06 + edge * 0.5) + hl * 0.85 + cres * inside, 0.0, 1.0) * lvis;
                vec3 irid = hsv2rgb(atan(u.y, u.x) / 6.2832 + r1.y + tm * 0.1, 0.55, 1.0);
                vec3 col = mix(tint, irid, iridescence * edge);
                col = mix(col, vec3(1.0), clamp(hl + cres, 0.0, 1.0));
                acc = col * a + acc * (1.0 - a);
                accA = a + accA * (1.0 - a);
            }
        }
    }
    fragColor = compositeOver(src, acc / max(accA, 1e-4), accA * opacity, blend);
}
