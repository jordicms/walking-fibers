// Stone, tiles and ink lines shared by several cinematic looks. All of it is worked out from the position in the town.
export const stone = `
  vec3 paveStones(inout S s, float fine) {
    vec3 c = cobble(s.p.xz / .62, .72);
    float body = smoothstep(.02, .16, c.x);
    s.tint *= mix(1., mix(.42, 1., body) * (.78 + .42 * c.y), fine);
    s.n = mix(s.n, bump(s, (smoothstep(0., .22, c.x) + .5 * c.y + .35 * noise(s.p.xz * 7.)) * .045), fine);
    return c;
  }
  void ashlar(inout S s, float fine) {
    vec2 q = wall(s);
    vec3 c = courses(q, vec2(1.05, .46));
    float body = smoothstep(.004, .04, c.x), grit = fbm(q * 3.1);
    s.tint *= mix(1., mix(.55, 1., body) * (.80 + .34 * c.y), fine) * (.72 + .5 * grit);
    s.n = mix(s.n, bump(s, (body + .5 * c.z + .8 * grit) * .03), fine);
  }`
export const roofs = `
  void tiles(inout S s, float fine) {
    vec2 q = s.p.xz * mat2(.95, -.31, .31, .95);
    float row = floor(q.y / .52), u = q.x / .36 + .5 * mod(row, 2.), k = fract(q.y / .52);
    float round = abs(sin(u * 3.14159));
    float h = hash(vec2(floor(u), row));
    s.tint *= mix(1., (.60 + .5 * round) * (.76 + .4 * h) * mix(.62, 1., smoothstep(0., .22, k)), fine);
    s.n = mix(s.n, bump(s, (round * .8 + k * .6) * .05), fine);
  }`
// Contours from the buffers. x: silhouettes, y: creases, both from 0 to 1.
export const inks = `
  vec3 normalAt(vec2 p) { return texture2D(tNormal, p).rgb * 2. - 1.; }
  vec2 contour(vec2 p, float wide, float thin) {
    float z = far(p), id = texture2D(tData, p).b, far0 = 0., crease = 0.;
    vec3 n = normalAt(p);
    // Seen at a low angle, the depth of the ground runs away from pixel to pixel.
    float slant = 2.6 / (metre * max(abs(dot(normalize(n), eye)), .02));
    for (int i = 0; i < 4; i++) {
      float a = float(i) * .7854 + .39;
      vec2 d = vec2(cos(a), sin(a)) * texel, o = d * wide, q = d * thin;
      float l = far(p + o), r = far(p - o), il = texture2D(tData, p + o).b, ir = texture2D(tData, p - o).b;
      far0 = max(far0, smoothstep(.35 + slant, .8 + slant, abs(l + r - 2. * z)));
      far0 = max(far0, step(.55, max(max(id, il), ir)) * smoothstep(.35, .6, abs(il - ir)));
      crease = max(crease, smoothstep(.35, .8, 1. - dot(normalAt(p + q), normalAt(p - q))));
      crease = max(crease, smoothstep(.12 + slant, .3 + slant, abs(far(p + q) + far(p - q) - 2. * z)));
    }
    return vec2(far0, crease);
  }`
