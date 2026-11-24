#version 330 core
in vec2 v_texCoord;
out vec4 fragColor;
uniform sampler2D u_currentTexture; // outgoing frame
uniform sampler2D u_texture1;       // incoming frame
uniform vec2 u_resolution;

float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
}

// Outgoing luma in R, incoming luma in G, box-filtered to the quarter-size buffer.
void main() {
    vec2 o = 1.0 / u_resolution;
    float a = 0.0;
    float b = 0.0;
    for (int i = 0; i < 4; ++i) {
        vec2 uv = v_texCoord + vec2((i & 1) == 0 ? -1.0 : 1.0, (i & 2) == 0 ? -1.0 : 1.0) * o;
        a += luma(texture(u_currentTexture, uv).rgb);
        b += luma(texture(u_texture1, uv).rgb);
    }
    fragColor = vec4(a * 0.25, b * 0.25, 0.0, 1.0);
}
