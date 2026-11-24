#version 330 core
in vec2 v_texCoord;
out vec4 fragColor;
uniform sampler2D u_currentTexture; // outgoing frame
uniform sampler2D u_texture1;       // incoming frame
uniform sampler2D u_texture2;       // flow outgoing -> incoming
uniform sampler2D u_texture3;       // flow incoming -> outgoing
uniform vec2 u_resolution;
uniform float u_progress;
uniform float flowStrength;
uniform float blendSoftness;
uniform float edgeProtect;
uniform bool debugFlow;

vec2 flowTexel(sampler2D s, ivec2 p, ivec2 sz) {
    return unpackFlow(texelFetch(s, clamp(p, ivec2(0), sz - 1), 0));
}

vec2 flowAt(sampler2D s, vec2 uv) {
    ivec2 sz = textureSize(s, 0);
    vec2 f = uv * vec2(sz) - 0.5;
    ivec2 i = ivec2(floor(f));
    vec2 t = f - vec2(i);
    return mix(mix(flowTexel(s, i, sz), flowTexel(s, i + ivec2(1, 0), sz), t.x),
               mix(flowTexel(s, i + ivec2(0, 1), sz), flowTexel(s, i + ivec2(1, 1), sz), t.x), t.y);
}

// Near one where the flow's round trip lands back on its start and both ends agree in colour.
float confidence(vec2 roundTrip, vec2 flow, float colour) {
    float err = length(roundTrip * u_resolution);
    float tol = 1.5 + 0.1 * length(flow * u_resolution);
    return exp(-err * err / (tol * tol)) * exp(-colour * 6.0);
}

// Straight-alpha mix: colours are weighted by their own coverage.
vec4 weighted(vec4 A, float wA, vec4 B, float wB) {
    float total = wA + wB;
    float aw = A.a * wA + B.a * wB;
    vec3 rgb = aw > 1e-5 ? (A.rgb * A.a * wA + B.rgb * B.a * wB) / aw : vec3(0.0);
    return vec4(rgb, total > 1e-5 ? aw / total : 0.0);
}

// Flow AB: A(x) looks like B(x + AB(x)). At warp phase q the pixel shown at x was at a in A with
// a + q*k*AB(a) = x and at b in B with b + (1-q)*k*BA(b) = x (three fixed-point steps each). The two
// are dissolved with a weight that moves independently of q, scaled by how trustworthy each side's
// flow is. Where neither is, the plain dissolve is shown.
void main() {
    float p = clamp(u_progress, 0.0, 1.0);
    float q = smoothstep(0.0, 1.0, p);
    float half_ = mix(0.2, 0.5, clamp(blendSoftness, 0.0, 1.0));
    float m = smoothstep(0.5 - half_, 0.5 + half_, p);
    float k = max(flowStrength, 0.0);

    vec4 A0 = texture(u_currentTexture, v_texCoord);
    vec4 B0 = texture(u_texture1, v_texCoord);
    vec4 plain = weighted(A0, 1.0 - m, B0, m);

    vec2 a = v_texCoord;
    vec2 b = v_texCoord;
    for (int i = 0; i < 3; ++i) {
        a = v_texCoord - q * k * flowAt(u_texture2, a);
        b = v_texCoord - (1.0 - q) * k * flowAt(u_texture3, b);
    }
    vec2 fa = flowAt(u_texture2, a);
    vec2 fb = flowAt(u_texture3, b);
    vec2 c = a + fa;
    vec2 d = b + fb;
    float colourA = dot(abs(texture(u_currentTexture, a).rgb - texture(u_texture1, c).rgb), vec3(0.3333));
    float colourB = dot(abs(texture(u_texture1, b).rgb - texture(u_currentTexture, d).rgb), vec3(0.3333));
    float confA = confidence(fa + flowAt(u_texture3, c), fa, colourA);
    float confB = confidence(fb + flowAt(u_texture2, d), fb, colourB);

    // Low-confidence regions (occlusions, edges) keep their unwarped position.
    a = mix(v_texCoord, a, mix(1.0, confA, edgeProtect));
    b = mix(v_texCoord, b, mix(1.0, confB, edgeProtect));
    vec4 A = texture(u_currentTexture, a);
    vec4 B = texture(u_texture1, b);

    float trust = min(k, 1.0);
    float wA = (1.0 - m) * mix(1.0, confA, trust);
    float wB = m * mix(1.0, confB, trust);
    vec4 warped = weighted(A, wA, B, wB);
    float use = smoothstep(0.0, 0.1, wA + wB);
    vec4 outc = mix(plain, warped, use);

    if (debugFlow) {
        vec2 f = mix(flowAt(u_texture2, v_texCoord), -flowAt(u_texture3, v_texCoord), 0.5) * u_resolution;
        float mag = clamp(sqrt(length(f) / 64.0), 0.0, 1.0);
        vec3 heat = mix(vec3(0.02, 0.05, 0.35), vec3(1.0, 0.85, 0.1), mag);
        outc = vec4(heat, 1.0);
    }
    fragColor = outc;
}
