/* ── 교육과정 구역·모드 등록 ──
   앱에서 "이 내용을 언제 배우나"를 아는 곳은 여기 한 곳뿐이다.
   교육과정이 개정되면 이 파일만 고치면 되도록 앱 로직과 분리해 둔다.

   구역이 곧 답이다 — 학생이 알고 싶은 건 "이거 내 시험에 나와?" 하나이고,
   모드가 어느 구역에 있는지만 보면 답이 나오므로 별도의 난이도·범위 태그를 두지 않는다.
   색으로 의미를 전달하지 않는다(구역 색과 범위 색이 겹치면 무슨 뜻인지 알 수 없게 된다). */

const SECTIONS=[
  {id:'ms',  label:'중학',    sub:'중학교 과학',
   note:'이온식은 Na⁺·Cl⁻ 같은 기본 이온까지 다뤄요. SO₄²⁻ 같은 다원자 이온과 이온화식(HCl → H⁺ + Cl⁻)은 「통합과학」에서 자세히 만나요. 앙금 생성 반응은 「심화」에 있어요.'},
  {id:'is1', label:'통합과학', sub:'고1',
   note:'지시약의 색은 초등학교 5~6학년에서 처음 봤어요. 네 가지 지시약이 내 교과서에 모두 나오는지는 확인하지 못했어요. 교과서에서 확인해 보세요. 결합 차수(단일·이중·삼중)는 고2 「화학」에서 배워요.'},
  {id:'chem',label:'고2 화학', sub:'고2 선택',
   note:'원자 구조와 오비탈은 2022 개정 「화학」에서 빠졌어요. 전자껍질에 2·8·18개가 들어가는 이유가 궁금하면 「심화」에 있어요.'},
  {id:'plus',label:'심화',    sub:'시험 범위 아님',
   note:'지금 교육과정에는 없는 내용이에요. 시험에는 안 나오지만 알아두면 이해가 깊어져요.'}
];

/* 모드 등록은 여기 한 곳뿐 — 모드 탭·오답노트 배지·오답노트 필터가 전부 여기서 파생된다.
   std는 어떤 성취기준에 근거한 모드인지 적어 두는 정비용 메모다. 개정 때 무엇을 다시
   확인해야 하는지 알기 위한 것이며 화면에는 절대 렌더하지 않는다
   (성취기준 코드는 교사·출제자 언어라 학생에게는 의미가 없다).

   parent가 있는 항목은 탭에 뜨지 않는 하위 유형이다. 반응물·생성물·전체식을 탭 하나로 합치면서도
   모드 번호 2·3·4를 그대로 살려 둬야 이미 저장된 오답노트(chem_wrong_notes_v4)가 안 깨진다.

   noCoefWarning: 정답이 애초에 숫자인 모드. "계수 1은 생략" 경고가 오작동하므로(7족 답에 17을
   입력하면 '1'+'7'로 보인다) 그 경고를 끈다. */
