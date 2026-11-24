#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform vec2 u_resolution;
uniform vec4 u_contentRect;
uniform float angle; uniform float shadowLength; uniform float style; uniform float fadeOut; uniform float softness;

// Pass 4 of 5: each pass takes the larger of 4 copies of the previous result, shifted back along the
// light by 0, 1, 2 and 3 times 4^k steps and dimmed by the fade for that distance, so 5 passes cover 1024 steps.
void main() {
    vec2 content = u_resolution * (u_contentRect.zw - u_contentRect.xy);
    float m = min(content.x, content.y);
    float pad = min(u_contentRect.x * u_resolution.x, u_contentRect.y * u_resolution.y);
    float sigma = 0.4 * softness * 0.01 * m;
    float lengthPx = shadowLength * 0.01 * m;
    if (pad > 0.5)
        lengthPx = min(lengthPx, max(pad - 2.0 * sigma - 1.0, 0.0));
    float stepPx = lengthPx / 1023.0;
    float decay = 0.0;
    if (style > 0.5 && lengthPx > 0.0)
        decay = -log(max(1.0 - clamp(fadeOut, 0.0, 1.0), 0.02)) / lengthPx;
    vec2 dir = vec2(cos(radians(angle)), sin(radians(angle)));
    float unit = 256.0 * stepPx;
    float best = 0.0;
    for (int j = 0; j < 4; ++j) {
        float dist = float(j) * unit;
        vec2 p = v_texCoord - dir * dist / u_resolution;
        best = max(best, texture(u_currentTexture, p).a * exp(-decay * dist));
    }
    fragColor = vec4(0.0, 0.0, 0.0, best);
}
