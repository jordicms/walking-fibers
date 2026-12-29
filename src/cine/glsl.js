// Pieces shared by the light and the finish of every cinematic look.
export const vertex = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }'
export const tools = `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 9.) * .08; }
  float lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
  // Irregular paving. Distance to the joint, and two random numbers of the stone.
  vec3 cobble(vec2 p, float loose) {
    vec2 n = floor(p), f = fract(p), mr = vec2(0.), mg = vec2(0.); float best = 9.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(i, j), r = g + .5 + (hash2(n + g) - .5) * loose - f; float d = dot(r, r);
      if (d < best) { best = d; mr = r; mg = g; }
    }
    float edge = 9.;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = mg + vec2(i, j), r = g + .5 + (hash2(n + g) - .5) * loose - f;
      if (dot(mr - r, mr - r) > 1e-5) edge = min(edge, dot(.5 * (mr + r), normalize(r - mr)));
    }
    return vec3(edge, hash2(n + mg + 31.));
  }
  // Courses of squared stone or brick.
  vec3 courses(vec2 p, vec2 size) {
    p /= size; float row = floor(p.y);
    p.x += .5 * mod(row, 2.) + hash(vec2(row, 3.)) * .3;
    vec2 n = floor(p), f = fract(p);
    vec2 e = min(f, 1. - f) * size;
    return vec3(min(e.x, e.y), hash2(n + 11.));
  }`
export const gbuffer = `
  uniform sampler2D tData, tTint, tNormal, tDepth;
  uniform vec2 texel;
  uniform float time, range, metre, rich;
  uniform mat4 inverseView;
  uniform vec3 eye, hero;
  float far(vec2 p) { return texture2D(tDepth, p).r * range; }
  vec3 place(vec2 p) { vec4 w = inverseView * vec4(p * 2. - 1., texture2D(tDepth, p).r * 2. - 1., 1.); return w.xyz / w.w; }`

// Every look adds sky(), surface(), shade() and air() to this.
export const light = (max, look) => `
  varying vec2 v;
  uniform vec4 lamp[${max}];
  uniform vec3 glow[${max}];
  uniform float aspect;
  ${gbuffer}
  ${tools}
  struct S { vec3 p, n, tint; float sun, shine, code, rough, wet, ao; };
  // Relief from the screen derivatives of a height, in metres.
  vec3 bump(S s, float h) {
    vec3 a = dFdx(s.p), b = dFdy(s.p), r1 = cross(b, s.n), r2 = cross(s.n, a);
    float d = dot(a, r1), hx = clamp(dFdx(h), -.05, .05), hy = clamp(dFdy(h), -.05, .05);
    return normalize(abs(d) * s.n - sign(d) * (hx * r1 + hy * r2) + 1e-7 * s.n);
  }
  bool flatTop(S s) { return s.n.y > .6; }
  vec2 wall(S s) { vec2 t = normalize(vec2(-s.n.z, s.n.x) + 1e-5); return vec2(dot(s.p.xz, t), s.p.y); }
  bool ground(S s) { return s.code < .12; }
  bool city(S s) { return s.code > .12 && s.code < .37; }
  bool church(S s) { return s.code > .28 && s.code < .37; }
  bool leaf(S s) { return s.code > .37 && s.code < .46; }
  bool person(S s) { return s.code > .8; }
  ${look}
  void main() {
    vec4 data = texture2D(tData, v);
    float z = far(v);
    if (z > range * .995) { gl_FragColor = vec4(sky(vec2((v.x - .5) * aspect, v.y)), 0.); return; }
    vec3 c = texture2D(tTint, v).rgb;
    S s = S(place(v), normalize(texture2D(tNormal, v).rgb * 2. - 1. + 1e-5), c * c, data.r, data.g * 8., data.b, .8, 0., 1.);
    surface(s);
    if (rich > .5) {
      float dim = 0.;
      for (int i = 0; i < 10; i++) {
        float a = float(i) * 2.4, r = i < 5 ? .3 + .08 * float(i) : 1. + .36 * float(i - 5);
        vec2 o = vec2(cos(a), sin(a)) * r * metre * texel;
        float p = z - far(v + o), q = z - far(v - o);
        dim += clamp((clamp(p, -r, r * 1.6) + clamp(q, -r, r * 1.6)) / r, 0., 1.) * (max(abs(p), abs(q)) > r * 7. ? .25 : 1.);
      }
      s.ao = 1. - clamp(dim * .125, 0., .85);
    }
    vec3 lit = shade(s) * s.ao, spec = vec3(0.), haze = vec3(0.);
    for (int i = 0; i < ${max}; i++) {
      if (lamp[i].w <= 0.) break;
      vec3 d = lamp[i].xyz - s.p;
      float l = length(d), k = l / lamp[i].w;
      if (k < 1.) {
        k = (1. - k * k); k *= k;
        float nl = dot(s.n, d) / l;
        lit += glow[i] * k * lampCurve(nl) * mix(1., s.ao, .6);
        spec += glow[i] * k * pow(max(dot(s.n, normalize(d / l + eye)), 0.), mix(90., 6., s.rough)) * (1. - s.rough) * 1.6;
      }
      float t = dot(d, eye);
      if (t > -.8 && t < 8.) { float q = length(d - eye * t); haze += glow[i] * (exp(-q * q * 1.4) * .5 + .05 / (.5 + q * q)); }
    }
    vec3 col = s.tint * lit + spec + s.tint * s.shine;
    gl_FragColor = vec4(max(air(col, s, haze), 0.), ground(s) ? s.wet : 0.);
  }`

