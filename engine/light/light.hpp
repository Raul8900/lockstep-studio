// light.hpp: pictures worked out ray by ray, for whatever is made of light: an aurora, the skin of the Sun, a cloud of plasma,
// the lines of a magnetic field. Sixteen rays at a time on every core, so 1080 x 1920 with a hundred steps a ray takes a second or two
// on four cores, with no grain at all.
//
// A picture is a file that includes this one and writes
//     V3 shade(V2 p, const Frame& f)        p: the pixel, y up, (0, 0) in the middle, 1 = half the picture's width
// and returns light (linear, 1 = white paper; brighter is fine: the lens and the film deal with it). Numbers from Python come
// as f.u(i), pictures as f.tex(i). It reads like GLSL: V2/V3, mix, smoothstep, dot, noise, fbm; a branch is sel(condition, a, b).
#pragma once
#include <cmath>
#include <cstdint>
#include <cstring>
#include <atomic>
#include <thread>
#include <vector>

constexpr int N = 16;
typedef float F __attribute__((vector_size(4 * N)));
typedef int32_t I __attribute__((vector_size(4 * N)));                          // also the result of a comparison: -1 or 0 in each lane
#define LANES for (int _i = 0; _i < N; _i++)

inline F splat(float a) { return F{} + a; }
inline F tof(I a) { return __builtin_convertvector(a, F); }
inline I toi(F a) { return __builtin_convertvector(a, I); }
inline F sel(I c, F a, F b) { return (F)(((I)a & c) | ((I)b & ~c)); }
inline F sel(I c, float a, float b) { return sel(c, splat(a), splat(b)); }
inline F sel(I c, F a, float b) { return sel(c, a, splat(b)); }
inline F sel(I c, float a, F b) { return sel(c, splat(a), b); }
inline I isel(I c, I a, I b) { return (a & c) | (b & ~c); }
inline bool any(I c) { int32_t r = 0; LANES r |= c[_i]; return r != 0; }
inline F min(F a, F b) { return sel(a < b, a, b); }
inline F max(F a, F b) { return sel(a > b, a, b); }
inline F min(F a, float b) { return min(a, splat(b)); }
inline F max(F a, float b) { return max(a, splat(b)); }
inline F abs(F a) { return (F)((I)a & 0x7fffffff); }
inline F clamp(F x, float a, float b) { return min(max(x, a), b); }
inline F sat(F x) { return clamp(x, 0.f, 1.f); }
inline F floor(F x) { F t = tof(toi(x)); return t - sel(t > x, 1.f, 0.f); }
inline F fract(F x) { return x - floor(x); }
inline F mix(F a, F b, F t) { return a + (b - a) * t; }
inline F mix(F a, F b, float t) { return a + (b - a) * t; }
inline float mix(float a, float b, float t) { return a + (b - a) * t; }
inline F smoothstep(float a, float b, F x) { F t = sat((x - a) / (b - a)); return t * t * (3.f - 2.f * t); }
inline float smoothstep(float a, float b, float x) { float t = std::fmin(std::fmax((x - a) / (b - a), 0.f), 1.f); return t * t * (3.f - 2.f * t); }
inline F sqrt(F x) { F r; LANES r[_i] = __builtin_sqrtf(x[_i] > 0 ? x[_i] : 0); return r; }

