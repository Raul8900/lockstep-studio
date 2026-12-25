// A camp fire, upright in a square picture: x -1..1, y 0 at the coals to 2. u: 0 time · 1 how big
#include "light.hpp"
V3 shade(V2 p, const Frame& f) {
  float t = f.u(0), big = f.u(1);
  F y = (p.y + 1.f) / big, x = p.x / big;
  F sway = .10f * noise(V2(y * 1.1f - t * 1.6f, 3.f), 1) * y;
  V3 c;
  for (int k = 0; k < 4; k++) {                                    // tongues, one behind another
    float off = (k - 1.5f) * .24f, sp = 2.2f + .4f * k;
    F q = x - off * (1.f - .45f * y) - sway;
    F wx = q + .20f * noise(V2(q * 2.2f + 7.f * k, y * 1.7f - t * sp), 2 + k) * sat(y * 1.6f) + .09f * noise(V2(q * 5.f + 3.f * k, y * 3.6f - t * sp * 1.7f), 12 + k) * sat(y * 1.2f);
    float top = 1.25f + .30f * k * (k < 2 ? 1 : -.4f) + .25f * std::sin(t * (3.1f + k) + k * 2.f);
    F w = .27f * pow(sat(1.f - y / top), .75f) * (.75f + .5f * smoothstep(0.f, .22f, y));
    F d = 1.f - abs(wx) / max(w, 1e-3f);
    F lick = smoothstep(-.10f, .85f, d + .35f * noise(V2(wx * 9.f, y * 4.f - t * sp * 2.f), 22 + k)) * smoothstep(top, top * .55f, y) * smoothstep(-.02f, .10f, y);
    F hollow = 1.f - .55f * smoothstep(.45f, 1.f, d) * smoothstep(.55f, .05f, y);
    F e = lick * hollow;
    c += V3(e * 5.2f, e * e * 2.1f, e * e * e * .50f);
  }
  F spark{};                                                       // embers going up
  for (int k = 0; k < 9; k++) {
    float ph = t * (.55f + .07f * k) + k * .377f, u = ph - std::floor(ph), id = std::floor(ph) + k * 13.f;
    float sx = .5f * std::sin(id * 12.9f) + .16f * std::sin(ph * 9.f + k), sy = -.8f + 1.9f * u;
    spark += exp(-(sq(p.x - sx * (.3f + u)) + sq(p.y - sy)) * 9000.f) * (1.f - u);
  }
  return c + V3(6.f, 2.2f, .5f) * spark;
}
