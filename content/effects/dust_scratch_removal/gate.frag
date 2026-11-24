#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform vec2 u_resolution;
uniform float mode; uniform float maxSize;

float hit(vec2 px) {
    return smoothstep(0.3, 0.7, texture(u_currentTexture, v_texCoord + px / u_resolution).a);
}

void main() {
    vec4 m = texture(u_currentTexture, v_texCoord);
    float a = m.a;
    if (a < 0.01) {
        fragColor = m;
        return;
    }
    // A speck is a small isolated blob: outliers a little further out mean a bigger moving area.
    float r = floor(maxSize + 0.5) + 1.0;
    float d = r * 0.7071;
    float ring = hit(vec2(r, 0.0)) + hit(vec2(-r, 0.0)) + hit(vec2(0.0, r)) + hit(vec2(0.0, -r))
               + hit(vec2(d, d)) + hit(vec2(-d, d)) + hit(vec2(d, -d)) + hit(vec2(-d, -d));
    float gate = 1.0 - smoothstep(0.5, 1.5, ring);
    if (mode > 0.5) {
        // A scratch is narrow but runs vertically: clear to the sides, continuing above or below.
        float sides = hit(vec2(r, 0.0)) + hit(vec2(-r, 0.0));
        float along = max(hit(vec2(0.0, 3.0)), hit(vec2(0.0, -3.0)));
        gate = max(gate, (1.0 - smoothstep(0.3, 1.0, sides)) * along);
    }
    fragColor = vec4(m.rgb, a * gate);
}
