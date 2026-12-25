// 트롯응원석 정적 사이트: node build.mjs → dist/   (참가자는 singers.mjs, 화면 동작은 static/app.js)
import {readFileSync, mkdirSync, writeFileSync, rmSync, cpSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {SINGERS} from './singers.mjs';
execFileSync(process.execPath, ['test.mjs'], {stdio: 'inherit'});

const TV = 'https://broadcast.tvchosun.com/broadcast/program/2/C202600121';
const SITE = {
  name: '트롯응원석', origin: 'https://trot.guidejung.com',
  // 카카오톡 채널 홈 주소. 예: 'https://pf.kakao.com/_abcde'  비어 있으면 채널 버튼은 '준비 중' 안내와 방송 알림을 보여 줌
  kakao: 'https://pf.kakao.com/_UwxdkX',
  // 투표 상태: 'before'(열리기 전) | 'open'(진행 중) | 'closed'(끝남). open이면 voteUrl에 공식 투표 주소를 넣음
  vote: 'before', voteUrl: '',
  checked: '2026-12-25',   // 공식 정보를 확인한 날
  contact: 'https://life.guidejung.com/contact/',
  adsense: 'ca-pub-3087515825675332', ga: '', verify: {'google-site-verification': '', 'naver-site-verification': '04f3defcb8f61c6d4a7687f689d6c69dc88265dc', 'msvalidate.01': '94FB5F5FCBAB10DABDC0256A035F8369'},
  daumPin: '#DaumWebMasterTool:40814248f5af40bf0d3ab4e30be3eeab63ecce4880b7f6bc6ba302728c40542e:eTPF54DGjhfRYhIYZmI2MQ==',   // robots.txt 마지막 줄
};
if (!['before', 'open', 'closed'].includes(SITE.vote)) throw Error('SITE.vote 값이 틀렸습니다');
if (SITE.vote === 'open' && !SITE.voteUrl) throw Error("vote를 'open'으로 바꾸면 voteUrl에 공식 투표 주소가 필요합니다");
if (SITE.kakao && !/^https:\/\/pf\.kakao\.com\/_\w+$/.test(SITE.kakao)) throw Error("kakao는 'https://pf.kakao.com/_abcde' 형식이어야 합니다");

const OFFICIAL = SITE.vote === 'open' ? SITE.voteUrl : `${TV}.cstv`;
const day = (([y, m, d]) => `${y}년 ${+m}월 ${+d}일`)(SITE.checked.split('-'));
const STATE = {
  before: {tag: '투표 열리기 전', line: '아직 투표가 열리지 않았어요. 열리면 아래 버튼이 투표 화면으로 바로 이어져요.'},
  open: {tag: '투표 진행 중', line: '지금 투표할 수 있어요. 아래 버튼을 누르면 공식 투표 화면이 열려요.'},
  closed: {tag: '투표 끝남', line: '미스터트롯4 투표가 끝났어요. 결과는 공식 페이지에서 볼 수 있어요.'},
}[SITE.vote];

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const url = p => SITE.origin + encodeURI(p);
const strip = h => h.replace(/<[^>]+>/g, '');
const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

// ---------- 아이콘·버튼 ----------
const svg = (d, box = 24) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">${d}</svg>`;
const STAMP = svg('<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M10.2 6.4v11.2M10.2 10.6l4.6 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>');  // 기표 도장
const TALK = svg('<path d="M12 4C6.9 4 2.8 7.2 2.8 11.2c0 2.6 1.7 4.8 4.300 6.100L6.200 21l4.200-2.800c.5.1 1 .1 1.600.1 5.100 0 9.200-3.200 9.200-7.100S17.100 4 12 4z" fill="currentColor"/>');
const ARROW = svg('<path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
const voteA = `href="${OFFICIAL}" target="_blank" rel="noopener" data-vote`;
const talkA = SITE.kakao ? `href="${SITE.kakao}/friend" target="_blank" rel="noopener" data-kakao` : 'href="/alarm/" data-kakao-soon';
const big = (kind, attrs, icon, title, sub) => `<a class="big big-${kind}" ${attrs}><span class="big-ic">${icon}</span><span class="big-tx"><b>${title}</b><small>${sub}</small></span><span class="big-ar">${ARROW}</span></a>`;
const bigVote = big('vote', voteA, STAMP, '미스터트롯4 <span>투표하러 가기</span>', 'TV CHOSUN 공식 페이지 열기');
const bigTalk = (kind = 'talk') => big(kind, talkA, TALK, '카카오톡 채널 추가', '투표 시작, 문자투표 알림 받기');
const pair = `<div class="pair">${bigVote}${bigTalk()}</div>`;
const longVote = `<div class="long">${bigVote}</div>`;
const talkBand = `<section class="band"><div class="wrap"><h2>투표 시작, <u>카톡으로 먼저</u> 알려드려요</h2><p>온라인 투표가 열리는 날, 문자투표 하는 날, 결과 소식까지 무료</p>${bigTalk('ink')}</div></section>`;

// ---------- 플래카드 ----------
const path = s => `/singers/${s.slug}/`;
const size = n => n.length <= 3 ? '' : n.length <= 5 ? ' mid' : ' small';
const board = (s, tag = 'a') => `<${tag} class="pk ${s.pro ? 'pro' : 'new'}${size(s.name)}"${tag === 'a' ? ` href="${encodeURI(path(s))}"` : ''}><b>${esc(s.name).replace('&amp;', '<br>')}</b></${tag}>`;
const card = s => `<li data-name="${esc(s.name)}" data-job="${esc(s.job)}" data-pro="${+s.pro}">${board(s)}<p>${esc(s.job)}</p></li>`;
const team = s => s.pro ? '현역' : '비현역';
const EPISODES = {1: 33445, 2: 34420};
for (const s of SINGERS) for (const [ep] of s.stages) if (!EPISODES[ep]) throw Error(`${s.name}: ${ep}회 번호가 EPISODES에 없습니다`);

// ---------- 공통 틀 ----------
const NAV = [['/vote/', '투표하기'], ['/singers/', '참가자 87팀'], ['/guide/', '투표방법'], ['/rerun/', '재방송'], ['/text-vote/', '문자투표'], ['/misstrot4/', '미스트롯4'], ['/faq/', '자주 묻는 질문']];
const live = new URL(SITE.origin).host;
const ads = `<script>/* 공개 주소에서만, 사람이 연 화면에만 광고를 부름 (cal과 같은 기준) */(function(){if(location.hostname!=='${live}'||navigator.webdriver||/HeadlessChrome|Lighthouse|PhantomJS|Puppeteer|Playwright|Selenium|bot\\b|crawl|spider|slurp/i.test(navigator.userAgent))return;var c=/(?:^|; )gj_cc=([A-Z0-9]{2})/.exec(document.cookie);if(c&&c[1]!=='KR'&&c[1]!=='XX')return;var d=0,ok=!!document.referrer;function go(){if(d||!ok)return;d=1;var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${SITE.adsense}';document.head.appendChild(s);}if(!ok){var ev=['wheel','touchmove','pointermove','pointerdown','touchstart','keydown'],u=function(e){if(!e.isTrusted)return;ok=1;ev.forEach(function(n){removeEventListener(n,u,true);});go();};ev.forEach(function(n){addEventListener(n,u,{capture:true,passive:true});});}go();})()</script>`;
const ga = SITE.ga ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${SITE.ga}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${SITE.ga}');</script>` : '';
const meta = Object.entries(SITE.verify).filter(([, v]) => v).map(([k, v]) => `<meta name="${k}" content="${esc(v)}">`).join('');
const crumbs = list => `<nav class="crumbs wrap" aria-label="현재 위치">${list.map(([n, p], i) => i < list.length - 1 ? `<a href="${p}">${n}</a>` : `<span aria-current="page">${esc(n)}</span>`).join('')}</nav>`;
const crumbLd = list => ({'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([n, p], i) => ({'@type': 'ListItem', position: i + 1, name: n, item: url(p)}))});
const faqHtml = list => `<div class="faq">${list.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`;
const faqLd = list => ({'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({'@type': 'Question', name: strip(q), acceptedAnswer: {'@type': 'Answer', text: strip(a)}}))});

const paths = [];
rmSync('dist', {recursive: true, force: true});
const write = (p, data) => {const f = 'dist' + p + (p.endsWith('/') ? 'index.html' : ''); mkdirSync(f.slice(0, f.lastIndexOf('/')), {recursive: true}); writeFileSync(f, data);};
function page(p, {title, desc, body, ld = [], index = true}) {
  const here = NAV.find(([h]) => p.startsWith(h));
  if (index) paths.push(p);
  write(p, `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | ${SITE.name}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url(p)}">${index ? '' : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${SITE.name}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url(p)}"><meta property="og:image" content="${url('/og.png')}"><meta name="twitter:card" content="summary_large_image">${meta}
<script>try{var f=localStorage.getItem('font');if(f)document.documentElement.dataset.font=f}catch(e){}</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Noto+Sans+KR:wght@400;600;700;900&display=swap">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css">${ga}${ads}
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('')}</head>
<body><a class="skip" href="#main">본문으로 바로가기</a>
<header class="top"><div class="wrap top-in"><a class="brand" href="/">${STAMP}<span>${SITE.name}</span></a><div class="top-btn"><a class="pill pill-talk" ${talkA}>${TALK}채널 추가</a><a class="pill pill-vote" ${voteA}>${STAMP}투표하기</a></div></div>
<nav class="menu" aria-label="주요 메뉴"><div class="wrap">${NAV.map(n => `<a href="${n[0]}"${n === here ? ' aria-current="page"' : ''}>${n[1]}</a>`).join('')}</div></nav></header>
<main id="main">${body}</main>
<footer><div class="wrap"><div class="font" role="group" aria-label="글자 크기"><span>글자 크기</span><button type="button" data-font="1">보통</button><button type="button" data-font="2">크게</button><button type="button" data-font="3">아주 크게</button></div>
<p>${SITE.name}은 시청자를 위한 비공식 안내 사이트예요. TV CHOSUN과 관련이 없고, 이 사이트에서는 투표를 받지 않아요. 프로그램 이름은 각 권리자의 상표예요.</p>
<p>정보 확인일 ${day}</p><p class="foot-links"><a href="/about/">사이트 소개</a><a href="/privacy/">개인정보 처리방침</a><a href="${SITE.contact}">문의</a>${ext(`${TV}.cstv`, '미스터트롯4 공식 홈페이지')}</p></div></footer>
<div class="dock" aria-hidden="true"><a class="pill-vote" tabindex="-1" ${voteA}>${STAMP}투표하기</a><a class="pill-talk" tabindex="-1" ${talkA}>${TALK}카톡 알림받기</a></div>
<dialog id="sheet" aria-labelledby="sheet-h"><form method="dialog"><button class="x" aria-label="닫기">${svg('<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>')}</button></form>
<div data-when="vote"><h2 id="sheet-h">공식 페이지를 새 창으로 열었어요</h2><p>${SITE.vote === 'before' ? '아직 투표가 열리기 전이에요. 투표가 열리는 날을 카톡으로 받아 보세요.' : '투표를 마쳤다면, 다음 투표도 잊지 않게 카톡으로 받아 보세요.'}</p>${bigTalk()}</div>
<div data-when="soon"><h2>카톡 채널은 준비하고 있어요</h2><p>그동안은 휴대폰 달력으로 방송 시간을 알려드릴게요. 매주 목요일 밤 9시 50분에 알림이 울려요.</p><a class="plain" href="/mistertrot4.ics" download>달력에 방송 알림 넣기</a></div>
<form method="dialog"><button class="later">다음에 할게요</button></form></dialog>
<script type="module" src="/app.js"></script></body></html>`);
}

// ---------- 첫 화면 ----------
const pick = n => SINGERS.find(s => s.name === n && (n !== '박지후' || s.pro));
const crowd = ['이승현', '박차오름', '공훈', '리치', '박지후', '', '정다한', '용경빈', '송도현', '원혁', '임찬'];
const homeFaq = [
  ['미스터트롯4 투표는 어디서 하나요?', '방송사가 알리는 공식 투표 화면에서만 반영돼요. 이 사이트의 ‘투표하러 가기’를 누르면 TV CHOSUN 공식 페이지가 열려요.'],
  ['투표는 언제 열리나요?', `${day} 기준으로 공식 발표가 없어요. 지난 시즌 미스트롯4는 12월 18일에 시작했고, 2주차 온라인 투표를 1월 9일부터 15일까지 모았어요.`],
  ['하루에 몇 번 투표할 수 있나요?', '이번 시즌 규칙은 아직 나오지 않았어요. 지난 시즌에는 네이버에서 하루 한 번, 5명에게 투표할 수 있었어요.'],
  ['문자투표는 돈이 드나요?', '지난 시즌에는 한 통에 100원이었어요. 이번 시즌 번호와 요금은 생방송 화면에서 확인하세요.'],
];
page('/', {
  title: '미스터트롯4 투표하기, 투표 방법과 참가자 87팀', desc: `미스터트롯4 투표가 열렸는지 바로 확인하고 공식 페이지로 가세요. 투표 방법, 문자투표, 방송 시간, 참가자 87팀 프로필을 한곳에 모았습니다.`,
  ld: [{'@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: url('/'), inLanguage: 'ko'}, faqLd(homeFaq)],
  body: `<section class="hero"><div class="wrap"><p class="state state-${SITE.vote}">${STATE.tag}</p><h1>미스터트롯4 투표하기</h1><p class="lead">${STATE.line}</p>${pair}
<p class="air" data-air><span>다음 방송</span><b>목요일 밤 10시</b></p></div>
<div class="crowd">${crowd.map(n => n ? board(pick(n)) : '<a class="pk mine" href="/singers/" data-mine><b>내 가수는?</b></a>').join('')}</div></section>
<section class="wrap sec"><h2>투표는 이렇게 해요</h2><ol class="steps"><li><b>투표하러 가기를 눌러요</b><span>TV CHOSUN 공식 페이지가 새 창으로 열려요.</span></li><li><b>응원할 가수를 골라요</b><span>이름이 헷갈리면 참가자 목록에서 먼저 찾아보세요.</span></li><li><b>투표하고 완료 화면을 확인해요</b><span>완료 안내가 나와야 투표가 들어간 거예요.</span></li></ol>${longVote}</section>
<section class="wrap sec"><h2>내 가수 찾기</h2><form class="find" action="/singers/" role="search"><label for="q">이름이나 초성으로 찾아요</label><div><input id="q" name="q" type="search" placeholder="예: 박지후, ㅂㅈㅎ" autocomplete="off"><button>찾기</button></div></form>
<ul class="grid">${['공훈', '박지후', '이승현', '정다한', '최윤하', '임찬', '리치', '김경록', '이성진', '용경빈', '박시환', '권태하'].map(n => card(pick(n))).join('')}</ul><p class="more"><a class="plain" href="/singers/">참가자 87팀 모두 보기</a></p></section>
${talkBand}
<section class="wrap sec"><h2>방송 안내</h2><table class="facts"><tr><th>방송</th><td>TV CHOSUN, 매주 목요일 밤 10시</td></tr><tr><th>첫 방송</th><td>2026년 12월 17일 목요일</td></tr><tr><th>진행</th><td>김성주</td></tr><tr><th>참가자</th><td>현역 29팀, 비현역 58팀</td></tr><tr><th>대결 방식</th><td>정식 데뷔한 현역과 비현역이 편을 나눠 겨뤄요</td></tr></table><p class="note">편성은 방송사 사정으로 바뀔 수 있어요. <a href="/mistertrot4.ics" download>방송 시간을 달력에 넣기</a></p></section>
<section class="wrap sec"><h2>자주 묻는 질문</h2>${faqHtml(homeFaq)}</section>`});

// ---------- 안내 페이지 ----------
const SRC = {
  week2: ['스포츠경향, 미스트롯4 2주차 응원투표 결과 (2026.1.15)', 'https://sports.khan.co.kr/article/202601152231003'],
  semi: ['스포츠경향, 미스트롯4 준결승 문자투표 안내 (2026.2.24)', 'https://sports.khan.co.kr/article/202602241826003'],
  final: ['스포츠경향, 미스트롯4 결승 점수 안내 (2026.3.4)', 'https://sports.khan.co.kr/article/202603041638003'],
  tv: ['TV CHOSUN 미스터트롯4 공식 홈페이지', `${TV}.cstv`],
  sched: ['TV CHOSUN 공식 편성표', 'https://broadcast.tvchosun.com/onair/schedule/today.cstv'],
  vod: ['TV CHOSUN 미스터트롯4 다시보기', `${TV}/vod.cstv`],
  wiki: ['위키트리, 미스터트롯4 첫 방송 안내 (2026.12.17)', 'https://www.wikitree.co.kr/articles/1184208'],
};
function guide(p, name, {title, desc, lead, first = pair, html, faq, src}) {
  const list = [['홈', '/'], [name, p]];
  page(p, {title, desc, ld: [crumbLd(list), ...(faq ? [faqLd(faq)] : [])],
    body: `${crumbs(list)}<article class="wrap doc"><h1>${name}</h1><p class="lead">${lead}</p>${first}${html}${longVote}${faq ? `<h2>자주 묻는 질문</h2>${faqHtml(faq)}` : ''}<h2>확인한 자료</h2><ul class="src">${src.map(k => `<li>${ext(SRC[k][1], SRC[k][0])}</li>`).join('')}</ul></article>${talkBand}`});
}
guide('/vote/', '미스터트롯4 투표하기', {
  title: '미스터트롯4 투표하기, 지금 되는지 확인', desc: '미스터트롯4 투표가 지금 열려 있는지, 어디서 하는지, 가짜 투표를 어떻게 피하는지 정리했습니다.', lead: STATE.line, src: ['tv', 'week2'],
  html: `<h2>지금 투표할 수 있나요?</h2><p>${{before: `아직이에요. ${day}에 공식 홈페이지를 확인했을 때 투표 메뉴와 일정 공지가 없었어요. 지금은 참가자 소개 영상과 다시보기를 볼 수 있어요.`, open: '네, 지금 할 수 있어요. 위의 투표하러 가기를 누르세요.', closed: '투표가 끝났어요.'}[SITE.vote]}</p>
<h2>언제쯤 열리나요?</h2><p>지난 시즌 미스트롯4가 참고가 돼요. 2025년 12월 18일에 첫 방송을 했고, 2주차 온라인 투표를 2026년 1월 9일부터 15일 오전 9시까지 모았어요. 이번 시즌도 같은 때 열린다고 정해진 것은 아니에요.</p>
<h2>미리 해 두면 편해요</h2><ul><li><a href="/singers/">참가자 목록</a>에서 응원할 가수를 정해 두세요.</li><li>지난 시즌 투표는 네이버에서 했어요. 네이버 아이디와 비밀번호를 미리 확인해 두면 헤매지 않아요.</li></ul>
<h2>가짜 투표를 조심하세요</h2><p>투표한다며 비밀번호나 계좌번호, 인증번호를 묻는 곳은 닫으세요. 문자로 온 투표 링크도 누르지 마세요.</p>`});
guide('/guide/', '미스터트롯4 투표방법', {
  title: '미스터트롯4 투표방법, 온라인과 문자 차이', desc: '미스터트롯4 온라인 응원투표와 생방송 문자투표를 처음 하는 분도 따라 할 수 있게 순서대로 정리했습니다.', lead: '투표는 온라인 응원투표와 생방송 문자투표 두 가지예요. 아래는 지난 시즌 방식이고, 이번 시즌 방식이 발표되면 고칠게요.', src: ['week2', 'semi', 'final'],
  html: `<h2>온라인 응원투표</h2><ol class="steps"><li><b>투표하러 가기를 눌러요</b><span>공식 페이지가 새 창으로 열려요.</span></li><li><b>로그인해요</b><span>지난 시즌에는 네이버 아이디가 필요했어요.</span></li><li><b>가수를 골라요</b><span>지난 시즌에는 하루 한 번, 5명까지 고를 수 있었어요.</span></li><li><b>투표를 누르고 완료 화면을 봐요</b><span>완료 안내가 없으면 다시 확인하세요.</span></li></ol>
<h2>두 투표는 이렇게 달라요</h2><div class="tbl"><table><tr><th>지난 시즌</th><th>온라인 응원투표</th><th>문자투표</th></tr><tr><th>하는 때</th><td>정해진 투표 기간</td><td>준결승, 결승 생방송 중</td></tr><tr><th>하는 곳</th><td>네이버</td><td>휴대폰 문자 #4560</td></tr><tr><th>횟수</th><td>하루 한 번, 5명</td><td>한 가수에게 한 번</td></tr><tr><th>요금</th><td>무료</td><td>한 통 100원</td></tr><tr><th>결승 점수</th><td>400점</td><td>1,000점</td></tr></table></div><p>결승에서는 문자투표 점수가 훨씬 컸어요. 자세한 순서는 <a href="/text-vote/">문자투표 방법</a>에 있어요.</p>`,
  faq: [['부모님 휴대폰으로 대신 투표해도 되나요?', '부모님 아이디로 로그인해서 하면 부모님의 투표로 들어가요. 로그인 정보는 가족끼리만 다루세요.'], ['투표 버튼이 안 눌려요.', '투표 기간이 맞는지, 오늘 이미 투표했는지 먼저 확인하세요. 그래도 안 되면 인터넷 창을 닫았다가 다시 열어 보세요.']]});
guide('/text-vote/', '문자투표 방법', {
  title: '미스터트롯4 문자투표 방법, 번호와 요금', desc: '트롯 오디션 생방송 문자투표를 보내는 순서와 요금, 무효가 되는 실수를 지난 시즌 기준으로 정리했습니다.', lead: '생방송 중에 화면에 나온 번호로 가수 번호나 이름을 보내면 돼요. 이번 시즌 번호는 아직 발표되지 않았어요.', src: ['semi', 'final'],
  html: `<h2>보내는 순서</h2><ol class="steps"><li><b>진행자의 투표 시작 말을 기다려요</b><span>시작하기 전에 보낸 문자는 들어가지 않아요.</span></li><li><b>화면에 나온 번호를 받는 사람에 넣어요</b><span>지난 시즌은 #4560이었어요. 샵(#)까지 넣어요.</span></li><li><b>가수 번호나 이름 하나만 적어 보내요</b><span>응원 글을 덧붙이지 말고 정확히 적어요.</span></li></ol>
<div class="sms" aria-label="문자 예시"><p class="to">받는 사람 <b>#4560</b></p><p class="ok">3</p><p class="ok">홍길동</p><p class="no">3번 홍길동 파이팅!</p></div><p class="note">지난 시즌 번호로 만든 예시예요. 위 두 개처럼 짧게, 맨 아래처럼 섞어 쓰지 마세요.</p>
<h2>헛돈 쓰지 않으려면</h2><ul><li>한 통에 100원이었어요. 같은 가수에게 여러 번 보내도 한 번만 인정돼요.</li><li>서로 다른 가수에게는 각각 보낼 수 있었어요.</li><li>재방송을 보면서 보내면 반영되지 않아요.</li></ul>
<h2>사기 문자 구별하기</h2><p>문자투표는 내가 직접 보내는 거예요. 투표하라며 링크를 보내거나 인증번호를 묻는 문자는 지우세요.</p>`,
  faq: [['언제부터 문자투표를 하나요?', '지난 시즌에는 준결승 생방송부터 했어요. 이번 시즌 일정은 아직 나오지 않았어요.'], ['번호와 이름을 둘 다 적어도 되나요?', '하나만 적는 게 안전해요. 지난 시즌 안내도 번호 또는 이름을 정확히 적으라는 것이었어요.']]});
guide('/misstrot4/', '미스트롯4 투표', {
  title: '미스트롯4 투표하기, 끝났나요?', desc: '미스트롯4 투표는 2026년 3월 결승과 함께 끝났습니다. 당시 투표 방법과 지금 진행 중인 미스터트롯4 안내를 정리했습니다.', lead: '미스트롯4 투표는 2026년 3월 5일 결승 생방송으로 끝났어요. 지금은 미스터트롯4가 방송 중이에요.', src: ['week2', 'semi', 'final'],
  html: `<h2>미스트롯4 때는 이렇게 했어요</h2><div class="tbl"><table><tr><th>온라인 투표</th><td>네이버에서 하루 한 번, 5명에게</td></tr><tr><th>문자투표</th><td>준결승과 결승 생방송 중 #4560으로, 한 통 100원</td></tr><tr><th>결승 점수</th><td>온라인 투표 400점, 문자투표 1,000점</td></tr></table></div>
<h2>미스트롯4와 미스터트롯4는 달라요</h2><p>미스트롯은 여성 가수, 미스터트롯은 남성 가수가 겨루는 프로그램이에요. 지금 투표를 기다리는 쪽은 미스터트롯4예요. <a href="/vote/">미스터트롯4 투표가 열렸는지 보기</a></p>`});

// 재방송: schedule.json(공식 편성표, 매일 아침 GitHub에서 다시 읽음). 끝난 방송은 app.js가 숨김
const TVS = JSON.parse(readFileSync('schedule.json', 'utf8'));
const clock = t => {const h = +t.slice(0, 2), m = +t.slice(2); return `${h < 6 ? '새벽' : h < 12 ? '오전' : h < 18 ? '오후' : '밤'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`;};
const dayName = d => {const x = new Date(d + 'T00:00:00Z'); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일 ${'일월화수목금토'[x.getUTCDay()]}요일`;};
const endMs = r => Date.parse(`${r.date}T${r.end.slice(0, 2)}:${r.end.slice(2)}:00+09:00`) + (r.end <= r.start ? 864e5 : 0);
const airing = r => !r.rerun && r.ch === 'TV CHOSUN' ? '본방송' : '재방송';
const schedDay = dayName(TVS.checked).replace(/ .요일/, '');
const timetable = `<div class="tv" data-tv>${[...new Set(TVS.rows.map(r => r.date))].map((d, i) => `${i === 2 ? pair : ''}<section><h2>${dayName(d)}</h2><ul>${TVS.rows.filter(r => r.date === d).map(r => `<li data-end="${endMs(r)}"><b>${clock(r.start)}</b><span>${r.ch.replace('TV CHOSUN', 'TV조선')}<i>${r.ep}회 ${airing(r)}</i></span><small>${clock(r.end)}까지</small></li>`).join('')}</ul></section>`).join('')}</div>
<p class="none" data-tv-none hidden>남은 방송 시간이 없어요. ${ext(SRC.sched[1], 'TV CHOSUN 공식 편성표')}에서 확인하세요.</p><p class="note">${schedDay}에 확인한 공식 편성표예요. 끝난 방송은 목록에서 빠져요. 방송사 사정으로 시간이 바뀔 수 있어요.</p>`;
guide('/rerun/', '미스터트롯4 재방송 시간', {
  title: '미스터트롯4 재방송 시간표, 다시보기 되는 곳', desc: '미스터트롯4 재방송을 언제 어느 채널에서 하는지 날짜별로 확인하세요. TV조선, TV조선2, TV조선3 편성과 다시보기 되는 곳을 모았습니다.', lead: '오늘부터 일주일 동안 TV로 볼 수 있는 시간이에요.', first: timetable, src: ['sched', 'vod'],
  html: `<h2>채널이 헷갈리면</h2><p>TV조선2와 TV조선3은 TV조선과 다른 채널이에요. 번호는 가입한 통신사마다 달라요. 리모컨의 편성표나 음성 검색에서 ‘TV조선2’를 찾으면 가장 빨라요.</p>
<h2>TV 말고 다시 보려면</h2><ul><li><b>한 회 전체:</b> ${ext(SRC.vod[1], 'TV CHOSUN 홈페이지 다시보기')}에 회차별로 올라와요. 무제한 이용권은 월 6,600원이에요.</li><li><b>좋아하는 가수의 무대만:</b> ${ext('https://www.youtube.com/@missnmr', '유튜브 미스&amp;미스터트롯')}에서 무대 영상을 볼 수 있어요.</li><li><b>누가 무슨 노래를 불렀는지:</b> <a href="/singers/">참가자 87팀</a>에서 이름을 찾으면 나와요.</li></ul>
<h2>재방송으로는 문자투표를 할 수 없어요</h2><p>지난 시즌 문자투표는 생방송 중에 보낸 것만 들어갔어요. 준결승과 결승은 본방송으로 보세요.</p>`,
  faq: [['본방송은 언제 하나요?', '매주 목요일 밤 10시, TV CHOSUN에서 해요.'], ['재방송 시간은 매주 같나요?', '아니요. 요일과 시간이 주마다 달라요. 이 화면은 매일 아침 공식 편성표를 다시 확인해요.']]});

const allFaq = [...homeFaq,
  ['이 사이트에서 바로 투표되나요?', '아니요. 이곳은 안내만 하고, 투표는 공식 화면에서 해요. 회원가입이나 개인정보도 받지 않아요.'],
  ['참가자는 모두 몇 명인가요?', '87팀이에요. 쌍둥이나 밴드처럼 여러 명이 한 팀인 경우가 있어서 사람 수로는 87명보다 많아요.'],
  ['박지후가 두 명인가요?', '네. 트로트 가수 2년 차인 <a href="/singers/박지후-현역/">현역 박지후</a>와 초등학생인 <a href="/singers/박지후-비현역/">비현역 박지후</a>가 있어요. 투표할 때 헷갈리지 마세요.'],
  ['방송을 놓쳤어요.', `${ext(`${TV}/vod.cstv`, 'TV CHOSUN 다시보기')}에서 회차별로 볼 수 있어요. TV로 볼 수 있는 시간은 <a href="/rerun/">재방송 시간표</a>에 있어요.`],
  ['글자를 크게 볼 수 있나요?', '화면 맨 아래 ‘글자 크기’에서 크게, 아주 크게를 고르세요. 다음에 와도 그대로예요.']];
guide('/faq/', '자주 묻는 질문', {title: '미스터트롯4 투표 자주 묻는 질문', desc: '미스터트롯4 투표 장소와 시작일, 하루 횟수, 문자투표 요금, 동명이인 참가자까지 자주 묻는 질문을 모았습니다.', lead: '많이들 헷갈려 하는 것만 모았어요.', html: '', faq: allFaq, src: ['tv', 'week2', 'semi', 'wiki']});

// ---------- 참가자 ----------
const listCr = [['홈', '/'], ['참가자 87팀', '/singers/']];
page('/singers/', {title: '미스터트롯4 참가자 87팀 명단, 이름으로 찾기', desc: '미스터트롯4 참가자 87팀을 이름이나 초성으로 찾아보세요. 현역 29팀과 비현역 58팀의 직업, 방송에서 부른 노래를 볼 수 있습니다.', ld: [crumbLd(listCr)],
  body: `${crumbs(listCr)}<section class="wrap sec first"><h1>미스터트롯4 참가자 87팀</h1><form class="find" id="find" role="search"><label for="q">이름, 초성, 직업으로 찾아요</label><div><input id="q" name="q" type="search" placeholder="예: 박지후, ㅂㅈㅎ, 배우" autocomplete="off"></div>
<div class="chips" role="group" aria-label="현역 구분"><button type="button" data-team="" aria-pressed="true">전체</button><button type="button" data-team="1" aria-pressed="false">현역 29팀</button><button type="button" data-team="0" aria-pressed="false">비현역 58팀</button></div></form>
<p class="count" role="status" id="count"></p><ul class="grid" id="list">${SINGERS.map(card).join('')}</ul><p class="none" id="none" hidden>찾는 이름이 없어요. 성을 빼고 이름만 쳐 보세요.</p></section>${talkBand}`});

for (const s of SINGERS) {
  const twin = SINGERS.find(x => x !== s && x.name === s.name), show = esc(s.name), full = twin ? `${s.name} (${team(s)})` : s.name;
  const cr = [...listCr, [full, path(s)]], i = SINGERS.indexOf(s);
  const same = [...SINGERS.slice(i + 1), ...SINGERS.slice(0, i)].filter(x => x.pro === s.pro).slice(0, 6);
  const songs = [...new Set(s.stages.map(x => x[1]))];
  const desc = `미스터트롯4 ${team(s)} 참가자 ${s.name}. ${s.job}.${songs.length ? ` 방송에서 ‘${songs.join('’, ‘')}’을 불렀습니다.`.replace(/([가-힣])’을/, (m, c) => `${c}’${(c.charCodeAt(0) - 0xAC00) % 28 ? '을' : '를'}`) : ''} 프로필과 공식 영상, 투표하는 곳을 확인하세요.`;
  page(path(s), {title: `${full} 미스터트롯4 프로필${songs.length ? `, 부른 노래 ‘${songs[0]}’` : '과 투표하는 곳'}`, desc, ld: [crumbLd(cr)],
    body: `${crumbs(cr)}<article class="wrap doc"><div class="who"><div class="hold">${board(s, 'div')}</div><div><h1>${show}</h1><p class="lead">미스터트롯4 ${team(s)} 참가자, ${esc(s.job)}.${s.note ? ` ${esc(s.note)}` : ''}</p><button type="button" class="plain" data-save="${esc(s.name)}" data-href="${encodeURI(path(s))}" data-pro="${+s.pro}">내 가수로 정하기</button></div></div>
${twin ? `<p class="warn">이름이 같은 참가자가 또 있어요. <a href="${encodeURI(path(twin))}">${team(twin)} ${show}(${esc(twin.job)})</a>와 헷갈리지 마세요.</p>` : ''}
<h2>방송에서 부른 노래</h2>${s.stages.length ? `<ul class="songs">${s.stages.map(x => `<li><b>${esc(x[1])}</b><span>${x[0]}회</span>${ext(`${TV}/${EPISODES[x[0]]}/scene/${x[2]}.cstv`, '무대 영상 보기')}</li>`).join('')}</ul>` : `<p>2회까지 공식 방송 클립에 올라온 무대가 없어요. ${ext(`${TV}/scene/list.cstv`, '새로 올라온 클립 확인하기')}</p>`}
${s.video ? `<p>${ext(`${TV}/bbs/11854/C202600121_7/${s.video}.cstv`, `${show} 공식 소개 영상 보기`)}</p>` : `<p>${ext(`${TV}/bbs/11853/C202600121_6/list.cstv`, '공식 참가자 소개에서 보기')}</p>`}
<h2>${show}에게 투표하려면</h2><p>${{before: '아직 투표가 열리지 않았어요. 열리면 아래 버튼으로 바로 갈 수 있어요.', open: '아래 버튼을 눌러 공식 투표 화면에서 이름을 찾으세요.', closed: '투표가 끝났어요.'}[SITE.vote]} 순서가 궁금하면 <a href="/guide/">투표방법</a>을 보세요.</p>${pair}
<h2>다른 ${team(s)} 참가자</h2><ul class="grid">${same.map(card).join('')}</ul><p class="more"><a class="plain" href="/singers/">참가자 87팀 모두 보기</a></p><p class="note">이름, 직업, 영상은 TV CHOSUN 공식 참가자 소개를 ${day}에 확인했어요.</p></article>`});
}

// ---------- 고정 페이지·기타 ----------
const simple = (p, title, desc, html, index = true) => page(p, {title, desc, index, body: `<article class="wrap doc"><h1>${title}</h1>${html}</article>`});
simple('/alarm/', '방송 알림 받기', '미스터트롯4 방송 시간을 휴대폰 달력에 넣는 방법입니다.', `<p class="lead">휴대폰 달력으로 방송 시간을 알려드려요. 매주 목요일 밤 9시 50분에 알림이 울려요.</p><p><a class="plain" href="/mistertrot4.ics" download>달력에 방송 알림 넣기</a></p>`, false);
simple('/about/', '사이트 소개', `${SITE.name} 운영 원칙입니다.`, `<p class="lead">${SITE.name}은 미스터트롯4 투표를 찾는 시청자가 공식 투표 화면으로 바로 갈 수 있게 돕는 안내 사이트예요.</p><ul><li>TV CHOSUN과 관련 없는 비공식 사이트예요.</li><li>투표를 받지 않고, 회원가입이나 개인정보도 요구하지 않아요.</li><li>참가자 정보는 방송사 공식 페이지에서, 지난 시즌 투표 방식은 언론 보도에서 확인해요.</li><li>발표되지 않은 일정은 발표 전이라고 적어요.</li></ul><p>이 사이트는 Google 애드센스 광고를 실을 수 있어요.</p><p>틀린 내용이 있으면 <a href="${SITE.contact}">문의 페이지</a>로 알려 주세요.</p>`);
simple('/privacy/', '개인정보 처리방침', '방문자 정보 처리와 광고 쿠키 안내입니다.', `<h2>수집하는 정보</h2><p>회원가입이 없고 이름, 연락처를 받지 않아요. ‘내 가수’와 글자 크기는 지금 쓰는 기기 안에만 저장돼요. 호스팅 업체와 글꼴을 제공하는 Google은 접속 기록(IP 주소 등)을 처리할 수 있어요.</p><h2>광고와 쿠키</h2><p>Google 등 광고 업체는 쿠키로 이 사이트와 다른 사이트의 방문 기록을 바탕으로 광고를 보여 줄 수 있어요. 맞춤 광고는 ${ext('https://adssettings.google.com/', 'Google 광고 설정')}에서 끌 수 있어요.</p>${SITE.ga ? '<h2>방문 통계</h2><p>Google Analytics로 방문 페이지와 기기 종류를 이름 없이 집계해요.</p>' : ''}<h2>외부 사이트</h2><p>투표, 영상, 카카오톡 버튼을 누르면 외부 사이트로 이동하고, 그곳의 방침이 적용돼요.</p><h2>문의</h2><p><a href="${SITE.contact}">문의 페이지</a></p>`);
write('/404.html', '');
page('/404.html', {title: '없는 페이지예요', desc: '주소를 다시 확인해 주세요.', index: false, body: `<article class="wrap doc"><h1>없는 페이지예요</h1><p class="lead">주소가 바뀌었을 수 있어요. 아래에서 다시 찾아보세요.</p>${pair}<p class="more"><a class="plain" href="/singers/">참가자 87팀 모두 보기</a></p></article>`});

write('/mistertrot4.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//trot.guidejung.com//KO', 'BEGIN:VEVENT', 'UID:mistertrot4@trot.guidejung.com', 'DTSTAMP:20261225T000000Z', 'DTSTART:20261231T130000Z', 'DURATION:PT2H', 'RRULE:FREQ=WEEKLY;COUNT=10', 'SUMMARY:미스터트롯4 방송 (TV CHOSUN)', `URL:${SITE.origin}/`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:미스터트롯4 10분 뒤 시작', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'));
write('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(p => `<url><loc>${url(p)}</loc><lastmod>${SITE.checked}</lastmod></url>`).join('')}</urlset>\n`);
write('/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${url('/sitemap.xml')}\n${SITE.daumPin ? SITE.daumPin + '\n' : ''}`);
write('/ads.txt', `google.com, ${SITE.adsense.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
write('/CNAME', live + '\n');
write('/.nojekyll', '');
cpSync('static', 'dist', {recursive: true});
console.log(`페이지 ${paths.length}개 → dist/`);
if (!SITE.kakao) console.log('알림: 카카오톡 채널 주소(SITE.kakao)가 비어 있어 채널 버튼이 준비 중 안내로 연결됩니다.');
