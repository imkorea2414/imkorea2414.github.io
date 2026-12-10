// 진로·진학 방향 (계열·학과·진학 경로) → 기본 공부법·활동·커리큘럼과 로드맵 탭 만들기
// window.SRT = { PATHS, FIELDS, SRC, section(report), genPlan(track, student), keyOf(track), trackForm(...) }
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
      name: "검정고시 + 수능(정시)", short: "검정·정시", ged: true,
      desc: "고졸 검정고시로 학력을 얻고, 수능 점수로 정시에 지원하는 길입니다. 성적 하나로 승부하므로 수능 과목 실력이 가장 중요합니다.",
      facts: [C.csat28, C.korhist, C.jungsi3, C.susiBlock, C.neis, C.dream],
      todo: [d("고졸 검정고시는 수능 원서 전에 끝내 두고, 그 뒤로는 수능 과목에 시간을 모읍니다."), d("6월·9월 모의평가를 꼭 보고, 점수로 지원 가능한 대학 범위를 정합니다."), d("수시를 함께 쓰려면 수시 합격 시 정시에 못 가는 점을 생각해 '정시보다 확실히 좋은 대학'만 씁니다.")],
    },
    ged_susi: {
      name: "검정고시 + 수시", short: "검정·수시", ged: true, susi: true,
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
  const keyOf = (t) => (t && t.path ? [t.path, t.field || "", (t.major || "").trim(), t.year || "", t.ged || ""].join("|") : "");

  // ── 입력 칸 (자료 입력 화면) ──
  function formHTML(t) {
    t = t || {};
    const opt = (list, cur) => list.map(([k, l]) => `<option value="${k}" ${k === cur ? "selected" : ""}>${esc(l)}</option>`).join("");
    return `<p class="note" style="margin:4px 0 0">고르면 리포트에 '진로·진학 맞춤 학습'이 생기고, 로드맵 편집에서 이 방향으로 로드맵 탭을 만들 수 있습니다. 바꾸면 그날 밤 자동 작업이 이 학생 점수에 맞게 다듬습니다.</p>
      <div class="grid3">
        <div><label class="f" for="tr_path">진학 경로</label><select class="i" id="tr_path"><option value="">선택 안 함</option>${opt(Object.entries(PATHS).map(([k, v]) => [k, v.name]), t.path)}</select></div>
        <div><label class="f" for="tr_field">계열</label><select class="i" id="tr_field"><option value="">선택</option>${opt(Object.entries(FIELDS).map(([k, v]) => [k, `${v.name} (${v.ex})`]), t.field)}</select></div>
        <div><label class="f" for="tr_major">희망 학과 <small>몰라도 됨</small></label><input class="i" id="tr_major" value="${esc(t.major || "")}" placeholder="예: 컴퓨터공학과"></div>
      </div>
      <div class="grid3">
        <div><label class="f" for="tr_year">목표 입학 학년도</label><select class="i" id="tr_year"><option value="">선택</option>${opt(YEARS().map((y) => [String(y), `${y}학년도 (${y - 1}년 11월 수능)`]), String(t.year || ""))}</select></div>
        <div><label class="f" for="tr_ged">고졸 검정고시</label><select class="i" id="tr_ged">${opt([["", "모름"], ["done", "전 과목 합격"], ["part", "일부 과목 합격"], ["todo", "아직"], ["na", "해당 없음"]], t.ged || "")}</select></div>
        <div><label class="f" for="tr_note">메모 <small>선택</small></label><input class="i" id="tr_note" value="${esc(t.note || "")}" placeholder="예: 정시도 함께 고민 중"></div>
      </div>`;
  }
  function readForm(prev) {
    const v = (id) => { const e = document.getElementById(id); return e ? e.value.trim() : ""; };
    const t = { path: v("tr_path"), field: v("tr_field"), major: v("tr_major"), year: v("tr_year") ? +v("tr_year") : "", ged: v("tr_ged"), note: v("tr_note") };
    if (!t.path && !t.field && !t.major) return null;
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
  function section(r) {
    const t = r && r.track;
    if (!t || !t.path) return "";
    const P = PATHS[t.path], F = FIELDS[t.field] || FIELDS.undecided;
    if (!P) return "";
    const mine = r.trackPlan && r.trackPlan.key === keyOf(t) ? r.trackPlan : null; // 밤 작업이 이 학생에 맞게 다듬은 내용
    const head = `<div class="thd"><span class="tag">${esc(P.name)}</span><b>${esc(F.name)} 계열${t.major ? " · " + esc(t.major) : ""}</b>${t.year ? `<span class="tyr">${esc(t.year)}학년도 목표</span>` : ""}</div><p>${esc(P.desc)}</p>`;
    const mySum = mine && mine.summary ? `<div class="box"><div class="lb">이 학생에게 맞춘 방향</div>${esc(mine.summary)}</div>` : t.pending ? `<p class="tnote">이 학생 점수에 맞춘 내용은 오늘 밤 자동 분석 뒤에 더해집니다. 아래는 계열·경로별 기본 내용입니다.</p>` : "";
    const methods = mine && arr(mine.subjects).length
      ? `<div class="tsub">${arr(mine.subjects).map((s) => `<div class="act"><b>${esc(s.name)}</b><ul>${arr(s.items).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div>`
      : `<div class="tsub">${F.methods.map(([n, ...items]) => `<div class="act"><b>${esc(n)}</b><ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div><p class="tnote">${cite(d(""))} 공부 시간·횟수는 학생 상황에 맞게 조정하세요.</p>`;
    const acts = mine && arr(mine.activities).length ? mine.activities : F.acts;
    const actHTML = `<ul>${arr(acts).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${mine ? "" : `<p class="tnote">${cite(d(""))} 역량·영역 이름은 「역량기반 청소년활동 가이드북」 분류(7대 역량·9개 활동 영역, p.7~9·15)를 따랐고, 계열과 짝지은 것은 리뉴젠 제안입니다.</p>`}${F.topics ? `<div class="lb" style="margin-top:8px">탐구 주제 예시</div><ul>${F.topics.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}`;
    const cautions = [...arr(F.caution), ...arr(mine && mine.cautions).map((x) => (typeof x === "string" ? d(x) : x))];
    return `${head}${mySum}
      <h3>꼭 알아야 할 입시 사실</h3>${li(P.facts)}
      ${cautions.length ? `<h3>이 계열에서 주의할 점</h3>${li(cautions)}` : ""}
      <h3>주요 일정</h3>${schedule(t) || `<p class="tnote">목표 입학 학년도를 고르면 일정이 나옵니다.</p>`}
      <h3>${esc(F.name)} 계열 공부법</h3>${methods}
      <h3>활동·서류 준비</h3>${actHTML}
      <h3>이 경로에서 할 일</h3>${li(P.todo)}
      <p class="tnote">입시 사실은 출처 자료의 해당 학년도 기준입니다. 대학별 세부 내용(환산 방식, 대체서식, 수능 최저)은 지원 대학 모집요강에서 꼭 확인하세요.</p>`;
  }
  function sources(r) {
    const t = r && r.track;
    if (!t || !PATHS[t.path]) return [];
    const used = new Set([...PATHS[t.path].facts, ...arr((FIELDS[t.field] || {}).caution)].map((x) => x.s).filter(Boolean));
    if (t.year) { used.add("k29"); if (PATHS[t.path].susi) used.add("yrec"); }
    used.add("yact");
    return [...used].map((k) => SRC[k]);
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
    const focus = (s) => F.focus.includes(s);
    segs.forEach((g, i) => {
      if (needGed && g.from < gedUntil) { blocks.push({ seg: i, subject: "*", text: `고졸 검정고시 집중 (${gedUntil.slice(0, 4)}년 ${+gedUntil.slice(5)}월 시험${t.path === "ged_susi" ? ", 높은 점수 목표" : ""})`, level: "focus" }); }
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
      if (extras.includes("서류·활동")) blocks.push({ seg: i, subject: "서류·활동", text: g.to <= `${Y - 1}-08` ? "꿈드림 프로그램·소감문" : "원서·면접 준비", level: "act" });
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

  window.SRT = { PATHS, FIELDS, SRC, keyOf, formHTML, readForm, section, sources, genPlan };
})();
