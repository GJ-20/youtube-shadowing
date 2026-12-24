// 강세와 리듬. 음절마다 길이·세기·높이를 재고, 위치·모음 종류·자음 수 때문에 생기는 차이를 뺀 뒤 어느 음절이 두드러지는지 봅니다.
const PROSODY = (() => {
  const FUNC = new Set('a an the of to in on at for from with by and or but as if than that is am are was were be been has have had do does did can could will would shall should may might must i you he she it we they me him her us them my your his its our their this these there some so not'.split(' '));
  let par = null; const map = new Map();
  function load(j) { par = j; for (const p in j.words) for (const w of j.words[p].split(' ')) map.set(w + '/' + p.length, p.indexOf('1')); }
  function high(a) { const h = new Float32Array(a.length); let y = 0, x = 0, l = 0; for (let i = 0; i < a.length; i++) { y = .82 * (y + a[i] - x); x = a[i]; l += .55 * (y - l); h[i] = l; } return h; }
  function syllables(ph, h, pts) { // ph: [{t,b,d}]
    const o = []; let on = 0, nc = 0;
    for (const p of ph) { if (!par.V.includes(p.t)) { on += p.d; nc++; continue; }
      let e = 0, n = 0; for (let j = Math.max(0, p.b * 16000 | 0); j < Math.min(h.length, (p.b + p.d) * 16000); j++) { e += h[j] ** 2; n++; }
      const z = pts.filter(q => q.s != null && q.t >= p.b - .01 && q.t <= p.b + p.d + .01).map(q => q.s);
      o.push({ v: p.t, d: p.d, s: p.d + on, nc, h: 10 * Math.log10(e / Math.max(1, n) + 1e-9), f: z.length > 1 ? Math.max(...z) : null }); on = nc = 0; }
    return o;
  }
  function stress(word, ph, h, pts, last) { // 사전 강세 음절과 가장 두드러진 음절. 애매하면 sure=false
    const S = syllables(ph, h, pts), want = map.get(word + '/' + S.length); if (want == null || S.length < 2) return null;
    const fs = S.map(x => x.f).filter(x => x != null), m = fs.length ? Math.min(...fs) : 0, L = S.length;
    const sc = S.map((x, i) => { const X = [1, +(i === L - 1), +(i === L - 1 && last), i, +(i === 0), x.nc, +(x.nc === 0), ...par.V.map(v => +(v === x.v))], y = [Math.log(x.d), Math.log(x.s), x.h, x.f ?? m - 1];
      return y.reduce((n, yy, c) => n + (yy - X.reduce((q, xx, k) => q + xx * par.B[k][c], 0)) * par.w[c], 0); });
    const oth = Math.max(...sc.filter((_, i) => i !== want)), mg = sc[want] - oth; return { n: L, want, got: sc.indexOf(Math.max(...sc)), mg, ok: mg > 0, bad: mg < -par.t };
  }
  function rhythm(ws) { // [{w, d, n(모음 수)}], 마지막 단어는 길어지므로 뺍니다
    const a = ws.slice(0, -1).filter(x => x.n), f = a.filter(x => FUNC.has(x.w) && x.n === 1), c = a.filter(x => !FUNC.has(x.w)); if (f.length < 3 || c.length < 2) return null;
    const mc = c.reduce((n, x) => n + x.d / x.n, 0) / c.length; return { ratio: f.reduce((n, x) => n + x.d, 0) / f.length / mc, long: f.filter(x => x.d > mc * .9).map(x => x.raw) };
  }
  return { load, high, stress, rhythm, vowels: ph => ph.filter(p => par.V.includes(p.t)).length };
})();
if (typeof module !== 'undefined') module.exports = PROSODY;