inline F exp(F x) {                                                              // about 1e-4 relative: enough for light
  x = clamp(x, -80.f, 80.f) * 1.44269504f;
  F i = floor(x), f = x - i;
  F p = 1.f + f * (0.693147f + f * (0.240227f + f * (0.0555041f + f * (0.00961813f + f * 0.00133336f))));
  return p * (F)((toi(i) + 127) << 23);
}
inline F log(F x) {
  I b = (I)max(x, 1e-30f);
  F e = tof(((b >> 23) & 255) - 127), m = (F)((b & 0x7fffff) | 0x3f800000);
  F t = (m - 1.41421356f) / (m + 1.41421356f), q = t * t;
  return (e + .5f) * 0.693147181f + t * (2.f + q * (0.6666667f + q * (0.4f + q * 0.2857143f)));
}
inline F pow(F x, F y) { return sel(x > 0.f, exp(log(x) * y), 0.f); }
inline F pow(F x, float y) { return pow(x, splat(y)); }
inline F sin(F x) {
  x = x * 0.159154943f;
  x = x - floor(x + .5f);                                                        // turns, -.5 .. .5
  F y = x * (8.f - 16.f * abs(x));                                               // a parabola, then corrected
  return y * (0.775f + 0.225f * abs(y));
}
inline F cos(F x) { return sin(x + 1.57079633f); }
inline F atan2(F y, F x) {
  F ax = abs(x), ay = abs(y), a = min(ax, ay) / max(max(ax, ay), 1e-20f), s = a * a;
  F r = ((-0.0464964749f * s + 0.15931422f) * s - 0.327622764f) * s * a + a;
  r = sel(ay > ax, 1.57079637f - r, r);
  r = sel(x < 0.f, 3.14159274f - r, r);
  return sel(y < 0.f, -r, r);
}
inline F acos(F x) { return atan2(sqrt(1.f - x * x), x); }
inline F asin(F x) { return atan2(x, sqrt(1.f - x * x)); }
inline F sq(F x) { return x * x; }
inline float sq(float x) { return x * x; }

