// The Sun, close to a great sunspot group: a skin of fire combed along the spots' own field lines, dark hearts, two ribbons of white
// fire, an arcade of glowing loops over them, and the twisted rope of plasma that is thrown off.
// World: the Sun is a ball of radius 10 centred at (0, 0, -10); the group is at the top, (0, 0, 0), z up.
// u: 0-11 camera · 12 time · 13 the fire (0..1.5) · 14 the loops · 15 how far the ribbons have parted · 16 the rope (0..1) · 17 exposure · 18 stars
#include "light.hpp"

// The great group of 1 September 1859, laid out from Carrington's own drawing (its six big spots and the small ones round them).
// x, y · half its length, half its width (to the outside of the combed edge), its slant · the pole's strength (whole numbers: the threads close round each spot) · how much is dark heart
static const float SPOTS[][7] = {
  {.33f, .47f, .50f, .19f, -.03f, -1, .42f}, {-.53f, .17f, .47f, .30f, .17f, 2, .46f}, {.20f, -.10f, .42f, .31f, .10f, -1, .46f}, {-.48f, -.40f, .60f, .27f, -.32f, 2, .44f},
  {.56f, .12f, .25f, .19f, .5f, -1, .44f}, {.76f, -.24f, .24f, .22f, .3f, -1, .46f},
  {-1.62f, .12f, .12f, .10f, .2f, 0, .46f}, {-1.22f, .05f, .20f, .10f, .35f, 0, .40f}, {-2.05f, -.62f, .14f, .12f, .1f, 0, .5f}, {-1.44f, -.80f, .16f, .07f, .1f, 0, .4f}, {-1.02f, -.72f, .22f, .13f, -.05f, 0, .42f},
  {.80f, .36f, .045f, .04f, 0, 0, .7f}, {-.20f, .72f, .05f, .045f, 0, 0, .7f}, {-1.10f, -.22f, .045f, .04f, 0, 0, .7f}, {.30f, .78f, .13f, .08f, 1.1f, 0, .45f}};