const MODES={
  1:{section:'ms', name:'계수 맞추기',   desc:'계수 1도 입력 필수', std:'9과16-02', noCoefWarning:true},
  /* desc의 개수는 세어서 만든다 — 손으로 「16개 전체」라고 적어 두었더니 구역별로 나눈 순간
     화면이 거짓말을 하게 됐다. 앞으로 반응식을 더하든 구역을 옮기든 이 줄은 저절로 맞는다. */
  2:{section:'ms', name:'반응식 맞추기',  desc:reactionsInSection('ms').length+'개', std:'9과16-02', subLabel:'반응물',
     subModes:[{id:2,label:'반응물'},{id:3,label:'생성물'},{id:4,label:'전체식'}]},
  3:{parent:2, subLabel:'생성물'},
  4:{parent:2, subLabel:'전체식'},
  /* 「16개 전체」를 손으로 적어 뒀다가 반응식이 늘어난 순간 화면이 거짓말을 했던
     자리다(위 MODE 2 desc 주석 참고). CHEMICALS가 몇 종이든 이 줄은 저절로 맞는다. */
  5:{section:'ms', name:'화학식 암기',   desc:CHEMICALS.length+'종 전체', std:'9과11-01'},
  6:{section:'ms', name:'플래시카드',    custom:'flashcard', cards:['full','reactant','product','formula']},
  7:{section:'is1',name:'주기·족 맞추기', desc:'1~20번 + 할로젠·알칼리', std:'10통과1-02-03', noCoefWarning:true},
  /* 이온식을 외우는 모드가 아니다. 2022 개정 [9과11-04] 해설이 "전자를 잃으면 양이온이 되고
     전자를 얻으면 음이온이 된다는 수준에서 다룬다"로 상한선을 그었으므로 전자껍질로 접근한다. */
  8:{section:'ms', name:'이온 만들기', desc:'1~20번 전자껍질', std:'9과11-04', noCoefWarning:true,
     subLabel:'원자가 전자', subModes:[{id:8,label:'원자가 전자'},{id:9,label:'이온 되기'}]},
  9:{parent:8, subLabel:'이온 되기'},
  /* 통합과학1 내용 요소는 이온 결합·공유 결합 둘뿐이다. 금속결합은 없고,
     결합 차수(단일·이중·삼중)라는 용어도 고2 「화학」 소관이라 여기서는 쓰지 않는다. */
  10:{section:'is1',name:'결합 맞추기', desc:'이온결합·공유결합', std:'10통과1-02-04'},
  /* 이온식은 한때 「중학에서 빠져 고2로 미뤄졌다」고 보고 고2 화학에 뒀다. 틀렸다 — 고시에
     「이온식」이라는 낱말이 없을 뿐, 통합과학2의 산화·환원(전자의 이동)과 산·염기(아레니우스
     정의)는 이온식 없이 쓸 수 없고 참고서(완자)도 그렇게 쓴다(data.js IONS_WRITE 머리말).
     그래서 통합과학이 전부를 맡고, 중학은 기본 이온만 담은 21번이 맡는다.
     단, 두 목록은 성취기준이 이온 하나하나를 외우라고 한 것이 아니라 **이 앱이 고른 연습 범위**다.
     성취기준이 요구하는 건 반응(산화·환원, 산·염기) 속에서 이온 표기를 쓰는 것이고, 목록은 그 반응에
     실제로 나오는 이온을 미리 익히게 한다. 그래서 std를 두 성취기준으로 적고 desc도 「무엇을 돕는가」로 쓴다.
     모드 번호 11을 그대로 두는 이유: 이미 저장된 오답노트가 이 번호를 들고 있다. */
  11:{section:'is1',name:'이온식 쓰기', desc:'산화 환원·산 염기용 '+ionsInSection('is1').length+'개', std:'10통과2-01-03·04 (앱이 고른 연습 범위)'},
  21:{section:'ms', name:'이온식 쓰기', desc:'기본 이온 '+ionsInSection('ms').length+'개', std:'9과11-04 (앱이 고른 연습 범위)'},
  /* 참고서(완자)가 「HCl → ( ) + Cl⁻」처럼 이온 하나를 비워 두고 묻는 꼴 그대로다 */
  22:{section:'is1',name:'이온화식', desc:'산·염기가 내놓는 이온', std:'10통과2-01-04'},
  /* [10통과2-01-04] 해설: 중화 반응의 변화는 「용액의 온도 변화와 지시약의 색 변화만」 다룬다 */
  23:{section:'is1',name:'지시약 색', desc:'리트머스·페놀프탈레인·BTB', std:'10통과2-01-04'},
  /* 결합 차수라는 용어 자체가 루이스 전자점식과 함께 고2 소관이라 통합과학이 아니라 여기 둔다 */
  12:{section:'chem',name:'결합 차수', desc:'단일·이중·삼중', std:'12화학02-03'},
  /* 심화 — 2022 개정 고시에 없는 내용. 구역 자체가 "시험 범위 아님"이라고 알려 준다. */
  13:{section:'plus',name:'앙금 생성', desc:'옛 교육과정', std:'(15개정 9과08-04)'},
  /* 2022 개정 학생은 전자껍질에 2·8·18이 들어간다고 쓰기만 하고 왜인지는 안 배운다. 그 "왜"를 채운다. */
  14:{section:'plus',name:'오비탈', desc:'2·8·18의 이유', std:'(15개정 화학Ⅰ)', noCoefWarning:true,
      subLabel:'오비탈 개수', subModes:[{id:14,label:'오비탈 개수'},{id:15,label:'껍질 최대 전자'}]},
  15:{parent:14, subLabel:'껍질 최대 전자'},
  /* 플래시카드는 구역마다 하나씩 — 각자 그 구역 내용만 카드로 만든다.
     중학 것은 모드 6번 그대로라 이미 저장된 오답노트가 안 깨진다. */
  /* ── 반응식을 쓰는 모드는 오래 중학 구역에만 있었다 ──
     그래서 sections 에 is1·chem 만 붙은 반응식은 어느 화면에도 안 나오는 죽은 자료였고,
     data.js 머리말의 "연소는 중학에서 계수를 맞추고 고2에서 다시 쓴다"도 사실이 아니었다.
     근거는 구역마다 따로 있다:
     · 통합과학 — [10통과2-01-03] 산화·환원(광합성·화석 연료·철의 제련), [10통과2-01-04] 중화 반응.
       통합과학1·2 모두 고1 공통 과목이라 이 탭 하나가 둘을 같이 담는다.
     · 고2 화학 — [12화학01-03] "여러 가지 반응을 화학 반응식으로 나타내고, 화학 반응에서
       물질의 양적 관계를 설명할 수 있다". 중학과 다른 점은 계수비를 몰수비로 읽는다는 것이라
       desc 에 그 한 줄을 남긴다. */
  19:{section:'is1', name:'반응식 쓰기', desc:reactionsInSection('is1').length+'개', std:'10통과2-01-03'},
  20:{section:'chem',name:'반응식 쓰기', desc:'계수비 = 몰수비', std:'12화학01-03'},
  16:{section:'is1', name:'플래시카드', custom:'flashcard', cards:['bond','group','ion']},
  17:{section:'chem',name:'플래시카드', custom:'flashcard', cards:['ion','order']},
  18:{section:'plus',name:'플래시카드', custom:'flashcard', cards:['precip','orbital']}
};

