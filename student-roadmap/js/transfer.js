// 대학 편입 준비 안내 — 로드맵에 '편입'(사이버대·4년제·3학년 편입 등)이 들어 있는 학생 리포트에 자동으로 붙는다.
// window.SRTF = { detect(report), section(report), sources(report) }
(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const arr = (v) => (Array.isArray(v) ? v : []);

  // 근거 자료 (2027학년도 편입 요강·공개 자료, 2027.01 확인)
  const SRC = {
    hd: { title: "한동대학교 2027학년도 편입학 모집계획 (원서 2026.12.21~24, 면접 2027.1.30, 합격 2027.2.4)", url: "https://admissions.handong.edu/ext/bbs/download.dcp?id=16218" },
    ys: { title: "연세대학교 2027학년도 편입학전형 요강 (일반편입·학사편입)", url: "https://www2.yonsei.ac.kr/entrance/2027/transfer/docu/0.2027_transfer_plan.pdf" },
    ew: { title: "이화여자대학교 편입학 모집요강 (일반편입: 4학기 수료 + 최소 학점, 전문학사)", url: "https://admission.ewha.ac.kr/upload/GUIDES/20201211120037V4Y5TA.pdf" },
    kk: { title: "건국대 2027학년도 편입학 모집 (원서 12월 1~3일)", url: "https://www.specialtimes.co.kr/news/articleView.html?idxno=492054" },
    sy: { title: "삼육대 편입학 모집 (토익·토플 환산, 원서 마감 기준 2년 이내 성적)", url: "https://www.syu.ac.kr/blog/%ed%8e%b8%ec%9e%85%ed%95%99-181%eb%aa%85-%eb%aa%a8%ec%a7%91-14%ec%9d%bc%eb%b6%80%ed%84%b0-%ec%9b%90%ec%84%9c%ec%a0%91%ec%88%98/" },
    hy: { title: "한양사이버대학교 학부 모집요강 (2학년 편입 35학점, 3학년 편입 70학점·학점은행제 학점 인정)", url: "https://go.hycu.ac.kr/content/05sub/style0005/file/(%ED%95%99%EB%B6%80)%EB%AA%A8%EC%A7%91%EC%9A%94%EA%B0%95.pdf" },
    lk: { title: "링커리어 · 2027 편입 일정 정리 (주요 대학 원서·시험·발표 시기, 서류 준비 시기)", url: "https://community.linkareer.com/employment_data/6782947" },
    cb: { title: "국가평생교육진흥원 학점은행제", url: "https://www.cb.or.kr" },
  };
  const cite = (...k) => `<span class="tsrcc">(${k.map((x) => esc(SRC[x].title.split(" (")[0])).join(", ")})</span>`;

  const textOf = (r) => JSON.stringify([arr(r.plans).map((p) => [p.title, p.desc, arr(p.tags), arr(p.segments).map((s) => s.label), arr(p.events).map((e) => e.label + " " + (e.detail || "")), arr(p.blocks).filter((b) => b.subject === "*").map((b) => b.text)]), arr(r.tracks)]);
  // 대학 편입인지 (일반고 복학·편입은 빼고)
  function detect(r) {
    if (!r) return false;
    if (arr(r.tracks).some((t) => /편입/.test(t.tag || "") && !/고등학교|일반고|복학/.test((t.title || "") + (t.sub || "")))) return true;
    const s = textOf(r);
    return /(사이버|4년제|대학|3학년|학점은행|일반편입|학사편입)[^"]{0,20}편입|편입[^"]{0,12}(대학|3학년|4년제|간호|학과)/.test(s);
  }
  const ym = (v) => { const m = /^(\d{4})-(\d{2})/.exec(v || ""); return m ? { y: +m[1], m: +m[2] } : null; };
  // 편입 목표 시기: '편입' 사건(3학년 편입 등) → 없으면 '편입' 구간 시작 연도
  function target(r) {
    for (const p of arr(r.plans)) {
      const e = arr(p.events).filter((x) => /편입/.test(x.label || "") && !/원서|준비/.test(x.label || "")).map((x) => ym(x.at)).filter(Boolean).sort((a, b) => a.y - b.y || a.m - b.m)[0];
      if (e) return { y: e.m >= 9 ? e.y + 1 : e.y, p };
      const sg = arr(p.segments).find((s) => /편입/.test(s.label || ""));
      if (sg && ym(sg.from)) return { y: ym(sg.from).y, p };
    }
    return null;
  }
  const cyberStart = (p) => { const e = arr(p && p.events).find((x) => /사이버/.test(x.label || "")); const s = arr(p && p.segments).find((x) => /사이버/.test(x.label || "")); return ym((e && e.at) || (s && s.from)); };

  function schedule(r) {
    const t = target(r);
    if (!t) return `<p class="tnote">로드맵에 '3학년 편입' 같은 편입 시기(사건)를 넣으면 연도별 준비 일정이 여기에 나옵니다.</p>`;
    const Y = t.y, cs = cyberStart(t.p);
    const rows = [];
    if (cs) rows.push([`${cs.y}년 ${cs.m}월`, "사이버대학(4년제 원격대학) 입학", "학과는 편입하려는 전공과 가깝게 고르면 전공 면접·서류에 유리합니다.", "리뉴젠 제안"]);
    rows.push([`${Y - 2}년 3월 ~ ${Y}년 2월`, "전적 대학 2학년(4개 학기) 수료 + 필요한 학점 채우기", "일반편입은 ‘4학기 수료 + 대학이 정한 최소 학점’(예: 65학점 이상)이 기본입니다. 다니는 학교의 수료 기준을 못 채우면 학점이 넘어도 지원할 수 없습니다. 계절학기는 학점만 인정되고 학기 수에는 들어가지 않습니다.", "ew hd"]);
    rows.push([`${Y - 2}년 ~ ${Y - 1}년`, "전적 대학 성적(학점) 관리", "전적대 성적을 반영하는 대학이 많으니 1학년 첫 학기부터 성적을 챙깁니다.", "리뉴젠 제안"]);
    rows.push([`${Y - 2}년 ~ ${Y - 1}년 봄`, "토익 기초 점수 올리기 (정기시험 꾸준히 응시)", "토익은 원서 마감일 기준 2년 이내 성적만 인정하는 대학이 있어, 이때 딴 점수는 참고용으로 보고 실력을 올리는 데 씁니다.", "sy hd"]);
    rows.push([`${Y - 1}년 1~11월`, "원서에 낼 토익 최고점 만들기 (자연계는 편입수학도)", `${Y - 2}년 12월 이후 성적이면 대부분 2년 안에 듭니다. 대학 환산표의 만점 구간(예: 삼육대 900점)을 목표로 하고, 필기(편입영어)를 따로 보는 대학이면 그 준비도 같이 합니다.`, "sy lk"]);
    rows.push([`${Y - 1}년 8~9월`, "자기소개서·학업계획서 준비 시작", "자소서는 접수 3~4개월 전, 증명서는 접수 3주~1달 전부터 준비하라는 조언이 많습니다.", "lk"]);
    rows.push([`${Y - 1}년 11월 말 ~ 12월 초`, "가고 싶은 대학 모집요강 확인", "편입은 전국 공통 일정이 없어 대학마다 다릅니다. 요강이 나온 뒤 원서까지 한두 달밖에 없습니다.", "lk"]);
    rows.push([`${Y - 1}년 12월 (대학마다 11월 말~12월 말)`, "원서 접수", "예) 2027학년도: 건국대 12.1~3, 한동대 12.21~24.", "kk hd"]);
    rows.push([`${Y}년 1월`, "필기시험 · 면접", "필기 없이 서류·면접으로 뽑는 대학도 있습니다.", "hd lk"]);
    rows.push([`${Y}년 2월`, "합격 발표 · 등록", "", "hd"]);
    rows.push([`${Y}년 3월`, "4년제 대학 3학년으로 편입", "", ""]);
    return `<div class="tw"><table class="ttab"><thead><tr><th>언제</th><th>할 일</th><th>근거</th></tr></thead><tbody>${rows.map(([a, b, n, s]) => `<tr><th>${esc(a)}</th><td><b>${esc(b)}</b>${n ? `<br><small>${esc(n)}</small>` : ""}</td><td class="tsrcc">${s && s !== "리뉴젠 제안" ? s.split(" ").map((k) => esc(SRC[k].title.split(" (")[0])).join(", ") : esc(s)}</td></tr>`).join("")}</tbody></table></div>
      <p class="tnote">${Y}년 3월 편입 기준으로 계산한 일정입니다. 날짜는 해마다·대학마다 달라지니 지원할 해의 모집요강을 꼭 확인하세요.</p>`;
  }

  const ROUTES = [
    { name: "① 사이버대학 → 4년제 일반편입 (토익 반영 전형)", fit: "검정고시·일과 함께 공부하고, 토익 점수로 지원할 때", items: ["4년제 사이버대학(원격대학)에 입학해 1·2학년(4학기)을 마치며 토익 점수를 같이 올립니다.", "수료 학점·성적과 토익 점수로 4년제 대학 3학년 일반편입에 지원합니다. 필기(편입영어) 대신 공인영어 성적을 반영하는 대학·전형을 고르면 토익 하나로 준비할 수 있습니다.", "지원할 대학 요강에서 사이버대학 수료를 인정하는지, 최소 학점이 몇 학점인지 먼저 확인합니다."], s: ["ew", "ys"] },
    { name: "② 학점은행제 → 사이버대학 3학년 편입", fit: "학위를 가장 빨리 받고 싶을 때", items: ["고졸(검정고시) 뒤 학점은행제로 학점을 모읍니다.", "사이버대학은 보통 35학점이면 2학년, 70학점이면 3학년 편입을 받습니다 (학점은행제 학점 인정).", "학점은행제는 1년에 들을 수 있는 학점에 한도가 있어 70학점까지 보통 1년 이상 걸립니다. 편입 뒤 2년이면 학사학위."], s: ["hy", "cb"] },
    { name: "③ 전문대 졸업(또는 학점은행제 전문학사) → 4년제 일반편입", fit: "실무 전공을 먼저 하고 싶을 때", items: ["전문학사학위를 받으면(예정 포함) 4년제 일반편입 자격이 생깁니다.", "4년제를 졸업(학사)했다면 일반편입이 아니라 학사편입으로 지원합니다."], s: ["ew", "ys"] },
  ];

  // 리포트 '토익' 표에서 가장 최근 점수
  function toeic(r) {
    let best = null;
    arr(r.tables).filter((t) => /토익|TOEIC/i.test(t.title || "")).forEach((t) => {
      const cols = arr(t.columns), si = cols.findIndex((c) => /점수/.test(c)), di = cols.findIndex((c) => /날짜|일자/.test(c));
      arr(t.rows).forEach((row) => { const m = /(\d{3})/.exec(String(row[si >= 0 ? si : 2] || "")); if (!m) return; const d = String(row[di >= 0 ? di : 1] || ""); if (!best || d >= best.d) best = { v: +m[1], d, kind: row[0] || "토익" }; });
    });
    return best;
  }
  function toeicBlock(r) {
    const t = toeic(r), goal = 900;
    const now = t ? `<div class="box"><div class="lb">지금 토익</div><b style="font-size:22px">${t.v}점</b> <small>${esc(t.kind)}${t.d ? " · " + esc(t.d) : ""}</small>${t.v < goal ? `<div class="tnote">환산 만점 예시(900점)까지 <b>${goal - t.v}점</b> 남았습니다.</div>` : `<div class="tnote">환산 만점 예시(900점) 이상입니다. 원서 낼 때 2년 안의 성적인지 확인하세요.</div>`}</div>` : `<p class="tnote">리포트 학습 기록에 ‘토익 점수’ 표(시험·날짜·점수)를 넣으면 지금 점수와 목표까지 남은 점수가 여기 나옵니다.</p>`;
    return `<h3>토익으로 편입 준비하기</h3>${now}
      <ul>
        <li><b>토익을 반영하는 대학·전형 고르기</b> — 필기(편입영어) 대신, 또는 함께 공인영어 성적을 점수로 바꿔 반영하는 대학이 있습니다. 목표 대학 2~3곳의 요강에서 ‘공인영어’ 반영 방식과 환산표를 먼저 봅니다. ${cite("lk", "sy")}</li>
        <li><b>목표 점수</b> — 대학마다 환산표가 다릅니다. 예) 삼육대는 토익 900점 이상이면 공인영어 환산 만점입니다. ${cite("sy")}</li>
        <li><b>유효 기간</b> — 원서(서류) 마감일 기준 2년 이내 성적만 인정하는 대학이 있습니다 (예: 한동대는 2024.12.21 이후 성적). 그래서 원서 내기 전 해에 최고점을 만드는 것이 안전합니다. ${cite("sy", "hd")}</li>
        <li><b>꾸준히 응시</b> — 정기시험을 2~3달 간격으로 보며 점수를 기록해 두면(리포트 ‘토익 점수’ 표) 오르는 흐름과 남은 점수를 한눈에 볼 수 있습니다.</li>
      </ul>`;
  }

  function section(r) {
    if (!detect(r)) return "";
    return `<p>로드맵에 대학 편입 계획이 있어, 편입으로 가는 대표 길과 준비 일정을 정리했습니다. 학생 상황에 맞는 길을 골라 로드맵에 반영하세요.</p>
      <h3>추천 루트</h3>
      <div class="tsub">${ROUTES.map((x) => `<div class="act"><b>${esc(x.name)}</b><small style="display:block;color:var(--mute,#667);margin:2px 0 4px">이럴 때: ${esc(x.fit)}</small><ul>${x.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul><p class="tnote">${cite(...x.s)}</p></div>`).join("")}</div>
      ${toeicBlock(r)}
      <h3>편입 일정과 준비 과정</h3>${schedule(r)}
      <h3>지금부터 챙길 것</h3>
      <ul>
        <li><b>희망 대학·학과 2~3곳 정하기</b> — 지원 자격(최소 학점, 사이버대 인정 여부)과 시험 과목이 학교마다 달라 목표가 정해져야 준비가 정확해집니다.</li>
        <li><b>토익</b> — 위 ‘토익으로 편입 준비하기’대로 목표 대학 환산표에 맞춰 점수를 올리고, 필기(편입영어)를 보는 대학을 함께 지원하면 그 준비도 더합니다. ${cite("lk", "sy")}</li>
        <li><b>학점</b> — 수료 기준 학점을 못 채우면 지원 자체가 안 되고, 전적대 성적을 반영하는 곳도 많습니다. ${cite("hd", "ew")}</li>
        <li><b>서류</b> — 자기소개서·학업계획서는 원서 3~4개월 전, 증명서는 3주~1달 전부터. ${cite("lk")}</li>
      </ul>
      <p class="tnote">편입 제도와 일정은 2027학년도 요강·공개 자료(2027년 1월 확인) 기준이며, 대학마다 다릅니다. 실제 지원 전에는 그 해 모집요강을 꼭 확인하세요.</p>`;
  }
  function sources(r) { return detect(r) ? Object.values(SRC) : []; }

  window.SRTF = { detect, section, sources, target, toeic };
})();
