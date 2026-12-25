// 빌드 결과 확인: node check.mjs  (내부 링크, 제목 중복, 필수 버튼 4종)
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, existsSync} from 'node:fs';
const files = readdirSync('dist', {recursive: true}).map(f => String(f).replaceAll('\\', '/')).filter(f => f.endsWith('.html'));
const titles = new Map();
for (const f of files) {
  const h = readFileSync('dist/' + f, 'utf8');
  for (const [, href] of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {const p = 'dist' + decodeURI(href); assert.ok(existsSync(p.endsWith('/') ? p + 'index.html' : p), `${f}: 없는 링크 ${href}`);}
  const t = h.match(/<title>(.*?)<\/title>/)[1]; assert.ok(!titles.has(t), `제목 중복: ${t}`); titles.set(t, f);
  assert.ok(!/undefined|\[object|NaN/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), `${f}: 잘못된 글자`);
  assert.ok(/pill pill-talk/.test(h) && /pill pill-vote/.test(h), `${f}: 상단 버튼 없음`);
  assert.equal((h.match(/<h1/g) || []).length, 1, `${f}: h1 개수`);
}
const home = readFileSync('dist/index.html', 'utf8');
for (const c of ['class="pair"', 'class="long"', 'class="band"', 'big-ink']) assert.ok(home.includes(c), `첫 화면에 ${c} 없음`);
console.log(`${files.length}쪽 확인 통과`);