/* 하위 유형(parent)이면 부모 모드의 이름·아이콘·구역을 따른다 */
function modeRoot(m){ const e=MODES[m]; return e && e.parent ? MODES[e.parent] : e; }
/* modeRoot는 등록 객체를 돌려준다. 탭 활성 비교처럼 번호가 필요한 곳에는 이쪽을 쓸 것. */
function modeRootId(m){ const e=MODES[m]; return e && e.parent ? e.parent : Number(m); }
function sectionOf(m){ const r=modeRoot(m); return r ? r.section : null; }
function modesInSection(secId){
  return Object.keys(MODES).filter(m=>!MODES[m].parent && MODES[m].section===secId).map(Number);
}
function sectionMeta(secId){ return SECTIONS.find(s=>s.id===secId); }
/* 그 구역에서 다루는 이온식만 — reactionsInSection과 같은 규칙(구역 표시가 없으면 전 구역) */
function ionsInSection(secId){
  return IONS_WRITE.filter(i=>!i.sections || !i.sections.length || i.sections.includes(secId));
}
/* 그 구역에서 다루는 반응식만. data.js의 REACTIONS[].sections를 해석하는 곳은 여기 하나다.
   전에는 어느 구역에 있든 16개 전부가 나왔다 — 중학 학생이 앙금 생성 반응의 계수를 맞췄는데,
   정작 이 앱은 앙금을 「심화(시험 범위 아님)」로 분류해 두고 있었다. 같은 앱이 두 말을 한 셈이다.
   구역이 없는 반응(자료를 새로 넣고 표시를 빠뜨린 경우)은 어디에도 안 나오는 게 아니라
   전 구역에 나오게 둔다 — 문제가 통째로 사라지는 것보다 낫고, 아래 검사가 그 사실을 잡는다. */
