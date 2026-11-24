#version 330 core
in vec2 v_texCoord; out vec4 fragColor;
uniform sampler2D u_currentTexture;
uniform vec2 u_resolution;
uniform float strength; uniform float chromaStrength; uniform float radius;
uniform float motionThreshold; uniform float search;

float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

float curBlock[9];

// Mean absolute luma difference between the current 3x3 block and the same block of a past frame, shifted by off px.
float blockDist(float age, vec2 off) {
    float s = 0.0;
    for (int i = 0; i < 9; ++i) {
        vec2 d = vec2(float(i % 3 - 1), float(i / 3 - 1));
        s += abs(luma(historyFrame(age, v_texCoord + (off + d) / u_resolution).rgb) - curBlock[i]);
    }
    return s / 9.0;
}

void main() {
    vec4 cur = texture(u_currentTexture, v_texCoord);
    int frames = min(int(floor(radius + 0.5)), int(historyCount() + 0.5));
    if (frames < 1 || strength <= 0.0 && chromaStrength <= 0.0) {
        fragColor = vec4(cur.rgb, 0.0);
        return;
    }
    for (int i = 0; i < 9; ++i) {
        vec2 d = vec2(float(i % 3 - 1), float(i / 3 - 1));
        curBlock[i] = luma(texture(u_currentTexture, v_texCoord + d / u_resolution).rgb);
    }
    float curY = curBlock[4];
    vec3 curC = cur.rgb - curY;
    float stride = search > 1.5 ? 2.0 : 1.0;
    float thr = max(motionThreshold, 1e-3);

    vec3 sum = cur.rgb;
    float wsum = 1.0;
    float conf = 0.0;
    for (int k = 1; k <= 4; ++k) {
        if (k > frames) break;
        float age = float(k);
        float best = blockDist(age, vec2(0.0));
        vec2 bestOff = vec2(0.0);
        if (search > 0.5 && best > thr * 0.5) {
            for (int i = 0; i < 9; ++i) {
                if (i == 4) continue;
                vec2 off = vec2(float(i % 3 - 1), float(i / 3 - 1)) * stride;
                float dist = blockDist(age, off);
                if (dist < best) { best = dist; bestOff = off; }
            }
        }
        vec3 past = historyFrame(age, v_texCoord + bestOff / u_resolution).rgb;
        vec3 pastC = past - luma(past);
        float dist = best + 0.5 * length(pastC - curC);
        float w = 1.0 - smoothstep(thr, thr * 1.7, dist);
        sum += past * w;
        wsum += w;
        conf += w;
    }
    vec3 avg = sum / wsum;
    float y = mix(curY, luma(avg), clamp(strength, 0.0, 1.0));
    vec3 c = mix(curC, avg - luma(avg), clamp(chromaStrength, 0.0, 1.0));
    fragColor = vec4(y + c, conf / float(frames));
}
