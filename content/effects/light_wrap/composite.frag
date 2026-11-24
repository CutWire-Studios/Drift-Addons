#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; // blurred background, premultiplied rgb and coverage in a
uniform sampler2D u_texture1;       // subject
uniform sampler2D u_texture2;       // blurred subject alpha in a
uniform float intensity; uniform float blendMode; uniform float wrapSaturation; uniform float lumaMatch;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

void main() {
    vec4 src = texture(u_texture1, v_texCoord);
    vec4 bg = texture(u_currentTexture, v_texCoord);
    float coverage = bg.a;
    if (coverage < 0.002 || src.a <= 0.0) {
        fragColor = src;
        return;
    }
    vec3 wrap = bg.rgb / coverage;
    float y = luma(wrap);
    wrap = max(mix(vec3(y), wrap, wrapSaturation), 0.0);

    // 0.5 of the blurred alpha is the edge itself, so the band is full there and gone one blur radius inside.
    float inside = texture(u_texture2, v_texCoord).a;
    float band = src.a * clamp((1.0 - inside) * 2.0, 0.0, 1.0);
    band *= smoothstep(0.0, 0.5, coverage);
    if (lumaMatch > 0.5)
        band *= smoothstep(0.0, 0.6, y);
    float t = clamp(band * intensity, 0.0, 1.0);

    vec3 fg = src.rgb;
    vec3 blended;
    int mode = int(blendMode + 0.5);
    if (mode == 0)
        blended = 1.0 - (1.0 - fg) * (1.0 - wrap);
    else if (mode == 1)
        blended = fg + wrap;
    else if (mode == 2)
        blended = (1.0 - 2.0 * wrap) * fg * fg + 2.0 * wrap * fg;
    else
        blended = wrap;
    fragColor = vec4(clamp(mix(fg, blended, t), 0.0, 1.0), src.a);
}
