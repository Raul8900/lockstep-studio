// The Earth from space (radius 1, north up +z, longitude 0 along +x): day (a real day's weather) and night, air, city lights that can go out,
// the two crowns of aurora, and the Sun's cloud of plasma breaking round its magnetic field.
// tex 0 day, 1 night lights, 2 one region in detail (31-34)
// u: 0-11 camera · 12-14 towards the Sun · 15 time · 16 city lights · 17-19 where the lights fail from · 20 how far it has spread, radians ·
//    21 aurora · 22 its distance from the magnetic pole, radians · 23 how red (0 green .. 1 crimson) · 24 how bright the ground · 25 the plasma's
//    front, along the Sun's direction · 26 plasma · 27 where the field stands off · 28 stars · 29 exposure · 30 moonlight · 36 how frayed the curtains · 37 how wide · 38 how round the cloud's front · 39 how ragged · 40 how solid its edge · 41-43 where it comes from ·
//    31-34 the region: west, east, south, north, in turns and half turns (0..1) · 35 how sharp the aurora's rays
#include "light.hpp"

const float PI = 3.14159265f;
static inline V3 pole() { float la = 78.6f * PI / 180, lo = -66.f * PI / 180; return V3(std::cos(la) * std::cos(lo), std::cos(la) * std::sin(lo), std::sin(la)); }

