#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution;
uniform float threshold; uniform float softness; uniform vec3 darkColor; uniform vec3 lightColor;
uniform float dither; uniform float invert; uniform float keepOriginal;
float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
void main() {
    vec4 src = texture(u_currentTexture, v_texCoord);
    float l = dot(src.rgb, vec3(0.2126, 0.7152, 0.0722));
    vec2 px = floor(v_texCoord * u_resolution);
    float n = hash(px) + hash(px + 17.7) - 1.0;
    l += n * dither * 0.5;
    float s = max(softness, 1e-4);
    float m = smoothstep(threshold - s, threshold + s, l);
    if (invert > 0.5) m = 1.0 - m;
    vec3 bw = mix(darkColor, lightColor, m);
    fragColor = vec4(mix(bw, src.rgb, keepOriginal), src.a);
}
