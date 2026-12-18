import type { RuleCategory, RuleChange, SourceLink } from '../types';
import { VERIFIED_AT } from './events';

export const RULES_VERIFIED_AT = VERIFIED_AT;

export const RULE_CATEGORIES: { id: RuleCategory; label: string }[] = [
  { id: 'score', label: '득점' },
  { id: 'grip', label: '잡기' },
  { id: 'penalty', label: '반칙·지도' },
  { id: 'golden', label: '골든스코어' },
];

export const RULE_CATEGORY_LABEL: Record<RuleCategory, string> = {
  score: '득점',
  grip: '잡기',
  penalty: '반칙·지도',
  golden: '골든스코어',
};

const IJF_NEW_RULES: SourceLink = {
  label: 'IJF — Judo Presents the New Rules (2024-12-13)',
  url: 'https://ijf.org/news/judo-presents-the-new-rules',
};
const IJF_REMEMBER: SourceLink = {
  label: 'IJF — New Rules: What to Remember (2024-12-17)',
  url: 'https://ijf.org/news/new-rules-what-to-remember',
};
const IJF_CONFIRMED_2026: SourceLink = {
  label: 'IJF — Rules Confirmed Ahead of a New Season (2026-01-06)',
  url: 'https://ijf.org/news/rules-confirmed-ahead-of-a-new-season',
};
const IJF_SOR_2026: SourceLink = {
  label: 'IJF Refereeing Rules — SOR v21.01.2026 (PDF)',
  url: 'https://78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396.ssl.cf3.rackcdn.com/up/2026/07/IJF_SOR_Refereeing_Rules_Versi-1784287698.pdf',
};
const BJA_2025: SourceLink = {
  label: 'British Judo — 2025 Contest Rules (2025-01-24)',
  url: 'https://www.britishjudo.org.uk/2025-contest-rules-to-be-implemented-from-22nd-february/',
};
const BJA_2026: SourceLink = {
  label: 'British Judo — 2026 Contest Rules (2026-02-11)',
  url: 'https://www.britishjudo.org.uk/2026-contest-rules-to-be-implemented-from-21-february/',
};
const JA_2026: SourceLink = {
  label: 'Judo Australia — IJF Rules Changes Explanation (2026-02)',
  url: 'https://www.ausjudo.com.au/wp-content/uploads/2026/02/2026-JA-Refereeing-IJF-Rules-Changes-Explanation-Feb-26-V1.0.pdf',
};

/** 규칙이 바뀐 큰 흐름 (2024~2026) */
export const RULE_TIMELINE: { date: string; text: string }[] = [
  { date: '2024.12', text: '이스탄불 기술회의에서 2025~2028 사이클 새 경기규칙 발표' },
  { date: '2025.2', text: '파리 그랜드슬램부터 시행 (2025 세계선수권까지 적용 후 검토)' },
  { date: '2026.1', text: 'IJF SOR v21.01.2026 공표 — 소폭 보완(유효 확대·잡기 풀기·시간 끌기 등)' },
  { date: '2026.6', text: '울란바토르 그랜드슬램부터 LA 2028 올림픽까지 규정 고정' },
];

/** 처음 보는 분을 위한 '핵심 변경 Top 5' — 표시 순서대로 */
export const CORE_RULE_IDS: string[] = [
  'yuko-return',
  'head-use',
  'grip-below-belt',
  'grip-breaking-2026',
  'time-wasting-2026',
];

/** 규칙 검색의 인기 키워드 칩 */
export const POPULAR_RULE_KEYWORDS: string[] = ['유효', '잡기', '지도', '골든스코어', '머리', '벨트'];