V3 shade(V2 p, const Frame& f) {
  Ray r = ray(p, f);
  V3 S = u3(f, 12), c;
  float t = f.u(15), expo = f.u(29);
  V2 h = ball(r.o, r.d, 1.f);
  I hit = (h.x < h.y) & (h.x > 0.f);
  F sd = dot(r.d, S);
  if (f.u(28) > 0) c += sel(hit, V3(), stars(r.d, 100.f, .09f) * f.u(28));
  F tmax = sel(hit, h.x, 400.f);
  if (any(hit)) {
    V3 n = r.o + r.d * h.x;
    F lon = atan2(n.y, n.x) / (2 * PI) + .5f, lat = asin(clamp(n.z, -1.f, 1.f)) / PI + .5f;
    F mu = max(-dot(n, r.d), 0.f), sun = dot(n, S);
    V3 land = f.tex(0, lon, lat);
    if (f.u(32) > f.u(31)) {
      F x = (lon - f.u(31)) / (f.u(32) - f.u(31)), y = (lat - f.u(33)) / (f.u(34) - f.u(33));
      F e = smoothstep(0.f, .05f, x) * smoothstep(1.f, .95f, x) * smoothstep(0.f, .05f, y) * smoothstep(1.f, .95f, y);
      land = mix(land, f.tex(2, clamp(x, 0.f, .9999f), y), e);
    }
    F sea = smoothstep(.0f, .012f, land.z - land.x * 1.02f) * smoothstep(.12f, .03f, land.x);
    F day = smoothstep(-.03f, .16f, sun), warm = smoothstep(.42f, .02f, sun);
    V3 sunlit = mix(V3(1.f, .96f, .90f), V3(1.f, .50f, .20f), warm) * (max(sun, 0.f) * 2.6f + .05f) * day;
    F cl = smoothstep(.10f, .50f, min(land.x, min(land.y, land.z)));
    V3 half = norm(S - r.d);
    F glint = pow(max(dot(n, half), 0.f), 160.f) * .9f + pow(max(dot(n, half), 0.f), 24.f) * .10f;
    c = sel(hit, (land * (1.15f * f.u(24)) + V3(.002f, .006f, .016f) * sea) * sunlit + sunlit * (glint * sea * .8f), c);
    V3 night = V3(.012f, .017f, .032f) * f.u(30);
    c += sel(hit, land * 2.6f * night, V3());
    if (f.u(16) > 0) {
      V3 l = f.tex(1, lon, lat);
      F k = max(l.x - .035f, 0.f) * 1.04f, out = splat(1.f);
      if (f.u(20) > 0) {                       // district after district, not all at once
        F d = acos(clamp(dot(n, u3(f, 17)), -1.f, 1.f));
        V3 cell = n * 26.f;
        F hh = hash(toi(floor(cell.x + noise(n * 40.f, 91))), toi(floor(cell.y + noise(n * 40.f, 92))), toi(floor(cell.z)));
        F when = d + (hh - .5f) * .16f + .05f * noise(n * 9.f, 93);
        F gone = smoothstep(-.012f, .012f, f.u(20) - when);
        F last = exp(-sq((f.u(20) - when) / .02f)) * 1.3f;                         // a flare as each goes
        out = 1.f - gone + last * (1.f - gone * .7f);
      }
      F dark = smoothstep(.06f, -.10f, sun);
      c += sel(hit, V3(1.f, .56f, .22f) * (pow(k, 1.25f) * 7.f * f.u(16) * out * dark * (1.f - cl * .75f)) + V3(1.f, .8f, .6f) * (pow(k, 3.f) * 9.f * f.u(16) * out * dark * (1.f - cl * .75f)), V3());
    }
    // the air in front of the ground
    F air = pow(1.f - mu, 3.2f) * .85f + .06f;
    F lit = smoothstep(-.12f, .22f, sun);
    c = sel(hit, c * (1.f - air * .55f * lit) + mix(V3(.10f, .28f, .85f), V3(.9f, .34f, .10f), smoothstep(.20f, -.06f, sun)) * (air * lit * .95f), c);
  }
  {   // the thin blue line
    F b = max(-dot(r.o, r.d), 0.f);
    V3 q = r.o + r.d * b;
    F alt = len(q) - 1.f, sun = dot(q, S) / max(len(q), .01f);
    F lit = smoothstep(-.16f, .25f, sun);
    V3 col = mix(V3(.10f, .30f, 1.f), V3(1.f, .36f, .10f), smoothstep(.16f, -.10f, sun));
    F k = exp(-max(alt, 0.f) / .0075f);
    c += sel(hit | (b <= 0.f), V3(), col * (k * lit * 1.7f) + V3(.05f, .30f, .10f) * (exp(-sq((alt - .0145f) / .003f)) * .06f));   // and the faint green of the night air
  }
  F jit = hash(toi(p.x * 7919.f + 9000.f), toi(p.y * 7907.f + 9000.f), I{} + 7);
  if (f.u(21) > 0) {   // the crowns
    V3 M = pole(), A = norm(cross(M, V3(0.f, 0.f, 1.f))), B = cross(M, A);
    V2 o1 = ball(r.o, r.d, 1.072f), i1 = ball(r.o, r.d, 1.0135f);
    F a = max(o1.x, 0.f), e = min(o1.y, tmax);
    I in = (o1.x < o1.y) & (e > a);
    // skip the hollow between: near part, then far part
    for (int half = 0; half < 2; half++) {
      I holl = (i1.x < i1.y);
      F a0 = half ? sel(holl, max(i1.y, 0.f), splat(1e6f)) : a, b0 = half ? e : sel(holl & (i1.x > 0.f), min(i1.x, e), sel(holl, splat(-1.f), e));
      I on = in & (b0 > a0);
      if (!any(on)) continue;
      const int n = 72;
      F ds = min((b0 - a0) / float(n), .02f), g{}, rd{}, hm{};
      for (int i = 0; i < n; i++) {
        V3 q = r.o + r.d * (a0 + ds * (float(i) + jit));
        F R = len(q), km = (R - 1.f) * 6371.f;
        V3 u = q / R;
        F cm = dot(u, M), south = sel(cm < 0.f, 1.f, 0.f);
        F th = acos(clamp(abs(cm), 0.f, 1.f)), ph = atan2(dot(u, B), dot(u, A));
        V2 ring(cos(ph), sin(ph));
        F sunside = dot(u, S);
        F th0 = f.u(22) - .06f * sunside + .030f * noise(V3(ring.x * 2.2f, ring.y * 2.2f, t * .10f + south * 9.f), 95) + f.u(36) * .014f * noise(V3(ring.x * 8.f, ring.y * 8.f, t * .22f + south * 9.f), 96);
        F wob = f.u(36) * .0060f * noise(V3(ring.x * 34.f, ring.y * 34.f, t * .5f), 97) + f.u(36) * .0022f * noise(V3(ring.x * 110.f, ring.y * 110.f, t * .9f), 98);
        F rays = .35f + 1.3f * sat(.5f + noise(V3(ring.x * 420.f, ring.y * 420.f, t * 1.1f), 99) * f.u(35)) * (.6f + .8f * sat(.4f + noise(V3(ring.x * 24.f, ring.y * 24.f, t * .4f), 100)));
        F d{};
        for (int k = 0; k < 4; k++) {
          float off = (k - 1.6f) * .034f, wd = (.0022f + .0009f * k) * f.u(37);
          F s = th - th0 - off - wob * (1.f + .5f * k) - .022f * noise(V3(ring.x * 5.f + 3.f * k, ring.y * 5.f, t * .15f), 101 + k) - f.u(36) * .010f * noise(V3(ring.x * 15.f + 3.f * k, ring.y * 15.f, t * .25f), 121 + k);
          d += (exp(-sq(s / wd)) + .10f * exp(-abs(s) / (wd * 4.f))) * smoothstep(-.30f, .50f, noise(V3(ring.x * 3.f, ring.y * 3.f + 7.f * k, t * .12f), 105 + k)) * 1.6f;
        }
        F veil = exp(-sq((th - th0) / .055f)) * (.055f * f.u(37)), low = exp(-sq((th - th0 - .085f) / .060f)) * (.075f * f.u(37));      // the soft red glow reaches further from the pole than the green
        F hg = (km - 118.f) / sel(km < 118.f, 8.f, 36.f), hr = (km - 240.f) / sel(km < 240.f, 55.f, 90.f), hv = (km - 98.f) / 7.f;
        g += (d * rays + veil) * exp(-hg * hg * .5f) * ds;
        rd += (d * (.3f + .7f * rays) * .35f + veil * .5f + low * 2.6f) * exp(-hr * hr * .5f) * ds;
        hm += d * rays * exp(-hv * hv * .5f) * ds;
      }
      float red = f.u(23), k = f.u(21) * 30.f;
      V3 add = V3(.36f, 1.f, .40f) * (g * k * (1.8f - red * .8f)) + V3(1.f, .05f, .08f) * (rd * k * (.12f + red * .55f)) + V3(.9f, .2f, .75f) * (hm * k * 1.1f);
      c += sel(on, add, V3());
    }
  }
  if (f.u(26) > 0) {   // the Sun's cloud, parted by the field
    float X = f.u(25), so = f.u(27);
    V3 S = u3(f, 41), U = norm(cross(S, V3(.13f, .37f, .92f))), W = cross(U, S);
    // only where it is: between its front and its tail
    F ds_ = dot(r.d, S), os = dot(r.o, S), inv = 1.f / sel(abs(ds_) < 1e-4f, 1e-4f, ds_);
    F s0 = (X - 2.4f * f.u(39) - os) * inv, s1 = (X + 40.f - os) * inv;
    V2 bb = ball(r.o, r.d, 60.f);
    F a = max(max(min(s0, s1), bb.x), 0.f), e = min(min(max(s0, s1), bb.y), tmax);
    I in = e > a;
    if (any(in)) {
      const int n = 170;
      F g{}, hot{}, near = a, span = e - a;
      for (int i = 0; i < n; i++) {
        F u0 = splat(float(i) / n), k0 = (float(i) + jit) / float(n);
        F tt = near + span * k0 * (.35f + .65f * k0), ds = span * (.35f + 1.3f * k0) / float(n);
        V3 q = r.o + r.d * tt;
        F s = dot(q, S), x = dot(q, U), y = dot(q, W), rr = x * x + y * y;
        F bow = s - so * 1.15f + rr * (.26f / so);                                      // above 0: outside the field's bow
        F wave = 1.5f * noise(V3(x * .16f, y * .16f, t * .1f), 111) + .5f * noise(V3(x * .55f, y * .55f, t * .2f), 116);
        F front = s - X - rr * f.u(38) + wave * f.u(39);                                            // how far behind the front
        F ins = smoothstep(-.4f, 2.2f, front) * exp(-max(front, 0.f) / 13.f);
        F push = exp(-max(bow, 0.f) * .55f);
        V3 k((x * (1.f - .45f * push)) * .085f, (y * (1.f - .45f * push)) * .085f, (front + rr * .02f * push) * .27f + 3.f);        // shells and arcs one behind the other, the shape the thrown-off loop keeps
        k = k + V3(noise(k * 1.3f, 112), noise(k * 1.3f, 113), noise(k * 1.3f, 114)) * .80f;
        F th = ridged(k * 1.7f, 5, 115, .62f);
        F m = sat((th - 1.62f) * 1.5f) * ins, fine = sat((th - 1.95f) * 2.4f) * ins;
        F out = smoothstep(-.10f, .30f, bow);
        F edge = exp(-sq((front - .9f) / (.70f + .5f * f.u(40)))) * (.04f + .5f * sat((th - 1.35f) * .9f));
        F shock = exp(-sq((bow - .16f) / .20f)) * smoothstep(-.1f, .5f, front) * (.30f + .9f * sat((th - 1.25f) * .9f)) / (1.f + rr * .030f);
        out = out * (1.f - .55f * exp(-sq(max(bow - .3f, 0.f) / 1.6f)));            // swept thin just outside it
        g += (m * .9f + edge * (1.6f + f.u(40)) + ins * .012f) * out * ds;
        hot += (fine * 1.2f + edge * edge * (2.f + 3.f * f.u(40)) + shock * 5.2f) * out * ds;
      }
      float k = f.u(26);
      c = sel(in, c * exp(-(g * .035f + hot * .08f) * k), c);                            // the stars go out behind it
      c += sel(in, V3(1.f, .20f, .09f) * (g * .085f * k) + V3(1.f, .52f, .27f) * (hot * .17f * k) + V3(1.f, .80f, .58f) * (hot * hot * .04f * k), V3());
    }
  }
  return c * expo;
}
