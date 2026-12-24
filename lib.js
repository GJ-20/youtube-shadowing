// 글자 처리: 군말 정리, 숨 단위로 끊기, 들린 말과 원문 맞춰 보기. 화면과 무관한 순수 함수만 둡니다.
const LIB = (() => {
  const FILL = new Set(['um', 'uh', 'uhm', 'er', 'hmm', 'mhm']);
  const bare = w => w.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']/g, '');
  const words = t => t.trim().split(/\s+/).filter(Boolean);

  // 군말 빼기: um·uh, [laughter], "I I I"처럼 바로 이어진 반복
  function clean(t) {
    let w = words(t.replace(/\[[^\]]*\]/g, ' ')).filter(x => !FILL.has(bare(x)));
    for (let n = 3; n >= 1; n--) for (let i = 0; i + 2 * n <= w.length;) {
      const a = w.slice(i, i + n).map(bare), b = w.slice(i + n, i + 2 * n).map(bare);
      const same = a.join(' ') === b.join(' ') && a[0] && !(n === 1 && ['had', 'that', 'very', 'really', 'no'].includes(a[0])) && !/[.?!]$/.test(w[i + n - 1]);
      if (same) w.splice(i, n); else i++;
    }
    const s = w.join(' '); return s && s[0].toUpperCase() + s.slice(1);
  }

  // 한 호흡에 말할 길이(최대 12단어 안팎)로 끊기
  const LINK = new Set(['and', 'but', 'because', 'cuz', 'so', 'that', 'which', 'who', 'when', 'where', 'if', 'like', 'or', 'as', 'than', 'with', 'for', 'to', 'in', 'from', 'about', 'of']);
  function chunk(t, max = 12) {
    const w = words(t); if (w.length <= max) return w.length ? [w.join(' ')] : [];
    let best = -1, at = 0;
    for (let i = 3; i <= w.length - 3; i++) {
      const p = w[i - 1], n = bare(w[i]); let s = /[.?!]$/.test(p) ? 12 : /,$/.test(p) ? 8 : 0;
      if (LINK.has(n) && !LINK.has(bare(p))) s += ['and', 'but', 'because', 'cuz', 'so', 'which', 'when', 'where', 'if', 'who'].includes(n) ? 6 : 3;
      if (['the', 'a', 'an', 'my', 'your', 'to', 'of', 'i', "i'm", 'very'].includes(bare(p))) s -= 5;
      s -= Math.abs(i - w.length / 2) / w.length * 9;
      if (best === -1 || s > best) { best = s; at = i; }
    }
    return [...chunk(w.slice(0, at).join(' '), max), ...chunk(w.slice(at).join(' '), max)];
  }

  const ONE = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const TEN = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  function num(n) {
    if (n < 20) return [ONE[n]];
    if (n < 100) return [TEN[Math.floor(n / 10)], ...(n % 10 ? [ONE[n % 10]] : [])];
    if (n < 1000) return [ONE[Math.floor(n / 100)], 'hundred', ...(n % 100 ? num(n % 100) : [])];
    if (n >= 2000 && n < 2100 && n > 2009) return ['twenty', ...num(n % 100)];
    if (n < 1e6) return [...num(Math.floor(n / 1000)), 'thousand', ...(n % 1000 ? num(n % 1000) : [])];
    return [String(n)];
  }
  const SAME = { gonna: 'going to', wanna: 'want to', gotta: 'got to', cuz: 'because', cause: 'because', "'cause": 'because', kinda: 'kind of', sorta: 'sort of', yeah: 'yes', yep: 'yes', ok: 'okay', "won't": 'will not', "can't": 'can not', cannot: 'can not', "let's": 'let us', "y'all": 'you all', alright: 'all right' };
  function toks(raw) { // 단어 하나를 비교용 토큰으로
    const out = [];
    for (const part of raw.replace(/[-–—/]/g, ' ').split(/\s+/)) {
      let x = bare(part).replace(/^'+|'+$/g, ''); if (part.toLowerCase().replace(/’/g, "'").startsWith("'cause")) x = 'because'; if (!x) continue;
      if (SAME[x]) { out.push(...SAME[x].split(' ')); continue; }
      if (/^\d+$/.test(x)) { out.push(...num(+x)); continue; }
      const m = x.match(/^(.+)(n't|'re|'ve|'ll|'m|'d|'s)$/);
      if (m) { out.push(m[1], { "n't": 'not', "'re": 'are', "'ve": 'have', "'ll": 'will', "'m": 'am', "'d": 'would', "'s": 'is' }[m[2]]); continue; }
      out.push(x);
    }
    return out;
  }
  const SOFT = { is: ['has', 'was'], would: ['had'], are: ['were'] }; // 축약형은 뜻이 갈려 너그럽게 봅니다
  function dist(a, b) { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; }

  // 원문 단어마다 state: ok(들림) near(비슷하게 들림) miss(안 들림) free(채점 안 함)
  function align(target, heard, names = new Set()) {
    const W = words(target.replace(/\[[^\]]*\]/g, ' ')), A = [], B = words(heard).flatMap(toks).filter(x => !FILL.has(x));
    W.forEach((w, i) => { if (!FILL.has(bare(w))) for (const t of toks(w)) A.push({ t, i, soft: /'/.test(w.replace(/’/g, "'")) && SOFT[t] }); });
    const n = A.length, m = B.length, near = (a, b) => a.length > 3 && b.length > 2 && dist(a, b) <= (a.length > 6 ? 2 : 1);
    const eq = (a, b) => a.t === b || (a.soft && a.soft.includes(b)) ? 0 : near(a.t, b) ? .7 : 1.2 + .9 * dist(a.t, b) / Math.max(a.t.length, b.length); // 닮지 않은 단어끼리는 짝짓지 않음
    const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) if (i || j) D[i][j] = Math.min(i ? D[i - 1][j] + 1 : 1e9, j ? D[i][j - 1] + 1 : 1e9, i && j ? D[i - 1][j - 1] + eq(A[i - 1], B[j - 1]) : 1e9);
    const hit = Array(n).fill(null); let i = n, j = m;
    while (i && j) {
      const e = eq(A[i - 1], B[j - 1]);
      if (Math.abs(D[i][j] - D[i - 1][j - 1] - e) < 1e-9) { hit[i - 1] = { e, h: B[j - 1] }; i--; j--; }
      else if (Math.abs(D[i][j] - D[i - 1][j] - 1) < 1e-9) i--; else j--;
    }
    const out = W.map((w, k) => {
      const mine = A.map((a, x) => a.i === k ? x : -1).filter(x => x >= 0); if (!mine.length) return { w, s: 'free' };
      const h = mine.map(x => hit[x]), bad = h.filter(x => !x || x.e > 0), k0 = bare(w).replace(/'s$/, '');
      if (!bad.length) return { w, s: 'ok' };
      if (names.has(k0)) return { w, s: 'free' };                                    // 고유명사는 인식기가 자주 틀림
      if ((k && k0 === bare(W[k - 1])) || (k + 1 < W.length && k0 === bare(W[k + 1]))) return { w, s: 'free' };                         // 원문의 말더듬 반복
      return { w, s: bad.every(x => x && x.e < 1) ? 'near' : 'miss', h: bad.map(x => x?.h).filter(Boolean).join(' ') };
    });
    const need = out.filter(x => x.s !== 'free'), ok = need.filter(x => x.s === 'ok').length;
    const tail = need.slice(-2).every(x => x.s === 'ok');
    return { words: out, ok, need: need.length, score: need.length ? Math.round(ok / need.length * 100) : 0, tail };
  }
  // 붙여 넣은 글을 문장으로, 다시 70단어 안팎의 구간으로
  function split(text) {
    const S = text.replace(/\r/g, '').split(/\n+/).flatMap(p => p.trim().match(/[^.?!]+[.?!]+["”’)]*|[^.?!]+$/g) || []).map(x => x.trim()).filter(x => /[a-z]/i.test(x));
    const C = []; let c = [], n = 0; for (const s of S) { const k = words(s).length; if (c.length && n + k > 85) { C.push(c); c = []; n = 0; } c.push(s); n += k; } if (c.length) C.push(c); return C;
  }
  // 유튜브 '스크립트 표시'에서 복사한 글(0:09 다음 줄에 문장)을 [{t, x}] 문장 목록으로. 시각이 없으면 null
  function timed(text) {
    const L = text.replace(/\r/g, '').replace(/>{2,}/g, ' ').split('\n').map(x => x.trim()).filter(Boolean), cue = []; let cur = null;
    for (const l of L) { if (/[가-힣]/.test(l) && !/^\[?\d+:\d/.test(l)) continue; /* 스크립트 창에 끼어 있는 챕터 제목과 한국어 설명 */ if (/^(?:\d+\s*(?:시간|분|초|hours?|minutes?|seconds?),?\s*)+$/i.test(l)) continue; const m = l.match(/^\[?((?:\d{1,2}:)?\d{1,3}:\d{2})(?:\.\d+)?\]?\s*(?:(?:\d+\s*(?:시간|분|초|hours?|minutes?|seconds?),?\s*)+)?(.*)$/); if (m) { cue.push(cur = { t: m[1].split(':').reduce((a, b) => a * 60 + +b, 0), x: m[2] }); } else if (cur) cur.x += ' ' + l; }
    const C = cue.filter(c => /[a-z]/i.test(c.x)); if (C.length < 2) return null;
    const W = C.flatMap((c, i) => { const w = words(c.x), end = C[i + 1]?.t ?? c.t + w.length / 2.5; return w.map((x, k) => ({ x, t: c.t + (Math.max(c.t, end) - c.t) * k / w.length })); }), out = []; let a = 0;
    const dots = W.filter(w => /[.?!]["”’]?$/.test(w.x)).length > W.length / 40;
    W.forEach((w, i) => { if (i === W.length - 1 || (dots ? /[.?!]["”’]?$/.test(w.x) || i - a >= 45 : i - a >= 11)) { out.push({ t: +W[a].t.toFixed(1), x: W.slice(a, i + 1).map(y => y.x).join(' ') }); a = i + 1; } });
    out.end = +(W.at(-1).t + .6).toFixed(1); return out;
  }
  // 문장마다 시작·끝 시각. 자막 시각은 초 단위라 같은 초에 시작한 문장은 글자 수로 나눕니다
  function spans(L, end) {
    const o = []; for (let i = 0; i < L.length;) { let j = i; while (j < L.length && L[j].t === L[i].t) j++; const z = Math.max(L[i].t + .8, j < L.length ? L[j].t : end), n = L.slice(i, j).reduce((a, x) => a + x.x.length, 0); let c = 0; for (; i < j; i++) { const a = L[i].t; o.push([a + (z - a) * c / n, a + (z - a) * (c + L[i].x.length) / n]); c += L[i].x.length; } } return o;
  }
  const syl = w => { w = bare(w).replace(/'/g, ''); if (/^\d+$/.test(w)) return num(+w).reduce((n, x) => n + syl(x), 0); return w && Math.max(1, (w.replace(/(?:[^laeiouy]es|[^tdaeiouy]ed|[^l]e)$/, m => m[0]).match(/[aeiouy]+/g) || []).length); };
  const count = t => { const W = words(t.replace(/\[[^\]]*\]/g, ' ')).filter(w => bare(w)); return { s: W.reduce((n, w) => n + syl(w), 0), w: W.length }; };
  // 이 화자가 구간에서 말한 평균 속도(초당 음절, 분당 단어). 자막 시각이 초 단위라 한 문장이 아니라 8초 넘게 모아서 셉니다
  function pace(L, end, who) {
    const T = spans(L, end), sum = f => L.reduce((o, l, i) => { if (f(l)) { const c = count(l.x); o.s += c.s; o.w += c.w; o.d += T[i][1] - T[i][0]; } return o; }, { s: 0, w: 0, d: 0 });
    let o = sum(l => l.w === who); if (o.d < 8) o = sum(() => true); return o.d < 8 ? null : { r: o.s / o.d };
  }
  const video = u => (String(u).match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})/) || [])[1] || '';
  return { clean, chunk, align, split, words, bare, timed, spans, video, count, pace };
})();
if (typeof module !== 'undefined') module.exports = LIB;