function reactionsInSection(secId){
  return REACTIONS.filter(r=>!r.sections || !r.sections.length || r.sections.includes(secId));
}
/* 플래시카드는 구역마다 하나씩 있으므로 모드 번호로 판별하면 안 된다 */
function isCardMode(m){ const r=modeRoot(m); return !!(r && r.custom==='flashcard'); }

/* ── 플래시카드 유형 ──
   앞면·뒷면이 각각 무엇인지 여기 한 곳에 적는다. 「먼저 보기」 버튼 라벨도 여기서 나온다.
   전에는 유형과 무관하게 「한글 먼저 / 화학식 먼저」로 고정돼 있어서, 결합 그림 카드에서
   「화학식 먼저」를 누르면 그림(=답)이 먼저 나왔고 앙금 카드는 앞면이 화학식인데
   「한글 먼저」라고 떴다. 유형마다 앞뒤 이름이 다르니 라벨도 유형에서 나와야 한다.

   btn* 은 버튼에 넣기엔 긴 이름을 줄여 쓸 때만 채운다. */
const CARD_TYPES={
  full    :{label:'전체 반응식', front:'한글 반응식',       back:'화학 반응식'},
  reactant:{label:'반응물',      front:'반응물 이름',       back:'반응물 화학식'},
  product :{label:'생성물',      front:'생성물 이름',       back:'생성물 화학식'},
  formula :{label:'화학식',      front:'물질명',            back:'화학식'},
  bond    :{label:'결합 그림',   front:'물질명',            back:'결합 그림'},
  group   :{label:'주기·족',     front:'원소',              back:'주기 · 족'},
  ion     :{label:'이온식',      front:'이온 이름',         back:'이온식'},
  order   :{label:'결합 차수',   front:'물질',              back:'결합 차수'},
  precip  :{label:'앙금',        front:'두 이온을 섞으면?', back:'앙금',        btnFront:'두 이온', btnBack:'결과'},
  orbital :{label:'오비탈',      front:'껍질 · 오비탈',     back:'최대 전자 수'}
};
function cardType(t){ return CARD_TYPES[t] || CARD_TYPES.formula; }

/* 오답노트 배지는 하위 유형까지 보여야 어떤 문제였는지 알 수 있다 — "반응식 맞추기 · 생성물"
   플래시카드는 구역마다 하나씩 있어 이름이 넷 다 「플래시카드」다. 그대로 두면 오답노트
   목록에서 어느 구역 카드인지 구분이 안 되므로 구역명을 덧붙인다 — "플래시카드 · 고2 화학" */
const MODE_NAMES=Object.fromEntries(Object.keys(MODES).map(m=>{
  const r=modeRoot(m), sub=MODES[m].subLabel;
  if(!r) return [m, '모드 '+m];
  const sec=r.custom==='flashcard' ? (sectionMeta(r.section)||{}).label : null;
  return [m, r.name+(sec?' · '+sec:'')+(sub?' · '+sub:'')];
}));
/* 모드마다 이모지를 하나씩 달아 두었었다(🔢 계수, 🧪 반응식, 🧂 이온식 …).
   「이온식이니까 소금」 같은 연결은 그림이 아니라 말장난이고, 스무 개를 늘어놓으면
   그 자체가 「생성된 목록」으로 읽힌다. 탭에는 이미 이름과 설명 줄이 있다 — 그걸로 충분하다. */