V3 skin(V2 g, F mu, float t, float far) {
  // the field: how far along a line (phi), and which line (psi)
  F phi{}, psi{}, near = splat(9.f), shade = splat(1.f), heart{}, comb_near{};
  for (auto& s : SPOTS) {
    V2 d(g.x - s[0], g.y - s[1]);
    F r2 = dot(d, d) + 1e-6f;
    if (s[5] != 0) { phi += log(r2) * (.5f * s[5]); psi += atan2(d.y, d.x) * s[5]; }
    V2 e_ = rot(d, -s[4]);
    near = min(near, len(V2(e_.x / s[2], e_.y / s[3])));
  }
  V2 w(g.x + .02f * noise(g * 7.f, 71), g.y + .02f * noise(g * 7.f, 72));
  V3 line(cos(psi), sin(psi), phi * .10f);
  F fib = noise(V3(line.x * 7.f, line.y * 7.f, phi * 1.1f - t * .10f), 5) * .8f + noise(V3(line.x * 17.f, line.y * 17.f, phi * 2.6f - t * .22f), 6) * .75f + noise(V3(line.x * 38.f, line.y * 38.f, phi * 5.f - t * .4f), 7) * .5f;
  F calm = smoothstep(.85f, 1.65f, near + .8f * fbm(g * 1.3f, 3, 9));                       // far from the spots the threads give way to boiling
  // boiling: cells in cells, warped
  V2 q = w * 27.f + V2(noise(g * 5.f + V2(t * .05f, 0.f), 3), noise(g * 5.f, 4)) * 1.1f;
  F fx = floor(q.x), fy = floor(q.y), d1 = splat(9.f), d2 = splat(9.f), id{};
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      I X = toi(fx) + i, Y = toi(fy) + j;
      F a = hash(X, Y, I{} + 1) * 6.2831f + t * (.6f + hash(X, Y, I{} + 2)), r = .16f + .26f * hash(X, Y, I{} + 3);
      V2 c(fx + float(i) + .5f + r * cos(a) - q.x, fy + float(j) + .5f + r * sin(a) - q.y);
      F d = dot(c, c);
      I n = d < d1;
      d2 = sel(n, d1, min(d2, d)); id = sel(n, hash(X, Y, I{} + 9), id); d1 = min(d1, d);
    }
  F edge = sqrt(d2) - sqrt(d1);
  F cell = smoothstep(-.05f, .75f, edge + .18f * noise(q * 2.2f, 8)) * (.55f + .6f * id) + .16f * noise(q * 3.1f, 10);
  F broil = fbm(g * 2.2f + V2(0.f, t * .03f), 5, 21, .6f);                                 // the great slow pattern over it
  F threads = ridged(V2(g.x * 6.f + .5f * noise(g * 3.f, 22), g.y * 6.f + t * .05f), 4, 23, .6f) - 1.1f;
  F rough = cell * mix(.55f, .30f, far) + broil * .42f + threads * .34f;
  F e = mix(.34f + fib * .42f + broil * .18f, .26f + rough * .67f, calm);
  // the spots, cut into it
  for (auto& s : SPOTS) {
    V2 d(g.x - s[0], g.y - s[1]);
    d = d + V2(noise(g * 6.f, 81), noise(g * 6.f, 82)) * (.16f * s[3]);              // no spot is an ellipse
    d = rot(d, -s[4]);
    F r = len(V2(d.x / s[2], d.y / s[3])), a = atan2(d.y / s[3], d.x / s[2]);
    V2 ring(cos(a), sin(a));
    float m = 9.f + 13.f * (s[2] + s[3]);
    F comb = noise(V3(ring.x * m, ring.y * m, r * 2.f - t * .16f), 13) * .8f + noise(V3(ring.x * m * 2.3f, ring.y * m * 2.3f, r * 3.f - t * .25f), 14) * .6f;
    F rag = noise(V2(ring.x * 1.7f + s[0] * 9.f, ring.y * 1.7f), 11) * .16f;
    float core = s[6];
    F inn = smoothstep(core * .80f, core * 1.25f, r + rag * .8f + comb * .13f + .22f * noise(V2(d.x * 8.f + s[0] * 9.f, d.y * 5.f), 83)), out = smoothstep(.72f, 1.12f, r + rag + comb * .20f);
    F pen = .13f + .22f * sat(comb * .9f + .45f) + .06f * r;
    e = mix(mix(splat(.004f), pen, inn), e, out);
  }
  F plage = smoothstep(.35f, 1.1f, fbm(g * 3.4f, 4, 27) + 1.05f * exp(-near * near * .10f)) * smoothstep(.95f, 1.5f, near);
  e += plage * (.30f + .5f * sat(fib)) * .75f;
  e = max(e, 0.f) * (.35f + .65f * pow(max(mu, .02f), .7f));
  e = e * (.30f + e * .72f);
  F h = e * e;
  e = e / (1.f + .22f * h); h = e * e;
  return V3(e * 1.55f + h * .50f, h * .98f + e * .05f, h * e * .30f + h * .010f);           // blackened red, orange, gold, white
}

V2 ribbons(V2 g, float part, float t) {                                                   // its white heart, its ragged orange edge
  F wob = .09f * sin(g.x * 4.1f + .4f) + .05f * noise(V2(g.x * 5.f, splat(t * .3f)), 31);
  F a = g.y - (.05f + part) - wob, b = g.y + (.05f + part) - wob * .7f - .05f * sin(g.x * 6.3f);
  a = a + .016f * noise(V2(g.x * 23.f, splat(t * .8f)), 37) + .008f * noise(V2(g.x * 61.f, splat(t * 1.5f)), 38);
  b = b + .016f * noise(V2(g.x * 23.f, splat(t * .8f + 5.f)), 37) + .008f * noise(V2(g.x * 61.f, splat(t * 1.5f + 5.f)), 38);
  F wa = .007f + .030f * pow(sat(.5f + .8f * noise(V2(g.x * 5.f, splat(t * .5f)), 33)), 1.6f), wb = .007f + .030f * pow(sat(.5f + .8f * noise(V2(g.x * 5.f, splat(t * .5f + 9.f)), 34)), 1.6f);
  float far_ = .12f + .95f * std::min(1.f, std::max(0.f, (part - .05f) / .16f));               // from between the spots (his A and B) on towards C and D
  F ends = smoothstep(-.62f, -.36f, g.x) * smoothstep(far_, far_ - .30f, g.x);
  F kern = .62f + .55f * noise(V2(g.x * 7.f, splat(t * 1.1f)), 35);
  F lick = .5f + .9f * noise(V2(g.x * 34.f, g.y * 16.f - t * 1.2f), 36) + .5f * noise(V2(g.x * 80.f, g.y * 40.f - t * 2.f), 39);        // its edge burns outward in tongues
  F behind = exp(-sat(-a) * 11.f) * smoothstep(.02f, -.02f, a) + exp(-sat(b) * 11.f) * smoothstep(-.02f, .02f, b);
  F fa = exp(-sat(-a) / (.075f * max(lick, .08f))) * exp(-sat(a) / .012f), fb = exp(-sat(b) / (.075f * max(lick, .08f))) * exp(-sat(-b) / .012f);
  return V2(ends * ((exp(-sq(a / wa)) + exp(-sq(b / wb))) * max(kern, .12f)), ends * (fa + fb) + ends * behind * .05f);
}

