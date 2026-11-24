#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture; uniform vec2 u_resolution; uniform float u_time;
uniform vec2 tileCenter; uniform float tileWidth; uniform float tileHeight;
uniform float edge; uniform float mirrorX; uniform float mirrorY;
uniform float outputWidth; uniform float outputHeight;
uniform vec2 offset; uniform float scale; uniform float rotation;
uniform float phase; uniform float phaseColumns; uniform float phaseSpeed;
void main() {
    vec2 uv = v_texCoord;
    float asp = u_resolution.x / u_resolution.y;
    vec2 ob = vec2(outputWidth, outputHeight) * 0.005;
    vec2 od = (ob - abs(uv - 0.5)) * u_resolution;
    float outCov = clamp(min(od.x, od.y) + 0.5, 0.0, 1.0);

    vec2 p = (uv - 0.5) * vec2(asp, 1.0) / max(scale * 0.01, 1e-3);
    float ang = radians(-rotation);
    float cs = cos(ang), sn = sin(ang);
    p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
    vec2 pu = p / vec2(asp, 1.0) + 0.5 - offset;

    vec2 tsz = max(vec2(tileWidth, tileHeight) * 0.01, vec2(1e-3));
    vec2 t = (pu - tileCenter) / tsz;
    vec2 src;
    int e = int(clamp(floor(edge + 0.5), 0.0, 3.0));
    if (e <= 1) {
        float ph = (phase + phaseSpeed * u_time) / 360.0;
        if (phaseColumns > 0.5) t.y += mod(floor(t.x + 0.5), 2.0) * ph;
        else t.x += mod(floor(t.y + 0.5), 2.0) * ph;
        vec2 cell = floor(t + 0.5);
        vec2 f = t - cell;
        bool mx = e == 1 || mirrorX > 0.5;
        bool my = e == 1 || mirrorY > 0.5;
        if (mx && mod(cell.x, 2.0) != 0.0) f.x = -f.x;
        if (my && mod(cell.y, 2.0) != 0.0) f.y = -f.y;
        src = tileCenter + f * tsz;
    } else {
        src = pu;
    }
    float cov = 1.0;
    if (e == 2) {
        src = clamp(src, 0.0, 1.0);
    } else {
        vec2 sd = (0.5 - abs(src - 0.5)) * u_resolution * max(scale * 0.01, 1e-3);
        cov = clamp(min(sd.x, sd.y) + 0.5, 0.0, 1.0);
    }
    vec4 c = texture(u_currentTexture, clamp(src, 0.0, 1.0));
    fragColor = vec4(c.rgb, c.a * cov * outCov);
}