inline F lane(F a) { return a; }
inline F lane(float a) { return splat(a); }
inline F lane(double a) { return splat(float(a)); }
inline F lane(int a) { return splat(float(a)); }
struct V2 { F x, y; V2() : x(F{}), y(F{}) {} V2(F a, F b) : x(a), y(b) {} V2(float a, float b) : x(splat(a)), y(splat(b)) {} V2(F a, float b) : x(a), y(splat(b)) {} V2(float a, F b) : x(splat(a)), y(b) {} };      // numbers and lanes mix
struct V3 {
  F x, y, z;
  V3() : x(F{}), y(F{}), z(F{}) {}
  V3(F a, F b, F c) : x(a), y(b), z(c) {}
  template <class A, class B, class C> V3(A a, B b, C c) : x(lane(a)), y(lane(b)), z(lane(c)) {}
};
#define OPS2(op) inline V2 operator op(V2 a, V2 b) { return {a.x op b.x, a.y op b.y}; } inline V2 operator op(V2 a, F k) { return {a.x op k, a.y op k}; } inline V2 operator op(V2 a, float k) { return {a.x op k, a.y op k}; }
#define OPS3(op) inline V3 operator op(V3 a, V3 b) { return {a.x op b.x, a.y op b.y, a.z op b.z}; } inline V3 operator op(V3 a, F k) { return {a.x op k, a.y op k, a.z op k}; } inline V3 operator op(V3 a, float k) { return {a.x op k, a.y op k, a.z op k}; }
OPS2(+) OPS2(-) OPS2(*) OPS2(/) OPS3(+) OPS3(-) OPS3(*) OPS3(/)
inline V2 operator*(F k, V2 a) { return a * k; }
inline V3 operator*(F k, V3 a) { return a * k; }
inline V2 operator*(float k, V2 a) { return a * k; }
inline V3 operator*(float k, V3 a) { return a * k; }
inline V3 operator-(V3 a) { return {-a.x, -a.y, -a.z}; }
inline V3& operator+=(V3& a, V3 b) { a = a + b; return a; }
inline F dot(V2 a, V2 b) { return a.x * b.x + a.y * b.y; }
inline F dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
inline F len(V2 a) { return sqrt(dot(a, a)); }
inline F len(V3 a) { return sqrt(dot(a, a)); }
inline V3 norm(V3 a) { return a / max(len(a), 1e-20f); }
inline V3 cross(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
inline V3 mix(V3 a, V3 b, F t) { return a + (b - a) * t; }
inline V3 sel(I c, V3 a, V3 b) { return {sel(c, a.x, b.x), sel(c, a.y, b.y), sel(c, a.z, b.z)}; }
inline V3 max(V3 a, float b) { return {max(a.x, b), max(a.y, b), max(a.z, b)}; }
inline V2 rot(V2 p, float a) { float c = std::cos(a), s = std::sin(a); return {p.x * c - p.y * s, p.x * s + p.y * c}; }
inline V2 rot(V2 p, F a) { F c = cos(a), s = sin(a); return {p.x * c - p.y * s, p.x * s + p.y * c}; }

// ---- chance that is the same every time
inline I hashi(I x, I y, I z) {
  I h = x * 374761393 + y * 668265263 + z * 1274126177;
  h = (h ^ ((h >> 13) & 0x7ffff)) * 1274126177;
  return h ^ ((h >> 16) & 0xffff);
}
inline F hash(I x, I y, I z) { return tof(hashi(x, y, z) & 0xffffff) * (1.f / 16777216.f); }     // 0..1
inline F grad(I h, F x, F y, F z) {                                                 // one of twelve directions
  I b = h & 15;
  F u = sel(b < 8, x, y), v = sel(b < 4, y, sel((b == 12) | (b == 14), x, z));
  return sel((b & 1) == 0, u, -u) + sel((b & 2) == 0, v, -v);
}
inline F fade(F t) { return t * t * t * (t * (t * 6.f - 15.f) + 10.f); }
inline F noise(V3 p, int seed = 0) {                                                 // smooth, about -1..1
  F fx = floor(p.x), fy = floor(p.y), fz = floor(p.z);
  I X = toi(fx) + seed * 131, Y = toi(fy), Z = toi(fz);
  F x = p.x - fx, y = p.y - fy, z = p.z - fz, u = fade(x), v = fade(y), w = fade(z);
  auto g = [&](int a, int b, int c) { return grad(hashi(X + a, Y + b, Z + c), x - float(a), y - float(b), z - float(c)); };
  return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v),
             mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w);
}
inline F noise(V2 p, int seed = 0) {
  F fx = floor(p.x), fy = floor(p.y);
  I X = toi(fx) + seed * 131, Y = toi(fy), Z = I{} + seed * 7;
  F x = p.x - fx, y = p.y - fy, u = fade(x), v = fade(y);
  auto g = [&](int a, int b) {
    I h = hashi(X + a, Y + b, Z) & 7;
    F gx = x - float(a), gy = y - float(b);
    F p1 = sel(h < 4, gx, gy), p2 = sel(h < 4, gy, gx);
    return sel((h & 1) == 0, p1, -p1) + sel((h & 2) == 0, p2, -p2) * .5f;
  };
  return mix(mix(g(0, 0), g(1, 0), u), mix(g(0, 1), g(1, 1), u), v);
}
template <class V> inline F fbm(V p, int oct, int seed = 0, float gain = .5f, float lac = 2.03f) {
  F s{}; float a = 1;
  for (int i = 0; i < oct; i++) { s += a * noise(p, seed + i); p = p * lac; a *= gain; }
  return s;
}
template <class V> inline F ridged(V p, int oct, int seed = 0, float gain = .5f) {      // bright threads
  F s{}; float a = 1;
  for (int i = 0; i < oct; i++) { F n = 1.f - abs(noise(p, seed + i)); s += a * n * n; p = p * 2.03f; a *= gain; }
  return s;
}

