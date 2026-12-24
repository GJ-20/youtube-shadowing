// 발음 분석. 읽은 문장에서 한국어 화자가 자주 바꾸는 소리를 후보로 넣고, 어느 쪽에 더 가까운지 음향 모델이 고르게 합니다.
const PRON = (() => {
  const V = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(' ')), SON = new Set(['R', 'L', 'M', 'N', 'NG']);
  const RULES = {
    'R>L': { g: 'rl', near: '모음 앞의 r이 l에 가깝게 들렸어요.', tip: '혀끝을 입천장에 대지 말고, 입술을 둥글게 모은 채 시작하세요.' },
    'L>R': { g: 'rl', near: '모음 앞의 l이 r에 가깝게 들렸어요.', tip: '혀끝을 윗니 바로 뒤에 붙였다가 떼면서 다음 모음으로 넘어가세요.' },
    'F>P': { g: 'fv', near: 'f가 p에 가깝게 들렸어요.', tip: '두 입술을 붙이지 말고, 윗니를 아랫입술에 살짝 대고 바람을 내보내세요.' },
    'V>B': { g: 'fv', near: 'v가 b에 가깝게 들렸어요.', tip: 'f와 같은 입 모양에서 목을 울리세요. 두 입술이 닿으면 b가 돼요.' },
    'TH>S': { g: 'th', near: 'th가 s에 가깝게 들렸어요.', tip: '혀끝을 윗니와 아랫니 사이에 살짝 내밀고 바람을 내보내세요.' },
    'TH>T': { g: 'th', near: 'th가 t에 가깝게 들렸어요.', tip: '바람을 막았다 터뜨리지 말고, 혀끝과 윗니 사이로 계속 흘려보내세요.' },
    'DH>D': { g: 'th', near: 'the의 th가 d에 가깝게 들렸어요.', tip: '혀끝을 윗니에 가볍게 대고 목을 울리세요.' },
    'Z>JH': { g: 'z', near: 'z가 j에 가깝게 들렸어요.', tip: 's를 길게 내면서 목만 울리세요. 혀가 입천장에 닿으면 j가 돼요.' },
    'SH>S': { g: 'z', near: 'sh가 s에 가깝게 들렸어요.', tip: '혀를 s보다 조금 뒤로 당기고 입술을 앞으로 모으세요.' },
    'IH>IY': { g: 'i', near: '짧은 i가 긴 ee에 가깝게 들렸어요.', tip: '입을 옆으로 벌리지 말고 힘을 뺀 채 짧게 내세요.' },
    'IY>IH': { g: 'i', near: '긴 ee가 짧은 i에 가깝게 들렸어요.', tip: '입꼬리를 옆으로 당기고 조금 더 길게 내세요.' },
    'END': { g: 'end', near: '끝 자음 뒤에 모음이 붙은 것처럼 들렸어요.', tip: '끝 자음에서 바로 멈추세요. "으"나 "이"를 붙이지 않아요.' },
    'CL': { g: 'end', near: '첫 자음 사이에 모음이 끼어든 것처럼 들렸어요.', tip: '첫 두 자음을 "으" 없이 바로 이어서 내세요.' }
  };
  const swap = (p, i, to) => [...p.slice(0, i), to, ...p.slice(i + 1)];
  function spots(p) { // 이 발음에서 확인할 수 있는 지점과 바뀐 형태
    const o = [];
    p.forEach((x, i) => {
      for (const id in RULES) { const [a, b] = id.split('>'); if (b && a === x && (!/^[RL]>/.test(id) || V.has(p[i + 1]))) o.push({ id, at: i, p: swap(p, i, b) }); }
    });
    const z = p.at(-1); if (p.length > 1 && !V.has(z) && !SON.has(z)) for (const v of ['IH', 'UH']) o.push({ id: 'END', at: p.length, p: [...p, v] });
    if (!V.has(p[0]) && p[1] && !V.has(p[1]) && !['Y', 'W'].includes(p[1])) o.push({ id: 'CL', at: 1, p: [p[0], 'UH', ...p.slice(1)] });
    return o;
  }
  const PH = 'AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(' ');
  const FIT = -.34, WORD = -.8; // 문장, 단어를 못 알아들은 것으로 보는 기준. 소음·울림·다른 억양을 섞은 녹음으로 정했습니다
  class Judge {
    constructor(dec) { this.d = dec; this.added = new Map(); dec.add_words(...PH.map(p => ['ph_' + p.toLowerCase(), p])); }
    prons(w) { const o = []; for (let i = 1; i < 6; i++) { const p = this.d.lookup_word(i === 1 ? w : `${w}(${i})`); if (!p) break; o.push(p.trim().split(/\s+/)); } return o; }
    words(text) { return (text.replace(/[’‘]/g, "'").match(/[A-Za-z]+(?:'[A-Za-z]+)*|\d+/g) || []).map(raw => { const w = raw.toLowerCase(), pr = this.prons(w); return { raw, w, pr, sp: pr.length ? spots(pr[0]) : [] }; }); }
    run(parts, pcm) {
      this.d.set_grammar(`#JSGF V1.0;\ngrammar g;\npublic <s> = ${parts.join(' ')};\n<any> = (${PH.map(p => '/0.02/ ph_' + p.toLowerCase()).join(' | ')})+;`);
      this.d.start(); this.d.process_audio(pcm, false, true); this.d.stop(); if (!this.d.get_text()) return [];
      return (this.d.get_alignment({ align_level: 0 }).w || []).filter(s => s.t[0] !== '(' && s.d > 0).map(s => ({ ...s, t: s.t.replace(/\(\d+\)$/, '') }));
    }
    analyze(text, pcm) {
      const ws = this.words(text), names = new Map(), add = [];
      const alt = ws.map(x => {
        if (!x.pr.length) return ['<any>'];
        const ok = new Set(x.pr.map(p => p.join(' '))), seen = new Set();
        let c = x.sp.map(s => ({ ids: [s], p: s.p }));
        for (const a of x.sp) for (const b of x.sp) if (a.at < b.at && !['CL'].includes(a.id) && !['END', 'CL'].includes(b.id)) { const p = [...a.p]; p[b.at] = b.id.split('>')[1]; c.push({ ids: [a, b], p }); }
        c = c.filter(v => { const k = v.p.join(' '); return !ok.has(k) && !seen.has(k) && seen.add(k); }).slice(0, 14);
        const vs = c.map(v => { const k = v.p.join(' '); let n = this.added.get(k); if (!n) { n = 'vv' + this.added.size; this.added.set(k, n); add.push([n, k]); } names.set(n, v); return `/${v.ids.length > 1 ? '1e-7' : '1e-4'}/ ${n}`; });
        return ['/1/ ' + x.w, ...vs];
      });
      if (add.length) this.d.add_words(...add);
      const none = () => ws.map(x => ({ raw: x.raw, checked: [], flags: [], state: 'miss' }));
      const parts = alt.map(o => `(${o.join(' | ')})`); let all = this.run(parts, pcm), off = 0;
      if (!all.length) { const y = new Float32Array(pcm.length + 6400); y.set(pcm, 3200); for (let k = 0; k < y.length; k++) y[k] += (Math.random() - .5) * 2e-4; all = this.run(parts, y); off = .2; } // 탐색이 끊기면 앞뒤를 띄워 한 번 더
      let a = 0, z = all.length;
      while (all[a]?.t === '<sil>') a++; while (z > a && all[z - 1].t === '<sil>') z--;
      const used = all.slice(a, z), fit = s => Math.log(Math.max(s.p, 5e-4)) / Math.max(s.d, .03), segs = used.filter(s => !/^(<|\[)/.test(s.t));
      // 문장 전체가 소리와 얼마나 맞는지(0에 가까울수록 잘 맞음). 침묵으로 처리된 구간도 넣어야 다른 문장을 걸러냅니다.
      const total = used.reduce((n, s) => n + fit(s) * s.d, 0) / (used.reduce((n, s) => n + s.d, 0) || 1);
      if (!segs.length || total < FIT) return Object.assign(none(), { reject: true, fit: total });
      // 통과한 문장만 음소까지 나눕니다. 판정 점수는 위의 단어 단위 값을 그대로 씁니다.
      const fine = (this.d.get_alignment({ align_level: 1 }).w || []).filter(s => s.d > 0 && !/^[(<\[]/.test(s.t)), same = fine.length === segs.length;
      let i = 0;
      const out = ws.map(x => {
        const r = { raw: x.raw, checked: [], flags: [], state: 'miss' }, g = segs[i], ph = same ? fine[i]?.w : null; if (!g) return r; i++;
        if (!x.pr.length) { while (segs[i]?.t.startsWith('ph_')) i++; r.state = 'unknown'; return r; }
        r.b = g.b - off; r.e = g.b + g.d - off; r.w = x.w; if (ph) r.ph = ph.map(y => ({ t: y.t, b: y.b - off, d: y.d })); r.fit = fit(g); if (r.fit < WORD) return r;
        const v = names.get(g.t);
        r.checked = [...new Map(x.sp.map(s => [(s.id === 'END' || s.id === 'CL' ? s.id : s.at), s])).values()].map(s => RULES[s.id].g);
        r.flags = v ? v.ids.map(s => s.id) : []; r.state = v ? 'flag' : 'ok'; return r;
      });
      const sp = used.filter(s => s.t !== '<sil>'); out.b = sp[0].b - off; out.e = sp.at(-1).b + sp.at(-1).d - off;
      out.reject = false; out.fit = total;
      return out;
    }
  }
  return { RULES, Judge };
})();
if (typeof module !== 'undefined') module.exports = PRON;