// Mirror of the street in the puddles. The alpha of the light pass says how wet each point is.
export const mirror = `
  varying vec2 v;
  uniform sampler2D tLight;
  uniform mat4 viewProjection;
  ${gbuffer}
  ${tools}
  void main() {
    vec4 here = texture2D(tLight, v);
    vec3 col = here.rgb;
    if (here.a > .02) {
      vec3 p = place(v);
      vec2 w = vec2(noise(p.xz * 1.6 + time * .6), noise(p.xz * 1.6 - time * .5 + 9.)) - .5;
      vec3 n = normalize(vec3(w.x * .05, 1., w.y * .05)), ray = reflect(-eye, n);
      vec3 sum = vec3(0.); float hit = 0.;
      float step0 = .28 * (.92 + .16 * hash(gl_FragCoord.xy)), t = .1;
      for (int i = 0; i < 34; i++) {
        t += step0 * (.7 + float(i) * .075);
        vec4 q = viewProjection * vec4(p + ray * t, 1.);
        vec2 uv = q.xy * .5 + .5;
        if (uv.y > 1. || uv.x < 0. || uv.x > 1.) break;
        float gap = (q.z * .5 + .5) * range - far(uv);
        if (gap > .0 && gap < 2.6) { sum = texture2D(tLight, uv).rgb; hit = 1. - t / 16.; break; }
      }
      col += min(sum, 6.) * max(hit, 0.) * here.a * .55;
    }
    gl_FragColor = vec4(col, 1.);
  }`
export const shrink = `
  varying vec2 v; uniform sampler2D tMap; uniform vec2 dot1; uniform float first;
  void main() {
    vec3 c = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec3 s = min(texture2D(tMap, v + dot1 * vec2(i % 2 == 0 ? -.5 : .5, i < 2 ? -.5 : .5)).rgb, 12.);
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
// The look adds finish(), from linear light to the colours of the screen.
export const develop = (look) => `
  varying vec2 v;
  uniform sampler2D tLight, tGlow0, tGlow1, tGlow2, tGlow3;
  uniform float bloom, aspect;
  ${gbuffer}
  ${tools}
  vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  vec3 screen(vec3 c) { return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
  ${look}
  void main() {
    vec3 c = texture2D(tLight, v).rgb;
    c += (texture2D(tGlow0, v).rgb * .9 + texture2D(tGlow1, v).rgb * .8 + texture2D(tGlow2, v).rgb * .7 + texture2D(tGlow3, v).rgb * .6) * bloom;
    gl_FragColor = vec4(clamp(finish(c), 0., 1.), 1.);
  }`
