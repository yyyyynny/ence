/* 오답노트 — 「같은 문제」를 무엇으로 가리는가.

   노트는 화면에 그린 결과물(html)로 중복을 가렸다. 그런데 모드 7은 출제 방향이 둘인데
   본문이 「Na · 3주기 1족」으로 글자 하나까지 같다. 그래서 정방향을 틀리고 역방향도 틀리면
   노트가 하나로 합쳐지고, 합칠 때 qData를 마지막 것으로 덮어써서 「단일 풀기」는 늘
   마지막 방향만 냈다 — 다른 방향은 오답노트에서 다시 만날 길이 없었다.
   「정방향은 되는데 역방향을 못 외운다」는 오답노트가 알려 줘야 할 바로 그 정보다.

   실행:  node test/notes.mjs                                                            */
import { chromium } from 'playwright';
import { globSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = pathToFileURL(join(HERE, '..', 'index.html')).href;
const exe = globSync('/opt/pw-browsers/chromium-*/chrome-linux/chrome').sort().pop();

let fail = 0;
const ok = (cond, name, got) => { console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${name}${got !== undefined ? `  → ${JSON.stringify(got)}` : ''}`); if (!cond) fail++; };

const b = await chromium.launch(exe ? { executablePath: exe } : {});
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const boom = [];
page.on('pageerror', (e) => boom.push('PAGEERROR ' + e.message));
await page.goto(PAGE, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => typeof App === 'object', null, { timeout: 10000 });
await page.waitForTimeout(400);

/* 나트륨(z=11) 문제가 나올 때까지 돌린 뒤 일부러 틀려 노트를 남긴다 */
const wrongOnSodium = (dir) => page.evaluate((d) => {
  App.setMode(7);
  App.state.m7Dir = d;
  App.initCycleQueue();
  for (let i = 0; i < 400; i++) {
    App.generateQuestion();
    const q = App.state.currentQuestion;
    if (q.z !== 11) continue;
    q.blanks.forEach((bl) => { q.inputs[bl.key] = 'Z'; });
    App.generateBeautifulWrongNote(q);
    return true;
  }
  return false;
}, dir);
const notes = () => page.evaluate(() => App.state.wrongNotes.map((n) => ({
  mode: n.mode, title: n.title, fails: n.failCount, dir: n.qData && n.qData.dir, key: n.key, html: n.html
})));

console.log('── 모드 7: 방향이 다르면 다른 문제다 ──');
await page.evaluate(() => { App.state.wrongNotes = []; });
ok(await wrongOnSodium('toPG'), '정방향(원소 → 주기·족)에서 나트륨을 틀린다');
ok(await wrongOnSodium('toElem'), '역방향(주기·족 → 원소)에서도 틀린다');
let ns = await notes();
ok(ns.length === 2, '두 방향이 각각 노트로 남는다', ns.map((n) => n.dir));
ok(ns.length === 2 && ns[0].html === ns[1].html, '  본문은 실제로 글자까지 같다 (그래서 본문으로 가리면 안 된다)');
ok(new Set(ns.map((n) => n.dir)).size === 2, '  각 노트가 자기 방향의 문제를 들고 있다 (단일 풀기가 그 방향으로 나온다)');
ok(ns.every((n) => n.fails === 1), '  합쳐져서 오답 횟수만 오르지 않는다', ns.map((n) => n.fails));

console.log('\n── 같은 문제를 또 틀리면 노트는 하나다 ──');
await wrongOnSodium('toPG');
ns = await notes();
ok(ns.length === 2, '노트가 늘지 않는다', ns.length);
ok(ns.find((n) => n.dir === 'toPG').fails === 2, '  그 방향의 오답 횟수만 오른다');

console.log('\n── 예전에 저장된 노트(신원 없음)도 버리지 않는다 ──');
/* 학생 기기에는 key가 없는 노트가 쌓여 있다. 같은 문제를 다시 틀렸을 때 새 노트를
   만들어 버리면 그 학생에게는 노트가 갑자기 둘로 보인다. */
await page.evaluate(() => {
  const n = App.state.wrongNotes.find((x) => x.qData && x.qData.dir === 'toPG');
  App.state.wrongNotes = [{ id: 'old-1', mode: 7, title: n.title, html: n.html, qData: { z: 11, dir: 'toPG', name: n.title }, failCount: 1 }];
});
await wrongOnSodium('toPG');
ns = await notes();
ok(ns.length === 1, '옛 노트에 새 노트가 겹쳐 생기지 않는다', ns.length);
ok(ns[0].fails === 2 && !!ns[0].key, '  그 자리에서 신원을 달아 준다', ns[0].key);

console.log('\n── 카드 노트는 「몇 번째」가 아니라 「그 카드」를 기억한다 ──');
/* cardIndex 는 섞인 배열에서의 자리라 다음에 열 때 아무 뜻이 없다. 주석은 「옛 노트
   복원용으로만 남긴다」고 적어 두고도 새 노트에 계속 써 넣고 있었고, 앞면을 못 찾는
   순간 그 번호가 살아나 엉뚱한 카드를 열었다. */
const card = await page.evaluate(async () => {
  App.setSection('ms'); App.setMode(6);
  App.state.m6Index = 3; App.m6Render();
  const saved = App.state.m6Cards[3];
  App.m6SaveCurrentAsWrong();
  const note = App.state.wrongNotes.find((n) => n.mode === 6);
  const cards = App.m6BuildCards('full', 'ms');            /* 다시 만든(섞이지 않은) 배열 */
  return {
    keys: Object.keys(note.qData),
    savedFront: saved.fhtml,
    foundFront: cards[App.m6FindCard(cards, note.qData)].fhtml,
    /* 앞면이 안 맞는 옛 노트 — 저장 당시의 자리(7)를 따라가면 안 된다 */
    fallback: App.m6FindCard(cards, { ...note.qData, cardFront: '<b>없는 카드</b>', cardIndex: 7 })
  };
});
ok(!card.keys.includes('cardIndex'), '새 노트에 cardIndex 를 쓰지 않는다', card.keys.join(','));
ok(card.foundFront === card.savedFront, '카드가 다시 섞여도 앞면으로 그 카드를 찾는다');
ok(card.fallback === 0, '앞면을 못 찾으면 첫 카드다 (옛 노트의 번호를 따라가지 않는다)', card.fallback);

console.log('\n── 노트가 없을 때의 한 줄 ──');
const empty = await page.evaluate(() => {
  App.state.wrongNotes = [];
  App.state.noteFilter = 'all'; App.renderWrongNotes();
  const all = document.querySelector('#wrongNoteList p').textContent;
  App.state.noteFilter = 'chem'; App.renderWrongNotes();
  const sec = document.querySelector('#wrongNoteList p').textContent;
  App.state.noteFilter = 'all';
  return { all, sec };
});
/* 필터가 「전체」인데 "이 구역의"라고 했다 — 노트가 하나도 없는 새 학생이 보는 첫 문장이다 */
ok(!empty.all.includes('구역'), '필터가 「전체」면 구역을 말하지 않는다', empty.all);
ok(empty.sec.includes('구역'), '구역 필터에서는 그 구역 이야기를 한다', empty.sec);
/* 앱 머리말이 해요체로 못 박았는데 이 자리만 합쇼체였다 */
ok([empty.all, empty.sec].every((t) => /어요\.$/.test(t.trim())), '둘 다 해요체다');

console.log('\n── 다시 풀다 틀리면 노트 본문도 지금 문구로 바뀐다 ──');
/* 노트 문구를 고쳐도(지시약 「표 기준」) 이미 저장된 노트가 옛 문구를 계속 보이던 것.
   재풀이 오답 경로 셋이 횟수만 올리고 본문은 그대로 두었다(bumpRetryNote). */
const refreshed = await page.evaluate(() => {
  App.state.wrongNotes = [];
  App.setSection('is1'); App.setMode(23);
  const q = App.state.currentQuestion;
  App.generateBeautifulWrongNote(q);
  const n = App.state.wrongNotes[0];
  n.html = '옛 문구';
  App.startRetry(n.id);
  const rq = App.state.currentQuestion;
  rq.inputs[rq.blanks[0].key] = rq.choices.find((c) => c !== rq.blanks[0].answer);
  App.checkAnswer();
  const after = App.state.wrongNotes.find((x) => x.id === n.id);
  App.state.wrongNotes = [];
  return { html: after && after.html, fails: after && after.failCount };
});
ok(refreshed.fails === 2, '  틀린 횟수가 오른다', refreshed.fails);
ok(/표 기준/.test(refreshed.html || ''), '  본문이 지금 문구로 바뀐다', refreshed.html);

console.log('\n── 자료에서 뺀 문제의 노트는 불러올 때 버린다 ──');
const dropped = await page.evaluate(() => {
  const keep = { id: 'k1', mode: 22, title: '염산', html: 'x', qData: { f: 'HCl', parts: [[1, 'H^+'], [1, 'Cl^-']], hole: 0 } };
  const gone = { id: 'g1', mode: 22, title: '아세트산', html: 'x', qData: { f: 'CH3COOH', parts: [[1, 'H^+'], [1, 'CH3COO^-']], hole: 0 } };
  localStorage.setItem('chem_wrong_notes_v4', JSON.stringify([keep, gone]));
  App.loadWrongNotes();
  const ids = App.state.wrongNotes.map((n) => n.id);
  App.state.wrongNotes = []; localStorage.removeItem('chem_wrong_notes_v4');
  return ids;
});
ok(dropped.length === 1 && dropped[0] === 'k1', '  아세트산 노트는 버리고 염산 노트는 남긴다', dropped);
const droppedH = await page.evaluate(() => {
  const keep = { id: 'na', mode: 9, title: '나트륨', html: 'x', qData: { z: 11 } };
  const gone = { id: 'h', mode: 9, title: '수소', html: 'x', qData: { z: 1 } };
  localStorage.setItem('chem_wrong_notes_v4', JSON.stringify([keep, gone]));
  App.loadWrongNotes();
  const ids = App.state.wrongNotes.map((n) => n.id);
  App.state.wrongNotes = []; localStorage.removeItem('chem_wrong_notes_v4');
  return ids;
});
ok(droppedH.length === 1 && droppedH[0] === 'na', '  「이온 되기」 수소 노트는 버리고 나트륨 노트는 남긴다', droppedH);

ok(boom.length === 0, '콘솔 예외 없음', boom);
await b.close();
console.log(fail ? `\n❌ 오답노트 ${fail}건 실패` : '\n✅ 오답노트 통과');
process.exit(fail ? 1 : 0);
