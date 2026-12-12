// 진로·진학 방향 (계열·학과·진학 경로) → 기본 공부법·활동·커리큘럼과 로드맵 탭 만들기
// window.SRT = { PATHS, FIELDS, SRC, section(report), genPlan(track, student), keyOf(track), formHTML, bindForm, readForm, ... }
// 학과·관심 분야·관심 직업 자료는 majors.js(window.SRM), 대학별 검정고시 환산은 univs.js(window.SRU)
// 원칙: 입시 사실은 모두 출처(자료·쪽)를 단다. 출처 없는 공부법·활동 추천은 '리뉴젠 제안'으로 표시한다.
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arr = (v) => (Array.isArray(v) ? v : []);
  const pad = (n) => String(n).padStart(2, "0");

  // ── 출처 ──
  const SRC = {
    k29: { title: "한국대학교육협의회, 「2029학년도 대학입학전형기본사항」(2026.11)", url: "" },
    k29d: { title: "「2029 대입전형기본사항 신·구 대조표(전년 대비)」", url: "" },
    yrec: { title: "성평등가족부·한국청소년상담복지개발원, 「2026 청소년생활기록부 청소년 가이드북」", url: "" },
    yact: { title: "한국청소년활동진흥원, 「2026 역량기반 청소년활동 가이드북」", url: "" },
    moe28: { title: "교육부, 2028 대학입시제도 개편 확정안 브리핑 (2023.12.27)", url: "https://www.korea.kr/briefing/policyBriefingView.do?newsId=156607888" },
    alt: { title: "찾기쉬운 생활법령정보 · 대안학교의 종류와 학력 인정", url: "https://www.easylaw.go.kr/CSA/template/hwp/csm/746/4-1-1-5/parsed/content.view.html" },
    sen: { title: "서울특별시교육청 · 고등학교 전·편입학 업무흐름도 및 자주하는 질문(FAQ)", url: "https://www.sen.go.kr/resources/www/data/서울특별시교육청 총무과_고등학교 전·편입학 업무흐름도 및 자주하는 질문(FAQ).pdf" },
    seoul: { title: "서울신문 · 검정고시 출신도 수시 지원 가능 (2025.10.10)", url: "https://m.seoul.co.kr/news/2025/10/10/20251010500141" },
  };
  const SHORT = { k29: "2029 대입전형기본사항", k29d: "2029 신·구 대조표", yrec: "청소년생활기록부 가이드북", yact: "역량기반 청소년활동 가이드북", moe28: "교육부 2028 대입개편", alt: "생활법령 대안학교", sen: "서울시교육청 편입학 FAQ", seoul: "서울신문 2025.10.10" };
  // 학과별 권장과목 출처 (majors.js)
  const MJ = window.SRM || null;
  if (MJ) Object.entries(MJ.SRC).forEach(([k, v]) => { SRC[k] = { title: v.title, url: v.url }; SHORT[k] = v.short; });
  // f(글, "k29", "p.40") → 사실(출처 있음) / d(글) → 리뉴젠 제안
  const f = (t, s, p = "") => ({ t, s, p });
  const d = (t) => ({ t, s: "" });

  // 공통 사실 (여러 경로가 같이 씀)
  const C = {
    csat28: f("2028학년도 수능부터 선택과목이 없어집니다. 국어·수학은 모두 같은 문제를 풀고, 사회·과학은 통합사회·통합과학으로 봅니다. 심화수학은 수능에 넣지 않기로 했습니다.", "moe28"),
    korhist: f("한국사는 수능 필수 과목입니다.", "k29", "p.31"),
    susi6: f("수시는 모든 전형을 합쳐 최대 6번 지원할 수 있습니다.", "k29", "p.40"),
    jungsi3: f("정시는 가·나·다 군마다 1번씩 지원할 수 있습니다.", "k29", "p.40~41"),
    susiBlock: f("수시에 합격하면(등록하지 않아도) 정시·추가모집에 지원할 수 없습니다.", "k29", "p.41~42"),
    minGrade: f("수시에서 수능은 '최저학력기준'으로만 쓰고, 기준은 등급으로 정합니다.", "k29", "p.31"),
    noShow: f("2029학년도부터 면접·논술·실기·수능을 반영하는 전형에서 그 시험을 보지 않으면 불합격(부적격) 처리됩니다.", "k29", "p.6"),
    neis: f("검정고시 출신도 대입전형자료를 대학에 온라인으로 보낼 수 있습니다. 나이스 대국민서비스(neis.go.kr)에서 직접 신청합니다.", "k29", "p.31"),
    noSelfIntro: f("자기소개서는 받지 않습니다(일부 특별전형 제외).", "k29", "p.32"),
    gedOK: f("장애인 등·기초생활수급자·차상위·한부모 특별전형은 검정고시 출신이라는 이유로 지원을 막을 수 없습니다.", "k29", "p.15, p.19"),
    noLocal: f("지역균형(학교장 추천), 지역인재·농어촌(해당 지역·학교에서 고교 과정 이수) 전형은 학교를 다녀야 하는 조건이라, 검정고시생은 지원이 어렵다고 봅니다(조건을 바탕으로 한 해석).", "k29", "p.15, p.21"),
    gedTrack: f("'검정고시 출신자'·'대안학교 출신자' 전형은 대학이 스스로 정할 수 있는 전형의 예시입니다. 실제로 있는지는 대학마다 모집요강을 확인해야 합니다.", "k29", "p.12"),
    gedConv: f("학생부교과전형에서는 대학마다 검정고시 점수를 내신 등급으로 바꿔 계산합니다(예: 한 대학은 100점=3등급, 95점 이상=4등급). 바꾸는 방법이 대학마다 달라 미리 확인해야 합니다.", "seoul"),
    subDoc: f("학생부종합전형에서 학생부가 없는 사람은 ① 대학별 '학교생활기록부 대체서식' 또는 ② 청소년생활기록부를 냅니다.", "yrec", "p.5"),
    yrecUnis: f("청소년생활기록부를 받는 대학은 국립 8곳·사립 9곳입니다(2026년 5월 기준, 늘어날 예정). 별도 전형이나 합격 비율은 없고 재학생과 같은 기준으로 뽑습니다.", "yrec", "p.8, p.17"),
    yrecReg: f("청소년생활기록부를 쓰려면 원서를 내는 해 2월 28일까지 꿈드림(학교밖청소년지원센터)에 등록하고, 정해진 기간에 신청서·동의서를 내야 합니다.", "yrec", "p.7"),
    yrecRange: f("기록되는 활동은 원서 내는 해를 기준으로 최대 3년치, 원서 내는 해는 8월 31일까지입니다. 센터 프로그램 중 3회기 이상 또는 총 12시간 이상인 것만 적히고, 개인이 한 봉사는 적히지 않습니다.", "yrec", "p.9~12"),
    yrecGed: f("청소년생활기록부 '학업노력상황'에는 고졸 검정고시 과목별 노력과 성장이 기록됩니다.", "yrec", "p.13"),
    yrecTip: f("프로그램이 끝나면 바로 활동 소감문을 쓰고, 소감문이 쌓이면 진로와 연결해 자기평가서로 정리하라고 안내합니다.", "yrec", "p.14~15"),
    dream: f("꿈드림에서는 검정고시 대비반, 수능 모의평가 응시료 지원, 1:1 학습 멘토링, 검정고시·정시 성적 분석 컨설팅, 모의면접을 지원합니다(센터마다 다름).", "yrec", "p.4"),
    eduRec: f("학교생활기록부 작성 기준일은 2029학년도 수시 2028.8.31., 정시 2028.11.30.입니다.", "k29", "p.30"),
  };

  // ── 진학 경로 ──
  const PATHS = {
    ged_csat: {
      name: "정시", short: "정시", ged: true,
      desc: "고졸 검정고시로 학력을 얻고, 수능 점수로 정시에 지원하는 길입니다. 성적 하나로 승부하므로 수능 과목 실력이 가장 중요합니다.",
      facts: [C.csat28, C.korhist, C.jungsi3, C.susiBlock, C.neis, C.dream],
      todo: [d("고졸 검정고시는 수능 원서 전에 끝내 두고, 그 뒤로는 수능 과목에 시간을 모읍니다."), d("6월·9월 모의평가를 꼭 보고, 점수로 지원 가능한 대학 범위를 정합니다."), d("수시를 함께 쓰려면 수시 합격 시 정시에 못 가는 점을 생각해 '정시보다 확실히 좋은 대학'만 씁니다.")],
    },
    ged_susi0: {
      name: "검정고시 (수시)", short: "검정·수시", ged: true, susi: true, nomin: true,
      desc: "검정고시 성적을 내신처럼 쓰는 교과전형, 학생부 대신 대체서식·청소년생활기록부로 보는 종합전형에 수능 최저학력기준이 없는 전형 위주로 지원하는 길입니다. 검정고시 점수와 활동 기록이 가장 중요합니다.",
      facts: [C.susi6, C.gedConv, C.subDoc, C.yrecUnis, C.yrecReg, C.yrecRange, C.yrecGed, C.noSelfIntro, C.noLocal, C.gedTrack, C.gedOK, C.neis],
      todo: [d("검정고시는 '합격'보다 '높은 점수'가 중요합니다. 대학 환산 기준(예: 100점=3등급)을 보고 목표 점수를 과목별로 정합니다."), d("수능 최저학력기준이 없는 대학·전형을 먼저 찾아 지원 후보로 정합니다(모집요강에서 확인)."), d("종합전형을 쓸 학생은 꿈드림에 일찍 등록해, 희망 전공과 이어지는 프로그램에 3회기 이상 꾸준히 참여하고 소감문을 남깁니다."), d("지원할 대학 6곳을 정한 뒤, 대학마다 검정고시 환산 방식·대체서식·면접 여부를 표로 정리합니다.")],
    },
    ged_susi: {
      name: "검정고시 + 수능최저 (수시)", short: "검정·수시(최저)", ged: true, susi: true,
      desc: "검정고시 성적을 내신처럼 쓰는 교과전형, 학생부 대신 대체서식·청소년생활기록부로 보는 종합전형, 논술전형에 지원하는 길입니다. 수능 최저학력기준을 맞추는 것도 함께 준비합니다.",
      facts: [C.susi6, C.gedConv, C.subDoc, C.yrecUnis, C.yrecReg, C.yrecRange, C.yrecGed, C.minGrade, C.noShow, C.noSelfIntro, C.noLocal, C.gedTrack, C.gedOK, C.neis],
      todo: [d("검정고시는 '합격'보다 '높은 점수'가 중요합니다. 대학 환산 기준(예: 100점=3등급)을 보고 목표 점수를 과목별로 정합니다."), d("종합전형을 쓸 학생은 꿈드림에 일찍 등록해, 희망 전공과 이어지는 프로그램에 3회기 이상 꾸준히 참여하고 소감문을 남깁니다."), d("지원할 대학 6곳을 정한 뒤, 대학마다 검정고시 환산 방식·대체서식·수능 최저를 표로 정리합니다.")],
    },
    school: {
      name: "일반고 복학·편입", short: "복학", school: true,
      desc: "일반 고등학교로 돌아가 내신과 학교생활기록부로 대학에 가는 길입니다. 학교장 추천(지역균형) 같은 재학생 전형도 다시 쓸 수 있습니다.",
      facts: [f("재입학은 다녔던 학교로 돌아가는 것으로 학교장이 허락합니다. 편입학은 사는 지역의 다른 고등학교에 들어가는 것입니다.", "sen"), f("자퇴한 학년보다 윗학년으로는 들어갈 수 없습니다. 예를 들어 1학년 때 자퇴했으면 고졸 검정고시에 합격했어도 1학년으로 편입합니다.", "sen"), f("편입학 신청은 자퇴한 다음 학년도 시작일부터 자퇴일 전날까지입니다(서울 기준, 지역마다 확인).", "sen"), f("고교 내신은 5등급제로 바뀌고, 절대평가와 상대평가 성적이 함께 적힙니다(2025년 고1부터).", "moe28"), C.csat28, C.eduRec, f("지역균형 전형은 학교장 추천이 지원 자격입니다.", "k29", "p.21")],
      todo: [d("복학할 학교와 학년을 먼저 교육청·학교에 확인합니다(자퇴 학년, 신청 기간)."), d("복학 전 남은 기간에는 그 학년 교과서 진도를 미리 따라잡고, 내신 시험 방식(수행평가·서술형)에 익숙해집니다."), d("복학 뒤에는 내신 5등급제에 맞춰 과목마다 학기별 목표 등급을 정합니다.")],
    },
    alt_cert: {
      name: "학력인정 대안학교", short: "인정대안", alt: true,
      desc: "교육청 인가(학력인정)를 받은 대안학교를 졸업하면 고등학교 졸업 학력이 인정되어, 검정고시 없이 대학에 지원할 수 있습니다.",
      facts: [f("인가(학력인정) 대안학교를 졸업하면 고졸 학력이 인정되어 검정고시가 필요 없습니다. 수업 연한은 고등 3년, 수업일수는 해마다 180일 이상입니다.", "alt"), C.gedTrack, C.csat28, C.susi6, C.minGrade],
      todo: [d("학교가 학교생활기록부를 대학에 어떻게 보내는지(나이스 연계 여부)와 내신 산출 방식을 학교에 먼저 확인합니다."), d("대안학교 프로젝트·탐구 활동을 희망 전공과 이어지게 고르고, 결과물을 모아 둡니다."), d("수능 최저나 정시를 생각하면 학교 과정과 별도로 수능 과목 공부 시간을 매주 정해 둡니다.")],
    },
    alt_none: {
      name: "미인정 대안학교 (+검정고시)", short: "미인정대안", alt: true, ged: true, susi: true,
      desc: "학력이 인정되지 않는 대안학교에서는 졸업해도 학력이 생기지 않으므로 고졸 검정고시를 함께 봅니다. 대학 지원은 검정고시생과 같은 방식(정시·수시)입니다.",
      facts: [f("미인가 대안학교는 국가 학력 인증이 안 되므로, 학력이 필요하면 검정고시를 봐야 합니다.", "alt"), C.subDoc, f("청소년생활기록부에는 꿈드림 센터가 주최·주관한 프로그램만 적힙니다. 다른 기관(대안학교 포함) 활동이 많으면 대학별 대체서식을 생각해 보라고 안내합니다.", "yrec", "p.11, p.17"), C.gedConv, C.csat28, C.susi6, C.noLocal, C.gedTrack],
      todo: [d("대안학교 일정 안에 검정고시 준비 시간을 따로 잡습니다(4월·8월 시험)."), d("대안학교 프로젝트 결과물·활동 기록을 학기마다 정리해 두면, 대학 대체서식이나 면접에서 쓸 수 있습니다."), d("수시로 갈지 정시로 갈지 고3 시작 전까지 정합니다.")],
    },
  };

  // ── 계열 (공부법·활동은 '리뉴젠 제안', 활동 이름의 역량·영역은 역량기반 청소년활동 가이드북의 분류를 따름) ──
  const FIELDS = {
    hum: { name: "인문", ex: "국어국문·영어영문·사학·철학·언어", focus: ["국어", "영어", "사회"],
      methods: [["국어", "매일 비문학 지문 2개와 문학 1개를 풀고, 지문마다 핵심을 한 줄로 요약합니다.", "주 1회 긴 글(칼럼·고전 한 장)을 읽고 400자로 요약과 내 생각을 씁니다."], ["영어", "하루 단어 30개와 독해 5지문, 틀린 지문은 문장을 직접 해석해 노트에 적습니다."], ["사회·한국사", "시대 흐름표와 개념 지도를 직접 그려 보고, 한 단원이 끝나면 빈 종이에 다시 그려 봅니다."]],
      acts: ["독서 토론 모임 (의사소통·비판적 사고 / 자기(인성)계발 영역)", "지역 역사·문화 탐방과 기록 (교류활동 영역)", "글쓰기·서평 꾸준히 모으기"],
      topics: ["좋아하는 작가 두 명의 작품 비교", "우리 지역 말(방언)과 이름 조사"] },
    soc: { name: "사회", ex: "행정·정치외교·사회학·심리·미디어·법", focus: ["국어", "사회", "영어"],
      methods: [["통합사회", "뉴스 한 건을 읽고 교과 개념(인권·시장·정의 등)과 연결하는 메모를 주 3회 씁니다."], ["국어", "논설문·사설을 읽고 주장-근거-반론을 표로 나눕니다."], ["수학", "확률과 통계를 꾸준히 해 두면 자료 해석과 수능 모두에 도움이 됩니다."]],
      acts: ["청소년 참여기구·토론 활동 (사회정서·진로개발·의사소통·비판적 사고와 이어지는 참여·토론형)", "생활 속 문제 설문조사 프로젝트 (프로젝트형)", "꾸준한 자원봉사 (자원봉사 영역)"],
      topics: ["청소년 스마트폰 사용 시간 설문 분석", "지역 문제 하나를 골라 해결 방안 제안서"] },
    biz: { name: "상경", ex: "경영·경제·회계·무역", focus: ["수학", "영어", "사회"],
      methods: [["수학", "함수·수열·확률 개념을 탄탄히 하고 하루 20문제씩 풀며 오답 이유를 적습니다."], ["통합사회(경제)", "경제 기사 주 2회를 읽고 그래프 하나를 골라 무엇을 뜻하는지 설명합니다."], ["영어", "경제·경영 관련 쉬운 영어 기사로 독해 연습을 합니다."]],
      acts: ["창업·마케팅 프로젝트 (창의력·협업, 기업가정신을 다룬 '에코 마케터' 같은 프로젝트형 활동)", "용돈·가계부 기록을 표와 그래프로 분석", "지역 가게 인터뷰·조사"],
      topics: ["우리 동네 가게의 가격 전략 비교", "중고 거래 앱이 바꾼 소비 습관"] },
    edu: { name: "교육", ex: "교대·사범대(국어·수학·영어교육 등)", focus: ["국어", "수학", "영어", "사회", "과학"],
      methods: [["전 과목", "교대·사범대는 여러 과목을 고르게 보는 경우가 많아 약한 과목을 남기지 않습니다(대학마다 확인)."], ["가르치며 배우기", "배운 단원을 동생이나 친구에게 10분 동안 설명해 보고, 막힌 부분을 다시 공부합니다(주 2회)."]],
      acts: ["학습 멘토링·공부방 봉사 (자원봉사 영역)", "아이들 돌봄·교육 봉사", "꿈드림 멘토링 참여"],
      topics: ["내가 공부법을 바꿔 성적이 오른 경험 정리", "또래 가르치기가 이해에 주는 효과"] },
    nat: { name: "자연", ex: "수학·물리·화학·생명과학·통계", focus: ["수학", "과학"],
      methods: [["수학", "개념 → 기본 문제 → 기출 순서로, 하루 2시간 이상, 틀린 문제는 3일 뒤 다시 풉니다."], ["통합과학", "단원마다 핵심 원리를 그림으로 설명해 보고, 실험 원리를 말로 풀어 봅니다."]],
      acts: ["과학 탐구 프로젝트 (과학/정보 영역)", "생태·날씨 관찰 일지 (환경 보존 영역)", "과학관·대학 실험실 체험"],
      topics: ["물의 정수 실험과 결과 비교", "동네 하천 생물 관찰 기록"] },
    eng: { name: "공학", ex: "기계·전기전자·컴퓨터·건축·화공", focus: ["수학", "과학"],
      methods: [["수학", "함수·미적분 개념을 가장 먼저, 하루 2시간 이상 꾸준히 합니다."], ["통합과학", "힘과 운동, 에너지, 전기 단원을 깊게 공부합니다."], ["코딩(교과 밖)", "주 2회 1시간씩 파이썬 같은 쉬운 언어로 작은 프로그램을 만들어 봅니다."]],
      acts: ["메이커·코딩 동아리 (과학/정보 영역, 창의력·협업·디지털 시민성)", "로봇·앱·생활용품 만들기 프로젝트", "공학 박람회·대학 체험"],
      topics: ["집 안 전기 사용량 측정과 절약 방법", "생활 불편을 해결하는 간단한 앱 설계"] },
    med: { name: "의약·보건", ex: "의·치·한의·약·간호·보건", focus: ["수학", "과학", "국어"],
      methods: [["통합과학", "생명·물질 단원을 깊게 공부하고, 개념을 그림과 표로 정리합니다."], ["수학", "의약 계열은 높은 점수가 필요해 수학 기본기를 빠르게 끝내고 기출을 많이 풉니다."], ["국어", "비문학(과학 지문) 읽기를 매일 합니다."]],
      acts: ["보건·건강 관련 봉사 (건강/보건 영역)", "생명윤리 토론 (비판적 사고)", "응급처치 교육 이수"],
      topics: ["청소년 수면 습관과 건강 조사", "약 복용 안내문 이해도 조사"],
      caution: [f("의·한의·치·약·간호 계열 지역인재 전형은 해당 지역 고교에서 과정을 마쳐야 하는 조건이 있어, 검정고시생은 해당이 어렵다고 봅니다(조건을 바탕으로 한 해석).", "k29", "p.21")] },
    art: { name: "예체능", ex: "미술·음악·체육·디자인·연극영화", focus: ["국어", "영어"],
      methods: [["실기", "실기 준비 시간을 주 단위로 먼저 정하고, 남은 시간에 학과 공부를 넣습니다."], ["국어·영어", "예체능 계열은 국어·영어를 반영하는 경우가 많으니(대학마다 확인) 두 과목 기본기를 꾸준히 합니다."]],
      acts: ["작품·공연 포트폴리오 정리 (문화/예술 영역)", "공모전·대회 참가", "지역 문화 행사 봉사"],
      topics: ["내 작품의 주제와 변화 과정 기록", "좋아하는 작가·선수의 연습 방법 분석"],
      caution: [f("체육특기자 전형은 학생부(교과 성적·출석 등)를 반드시 반영합니다. 검정고시생을 어떻게 보는지는 대학에 확인이 필요합니다.", "k29", "p.24")] },
    undecided: { name: "미정", ex: "아직 정하지 않음", focus: ["국어", "수학", "영어"],
      methods: [["국어·수학·영어", "어느 계열로 가도 필요한 세 과목 기본기를 먼저 다집니다."], ["진로 찾기", "한 달에 하나씩 관심 분야 책·영상을 보고 '좋았던 점/맞지 않는 점'을 적습니다."]],
      acts: ["직업적성검사·진로 상담 (꿈드림 진로·직업 지원)", "직업/진로 영역 체험 활동 (진로개발 역량)", "학과 체험·대학 탐방"],
      topics: ["관심 직업 3개 인터뷰·조사", "내가 잘하는 것과 좋아하는 것 목록"] },
  };
  const YEARS = () => { const y = new Date().getFullYear(); return Array.from({ length: 6 }, (_, k) => y + 1 + k); };
  // 관심 분야는 고른 경우에만 키 끝에 붙인다 (예전에 만든 맞춤 내용의 키가 그대로 맞도록)
  const keyOf = (t) => (t && t.path ? [t.path, t.field || "", (t.major || "").trim(), t.year || "", t.ged || ""].join("|") + (arr(t.interests).length ? "|" + arr(t.interests).join(",") : "") : "");
  const MAX_INT = 3;
  // '진로 적성' 칸에서 관심 직업 줄만 뽑기 (예: "관심 직업: 경찰관, 소방관")
  const jobsFromCareer = (s) => { const m = /(?:관심|희망)\s*직업\s*[:：]\s*([^\n]+)/.exec(String(s || "")); return m ? m[1].trim() : ""; };

  // ── 입력 칸 (자료 입력 화면) ──
  function formHTML(t) {
    t = t || {};
    const opt = (list, cur) => list.map(([k, l]) => `<option value="${k}" ${k === cur ? "selected" : ""}>${esc(l)}</option>`).join("");
    const ints = arr(t.interests);
    return `<p class="note" style="margin:4px 0 0">고르면 리포트에 '진로·진학 맞춤 학습'(학과별 공부 방향·학기별 커리큘럼 포함)이 생기고, 로드맵 편집에서 이 방향으로 로드맵 탭을 만들 수 있습니다. 바꾸면 그날 밤 자동 작업이 이 학생 점수에 맞게 다듬습니다.</p>
      <div class="grid3">
        <div><label class="f" for="tr_path">진학 경로</label><select class="i" id="tr_path"><option value="">선택 안 함</option>${opt(Object.entries(PATHS).map(([k, v]) => [k, v.name]), t.path)}</select></div>
        <div><label class="f" for="tr_field">계열</label><select class="i" id="tr_field"><option value="">선택</option>${opt(Object.entries(FIELDS).map(([k, v]) => [k, `${v.name} (${v.ex})`]), t.field)}</select></div>
        <div><label class="f" for="tr_major">희망 학과 <small>몰라도 됨</small></label><input class="i" id="tr_major" list="tr_majors" autocomplete="off" value="${esc(t.major || "")}" placeholder="예: 간호학과">${MJ ? `<datalist id="tr_majors">${MJ.names().map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist>` : ""}<div class="tr-hint" id="tr_mhint"></div></div>
      </div>
      ${MJ ? `<label class="f">관심 분야 <small>${MAX_INT}개까지, 학과를 아직 못 정했을 때 고르면 분야별로 비교해 보여 줍니다</small></label>
      <div class="trint" id="tr_ints">${Object.entries(MJ.INTERESTS).map(([k, l]) => `<label class="${ints.includes(k) ? "on" : ""}"><input type="checkbox" value="${k}" ${ints.includes(k) ? "checked" : ""}>${esc(l)}</label>`).join("")}</div>
      <label class="f" for="tr_jobs">관심 직업 <small>쉼표로 구분, 비우면 '진로 적성' 칸의 '관심 직업:' 줄을 씀</small></label><input class="i" id="tr_jobs" value="${esc(t.jobs || "")}" placeholder="예: 간호사, 응급구조사">
      <div class="tr-hint" id="tr_jhint"></div>` : ""}
      <div class="grid3">
        <div><label class="f" for="tr_year">목표 입학 학년도</label><select class="i" id="tr_year"><option value="">선택</option>${opt(YEARS().map((y) => [String(y), `${y}학년도 (${y - 1}년 11월 수능)`]), String(t.year || ""))}</select></div>
        <div><label class="f" for="tr_ged">고졸 검정고시</label><select class="i" id="tr_ged">${opt([["", "모름"], ["done", "전 과목 합격"], ["part", "일부 과목 합격"], ["todo", "아직"], ["na", "해당 없음"]], t.ged || "")}</select></div>
        <div><label class="f" for="tr_note">메모 <small>선택</small></label><input class="i" id="tr_note" value="${esc(t.note || "")}" placeholder="예: 정시도 함께 고민 중"></div>
      </div>`;
  }
  // 입력 화면에서 바로 보이는 도움말: 학과를 찾았는지, 관심 직업으로 찾은 학과 (누르면 희망 학과에 들어감)
  function bindForm(box) {
    if (!box || !MJ) return;
    const $ = (id) => box.querySelector("#" + id) || document.getElementById(id);
    const major = $("tr_major"), field = $("tr_field"), jobs = $("tr_jobs"), ints = $("tr_ints");
    const career = document.getElementById("career");
    const upMajor = () => {
      const h = $("tr_mhint"); if (!h) return;
      const v = major.value.trim(), m = MJ.find(v);
      if (!v) { h.textContent = ""; return; }
      if (!m) { h.innerHTML = `<span class="mute">학과 목록에 없어 계열 기본 내용으로 안내합니다.</span>`; return; }
      const F = FIELDS[m.field];
      h.innerHTML = `학과 맞춤 안내: <b>${esc(m.name)}</b> (${esc(F ? F.name : "")} 계열)${field.value && field.value !== m.field && field.value !== "undecided" ? ` <span class="warn">고른 계열과 다릅니다</span>` : ""}`;
      if (!field.value || field.value === "undecided") field.value = m.field;
    };
    const upJobs = () => {
      const h = $("tr_jhint"); if (!h) return;
      const text = (jobs && jobs.value.trim()) || jobsFromCareer(career && career.value);
      const hits = MJ.fromJobs(text).slice(0, 6);
      h.innerHTML = hits.length ? `관심 직업으로 찾은 학과 (누르면 희망 학과에 넣음): ${hits.map((x) => `<button type="button" class="chipbtn" data-m="${esc(x.major.name)}">${esc(x.major.name)} <small>${esc(x.words.join("·"))}</small></button>`).join(" ")}` : text ? `<span class="mute">관심 직업과 이어지는 학과를 목록에서 찾지 못했습니다.</span>` : "";
    };
    major.addEventListener("input", upMajor);
    if (jobs) jobs.addEventListener("input", upJobs);
    if (career) career.addEventListener("input", upJobs);
    box.addEventListener("click", (e) => { const b = e.target.closest(".chipbtn"); if (!b) return; major.value = b.dataset.m; upMajor(); });
    if (ints) ints.addEventListener("change", (e) => {
      const on = [...ints.querySelectorAll("input:checked")];
      if (on.length > MAX_INT) e.target.checked = false;
      ints.querySelectorAll("label").forEach((l) => l.classList.toggle("on", l.querySelector("input").checked));
    });
    upMajor(); upJobs();
  }
  function readForm(prev) {
    const v = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ""; };
    const t = { path: v("tr_path"), field: v("tr_field"), major: v("tr_major"), year: v("tr_year") ? +v("tr_year") : "", ged: v("tr_ged"), note: v("tr_note") };
    const box = document.getElementById("tr_ints");
    const ints = box ? [...box.querySelectorAll("input:checked")].map((x) => x.value).slice(0, MAX_INT) : arr(prev && prev.interests);
    if (ints.length) t.interests = ints;
    const jobs = (document.getElementById("tr_jobs") ? v("tr_jobs") : (prev && prev.jobs) || "") || jobsFromCareer(v("career"));
    if (jobs) t.jobs = jobs;
    if (!t.path && !t.field && !t.major && !ints.length && !jobs) return null;
    t.pending = !prev || keyOf(prev) !== keyOf(t) ? true : !!prev.pending;
    return t;
  }

  // ── 리포트 칸 ──
  const cite = (x) => (x.s ? `<span class="tsrc">${esc(SHORT[x.s] || x.s)}${x.p ? " " + esc(x.p) : ""}</span>` : `<span class="tsrc d">리뉴젠 제안</span>`);
  const li = (list) => `<ul class="tli">${arr(list).map((x) => `<li>${esc(x.t)} ${cite(x)}</li>`).join("")}</ul>`;
  function schedule(t) {
    const Y = +t.year, P = PATHS[t.path];
    if (!Y || !P) return "";
    const exact = Y === 2029;
    const rows = [];
    if (P.ged && t.ged !== "done" && t.ged !== "na") rows.push([`${Y - 2}년 4·8월 또는 ${Y - 1}년 4월`, "고졸 검정고시 합격(원서 전에)", "", "리뉴젠 제안"]);
    if (P.susi && t.path !== "alt_cert") rows.push([`${Y - 1}년 2월 28일까지`, "꿈드림 등록 (청소년생활기록부를 쓸 경우)", "yrec p.7"]);
    if (P.susi && t.path !== "alt_cert") rows.push([`${Y - 1}년 8월 31일까지`, "청소년생활기록부에 적히는 활동 마감", "yrec p.9"]);
    if (P.susi || P.school || P.alt) rows.push([exact ? "2028.9.18~21 중 3일 이상" : `${Y - 1}년 9월`, "수시 원서 접수", exact ? "k29 p.34" : "", exact ? "" : "2029학년도 기준 9월 셋째 주, 해마다 확인"]);
    rows.push([exact ? "2028.11.16(목)" : `${Y - 1}년 11월`, `${Y}학년도 수능`, exact ? "k29 p.31" : "", exact ? "" : "매년 11월, 날짜 확인"]);
    rows.push([exact ? "2029.1.2~5 중 3일 이상" : `${Y}년 1월 초`, "정시 원서 접수 (가·나·다군)", exact ? "k29 p.35" : "", exact ? "" : "2029학년도 기준 1월 첫 주, 해마다 확인"]);
    return `<div class="tw"><table class="ttab"><thead><tr><th>언제</th><th>할 일</th><th>근거</th></tr></thead><tbody>${rows.map(([a, b, s, n]) => { const [k, p] = (s || "").split(" "); return `<tr><th>${esc(a)}</th><td>${esc(b)}</td><td class="tsrcc">${s ? `${esc(SHORT[k] || k)} ${esc(p || "")}` : esc(n || "")}</td></tr>`; }).join("")}</tbody></table></div>`;
  }
  // ── 학과·관심 분야·커리큘럼 ──
  const ym2n = (ym) => { const [y, m] = ym.split("-").map(Number); return y * 12 + m - 1; };
  const n2ym = (n) => `${Math.floor(n / 12)}-${pad((n % 12) + 1)}`;
  const majorOf = (t) => (MJ && t && t.major ? MJ.find(t.major) : null);
  // 리포트 '과목별 진단'의 수준 (risk 보완 / watch / good 강점)
  const SUBJ_KEY = { "국어": "국어", "수학": "수학", "영어": "영어", "통합사회": "사회", "통합과학": "과학", "한국사": "한국사" };
  function levelOf(r, subj) {
    const k = SUBJ_KEY[subj] || subj;
    const s = arr(r && r.subjects).find((x) => String(x.name || "").includes(k));
    return s ? s.level : "";
  }
  const LVL = { risk: ["보완", "lv-risk"], good: ["강점", "lv-good"], watch: ["관찰", "lv-watch"] };
  const subjChip = (r, s) => { const l = LVL[levelOf(r, s)]; return `<span class="sch${l ? " " + l[1] : ""}">${esc(s)}${l ? ` <small>${l[0]}</small>` : ""}</span>`; };
  function majorBlock(t, r) {
    if (!t.major) return "";
    const m = majorOf(t);
    if (!m) return `<p class="tnote">'${esc(t.major)}'은 학과 목록에 없어 계열 기본 내용으로 안내합니다. 밤 자동 작업이 학과에 맞게 다듬습니다.</p>`;
    const F = FIELDS[m.field];
    const diff = t.field && t.field !== "undecided" && t.field !== m.field ? `<p class="tnote">고른 계열(${esc((FIELDS[t.field] || {}).name || "")})과 이 학과의 계열(${esc(F ? F.name : "")})이 다릅니다. 진로 방향을 확인해 주세요.</p>` : "";
    const univ = m.univ ? li([...m.univ, d("대학 권장과목은 고등학교에서 어떤 과목을 들었는지 보는 안내입니다. 검정고시생은 성적에 들어가지 않지만, 대학 공부에 바로 필요한 과목이라 수능 공부가 끝난 뒤 예습하고 면접·대체서식에서 '스스로 공부한 과목'으로 보여 줄 수 있습니다.")]) : `<p class="tnote">이 학과의 대학 권장과목은 아직 확인한 자료가 없습니다. 지원 대학 입학처나 '어디가'에서 확인하세요.</p>`;
    return `<h3>희망 학과 맞춤: ${esc(m.name)}</h3>${diff}
      <div class="box"><div class="lb">먼저 다질 과목 <small>(수능 기준, 옆 글씨는 리포트의 과목별 진단)</small></div><div class="schs">${m.core.map((s) => subjChip(r, s)).join("")}</div></div>
      <div class="tsub" style="margin-top:10px"><div class="act"><b>공부 방향</b><ul>${m.dir.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div class="act"><b>탐구 주제·활동</b><ul>${[...m.topics.map((x) => "탐구: " + x), ...m.acts].map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>
      <div class="lb" style="margin-top:10px">대학이 권장하는 고교 과목</div>${univ}
      ${m.rel.length ? `<p class="tnote">비슷한 학과: ${m.rel.map(esc).join(" · ")}</p>` : ""}
      <p class="tnote">${cite(d(""))} 공부 방향·탐구 주제·활동은 학과에 맞춘 리뉴젠 제안입니다.</p>`;
  }
  // 관심 분야 여러 개 → 분야별 학과와 먼저 다질 과목 비교
  function interestBlock(t, r) {
    const ints = arr(t.interests).filter((k) => MJ && MJ.INTERESTS[k]);
    if (!ints.length) return "";
    const rows = ints.map((k) => {
      const ms = MJ.byInterest(k);
      const cnt = {}; ms.forEach((m) => m.core.forEach((s, i) => (cnt[s] = (cnt[s] || 0) + (3 - Math.min(i, 2)))));
      const core = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s]) => s);
      const good = core.filter((s) => levelOf(r, s) === "good").length, risk = core.filter((s) => levelOf(r, s) === "risk").length;
      const fit = !arr(r.subjects).length ? "-" : good > risk ? "지금 강점과 잘 맞음" : risk > good ? "보완할 과목이 많음" : "보통";
      return `<tr><th>${esc(MJ.INTERESTS[k])}</th><td>${ms.slice(0, 5).map((m) => esc(m.name)).join(", ")}</td><td><div class="schs">${core.map((s) => subjChip(r, s)).join("")}</div></td><td>${esc(fit)}</td></tr>`;
    }).join("");
    return `<h3>관심 분야 비교</h3><div class="tw"><table class="ttab tcmp"><thead><tr><th>관심 분야</th><th>갈 수 있는 학과</th><th>먼저 다질 과목</th><th>이 학생 점수와</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="tnote">${cite(d(""))} 분야와 학과 짝짓기, '이 학생 점수와'는 리포트의 과목별 진단(보완·강점)으로 계산한 참고용입니다. 학과를 하나 고르면 위에 학과 맞춤 안내가 나옵니다.</p>`;
  }
  // 관심 직업 → 학과 후보
  function jobsBlock(t, r) {
    if (!MJ) return "";
    const ap = r.aptitude || {};
    const text = t.jobs || arr(ap.jobs).join(", ");
    const hits = MJ.fromJobs(text).slice(0, 6);
    if (!hits.length) return "";
    const cur = majorOf(t);
    return `<h3>관심 직업으로 찾은 학과</h3><ul class="tli">${hits.map((x) => `<li><b>${esc(x.major.name)}</b> <span class="mute">← ${esc(x.words.join(", "))}</span>${cur && cur.k === x.major.k ? ' <span class="tag sm">희망 학과</span>' : ""}</li>`).join("")}</ul>
      <p class="tnote">${cite(d(""))} 관심 직업 '${esc(text)}'에서 찾았습니다. 직업과 학과 짝짓기는 참고용이니 학과 탐방·상담으로 확인하세요.</p>`;
  }
  // 학기별 커리큘럼: 지금부터 수능까지 (겨울 12~2월 / 1학기 3~7월 / 2학기 8~11월) + 수능 뒤
  function curriculum(t, r) {
    const P = PATHS[t.path], Y = +t.year;
    if (!P || !Y) return "";
    const m = majorOf(t), F = FIELDS[t.field] || FIELDS.undecided;
    const core = m ? m.core : F.focus.map((s) => (s === "사회" ? "통합사회" : s === "과학" ? "통합과학" : s));
    const now = new Date(), curN = now.getFullYear() * 12 + now.getMonth();
    const csatN = ym2n(`${Y - 1}-11`);
    if (curN > csatN) return "";
    const pStart = (n) => { const y = Math.floor(n / 12), mo = (n % 12) + 1; if (mo === 12) return n; if (mo <= 2) return ym2n(`${y - 1}-12`); if (mo <= 7) return ym2n(`${y}-03`); return ym2n(`${y}-08`); };
    const pEnd = (s) => { const mo = (s % 12) + 1; return s + (mo === 12 ? 2 : mo === 3 ? 4 : 3); };
    const periods = [];
    for (let s = pStart(curN); s <= csatN && periods.length < 12; s = pEnd(s) + 1) {
      const e = Math.min(pEnd(s), csatN), mo = (s % 12) + 1, y = Math.floor(s / 12);
      const label = mo === 12 ? `${y}.12~${y + 1}.2 겨울` : mo === 3 ? `${y}.3~7 1학기` : `${y}.8~${(e % 12) + 1} 2학기`;
      periods.push({ s, e, label });
    }
    const needGed = (P.ged && t.ged !== "done" && t.ged !== "na");
    let gedUntil = 0;
    if (needGed) { const y0 = Math.floor(curN / 12); gedUntil = [`${y0}-04`, `${y0}-08`, `${y0 + 1}-04`, `${y0 + 1}-08`].map(ym2n).find((x) => x >= curN) || 0; gedUntil = Math.min(gedUntil, ym2n(`${Y - 1}-04`)); }
    const T = {
      "국어": { c: "비문학 하루 2지문 요약, 문학 개념어 정리", g: "학평 국어 기출 주 1회 80분", r: "실전 주 2회 80분, 6월 모의평가 분석", f: "실전 모의고사 주 2회, 약한 영역만 다시" },
      "수학": { c: "대수 → 미적분Ⅰ → 확률과 통계 개념·기본 문제", g: "세 과목 기출, 틀린 문제 3일 뒤 다시", r: "100분 실전 주 1회 + 오답 정리", f: "실전 모의고사, 시간 배분 연습" },
      "영어": { c: "단어 하루 30개, 긴 문장 끊어 읽기", g: "학평 영어 70분 월 2회, 유형별 오답", r: "실전 주 1회 + 듣기 17문항", f: "실전 모의고사, 틀린 유형만 다시" },
      "탐구": { c: "통합사회·통합과학 개념 1회독, 한국사 연표", g: "두 과목 학평 기출 주 1회씩 (25문항 40분)", r: "실전 + 그래프·자료 해석 문항 집중", f: "실전 모의고사, 한국사 기출 회독" },
    };
    const star = (s) => (s === "탐구" ? core.some((c) => ["통합사회", "통합과학", "한국사"].includes(c)) : core.includes(s));
    const risky = (s) => (s === "탐구" ? ["통합사회", "통합과학", "한국사"].some((c) => levelOf(r, c) === "risk") : levelOf(r, s) === "risk");
    const cell = (s, ph) => `${star(s) ? "★ " : ""}${esc(T[s][ph])}${risky(s) && (ph === "c" || ph === "g") ? ` <span class="lv-risk">보완 1순위</span>` : ""}`;
    const susi = P.susi && t.path !== "alt_cert";
    const topic = m ? m.topics[0] : (F.topics || [])[0] || "";
    let hadC = false; // 검정고시 집중 뒤 바로 기출로 넘어가지 않게, 개념 단계를 한 번은 거친다
    const rows = periods.map((p) => {
      let ph = p.e >= ym2n(`${Y - 1}-08`) ? "f" : p.s >= ym2n(`${Y - 1}-03`) ? "r" : p.s >= ym2n(`${Y - 2}-08`) ? "g" : "c";
      const gedRow = needGed && p.s < gedUntil;
      if (!gedRow && !P.school && ph === "g" && !hadC) ph = "c";
      if (!gedRow && ph === "c") hadC = true;
      let maj;
      if (ph === "c") maj = `${m ? m.name + " " : "진로 "}탐색: 입문 책·영상${topic ? `, 탐구 주제 정하기 (예: ${topic})` : ""}`;
      else if (ph === "g") maj = `탐구 활동 1개 3회기 이상 + 소감문${m ? ` (${m.acts[0]})` : ""}`;
      else if (ph === "r") maj = susi ? `활동 마무리(8월 31일까지 기록), 지원 대학 6곳 표 (${P.nomin ? "환산 방식·수능최저 없는 전형" : "환산 방식·수능최저"})` : "지원 대학 정리, 6월 모의평가로 목표 조정";
      else maj = susi ? "9월 수시 원서, 대체서식·면접 준비" : "정시 지원 대학 정리";
      if (susi && p.s <= ym2n(`${Y - 1}-02`) && p.e >= ym2n(`${Y - 1}-02`)) maj += ` · 꿈드림 등록 (${Y - 1}년 2월 28일까지)`;
      if (gedRow) {
        const ex = n2ym(gedUntil);
        return `<tr><th>${esc(p.label)}</th><td colspan="4" class="tged">고졸 검정고시 집중 (${+ex.slice(0, 4)}년 ${+ex.slice(5)}월 시험${/^ged_susi/.test(t.path) ? ", 교과전형 환산을 생각해 높은 점수 목표" : ""})${core.length ? ` · 시험 뒤 ★ ${core.map(esc).join("·")}부터` : ""}</td><td>${esc(maj)}</td></tr>`;
      }
      if (P.school && ph !== "f") return `<tr><th>${esc(p.label)}</th><td colspan="4" class="tged">학교 수업·내신 (5등급제), 방학에 ★ ${core.map(esc).join("·")} 수능 개념 보충</td><td>${esc(maj)}</td></tr>`;
      return `<tr><th>${esc(p.label)}</th>${["국어", "수학", "영어", "탐구"].map((s) => `<td>${cell(s, ph)}</td>`).join("")}<td>${esc(maj)}</td></tr>`;
    });
    rows.push(`<tr><th>${Y - 1}.12~${Y}.2 수능 뒤</th><td colspan="4" class="tged">${t.path === "ged_csat" || !susi ? "정시 원서 (1월 초) · " : "정시 원서(1월 초)와 수시 결과 확인 · "}${m && m.pre ? `대학 권장과목 예습: ${esc(m.pre)}` : "전공 입문서 1~2권 읽기, 영어 꾸준히"}</td><td>${susi ? "수시 면접·합격 발표" : "-"}</td></tr>`);
    return `<h3>학기별 커리큘럼 <small class="mute">${esc(m ? m.name : F.name + " 계열")} · ${Y}학년도 목표</small></h3>
      <div class="tw"><table class="ttab tcur"><thead><tr><th>시기</th><th>국어</th><th>수학</th><th>영어</th><th>사회·과학·한국사</th><th>${m ? "전공 준비" : "진로·서류"}</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>
      <p class="tnote">★ = ${esc(m ? m.name : F.name + " 계열")}에서 먼저 다질 과목(시간을 더 씀), '보완 1순위' = 과목별 진단에서 보완이 필요한 과목. 수능 수학 범위(대수·미적분Ⅰ·확률과 통계)는 ${cite(f("", "moe28"))} 기준이고, 시기별 공부 내용은 ${cite(d(""))}입니다. 리뉴젠 과정(고A·고B·고C)에 맞춰 고쳐 쓰세요.</p>`;
  }

  function section(r) {
    const t = r && r.track;
    if (!t) return "";
    const P = PATHS[t.path], F = FIELDS[t.field] || FIELDS.undecided;
    if (!P && !t.major && !arr(t.interests).length && !t.jobs) return "";
    const mine = P && r.trackPlan && r.trackPlan.key === keyOf(t) ? r.trackPlan : null; // 밤 작업이 이 학생에 맞게 다듬은 내용
    const head = `<div class="thd">${P ? `<span class="tag">${esc(P.name)}</span>` : ""}<b>${esc(F.name)} 계열${t.major ? " · " + esc(t.major) : ""}</b>${t.year ? `<span class="tyr">${esc(t.year)}학년도 목표</span>` : ""}</div>${P ? `<p>${esc(P.desc)}</p>` : `<p class="tnote">진학 경로를 고르면 입시 사실·일정·학기별 커리큘럼이 함께 나옵니다.</p>`}`;
    const mySum = mine && mine.summary ? `<div class="box"><div class="lb">이 학생에게 맞춘 방향</div>${esc(mine.summary)}</div>` : P && t.pending ? `<p class="tnote">이 학생 점수에 맞춘 내용은 오늘 밤 자동 분석 뒤에 더해집니다. 아래는 학과·계열·경로별 기본 내용입니다.</p>` : "";
    const methods = mine && arr(mine.subjects).length
      ? `<div class="tsub">${arr(mine.subjects).map((s) => `<div class="act"><b>${esc(s.name)}</b><ul>${arr(s.items).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div>`
      : `<div class="tsub">${F.methods.map(([n, ...items]) => `<div class="act"><b>${esc(n)}</b><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div><p class="tnote">${cite(d(""))} 공부 시간·횟수는 학생 상황에 맞게 조정하세요.</p>`;
    const acts = mine && arr(mine.activities).length ? mine.activities : F.acts;
    const actHTML = `<ul>${arr(acts).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${mine ? "" : `<p class="tnote">${cite(d(""))} 역량·영역 이름은 「역량기반 청소년활동 가이드북」 분류(7대 역량·9개 활동 영역, p.7~9·15)를 따랐고, 계열과 짝지은 것은 리뉴젠 제안입니다.</p>`}${F.topics ? `<div class="lb" style="margin-top:8px">탐구 주제 예시</div><ul>${F.topics.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}`;
    const cautions = [...arr(F.caution), ...arr(mine && mine.cautions).map((x) => (typeof x === "string" ? d(x) : x))];
    const univ = window.SRU ? window.SRU.section(t, r) : "";
    return `${head}${mySum}
      ${majorBlock(t, r)}${interestBlock(t, r)}${jobsBlock(t, r)}
      ${univ}
      ${P ? `<h3>꼭 알아야 할 입시 사실</h3>${li(P.facts)}` : ""}
      ${cautions.length ? `<h3>이 계열에서 주의할 점</h3>${li(cautions)}` : ""}
      ${P ? `<h3>주요 일정</h3>${schedule(t) || `<p class="tnote">목표 입학 학년도를 고르면 일정이 나옵니다.</p>`}` : ""}
      ${P ? curriculum(t, r) || "" : ""}
      <h3>${mine ? "이 학생 맞춤 공부법" : esc(F.name) + " 계열 공부법"}</h3>${methods}
      <h3>활동·서류 준비</h3>${actHTML}
      ${P ? `<h3>이 경로에서 할 일</h3>${li(P.todo)}` : ""}
      <p class="tnote">입시 사실은 출처 자료의 해당 학년도 기준입니다. 대학별 세부 내용(환산 방식, 대체서식, 수능 최저)은 지원 대학 모집요강에서 꼭 확인하세요.</p>`;
  }
  function sources(r) {
    const t = r && r.track;
    if (!t) return [];
    const used = new Set();
    if (PATHS[t.path]) {
      [...PATHS[t.path].facts, ...arr((FIELDS[t.field] || {}).caution)].forEach((x) => x.s && used.add(x.s));
      if (t.year) { used.add("k29"); used.add("moe28"); if (PATHS[t.path].susi) used.add("yrec"); }
    }
    const m = majorOf(t);
    if (m && m.univ) m.univ.forEach((x) => x.s && used.add(x.s));
    used.add("yact");
    const out = [...used].map((k) => SRC[k]).filter(Boolean);
    if (window.SRU) window.SRU.sources(t, r).forEach((x) => { if (!out.some((y) => y.title === x.title)) out.push(x); });
    return out;
  }

  // ── 로드맵 탭 만들기 ──
  const SEGP = [[1, 3], [4, 8], [9, 12]]; // 리뉴젠 기본 구간
  const ymAdd = (ym, k) => { const [y, m] = ym.split("-").map(Number); const t = y * 12 + (m - 1) + k; return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`; };
  function segEnd(ym) { const [y, m] = ym.split("-").map(Number); const p = SEGP.find(([a, b]) => m >= a && m <= b); return `${y}-${pad(p[1])}`; }
  function genPlan(t, student) {
    const P = PATHS[t.path], F = FIELDS[t.field] || FIELDS.undecided;
    if (!P) return null;
    const now = new Date(), cur = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    const Y = +t.year || now.getFullYear() + 2;
    const csat = `${Y - 1}-11`, end = `${Y - 1}-12`;
    let start = cur > end ? `${Y - 1}-01` : cur;
    if (start.endsWith("-12")) start = `${+start.slice(0, 4) + 1}-01`; // 12월 한 달짜리 칸은 연도 글자가 겹치므로 다음 해 1월부터
    const segs = [];
    for (let c = start; c <= end && segs.length < 20;) { const e = segEnd(c); segs.push({ label: "", from: c, to: e > end ? end : e }); c = ymAdd(e, 1); }
    if (segs.length > 1 && segs[0].from === segs[0].to) { segs[1].from = segs[0].from; segs.shift(); }
    const subjects = ["국어", "수학", "영어", "사회", "과학"];
    const extras = [];
    const needGed = P.ged && t.ged !== "done" && t.ged !== "na";
    // 검정고시 집중: 다음 4월 또는 8월 시험이 끝나는 구간까지 (늦어도 수능 전 해 4월)
    let gedUntil = "";
    if (needGed) { const y0 = +start.slice(0, 4); const cands = [`${y0}-04`, `${y0}-08`, `${y0 + 1}-04`, `${y0 + 1}-08`].filter((x) => x >= start); gedUntil = cands[0] || ""; if (gedUntil > `${Y - 1}-04`) gedUntil = `${Y - 1}-04`; }
    const schoolStart = P.school ? (cur.slice(5) <= "02" ? `${now.getFullYear()}-03` : `${now.getFullYear() + 1}-03`) : "";
    if (P.susi && t.path !== "alt_cert") extras.push("서류·활동");
    if (P.alt) extras.push("대안학교 과정");
    const blocks = [];
    const mj = majorOf(t);
    const focusList = mj ? mj.core.map((s) => (s === "통합사회" ? "사회" : s === "통합과학" ? "과학" : s)) : F.focus;
    const focus = (s) => focusList.includes(s);
    segs.forEach((g, i) => {
      if (needGed && g.from < gedUntil) { blocks.push({ seg: i, subject: "*", text: `고졸 검정고시 집중 (${gedUntil.slice(0, 4)}년 ${+gedUntil.slice(5)}월 시험${/^ged_susi/.test(t.path) ? ", 높은 점수 목표" : ""})`, level: "focus" }); }
      else if (P.school && g.from < schoolStart) { blocks.push({ seg: i, subject: "*", text: "복학 준비: 복학 학년 교과 진도 따라잡기", level: "base" }); }
      else {
        const last = g.to >= `${Y - 1}-09`, exam = g.from >= `${Y - 1}-01`;
        subjects.forEach((s) => {
          let text, level;
          if (P.school && !exam) { text = `${s} 학교 수업·내신`; level = focus(s) ? "b" : "a"; }
          else if (last) { text = `${s} 수능 마무리`; level = "c"; }
          else if (exam) { text = `${s} 기출·실전`; level = "c"; }
          else { text = `${s} 수능 개념`; level = focus(s) ? "b" : "a"; }
          if (focus(s)) text += " ★";
          blocks.push({ seg: i, subject: s, text, level });
        });
      }
      if (extras.includes("서류·활동")) blocks.push({ seg: i, subject: "서류·활동", text: g.to <= `${Y - 1}-08` ? (mj ? `${mj.name} 탐구·꿈드림 프로그램·소감문` : "꿈드림 프로그램·소감문") : "원서·면접 준비", level: "act" });
      if (extras.includes("대안학교 과정")) blocks.push({ seg: i, subject: "대안학교 과정", text: `${F.name} 계열 프로젝트·탐구`, level: "act" });
    });
    // 같은 내용이 이어진 칸은 하나로 합친다
    const merged = [];
    blocks.forEach((b) => { const p = merged.find((x) => x.subject === b.subject && x.text === b.text && x.level === b.level && (x.segTo ?? x.seg) === b.seg - 1); if (p) p.segTo = b.seg; else merged.push({ ...b }); });
    const events = [];
    if (needGed) { [`${Y - 2}-04`, `${Y - 2}-08`, `${Y - 1}-04`].filter((x) => x >= start && x <= gedUntil).forEach((x) => events.push({ at: x, label: `${+x.slice(5)}월 고졸 검정고시`, detail: "" })); }
    if (P.susi && t.path !== "alt_cert") { if (`${Y - 1}-02` >= start) events.push({ at: `${Y - 1}-02`, label: "꿈드림 등록 마감", detail: "2월 28일" }); }
    if (!P.school) { if (`${Y - 1}-06` >= start) events.push({ at: `${Y - 1}-06`, label: "6월 모의평가", detail: "" }); }
    if (P.susi || P.school || P.alt) events.push({ at: `${Y - 1}-09`, label: "수시 원서", detail: "" });
    events.push({ at: csat, label: `${Y}학년도 수능`, detail: "" });
    events.sort((a, b) => a.at.localeCompare(b.at));
    segs.forEach((g) => { g.label = g.from === g.to ? `${+g.from.slice(5)}월` : `${+g.from.slice(5)}-${+g.to.slice(5)}월`; });
    return {
      title: `진학 경로 · ${P.name} (${F.name}${t.major ? " · " + t.major : ""})`,
      desc: `${P.desc} 기본 틀이므로 학생에 맞게 고쳐 쓰세요.`,
      note: `* ${Y}학년도 목표${t.path === "ged_csat" || t.path === "alt_none" ? " · 정시 원서 " + Y + "년 1월" : ""}`,
      tags: [{ tag: P.short, text: `${F.name} 계열${t.major ? " · " + t.major : ""}` }],
      startYear: +segs[0].from.slice(0, 4), endYear: Y - 1, ageStart: student && student.age ? +student.age : "",
      segments: segs, events, subjects, extras, blocks: merged, auto: { key: keyOf(t), at: cur },
    };
  }

  window.SRT = { PATHS, FIELDS, SRC, keyOf, formHTML, bindForm, readForm, section, sources, genPlan, majorOf, levelOf };
})();
