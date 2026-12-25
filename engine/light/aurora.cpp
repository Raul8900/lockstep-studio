// An aurora as it is built: sheets of light a few kilometres thick, standing on edge along the Earth's field, 100 to 400 km up.
// The sheets are a map seen from above (aurora.py draws it), light in each of three heights:
//   tex 0: r = green oxygen, 115 km   g = red oxygen, 250 km   b = nitrogen, the violet-pink hem at 95 km
// tex 1 (optional, u 20 > 0): the same map made very soft: the glow between the curtains
// u: 0-11 camera · 12 way of looking (0 camera, 1 all round, 2 all round but only the sky) · 13 half the map's width, km ·
//    14-15 the field's lean, km sideways per km up (x, y) · 16 brightness · 17 stars · 18 steps · 20 the glow between · 21 the hem
#include "light.hpp"

V3 shade(V2 p, const Frame& f) {
  V3 d, o;
  if (f.u(12) > .5f) {
    F lon = p.x * 3.14159265f, lat = p.y * 3.14159265f, c = cos(lat);          // the middle of the picture looks along +x, as Blender's skies do
    d = V3(cos(lon) * c, -sin(lon) * c, sin(lat));
  } else {
    d = ray(p, f).d;
  }
  if (f.w == 0) return V3();
  I up = d.z > .02f;
  if (!any(up)) return V3();
  const float R = 6371, half = f.u(13), lx = f.u(14), ly = f.u(15);
  const int n = int(f.u(18));
  F j = hash(toi(p.x * 7919.f + 9000.f), toi(p.y * 7907.f + 9000.f), I{});
  F green{}, red{}, hem{}, before{};
  F horiz = sqrt(max(1.f - d.z * d.z, 0.f));
  auto far = [&](F h) { return R * (sqrt(d.z * d.z + h * (2.f / R)) - d.z); };        // along the ray to that height, over a round Earth
  const float h0 = 88, h1 = 470;
  F s0 = far(splat(h0));
  for (int i = 0; i < n; i++) {
    float a = float(i) / n, b = float(i + 1) / n;                               // finer low down, where the light is
    F ha = splat(h0 + (h1 - h0) * a * a * .85f + (h1 - h0) * .15f * a), hb = splat(h0 + (h1 - h0) * b * b * .85f + (h1 - h0) * .15f * b);
    F h = mix(ha, hb, j), s1 = far(hb), ds = s1 - s0, s = mix(s0, s1, j);
    F x = d.x * s - lx * (h - 100.f), y = d.y * s - ly * (h - 100.f);
    F X = x * (.5f / half) + .5f, Y = y * (.5f / half) + .5f;
    F edge = smoothstep(0.f, .06f, X) * smoothstep(1.f, .94f, X) * smoothstep(0.f, .06f, Y) * smoothstep(1.f, .94f, Y);
    V3 m = f.tex(0, clamp(X, 0.f, .9999f), Y) * edge;
    F veil = f.u(20) > 0 ? f.tex(1, clamp(X, 0.f, .9999f), Y).y * edge * f.u(20) : F{};
    F g = (h - 112.f) / sel(h < 112.f, 7.f, 34.f), r = (h - 235.f) / sel(h < 235.f, 48.f, 95.f), v = (h - 97.f) / 6.f;
    green += m.x * exp(-g * g * .5f - .0f) * ds;
    red += (m.y + veil) * exp(-r * r * .5f) * ds;
    hem += m.z * exp(-v * v * .5f) * ds;
    s0 = s1;
  }
  float k = f.u(16) * .010f;
  V3 L = V3(.52f, 1.f, .34f) * (green * k * .7f) + V3(1.f, .040f, .055f) * (red * k * .55f) + V3(.95f, .16f, .60f) * (hem * k * f.u(21));   // oxygen's green with the pale nitrogen glow it comes with, its red, and the violet hem
  if (f.u(17) > 0) L += stars(d, 95.f, .10f) * (f.u(17) * smoothstep(.02f, .3f, d.z));
  F fade = smoothstep(.02f, .16f, d.z);                                         // lost in the air low down
  return sel(up, L * fade, V3());
}
