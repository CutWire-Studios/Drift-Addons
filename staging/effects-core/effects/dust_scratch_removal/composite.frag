#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; // median in rgb, speck mask in a
uniform sampler2D u_texture1;       // source
uniform vec2 u_resolution;
uniform float grow; uniform float amount; uniform float showMask;

void main() {
    vec4 src = texture(u_texture1, v_texCoord);
    vec3 med = texture(u_currentTexture, v_texCoord).rgb;
    int g = int(floor(grow + 0.5));
    float m = 0.0;
    for (int y = -g; y <= g; ++y)
        for (int x = -g; x <= g; ++x)
            m = max(m, texture(u_currentTexture, v_texCoord + vec2(x, y) / u_resolution).a);
    if (showMask > 0.5) {
        fragColor = vec4(mix(src.rgb * 0.35, vec3(1.0, 0.1, 0.1), m), src.a);
        return;
    }
    fragColor = vec4(mix(src.rgb, med, m * clamp(amount, 0.0, 1.0)), src.a);
}
