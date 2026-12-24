{
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const btn = (cls, text, fn) => { const b = el('button', cls, text); b.onclick = fn; return b; };
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const dayKey = d => new Date(d).toLocaleDateString('en-CA');
const PC = matchMedia('(hover:hover) and (pointer:fine)').matches;
const PASS = 70;
const NAMES = new Set('sebastian stan fjord mungiu cristian bucky barnes jake schreier mihai lisbet nora renate adam pearson thunderbolts mcu marvel aronofsky darren tonya hydra sicario avengers doomsday x-men xmen romania romanian norway cannes gosling niro bale debut daisy parent legendary artificial kevin reeves batman pentecostal'.split(' '));
const VOICE = { S: 'buttery', H: 'rounded', '?': 'rounded' };

let sample = null, tts = null, db = null, uid = null;
let prog = {}, days = {}, ko = {}, own = [], snd = {};
const YTP = window.YTP || null; // 유튜브 플레이어가 있는 웹페이지에서만
const SITE = window.SHADOW_SITE || ''; // 그 웹페이지의 주소. Claude 안의 앱은 여기로 구간을 넘깁니다
const CAN_REC = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
let mode = ls.get('mode') || (CAN_REC ? 'pron' : 'word'); // 따라 하기에서 빨간 버튼이 하는 일
const set = { rate: +ls.get('rate') || (window.YTP ? 1 : .9), solo: ls.get('solo') === '1', raw: ls.get('raw') === '1' };

/* ---------- 구간 ---------- */
const REC = [44, 72, 94, 138]; // 앞서 공부법에서 권한 네 구간
const clips = CLIPS.map(([a, title, ex], k) => {
  const z = CLIPS[k + 1]?.[0] ?? LINES.length;
  return { id: 's' + a, title, ex, t: LINES[a][0], v: LIB.video(VIDEO), end: LINES[z]?.[0] ?? 2007, part: Math.min(6, Math.floor(LINES[a][0] / 300)), lines: LINES.slice(a, z).map(([t, w, x]) => ({ t, w, x })) };
});
const ownClips = () => own.flatMap(o => o.clips.map((c, i) => ({ id: o.id + '-' + i, title: o.title + (o.clips.length > 1 ? ' ' + (i + 1) : ''), ex: o.ex || [], own: true, ...(o.v ? { v: o.v, t: o.tm[i][0], end: o.tm[i + 1]?.[0] ?? o.end } : {}), lines: c.split('\n').map((x, j) => ({ w: o.who?.[j] || 'S', x, t: o.tm?.[i][j] })) })));
const find = id => clips.find(c => c.id === id) || ownClips().find(c => c.id === id);
const linesOf = c => {
  const T = c.v ? LIB.spans(c.lines, c.end) : null; let L = c.lines; if (set.solo && (!c.own || YTP) && L.some(x => x.w === 'S')) L = L.filter(x => x.w === 'S');
  return L.map(x => ({ w: x.w, x: (c.own && !c.v) || set.raw ? x.x.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim() : LIB.clean(x.x), k: c.lines.indexOf(x), ...(T ? { a: T[c.lines.indexOf(x)][0], b: T[c.lines.indexOf(x)][1] } : {}) })).filter(x => x.x);
};

/* ---------- 소리 내기 ---------- */
let playId = 0, onLine = null;
function hush() { playId++; onLine = null; YTP?.stop(); try { tts?.stop(); } catch {} window.speechSynthesis?.cancel(); }
async function play(lines, at) { // 'ok' 끝까지 재생, 'cut' 다른 동작으로 멈춤, 'fail' 소리가 안 남
  hush(); const me = ++playId, live = () => me === playId;
  if (YTP && P?.c.v) {
    if (lines[0].a == null) lines = [P.ch[P.i]]; const r = await YTP.play(P.c.v, lines.map(span), set.rate, i => live() && at?.(i)); if (!live()) return 'cut';
    P.sound = { tap: '영상이 저절로 시작되지 않았어요. 위 영상에서 재생을 한 번 누른 뒤 다시 눌러 주세요. 광고가 나오면 끝난 뒤에 눌러 주세요.', block: '이 영상은 유튜브 밖에서 재생할 수 없게 막혀 있어요. 오른쪽 위 원본 영상을 눌러 들은 뒤, 여기서 따라 말하기와 체크는 그대로 할 수 있어요.', net: '유튜브 플레이어를 불러오지 못했어요. 연결을 확인하고 다시 눌러 주세요.' }[r]; return r === 'ok' || r === 'cut' ? r : 'fail';
  }
  if (tts) {
    onLine = i => live() && at?.(i);
    try { at?.(0); await tts.speak(lines.map(l => ({ text: l.x.slice(0, 1900), voice: VOICE[l.w] || 'buttery' })), { rate: set.rate, language: 'en' }); return live() ? 'ok' : 'cut'; }
    catch (e) { if (!live()) return 'cut'; if (e?.code === 'not_granted') tts = null; else if (e?.code === 'rate_limited') return 'fail'; else if (e?.code !== 'busy' && e?.code !== 'unavailable') return 'cut'; }
  }
  const syn = window.speechSynthesis; if (!syn) return 'fail';
  for (let i = 0; i < lines.length; i++) {
    at?.(i);
    const ok = await new Promise(res => {
      const u = new SpeechSynthesisUtterance(lines[i].x); u.lang = 'en-US'; u.rate = set.rate;
      const v = syn.getVoices().find(v => v.lang.replace('_', '-') === 'en-US'); if (v) u.voice = v;
      const to = setTimeout(() => res(false), lines[i].x.length * 110 / set.rate + 4000);
      u.onend = () => { clearTimeout(to); res(true); }; u.onerror = () => { clearTimeout(to); res(false); }; syn.speak(u);
    });
    if (!live()) return 'cut'; if (!ok) return 'fail';
  }
  return 'ok';
}
// 자막 시각은 초 단위로 버림한 값이라 끝을 조금 넉넉히 잡고, 어긋나면 직접 밀 수 있게 합니다
let adj = {}; try { adj = JSON.parse(ls.get('adj') || '{}'); } catch {}
const span = l => { const d = adj[P.c.v + '|' + l.a.toFixed(1)] || [0, 0]; const from = Math.max(0, l.a + d[0]); return { from, to: Math.max(from + .5, l.b + .7 + d[1]) }; };
const nosound = () => P?.sound || NOSOUND;
const NOSOUND = '소리가 나오지 않았어요. 잠시 뒤 다시 누르거나 원본 영상으로 들어 주세요.';

/* ---------- 음성 인식: 플랫폼 받아쓰기, 없으면 브라우저 ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const ear = { dict: null, sr: null, want: false, text: '', part: '', cb: null, dead: false, srBad: false };
const heard = () => (ear.text + ' ' + ear.part).trim();
const canHear = () => !ear.dead && !!(ear.dict || (SR && !ear.srBad));
function useDict(d) {
  ear.dict = d;
  d.onPartial(({ text }) => { if (ear.cb && !ear.sr) { ear.part = text; ear.cb.text(); } });
  d.onFinal(({ text }) => { if (ear.cb && !ear.sr) { ear.text += ' ' + text; ear.part = ''; ear.cb.text(); } });
  d.onState(({ state, reason }) => { if (!ear.cb || ear.sr) return; if (state === 'listening') ear.cb.on(); else if (state === 'idle' && ear.want) { ear.want = false; ear.cb.off(reason); } });
}
function listen(cb, forceSR) { // 누른 순간 바로 불러야 합니다
  Object.assign(ear, { text: '', part: '', cb, want: true });
  if (ear.dict && !forceSR) { ear.dict.start({ language: 'en-US' }).catch(e => { if (ear.want && ear.cb === cb) { ear.want = false; cb.off(e?.code || 'upstream_error'); } }); return; }
  const r = ear.sr = new SR(); r.lang = 'en-US'; r.interimResults = true; r.continuous = !!forceSR && PC; let err = null, done = 0, began = false;
  r.onstart = () => { if (!began) { began = true; cb.on(); } };
  r.onresult = e => { let p = ''; for (let i = done; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) { ear.text += ' ' + x[0].transcript.trim(); done = i + 1; } else p += x[0].transcript; } ear.part = p; cb.text(); };
  r.onerror = e => { err = e.error; };
  r.onend = () => {
    if (ear.sr !== r) return;
    if (ear.want && (!err || err === 'no-speech') && !document.hidden) { ear.text += ' ' + ear.part; ear.part = ''; done = 0; err = null; try { r.start(); return; } catch {} }
    ear.sr = null; const was = ear.want; ear.want = false; ear.ended?.();
    if (was) { if (/not-allowed|service/.test(err)) ear.srBad = true; cb.off({ 'not-allowed': 'not_granted', 'service-not-allowed': 'unavailable', 'audio-capture': 'no_mic' }[err] || 'upstream_error'); }
  };
  try { r.start(); } catch { ear.sr = null; ear.want = false; cb.off('upstream_error'); }
}
async function unlisten() { // 마지막 말까지 받아 적고 전체 글을 돌려줍니다
  ear.want = false;
  if (ear.sr) { const p = new Promise(r => { ear.ended = r; }); try { ear.sr.stop(); } catch {} await Promise.race([p, wait(2500)]); ear.ended = null; ear.sr = null; }
  else if (ear.dict) await Promise.race([ear.dict.stop().catch(() => {}), wait(4000)]);
  const t = heard(); ear.cb = null; return t;
}
function dropEar() { ear.want = false; ear.cb = null; const r = ear.sr; ear.sr = null; try { r ? r.abort() : ear.dict?.stop().catch(() => {}); } catch {} }
const WHY = {
  not_granted: '마이크가 허용되지 않았어요. 브라우저 주소창의 사이트 설정과 이 페이지 메뉴의 권한에서 마이크를 허용한 뒤 새로 고쳐 주세요. 지금은 아래 칸에 말한 내용을 넣어도 돼요.',
  unavailable: '이 창에서는 음성 인식을 쓸 수 없어요. 컴퓨터의 Chrome이나 Edge에서 열어 주세요. 지금은 아래 칸에 키보드의 마이크로 말해도 돼요.',
  no_mic: '연결된 마이크를 찾지 못했어요. 이어폰이나 마이크 연결을 확인해 주세요.',
  dismissed: '마이크 허용을 골라야 말할 수 있어요. 버튼을 다시 눌러 주세요.', rate_limited: '음성 인식 요청이 많아요. 잠시 뒤 다시 눌러 주세요.'
};

/* ---------- 저장 ---------- */
const queue = {};
let loaded = false;
const listOf = n => db.collection(`data/users/${uid}/lists/${n}`);
const keep = () => { try { localStorage.setItem('state', JSON.stringify({ prog, days, snd, own, ko })); } catch { warn('이 브라우저의 저장 공간이 차서 저장하지 못했어요. 안 쓰는 영상을 삭제해 주세요.'); } }; // 웹페이지에서는 이 브라우저에 저장
function restore() { try { const o = JSON.parse(ls.get('state') || '{}'); prog = o.prog || {}; days = o.days || {}; snd = o.snd || {}; own = o.own || []; ko = o.ko || {}; } catch {} }
function put(list, id, data) { // 문서마다 한 번에 하나씩
  if (YTP) return keep();
  if (!db || !loaded) return; const key = list + '/' + id, q = queue[key] ||= { busy: false, next: null }; q.next = data; if (q.busy) return; q.busy = true;
  (async () => { while (q.next) { const d = q.next; q.next = null; try { await listOf(list).doc(id).set(JSON.parse(JSON.stringify(d))); } catch { warn('기록을 저장하지 못했어요. 창을 닫으면 방금 연습한 기록이 사라질 수 있어요.'); } } q.busy = false; })();
}
function mark(c, f) { const p = prog[c.id] ||= { id: c.id, best: 0, n: 0, steps: {}, weak: [] }; f(p); p.at = Date.now(); put('clips', c.id, p); }
function countDay() { const k = dayKey(Date.now()), d = days[k] ||= { id: k, n: 0 }; d.n++; put('days', k, d); }
function warn(t) { $('warnT').textContent = t; $('warn').hidden = !t; }
const mergeProg = (a, b) => ({ id: a.id, best: Math.max(a.best, b.best), n: a.n + b.n, steps: { ...a.steps, ...b.steps }, weak: [...a.weak, ...b.weak.filter(x => !a.weak.some(y => y.t === x.t))], at: Math.max(a.at || 0, b.at || 0) });

/* ---------- 첫 화면 ---------- */
const row = (c, lead) => { const p = prog[c.id], b = btn('row', null, () => open(c.id)); b.append(el('time', '', lead ?? (c.t != null ? mmss(c.t) : '')), el('b', '', c.title), el('span', '', p?.best ? p.best + '점' : '')); return b; };
let openParts = new Set();
function drawHome() {
  const done = c => { const s = prog[c.id]?.steps; return s && s[1] && s[3]; };
  $('today').hidden = $('recS').hidden = !clips.length; if (clips.length) {
  const last = Object.values(prog).filter(p => find(p.id)).sort((a, b) => b.at - a.at)[0];
  const order = [...REC.map(a => clips.find(c => c.id === 's' + a)), ...clips];
  const go = last && !done(find(last.id)) ? find(last.id) : order.find(c => !done(c)) || clips[0];
  $('tdK').textContent = last ? (go.id === last.id ? '이어서 하기' : '다음 구간') : '첫 구간'; $('tdT').textContent = go.title; $('tdGo').onclick = () => open(go.id); }
  const mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
  $('week').replaceChildren(...[...'월화수목금토일'].map((w, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); const n = days[dayKey(d)]?.n, x = el('div', '', w), b = el('b', '', n || ''); if (n) b.dataset.n = n; x.setAttribute('aria-label', `${w}요일 ${n || 0}번 말함`); x.append(b); return x; }));
  const weak = Object.values(prog).flatMap(p => { const c = find(p.id); return c ? p.weak.map(w => ({ ...w, c, at: p.at })) : []; }).sort((a, b) => b.at - a.at);
  $('weakS').hidden = !weak.length;
  $('weakL').replaceChildren(...weak.slice(0, 5).map(w => { const d = el('div', 'weak'), a = el('div', 'acts'); a.append(btn('link', '말해 보기', () => { mode = 'word'; open(w.c.id, 1, w.t); }), btn('link', '빼기', () => { mark(w.c, p => { p.weak = p.weak.filter(x => x.t !== w.t); }); drawHome(); })); const t = el('p', '', w.t); t.lang = 'en'; d.append(t, el('small', '', `${w.c.title}, ${w.s}점`), a); return d; }));
  const S = Object.values(snd).filter(x => x.n); $('sndS').hidden = !S.length; $('sndL').replaceChildren(...bars(S));
  const ex = S.filter(x => x.bad).sort((a, b) => b.bad / b.n - a.bad / a.n).flatMap(x => x.ex.filter(e => find(e.c)).slice(0, 2).map(e => ({ ...e, g: x.id }))).slice(0, 4);
  $('sndX').replaceChildren(...ex.map(e => { const d = el('div', 'weak'), t = el('p', '', e.t); t.lang = 'en'; d.append(t, el('small', '', CHECK.GROUP[e.g] + (e.w ? ': ' + e.w : '')), btn('link', '다시 체크', () => { mode = 'pron'; open(e.c, 1, e.t); })); d.lastChild.style.display = 'block'; return d; }));
  if (clips.length) $('recL').replaceChildren(...REC.map(a => row(clips.find(c => c.id === 's' + a))));
  $('partS').hidden = !clips.length; if (clips.length) $('partL').replaceChildren(...[0, 1, 2, 3, 4, 5, 6].map(n => {
    const C = clips.filter(c => c.part === n), d = el('details', 'part'), s = el('summary', '', `${n * 5}분부터`); s.append(el('small', '', `${C.length}개 구간 중 ${C.filter(c => prog[c.id]?.best).length}개 연습`));
    d.open = openParts.has(n); d.ontoggle = () => { openParts[d.open ? 'add' : 'delete'](n); }; d.append(s, ...C.map(c => row(c))); return d;
  }));
  $('ownL').replaceChildren(...own.map(o => {
    const C = ownClips().filter(c => c.id.startsWith(o.id + '-')); let sure = false;
    if (o.v && C.length > 1) { // 영상은 접었다 펴는 목록으로, 구간은 첫 문장으로 보여 줍니다
      const d = el('details', 'part'), s = el('summary', '', o.title), del = btn('link', '이 영상 삭제', () => { if (!sure) { sure = true; del.textContent = '정말 삭제'; return; } own = own.filter(y => y.id !== o.id); if (YTP) keep(); if (db && loaded) listOf('scripts').doc(o.id).delete().catch(() => warn('글을 삭제하지 못했어요.')); drawHome(); });
      s.append(el('small', '', `${C.length}개 구간 중 ${C.filter(c => prog[c.id]?.n).length}개 연습`)); d.open = openParts.has(o.id); d.ontoggle = () => { openParts[d.open ? 'add' : 'delete'](o.id); };
      const a = el('div', 'acts'); if (YTP) { const cp = btn('link', 'Claude 대화용으로 자막 복사', async () => { try { await navigator.clipboard.writeText(`https://youtu.be/${o.v}\n` + C.flatMap(c => c.lines).map(l => mmss(Math.floor(l.t)) + ' ' + l.x).join('\n')); cp.textContent = '복사했어요. 쉐도잉 앱의 영어 글 칸에 붙여 넣으세요.'; } catch { cp.textContent = '복사하지 못했어요. 다시 눌러 주세요.'; } }); a.append(cp); } a.append(del);
      d.append(s, ...C.map(c => { const r = row(c), b = r.querySelector('b'); b.textContent = c.lines[0].x.slice(0, 70); b.lang = 'en'; return r; }), a); return d;
    }
    const d = el('div');
    C.forEach((c, i) => { const w = el('div', 'own'); w.append(row(c, o.v ? undefined : `글 ${i + 1}`)); if (!i) { const x = btn('link', '삭제', () => { if (!sure) { sure = true; x.textContent = '정말 삭제'; return; } own = own.filter(y => y.id !== o.id); if (YTP) keep(); if (db && loaded) listOf('scripts').doc(o.id).delete().catch(() => warn('글을 삭제하지 못했어요.')); drawHome(); }); w.append(x); } d.append(w); }); return d;
  }));
}
function addVideo(title, v, L, id) { // 시각이 있는 자막: 30초 안팎 구간으로
  const G = []; let g = []; for (const l of L) { if (g.length && l.t - g[0].t >= 28) { G.push(g); g = []; } g.push(l); } if (g.length) G.push(g);
  const o = { id: id || 'u' + Date.now(), title: title || '유튜브 영상', at: Date.now(), v, end: L.end, clips: G.map(g => g.map(x => x.x).join('\n')), tm: G.map(g => g.map(x => x.t)) }; own = [o, ...own]; put('scripts', o.id, o); return o;
}
function addScript(title, text) {
  const C = LIB.split(text); if (!C.length) return null;
  const o = { id: 'u' + Date.now(), title: title || '내 글', at: Date.now(), clips: C.map(c => c.join('\n')) }; own = [o, ...own]; put('scripts', o.id, o); return o;
}
$('oX').maxLength = 400000; $('oU').value = ls.get('oU') || ''; $('oT').value = ls.get('oT') || ''; $('oX').value = ls.get('oX') || '';
for (const k of ['oU', 'oT', 'oX']) $(k).oninput = () => ls.set(k, $(k).value);
$('oGo').onclick = () => { const first = $('oX').value.trim().match(/^(https?:\/\/\S+)\n([\s\S]*)$/); if (first && LIB.video(first[1]) && !$('oU').value.trim()) { $('oU').value = first[1]; $('oX').value = first[2]; } const u = $('oU').value.trim(), v = LIB.video(u), L = v && LIB.timed($('oX').value); if (u && !v) { $('oM').textContent = '유튜브 주소를 확인해 주세요.'; return; }
  if (v && !L) { $('oM').textContent = '영상 소리에 맞추려면 시각이 있는 자막이 필요해요. 유튜브의 "스크립트 표시"에 나온 글을 시각까지 함께 복사해 넣어 주세요.'; return; }
  const o = v ? addVideo($('oT').value.trim(), v, L) : addScript($('oT').value.trim(), $('oX').value); if (!o) { $('oM').textContent = '영어 문장을 넣어 주세요.'; return; } $('oT').value = $('oX').value = $('oU').value = ''; ls.set('oU', ''); ls.set('oT', ''); ls.set('oX', ''); openParts.add(o.id); $('oM').textContent = `${o.clips.length}개 구간으로 추가했어요.` + (db || YTP ? '' : ' 이 화면에서는 저장되지 않아 창을 닫으면 사라져요.'); drawHome(); };

