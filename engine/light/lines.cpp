// Glowing lines: each is drawn as the light of a thin thread, brightest along its middle, added to what is there. (lines.py calls it.)
// P: n points of [x, y, half width, r, g, b] in pixels, bottom row first; a point with half width <= 0 ends a line.
#include <algorithm>
#include <atomic>
#include <cmath>
#include <thread>
#include <vector>

extern "C" void lines_draw(float* out, int w, int h, const float* P, int n, int threads) {
  const int band = 32, bands = (h + band - 1) / band;
  std::vector<std::vector<int>> in(bands);
  for (int i = 0; i + 1 < n; i++) {
    const float *a = P + i * 6, *b = a + 6;
    if (a[2] <= 0 || b[2] <= 0) continue;
    float r = std::max(a[2], b[2]) * 3 + 1, y0 = std::min(a[1], b[1]) - r, y1 = std::max(a[1], b[1]) + r, x0 = std::min(a[0], b[0]) - r, x1 = std::max(a[0], b[0]) + r;
    if (y1 < 0 || y0 >= h || x1 < 0 || x0 >= w || !(x1 - x0 < 1e6f)) continue;
    for (int k = std::max(0, int(y0) / band); k <= std::min(bands - 1, int(y1) / band); k++) in[k].push_back(i);
  }
  std::atomic<int> next{0};
  auto run = [&] {
    std::vector<float> best(size_t(w) * band * 3);
    for (int k; (k = next++) < bands;) {
      const int Y0 = k * band, Y1 = std::min(h, Y0 + band);
      std::fill(best.begin(), best.end(), 0.f);
      int last = -9, bx0 = w, bx1 = 0;
      auto flush = [&] {                                                         // one whole line at a time: its joints do not add up twice
        for (int y = Y0; y < Y1; y++)
          for (int x = bx0; x < bx1; x++) {
            float *b = &best[(size_t(y - Y0) * w + x) * 3], *o = out + (size_t(y) * w + x) * 3;
            for (int c = 0; c < 3; c++) { o[c] += b[c]; b[c] = 0; }
          }
        bx0 = w; bx1 = 0;
      };
      for (int i : in[k]) {
        // a new line, or a gap in this one
        bool joined = false;
        for (int j = last; j >= 0 && j < i && j >= last; j++) { joined = true; if (P[j * 6 + 2] <= 0 || P[j * 6 + 8] <= 0) { joined = false; break; } }
        if (!joined) flush();
        last = i;
        const float *a = P + i * 6, *b = a + 6;
        float r = std::max(a[2], b[2]) * 3 + 1, dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy;
        int x0 = std::max(0, int(std::min(a[0], b[0]) - r)), x1 = std::min(w, int(std::max(a[0], b[0]) + r) + 1);
        int y0 = std::max(Y0, int(std::min(a[1], b[1]) - r)), y1 = std::min(Y1, int(std::max(a[1], b[1]) + r) + 1);
        bx0 = std::min(bx0, x0); bx1 = std::max(bx1, x1);
        for (int y = y0; y < y1; y++)
          for (int x = x0; x < x1; x++) {
            float px = x + .5f - a[0], py = y + .5f - a[1], t = q > 1e-12f ? std::clamp((px * dx + py * dy) / q, 0.f, 1.f) : 0.f;
            float ex = px - t * dx, ey = py - t * dy, s = a[2] + (b[2] - a[2]) * t, s2 = std::max(s, .5f), d2 = (ex * ex + ey * ey) / (s2 * s2);
            if (d2 > 9) continue;
            float g = std::exp(-d2) * std::min(1.f, s / .5f);                     // thinner than a pixel: dimmer, not narrower
            float* o = &best[(size_t(y - Y0) * w + x) * 3];
            for (int c = 0; c < 3; c++) o[c] = std::max(o[c], g * (a[3 + c] + (b[3 + c] - a[3 + c]) * t));
          }
      }
      flush();
    }
  };
  std::vector<std::thread> pool;
  for (int i = 1; i < threads; i++) pool.emplace_back(run);
  run();
  for (auto& t : pool) t.join();
}