// ---- the picture
struct Tex { const float* a; int w, h, c; };
struct Frame {
  const float* U; const Tex* T; int w, h;
  float u(int i) const { return U[i]; }
  // colour at (x, y) 0..1, y up; repeats across, stops at the top and bottom
  V3 tex(int i, F x, F y) const {
    const Tex& t = T[i];
    x = fract(x) * float(t.w) - .5f; y = clamp(y * float(t.h) - .5f, 0.f, float(t.h) - 1.001f);
    F fx = floor(x), fy = floor(y), a = x - fx, b = y - fy;
    V3 r;
    F* o[3] = {&r.x, &r.y, &r.z};
    LANES {
      int x0 = ((int)fx[_i] + t.w) % t.w, x1 = (x0 + 1) % t.w, y0 = (int)fy[_i], y1 = y0 + 1 < t.h ? y0 + 1 : y0;
      for (int c = 0; c < 3; c++) {
        int k = c < t.c ? c : 0;
        float p = t.a[(y0 * t.w + x0) * t.c + k], q = t.a[(y0 * t.w + x1) * t.c + k], r_ = t.a[(y1 * t.w + x0) * t.c + k], s = t.a[(y1 * t.w + x1) * t.c + k];
        (*o[c])[_i] = (p + (q - p) * a[_i]) * (1 - b[_i]) + (r_ + (s - r_) * a[_i]) * b[_i];
      }
    }
    return r;
  }
};
// a camera at f.u(i..i+11): eye, right, up, ahead (ahead's length: the lens, 1 = 90 degrees across)
struct Ray { V3 o, d; };
inline V3 u3(const Frame& f, int i) { return V3(f.u(i), f.u(i + 1), f.u(i + 2)); }
inline Ray ray(V2 p, const Frame& f, int i = 0) { return {u3(f, i), norm(u3(f, i + 3) * p.x + u3(f, i + 6) * p.y + u3(f, i + 9))}; }
// where a ray meets a ball: near and far (near > far: it misses)
inline V2 ball(V3 o, V3 d, float r) { F b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c; F s = sqrt(h); return {sel(h > 0.f, -b - s, 1e9f), sel(h > 0.f, -b + s, -1e9f)}; }
inline V3 stars(V3 d, float cells, float amount, int seed = 5) {                       // points of light, a pixel or two wide, on the sky
  V3 q = d * cells;
  F fx = floor(q.x), fy = floor(q.y), fz = floor(q.z);
  I X = toi(fx), Y = toi(fy), Z = toi(fz);
  F h = hash(X, Y, Z + seed), on = sel(h < amount, 1.f, 0.f);
  V3 c(fx + .3f + .4f * hash(X + 17, Y, Z), fy + .3f + .4f * hash(X, Y + 17, Z), fz + .3f + .4f * hash(X, Y, Z + 17));
  V3 to = norm(c) - d;
  F r2 = dot(to, to) * cells * cells, m = pow(hash(X + 5, Y + 9, Z), 7.f) * 14.f + .25f, warm = hash(X + 3, Y, Z + 8);
  return mix(V3(.72f, .82f, 1.f), V3(1.f, .86f, .7f), warm) * (on * m * exp(-r2 * 260.f));
}

V3 shade(V2 p, const Frame& f);

// out: [h, w, 3], the bottom row first. aa: 1 one ray a pixel, 2 four, ...
extern "C" void light_draw(float* out, int w, int h, const float* U, const Tex* T, int aa, int threads) {
  Frame f{U, T, w, h};
  std::atomic<int> next{0};
  auto run = [&] {
    for (int y; (y = next++) < h;)
      for (int x = 0; x < w; x += N) {
        V3 s;
        for (int j = 0; j < aa; j++)
          for (int i = 0; i < aa; i++) {
            F px; LANES px[_i] = float(x + _i);
            F py = splat(float(y));
            px = (px + (i + .5f) / aa - w * .5f) / (w * .5f);
            py = (py + (j + .5f) / aa - h * .5f) / (w * .5f);
            s += shade(V2(px, py), f);
          }
        s = s * (1.f / (aa * aa));
        for (int _i = 0; _i < N && x + _i < w; _i++) {
          float* o = out + ((size_t)y * w + x + _i) * 3;
          o[0] = s.x[_i]; o[1] = s.y[_i]; o[2] = s.z[_i];
        }
      }
  };
  std::vector<std::thread> pool;
  for (int i = 1; i < threads; i++) pool.emplace_back(run);
  run();
  for (auto& t : pool) t.join();
}
