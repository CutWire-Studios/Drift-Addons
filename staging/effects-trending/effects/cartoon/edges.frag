#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution;
uniform float lineThickness; uniform float lineThreshold; uniform float colorEdges;
void main() {
    vec2 t = lineThickness / u_resolution;
    vec3 a = texture(u_currentTexture, v_texCoord + t * vec2(-1, -1)).rgb;
    vec3 b = texture(u_currentTexture, v_texCoord + t * vec2( 0, -1)).rgb;
    vec3 c = texture(u_currentTexture, v_texCoord + t * vec2( 1, -1)).rgb;
    vec3 d = texture(u_currentTexture, v_texCoord + t * vec2(-1,  0)).rgb;
    vec3 f = texture(u_currentTexture, v_texCoord + t * vec2( 1,  0)).rgb;
    vec3 g = texture(u_currentTexture, v_texCoord + t * vec2(-1,  1)).rgb;
    vec3 h = texture(u_currentTexture, v_texCoord + t * vec2( 0,  1)).rgb;
    vec3 i = texture(u_currentTexture, v_texCoord + t * vec2( 1,  1)).rgb;
    vec3 gx = (c + 2.0 * f + i) - (a + 2.0 * d + g);
    vec3 gy = (g + 2.0 * h + i) - (a + 2.0 * b + c);
    vec3 w = vec3(0.2126, 0.7152, 0.0722);
    float lumaE = length(vec2(dot(gx, w), dot(gy, w)));
    float colE = sqrt(dot(gx, gx) + dot(gy, gy)) * 0.57735;
    float e = mix(lumaE, colE, colorEdges) * 0.25;
    float m = smoothstep(lineThreshold, lineThreshold * 2.0 + 0.04, e);
    fragColor = vec4(m, m, m, 1.0);
}
