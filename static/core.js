// 화면과 상관없는 계산만 (test.mjs가 검사)
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
export const chosung = s => [...s].map(c => {const i = c.charCodeAt(0) - 0xAC00; return i >= 0 && i < 11172 ? CHO[Math.floor(i / 588)] : c;}).join('');
// 이름·직업에 검색어가 들어 있거나, 초성만 쳤으면 이름 초성과 맞춤
export const matches = (q, name, job = '') => {
  q = q.replace(/\s/g, '');
  return !q || name.includes(q) || job.replace(/\s/g, '').includes(q) || (/^[ㄱ-ㅎ]+$/.test(q) && chosung(name).includes(q));
};
// 매주 목요일 밤 10시(한국) = 13:00 UTC. 기준은 첫 방송일이라 보는 사람의 시간대와 상관없음
const FIRST = Date.UTC(2026, 11, 17, 13), WEEK = 6048e5;
export const LIVE_MS = 150 * 6e4;
export const nextAir = now => {
  const past = ((now - FIRST) % WEEK + WEEK) % WEEK;
  return now >= FIRST && past < LIVE_MS ? {live: true, ms: 0} : {live: false, ms: WEEK - past};
};
export const left = ms => {
  const s = Math.floor(ms / 1000), p = n => String(n).padStart(2, '0'), d = Math.floor(s / 86400);
  return `${d ? d + '일 ' : ''}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
};
