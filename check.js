// 발음·억양 체크: 녹음을 이 기기 안에서 분석합니다. pron.js(소리), pitch.js(높낮이), prosody.js(강세·리듬)의 값을 화면에 쓸 모양으로 묶습니다.
const CHECK = (() => {
  let judge = null, loading = null;
  const load = () => loading ||= (async () => { // 처음 한 번 약 13MB를 받습니다
    const res = await fetch('engine/model.json'); if (!res.ok) throw { load: 1 };
    const rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; load.at?.((got / 1e6).toFixed(1)); }
    const M = JSON.parse(await new Blob(parts).text()), bin = k => Uint8Array.from(atob(M[k]), x => x.charCodeAt(0));
    const fetchFile = async p => p.endsWith('/dict.txt') ? fetch('engine/dict.txt') : new Response(new Blob([bin(Object.keys(M).find(k => k.endsWith('/' + p.split('/').pop())))]));
    let m; try { m = await (await import('./engine/engine.js')).default({ wasmBinary: bin('wasm'), fetchFile, modelBase: 'model/' }); }
    catch { m = await (await import('./engine/engine-js.js')).default({ fetchFile, modelBase: 'model/' }); } // WebAssembly가 막힌 브라우저
    PROSODY.load(await (await fetch('engine/stress.json')).json()); const d = new m.Decoder({ samprate: 16000, loglevel: 'FATAL' }); await d.initialize(); judge = new PRON.Judge(d);
  })().catch(e => { loading = null; throw e; });

  const GROUP = { rl: 'r과 l', fv: 'f와 v', th: 'th', z: 'z와 sh', i: '짧은 i와 긴 ee', end: '끝소리와 자음 묶음', st: '단어 강세' };
  function quality(x) { const f = []; for (let i = 0; i + 480 <= x.length; i += 480) { let s = 0; for (let j = 0; j < 480; j++) s += x[i + j] ** 2; f.push(Math.sqrt(s / 480)); } f.sort((a, b) => a - b); const lo = Math.max(1e-5, f[Math.floor(f.length * .1)] || 0), hi = f[Math.floor(f.length * .95)] || 0; return { snr: 20 * Math.log10(hi / lo + 1e-9), hi }; }

  // 문장 모양으로 본 흔한 끝 억양. 문장 중간이거나 뜻에 따라 갈리면 null
  function expect(chunk, sentence) {
    const c = chunk.trim(), s = (sentence || chunk).trim().toLowerCase().replace(/^((and|but|so|well|like|or|yeah|okay|you know),? )+/, '');
    if (!/[.?!]["”’]?$/.test(c)) return { why: 'mid' };
    if (!/\?["”’]?$/.test(c)) return { want: 'fall', kind: '평서문' };
    if (/,[^,]{1,14}\?$/.test(s) || / or /.test(s)) return { why: 'open' };
    if (/^(who|what|where|when|why|how|which|whose)\b/.test(s)) return { want: 'fall', kind: '의문사로 시작하는 질문' };
    if (/^(do|does|did|is|are|am|was|were|have|has|had|can|could|will|would|should|may|might|isn't|aren't|don't|doesn't|didn't)\b/.test(s)) return { want: 'rise', kind: '예/아니요로 답하는 질문' };
    return { why: 'open' };
  }
  function analyze(text, pcm, sentence) {
    const q = quality(pcm); if (q.hi < .004) return { fail: 'quiet' };
    const r = judge.analyze(text, pcm), known = r.filter(x => x.state !== 'unknown'), miss = known.filter(x => x.state === 'miss');
    if (r.reject || !known.length || miss.length > known.length / 2) return { fail: q.snr < 15 ? 'noise' : 'other' };
    const o = { noisy: q.snr < 18, hiss: q.snr < 30, n: {}, bad: {}, N: 0, F: 0, miss: miss.map(x => x.raw), skip: r.filter(x => x.state === 'unknown').map(x => x.raw) };
    const add = (g, b) => { o.n[g] = (o.n[g] || 0) + 1; if (b) o.bad[g] = (o.bad[g] || 0) + 1; };
    for (const x of r) { for (const g of x.checked) { o.n[g] = (o.n[g] || 0) + 1; o.N++; } for (const f of x.flags) { const g = PRON.RULES[f].g; o.bad[g] = (o.bad[g] || 0) + 1; o.F++; } }
    o.flags = r.filter(x => x.flags.length).map(x => ({ w: x.raw, ids: x.flags }));
    let i = 0; o.words = LIB.words(text).map(w => { const k = (w.replace(/[’‘]/g, "'").match(/[A-Za-z]+(?:'[A-Za-z]+)*|\d+/g) || []).length, a = r.slice(i, i + k).map(x => x.state); i += k; return { w, s: a.includes('flag') ? 'miss' : !k || a.every(x => x !== 'ok') ? 'free' : 'ok' }; });
    const tr = PITCH.track(pcm), h = PROSODY.high(pcm);
    o.stress = r.flatMap((x, k) => { if (!x.ph || !['ok', 'flag'].includes(x.state) || x.flags.some(f => f === 'END' || f === 'CL')) return []; const s = PROSODY.stress(x.w, x.ph, h, tr.pts, k === r.length - 1); if (!s) return []; s.bad = s.mg < -3; /* 원어민 낭독에서도 -2.5까지 나와서 뚜렷할 때만 지적합니다 */ if (s.ok || s.bad) add('st', s.bad); return [{ w: x.raw, n: s.n, want: s.want, got: s.got, mg: s.mg, ok: s.ok, bad: s.bad }]; });
    const S = PITCH.shape(tr, r.b, r.e), E = expect(text, sentence);
    if (S) {
      const up = S.up >= (E.want === 'rise' ? 1.2 : 2.2), down = !up && S.last <= -1, dir = up ? 'up' : down ? 'down' : 'flat', ok = !E.want || dir === 'flat' ? null : (E.want === 'rise') === up;
      o.tone = { ...E, dir, ok, range: +S.range.toFixed(1) };
      const a = r.b - .05, z = r.e + .1; o.curve = { a, z, cut: S.tail[0].t, pts: tr.pts.filter(p => p.t >= a && p.t <= z), words: r.filter(x => x.b != null).map(x => ({ w: x.raw, t: (x.b + x.e) / 2 })) };
    }
    const seq = r.filter(x => x.b != null); o.gaps = seq.slice(1).map((x, k) => ({ d: x.b - seq[k].e, a: seq[k].raw, b: x.raw })).filter(g => g.d >= .35);
    if (miss.length <= known.length / 4 && r.e > r.b) { const c = LIB.count(text), d = r.e - r.b, rest = o.gaps.reduce((n, g) => n + g.d, 0); o.pace = { r: c.s / d, talk: c.s / (d - rest), wpm: Math.round(c.w / d * 60), rest: +rest.toFixed(1), few: c.s < 6 }; }
    const R = r.every(x => x.ph) ? PROSODY.rhythm(r.map(x => ({ w: x.w, raw: x.raw, d: x.e - x.b, n: PROSODY.vowels(x.ph) }))) : null;
    if (R) o.rhythm = { p: Math.round(R.ratio * 100), slow: R.ratio > .9, long: [...new Set(R.long)] };
    return o;
  }
  // 내 속도 ÷ 기준 속도. 자막 시각으로 어림한 값이라 폭을 넓게 둡니다
  const speed = (p, aim) => { const k = p.r / aim.r, t = p.talk / aim.r; return { k, v: k < .75 ? 'slow' : k > 1.3 ? 'fast' : 'ok', rest: k < .75 && t >= .75 }; };
  return { load, analyze, speed, expect, GROUP, get ready() { return !!judge; } };
})();
if (typeof module !== 'undefined') module.exports = CHECK;
