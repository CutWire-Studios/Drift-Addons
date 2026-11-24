#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; // temporal result in rgb, how many past frames agreed in a
uniform sampler2D u_texture1;       // source
uniform vec2 u_resolution;
uniform float spatialStrength; uniform float preserveDetail;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
    vec4 src = texture(u_texture1, v_texCoord);
    vec4 t = texture(u_currentTexture, v_texCoord);
    float s = clamp(spatialStrength, 0.0, 1.0);
    if (s <= 0.0) {
        fragColor = vec4(t.rgb, src.a);
        return;
    }
    // Where earlier frames did not help (motion), lean on the spatial filter more.
    float amt = s * (1.0 - 0.5 * t.a);
    float sigmaR = mix(0.03, 0.18, s);
    vec3 acc = vec3(0.0);
    float wsum = 0.0;
    for (int y = -2; y <= 2; ++y) {
        for (int x = -2; x <= 2; ++x) {
            vec3 p = texture(u_currentTexture, v_texCoord + vec2(x, y) / u_resolution).rgb;
            vec3 dc = p - t.rgb;
            float w = exp(-float(x * x + y * y) / 4.5 - dot(dc, dc) / (2.0 * sigmaR * sigmaR));
            acc += p * w;
            wsum += w;
        }
    }
    vec3 smoothed = acc / wsum;
    vec2 px = 1.0 / u_resolution;
    float gx = luma(texture(u_texture1, v_texCoord + vec2(px.x, 0.0)).rgb) - luma(texture(u_texture1, v_texCoord - vec2(px.x, 0.0)).rgb);
    float gy = luma(texture(u_texture1, v_texCoord + vec2(0.0, px.y)).rgb) - luma(texture(u_texture1, v_texCoord - vec2(0.0, px.y)).rgb);
    float edge = smoothstep(0.08, 0.3, abs(gx) + abs(gy));
    amt *= 1.0 - clamp(preserveDetail, 0.0, 1.0) * edge;
    fragColor = vec4(mix(t.rgb, smoothed, amt), src.a);
}
