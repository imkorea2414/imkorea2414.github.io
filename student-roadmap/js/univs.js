// 대학별 검정고시 성적 환산 (2027학년도 수시 모집요강에서 확인한 대학만) → 학생 점수로 환산 결과·추천 순서
// window.SRU = { UNIVS, NOT_OK, EXCLUDE, gedOf(report), calc(univ, ged, track), section(track, report), sources(track, report) }
// 원칙: 환산표·산출식·수능최저는 모두 모집요강(쪽수)에서 확인한 것만 넣는다. 추천 순서는 '리뉴젠 제안'(참고용, 합격 가능성 아님).
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arr = (v) => (Array.isArray(v) ? v : []);
  const CDN = "https://cdn013.negagea.net/dgsmidc/omr/seoul/web/univ_info2026/";
  const doc = (u) => `${CDN}${u}/${u}_2027학년도_수시모집요강.pdf`;

  // 구간표: [[이상, 값], ...] 위에서부터 처음 맞는 칸
  const band = (tbl, x) => { for (const [min, v] of tbl) if (x >= min) return v; return tbl[tbl.length - 1][1]; };
  // 학생 내신 등급별 점수(같은 척도)로 '학교 내신 몇 등급 정도'인지
  function equiv(stu, v) {
    if (!stu) return null;
    for (let i = 0; i < stu.length; i++) {
      if (v >= stu[i] - 1e-9) return i === 0 || Math.abs(v - stu[i]) < 1e-9 ? { g: i + 1, txt: `${i + 1}등급` } : { g: i + 0.5, txt: `${i}~${i + 1}등급 사이` };
    }
    return { g: 9, txt: "9등급" };
  }
  const SIX = ["국어", "수학", "영어", "사회", "과학", "한국사"];
  const w = (o) => o; // 가중치 표기용

  // conv: { subj(track) → 반영 과목, wt(track) → 가중치, tbl, total(avg) → [점수, 만점, 글], stu: 학생 등급별 점수(같은 척도) }
  // 리뉴젠 기준으로 추천·안내에서 빼는 대학 (이름만 넣으면 추천 표·안내 문장·참고 자료에서 빠짐. 화면에 이유는 적지 않음)
  const EXCLUDE = ["대진대학교", "삼육대학교"];
  const keep = (x) => !EXCLUDE.includes(x.name);
  const UNIVS = [
    { k: "cnu", name: "충남대학교", hosp: { own: true, names: "충남대학교병원(대전)·세종충남대학교병원", partners: "", url: "", src: "" }, grp: "거점국립대", where: "대전", jt: "학생부교과(일반전형)", url: doc("충남대학교"), pages: "p.18~21, p.90",
      nurse: true, csat: "있음: 인문·사회·간호 등 국·영·수·탐(1) 중 3개 합 12, 자연·공과 3개 합 12 (수학과·정보통계는 수학 필수)", csatNone: false,
      how: "과목 점수 → 구간별 반영점수(75점 만점), 국·영·수 3단위·나머지 1단위로 평균. 선택과목(도덕)까지 모두 반영.",
      conv: { subj: () => [...SIX, "도덕"], wt: () => w({ 국어: 3, 수학: 3, 영어: 3 }), tbl: [[95, 75], [90, 65], [85, 55], [80, 45], [70, 35], [60, 25], [0, 20]], max: 75,
        total: (a) => [a, 75, `교과성적 ${a.toFixed(2)} / 75점`] } },
    { k: "cbnu", name: "충북대학교", hosp: { own: true, names: "충북대학교병원(청주)", partners: "", url: "", src: "" }, grp: "거점국립대", where: "충북 청주", jt: "학생부교과(학생부교과전형)", url: doc("충북대학교"), pages: "p.34~36, p.103",
      nurse: true, csat: "있음: 국·수·영·탐(1) 중 2개 합 — 인문·자연 8, 간호 6, 사범 7 (교과전형은 수능 응시가 지원 자격)", csatNone: false,
      how: "국·영·수·사·과 5과목 점수 → 등급점수(9점 만점), 계열별 가중치(인문: 국·영·사 3, 수 2, 과 1 / 자연: 수·영·과 3, 국 2, 사 1)로 평균 × 4 + 기본 40점.",
      conv: { subj: () => ["국어", "수학", "영어", "사회", "과학"], wt: (tr) => (tr === "nat" ? { 수학: 3, 영어: 3, 과학: 3, 국어: 2, 사회: 1 } : { 국어: 3, 영어: 3, 사회: 3, 수학: 2, 과학: 1 }), def: 1,
        tbl: [[100, 9], [95, 8.5], [90, 8], [80, 7.5], [70, 7], [60, 4], [0, 0]], max: 9, total: (a) => { const t = a * 4 + 40; return [t, 76, `교과성적 ${t.toFixed(2)}점 (최고 76점)`]; } } },
    { k: "jbnu", name: "전북대학교", hosp: { own: true, names: "전북대학교병원(전주)", partners: "", url: "", src: "" }, grp: "거점국립대", where: "전북 전주", jt: "학생부교과(일반학생전형)", url: doc("전북대학교"), pages: "p.51~54, p.57",
      nurse: true, csat: "있음: 간호 2개 합 6, 인문 2개 합 7~8, 자연·공과 수학 포함 2개 합 8 (모집단위별로 요강 확인)", csatNone: false,
      how: "필수 6과목 점수 → 등급점수(9.8 만점 척도), 국·수·영 3단위·나머지 1단위로 평균. 930 + 70 × 평균/9.8.",
      conv: { subj: () => SIX, wt: () => ({ 국어: 3, 수학: 3, 영어: 3 }), tbl: [[100, 8.8], [95, 8.3], [90, 7.8], [80, 6.8], [70, 4.6], [60, 2.4], [0, 0.2]], max: 8.8,
        stu: [9.8, 9.3, 8.8, 8.3, 7.8, 6.8, 4.6, 2.4, 0.2], total: (a) => { const t = 930 + (70 * a) / 9.8; return [t, 1000, `교과성적 ${t.toFixed(2)} / 1000점`]; } } },
    { k: "jnu", name: "전남대학교", hosp: { own: true, names: "전남대학교병원(광주)·화순전남대학교병원", partners: "", url: "", src: "" }, grp: "거점국립대", where: "광주", jt: "학생부교과(일반)", url: doc("전남대학교"), pages: "p.23, p.50~52, p.59",
      nurse: true, csat: "있음: 간호 국·수·영·탐(1) 중 3개 합 9 (2027 변경), 여수캠퍼스는 대부분 없음", csatNone: false,
      how: "성적증명서의 전 과목 점수 → 환산점수(88점 만점), 국·영·수 3단위·나머지 1단위로 평균 × 2.25 + 기본 660점.",
      conv: { subj: () => [...SIX, "도덕"], wt: () => ({ 국어: 3, 수학: 3, 영어: 3 }), tbl: [[100, 88], [95, 85], [90, 80], [85, 75], [80, 70], [70, 62], [60, 52], [0, 0]], max: 88,
        stu: [100, 95, 90, 85, 80, 75, 70, 65, 0], total: (a) => { const t = 660 + a * 2.25; return [t, 885, `교과성적 ${t.toFixed(2)}점 (학교 내신 1등급이면 885점)`]; } } },
    { k: "gnu", name: "경상국립대학교", hosp: { own: true, names: "경상국립대학교병원(진주)·창원경상국립대학교병원", partners: "", url: "", src: "" }, grp: "거점국립대", where: "경남 진주", jt: "학생부교과(일반전형)", url: doc("경상국립대학교"), pages: "p.30, p.51~53, p.56",
      nurse: true, csat: "일부 학과만: 국·영·수·탐(1) 중 2개 합 — 예: 간호 8, 경영대 10 (한국사 응시 필수)", csatNone: false,
      how: "필수 6과목 점수 → 환산점수(100점 만점), 국·영·수 2단위·사·과·한 1단위로 평균 + 기본 850점 (검정고시 최고 950점, 학교 내신 최고 1000점).",
      conv: { subj: () => SIX, wt: () => ({ 국어: 2, 수학: 2, 영어: 2 }), tbl: [[100, 100], [95, 90], [90, 75], [85, 70], [80, 60], [75, 50], [70, 40], [0, 0]], max: 100,
        stu: [150, 135, 120, 105, 90, 75, 60, 40, 0], total: (a) => { const t = 850 + a; return [t, 1000, `교과성적 ${t.toFixed(2)} / 1000점`]; } } },
    { k: "kwnu", name: "강원대학교", hosp: { own: true, names: "강원대학교병원(춘천)", partners: "", url: "", src: "" }, grp: "거점국립대", where: "강원 춘천·삼척", jt: "학생부교과(일반교과전형)", url: doc("강원대학교"), pages: "p.34~35, p.78~81, p.83",
      nurse: true, csat: "있음: 국·수·영·탐(1) 중 3개 합 — 인문사회 13, 간호 10", csatNone: false,
      how: "6과목 점수 → 환산점수(1000점 척도), 국·영·수 3단위·사·과·한 2단위로 평균.",
      conv: { subj: () => SIX, wt: () => ({ 국어: 3, 수학: 3, 영어: 3, 사회: 2, 과학: 2, 한국사: 2 }), tbl: [[100, 925], [95, 895], [90, 865], [85, 850], [80, 820], [75, 790], [0, 280]], max: 925,
        stu: [1000, 970, 940, 910, 880, 850, 820, 790, 280], total: (a) => [a, 1000, `교과성적 ${a.toFixed(2)} / 1000점`] } },
    { k: "jejunu", name: "제주대학교", hosp: { own: true, names: "제주대학교병원", partners: "", url: "", src: "" }, grp: "거점국립대", where: "제주", jt: "학생부교과(일반학생전형)", url: doc("제주대학교"), pages: "p.10~11, p.67~70",
      nurse: true, csat: "있음: 인문·사회 2개 합 9, 자연·공대 2개 합 10, 간호 3개 합 11, 사범 3개 합 10 (한국사 필수)", csatNone: false,
      how: "필수 과목 점수 → 등급별 환산점수(1000점 척도), 계열별 가중치(인문: 국·수·영 3, 사 2, 과·한 1 / 자연: 국·수·영 3, 과 2, 사·한 1)로 평균.",
      conv: { subj: () => SIX, wt: (tr) => (["nat", "eng", "med"].includes(tr) ? { 국어: 3, 수학: 3, 영어: 3, 과학: 2, 사회: 1, 한국사: 1 } : { 국어: 3, 수학: 3, 영어: 3, 사회: 2, 과학: 1, 한국사: 1 }),
        tbl: [[100, 970], [95, 950], [90, 930], [85, 910], [80, 890], [70, 870], [60, 850], [0, 830]], max: 970, stu: [1000, 980, 960, 940, 920, 900, 880, 860, 840], total: (a) => [a, 1000, `환산 ${a.toFixed(2)} / 1000점`] } },
    { k: "mju", name: "명지대학교", grp: "수도권", where: "서울·경기 용인", jt: "학생부교과(교과면접전형)", url: doc("명지대학교"), pages: "p.20~22, p.81~83",
      nurse: false, other: "간호학과 없음. 청소년지도학·아동학 전공 있음", csat: "없음 (수시 전 전형)", csatNone: true,
      how: "인문: 국·수·영·사 / 자연: 국·수·영·과 점수 → 등급(100점=3등급, 95점 이상=4등급 …)과 환산점수. 1단계 교과 100%(5배수), 2단계 교과 70% + 면접 30%.",
      conv: { subj: (tr) => (["nat", "eng", "med"].includes(tr) ? ["국어", "수학", "영어", "과학"] : tr === "art" ? ["국어", "영어"] : ["국어", "수학", "영어", "사회"]), wt: () => ({}), def: 1,
        tbl: [[100, 98], [95, 94], [90, 90], [80, 80], [70, 60], [60, 30], [0, 0]], grade: [[100, 3], [95, 4], [90, 5], [80, 6], [70, 7], [60, 8], [0, 9]], max: 98, total: (a) => [a, 100, `환산점수 평균 ${a.toFixed(2)} (학교 1등급 100)`] } },
    { k: "sungkyul", name: "성결대학교", grp: "수도권", where: "경기 안양", jt: "학생부교과(교과성적우수자전형)", url: doc("성결대학교"), pages: "p.31, p.50~51",
      nurse: false, other: "간호학과 없음. 신학·기독교교육상담·사회복지학과 있음", csat: "없음", csatNone: true,
      how: "검정고시 전 과목 평균점수 → 비교내신 등급(99점 넘으면 1등급 … 64점 이하 9등급). 학생부교과 100%.",
      conv: { avg: true, grade: [[99.01, 1], [98.01, 2], [96.01, 3], [90.01, 4], [84.01, 5], [77.01, 6], [70.01, 7], [64.01, 8], [0, 9]] } },
    { k: "hansei", name: "한세대학교", hosp: { own: false, names: "", note: "(의과대학·부속병원 없음, 실습은 협력병원)", partners: "한림대학교성심병원(2023년 간호학과 실습 협정)", url: "https://www.joongangenews.com/news/articleView.html?idxno=462603", src: "중앙이코노미뉴스 2025.11.05" }, grp: "수도권", where: "경기 군포", jt: "학생부교과(면접우수자전형)", url: doc("한세대학교"), pages: "p.23, p.26",
      nurse: true, csat: "없음", csatNone: true,
      how: "검정고시 합격 평균점수 × 0.95를 학생부 점수로 씀 (만점이어도 95%). 학생부교과 60% + 면접 40%.",
      conv: { avg: true, total: (a) => [a * 0.95 * 6, 600, `학생부 ${(a * 0.95 * 6).toFixed(2)} / 600점`] } },
    { k: "shinhan", name: "신한대학교", hosp: { own: false, names: "", note: "(의과대학·부속병원 없음, 실습은 협력병원)", partners: "고려대 안암병원·을지병원·국립정신건강센터(실습 협약)", url: "https://www.shinhan.ac.kr/sites/kr/files/yoram_2022.pdf", src: "신한대 2022 대학요람 연혁" }, grp: "수도권", where: "경기 의정부·동두천", jt: "학생부교과(일반전형)", url: doc("신한대학교"), pages: "p.24~25, p.76",
      nurse: true, other: "상담심리학과(사회과학대학 통합 모집) 있음", csat: "없음", csatNone: true,
      how: "검정고시 취득점수 × 0.99로 환산 (과목별인지 평균인지 요강에 명시 없음 — 평균으로 계산). 학생부 60% + 면접 40%.", warn: "요강 표지에 다른 학년도 문구가 섞여 있어 입학처 최종본 확인 필요",
      conv: { avg: true, total: (a) => [a * 0.99 * 6, 600, `학생부 ${(a * 0.99 * 6).toFixed(2)} / 600점`] } },
  ].filter(keep);
  // 간호학과 자대병원 (대학 부속·소속 병원, 국립대는 국립대학병원). 확인한 것만, 출처 링크.
  function hospTxt(h) {
    if (!h) return "";
    const a = h.url ? ` <a href="${esc(h.url)}" target="_blank" rel="noopener" class="hsrc">${esc(h.src)}</a>` : "";
    if (h.own === true) return `${esc(h.names)}${a}`;
    if (h.own === false) return `없음${h.note ? ` ${esc(h.note)}` : ""}${h.partners ? ` · 협약 실습병원: ${esc(h.partners)}` : ""}${a}`;
    return `${esc(h.names)} — 자대병원인지 확인 필요${h.partners ? ` · 다른 실습병원: ${esc(h.partners)}` : ""}${a}`;
  }
  // 학생부교과에 검정고시 지원이 안 되는 대학 (요강 확인)
  const NOT_OK = [
    { name: "경북대학교", hosp: { own: true, names: "경북대학교병원·칠곡경북대학교병원", partners: "", url: "https://knu.ac.kr/wbbs/wbbs/bbs/btin/viewBtin.action?bbs_cde=28&btin.bbs_cde=28&btin.doc_no=1336739&btin.appl_no=000000&btin.page=1&btin.search_type=&btin.search_text=&popupDeco=&btin.note_div=row&menu_idx=166", src: "경북대 공지" }, url: doc("경북대학교"), pages: "p.4, p.25~27, p.89", why: "교과우수자·지역인재는 검정고시 불가(사회통합전형만 가능). 학생부종합(일반학생)은 대체서식으로 지원 가능." },
    { name: "부산대학교", hosp: { own: true, names: "부산대학교병원·양산부산대학교병원", partners: "", url: "https://nursing.pusan.ac.kr/bbs/nursing/1342/1416878/download.do", src: "부산대 간호학과 대학생활안내 2023" }, url: "https://go.pusan.ac.kr/down/mojib/RF(0)_2607079150.pdf", pages: "p.7, p.28, p.34", why: "학생부교과·학생부종합(일반) 모두 국내 고교 3개 학기 이상 성적이 있어야 함. 논술·실기 등은 가능." },
    { name: "가천대학교", hosp: { own: null, names: "가천대 길병원(길의료재단 운영, 같은 가천길 계열)", partners: "", url: "https://ko.wikipedia.org/wiki/%EA%B0%80%EC%B2%9C%EB%8C%80_%EA%B8%B8%EB%B3%91%EC%9B%90", src: "위키백과" }, url: `${CDN}가천대학교/가천대학교_2027학년도_수시모집요강.PDF`, pages: "p.86", why: "검정고시 출신은 실기우수자 전형만 지원 가능(교과 불가). 간호·심리학과 있음." },
    { name: "서울여자대학교", url: doc("서울여자대학교"), pages: "p.12, p.31, p.47", why: "교과우수자는 국내 고교 졸업+학교장 추천. 학생부종합(바롬인재)은 검정고시 가능. 심리·인지과학학부 있음." },
    { name: "을지대학교", hosp: { own: true, names: "대전·노원·의정부 을지대학교병원", partners: "", url: "https://encykorea.aks.ac.kr/Article/E0042974", src: "한국민족문화대백과" }, url: doc("을지대학교"), pages: "p.30~36, p.44", why: "정원내 교과전형은 지원 자격상 어려움(정원외 기회균형만). 논술 전형은 검정고시 비교내신 적용. 간호학과 있음." },
  ].filter(keep);

  // 리포트 '학습 기록' 표에서 고졸 검정고시 과목별 점수 (과목별 최고점 줄, 없으면 모의가 아닌 줄의 최고점)
  const COLMAP = { 국: "국어", 수: "수학", 영: "영어", 사: "사회", 과: "과학", 도: "도덕", 한: "한국사" };
  function gedOf(r) {
    const tb = arr(r && r.tables).find((t) => /검정/.test(t.title || "") && !/중졸/.test(t.title || ""));
    if (!tb) return null;
    const cols = arr(tb.columns).map((c) => COLMAP[String(c).trim()[0]] || "");
    const best = arr(tb.rows).find((row) => String(row[0]).includes("최고점"));
    const rows = best ? [best] : arr(tb.rows).filter((row) => !/모의|진단/.test(String(row[0])));
    const out = {};
    rows.forEach((row) => row.forEach((v, i) => { const s = cols[i], n = parseFloat(v); if (s && !isNaN(n)) out[s] = Math.max(out[s] ?? -1, n); }));
    return Object.keys(out).length ? out : null;
  }
  function calc(u, ged, track) {
    const c = u.conv;
    const subjs = c.avg ? Object.keys(ged) : c.subj(track);
    const miss = subjs.filter((s) => ged[s] == null);
    const have = subjs.filter((s) => ged[s] != null);
    if (!have.length) return null;
    const fail = have.filter((s) => ged[s] < 60);
    const avgRaw = have.reduce((a, s) => a + ged[s], 0) / have.length;
    let res = { miss, fail, avgRaw };
    if (c.avg) {
      if (c.grade) { const g = band(c.grade, avgRaw); res.grade = g; res.txt = `평균 ${avgRaw.toFixed(1)}점 → ${g}등급`; res.eq = { g, txt: `${g}등급` }; }
      if (c.total) { const [t, mx, txt] = c.total(avgRaw); res.score = t; res.max = mx; res.txt = `평균 ${avgRaw.toFixed(1)}점 → ${txt}`; }
      return res;
    }
    const wt = c.wt(track);
    let sw = 0, sv = 0, sg = 0;
    have.forEach((s) => { const k = wt[s] ?? c.def ?? 1; sw += k; sv += k * band(c.tbl, ged[s]); if (c.grade) sg += k * band(c.grade, ged[s]); });
    const a = sv / sw;
    const [t, mx, txt] = c.total(a);
    res.score = t; res.max = mx; res.txt = txt;
    if (c.grade) { const g = sg / sw; res.eq = { g, txt: `평균 ${g.toFixed(2)}등급` }; }
    else if (c.stu) res.eq = equiv(c.stu, a);
    res.best = c.total(c.max)[0];
    return res;
  }

  const trackOf = (t) => (t && t.field) || "";
  const FNAME = { hum: "인문", soc: "사회", biz: "상경", edu: "교육", nat: "자연", eng: "공학", med: "의약·보건", art: "예체능" };
  function rank(list, t, r, weak, fd) {
    const goal = String((r && r.track && r.track.note) || "") + " " + String((r && r.goal) || "");
    return list.map((x) => {
      let key = x.res && x.res.eq ? x.res.eq.g : 9; // 학교 내신과 비교할 수 없는 대학은 뒤로
      const why = [];
      if (fd && x.dep) { if (x.dep.length) why.push(`${fd.label} 학과 ${x.dep.length}개`); else { key += 3; why.push(`${fd.label} 학과를 찾지 못함`); } }
      if (x.res && x.res.eq) why.push(`검정고시가 학교 내신 ${x.res.eq.txt} 정도로 계산`);
      const nomin = t && t.path === "ged_susi0";
      if (x.u.csatNone && (weak || nomin)) { key -= nomin ? 3 : 1.5; why.push(nomin ? "수능최저 없음 (진학 경로와 맞음)" : "수능최저 없음"); }
      if (/거점|국립/.test(goal) && x.u.grp === "거점국립대") { key -= 0.5; why.push("진학 목표(국립대)와 맞음"); }
      if (/수도권/.test(goal) && x.u.grp === "수도권") { key -= 0.5; why.push("진학 목표(수도권)와 맞음"); }
      return { ...x, key, why };
    }).sort((a, b) => a.key - b.key);
  }

  // 간호학과를 고르지 않은 학생에게는 간호학과 문장을 빼고 보여 준다
  const noNurse = (s) => String(s || "").split(/(?<=\.)\s+/).filter((x) => !/간호/.test(x)).join(" ").trim();
  // 수능최저 글에서 간호 숫자만 뺀다 (간호 기준만 있는 글은 그대로 둔다)
  const csatNoNurse = (s) => String(s || "").replace(/간호 (\d+개 합 )?\d+(~\d+)?, /g, "").replace(/, 간호 (\d+개 합 )?\d+(~\d+)?/g, "").replace(/·간호 등/g, " 등");
  // 희망 학과의 전년도(2026학년도) 수시 입시결과 (ipgyeol.js)
  function ipgBlock(t, M, list) {
    const I = window.SRI;
    if (!I) return "";
    const mt = I.matcher(t, M);
    if (!mt) return "";
    const n2 = (v) => (v == null ? "" : String(v));
    const gedOK = (u, r) => { if (!u || !/^교과/.test(r.t)) return false; const m = /\((.+)\)/.exec(r.t); return !m || u.jt.includes(m[1].replace(/^학생부/, "")); };
    const rowHTML = (name, href, rows, u, eq) => rows.map((r, i) => {
      const ok = gedOK(u, r), lim = r.cut != null ? +r.cut : r.avg != null ? +r.avg : null;
      let cmp = "";
      if (ok && eq != null && lim != null) cmp = eq <= lim + 0.005 ? `<span class="lv-good">환산 ${eq.toFixed(2)}등급 · 컷 안</span>` : `<span class="lv-risk">환산 ${eq.toFixed(2)}등급 · ${(eq - lim).toFixed(2)}등급 부족</span>`;
      return `<tr${ok ? ' class="hl"' : ""}>${i === 0 ? `<th rowspan="${rows.length}">${esc(name)}<br><a class="tsrcc" href="${esc(href)}" target="_blank" rel="noopener">${I.YEAR} 입시결과</a></th>` : ""}<td>${esc(r.t)}${ok ? ' <span class="tag sm">검정고시 지원</span>' : ""}</td><td>${esc(r.d)}${r.note ? ` <small class="mute">${esc(r.note)}</small>` : ""}</td><td>${n2(r.q)}</td><td>${r.rate != null ? esc(r.rate) + ":1" : ""}</td><td>${esc(r.fill ?? "")}</td><td>${n2(r.avg)}</td><td>${r.p50 != null ? n2(r.p50) : ""}</td><td>${r.cut != null ? `${n2(r.cut)} <small class="mute">${esc(r.cl)}</small>` : ""}</td><td>${n2(r.low)}</td><td>${cmp}</td></tr>`;
    }).join("");
    let body = "";
    const shown = new Set();
    list.forEach((x) => { const full = I.MORE_SRC[x.u.name]; const rows = I.rowsFor(full ? x.u.name : x.u.k, mt.re); if (full) shown.add(x.u.name); if (rows.length) body += rowHTML(x.u.name, full || I.SRC[x.u.k], rows, x.u, x.res && x.res.eq ? x.res.eq.g : null); });
    let more = "", nMore = 0;
    I.others().filter((un) => !shown.has(un)).forEach((un) => { const rows = I.rowsFor(un, mt.re); if (rows.length) { nMore++; more += rowHTML(un, I.MORE_SRC[un], rows, null, null); } });
    if (!body && !more) return "";
    const head = `<thead><tr><th>대학</th><th>전형</th><th>모집단위</th><th>모집</th><th>경쟁률</th><th>충원<br><small>(최종 예비)</small></th><th>평균</th><th>50%컷</th><th>컷</th><th>최저</th><th>이 학생과 비교</th></tr></thead>`;
    return `<h3>희망 학과 전년도 입시결과 <small class="mute">${I.YEAR}학년도 수시 · ${esc(mt.name)}</small></h3>
      ${body ? `<div class="tw"><table class="ttab tipg">${head}<tbody>${body}</tbody></table></div>` : ""}
      ${more ? `<details class="ipgmore"${body ? "" : " open"}><summary>다른 대학 ${nMore}곳 입시결과 보기</summary><p class="tnote">아래 대학은 교과전형에 검정고시 출신이 지원할 수 있는지, 어떻게 환산하는지 앱에서 아직 확인하지 않았습니다. 지원 전에 그 대학 모집요강을 꼭 확인하세요. 교과는 대표 교과전형, 종합은 대표 종합전형 결과입니다.</p><div class="tw"><table class="ttab tipg">${head}<tbody>${more}</tbody></table></div></details>` : ""}
      <p class="tnote">숫자는 각 대학이 공개한 ${I.YEAR}학년도 수시 입시결과의 <b>최종등록자 학생부 등급</b>(9등급제)입니다. 대학마다 공개하는 컷이 달라 '컷' 칸에 이름(70%·75%·80%컷, 커트라인)을 함께 적었고, 빈칸은 자료에 없는 항목입니다. 충북대는 경쟁률 칸이 없어 지원÷모집으로 계산했습니다. 전북대는 교과·종합을 '사회과학계열·생활과학계열'처럼 계열로 뽑아 계열 전체 결과이고, 제주대는 주요교과 등급입니다. '최저'는 합격(등록)한 학생 중 가장 낮은 등급입니다. <span class="tag sm">검정고시 지원</span> 줄은 검정고시로 지원할 수 있는 교과전형이고, '이 학생과 비교'는 위 표의 검정고시 환산(학교 내신 몇 등급 정도)을 그 컷과 견준 참고용입니다(종합전형은 서류 평가라 비교하지 않음). 수능최저는 위 표의 '수능최저' 칸(2027학년도 요강)을 보세요.</p>`;
  }
  function section(t, r) {
    if (!t || !/ged|alt_none/.test(t.path || "")) return "";
    const ged = gedOf(r);
    const M = window.SRM ? window.SRM.find(t.major) : null;
    const nurse = M && M.k === "nurse";
    const tr = trackOf(t) || (M ? M.field : "");
    const weak = arr(r && r.subjects).filter((s) => s.level === "risk").length >= 2;
    // 희망 계열(또는 희망 학과·관심 분야)에 맞는 학과 (depts.js)
    const SD = window.SRD, SI = window.SRI, mt = SI && SI.matcher ? SI.matcher(t, M) : null;
    const fld = tr && tr !== "undecided" ? tr : "";
    const fd = SD && (fld || mt) ? { field: fld, re: mt ? mt.re : null, label: [fld ? FNAME[fld] + " 계열" : "", mt ? mt.name : ""].filter(Boolean).join(" · ") } : null;
    let list = UNIVS.map((u) => ({ u, res: ged ? calc(u, ged, tr) : null, dep: fd && SD.D[u.name] ? SD.forField(u.name, fd.field, fd.re) : null }));
    if (nurse) list = list.filter((x) => x.u.nurse);
    list = rank(list, t, r, weak, fd);
    const failAll0 = ged && Object.values(ged).some((v) => v < 60);
    // 아직 검정고시 합격 전이면 '추천'을 붙이지 않는다 (환산 결과가 의미 없음)
    const top = new Set(failAll0 || !ged ? [] : list.filter((x) => x.res && x.res.eq && (!x.dep || x.dep.length)).slice(0, 3).map((x) => x.u.k));
    const depCell = (x) => {
      if (!fd) return "";
      if (!x.dep) return `<td><small class="mute">학과 목록 없음</small></td>`;
      if (!x.dep.length) return `<td><small class="mute">${esc(fd.label)} 학과를 찾지 못함</small></td>`;
      const N = 8, hit = (n) => fd.re && fd.re.test(n);
      return `<td class="udep">${x.dep.slice(0, N).map((n) => hit(n) ? `<b>${esc(n)}</b>` : esc(n)).join(", ")}${x.dep.length > N ? ` <small class="mute">외 ${x.dep.length - N}개</small>` : ""}</td>`;
    };
    const gedTxt = ged ? Object.entries(ged).map(([s, v]) => `${s} ${v}`).join(" · ") : "";
    const failAll = ged && Object.values(ged).some((v) => v < 60);
    const rows = list.map((x) => {
      const u = x.u, rs = x.res;
      const result = !rs ? "-" : `${esc(rs.txt)}${rs.eq && !/등급$/.test(rs.txt) ? `<br><b>학교 내신 ${esc(rs.eq.txt)}</b>` : ""}${rs.fail && rs.fail.length ? `<br><span class="lv-risk">60점 미만: ${esc(rs.fail.join("·"))}</span>` : ""}${rs.miss && rs.miss.length ? `<br><small class="mute">점수 없음: ${esc(rs.miss.join("·"))}</small>` : ""}`;
      return `<tr${top.has(u.k) ? ' class="hl"' : ""}><th>${top.has(u.k) ? '<span class="tag sm">추천</span> ' : ""}${esc(u.name)}<br><small class="mute">${esc(u.grp)} · ${esc(u.where)}</small></th>
        <td>${esc(u.jt)}<br><small class="mute">${esc(u.how)}</small>${u.warn ? `<br><small class="lv-risk">${esc(u.warn)}</small>` : ""}</td>
        <td>${result}</td>${depCell(x)}<td>${esc(nurse ? u.csat : csatNoNurse(u.csat))}</td><td>${nurse ? `${u.nurse ? "간호학과 있음" : ""}${u.hosp ? `<br><small><b>자대병원</b> ${hospTxt(u.hosp)}</small>` : ""}${u.other ? `${u.nurse ? "<br>" : ""}<small>${esc(u.other)}</small>` : ""}` : (noNurse(u.other) ? `<small>${esc(noNurse(u.other))}</small>` : "")}${top.has(u.k) && x.why.length ? `<br><small class="mute">추천 이유: ${esc(x.why.join(", "))}</small>` : ""}</td>
        <td class="tsrcc"><a href="${esc(u.url)}" target="_blank" rel="noopener">2027 수시 모집요강</a> ${esc(u.pages)}</td></tr>`;
    }).join("");
    const subjInputs = ["국어", "수학", "영어", "사회", "과학", "도덕", "한국사"].map((s) => `<label>${s}<input type="number" min="0" max="100" data-s="${s}" value="${ged && ged[s] != null ? ged[s] : ""}"></label>`).join("");
    return `<h3>추천 대학과 검정고시 환산 점수</h3>
      <p>${ged ? `이 학생 고졸 검정고시 점수(과목별 최고점): <b>${esc(gedTxt)}</b>` : "리포트에 고졸 검정고시 점수가 없어 환산하지 못했습니다. 아래 칸에 점수를 넣어 계산해 볼 수 있습니다."}${nurse ? " · 희망 학과가 간호학과라 간호학과가 있는 대학만 보여 줍니다." : ""}${fd ? `<br><small class="mute">'맞는 학과'는 이 학생의 ${esc(fd.label)}에 맞는 모집단위입니다 (굵게 = 희망 학과·관심 분야와 바로 맞는 학과). 각 대학 ${SD.YEAR}학년도 수시 모집요강에서 학과 이름을 자동으로 뽑은 것이라 일부 빠지거나 다른 이름이 섞일 수 있으니 지원 전 요강에서 확인하세요. 맞는 학과가 없는 대학은 추천에서 뺍니다.</small>` : ""}</p>
      ${failAll ? `<p class="tnote lv-risk">아직 60점 미만 과목이 있습니다. 교과전형은 원서 접수 전에 검정고시에 합격해야 지원할 수 있습니다 (예: 충남대 요강 p.21 '원서접수 이전에 합격한 자에 한함'). 그래서 지금은 '추천'을 붙이지 않았습니다. 아래 '다른 점수로 계산해 보기'에 목표 점수를 넣어 보세요.</p>` : ""}
      <div class="tw"><table class="ttab tuniv" data-track="${esc(tr)}" data-nurse="${nurse ? 1 : ""}"><thead><tr><th>대학</th><th>검정고시로 지원할 수 있는 교과전형 · 환산 방법</th><th>이 학생 환산</th>${fd ? `<th>맞는 학과<br><small>${esc(fd.label)}</small></th>` : ""}<th>수능최저</th><th>${nurse ? "학과" : "참고"}</th><th>근거</th></tr></thead><tbody>${rows}</tbody></table></div>
      <details class="ucalc noprint"><summary>다른 점수로 계산해 보기 (목표 점수 넣기)</summary><div class="ucin">${subjInputs}</div><div class="ucout"></div></details>
      ${ipgBlock(t, M, list)}
      <p class="tnote"><b>교과전형에 검정고시로 지원할 수 없는 대학</b> (같은 2027학년도 요강 확인): ${NOT_OK.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>(${esc(x.pages)}) — ${esc(nurse ? x.why : noNurse(x.why))}${nurse && x.hosp ? ` (자대병원: ${hospTxt(x.hosp)})` : ""}`).join(" / ")}</p>
      <p class="tnote">환산 방법·수능최저는 각 대학 <b>2027학년도</b> 수시 모집요강 기준입니다(학생 목표 학년도 요강은 해마다 바뀌니 다시 확인). '이 학생 환산'은 요강의 산출식으로 계산한 값이고, '학교 내신 ○등급'은 같은 요강의 학교 내신 등급별 점수와 비교한 것입니다. <span class="tsrc d">리뉴젠 제안</span> '추천'은 환산 결과·수능최저 유무·진학 목표로 정한 참고용 순서이며 합격 가능성이 아닙니다. 확인한 대학만 넣었습니다(${UNIVS.length + NOT_OK.length}곳).${nurse ? " 자대병원(대학 부속·소속 병원)은 모집요강이 아니라 각 대학·병원 공식 누리집 기준이며, 학생 실습 병원과는 다를 수 있습니다." : ""}</p>`;
  }
  // '다른 점수로 계산해 보기': 입력하면 대학별 결과 다시 계산
  document.addEventListener("input", (e) => {
    const box = e.target.closest && e.target.closest(".ucalc");
    if (!box) return;
    const tbl = box.previousElementSibling && box.previousElementSibling.querySelector("table.tuniv");
    const tr = tbl ? tbl.dataset.track : "", nurse = tbl && tbl.dataset.nurse;
    const ged = {};
    box.querySelectorAll("input[data-s]").forEach((i) => { const v = parseFloat(i.value); if (!isNaN(v)) ged[i.dataset.s] = Math.max(0, Math.min(100, v)); });
    const out = box.querySelector(".ucout");
    if (!Object.keys(ged).length) { out.innerHTML = ""; return; }
    const rows = UNIVS.filter((u) => !nurse || u.nurse).map((u) => { const rs = calc(u, ged, tr); return rs ? `<tr><th>${esc(u.name)}</th><td>${esc(rs.txt)}</td><td>${rs.eq && !/등급$/.test(rs.txt) ? "학교 내신 " + esc(rs.eq.txt) : ""}${rs.fail.length ? ` <span class="lv-risk">60점 미만: ${esc(rs.fail.join("·"))}</span>` : ""}</td></tr>` : ""; }).join("");
    out.innerHTML = `<div class="tw"><table class="ttab"><tbody>${rows}</tbody></table></div>`;
  });
  function sources(t) {
    if (!t || !/ged|alt_none/.test(t.path || "")) return [];
    const out = UNIVS.map((u) => ({ title: `${u.name} 2027학년도 수시 모집요강 (검정고시 성적 반영 ${u.pages})`, url: u.url }));
    const I = window.SRI, M = window.SRM ? window.SRM.find(t.major) : null;
    if (I && I.matcher(t, M)) Object.entries(I.SRC).forEach(([k, url]) => { const u = UNIVS.find((x) => x.k === k); if (u) out.push({ title: `${u.name} ${I.YEAR}학년도 수시 입시결과`, url }); });
    if (I && I.matcher(t, M)) Object.entries(I.MORE_SRC).forEach(([un, url]) => out.push({ title: `${un} ${I.YEAR}학년도 수시 입시결과`, url }));
    return out;
  }

  window.SRU = { UNIVS, NOT_OK, EXCLUDE, gedOf, calc, section, sources };
})();