V3 shade(V2 p, const Frame& f) {
  Ray r = ray(p, f);
  float t = f.u(12), fire = f.u(13), loops = f.u(14), part = f.u(15), rope = f.u(16);
  V3 C(0.f, 0.f, 10.f), o = r.o + C;
  V2 h = ball(o, r.d, 10.f);
  I hit = (h.x < h.y) & (h.x > 0.f);
  V3 c;
  F tmax = splat(90.f);
  F jit = hash(toi(p.x * 7919.f + 9000.f), toi(p.y * 7907.f + 9000.f), I{} + 3);
  if (f.u(18) > 0) c += sel(hit, V3(), stars(r.d, 90.f, .08f) * f.u(18));
  if (any(hit)) {
    V3 P = o + r.d * h.x, n = P * .1f;
    V2 g(asin(n.x) * 10.f, asin(n.y) * 10.f);
    float dist = std::sqrt(sq(f.u(0)) + sq(f.u(1)) + sq(f.u(2)));
    V3 s = skin(g, -dot(n, r.d), t, smoothstep(5.f, 14.f, dist));
    if (fire > 0) {
      V2 k = ribbons(g, part, t) * fire;
      F wash = exp(-(sq(g.x / 1.1f) + sq(g.y / .5f)) * 1.4f) * fire * .30f;
      s += V3(1.f, .80f, .52f) * (k.x * 24.f) + V3(1.f, .33f, .06f) * (k.y * 2.6f) + V3(1.f, .36f, .09f) * (wash * .95f * (.25f + s.x));
    }
    c = sel(hit, s, c);
    tmax = sel(hit, h.x, tmax);
  }
  {   // the limb: a hair-fine fringe of jets, then a glow
    F b = -dot(o, r.d);
    V3 q = o + r.d * max(b, 0.f);
    F alt = max(len(q) - 10.f, 0.f), at = atan2(q.x, q.y + 1e-4f);
    V3 dir = norm(q);
    F jets = .62f + .55f * noise(dir * 420.f + V3(0.f, 0.f, t * .5f), 41) + .45f * noise(dir * 110.f, 42);
    c += sel(hit, V3(), V3(1.f, .22f, .05f) * (exp(-alt / (.045f * max(jets, .25f))) * .9f + exp(-alt / 1.1f) * .05f));
  }
  if (loops > 0) {   // the arcade: strands from one ribbon over to the other
    V3 lo(-1.7f, -.95f, -.02f), hi(1.8f, .95f, .95f), inv(1.f / r.d.x, 1.f / r.d.y, 1.f / r.d.z);
    V3 a3 = (lo - r.o) * inv, b3 = (hi - r.o) * inv;
    F a = max(max(max(min(a3.x, b3.x), min(a3.y, b3.y)), min(a3.z, b3.z)), 0.f), b = min(min(min(max(a3.x, b3.x), max(a3.y, b3.y)), max(a3.z, b3.z)), tmax);
    I in = b > a;
    if (any(in)) {
      const int n = 90;
      F ds = (b - a) / float(n), glow{}, hot{};
      for (int i = 0; i < n; i++) {
        V3 q = r.o + r.d * (a + ds * (float(i) + jit));
        F z = q.z + (q.x * q.x + q.y * q.y) * .05f;
        F y = q.y - .08f * sin(q.x * 4.1f + .4f);
        F x = q.x - y * 1.5f;                                                       // sheared: the loops lean across
        F rad = sqrt(y * y + sq(z * .80f));
        F s1 = noise(V2(x * 21.f, rad * 5.f), 51), s2 = noise(V2(x * 55.f, rad * 9.f), 52);
        F fine = sat(s1 * 2.3f + s2 * 1.7f - .80f);
        F high = .24f + .52f * sat(.5f + noise(V2(x * 5.f, splat(t * .1f)), 53) * 1.2f);                 // some loops tall, some low
        F d = fine * fine * smoothstep(part + .01f, part + .06f, rad) * sat((part + high - rad) / (high * .45f)) * sat((part + high - rad) / (high * .45f)) * smoothstep(-.84f, -.40f, x) * smoothstep(1.02f, .50f, x) * smoothstep(-.01f, .10f, z);
        glow += d * ds;
        hot += d * ds * smoothstep(part + .20f, part + .05f, rad);
      }
      c += sel(in, V3(1.f, .34f, .08f) * (glow * loops * 9.f) + V3(1.f, .82f, .62f) * (hot * loops * 7.f), V3());
    }
  }
  if (rope > 0) {   // the rope: an arch with both feet on the Sun, its strands twisted round it; before it, a thin bright front
    float R0 = .35f + rope * 6.6f, zc = -.15f + rope * 7.4f, thick = .10f + rope * 2.5f;
    V3 cc(.1f, 0.f, zc);
    V2 sh = ball(r.o - cc, r.d, R0 * 1.35f + thick * 1.7f);
    F a = max(sh.x, 0.f), b = min(sh.y, tmax);
    I in = b > a;
    if (any(in)) {
      const int n = 110;
      F ds = (b - a) / float(n), g1{}, g2{}, g3{};
      for (int i = 0; i < n; i++) {
        V3 q = r.o + r.d * (a + ds * (float(i) + jit)) - cc;
        q = q + V3(noise(q * (1.6f / thick), 61), noise(q * (1.6f / thick), 62), noise(q * (1.6f / thick), 63)) * (.16f * thick);
        F ang = atan2(q.x, q.z), rr = len(V2(q.x * 1.24f, sel(q.z < 0.f, q.z * .72f, q.z))), y = q.y;
        F narrow = .22f + .78f * smoothstep(2.6f, .7f, abs(ang));                    // thin at the feet, full at the crown
        V2 tube((rr - R0) / (thick * narrow), y / (thick * 1.25f * narrow));
        F m = len(tube), th = atan2(tube.y, tube.x) + ang * 2.6f + t * .25f;
        V2 cs(cos(th), sin(th));
        F s1 = noise(V3(cs.x * 3.4f, cs.y * 3.4f, m * 3.2f + ang * .8f), 64), s2 = noise(V3(cs.x * 8.f, cs.y * 8.f, m * 6.f + ang * 1.7f), 65), s3 = noise(V3(cs.x * 18.f, cs.y * 18.f, m * 11.f + ang * 3.f), 66);
        F str = sat(s1 * 1.1f + s2 * .9f + s3 * .6f - .02f);
        F body = smoothstep(1.05f, .55f, m), wall = exp(-sq((m - .80f) / .22f));
        g1 += ds * str * str * (body * .8f + wall * 1.3f);
        g2 += ds * pow(str, 3.f) * smoothstep(.55f, .05f, m);
        F fr = exp(-sq((m - 1.42f) / .06f)) * smoothstep(1.9f, .6f, abs(ang)) * sel(rr > R0, 1.f, 0.f);
        g3 += ds * fr * (.6f + .8f * sat(s1 + .3f));
      }
      float k = 1.f / thick;
      c = sel(in, c * exp(-(g1 * k * 1.6f + g3 * k * .12f)), c);                      // it hides what is behind it
      c += sel(in, V3(1.f, .30f, .085f) * (g1 * k * 2.6f) + V3(1.f, .66f, .36f) * (g1 * g1 * k * k * 1.9f + g2 * k * 7.f) + V3(1.f, .34f, .20f) * (g3 * k * .85f * smoothstep(.10f, .34f, rope)), V3());
    }
  }
  return c * f.u(17);
}
