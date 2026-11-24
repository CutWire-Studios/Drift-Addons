#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution; uniform float u_time;
uniform float seed; uniform float amount; uniform float size; uniform float speed; uniform float flutter;
uniform float hueShift; uniform float saturation; uniform float brightness; uniform float blend; uniform float opacity;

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
        float dens = mix(15.0, 5.5, fl / 2.0);
        float lspeed = mix(0.45, 1.1, fl / 2.0);
        float lvis = mix(0.8, 1.0, fl / 2.0);
        float px = dens / max(u_resolution.y, 1.0);
        vec2 uv = vec2(v_texCoord.x * aspect, v_texCoord.y) * dens;
        uv.y -= tm * lspeed * 0.9;
        vec2 ci = floor(uv);
        vec2 f = uv - ci;
        for (int j = -1; j <= 1; ++j) {
            for (int i = -1; i <= 1; ++i) {
                vec2 g = vec2(float(i), float(j));
                vec2 id = ci + g + fl * 31.0 + sd;
                if (hash21(id) > mix(0.04, 0.5, amount)) continue;
                vec2 r1 = hash22(id + 1.7);
                vec2 r2 = hash22(id + 5.3);
                vec2 c = g + 0.5 + (r1 - 0.5) * 0.4;
                c.x += 0.16 * sin(tm * (0.8 + r2.x) + r2.y * 6.2832);
                vec2 p = f - c;
                float ang = r2.y * 6.2832 + tm * flutter * (r1.x - 0.5) * 4.0;
                float flip = cos(tm * flutter * (1.5 + 2.0 * r2.x) + r1.y * 6.2832);
                p = rot(ang) * p;
                float hs = mix(0.1, 0.27, size) * (0.7 + 0.6 * r2.x);
                vec2 he = vec2(hs, hs * (0.45 + 0.3 * r1.y));
                he.y *= max(abs(flip), 0.08);
                vec2 q = abs(p) - he;
                float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
                float a = (1.0 - smoothstep(-0.75 * px, 0.75 * px, d)) * lvis;
                if (a <= 0.0) continue;
                vec3 col = hsv2rgb(fract(hash21(id + 9.1) + hueShift), saturation, brightness);
                col *= 0.74 + 0.26 * flip + 0.25 * pow(abs(flip), 10.0);
                col = clamp(col, 0.0, 1.0);
                acc = col * a + acc * (1.0 - a);
                accA = a + accA * (1.0 - a);
            }
        }
    }
    fragColor = compositeOver(src, acc / max(accA, 1e-4), accA * opacity, blend);
}
