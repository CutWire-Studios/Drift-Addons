#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; // the shadow's coverage in a
uniform sampler2D u_texture1;       // subject
uniform vec3 shadowColor; uniform float opacity;

void main() {
    vec4 src = texture(u_texture1, v_texCoord);
    float sa = texture(u_currentTexture, v_texCoord).a * clamp(opacity, 0.0, 1.0);
    float outA = src.a + sa * (1.0 - src.a);
    vec3 rgb = outA > 1e-5 ? (src.rgb * src.a + shadowColor * sa * (1.0 - src.a)) / outA : shadowColor;
    fragColor = vec4(rgb, outA);
}
