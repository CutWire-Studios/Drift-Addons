#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution; uniform float u_time;
uniform float seed; uniform float amount; uniform float size; uniform float speed; uniform float wind;
uniform float flicker; uniform float glow; uniform vec3 color; uniform float blend; uniform float opacity;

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
        float dens = mix(13.0, 5.0, fl / 2.0);
        float lspeed = mix(0.5, 1.0, fl / 2.0);
        float lvis = mix(0.65, 1.0, fl / 2.0);
        float px = dens / max(u_resolution.y, 1.0);
        vec2 uv = vec2(v_texCoord.x * aspect, v_texCoord.y) * dens;
        uv.y += tm * lspeed * 0.6;
        uv.x -= tm * wind * lspeed * 0.5;
        vec2 ci = floor(uv);
        vec2 f = uv - ci;
        for (int j = -1; j <= 1; ++j) {
            for (int i = -1; i <= 1; ++i) {
                vec2 g = vec2(float(i), float(j));
                vec2 id = ci + g + fl * 31.0 + sd;
                vec2 rc = hash22(id);
                float cyc = u_time * speed / (2.0 + rc.x * 3.0) + rc.y;
                float life = fract(cyc);
                vec2 idc = id + floor(cyc) * 13.1;
                if (hash21(idc + 3.3) > mix(0.05, 0.6, amount)) continue;
                vec2 r1 = hash22(idc + 1.7);
                vec2 r2 = hash22(idc + 5.3);
                vec2 c = g + 0.5 + (r1 - 0.5) * 0.5;
                c.x += 0.2 * sin(tm * (1.0 + r2.x * 2.0) + r2.y * 6.2832) * life;
                c.y -= life * 0.3;
                float rad = mix(0.035, 0.12, size) * (0.5 + r1.x) * (1.0 - 0.6 * life);
                float d = length(f - c);
                float core = 1.0 - smoothstep(rad - px, rad + px, d);
                float halo = exp(-(d * d) / (rad * rad * 7.0)) * glow * 0.6;
                float fade = pow(1.0 - life, 1.5) * smoothstep(0.0, 0.1, life);
                float fk = 0.5 + 0.5 * sin(u_time * (14.0 + r2.x * 22.0) + r1.y * 6.2832)
                         * (0.6 + 0.4 * sin(u_time * 5.3 + r2.y * 6.2832));
                float a = clamp(core + halo, 0.0, 1.0) * fade * mix(1.0, fk * 1.3, flicker) * lvis;
                if (a <= 0.003) continue;
                a = min(a, 1.0);
                vec3 hot = mix(color, vec3(1.0, 0.93, 0.75), 0.7);
                vec3 col = mix(color, hot, core * (1.0 - life));
                col = mix(col, col * vec3(1.0, 0.45, 0.25), life);
                acc = col * a + acc * (1.0 - a);
                accA = a + accA * (1.0 - a);
            }
        }
    }
    fragColor = compositeOver(src, acc / max(accA, 1e-4), accA * opacity, blend);
}