/* ---------- 연습 화면 공통 ---------- */
let P = null; // {c, step, L, ch, i, phase, res, turns}
function open(id, step = 0, at) {
  const c = find(id); if (!c) return; P = { c, step, i: 0, res: {}, pr: {}, phase: 'idle', turns: [], at }; build();
  if (at) { const k = P.ch.findIndex(x => x.x === at); if (k >= 0) P.i = k; else { const l = P.L.find(l => l.x.includes(at)); P.ch = [{ w: 'S', x: at, s: at, a: l?.a, b: l?.b }]; P.one = true; } }
  $('pT').textContent = c.title; $('yt').hidden = !c.v; if (c.v) { const site = SITE && !YTP; $('yt').textContent = site ? '원본 음성으로' : '원본 영상'; $('yt').href = site ? handoff(c) : `https://www.youtube.com/watch?v=${c.v}&t=${Math.floor(Math.max(0, c.t - 1))}s`; }
  if (YTP) { $('yt-box').hidden = !c.v; if (c.v) YTP.load(c.v).catch(() => {}); }
  $('home').hidden = true; $('prac').hidden = false; go(step);
}
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0))));
function handoff(c) { // 구간의 글은 주소의 # 뒤에만 실어, 그 웹페이지의 서버로 보내지 않습니다
  const o = { v: c.v, id: c.id, title: c.title, ex: c.ex, end: c.end, L: c.lines.map((l, i) => [l.t, l.w, l.x, ko[c.id]?.ko?.[i] || '']) };
  return SITE + '#d=' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function takeVideo(o) { // 북마크가 넘긴 유튜브 스크립트 {v, title, x}. 같은 영상은 기록을 남긴 채 글만 바꿉니다
  const L = /^[\w-]{11}$/.test(o?.v) && LIB.timed(str(o.x)); if (!L) return '스크립트를 읽지 못했어요. 유튜브에서 다시 보내 주세요.';
  const all = str(o.x).replace(/[\d:\s]/g, ''); if ((all.match(/[a-z]/gi) || []).length < all.length * .6) return '이 스크립트는 영어가 아니에요. 영어 자막이 있는 영상을 골라 주세요. 유튜브 스크립트 창에서 언어를 고를 수 있으면 영어로 바꾼 뒤 다시 보내 주세요.';
  const id = 'v' + o.v; own = own.filter(x => x.id !== id); for (const k in ko) if (k.startsWith(id + '-')) delete ko[k]; const n = addVideo(str(o.title).slice(0, 80), o.v, L, id); openParts.add(id); return `"${n.title}"을 ${n.clips.length}개 구간으로 나눴어요. 아래에서 구간을 고르세요.`;
}
function receive() {
  const y = location.hash.match(/^#y=([\w-]+)$/); if (y) { history.replaceState(null, '', location.pathname); let t; try { t = takeVideo(unpack(y[1])); } catch { t = '스크립트를 읽지 못했어요. 유튜브에서 다시 보내 주세요.'; } if (P) $('back').click(); else drawHome(); ls.set('sent', '1'); setUp(); $('addM').textContent = t; $('addM').scrollIntoView({ block: 'center' }); return; }
  const m = location.hash.match(/^#d=([\w-]+)$/); if (!m) return; history.replaceState(null, '', location.pathname);
  try {
    const o = unpack(m[1]); if (!/^[\w-]{11}$/.test(o.v) || !Array.isArray(o.L) || !o.L.length) return;
    const id = 'y' + str(o.id).replace(/[^\w-]/g, '').slice(0, 40), L = o.L.filter(x => isFinite(x?.[0]) && x[2]).map(x => [+x[0], x[1] === 'H' ? 'H' : x[1] === '?' ? '?' : 'S', str(x[2]).replace(/\n/g, ' '), str(x[3])]);
    own = [{ id, title: str(o.title).slice(0, 80), at: Date.now(), v: o.v, end: +o.end || L.at(-1)[0] + 6, ex: arr(o.ex).map(x => [str(x?.[0]), str(x?.[1])]), who: L.map(x => x[1]), clips: [L.map(x => x[2]).join('\n')], tm: [L.map(x => x[0])] }, ...own.filter(x => x.id !== id)];
    if (L.some(x => x[3])) ko[id + '-0'] = { id: id + '-0', ko: L.map(x => x[3]), ex: [] }; keep(); return id + '-0';
  } catch {}
}
function build() { P.L = linesOf(P.c); P.ch = P.L.flatMap(l => { let n = 0; const all = l.x.length + 1; return LIB.chunk(l.x).map(x => { const o = { w: l.w, x, k: l.k, s: l.x }; if (l.a != null) { o.a = l.a + (l.b - l.a) * n / all; n += x.length + 1; o.b = l.a + (l.b - l.a) * n / all; } return o; }); }); P.i = 0; P.res = {}; P.pr = {}; P.one = false; }
function quiet() { hush(); dropEar(); P && (P.tok = {}, P.ctl?.abort()); stopRec(true); clearTimeout(autoT); }
function go(step) { quiet(); P.step = step; P.phase = 'idle'; [...$('steps').children].forEach((b, i) => { i === step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); prog[P.c.id]?.steps?.[i] ? b.dataset.ok = 1 : delete b.dataset.ok; }); $('view').scrollTop = 0; [listenView, sayView, simView, talkView][step](); }
[...$('steps').children].forEach((b, i) => b.onclick = () => go(i));
$('back').onclick = () => { quiet(); if (P.url) URL.revokeObjectURL(P.url); P = null; $('prac').hidden = true; $('home').hidden = false; drawHome(); };
const msg = t => { $('msg').textContent = t; };
function mic(icon, label, on, off) { const m = $('mic'); m.querySelectorAll('[data-i]').forEach(g => g.toggleAttribute('hidden', g.dataset.i !== icon)); m.setAttribute('aria-label', label); m.dataset.on = !!on; m.disabled = !!off; m.style.opacity = off ? .4 : 1; }
function side(b, text, fn, off) { b.textContent = text || ''; b.style.visibility = text ? '' : 'hidden'; b.onclick = fn; b.disabled = !!off; }
function paint(box, words) { box.replaceChildren(...words.flatMap((x, i) => { const s = el('span', '', x.w); if (x.s) s.dataset.s = x.s; return i ? [' ', s] : [s]; })); }
const remember = () => ls.set('resume', JSON.stringify({ at: Date.now(), id: P.c.id, step: P.step, t: P.ch[P.i]?.x })); // 마이크를 처음 허용하면 페이지가 다시 열립니다
const ERR = { rate_limited: '지금은 요청이 많거나 사용 한도에 닿았어요. 잠시 뒤 다시 눌러 주세요.', not_granted: 'Claude 사용이 허용되지 않았어요. 페이지를 새로 열어 허용해 주세요.', sampling_disabled: '이 계정에서는 AI 기능을 쓸 수 없어요.', session_expired: '로그인이 만료됐어요. claude.ai에 다시 로그인해 주세요.' };
const NOAI = 'AI 기능이 아직 준비되지 않았어요. claude.ai에 로그인한 브라우저에서 열고 잠시 뒤 다시 눌러 주세요.';
const arr = x => Array.isArray(x) ? x : [], str = x => x == null ? '' : String(x);

/* ---------- 1 듣기 ---------- */
function drawLines(res) {
  const M = ko[P.c.id]?.ko; return P.L.map((l, i) => {
    const b = btn('ln', null, () => { if (P.step !== 0) return; startPlay([l], i); }), t = el('span'); b.dataset.w = l.w; t.lang = 'en'; if (res) paint(t, res[i]); else t.textContent = l.x; b.append(t);
    if (P.step === 0 && M?.[l.k]) b.append(el('small', '', M[l.k])); return b;
  });
}
function now(i) { [...document.querySelectorAll('#lines .ln')].forEach((b, k) => { if (k === i) { b.dataset.now = 1; b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } else delete b.dataset.now; }); }
function settings(redraw) {
  const d = el('div', 'set'), s = el('select'); s.id = 'rate'; s.setAttribute('aria-label', '말하는 속도');
  for (const [v, t] of YTP ? [[.5, '아주 느리게'], [.75, '느리게'], [1, '원래 속도'], [1.25, '빠르게']] : [[.75, '느리게'], [.9, '조금 느리게'], [1, '보통 속도'], [1.15, '빠르게']]) { const o = el('option', '', t); o.value = v; o.selected = v === set.rate; s.append(o); }
  s.onchange = () => { set.rate = +s.value; ls.set('rate', s.value); try { if (P.phase === 'play') tts?.setRate(set.rate); } catch {} }; d.append(s);
  if (!P.c.own || (YTP && P.c.v)) for (const [k, t] of [['solo', P.c.own && P.c.lines.every(l => l.w !== 'H') ? '' : '진행자 빼고'], ['raw', '군말과 말더듬도 그대로']]) { if (!t) continue; const l = el('label'), x = el('input'); x.type = 'checkbox'; x.id = 'set-' + k; x.checked = set[k]; x.onchange = () => { set[k] = x.checked; ls.set(k, x.checked ? '1' : '0'); quiet(); build(); redraw(); }; l.append(x, t); d.append(l); }
  return d;
}
async function startPlay(lines, off = 0) {
  P.phase = 'play'; const me = P, tok = P.tok = {}; listenFoot(); const r = await play(lines, i => now(off + i)); if (P !== me || P.tok !== tok) return;
  P.phase = 'idle'; now(-1); listenFoot(); if (r === 'fail') msg(nosound()); else if (r === 'ok' && lines.length === P.L.length) { mark(P.c, p => { p.steps[0] = true; }); $('steps').children[0].dataset.ok = 1; msg('다 들었으면 따라 하기로 넘어가세요.'); }
}
function listenFoot() {
  $('type').hidden = true; const on = P.phase === 'play'; mic(on ? 'stop' : 'play', on ? '멈추기' : '전체 듣기', on);
  $('mic').onclick = () => { if (P.phase === 'play') { P.tok = {}; hush(); P.phase = 'idle'; now(-1); listenFoot(); } else startPlay(P.L); };
  msg(on ? '눈으로 문장을 따라가며 들어 보세요.' : '문장을 누르면 그 문장만 들려요.');
  side($('cL'), P.asking ? '뜻 찾는 중' : ko[P.c.id] || YTP ? '' : '뜻 보기', translate, P.asking); side($('cR'), '따라 하기', () => go(1));
}
function listenView() {
  const v = el('div'), L = el('div'); L.id = 'lines'; L.append(...drawLines()); const ex = P.c.ex.length ? P.c.ex : ko[P.c.id]?.ex || [];
  v.append(L); if (ex.length) v.append(el('h3', '', '핵심 표현'), ...ex.map(([a, b]) => { const d = el('div', 'ex'), e = el('b', '', a); e.lang = 'en'; d.append(e, el('span', '', b)); return d; }));
  v.append(settings(listenView)); $('view').replaceChildren(v); listenFoot();
}
async function translate() {
  if (!sample) return msg(NOAI); const me = P, L = P.c.lines.map(l => l.x); P.asking = true; listenFoot(); let err = '';
  try {
    const r = await sample.json(`Translate each line of this spoken English into natural spoken Korean (해요체) for a Korean learner. The lines are consecutive, from ${me.c.own ? 'a text the learner added' : 'an interview with actor Sebastian Stan, taken from automatic captions that may contain errors'}. Leave out fillers. Then pick up to 3 useful multi-word expressions that appear word for word in the lines.\n\n${L.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\nReply with only JSON: {"ko":[exactly ${L.length} strings, same order],"ex":[["expression","한국어 뜻"]]}`, {});
    if (arr(r?.ko).length !== L.length) throw {}; const d = { id: me.c.id, ko: r.ko.map(str), ex: arr(r.ex).filter(x => Array.isArray(x)).slice(0, 3).map(x => [str(x[0]), str(x[1])]) }; ko[me.c.id] = d; put('ko', me.c.id, d);
  } catch (e) { err = ERR[e?.code] || '뜻을 가져오지 못했어요. 다시 눌러 주세요.'; }
  me.asking = false; if (P === me && P.step === 0) { if (P.phase === 'play') { listenFoot(); if (!err) { const c = [...document.querySelectorAll('#lines .ln')]; P.L.forEach((l, i) => c[i].append(el('small', '', ko[P.c.id].ko[l.k]))); } } else { const y = $('view').scrollTop; listenView(); $('view').scrollTop = y; } if (err) msg(err); }
}

/* ---------- 2 따라 말하기 ---------- */
let autoT = 0, recd = null;
function sayView() {
  const f = el('div'); f.id = 'film'; const s = $('scene').cloneNode(true); s.removeAttribute('id'); s.setAttribute('viewBox', '330 60 640 320');
  const cap = el('div', 'cap'), who = el('p'), t = el('p'); who.id = 'who'; t.id = 'cap'; t.lang = 'en'; cap.append(who, t); f.append(s, cap);
  const d = el('div'); d.id = 'dots'; const r = el('div'); r.id = 'res'; const m = el('div', 'seg'); m.id = 'mode'; m.setAttribute('role', 'group'); m.setAttribute('aria-label', '확인할 것');
  for (const [k, t] of [['word', '단어 확인'], ['pron', '발음·억양·속도']]) { const b = btn('', t, () => setMode(k)); b.dataset.k = k; m.append(b); }
  $('view').replaceChildren(m, f, d, r); drawChunk();
}
function nudge() { // 원본 소리와 구절이 어긋날 때 시작과 끝을 0.4초씩
  const c = P.ch[P.i], k = P.c.v + '|' + c.a.toFixed(1), d = el('div', 'nudge'), t = el('span', 'fine'), show = () => { const x = adj[k] || [0, 0]; t.textContent = x[0] || x[1] ? `시작 ${x[0] > 0 ? '+' : ''}${x[0].toFixed(1)}초, 끝 ${x[1] > 0 ? '+' : ''}${x[1].toFixed(1)}초` : '소리가 구절과 어긋나면 맞춰 주세요.'; }; show(); d.append(t);
  for (const [n, i, v] of [['더 일찍 시작', 0, -.4], ['더 늦게 시작', 0, .4], ['더 일찍 끝', 1, -.4], ['더 늦게 끝', 1, .4]]) d.append(btn('link', n, () => { const x = [...(adj[k] || [0, 0])]; x[i] = +(x[i] + v).toFixed(1); adj[k] = x; ls.set('adj', JSON.stringify(adj)); show(); hearChunk(); })); return d;
}
function setMode(k) { if (['open', 'hear', 'wait'].includes(P.phase)) quiet(); mode = k; ls.set('mode', k); hush(); P.tok = {}; P.phase = 'idle'; if (k === 'pron') CHECK.load().catch(() => {}); drawChunk(); }
const good = r => !r.F && !r.stress.some(x => x.bad);
const state = i => mode === 'pron' ? P.pr[i] && (good(P.pr[i]) ? 'd' : 'w') : P.res[i] && (P.res[i].score >= PASS ? 'd' : 'w');
function drawDots() { $('dots').replaceChildren(...P.ch.map((_, i) => { const b = btn(state(i) || '', null, () => { toChunk(i); }); b.setAttribute('aria-label', `${i + 1}번째 구절`); if (i === P.i) b.setAttribute('aria-current', 'true'); b.append(el('i')); return b; })); }
function toChunk(i) { quiet(); P.i = i; P.phase = 'idle'; drawChunk(); }
function drawChunk() {
  const c = P.ch[P.i], r = (mode === 'pron' ? P.pr : P.res)[P.i]; [...$('mode').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === mode)); $('who').textContent = `${P.c.own && !/^ys\d/.test(P.c.id) ? '' : { S: 'Sebastian', H: '진행자', '?': '화자 불명확' }[c.w] + ', '}${P.i + 1}/${P.ch.length}`;
  if (r) paint($('cap'), r.words); else $('cap').textContent = c.x; drawDots(); mode === 'pron' ? drawCheck() : drawRes(); if (YTP && c.a != null) $('res').append(nudge()); sayFoot();
}
function drawRes() {
  const r = P.res[P.i], R = $('res'); R.replaceChildren(); if (!r) return;
  R.append(el('strong', '', r.score + '점'), el('p', '', r.score === 100 ? '모든 단어가 들렸어요.' : `${r.need}단어 중 ${r.ok}단어가 들렸어요.`));
  const miss = r.words.filter(x => x.s === 'miss' || x.s === 'near'); if (miss.length) R.append(el('p', 'fine', miss.slice(0, 5).map(x => x.h ? `${x.w.replace(/[.,?!"]/g, '')} → ${x.h}` : `${x.w.replace(/[.,?!"]/g, '')} 안 들림`).join(', ')));
  R.append(el('p', 'fine', '들린 말: ' + (r.heard || '없음')));
  const a = el('div', 'acts'); a.style.justifyContent = 'center'; a.append(btn('link', '발음·억양·속도 체크', () => setMode('pron')));
  if (Object.keys(P.res).length >= Math.min(3, P.ch.length)) a.append(btn('link', '지금까지 결과 보기', summary)); R.append(a);
}
function sayFoot(m) {
  const p = P.phase, pm = mode === 'pron', last = P.i === P.ch.length - 1, r = (pm ? P.pr : P.res)[P.i], keys = !pm && !canHear();
  $('type').hidden = !(keys && p === 'idle'); if (keys && p === 'idle' && P.typedAt !== P.i) { $('type').value = ''; P.typedAt = P.i; }
  mic(p === 'hear' || p === 'open' ? 'stop' : keys ? 'send' : 'mic', p === 'hear' ? '다 말했어요' : keys ? '확인하기' : '말하기', p === 'hear' || p === 'open', p === 'wait' || (pm && !CAN_REC));
  $('mic').onclick = pm ? recTap : sayTap;
  side($('cL'), p === 'play' ? '멈추기' : '듣기', () => { if (P.phase === 'play') { P.tok = {}; hush(); P.phase = 'idle'; sayFoot(); } else hearChunk(); }, ['hear', 'open', 'wait'].includes(p));
  side($('cR'), last ? (P.one ? '목록으로' : '결과 보기') : r ? '다음' : '건너뛰기', () => { if (!last) { toChunk(P.i + 1); hearChunk(); } else if (P.one) $('back').click(); else { quiet(); P.phase = 'idle'; summary(); } }, p === 'wait');
  msg(m || { play: '잘 듣고 억양까지 흉내 낼 준비를 하세요.', open: '마이크를 켜는 중이에요. 허용 창이 뜨면 허용을 눌러 주세요.', hear: '듣고 있어요. 끝까지 말하면 저절로 멈춰요.', wait: pm ? '소리를 분석하는 중이에요.' : '받아 적는 중이에요.', idle: pm ? !CAN_REC ? NOREC : r ? good(r) ? '좋아요. 다음으로 넘어가거나 한 번 더 말해 보세요.' : '아래 설명을 보고 한 번 더 말해 보세요.' : '조용한 곳에서 빨간 버튼을 누르고 구절을 끝까지 읽으세요.' : keys ? '이 창에서는 마이크 버튼 대신 아래 칸을 써 주세요.' : r ? (r.score >= PASS ? '좋아요. 다음으로 넘어가거나 한 번 더 말해 보세요.' : '한 번 더 듣고 말해 보세요.') : PC ? '듣고 나서 빨간 버튼이나 스페이스바를 누르고 말하세요.' : '듣고 나서 빨간 버튼을 누르고 말하세요.' }[p] || '');
}
const NOREC = '이 창에서는 녹음을 할 수 없어요. 휴대폰이나 컴퓨터의 Chrome에서 이 페이지를 열어 주세요.';
async function hearChunk() { const me = P, tok = P.tok = {}; P.phase = 'play'; sayFoot(); const r = await play([P.ch[P.i]]); if (P !== me || P.tok !== tok) return; P.phase = 'idle'; sayFoot(r === 'fail' ? nosound() : ''); }
function sayTap() {
  if (P.phase === 'hear') return endSay(); if (P.phase === 'open') { dropEar(); P.phase = 'idle'; return sayFoot(); }
  if (!canHear()) { const t = $('type').value.trim(); if (t) judge(t); else msg('말한 내용이 비어 있어요.'); return; }
  P.tok = {}; hush(); P.phase = 'open'; const target = P.ch[P.i].x, me = P, i = P.i; sayFoot(); $('res').replaceChildren(); $('cap').textContent = target; remember();
  const cur = () => P === me && P.i === i && P.step === 1;
  listen({
    on() { ls.set('resume', ''); if (cur()) { P.phase = 'hear'; sayFoot(); } },
    text() { if (!cur()) return; const r = LIB.align(target, heard(), NAMES); paint($('cap'), r.words.map(x => ({ w: x.w, s: x.s === 'ok' ? 'ok' : 'wait' }))); clearTimeout(autoT); if (r.tail && r.score >= PASS) autoT = setTimeout(() => cur() && P.phase === 'hear' && endSay(), r.score === 100 ? 500 : 1100); },
    off(why) { clearTimeout(autoT); if (!cur()) return; const t = heard(); if (t && !WHY[why]) return judge(t); if (why === 'not_granted' || why === 'unavailable') { if (ear.dict) { ear.dict = null; } if (!SR || ear.srBad) ear.dead = true; } P.phase = 'idle'; drawChunk(); sayFoot(why === 'unavailable' && canHear() ? '다른 음성 인식으로 바꿨어요. 버튼을 다시 눌러 주세요.' : WHY[why] || '음성 인식이 멈췄어요. 버튼을 다시 눌러 주세요.'); }
  });
}
async function endSay() { clearTimeout(autoT); const me = P, i = P.i; P.phase = 'wait'; sayFoot(); const t = await unlisten(); if (P !== me || P.i !== i || P.step !== 1 || P.phase !== 'wait') return; if (!t) { P.phase = 'idle'; drawChunk(); return sayFoot('들린 말이 없어요. 마이크 가까이에서 다시 말해 주세요.'); } judge(t); }
function judge(t) {
  const c = P.ch[P.i], r = LIB.align(c.x, t, NAMES); if (!r.need) r.score = 100; r.heard = t; const old = P.res[P.i]; P.res[P.i] = r; P.phase = 'idle'; countDay();
  mark(P.c, p => { p.n++; p.weak = p.weak.filter(x => x.t !== c.x); if (r.score < PASS) p.weak = [{ t: c.x, s: r.score }, ...p.weak].slice(0, 12); });
  if (Object.keys(P.res).length === P.ch.length && !P.one) saveBest(); drawChunk();
}
const total = () => { const R = Object.values(P.res), n = R.reduce((a, r) => a + r.need, 0); return n ? Math.round(R.reduce((a, r) => a + r.ok, 0) / n * 100) : 0; };
function saveBest() { mark(P.c, p => { p.best = Math.max(p.best, total()); p.steps[1] = true; }); $('steps').children[1].dataset.ok = 1; }

/* ---------- 발음·억양 체크: 녹음은 이 기기 안에서만 분석하고 저장하지 않습니다 ---------- */
function stopRec(drop) { if (!recd) return; recd.drop = drop; const r = recd.r; recd = null; if (r.state === 'recording') r.stop(); }
async function recTap() {
  if (P.phase === 'hear') { const x = recd; if (x && !x.end) { x.end = true; P.phase = 'wait'; sayFoot(); setTimeout(() => x.r.state === 'recording' && x.r.stop(), 250); } return; }
  if (P.phase === 'open') { P.tok = {}; P.phase = 'idle'; return sayFoot(); }
  if (!CAN_REC) return; hush(); const me = P, i = P.i, tok = P.tok = {}, ok = () => P === me && P.i === i && P.step === 1 && P.tok === tok;
  P.phase = 'open'; delete P.pr[i]; drawChunk(); remember(); let ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch {} let st;
  try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); }
  catch (e) {
    ac?.close(); if (!ok()) return; P.phase = 'idle';
    if (!YTP && e?.name === 'NotAllowedError' && canHear()) { mode = 'word'; drawChunk(); return sayFoot('이 창에서는 녹음이 막혀 있어 단어 확인으로 바꿨어요. 억양·강세·속도 체크는 Chrome에서 열거나 위의 "원본 음성으로"를 눌러서 하세요.'); } // Claude 앱 안에서는 녹음이 안 되고 받아쓰기만 됩니다
    sayFoot(e?.name === 'NotFoundError' ? WHY.no_mic : e?.name === 'NotReadableError' ? '다른 앱이 마이크를 쓰고 있어요. 그 앱을 닫고 다시 눌러 주세요.' : '녹음이 허용되지 않았어요. 허용 창에서 허용을 고르고 다시 눌러 주세요. 허용 창이 없으면 ' + (YTP ? '주소창 왼쪽의 사이트 설정에서 마이크를 허용해 주세요.' : 'Claude 앱 대신 휴대폰이나 컴퓨터의 Chrome에서 열어 주세요.')); return; }
  ls.set('resume', ''); const off = () => st.getTracks().forEach(t => t.stop()); if (!ok()) { off(); ac?.close(); return; }
  const r = new MediaRecorder(st), parts = [], x = recd = { r }; r.ondataavailable = e => parts.push(e.data);
  const cap = setTimeout(() => r.state === 'recording' && r.stop(), 20000), an = ac.createAnalyser(), buf = new Float32Array(an.fftSize); ac.createMediaStreamSource(st).connect(an); ac.resume?.();
  let floor = 1, spoke = 0, quietAt = 0; const t0 = Date.now(); // 말이 끝나고 1.3초 조용하면 저절로 멈춥니다
  const ear2 = setInterval(() => { an.getFloatTimeDomainData(buf); const v = Math.sqrt(buf.reduce((n, y) => n + y * y, 0) / buf.length); if (v > 0) floor = Math.min(floor, v); if (v > Math.max(.012, floor * 4)) { spoke++; quietAt = 0; } else if (spoke > 4) { quietAt ||= Date.now(); if (Date.now() - quietAt > 1300 && Date.now() - t0 > 1500 && P?.phase === 'hear') recTap(); } }, 60);
  r.onstop = async () => {
    clearTimeout(cap); clearInterval(ear2); off(); if (recd === x) recd = null; if (x.drop || !ok()) { ac.close(); return; }
    P.phase = 'wait'; sayFoot(); let o, err = '';
    try {
      const blob = new Blob(parts, { type: r.mimeType }), au = await ac.decodeAudioData(await blob.arrayBuffer()); if (me.url) URL.revokeObjectURL(me.url); me.url = URL.createObjectURL(blob); me.urlAt = i;
      const oc = new OfflineAudioContext(1, Math.ceil(au.duration * 16000), 16000), src = oc.createBufferSource(); src.buffer = au; src.connect(oc.destination); src.start(); const pcm = (await oc.startRendering()).getChannelData(0);
      if (!CHECK.ready) { CHECK.load.at = mb => ok() && msg(`처음 한 번 분석 파일을 받는 중이에요. ${mb} / 9.1MB`); await CHECK.load(); }
      if (!ok()) return; sayFoot(); await wait(60); const q = P.ch[i], ends = q.s.trim().endsWith(q.x.trim()); o = CHECK.analyze(q.x, pcm, ends ? q.s : null);
    } catch { err = CHECK.ready ? '녹음을 분석하지 못했어요. 다시 녹음해 주세요.' : '분석 파일을 받지 못했어요. 연결을 확인하고 다시 눌러 주세요.'; } finally { ac.close(); }
    if (!ok()) return; P.phase = 'idle';
    if (err || o.fail) { drawChunk(); return sayFoot(err || { quiet: '소리가 너무 작아요. 마이크를 가까이 두고 다시 말해 주세요.', noise: '주변 소음이 커서 구절을 알아듣지 못했어요. 조용한 곳에서 다시 말해 주세요.', other: '녹음이 이 구절과 맞지 않아요. 처음부터 끝까지 한 번에 읽어 주세요.' }[o.fail]); }
    P.pr[i] = o; keepSound(o); countDay(); mark(P.c, p => { p.n++; if (!P.one && Object.keys(P.pr).length === P.ch.length) p.steps[1] = true; }); drawChunk(); document.querySelector('.glance')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  r.start(); P.phase = 'hear'; sayFoot();
}
function keepSound(o) { // 소리별 누적. 소음이 큰 녹음은 빼고, 틀린 구절은 최근 5개만
  if (o.noisy) return; const c = P.ch[P.i], w = {}; for (const f of o.flags) for (const id of f.ids) (w[PRON.RULES[id].g] ||= []).push(f.w); for (const s of o.stress) if (s.bad) (w.st ||= []).push(s.w);
  for (const g in o.n) { const s = snd[g] ||= { id: g, n: 0, bad: 0, ex: [] }; s.n += o.n[g]; s.bad += o.bad[g] || 0; s.ex = s.ex.filter(e => e.t !== c.x); if (o.bad[g]) s.ex = [{ c: P.c.id, t: c.x, w: (w[g] || []).join(', ') }, ...s.ex].slice(0, 5); put('sound', g, s); }
}
const TALK = { r: 4.18, std: true }; // 영상이 없는 글의 기준. 영어 인터뷰의 평균 말 속도(Tauroza & Allison, 1990)
const aim = c => (P.c.v && LIB.pace(P.c.lines, P.c.end, c.w)) || TALK;
function speedText(p, a) {
  const s = CHECK.speed(p, a), from = a.std ? '영어 인터뷰 평균 속도' : '원본', and = from + (a.std ? '와' : '과'), n = Math.round(s.k * 100), slowed = YTP && set.rate < 1 && s.v === 'slow' && s.k / set.rate >= .75;
  return [`${from}의 ${n}%`, s.v === 'ok' ? `${and} 비슷한 빠르기예요.` : s.v === 'fast' ? `${from}보다 빨라요. 강한 단어를 충분히 길게 말하면서 조금 늦춰 보세요.` : slowed ? `지금 들은 ${set.rate}배 속도에는 맞아요. 익숙해지면 원래 속도로 듣고 말해 보세요.` : s.rest ? `말하는 빠르기는 맞는데 중간에 ${p.rest}초 쉬어서 느려졌어요. 끊지 말고 이어 말해 보세요.` : `${from}보다 느려요. to, the, of 같은 짧은 단어를 약하고 짧게 붙이면 빨라져요.`];
}
function glance(r, a) { // 맨 위 한눈에 보기: [이름, 값, 설명, 상태, 아래 설명의 제목]
  const st = r.stress, bad = st.filter(s => s.bad).length, clear = st.filter(s => s.ok).length, s = r.pace && CHECK.speed(r.pace, a), slowed = s && speedText(r.pace, a)[1].startsWith('지금');
  const T = [['발음', r.N ? `${r.N - r.F}/${r.N}` : '없음', r.N ? r.F ? '바뀐 소리 있음' : '정확해요' : '확인할 소리 없음', r.N ? r.F ? 'w' : 'd' : '', 'c-snd'],
    ['억양', r.tone ? { up: '끝 올림', down: '끝 내림', flat: '끝 평평' }[r.tone.dir] : '못 읽음', !r.tone ? '구절이 짧아요' : r.tone.range < 3.5 ? '단조로워요' : r.tone.ok === false ? `보통은 끝을 ${r.tone.want === 'rise' ? '올려요' : '내려요'}` : '높낮이 있어요', !r.tone ? '' : r.tone.range < 3.5 || r.tone.ok === false ? 'n' : 'd', 'c-tone'],
    st.length ? ['강세', `${clear}/${st.length}`, bad ? '강세 위치가 달라요' : clear < st.length ? '일부는 더 뚜렷하게' : '뚜렷해요', bad ? 'w' : clear < st.length / 2 ? 'n' : 'd', 'c-st'] : r.rhythm ? ['강세', r.rhythm.slow ? '강약 약함' : '강약 있음', r.rhythm.slow ? '짧은 단어가 길어요' : '리듬이 좋아요', r.rhythm.slow ? 'n' : 'd', 'c-rh'] : ['강세', '없음', '확인할 단어 없음', '', ''],
    ['속도', s ? Math.round(s.k * 100) + '%' : '못 읽음', !s ? '빠진 단어가 많아요' : r.pace.few ? '짧아서 참고만' : slowed ? '들은 속도에 맞아요' : { slow: '느려요', fast: '빨라요', ok: '알맞아요' }[s.v], !s || r.pace.few ? '' : s.v === 'ok' || slowed ? 'd' : 'n', 'c-sp']];
  const g = el('div', 'glance'); g.append(...T.map(([n, v, x, k, to]) => { const b = btn('', null, () => $(to)?.scrollIntoView({ behavior: 'smooth', block: 'start' })); if (k) b.dataset.k = k; b.disabled = !to; b.append(el('small', '', n), el('b', '', v), el('span', '', x)); return b; })); return g;
}
const NTH = ['첫', '두', '세', '네', '다섯'];
function toneText(t) {
  const seen = { up: '끝이 올라갔어요', down: '끝이 내려갔어요', flat: '끝이 거의 평평했어요' }[t.dir];
  if (t.why === 'mid') return [seen, '문장 중간에서 끊은 구절이라 끝 억양은 평가하지 않았어요. 뒤에 말이 이어지니 뚝 떨어뜨리지 않는 편이 자연스러워요.'];
  if (!t.want) return [seen, '뜻에 따라 올릴 수도 내릴 수도 있는 문장이라 맞고 틀림을 판단하지 않았어요.'];
  const usual = `${t.kind}은 끝을 ${t.want === 'rise' ? '올리는' : '내리는'} 경우가 많아요.`;
  return [seen, t.ok ? `${t.kind}에서 흔한 억양이에요.` : usual + ' ' + (t.want === 'rise' ? '마지막 단어의 강한 음절부터 끝까지 음을 끌어올려 보세요.' : '마지막 단어에서 음을 뚜렷하게 떨어뜨려 보세요.') + (t.want === 'fall' ? ' 원어민도 말을 이어 가거나 강조할 때는 올리기도 해서 틀렸다고 세지는 않아요.' : ' 원어민도 내려 묻기도 해서 틀렸다고 세지는 않아요.')];
}
function drawCheck() {
  const r = P.pr[P.i], R = $('res'); R.replaceChildren(); if (!r) return; const D = el('div', 'chk'), sec = (id, t, ...k) => { const s = el('section'); s.id = id; s.append(el('h3', '', t), ...k); D.append(s); };
  const L = el('div', 'acts'); L.style.justifyContent = 'center';
  if (P.url && P.urlAt === P.i) L.append(btn('link', '내 녹음 듣기', () => mineAfter(false)), btn('link', YTP ? '원본과 이어 듣기' : '모범 음성과 이어 듣기', () => mineAfter(true)));
  if (Object.keys(P.pr).length >= Math.min(3, P.ch.length)) L.append(btn('link', '지금까지 결과 보기', summary)); const to = aim(P.ch[P.i]); R.append(glance(r, to), L);
  if (r.hiss) D.append(el('p', 'fine', '주변 소음이 있어 f, v, th가 바뀐 것을 놓칠 수 있어요.' + (r.noisy ? ' 소음이 커서 이번 결과는 기록에 넣지 않았어요.' : '')));
  sec('c-snd', r.N ? `소리 ${r.N}곳 중 ${r.N - r.F}곳 정확` : '소리', ...(r.flags.length ? r.flags.map(f => { const d = el('div', 'ex'), w = el('b', '', f.w); w.lang = 'en'; d.append(w, ...f.ids.map(id => el('span', '', PRON.RULES[id].near + ' ' + PRON.RULES[id].tip)), hearWord(f.w)); return d; }) : [el('p', '', r.N ? '바뀐 소리를 찾지 못했어요.' : '이 구절에는 확인할 소리가 없어요.')]),
    ...(r.miss.length ? [el('p', 'fine', '알아듣지 못해 채점하지 않은 단어: ' + r.miss.join(', '))] : []), ...(r.skip.length ? [el('p', 'fine', '사전에 없어 채점하지 않은 단어: ' + r.skip.join(', '))] : []));
  if (r.tone) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), [a, b] = toneText(r.tone); svg.id = 'curve'; svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', '내 목소리의 높낮이. ' + a);
    sec('c-tone', '억양', svg, el('strong', '', a), el('p', '', b), el('p', '', `높낮이 폭은 ${r.tone.range}반음이에요. ` + (r.tone.range < 3.5 ? '단조롭게 들릴 수 있으니 중요한 단어를 더 높고 길게 말해 보세요.' : '단조롭지 않아요.')), ...(r.gaps.length ? [el('p', '', '쉰 곳: ' + r.gaps.map(g => `${g.a}와 ${g.b} 사이 ${g.d.toFixed(1)}초`).join(', '))] : []));
  } else sec('c-tone', '억양', el('p', '', '구절이 짧거나 소리가 작아 높낮이를 읽지 못했어요.'));
  if (r.stress.length) sec('c-st', '단어 강세', ...r.stress.map(s => {
    const d = el('div', 'ex'), w = el('b', '', s.w), g = el('span', 'beat'); w.lang = 'en'; g.setAttribute('role', 'img'); g.setAttribute('aria-label', `${s.n}음절 중 ${s.want + 1}번째가 강한 단어`); for (let i = 0; i < s.n; i++) g.append(el('i', i === s.want ? 'on' : '')); d.append(w, g);
    d.append(el('span', '', s.ok ? '강한 음절이 뚜렷했어요.' : s.bad ? `${NTH[s.got]} 번째 음절이 더 강하게 들렸어요. ${NTH[s.want]} 번째 음절을 길고 크게, 나머지는 짧고 약하게 말해 보세요.` : `강세가 뚜렷하지 않았어요. ${NTH[s.want]} 번째 음절을 더 길고 크게 말해 보세요.`)); if (!s.ok) d.append(hearWord(s.w)); return d;
  }));
  if (r.rhythm) sec('c-rh', '문장 리듬', el('p', '', (r.rhythm.slow ? 'to, the, of 같은 짧은 단어까지 길게 말했어요. 더 약하게 붙여 말해 보세요.' : '짧은 단어를 약하게 말해 강약이 있는 리듬에 가까워요.') + (r.rhythm.slow && r.rhythm.long.length ? ' 길었던 단어: ' + r.rhythm.long.join(', ') : '')));
  if (r.pace) { const [a, b] = speedText(r.pace, to), g = el('div', 'pace'), i = el('i'); i.style.left = Math.max(0, Math.min(100, (r.pace.r / to.r - .4) / 1.2 * 100)) + '%'; g.append(i); g.setAttribute('role', 'img'); g.setAttribute('aria-label', a);
    const e = el('div', 'ends'); e.append(el('span', '', '느림'), el('span', '', '알맞음'), el('span', '', '빠름'));
    sec('c-sp', '속도', el('strong', '', a), g, e, el('p', '', r.pace.few ? '구절이 짧아 속도는 참고만 하세요.' : b), el('p', 'fine', `내 속도는 초당 ${r.pace.r.toFixed(1)}음절(분당 약 ${r.pace.wpm}단어), ${to.std ? '영어 인터뷰 평균은' : '이 구간 원본은'} 초당 약 ${to.r.toFixed(1)}음절이에요.`)); }
  else sec('c-sp', '속도', el('p', '', '알아듣지 못한 단어가 많아 속도를 재지 않았어요.'));
  R.append(D); if (r.curve && $('curve')) drawCurve($('curve'), r.curve);
}
const hearWord = w => { const b = btn('link', YTP ? '원본 구절 듣기' : '듣기', () => { if (YTP) return hearChunk(); P.tok = {}; P.phase = 'idle'; sayFoot(); play([{ w: 'S', x: w }]); }); b.style.justifySelf = 'start'; return b; };
async function mineAfter(model) {
  const me = P, i = P.i, tok = P.tok = {}, ok = () => P === me && P.i === i && P.step === 1 && P.tok === tok; hush(); P.phase = 'play'; sayFoot(model ? YTP ? '원본을 먼저 들려드려요.' : '모범 음성을 먼저 들려드려요.' : '내 목소리예요.');
  if (model) { const a = await play([P.ch[i]]); if (!ok() || a === 'cut') return; sayFoot('이번에는 내 목소리예요. 높낮이와 끊은 곳을 견주어 보세요.'); }
  try { const au = new Audio(me.url), t = setInterval(() => { if (!ok()) au.pause(); }, 100), end = new Promise(z => { au.onended = au.onpause = au.onerror = z; }); try { await au.play(); await end; } finally { clearInterval(t); } } catch { if (ok()) { P.phase = 'idle'; sayFoot('녹음을 재생하지 못했어요. 다시 녹음해 주세요.'); } return; }
  if (ok()) { P.phase = 'idle'; sayFoot(); }
}
function drawCurve(svg, c) {
  const W = svg.clientWidth || 340, H = 150, h = 106, X = t => 6 + (t - c.a) / (c.z - c.a) * (W - 12), v = c.pts.filter(p => p.s != null).map(p => p.s), lo = Math.min(-4, ...v), hi = Math.max(4, ...v), Y = y => 8 + (hi - y) / (hi - lo) * (h - 16);
  const mk = (n, o, t) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in o) e.setAttribute(k, o[k]); if (t) e.textContent = t; svg.append(e); return e; }; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const path = f => { let d = '', on = false, pt = -1; for (const p of c.pts) { if (p.s == null || !f(p.t)) { on = false; continue; } d += (on && p.t - pt < .03 ? 'L' : 'M') + X(p.t).toFixed(1) + ' ' + Y(p.s).toFixed(1); on = true; pt = p.t; } return d; };
  mk('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), stroke: '#4b6d75', 'stroke-dasharray': '2 6' });
  for (const [f, k, w] of [[t => t <= c.cut + .011, '#a5dbe5', 4], [t => t >= c.cut, '#ff6d59', 6]]) mk('path', { d: path(f), fill: 'none', stroke: k, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const end = [0, 0]; for (const w of c.words) { const e = mk('text', {}, w.w), l = e.getComputedTextLength(), m = Math.max(l / 2 + 1, Math.min(W - l / 2 - 1, X(w.t))), k = m - l / 2 > end[0] + 5 ? 0 : m - l / 2 > end[1] + 5 ? 1 : -1; if (k < 0) { e.remove(); continue; } end[k] = m + l / 2; e.setAttribute('x', m); e.setAttribute('text-anchor', 'middle'); e.setAttribute('y', h + 16 + k * 20); }
}
function checkSummary() {
  const v = el('div'), done = P.ch.map((c, i) => ({ c, i, r: P.pr[i] })).filter(x => x.r), bad = done.filter(x => !good(x.r)), n = {}, b = {}; for (const { r } of done) for (const g in r.n) { n[g] = (n[g] || 0) + r.n[g]; b[g] = (b[g] || 0) + (r.bad[g] || 0); }
  v.append(el('h3', '', done.length ? '발음·억양·속도 결과' : '아직 체크한 구절이 없어요'), el('p', 'fine', `${P.ch.length}개 구절 중 ${done.length}개를 체크했어요.`), ...bars(Object.keys(n).map(g => ({ id: g, n: n[g], bad: b[g] }))));
  const sp = done.filter(x => x.r.pace && !x.r.pace.few).map(x => CHECK.speed(x.r.pace, aim(x.c))), tn = done.filter(x => x.r.tone);
  if (sp.length) v.append(el('p', '', `속도: 평균 ${Math.round(sp.reduce((a, x) => a + x.k, 0) / sp.length * 100)}%. ${sp.length}개 구절 중 알맞음 ${sp.filter(x => x.v === 'ok').length}, 느림 ${sp.filter(x => x.v === 'slow').length}, 빠름 ${sp.filter(x => x.v === 'fast').length}개예요.`));
  if (tn.length) v.append(el('p', '', `억양: ${tn.length}개 구절 중 ${tn.filter(x => x.r.tone.range < 3.5).length}개가 단조로웠어요.`));
  if (bad.length) v.append(el('h3', '', '다시 말해 볼 구절'), ...bad.map(x => { const q = btn('ln', null, () => { sayView(); toChunk(x.i); }), t = el('span'); t.lang = 'en'; paint(t, x.r.words); q.append(t, el('small', '', [...x.r.flags.map(f => `${f.w}: ${CHECK.GROUP[PRON.RULES[f.ids[0]].g]}`), ...x.r.stress.filter(s => s.bad).map(s => s.w + ': 강세')].join(', '))); return q; }));
  const box = el('div'); if (!YTP && bad.length) { const q = btn('btn line', 'Claude에게 코칭 받기', () => coach(null, box, q, bad)); q.style.marginTop = '18px'; v.append(q); } v.append(box);
  $('view').replaceChildren(v); $('view').scrollTop = 0; $('type').hidden = true; mic('mic', '다시 말하기', false); $('mic').onclick = () => { sayView(); toChunk(bad[0]?.i ?? 0); }; msg(bad.length ? '빨간 버튼을 누르면 고칠 구절부터 다시 말해요.' : '이제 소리에 겹쳐서 말해 볼 차례예요.');
  side($('cL'), '처음부터', () => { P.pr = {}; sayView(); toChunk(0); }); side($('cR'), '동시에 하기', () => go(2));
}
const bars = list => list.filter(x => x.n).sort((a, b) => b.bad / b.n - a.bad / a.n).map(x => { const d = el('div', 'gauge'), t = el('span'), i = el('i'); i.style.width = Math.round((x.n - x.bad) / x.n * 100) + '%'; t.append(i); d.append(el('b', '', CHECK.GROUP[x.id] || x.id), t, el('small', '', `${x.n}곳 중 ${x.n - x.bad}곳`)); return d; });

function summary() {
  if (mode === 'pron') return checkSummary(); const v = el('div'), done = P.ch.map((c, i) => ({ c, i, r: P.res[i] })).filter(x => x.r), weak = done.filter(x => x.r.score < PASS); if (done.length === P.ch.length) saveBest();
  v.append(el('h3', '', done.length ? `들린 단어 ${total()}%` : '아직 말한 구절이 없어요'), el('p', 'fine', `${P.ch.length}개 구절 중 ${done.length}개를 말했어요.`));
  if (weak.length) v.append(el('h3', '', '다시 말해 볼 구절'), ...weak.map(x => { const b = btn('ln', null, () => { sayView(); toChunk(x.i); hearChunk(); }), t = el('span'); t.lang = 'en'; paint(t, x.r.words); b.append(t, el('small', '', x.r.score + '점')); return b; }));
  const box = el('div'); if (!YTP && done.some(x => x.r.score < 100)) { const b = btn('btn line', 'Claude에게 코칭 받기', () => coach(done, box, b)); b.style.marginTop = '18px'; v.append(b); } v.append(box);
  $('view').replaceChildren(v); $('view').scrollTop = 0; $('type').hidden = true; mic('mic', '다시 말하기', false); $('mic').onclick = () => { sayView(); toChunk(weak[0]?.i ?? 0); }; msg(weak.length ? '빨간 버튼을 누르면 낮은 구절부터 다시 말해요.' : '이제 소리에 겹쳐서 말해 볼 차례예요.');
  side($('cL'), '처음부터', () => { P.res = {}; sayView(); toChunk(0); }); side($('cR'), '동시에 하기', () => go(2));
}
async function coach(done, box, b, pron) {
  if (!sample) return msg(NOAI); const me = P; b.disabled = true; b.textContent = '살펴보는 중이에요'; P.ctl = new AbortController(); const out = el('div', 'box');
  const list = pron ? [] : done.filter(x => x.r.score < 100).sort((a, c) => a.r.score - c.r.score).slice(0, 10);
  try {
    const facts = pron && `You are a pronunciation and shadowing coach for an adult Korean learner of English. An on-device acoustic analysis checked phrases the learner recorded. You did not hear the audio, and the analysis can be wrong, so never present a finding as certain.\n\n${pron.slice(0, 10).map((x, i) => `${i + 1}. ${x.c.x}\n   Findings: ${[...x.r.flags.map(f => `"${f.w}": ${f.ids.map(id => ({ END: 'extra vowel after the final consonant', CL: 'extra vowel inside the first consonant cluster' }[id] || id.replace('>', ' sounded like ') + ' (ARPAbet)')).join(', ')}`), ...x.r.stress.filter(s => s.bad).map(s => `"${s.w}": stress heard on syllable ${s.got + 1}, should be ${s.want + 1}`), ...(x.r.tone?.ok === false ? [`sentence ending went ${x.r.tone.dir}, more often it goes ${x.r.tone.want} (style, not an error)`] : []), ...(x.r.rhythm?.slow ? ['function words too long: ' + x.r.rhythm.long.join(', ')] : []), ...(x.r.pace && !x.r.pace.few && CHECK.speed(x.r.pace, aim(x.c)).v !== 'ok' ? [`speaking rate ${Math.round(CHECK.speed(x.r.pace, aim(x.c)).k * 100)}% of the reference (approximate)`] : [])].join('; ')}`).join('\n')}\n\nFind what matters most across these. Reply with only JSON, Korean text in 해요체, plain and concrete, no flattery:\n{"pattern":"가장 먼저 고칠 점 한두 문장","tips":[{"en":"short part of a phrase above, copied exactly","say":"입 모양, 혀 위치, 강세나 억양을 한국어로 구체적으로","why":"고치면 어떻게 다르게 들리는지 한 문장"}]}\n2 to 4 tips.`;
    const r = await sample.json(facts || `You are a pronunciation and shadowing coach for an adult Korean learner of English. The learner repeated phrases aloud and a speech recognizer wrote down what it heard. You did not hear the audio. A mismatch can be the learner's pronunciation, a skipped weak word, or a recognizer error, so describe likely causes, never certain ones. Do not comment on intonation or claim to have heard anything.\n\n${list.map((x, i) => `${i + 1}. Target: ${x.c.x}\n   Heard: ${x.r.heard}\n   Not matched: ${x.r.words.filter(w => w.s === 'miss' || w.s === 'near').map(w => w.w).join(', ')}`).join('\n')}\n\nLook for a pattern across the mismatches (weak function words, linking, word endings, specific sounds hard for Korean speakers). Reply with only JSON, Korean text in 해요체, plain and concrete, no flattery:\n{"pattern":"가장 두드러진 경향 한두 문장","tips":[{"en":"short part of a target phrase, copied exactly","say":"소리 내는 법: 연음, 약하게 말하는 단어, 강세 위치를 한국어로","why":"왜 그렇게 들렸을 수 있는지 한 문장"}]}\n2 to 4 tips.`, { signal: P.ctl.signal, cache: false });
    if (P !== me) return; out.append(el('p', '', str(r?.pattern)), ...arr(r?.tips).slice(0, 4).map(t => { const d = el('div', 'ex'), e = el('b', '', str(t?.en)); e.lang = 'en'; d.append(e, el('span', '', str(t?.say)), el('span', 'fine', str(t?.why)), btn('link', '듣기', () => play([{ w: 'S', x: str(t?.en) }]))); d.lastChild.style.justifySelf = 'start'; return d; }), el('p', 'fine', pron ? 'Claude는 소리를 직접 듣지 못하고, 앱의 분석 결과를 보고 조언해요.' : 'Claude는 소리를 직접 듣지 못하고, 인식된 글자를 보고 추정해요.')); b.remove(); box.replaceChildren(out);
  } catch (e) { if (P !== me || e?.code === 'cancelled') return; b.disabled = false; b.textContent = '다시 코칭 받기'; box.replaceChildren(el('p', '', ERR[e?.code] || '코칭을 가져오지 못했어요.')); }
}

/* ---------- 3 동시에 ---------- */
function simView() {
  const v = el('div'); v.append(el('p', '', '소리가 나오면 반 박자 뒤에서 멈추지 말고 겹쳐 말하세요. 이어폰을 꼭 껴 주세요. 스피커로 들으면 그 소리가 채점돼요.')); const L = el('div'); L.id = 'lines'; L.style.marginTop = '12px'; L.append(...drawLines()); v.append(L, settings(simView)); $('view').replaceChildren(v); simFoot();
}
function simFoot(m) {
  $('type').hidden = true; const on = P.phase === 'sim' || P.phase === 'open'; mic(on ? 'stop' : 'play', on ? '멈추기' : '동시에 말하기 시작', on, P.phase === 'wait'); $('mic').onclick = simTap;
  side($('cL'), '한 구절씩', () => go(1), on); side($('cR'), YTP ? '' : '내 말로', () => go(3), on);
  msg(m || (P.phase === 'sim' ? '겹쳐 말하세요. 놓쳐도 멈추지 마세요.' : P.phase === 'open' ? '마이크를 켜는 중이에요. 허용 창이 뜨면 허용을 눌러 주세요.' : P.phase === 'wait' ? '채점하는 중이에요.' : SR && !ear.srBad ? '이어폰을 끼고 버튼을 누르세요.' : '이 창에서는 채점 없이 소리만 들려드려요. 겹쳐 말해 보세요.'));
}
function simTap() {
  if (P.phase === 'open') { quiet(); P.phase = 'idle'; return simFoot(); } if (P.phase === 'sim') { P.cutShort = true; hush(); return; }
  const me = P, tok = P.tok = {}, ok = () => P === me && P.tok === tok; P.cutShort = false; hush(); const L = $('lines'); L.replaceChildren(...drawLines()); let ran = false;
  const run = async scored => {
    if (ran || !ok()) return; ran = true; P.phase = 'sim'; simFoot(); const r = await play(P.L, now); if (!ok()) return; now(-1);
    if (r === 'fail') { dropEar(); P.phase = 'idle'; return simFoot(nosound()); }
    const fin = () => { mark(P.c, p => { p.steps[2] = true; }); $('steps').children[2].dataset.ok = 1; };
    if (!scored) { P.phase = 'idle'; if (!P.cutShort) { fin(); countDay(); } return simFoot(P.cutShort ? '' : '끝까지 했어요. 막힌 곳이 있으면 한 번 더 해 보세요.'); }
    P.phase = 'wait'; simFoot(); if (!P.cutShort) await wait(1500); if (!ok()) return; const t = await unlisten(); if (!ok()) return; P.phase = 'idle';
    if (!t) return simFoot('들린 말이 없어요. 이 기기에서는 소리와 인식이 함께 안 될 수 있어요. 마이크를 확인하고 다시 해 보세요.');
    if (P.cutShort) return simFoot('중간에 멈춰서 채점하지 않았어요.');
    const a = LIB.align(P.L.map(l => l.x).join(' '), t, NAMES), out = []; let k = 0; for (const l of P.L) { const n = LIB.words(l.x).length; out.push(a.words.slice(k, k + n)); k += n; }
    L.replaceChildren(...drawLines(out)); fin(); countDay(); simFoot(`${a.need}단어 중 ${a.ok}단어(${a.score}%)가 들렸어요. ` + (a.score >= PASS ? '속도를 한 단계 올려 보세요.' : '속도를 늦추거나 밑줄 친 곳을 한 구절씩 연습해 보세요.'));
  };
  if (!SR || ear.srBad) return run(false);
  P.phase = 'open'; simFoot(); remember();
  listen({ on() { ls.set('resume', ''); run(true); }, text() {}, off(why) { if (!ok()) return; if (!ran) { if (why === 'no_mic' || why === 'upstream_error') { P.phase = 'idle'; return simFoot(WHY[why] || '음성 인식이 켜지지 않았어요. 다시 눌러 주세요.'); } P.phase = 'idle'; simFoot('마이크가 허용되지 않아 채점은 못 해요. 버튼을 다시 누르면 소리만 들려드려요.'); } } }, true);
}

/* ---------- 4 내 말로: Claude와 이야기 ---------- */
const exOf = c => c.ex.length ? c.ex : ko[c.id]?.ex || [];
const brief = c => `You are Robin, a warm, curious friend on a voice call with an adult Korean learner of English. Everything you write is spoken aloud, so write only plain spoken English: no lists, no markdown, no emoji. The learner has just shadowed this passage:\n"${linesOf(c).map(l => l.x).join(' ').slice(0, 2500)}"\n${exOf(c).length ? `Expressions they are practising: ${exOf(c).map(x => x[0]).join(' | ')}\n` : ''}Help them talk about THEIR OWN life on the same theme, not about the actor or the film. Each turn: at most 2 short sentences at CEFR B1, ending with one open question. Make the questions easy to answer with the practised expressions, but do not mention the expressions. If a question could touch something painful, keep it light and general. The learner's words come from speech recognition, so read past small errors. Do not correct them during the call.`;
function talkView() {
  const v = el('div'); v.id = 'talk'; v.append(el('p', '', '같은 주제로 Claude가 물어봐요. 핵심 표현을 넣어 내 이야기로 답해 보세요.')); if (exOf(P.c).length) { const d = el('div', 'box'); d.append(...exOf(P.c).map(([a, b]) => { const p = el('p'), e = el('b', '', a); e.lang = 'en'; p.append(e, ' ' + b); return p; })); v.append(d); }
  const L = el('div'); L.id = 'log'; L.setAttribute('aria-live', 'polite'); v.append(L); $('view').replaceChildren(v); P.turns.forEach(t => bubble(t)); talkFoot();
}
function bubble(t) { const p = el('p', t.me ? 'me' : 'ai', t.x); p.lang = 'en'; $('log').append(p); $('view').scrollTop = 1e6; return p; }
function talkFoot(m) {
  const p = P.phase, n = P.turns.filter(t => t.me).length, keys = !canHear(), begun = P.turns.length;
  $('type').hidden = !(begun && p === 'idle' && keys);
  mic(p === 'hear' || p === 'open' ? 'stop' : !begun ? 'play' : keys ? 'send' : 'mic', p === 'hear' ? '다 말했어요' : !begun ? '대화 시작' : keys ? '보내기' : '말하기', p === 'hear' || p === 'open', ['think', 'wait'].includes(p)); $('mic').onclick = talkTap;
  side($('cL'), begun ? '다시 듣기' : '', () => { const t = P.turns.findLast(x => !x.me); if (t) aiPlay(t.x); }, p !== 'idle'); side($('cR'), n ? '피드백 받기' : '', feedback, !['idle', 'play'].includes(p));
  msg(m || { think: 'Claude가 생각하는 중이에요.', play: 'Claude가 말하고 있어요. 버튼을 누르면 바로 답할 수 있어요.', open: '마이크를 켜는 중이에요.', hear: '듣고 있어요. 다 말했으면 버튼을 누르세요.', wait: '받아 적는 중이에요.', idle: !begun ? '버튼을 누르면 Claude가 먼저 말을 걸어요.' : n >= 3 ? '더 이야기하거나 피드백을 받아 보세요.' : keys ? '아래 칸에 키보드의 마이크로 말하거나 써 주세요.' : '버튼을 누르고 답해 보세요.' }[p] || '');
}
async function aiPlay(x) { const me = P, tok = P.tok = {}; P.phase = 'play'; talkFoot(); const r = await play([{ w: 'H', x }]); if (P !== me || P.tok !== tok) return; P.phase = 'idle'; talkFoot(r === 'fail' ? '소리가 나오지 않아 글로 보여드려요.' : ''); }
async function askAI() {
  if (!sample) return talkFoot(NOAI); const me = P, tok = P.tok = {}; P.phase = 'think'; talkFoot(); P.ctl = new AbortController();
  const m = [{ role: 'user', content: brief(P.c) + '\n\nThe call connects. Say hi in a few words and ask the first question.' }, ...P.turns.map(t => ({ role: t.me ? 'user' : 'assistant', content: t.x }))];
  try { const { text } = await sample(m, { cache: false, signal: P.ctl.signal }); if (P !== me || P.tok !== tok) return; const x = text.replace(/[*_#]/g, '').trim() || 'Sorry, could you say that again?'; P.turns.push({ x }); bubble({ x }); aiPlay(x); }
  catch (e) { if (P !== me || P.tok !== tok) return; P.phase = 'idle'; P.retry = true; talkFoot(ERR[e?.code] || '연결이 끊겼어요. 버튼을 다시 눌러 주세요.'); }
}
function talkTap() {
  if (P.phase === 'hear') return endTalk(); if (P.phase === 'open') { dropEar(); P.phase = 'idle'; return talkFoot(); }
  if (!P.turns.length || P.retry) { P.retry = false; return askAI(); }
  if (!canHear()) { const t = $('type').value.trim(); if (t) { $('type').value = ''; mine(t); } return; }
  hush(); const me = P, tok = P.tok = {}; P.phase = 'open'; talkFoot(); remember(); let b = null; const cur = () => P === me && P.tok === tok; P.draft = () => b?.remove();
  listen({ on() { ls.set('resume', ''); if (cur()) { P.phase = 'hear'; talkFoot(); } }, text() { if (!cur()) return; b ||= bubble({ me: 1, x: '' }); b.textContent = heard(); $('view').scrollTop = 1e6; }, off(why) { if (!cur()) return; const t = heard(); b?.remove(); if (t) return mine(t); if (why === 'not_granted' || why === 'unavailable') { ear.dict = null; if (!SR || ear.srBad) ear.dead = true; } P.phase = 'idle'; talkFoot(WHY[why] || '음성 인식이 멈췄어요. 버튼을 다시 눌러 주세요.'); } });
}
async function endTalk() { const me = P; P.phase = 'wait'; talkFoot(); const t = await unlisten(); if (P !== me || P.step !== 3 || P.phase !== 'wait') return; P.draft?.(); if (!t) { P.phase = 'idle'; return talkFoot('들린 말이 없어요. 다시 눌러 말해 주세요.'); } mine(t); }
function mine(x) { P.turns.push({ me: 1, x }); bubble({ me: 1, x }); countDay(); askAI(); }
async function feedback() {
  if (!sample) return talkFoot(NOAI); hush(); const me = P, tok = P.tok = {}; P.phase = 'think'; talkFoot('피드백을 만드는 중이에요.'); P.ctl = new AbortController(); const said = P.turns.filter(t => t.me).map(t => t.x).join(' ');
  try {
    const r = await sample.json(`You are an English teacher giving feedback to an adult Korean learner after a short voice chat. Korean text in 해요체, plain and concrete, no flattery. LEARNER lines come from speech recognition: ignore punctuation, capitals, fillers and words that look misheard, and never comment on pronunciation.\nExpressions they were practising: ${exOf(P.c).map(x => x[0]).join(' | ') || 'none'}\n\n${P.turns.map(t => (t.me ? 'LEARNER: ' : 'PARTNER: ') + t.x).join('\n')}\n\nReply with only JSON:\n{"summary":"한두 문장 총평","used":["practised expressions the learner really used"],"fixes":[{"said":"exact continuous words from a LEARNER line","better":"corrected natural sentence","why":"고친 이유 한 문장"}],"story":"the learner's own answers rewritten as one natural spoken monologue in English, first person, 3 to 5 short sentences, using one or two of the practised expressions where they fit, adding no facts the learner did not say"}\nfixes: at most 4, only real errors or clearly unnatural wording; empty array if none.`, { cache: false, signal: P.ctl.signal });
    if (P !== me || P.tok !== tok) return; P.phase = 'idle'; mark(P.c, p => { p.steps[3] = true; }); $('steps').children[3].dataset.ok = 1;
    const n = s => str(s).toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(), own = n(said), d = el('div', 'box'), fx = arr(r?.fixes).filter(f => f?.better && n(f.said) && own.includes(n(f.said))).slice(0, 4), us = arr(r?.used).map(str).filter(Boolean);
    d.append(el('p', '', str(r?.summary))); if (us.length) d.append(el('p', '', '써 본 표현: ' + us.join(', ')));
    for (const f of fx) { const x = el('div', 'ex fix'); x.append(el('q', '', str(f.said)), el('strong', '', str(f.better)), el('span', '', str(f.why))); d.append(x); }
    const story = str(r?.story).trim(); if (story) { const t = el('p', '', story); t.lang = 'en'; t.style.fontSize = '18px'; d.append(el('h3', '', '자연스럽게 다듬은 내 이야기'), t, btn('btn', '이 글로 쉐도잉하기', () => { const o = addScript('내 이야기, ' + me.c.title.slice(0, 30), story); if (o) { quiet(); open(o.id + '-0', 1); } })); d.lastChild.style.marginTop = '12px'; }
    $('log').append(d); d.scrollIntoView({ block: 'start' }); talkFoot('다듬은 이야기로 다시 쉐도잉하면 내 표현이 돼요.');
  } catch (e) { if (P !== me || P.tok !== tok) return; P.phase = 'idle'; talkFoot(ERR[e?.code] || '피드백을 만들지 못했어요. 다시 눌러 주세요.'); }
}

/* ---------- 키보드, 시작 ---------- */
document.addEventListener('click', e => { if (e.detail > 0 && P) e.target.closest('button')?.blur(); });
for (const type of ['keydown', 'keyup']) document.addEventListener(type, e => { const a = document.activeElement; if (e.code !== 'Space' || !P || e.ctrlKey || e.metaKey || e.altKey || (a && a !== $('mic') && /^(BUTTON|INPUT|TEXTAREA|SELECT|A)$/.test(a.tagName))) return; e.preventDefault(); if (type === 'keydown' && !e.repeat && !$('mic').disabled) $('mic').click(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && P && ['play', 'sim'].includes(P.phase) && P.step !== 3) { quiet(); P.phase = 'idle'; go(P.step); } });
if (YTP) { restore(); // 같은 페이지를 여러 탭에 열어도 서로의 기록과 영상을 지우지 않게, 다른 탭이 저장하면 다시 읽습니다
  const again = () => { restore(); if (!P) drawHome(); }; addEventListener('storage', e => { if (e.key === 'state') again(); }); addEventListener('pageshow', e => { if (e.persisted) again(); });
  $('steps').lastElementChild.hidden = true; }
function setUp() { // 웹페이지에만 있는 유튜브 영상 추가 칸
  if (!YTP) return; const b = $('grab'); b.href = 'javascript:' + encodeURIComponent(`(${grab})(${JSON.stringify(location.origin + location.pathname)})`); b.onclick = e => { e.preventDefault(); $('addM').textContent = '누르지 말고 북마크바로 끌어다 놓으세요. 그다음 유튜브 영상 화면에서 눌러요.'; }; $('setup').open = !ls.get('sent');
  if (!PC && matchMedia('(pointer:coarse)').matches) { $('phone').hidden = false; $('steps3').hidden = $('setup').hidden = $('addBox').hidden = true; $('paste').open = true; } // 휴대폰에는 북마크바가 없습니다
  $('addGo').onclick = () => { const v = LIB.video($('addU').value.trim()), o = own.find(x => x.v === v); if (!v) { $('addM').textContent = '유튜브 주소를 확인해 주세요.'; return; }
    if (o) { openParts.add(o.id); drawHome(); $('addM').textContent = '이미 추가한 영상이에요. 아래에서 구간을 고르세요.'; $('addU').value = ''; return; }
    window.open('https://www.youtube.com/watch?v=' + v, '_blank', 'noopener'); $('addM').textContent = '새로 열린 유튜브 화면에서 북마크바의 "쉐도잉으로 보내기"를 누르세요.'; $('addU').value = ''; };
  $('addU').onkeydown = e => { if (e.key === 'Enter') $('addGo').click(); };
}
setUp(); const sent = YTP && receive(); drawHome(); if (sent) open(sent); if (YTP) addEventListener('hashchange', () => { const id = receive(); if (id) { if (P) $('back').click(); open(id); } });
try { const r = JSON.parse(ls.get('resume') || 'null'); ls.set('resume', ''); if (r && Date.now() - r.at < 120000 && find(r.id)) { open(r.id, r.step, r.step === 1 ? r.t : undefined); msg('페이지가 다시 열렸어요. 버튼을 한 번 더 누르면 시작해요.'); } } catch {}

const use = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
use('sample').then(s => { sample = s; });
use('tts').then(t => { tts = t; t?.onLine?.(({ line }) => onLine?.(line)); });
use('dictation').then(d => { if (d) useDict(d); if (P?.phase === 'idle') { if (P.step === 1 && $('cap')) sayFoot(); else if (P.step === 3) talkFoot(); } });
Promise.all([use('db'), use('user')]).then(async ([d, user]) => {
  const id = await user?.id?.(); if (YTP) return; if (!d || !id) { warn('이 화면에서는 연습 기록이 저장되지 않아요. claude.ai에 로그인한 브라우저에서 열어 주세요.'); return; }
  db = d; uid = id; const slow = setTimeout(() => warn('지난 기록을 불러오는 데 시간이 걸리고 있어요. 연습은 바로 할 수 있어요.'), 10000);
  try {
    const got = await Promise.all(['clips', 'days', 'ko', 'scripts', 'sound'].map(n => listOf(n).limit(500).get())), [A, B, C, S, D] = got.map(s => s.docs.map(x => JSON.parse(JSON.stringify(x.data()))));
    clearTimeout(slow); warn(''); loaded = true;
    for (const p of A) { if (prog[p.id]) { prog[p.id] = mergeProg(prog[p.id], p); put('clips', p.id, prog[p.id]); } else prog[p.id] = p; }
    for (const x of B) { if (days[x.id]) { days[x.id].n += x.n; put('days', x.id, days[x.id]); } else days[x.id] = x; }
    for (const x of D) { const y = snd[x.id]; if (y) { y.n += x.n; y.bad += x.bad; y.ex = [...y.ex, ...x.ex].slice(0, 5); put('sound', x.id, y); } else snd[x.id] = x; }
    for (const [list, mem, old] of [['sound', snd, D], ['clips', prog, A], ['days', days, B], ['ko', ko, C]]) for (const k in mem) if (!old.some(x => x.id === k)) put(list, k, mem[k]);
    for (const x of C) ko[x.id] ||= x; for (const o of own) put('scripts', o.id, o); own = [...own, ...S.filter(o => !own.some(y => y.id === o.id))].sort((a, b) => b.at - a.at);
    if (!P) drawHome(); else if (P.step === 0 && P.phase === 'idle') listenView();
  } catch { clearTimeout(slow); warn('지난 기록을 불러오지 못했어요. 이번 연습은 저장되지 않으니 페이지를 새로 열어 주세요.'); }
});
}