export const RULES: RuleChange[] = [
  // ───────────── 득점 ─────────────
  {
    id: 'yuko-return',
    category: 'score',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '유효(Yuko) 점수 부활 — 세 번째 득점',
    before:
      '2017년 폐지 이후 유효 점수 없음. 옆·근측면 착지나 5~9초 굳히기는 점수로 인정되지 않았습니다.',
    after:
      '유효 부활. 측면·근측면 착지, 등 윗부분·팔꿈치 옆면·둔부 착지, 5~9초 굳히기(오사에코미)가 유효. 유효는 개수(1·2·3…)만 세며 합산해 절반이 되지는 않습니다.',
    tip: '옆으로 넘어가도 점수를 얻는 길이 열렸습니다. 넘어지는 순간까지 자세를 끌고 가는 마무리와 5초 이상 굳히기 연결을 반복 연습시키세요.',
    sources: [IJF_REMEMBER, BJA_2025],
  },
  {
    id: 'waza-ari-range',
    category: 'score',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '절반(Waza-ari) 인정 범위 확대',
    before:
      '어깨선이 90도 안팎으로 옆을 향해 넘어지는 착지까지가 절반이었습니다.',
    after:
      '어깨선이 90도를 넘어 등 쪽으로 향하되 등 전체가 닿지 않은 착지까지 절반. 등 전체가 닿으면 한판입니다.',
    tip: '등을 보이고 버티는 방어도 이제 절반 이상을 내줄 수 있습니다. 등을 돌려 넘기는 기술의 마무리 각도를 점검하세요.',
    sources: [IJF_NEW_RULES, BJA_2025],
  },
  {
    id: 'yuko-2026-expand',
    category: 'score',
    effective: '2026',
    effectiveLabel: '2026 시즌~',
    title: '유효 한층 확대 — 한쪽 둔부·팔꿈치 착지까지',
    before:
      '2025 시즌에는 두 둔부 착지와 팔꿈치·어깨 옆면이 닿는 측면 착지 등이 유효였습니다.',
    after:
      '한쪽 둔부 착지, 그리고 팔꿈치·팔이 매트에 닿는 측면 착지도 유효로 인정. 단, 배·엉덩이 앞쪽·무릎이 먼저 닿으면 유효가 아닙니다.',
    tip: '한 발로 버티다 옆으로 쓰러지는 상황에서도 점수가 됩니다. 다만 배나 무릎이 먼저 닿는 자세는 무득점이니 낙법 자세를 구분해 지도하세요.',
    sources: [IJF_CONFIRMED_2026, BJA_2026, JA_2026, IJF_SOR_2026],
  },
  {
    id: 'osaekomi-kodokan',
    category: 'score',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '굳히기(오사에코미)는 고도칸 분류 기술로',
    before:
      '눌러서 정지시키기만 하면 어떤 자세라도 오사에코미로 인정되었습니다.',
    after:
      '고도칸(講道館)에 분류된 굳히기 기술 또는 그 변형으로 눌러야 오사에코미 인정. 시간은 5~9초 유효 / 10~19초 절반 / 20초 한판.',
    tip: '케사가타메·요코시오가타메 등 기본 굳히기 형태를 정확히 잡도록 지도하세요. 어정쩡하게 누르면 시간이 가도 점수가 되지 않습니다.',
    sources: [IJF_REMEMBER, IJF_SOR_2026],
  },
  {
    id: 'rising-throw',
    category: 'score',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '굳히기에서 일어나 던지기 — 마주 보지 않아도 가능',
    before:
      '굳히기에서 일어나 던지기는 두 선수가 마주 본 상태에서만 가능했습니다.',
    after:
      '두 선수가 마주 보지 않는 상태에서도 굳히기에서 일어나 던지는 것이 가능해졌습니다.',
    tip: '그라운드에서 일어나 바로 이어지는 전환 기술을 연습시켜 보세요. 상대가 등을 보인 순간에도 던질 수 있습니다.',
    sources: [BJA_2025, JA_2026],
  },

  // ───────────── 잡기 ─────────────
  {
    id: 'grip-below-belt',
    category: 'grip',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '아래 벨트·안쪽 허벅지 위쪽까지 잡기 허용',
    before:
      '벨트 아래 재킷·벨트 잡기는 금지. 다리를 손·팔로 잡거나 걸거나 바지를 잡는 것은 지도였습니다.',
    after:
      '재킷·벨트 아래를 안쪽 허벅지 위쪽까지 잡는 것은 허용(소극적으로 쓰면 지도). 안쪽 허벅지 위쪽 아래를 손·팔로 잡거나 걸거나 바지·다리를 만지면 지도입니다.',
    tip: '깊은 잡기는 허용이지만 상대를 묶어두는 소극적 사용은 지도입니다. 잡으면 바로 공격으로 이어지도록 지도하세요.',
    sources: [IJF_NEW_RULES, IJF_REMEMBER, BJA_2025],
  },
  {
    id: 'grip-inside-sleeve',
    category: 'grip',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '소매 안쪽 잡기 허용 (입식에서 바지 안쪽은 금지)',
    before: '소매·바지 안쪽에 손을 넣어 잡는 것은 금지였습니다.',
    after:
      '입식(tachi-waza)에서 소매 안쪽 잡기는 허용, 바지 안쪽 잡기는 금지(지도). 굳히기(ne-waza)에서는 소매·바지 안쪽 모두 허용.',
    tip: '소매를 깊게 잡아 컨트롤하는 선수가 유리해졌습니다. 반대로 입식에서 바지 안쪽을 잡으면 바로 지도입니다.',
    sources: [IJF_REMEMBER, BJA_2025, IJF_SOR_2026],
  },
  {
    id: 'kumikata-30s',
    category: 'grip',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '잡은 뒤 공격까지 30초 (기존 45초)',
    before: '표준 잡기 후 45초 안에 공격하지 않으면 지도였습니다.',
    after:
      '30초로 단축. 표준 잡기(히다리·쓰리테) 후 30초 안에 공격해야 하며, 비표준 잡기는 잡는 즉시 적극적으로 공격해야 합니다.',
    tip: '스탠딩에서 끌고 가는 시간을 줄이고, 30초 안에 반드시 공격이 나가도록 스파링 타이머를 30초로 맞춰 연습시키세요.',
    sources: [IJF_NEW_RULES, BJA_2025],
  },
  {
    id: 'bear-hug',
    category: 'grip',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '베어허그(포옹) 허용 — 손을 맞잡아 고리만 금지',
    before: '잡기 없이 양팔로 몸을 감싸는 베어허그는 지도였습니다.',
    after:
      '입식에서 베어허그 허용. 단, 양손 또는 양팔을 맞잡아 고리를 만들면 지도입니다.',
    tip: '우라나게·요코구루마·우시로고시 같은 기술의 포옹 잡기는 허용됩니다. 손을 맞잡는 습관만 고치면 됩니다.',
    sources: [IJF_REMEMBER, BJA_2025],
  },
  {
    id: 'grip-breaking-2026',
    category: 'grip',
    effective: '2026',
    effectiveLabel: '2026 시즌~',
    title: '잡기 풀기 완화 — 한 손으로 완전히 풀어도 허용',
    before:
      '2025 시즌: 한 손이든 두 손이든 잡기를 풀고 어떤 잡기도 남기지 않으면 지도였습니다.',
    after:
      '한 손으로 풀고 잡기를 남기지 않는 것은 허용. 두 손으로 풀면서 잡기를 하나도 남기지 않는 경우만 지도입니다.',
    tip: '한 손으로 상대 잡기를 풀고 바로 다시 잡는 플레이가 가능해졌습니다. 양손으로 완전히 털어내는 동작만 피하게 지도하세요.',
    sources: [IJF_CONFIRMED_2026, BJA_2026, IJF_SOR_2026, JA_2026],
  },

  // ───────────── 반칙·지도 ─────────────
  {
    id: 'head-use',
    category: 'penalty',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '머리로 던지기·머리 방어 허용 (청소년부는 지도)',
    before: '머리로 던지거나 머리로 방어하는 것은 반칙승(한판 패)이었습니다.',
    after:
      '시니어·주니어: 머리로 던지기와 머리 방어 허용. 청소년부(카데트): 지도. 머리부터 찍는 다이빙은 여전히 반칙승입니다.',
    tip: '주니어 이상은 머리로 막는 방어가 통합니다. 머리를 내밀며 들어오는 상대를 받아치는 연습을 준비하되, 머리부터 찍는 동작은 즉시 교정하세요.',
    sources: [IJF_REMEMBER, BJA_2025],
  },
  {
    id: 'reverse-seoi',
    category: 'penalty',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '역세이오나게(Reverse seoi-nage) 허용 — 청소년부는 지도',
    before: '역세이오나게는 금지(반칙승)였습니다.',
    after: '시니어·주니어는 허용, 청소년부(카데트)는 지도입니다.',
    tip: '카데트 선수가 역세이오나게를 쓰면 지도가 됩니다. 연령부 구분을 매트 위에서 늘 확인하세요.',
    sources: [IJF_NEW_RULES, BJA_2025, JA_2026],
  },
  {
    id: 'step-out',
    category: 'penalty',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '비의도적 경기장 이탈은 지도 없음',
    before: '경기장 밖으로 나가면 실수라도 지도였습니다.',
    after:
      "비의도적 이탈은 지도 없이 '마테' 후 재개. 의도적 이탈만 지도. 한 선수의 발이 하나라도 안에 있으면 경기장 안으로 간주합니다.",
    tip: '밖으로 밀려나도 지도가 아니니 바로 자세를 잡도록 지도하세요. 다만 일부러 나가는 것은 지도입니다.',
    sources: [IJF_REMEMBER, BJA_2025],
  },
  {
    id: 'kansetsu-combo',
    category: 'penalty',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '던지기와 함께 쓰는 관절기 — 위험도에 따라 지도/반칙승',
    before:
      '입식에서 던지기와 함께 관절기·조르기를 쓰면 위험도와 무관하게 반칙승이었습니다.',
    after:
      '부상 위험이 높고 우케가 벗어날 수 없으면 반칙승. 위험도가 낮고 우케가 벗어날 수 있는 경우(한 팔에 두 손)는 마테 + 지도입니다.',
    tip: '잡고 넘어지며 팔을 꺾는 연결기는 상대가 빠져나올 수 있는지가 기준입니다. 위험한 각도로 꺾으면 바로 반칙승입니다.',
    sources: [IJF_NEW_RULES, IJF_REMEMBER, JA_2026],
  },
  {
    id: 'false-attack',
    category: 'penalty',
    effective: '2025',
    effectiveLabel: '2025 시즌~ (2026 보완)',
    title: '헛공격(가짜 공격) 기준 강화 — 배로 떨어지는 공격도 지도',
    before: '의도 없는 공격, 잡자마자 놓는 공격 등이 헛공격이었습니다.',
    after:
      '현실적으로 던질 가능성이 없는 공격도 헛공격. 배를 깔고 누워 하는 공격은 점수 불인정이며, 배로 계속 떨어지는 선수는 지도 대상입니다.',
    tip: '배를 깔고 버티는 방어는 이제 지도·무득점입니다. 엎드려 피하는 선수에게는 공격 카운트가 어떻게 쌓이는지 확인하세요.',
    sources: [IJF_REMEMBER, BJA_2025, JA_2026],
  },
  {
    id: 'time-wasting-2026',
    category: 'penalty',
    effective: '2026',
    effectiveLabel: '2026 시즌~',
    title: '시간 끌기 — 첫 번째는 경고, 두 번째부터 지도',
    before: '마테 후 시간을 끄는 복도·머리·벨트 정리 행동에 바로 지도였습니다.',
    after:
      '처음은 경고(손바닥으로 제자리를 가리킨 뒤 손가락 1), 두 번째부터 지도. 일어나지 않기, 시작 위치로 즉시 돌아가지 않기, 머리·복도·벨트를 오래 정리하기 등이 대상.',
    tip: "심판이 손바닥으로 자리를 가리키고 손가락 1을 들어 경고를 줍니다. 선수가 이 신호를 알면 억울하게 지도를 받지 않습니다.",
    sources: [IJF_CONFIRMED_2026, BJA_2026, IJF_SOR_2026, JA_2026],
  },
  {
    id: 'ushiro-sangaku-2026',
    category: 'penalty',
    effective: '2026',
    effectiveLabel: '2026 시즌~',
    title: '우시로산카쿠(뒤 삼각) — 목·척추 압박은 반칙승',
    before:
      '굳히기에서 뒤 삼각 잡기는 허용. 단, 목·척추를 위험하게 압박하면 일반 위험 행위 조항으로 반칙승이었습니다.',
    after:
      '굳히기에서 목·척추에 압박을 주는 우시로산카쿠는 명시적으로 반칙승. 조르기·관절기로 이어지는 우시로산카쿠는 허용입니다.',
    tip: '뒤에서 삼각으로 목을 누르는 형태만 정확히 교정하세요. 같은 자세라도 조르기·꺾기로 들어가면 허용됩니다.',
    sources: [BJA_2026, IJF_SOR_2026, JA_2026],
  },
  {
    id: 'kata-sankaku-2026',
    category: 'penalty',
    effective: '2026',
    effectiveLabel: '2026 시즌~',
    title: '카타산카쿠(목+어깨 잡기)로 던지기 — 위험 낮으면 지도',
    before: '카타산카쿠 잡기로 던지면 반칙승이었습니다.',
    after:
      '목·척추 위험이 낮은 카타산카쿠 던지기는 지도, 위험도가 높으면 반칙승. 굳히기에서 다리로 상대 몸을 막으면 반칙승입니다.',
    tip: '가볍게 들어 올려 넘기는 정도는 지도, 목을 거는 위험한 형태는 반칙승입니다. 청소년부는 사용 자체를 피하게 지도하세요.',
    sources: [BJA_2026, IJF_SOR_2026],
  },
  {
    id: 'injury-treatment-2026',
    category: 'penalty',
    effective: '2026',
    effectiveLabel: '2026 시즌~',
    title: '부상 치료는 부위와 무관하게 전체 2회까지',
    before: '부위별로 최대 2회까지 치료를 받을 수 있었습니다.',
    after:
      '부위와 상관없이 전체 2회까지만 치료 허용. 3번째 치료가 필요하면 기권승으로 경기가 끝납니다.',
    tip: '같은 부위라고 반복 치료를 기대할 수 없습니다. 경기 전 테이핑과 상처를 미리 점검하세요.',
    sources: [BJA_2026, JA_2026],
  },
  {
    id: 'non-combativity-2026',
    category: 'penalty',
    effective: '2026',
    effectiveLabel: '2025~2026 보완',
    title: '소극적 경기 판정 — 입식·굳히기 공격 모두 인정',
    before:
      '소극적 경기(비전투) 지도는 입식에서의 공격(던지기 시도)을 중심으로 판정했습니다.',
    after:
      '입식·굳히기의 실제 공격을 모두 공격으로 인정. 점수 가능성이 있는 공격이어야 하며, 밀고 당기기만 하는 굳히기는 인정되지 않습니다.',
    tip: '굳히기 중에도 적극적인 공격이 지도 회피에 도움이 됩니다. "의미 있는 공격"이 되도록 하프가드 탈출·전환 공격을 반복하세요.',
    sources: [BJA_2026, JA_2026, IJF_REMEMBER],
  },

  // ───────────── 골든스코어 ─────────────
  {
    id: 'gs-osaekomi-5s',
    category: 'golden',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '골든스코어에서 오사에코미 5초 = 유효 승리',
    before:
      '골든스코어에서는 굳히기 20초(한판), 10~19초(절반)만 승부를 갈랐고 5~9초는 점수가 없었습니다.',
    after:
      "골든스코어에서 오사에코미 5초가 되면 유효가 선언되며 경기가 끝납니다. 심판은 '유효, 그만!'을 선언합니다.",
    tip: '골든스코어에서는 굳히기에 들어가는 즉시 5초를 세세요. 늦게 눌러도 5초를 채우면 승리입니다.',
    sources: [IJF_SOR_2026, BJA_2025],
  },
  {
    id: 'gs-yuko-wins',
    category: 'golden',
    effective: '2025',
    effectiveLabel: '2025 시즌~',
    title: '골든스코어도 유효로 끝난다',
    before: '골든스코어는 절반 또는 한판 점수로만 끝났습니다.',
    after:
      '유효·절반·한판 어느 기술점수든 골든스코어를 끝냅니다. 시간 제한은 없고, 정규시간의 점수와 지도는 그대로 이어집니다.',
    tip: '골든스코어에서 작은 옆 착지나 3점이면 끝날 수 있습니다. 첫 공격을 아끼지 말고 유효를 노리는 공격을 지도하세요.',
    sources: [IJF_SOR_2026, BJA_2025],
  },
];
