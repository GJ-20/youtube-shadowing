// 억양 분석: 목소리 높이(F0)를 10ms마다 재고, 문장 끝의 오르내림과 높낮이 폭을 봅니다.
const PITCH = (() => {
  const HP = .92, VO = .45, EN = 1e-3, MIN = 5;
  const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; }, q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.round(p * (s.length - 1))]; };
  function track(pcm) { // 16kHz → 8kHz, 정규화 자기상관
    const n = pcm.length >> 1, x = new Float32Array(n); for (let i = 1; i < n - 1; i++) x[i] = (pcm[2 * i - 1] + 2 * pcm[2 * i] + pcm[2 * i + 1]) / 4;
    for (let k = 0; k < 2; k++) { let p = 0, y = 0; for (let i = 0; i < n; i++) { const v = x[i]; y = HP * (y + v - p); p = v; x[i] = y; } } // 저음 소음 제거
    const W = 320, L0 = 20, L1 = 114, out = []; // 창 40ms, 70~400Hz
    let top = 0; const en = []; for (let s = 0; s + W + L1 < n; s += 80) { let e = 0; for (let i = 0; i < W; i++) e += x[s + i] ** 2; en.push(e); if (e > top) top = e; }
    const r = new Float32Array(L1 + 2);
    en.forEach((e0, k) => {
      const s = k * 80, t = (s + W / 2) / 8000; if (e0 < top * EN) return out.push({ t, f: 0 });
      let eL = 0; for (let i = 0; i < W; i++) eL += x[s + i + L0 - 1] ** 2; let best = 0;
      for (let L = L0 - 1; L <= L1; L++) { let c = 0; for (let i = 0; i < W; i++) c += x[s + i] * x[s + i + L]; r[L] = c / Math.sqrt(e0 * eL + 1e-12); eL += x[s + W + L] ** 2 - x[s + L] ** 2; if (L >= L0 && r[L] > best) best = r[L]; }
      if (best < VO) return out.push({ t, f: 0 });
      let P = 0; for (let L = L0; L < L1; L++) if (r[L] > best * .9 && r[L] >= r[L - 1] && r[L] >= r[L + 1]) { P = L; break; } // 가장 짧은 주기를 골라 한 옥타브 낮게 잡는 실수를 막습니다
      if (!P) return out.push({ t, f: 0 });
      const d = r[P - 1] - 2 * r[P] + r[P + 1]; out.push({ t, f: 8000 / (P + (d ? (r[P - 1] - r[P + 1]) / (2 * d) : 0)) });
    });
    const v = out.filter(o => o.f).map(o => o.f); if (v.length < 15) return { pts: [], mid: 0 };
    const m = med(v); for (const o of out) if (o.f) { if (o.f > m * 1.75 && Math.abs(o.f / 2 - m) < m * .3) o.f /= 2; else if (o.f < m * .57 && Math.abs(o.f * 2 - m) < m * .3) o.f *= 2; if (o.f > m * 2.1 || o.f < m * .5) o.f = 0; }
    const g = out.map((o, i) => { if (!o.f) return o; const w = out.slice(Math.max(0, i - 2), i + 3).filter(z => z.f).map(z => z.f); return w.length < 3 ? { t: o.t, f: 0 } : { t: o.t, f: med(w) }; });
    const isl = []; g.forEach((o, i) => { if (!o.f) return; const L = isl.at(-1); L && i - L.z <= 3 ? L.z = i : isl.push({ a: i, z: i }); }); // 이어진 구간끼리 묶어, 짧게 튄 값을 버립니다
    isl.forEach((L, k) => { const v = g.slice(L.a, L.z + 1).filter(o => o.f).map(o => o.f), n = isl[k - 1] || isl[k + 1]; L.m = med(v); const near = n ? med(g.slice(n.a, n.z + 1).filter(o => o.f).map(o => o.f)) : L.m;
      if (v.length < MIN || (v.length < 12 && Math.abs(12 * Math.log2(L.m / near)) > 6)) L.bad = true; });
    for (const L of isl) if (L.bad) for (let i = L.a; i <= L.z; i++) g[i] = { t: g[i].t, f: 0 };
    if (!g.some(o => o.f)) return { pts: [], mid: 0 };
    const mid = med(g.filter(o => o.f).map(o => o.f)); return { pts: g.map(o => ({ t: o.t, s: o.f ? 12 * Math.log2(o.f / mid) : null })), mid };
  }
  function shape(tr, b, e) { // b~e: 문장이 시작하고 끝나는 시각(초)
    const v = tr.pts.filter(p => p.s != null && p.t >= b - .05 && p.t <= e + .1); if (v.length < 25) return null;
    const s = v.map(p => p.s), end = v.at(-1).t, tail = v.filter(p => p.t > end - .35), last = med(tail.slice(-6).map(p => p.s)), low = Math.min(...tail.slice(0, -3).map(p => p.s).concat(last)), first = med(tail.slice(0, 6).map(p => p.s));
    return { range: q(s, .95) - q(s, .05), last, up: last - low, move: last - first, tail };
  }
  return { track, shape };
})();
if (typeof module !== 'undefined') module.exports = PITCH;
