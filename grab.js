// 유튜브 영상 화면에서 누르는 북마크. 화면에 보이는 '스크립트'를 읽어 연습 페이지로 넘깁니다.
// 북마크 안에 통째로 들어가므로 다른 파일을 쓰지 않습니다.
async function grab(page) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), all = s => [...document.querySelectorAll(s)];
  const v = (location.href.match(/youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/)([\w-]{11})/) || [])[1];
  if (!v) return alert('유튜브 영상 화면에서 눌러 주세요.');
  if (/\/shorts\//.test(location.href)) { alert('쇼츠는 일반 영상 화면으로 바꿔 열게요. 열린 화면에서 북마크를 한 번 더 눌러 주세요.'); location.href = 'https://www.youtube.com/watch?v=' + v; return; }
  const read = () => all('transcript-segment-view-model, ytd-transcript-segment-renderer').filter(s => s.offsetParent).map(s => {
    const t = (s.textContent.match(/\d+(?::\d\d)+/) || [])[0], x = s.querySelector('.segment-text') || s.querySelector('span');
    return t && x && x.textContent.trim() ? t + ' ' + x.textContent.replace(/\s+/g, ' ').trim() : '';
  }).filter(Boolean);
  let L = read();
  if (!L.length) {
    let b; for (let i = 0; i < 10 && !(b = document.querySelector('ytd-video-description-transcript-section-renderer button')); i++) await wait(300);
    if (!b) return alert('이 영상에는 스크립트가 없어서 문장을 나눌 수 없어요. 자막이 있는 다른 영상을 골라 주세요.');
    b.click(); for (let i = 0; i < 40 && !L.length; i++) { await wait(250); L = read(); }
    for (let n = 0; n !== L.length;) { n = L.length; await wait(400); L = read(); }
  }
  if (!L.length) return alert('스크립트를 읽지 못했어요. 설명란의 "스크립트 표시"를 눌러 글이 보이게 한 다음 다시 눌러 주세요.');
  const h = document.querySelector('ytd-watch-metadata h1'), title = (h ? h.innerText : document.title.replace(/^\(\d+\) | - YouTube$/g, '')).trim().slice(0, 80);
  const o = btoa(Array.from(new TextEncoder().encode(JSON.stringify({ v, title, x: L.join('\n') })), c => String.fromCharCode(c)).join(''));
  location.href = page + '#y=' + o.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
