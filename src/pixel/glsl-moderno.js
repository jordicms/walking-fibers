// Shaders of the modern 16 bits. Every pass works on the same grid of art pixels: nothing here is finer than the drawings.
export const max = 40
const flat2 = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }`
export const screen = flat2

const tools = `
  float bayer(vec2 p) { ivec2 q = ivec2(mod(p, 4.)); int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(m[q.x + q.y * 4]) + .5) / 16. - .5; }
  float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float cloudy(vec2 p) { return soft(p) * .62 + soft(p * 2.3 + 7.) * .38; }
  float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
  vec3 lin(vec3 c) { return pow(max(c, 0.), vec3(2.2)); }
  vec3 dev(vec3 c) { return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }`
const lamps = `
  // xyz in metres, w is the inverse squared radius.
  uniform vec4 lamp[${max}];
  uniform vec3 glow[${max}];
  uniform int count;
  uniform vec3 eye;
  uniform float time;`

// ---- The town: lamps with real shadows, moonlight between clouds, wet ground and mist.
export const city = `
  varying vec2 v;
  uniform sampler2D tColor, tDepth, tShade;
  uniform highp sampler3D tInk;
  uniform vec2 texel, moon;
  uniform mat4 inverseView, viewProjection;
  ${lamps}
  ${tools}
  vec3 spot(vec2 p, float depth) { vec4 w = inverseView * vec4(p * 2. - 1., depth * 2. - 1., 1.); return w.xyz / w.w; }
  vec3 sky(vec2 cell) {
    float h = v.y;
    vec3 col = mix(vec3(.96, .38, .42), vec3(.44, .13, .45), smoothstep(.40, .60, h));
    col = mix(col, vec3(.13, .10, .32), smoothstep(.56, .82, h));
    col = mix(col, vec3(.04, .05, .14), smoothstep(.80, 1., h));
    float star = hash(cell);
    if (star > .9955 && h > .58) col = vec3(.8, .88, 1.) * (.5 + .5 * sin(time * 2.4 + star * 9000.));
    vec2 d = cell - floor(moon / texel);
    float r = length(d), R = .175 * min(1. / texel.y, .9 / texel.x);
    vec3 disc = vec3(0.);
    float full = step(r, R);
    if (r < R) {
      vec2 q = d / R;
      float mark = step(length(q - vec2(-.3, .25)), .22) + step(length(q - vec2(.32, -.1)), .3) + step(length(q - vec2(-.15, -.45)), .16);
      col = mix(vec3(1., .95, .74), vec3(.97, .80, .55), clamp(mark, 0., 1.));
      if (length(q - vec2(.12, .1)) > .92) col = vec3(.97, .72, .46);
    } else col += vec3(.42, .20, .20) * smoothstep(R * 2.6, R, r) * .7;
    // Two banks of cloud at different speeds, lit by the moon along the edge.
    float wide = texel.y / texel.x;
    for (int i = 0; i < 2; i++) {
      float k = float(i);
      vec2 q = vec2(v.x * wide * (2.2 + k * 1.6) - time * (.010 + .012 * k) + k * 9., h * (7. + 4. * k));
      float body = cloudy(q), thick = smoothstep(.56, .60, body) * smoothstep(.44, .60, h) * smoothstep(1.02, .72, h);
      float edge = thick * (1. - smoothstep(.60, .70, cloudy(q + vec2(.0, .28))));
      vec3 tone = mix(vec3(.36, .13, .40), vec3(.15, .10, .30), smoothstep(.5, .85, h));
      col = mix(col, tone, thick * (.86 - .2 * k));
      col += edge * vec3(.60, .34, .32) * smoothstep(R * 4.5, R * .4, r);
    }
    float ridge = .455 + .05 * sin(v.x * 7. + 1.) + .028 * sin(v.x * 17.) + .012 * sin(v.x * 43.);
    if (h < ridge) col = mix(vec3(.30, .12, .36), vec3(.16, .08, .27), smoothstep(ridge, ridge - .1, h));
    return mix(col, texture(tInk, clamp(col, .002, .998)).rgb, .45);
  }
  void main() {
    vec2 cell = floor(v / texel);
    float z = texture2D(tDepth, v).r;
    if (z > .999) { gl_FragColor = vec4(lin(sky(cell)) * 1.1, 0.); return; }
    vec3 raw = texture2D(tColor, v).rgb, glowing = max(raw - 1., 0.), base = min(raw, 1.);
    // Share depth samples between the surface normal and the inked edges.
    vec2 above = v + vec2(0., texel.y), next = v + vec2(texel.x, 0.);
    float up = texture2D(tDepth, above).r, right = texture2D(tDepth, next).r;
    vec3 p = spot(v, z), n = normalize(cross(spot(next, right) - p, spot(above, up) - p) + 1e-6);
    bool low = p.y < .30 && n.y > .75;
    float shade = low ? texture2D(tShade, v).r : 0.;
    // Nothing here moves by itself: the street has to stay still behind the fight. The shadows are painted on the ground.
    vec3 lit = vec3(.070, .085, .235) * (.72 + .28 * n.y) + vec3(.10, .17, .34) * max(dot(n, normalize(vec3(-.5, .7, .55))), 0.);
    vec3 haze = vec3(0.);
    for (int i = 0; i < ${max}; i++) {
      if (i >= count) break;
      vec3 d = lamp[i].xyz - p;
      // Lit air between the lens and the street, around each bulb.
      if (lamp[i].y > 2.6) {
        float front = dot(d, eye);
        if (front > -.5) haze += glow[i] * exp(-length(d - eye * front) * 1.55) * .34;
      }
      float k = dot(d, d) * lamp[i].w;
      if (k > 1.) continue;
      k = 1. - k; k *= k;
      lit += glow[i] * k * (.45 + .55 * max(dot(n, normalize(d)), 0.));
    }
    lit *= 1. - shade * .72;
    lit /= 1. + max(lum(lit) - .55, 0.) * .55;
    float wet = 0.;
    if (low) {
      // It has just rained: pools where the ground sinks, damp around them.
      float pool = cloudy(p.xz * .21 + 3.) + .10 * soft(p.xz * 1.3);
      wet = smoothstep(.655, .665, pool);
      float damp = smoothstep(.50, .655, pool);
      base *= 1. - .22 * damp - .26 * wet;
      base = mix(base, vec3(lum(base)) * vec3(.62, .74, 1.1), wet * .55);
      if (pool > .655 && pool < .672) lit += vec3(.10, .13, .22);
    }
    vec3 col = dev(base * lit * 1.62 + glowing);
    float down = texture2D(tDepth, v - vec2(0., texel.y)).r, left = texture2D(tDepth, v - vec2(texel.x, 0.)).r;
    if ((z - min(min(up, down), min(left, right))) * 219.9 > 1.1) col *= .5;
    else if ((up - z) * 219.9 > 1.6) col = min(col * 1.34 + .045, 1.);
    // Half way to the inks of the original console: their colours, without the dots that it needed to mix them.
    col = lin(mix(col, texture(tInk, clamp(col, .002, .998)).rgb, .6));
    col += glowing * .55;
    float mist = smoothstep(.45, .80, cloudy(p.xz * .10 + vec2(-time * .05, time * .03))) * smoothstep(5., .0, p.y);
    col += haze + lit * mist * .05;
    gl_FragColor = vec4(col, wet);
  }`

// ---- Reflections in the pools: the town by the same walk over the image, the characters from their own upside-down drawing.
export const pools = `
  varying vec2 v;
  uniform sampler2D tLit, tDepth, tMirror;
  uniform vec2 texel;
  uniform mat4 inverseView, viewProjection;
  uniform float fine;
  ${lamps}
  ${tools}
  void main() {
    vec4 here = texture2D(tLit, v);
    vec3 col = here.rgb;
    if (here.a > .5) {
      vec4 w = inverseView * vec4(v * 2. - 1., texture2D(tDepth, v).r * 2. - 1., 1.);
      vec3 p = w.xyz, ray = vec3(-eye.x, eye.y, -eye.z);
      float wave = floor((soft(vec2(p.x * 1.1, p.z * 2.6) + time * vec2(.2, .35)) - .5) * 2.2 * fine + .5);
      vec2 slip = vec2(wave * texel.x, 0.);
      vec3 sum = vec3(.020, .030, .075); float t = .15;
      for (int i = 0; i < 34; i++) {
        float pace = .20 + float(i) * .024; t += pace;
        vec4 q = viewProjection * vec4(p + ray * t, 1.);
        vec2 u = q.xy * .5 + .5 + slip;
        if (u.y > 1. || u.y < 0. || u.x < 0. || u.x > 1.) break;
        float gap = (q.z * .5 + .5 - texture2D(tDepth, u).r) * 219.9;
        if (gap > 0. && gap < pace * 1.25 + .1) { sum = texture2D(tLit, u).rgb; break; }
      }
      // The bulbs themselves, stretched by the ripples.
      for (int i = 0; i < ${max}; i++) {
        if (i >= count) break;
        if (lamp[i].y < 1.2) continue;
        vec4 q = viewProjection * vec4(lamp[i].x, -lamp[i].y, lamp[i].z, 1.);
        vec2 d = (q.xy * .5 + .5 - v) / texel; d.x += wave * .6; d /= fine;
        sum += glow[i] * exp(-abs(d.x) * .55 - abs(d.y) * .13) * .9;
      }
      vec4 who = texture2D(tMirror, v + slip);
      sum = mix(sum, who.rgb, who.a);
      col = col * .62 + min(sum, 1.6) * .60;
    }
    gl_FragColor = vec4(col, 1.);
  }`

// ---- Characters: one square each, always on the grid. Lit pixel by pixel.
export const cast = {
  vertexShader: `
    attribute vec4 rect, cut, foot, state, rim;
    attribute vec3 tone;
    uniform vec2 size;
    uniform float flip;
    varying vec2 px, at;
    varying vec4 vCut, vFoot, vState, vRim;
    varying vec3 vTone;
    void main() {
      vec2 k = position.xy + .5;
      px = vec2(k.x, 1. - k.y);
      vec2 p = rect.xy + px * rect.zw;
      // Upside down from the feet, for the pools.
      if (flip > .5) p.y = 2. * foot.w - p.y;
      at = p;
      vCut = cut; vFoot = foot; vState = state; vRim = rim; vTone = tone;
      gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.);
    }`,
  fragmentShader: `
    varying vec2 px, at;
    varying vec4 vCut, vFoot, vState, vRim;
    varying vec3 vTone;
    uniform sampler2D tAtlas;
    uniform vec2 span;
    uniform vec3 side;
    uniform float metre, flip;
    ${lamps}
    ${tools}
    vec4 pick(vec2 q) { if (q.x < 0. || q.y < 0. || q.x >= abs(vCut.z) || q.y >= vCut.w) return vec4(0.); return texture2D(tAtlas, (vCut.xy + floor(q) + .5) / span); }
    void main() {
      vec2 q = px * vec2(abs(vCut.z), vCut.w);
      if (vCut.z < 0.) q.x = -vCut.z - q.x;
      vec4 c = pick(q);
      float grain = bayer(floor(at));
      if (c.a < .1 || vState.y + grain < .5 && vState.y < 1.) discard;
      vec3 base = lin(c.rgb);
      if (vState.z > 2.5) { gl_FragColor = vec4(vTone * (.4 + lum(base)), 1.); return; }
      float high = max(vFoot.w - at.y, 0.) * (flip > .5 ? -1. : 1.) / metre;
      float across = px.x * 2. - 1.;
      vec3 p = vFoot.xyz + side * across * .5 + vec3(0., abs(high) * .62, 0.);
      vec3 n = normalize(side * across * 1.1 + vec3(eye.x, .45, eye.z));
      vec3 lit = vec3(.34, .37, .66) * (.8 + .3 * n.y);
      if (vState.z > 1.5) lit = vec3(1.);
      else if (vState.z > .5) lit = mix(vec3(.62, .42, .62), vec3(1.12, .92, .74), smoothstep(-.6, .9, -across + (1. - px.y) * .5));
      else for (int i = 0; i < ${max}; i++) {
        if (i >= count) break;
        vec3 d = lamp[i].xyz - p; float k = dot(d, d) * lamp[i].w;
        if (k > 1.) continue;
        k = 1. - k;
        lit += glow[i] * k * k * (.35 + .75 * max(dot(n, normalize(d)), 0.)) * .92;
      }
      vec3 col = base * min(lit, 1.9) * vState.w;
      // One bright pixel along the edge that looks at the nearest lamp.
      vec2 toward = vRim.xy * (vCut.z < 0. ? vec2(-1., 1.) : vec2(1.));
      if (vRim.z > .05 && pick(q + toward * 2.).a < .1 && pick(q + toward).a > .1 && lum(base) > .012) col += vTone * vRim.z * (.10 + base * 1.2) * vState.w;
      if (c.a < .9) col = base * 2.1;
      if (vState.x > .5) col = vec3(1.25, 1.2, 1.05);
      gl_FragColor = vec4(col, 1.);
    }`,
}
// The same drawing laid on the ground, on the same side as the shadows of the buildings.
export const shadow = {
  vertexShader: `
    attribute vec4 rect, cut, foot, state;
    uniform mat4 viewProjection;
    uniform float metre;
    varying vec2 q;
    varying vec3 vCut;
    varying float dark, tall;
    void main() {
      vec2 k = position.xy + .5;
      vec2 out2 = vec2(.872, .489), wide = vec2(-out2.y, out2.x);
      vec3 p = vec3(foot.x, .02, foot.z);
      p.xz += wide * (k.x - .5) * rect.z / metre * .92 + out2 * k.y * rect.w / metre * .5;
      q = vec2(k.x, 1. - k.y) * vec2(abs(cut.z), cut.w); vCut = vec3(cut.xy, 0.);
      dark = state.z > .5 ? 0. : .5 * step(1., state.y); tall = k.y;
      gl_Position = viewProjection * vec4(p, 1.);
    }`,
  fragmentShader: `
    varying vec2 q; varying vec3 vCut; varying float dark, tall;
    uniform sampler2D tAtlas; uniform vec2 span;
    void main() { if (dark < .04 || texture2D(tAtlas, (vCut.xy + floor(q) + .5) / span).a < .1) discard; gl_FragColor = vec4(dark * (1. - tall * .55)); }`,
}

// ---- Everything in one picture. Shock waves bend it, blows shake it.
export const compose = `
  varying vec2 v;
  uniform sampler2D tCity, tFloor, tCast, tOver;
  uniform vec2 texel, shake;
  uniform vec4 wave[6], beam[4];
  uniform vec3 beamTone[4];
  uniform float squash, hurt, time, fine;
  ${tools}
  vec3 world(vec2 p) {
    vec3 c = texture2D(tCity, p).rgb;
    vec4 f = texture2D(tFloor, p); c = mix(c, lin(f.rgb) * 1.15, f.a);
    vec4 a = texture2D(tCast, p); return mix(c, a.rgb, a.a);
  }
  void main() {
    vec2 u = v + shake * texel, bend = vec2(0.);
    float ring = 0.;
    for (int i = 0; i < 6; i++) {
      if (wave[i].w <= 0.) continue;
      vec2 d = u / texel - wave[i].xy; d.y /= squash;
      float r = length(d), e = exp(-pow((r - wave[i].z) / (7. * fine), 2.)) * wave[i].w;
      bend += d / max(r, 1.) * e * fine; ring += e;
    }
    vec2 q = u - floor(bend + .5) * texel;
    vec3 c = world(q);
    float split = floor((hurt * 2.4 + ring * .22) * fine + .2);
    if (split > .5) { c.r = world(q + vec2(split * texel.x, 0.)).r; c.b = world(q - vec2(split * texel.x, 0.)).b; }
    for (int i = 0; i < 4; i++) {
      if (dot(beamTone[i], vec3(1.)) <= 0.) continue;
      vec2 a = beam[i].xy, ax = beam[i].zw - a, d = u / texel - a;
      float l = length(ax), s = dot(d, ax) / (l * l), wide = 2. * fine + s * l * .20;
      if (s < 0. || s > 1.05) continue;
      float side = abs(dot(d, vec2(-ax.y, ax.x) / l)) / wide;
      float k = smoothstep(1., .45, side) * (1.05 - s * .75) * (.75 + .5 * soft(d * .08 / fine + time));
      c += beamTone[i] * k * .30;
    }
    vec4 o = texture2D(tOver, u);
    vec3 top = lin(o.rgb); float m = max(top.r, max(top.g, top.b)), sat = m - min(top.r, min(top.g, top.b));
    c = mix(c, top * (1. + .55 * smoothstep(.35, .8, sat)), o.a);
    // What is written on top keeps its blacks: the glow goes around it.
    gl_FragColor = vec4(c, 1. - o.a * .8);
  }`
export const shrink = `
  varying vec2 v; uniform sampler2D tMap; uniform vec2 dot1; uniform float first;
  void main() {
    vec3 c = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec3 s = min(texture2D(tMap, v + dot1 * vec2(i % 2 == 0 ? -.5 : .5, i < 2 ? -.5 : .5)).rgb, 4.);
      if (first > 0.) { float l = max(s.r, max(s.g, s.b)); s *= max(l - first, 0.) / max(l, 1e-4); }
      c += s;
    }
    gl_FragColor = vec4(c * .25, 1.);
  }`
export const blur = `
  varying vec2 v; uniform sampler2D tMap; uniform vec2 dot1;
  void main() {
    vec3 c = texture2D(tMap, v).rgb * .227;
    c += (texture2D(tMap, v + dot1 * 1.385).rgb + texture2D(tMap, v - dot1 * 1.385).rgb) * .316;
    c += (texture2D(tMap, v + dot1 * 3.231).rgb + texture2D(tMap, v - dot1 * 3.231).rgb) * .0703;
    gl_FragColor = vec4(c, 1.);
  }`
// The print: glow, dark corners and a little more colour.
export const last = `
  varying vec2 v; uniform sampler2D tFrame, tNear, tFar; uniform vec2 texel; uniform float hurt;
  ${tools}
  void main() {
    vec2 cell = floor(v / texel), mid = (cell + .5) * texel;
    vec4 f = texture2D(tFrame, mid);
    vec3 c = f.rgb + (texture2D(tNear, mid).rgb * .50 + texture2D(tFar, mid).rgb * .70) * f.a * (.40 + .60 * smoothstep(.0, .10, lum(f.rgb)));
    vec2 e = v - .5;
    c *= 1. - .55 * smoothstep(.18, .62, dot(e, e) * 1.5);
    c = mix(c, c * vec3(1.2, .55, .6), hurt * .22);
    vec3 over = max(c - .72, 0.); c = min(c, .72) + .28 * (1. - exp(-over * 2.6));
    c = dev(c); c = mix(vec3(lum(c)), c, 1.08);
    gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
  }`
