// 유튜브 공식 플레이어(IFrame API)로 원본 소리를 구간만 재생합니다. 플레이어는 가리지 않고 늘 화면에 보이게 둡니다.
window.YTP = (() => {
  let p = null, cur = '', vid = '', run = 0, api = null; const wait = ms => new Promise(r => setTimeout(r, ms));
  const getApi = () => api ||= new Promise((ok, no) => { window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; no({ code: 'net' }); }; document.head.append(s); });
  async function load(v) {
    vid = v; await getApi(); if (vid !== v) return;
    if (p) { await p.ok; const fresh = cur !== v; if (cur !== v && vid === v) { cur = v; p.err = 0; p.cueVideoById(v); }
      for (let i = 0; i < 160 && vid === v && !p.err && p.getVideoData()?.video_id !== v; i++) await wait(50); // 새 영상이 준비되기 전의 재생 명령은 유튜브가 버립니다
      for (let i = 0; i < 40 && fresh && vid === v && !p.err && p.getPlayerState() !== 5; i++) await wait(50); return; } // 준비되기 전에 다시 불려도 플레이어는 하나만
    const o = document.getElementById('yt-box'); o.replaceChildren(document.createElement('div'));
    p = new YT.Player(o.firstChild, { videoId: v, width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, controls: 1 }, events: { onReady: () => done(), onError: e => { p.err = e.data; } } });
    cur = v; let done; p.ok = new Promise(r => { done = r; }); await p.ok;
  }
  // segs: [{from, to}]. 결과: ok 끝까지, cut 멈춤, tap 재생이 시작되지 않음, block 퍼가기 금지·삭제
  async function play(v, segs, rate, at) {
    const me = ++run, live = () => me === run; try { await Promise.race([load(v), wait(15000).then(() => { throw 0; })]); } catch { return live() ? 'net' : 'cut'; } if (!live()) return 'cut'; if (p.err) return 'block';
    p.setPlaybackRate(rate);
    for (let i = 0; i < segs.length; i++) {
      const { from, to } = segs[i], now = p.getCurrentTime();
      if (!i || from - now > 1.5 || now - from > 2.5) { p.seekTo(Math.max(0, from), true); await wait(120); } p.playVideo(); at?.(i);
      let idle = 0, seen = false, last = Date.now();
      for (;;) {
        await wait(50); if (!live()) return 'cut'; if (p.err) return 'block'; const st = p.getPlayerState(), t = p.getCurrentTime(), d = Date.now() - last; last += d;
        if (st === 1) { idle = 0; if (t >= from - 1 && t < to) seen = true; if (seen && t >= to) break; }
        else if (st === 0 && seen) break; else if (st === 2 && seen) { stop(); return 'cut'; } // 플레이어에서 직접 멈춤
        else if (st !== 3 && (idle += d) > 5000) { stop(); return 'tap'; }
      }
    }
    if (live()) { run++; p.pauseVideo(); } return 'ok';
  }
  function stop() { run++; try { p?.pauseVideo?.(); } catch {} }
  return { load, play, stop };
})();
