import {matches, nextAir, left} from './core.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {get: k => {try {return localStorage.getItem(k);} catch {return null;}}, set: (k, v) => {try {v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);} catch {}}};

// 글자 크기
const setFont = v => {document.documentElement.dataset.font = v; $$('[data-font]', $('footer')).forEach(b => b.setAttribute('aria-pressed', b.dataset.font === v));};
setFont(store.get('font') || '1');
$('.font').addEventListener('click', e => {const v = e.target.dataset.font; if (v) {store.set('font', v); setFont(v);}});

// 다음 방송까지
const air = $('[data-air]');
if (air) {
  const tick = () => {const n = nextAir(Date.now()); $('span', air).textContent = n.live ? '지금은' : '다음 방송까지'; $('b', air).textContent = n.live ? '방송 시간이에요' : left(n.ms);};
  tick(); setInterval(tick, 1000);
}

// 내 가수
const mine = (() => {try {return JSON.parse(store.get('mine'));} catch {return null;}})();
const slot = $('[data-mine]');
if (slot && mine?.name && /^\/singers\/[^/]+\/$/.test(mine.href)) {
  slot.href = mine.href; $('b', slot).textContent = mine.name; slot.classList.toggle('long', mine.name.length > 4);
}
const save = $('[data-save]');
if (save) {
  let on = mine?.href === save.dataset.href;
  const paint = () => {save.textContent = on ? '내 가수로 정했어요 (누르면 취소)' : '내 가수로 정하기'; save.setAttribute('aria-pressed', on);};
  paint();
  save.addEventListener('click', () => {on = !on; store.set('mine', on ? JSON.stringify({name: save.dataset.save, href: save.dataset.href}) : null); paint();});
}

// 재방송 시간표: 끝난 방송은 숨기고, 남은 것 가운데 맨 앞을 표시
const tv = $('[data-tv]');
if (tv) {
  const run = () => {
    const rows = $$('li', tv); rows.forEach(li => {li.hidden = +li.dataset.end <= Date.now(); li.classList.remove('soon');});
    $$('section', tv).forEach(s => s.hidden = !$('li:not([hidden])', s));
    const next = rows.find(li => !li.hidden); next?.classList.add('soon'); $('[data-tv-none]').hidden = !!next;
  };
  run(); setInterval(run, 60000);
}

// 참가자 찾기
const list = $('#list');
if (list) {
  const q = $('#q'), chips = $$('[data-team]'); let team = '';
  q.value = new URLSearchParams(location.search).get('q') || '';
  const run = () => {
    let n = 0;
    for (const li of list.children) {const ok = (!team || li.dataset.pro === team) && matches(q.value, li.dataset.name, li.dataset.job); li.hidden = !ok; n += ok;}
    $('#count').textContent = `${n}팀`; $('#none').hidden = n > 0;
  };
  q.addEventListener('input', run);
  $('#find').addEventListener('submit', e => {e.preventDefault(); q.blur();});
  chips.forEach(c => c.addEventListener('click', () => {team = c.dataset.team; chips.forEach(x => x.setAttribute('aria-pressed', x === c)); run();}));
  run();
}

// 투표·카톡 버튼
const sheet = $('#sheet');
const open = when => {$$('[data-when]', sheet).forEach(d => d.hidden = d.dataset.when !== when); if (!sheet.open) sheet.showModal();};
const track = (name, data) => window.gtag?.('event', name, data);
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a) return;
  if ('vote' in a.dataset) {track('vote_click', {page: location.pathname}); if (!store.get('kakao')) setTimeout(() => open('vote'), 350);}
  if ('kakao' in a.dataset) {track('kakao_click', {page: location.pathname}); store.set('kakao', '1'); if (sheet.open) sheet.close();}
  if ('kakaoSoon' in a.dataset) {e.preventDefault(); open('soon');}
});
sheet.addEventListener('click', e => {if (e.target === sheet) sheet.close();});

// 휴대폰: 상단 버튼이 화면에서 사라지면 아래쪽 버튼을 보여 줌
const dock = $('.dock');
new IntersectionObserver(([x]) => {const on = !x.isIntersecting; dock.classList.toggle('on', on); dock.setAttribute('aria-hidden', !on); $$('a', dock).forEach(a => a.tabIndex = on ? 0 : -1);}).observe($('.top'));
