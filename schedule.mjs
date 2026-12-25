// TV CHOSUN 공식 편성표에서 미스터트롯4 방송 시간을 읽어 schedule.json에 저장: node schedule.mjs (실패하면 예전 파일을 그대로 둠)
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const CHANNELS = {'': 'TV CHOSUN', tvchosun2: 'TV CHOSUN2', tvchosun3: 'TV CHOSUN3'};

// 편성표 한 쪽 → [{ep, start, end, rerun}]  이어지는 1부·2부·3부는 하나로 합침
export function parse(html) {
  const out = [];
  for (const li of html.split(/<li>/).slice(1)) {
    const title = li.match(/<a class="title"[^>]*>([^<]*)<\/a>/)?.[1].trim() ?? '', time = k => li.match(new RegExp(`id="${k}" value="(\\d{4})"`))?.[1];
    const ep = title.match(/^미스터트롯4(?:\s*\d부)?\s*\((\d+)회\)$/)?.[1], start = time('stime'), end = time('etime');
    if (!ep || !start || !end) continue;
    const rerun = /class="badge rebroad"/.test(li), last = out.at(-1);
    if (last && last.ep === +ep && last.end === start) last.end = end;
    else out.push({ep: +ep, start, end, rerun});
  }
  return out;
}

async function main() {
  const kst = n => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10), rows = [];
  await Promise.all(Object.entries(CHANNELS).flatMap(([ch, name]) => [0, 1, 2, 3, 4, 5, 6, 7].map(async n => {
    const date = kst(n), r = await fetch(`https://broadcast.tvchosun.com/onair/schedule/today.cstv?date=${date.replaceAll('-', '')}&ch=${ch}`, {signal: AbortSignal.timeout(20000)});
    const html = await r.text();
    if (!r.ok || !html.includes('schedule-list')) throw Error(`편성표를 읽지 못함: ${name} ${date} (${r.status})`);
    rows.push(...parse(html).map(x => ({date, ch: name, ...x})));
  })));
  rows.sort((a, b) => (a.date + a.start + a.ch).localeCompare(b.date + b.start + b.ch));
  writeFileSync('schedule.json', JSON.stringify({checked: kst(0), rows}, null, 1) + '\n');
  console.log(`${kst(0)} 편성 ${rows.length}건`);
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
