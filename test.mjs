import assert from 'node:assert/strict';
import {chosung, matches, nextAir, left} from './static/core.js';
import {SINGERS} from './singers.mjs';
import {parse} from './schedule.mjs';
const kst = s => Date.parse(s + '+09:00');
assert.equal(chosung('박지후'), 'ㅂㅈㅎ');
assert.ok(matches('ㅂㅈ', '박지후') && matches('지후', '박지후') && matches('배우', '문종원', '배우') && !matches('ㄱ', '박지후'));
assert.equal(left(nextAir(kst('2026-12-25T10:00:00')).ms), '6일 12:00:00');
assert.equal(left(nextAir(kst('2026-12-31T21:59:59')).ms), '00:00:01');
assert.ok(nextAir(kst('2026-12-31T22:00:00')).live && nextAir(kst('2027-01-01T00:29:59')).live && !nextAir(kst('2027-01-01T00:30:00')).live);
assert.equal(SINGERS.length, 87);
assert.equal(SINGERS.filter(s => s.pro).length, 29);
assert.equal(new Set(SINGERS.map(s => s.slug)).size, 87, '주소가 겹치는 참가자');
assert.ok(SINGERS.every(s => !/[\s&?#%/]/.test(s.slug)), '주소에 못 쓰는 글자');
const li = (t, a, b, re = '') => `<li> <input id="stime" value="${a}"> <input id="etime" value="${b}"> <a class="title" href="#">${t}</a> ${re && '<span class="badge rebroad">재방</span>'}</li>`;
assert.deepEqual(parse(li('뉴스(1회)', '2100', '2200') + li('미스터트롯4 1부(3회)', '2200', '2350') + li('미스터트롯4 2부(3회)', '2350', '0030', 1) + li('미스터트롯4(2회)', '0100', '0200', 1)),
  [{ep: 3, start: '2200', end: '0030', rerun: false}, {ep: 2, start: '0100', end: '0200', rerun: true}], '편성표 읽기');
console.log('검사 통과');
