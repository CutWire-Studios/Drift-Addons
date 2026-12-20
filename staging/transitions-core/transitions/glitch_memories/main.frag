#version 330 core
in vec2 v_texCoord;
out vec4 fragColor;

uniform sampler2D u_fromTexture;
uniform sampler2D u_toTexture;
uniform vec2 u_resolution;
uniform float u_progress;

// Real mutable globals rather than #defines: StereoViewer takes `float ratio` as a function
// parameter and undulatingBurnOut declares a local of that name, both of which a macro would
// turn into a syntax error. Globals let them shadow legally.
float progress;
float ratio;

// Upstream works in WebGL's bottom-left uv space; v_texCoord.y == 0 is the top of a Drift frame.
// The flip here and the one in main() are a single round trip, not a double negation.
// The clamp makes the CLAMP_TO_EDGE behaviour upstream assumes explicit rather than inherited
// from sampler state -- about two dozen shaders sample outside [0,1] unguarded.
vec4 getFromColor(vec2 uv) {
    uv = clamp(uv, 0.0, 1.0);
    return texture(u_fromTexture, vec2(uv.x, 1.0 - uv.y));
}

vec4 getToColor(vec2 uv) {
    uv = clamp(uv, 0.0, 1.0);
    return texture(u_toTexture, vec2(uv.x, 1.0 - uv.y));
}

// Straight-alpha crossfade. Weight the premultiplied colour before dividing the coverage back
// out, otherwise a transparent side drags the visible side's RGB towards black.
vec4 blendStraight(vec4 a, vec4 b, float t) {
    float oa = mix(a.a, b.a, t);
    if (oa <= 0.0001) return vec4(0.0);
    vec3 premul = mix(a.rgb * a.a, b.rgb * b.a, t);
    return vec4(premul / oa, oa);
}

// --- upstream: GlitchMemories.glsl ---
// Author: Gunnar Roth
// based on work from natewave
// License: MIT

vec4 transition(vec2 p) {
  vec2 block = floor(p.xy / vec2(16));
  vec2 uv_noise = block / vec2(64);
  uv_noise += floor(vec2(progress) * vec2(1200.0, 3500.0)) / vec2(64);
  vec2 dist = progress > 0.0 ? (fract(uv_noise) - 0.5) * 0.3 *(1.0 -progress) : vec2(0.0);
  vec2 red = p + dist * 0.2;
  vec2 green = p + dist * .3;
  vec2 blue = p + dist * .5;

  vec4 redMix = blendStraight(getFromColor(red), getToColor(red), progress);
  vec4 greenMix = blendStraight(getFromColor(green), getToColor(green), progress);
  vec4 blueMix = blendStraight(getFromColor(blue), getToColor(blue), progress);
  // Alpha follows the green sample, the central one of the three chromatic offsets.
  return vec4(redMix.r, greenMix.g, blueMix.b, greenMix.a);
}

void main() {
    progress = u_progress;
    ratio = u_resolution.x / max(u_resolution.y, 1.0);
    fragColor = transition(vec2(v_texCoord.x, 1.0 - v_texCoord.y));
}
