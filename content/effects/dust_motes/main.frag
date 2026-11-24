#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution; uniform float u_time;
uniform float seed; uniform float amount; uniform float size; uniform float softness; uniform float speed; uniform float direction;
uniform float brightness; uniform float beam; uniform float lightAngle; uniform vec3 color; uniform float blend; uniform float opacity;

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
    float da = radians(direction);
    vec2 dir = vec2(cos(da), -sin(da));
    float la = radians(lightAngle);
    vec2 ldir = vec2(cos(la), -sin(la));
    vec2 pos = vec2((v_texCoord.x - 0.5) * aspect, v_texCoord.y - 0.5);
    float across = dot(pos, vec2(-ldir.y, ldir.x));
    float lit = mix(1.0, 0.12 + 1.6 * exp(-across * across * 7.0), beam);
    vec3 acc = vec3(0.0);
    float accA = 0.0;
    for (int layer = 0; layer < 3; ++layer) {
        float fl = float(layer);
        float dens = mix(16.0, 5.0, fl / 2.0);
        float lspeed = mix(0.5, 1.0, fl / 2.0);
        float defocus = mix(0.25, 1.0, fl / 2.0) * softness;
        float px = dens / max(u_resolution.y, 1.0);
        vec2 uv = vec2(v_texCoord.x * aspect, v_texCoord.y) * dens;
        uv -= dir * tm * lspeed * 0.5;
        vec2 ci = floor(uv);
        vec2 f = uv - ci;
        for (int j = -1; j <= 1; ++j) {
            for (int i = -1; i <= 1; ++i) {
                vec2 g = vec2(float(i), float(j));
                vec2 id = ci + g + fl * 31.0 + sd;
                if (hash21(id) > mix(0.05, 0.6, amount)) continue;
                vec2 r1 = hash22(id + 1.7);
                vec2 r2 = hash22(id + 5.3);
                vec2 c = g + 0.5 + (r1 - 0.5) * 0.4;
                c += 0.15 * vec2(sin(tm * (0.5 + r2.x) + r2.y * 6.2832), cos(tm * (0.4 + r1.x) + r1.y * 6.2832));
                float rad = mix(0.04, 0.2, size) * (0.5 + r2.x) * mix(0.7, 1.3, fl / 2.0);
                float d = length(f - c);
                float inner = rad * (1.0 - defocus * 0.95);
                float disc = 1.0 - smoothstep(inner - px, rad + px, d);
                float rim = smoothstep(rad * 0.6, rad, d) * (1.0 - smoothstep(rad, rad + px * 1.5, d));
                float a = disc * (1.0 + 0.5 * rim * defocus) * mix(1.0, 0.4, defocus);
                a *= (0.55 + 0.45 * sin(tm * 1.7 + r1.y * 6.2832 * 3.0)) * brightness * lit * 0.6;
                a = clamp(a, 0.0, 1.0);
                if (a <= 0.003) continue;
                acc = color * a + acc * (1.0 - a);
                accA = a + accA * (1.0 - a);
            }
        }
    }
    fragColor = compositeOver(src, acc / max(accA, 1e-4), accA * opacity, blend);
}
