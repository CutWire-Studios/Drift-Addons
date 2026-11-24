#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform float threshold; uniform float softness;

void main() {
    vec4 cur = texture(u_currentTexture, v_texCoord);
    vec3 v[5];
    int n = 0;
    v[n++] = cur.rgb;
    int past = int(historyCount() + 0.5);
    int next = int(futureCount() + 0.5);
    for (int k = 1; k <= 2; ++k) {
        if (past >= k) v[n++] = historyFrame(float(k), v_texCoord).rgb;
        if (next >= k) v[n++] = futureFrame(float(k), v_texCoord).rgb;
    }
    // Two neighbours is the least that tells a one-frame speck from a real change.
    if (n < 3) {
        fragColor = vec4(cur.rgb, 0.0);
        return;
    }
    vec3 med;
    for (int c = 0; c < 3; ++c) {
        float a[5];
        for (int i = 0; i < n; ++i) {
            float x = v[i][c];
            int j = i;
            while (j > 0 && a[j - 1] > x) { a[j] = a[j - 1]; --j; }
            a[j] = x;
        }
        med[c] = (n % 2 == 1) ? a[n / 2] : 0.5 * (a[n / 2 - 1] + a[n / 2]);
    }
    vec3 d = abs(cur.rgb - med);
    float dist = max(d.r, max(d.g, d.b));
    float s = smoothstep(threshold, threshold + max(softness, 1e-3), dist);
    fragColor = vec4(med, s);
}
