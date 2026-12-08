// 선생님 화면: 로그인 → 학생 목록 → 자료 입력 → AI 분석 → 리포트·공유 링크
{
  const { esc, fmtDate } = window.SR;
  const sb = supabase.createClient(window.SR_CONFIG.url, window.SR_CONFIG.key);
  const root = document.getElementById("root");
  const S = { session: null, list: [], cur: null, files: [], busy: false, q: "" };
  const FIELDS = [
    ["goal", "진학 목표", "예: 수시 학생부교과 일반 (검정고시 + 수능최저) / 학과 미정, 2028학년도 지원 예상", 2],
    ["career", "진로 적성", "흥미(예: R 현실형·C 관습형), 적성, 가치관, 관심 직업", 3],
    ["faith", "신앙/선교", "예: 아침예배 및 평일·주일예배, 트리플스쿨 독서", 2],
    ["life", "생활", "예: 시간바인더 관리, 공간 관리, 패밀리 리더 훈련", 2],
    ["records", "성적·학습 기록", "검정고시, 학력평가(모의고사), 월말평가 점수를 날짜와 함께 붙여 넣으세요.\n예) 2026.04 검정고시: 국84 수100 영100 사76 과100 도92 한64\n예) 월말평가 고A 수학: 5월 21, 6월 56, 7월 53, 9월 48, 10월 47.75, 11월 17", 8],
    ["plan", "현재 학습 계획", "시기별 수강 과목, 다음 검정고시 응시 과목 등. 진학 계획 슬라이드를 첨부해도 됩니다.", 4],
    ["memo", "담임 메모·요청 사항", "예: 수학 보완 계획을 자세히, 학부모 상담용으로 쉽게", 2],
  ];
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const token = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const shareUrl = (t) => new URL("share.html?t=" + encodeURIComponent(t), location.href.split("#")[0]).href;

  async function errMsg(error) {
    try { const j = await error.context.json(); return j.error + (j.detail ? ` (${j.detail})` : ""); } catch { return error.message || String(error); }
  }

  // ── 로그인 ──
  function loginView(msg = "") {
    document.getElementById("logout").hidden = true;
    document.getElementById("who").textContent = "";
    root.innerHTML = `<div class="login panel">
      <h1>선생님 로그인</h1><p class="note">리뉴젠 홈페이지의 교사·관리자 계정으로 로그인합니다.</p>
      ${msg ? `<div class="msg err">${esc(msg)}</div>` : ""}
      <form id="lf"><label class="f" for="em">이메일</label><input class="i" id="em" type="email" autocomplete="username" required>
      <label class="f" for="pw">비밀번호</label><input class="i" id="pw" type="password" autocomplete="current-password" required>
      <div class="bar" style="margin-top:16px"><button class="btn pri" style="flex:1">로그인</button><button class="btn" type="button" id="gg">Google로 로그인</button></div></form></div>`;
    document.getElementById("lf").onsubmit = async (e) => {
      e.preventDefault();
      const { error } = await sb.auth.signInWithPassword({ email: em.value.trim(), password: pw.value });
      if (error) loginView("로그인하지 못했습니다: " + error.message);
    };
    document.getElementById("gg").onclick = () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.href.split("#")[0].split("?")[0] } });
  }

  async function route() {
    if (!S.session) return loginView();
    const { data: staff } = await sb.rpc("is_staff");
    document.getElementById("who").textContent = S.session.user.email || "";
    document.getElementById("logout").hidden = false;
    if (staff !== true) {
      root.innerHTML = `<div class="login panel"><h1>교직원 전용입니다</h1><p>이 계정(${esc(S.session.user.email)})은 교사·관리자 권한이 없습니다. 관리자에게 권한을 요청해 주세요.</p><p class="note">학생·학부모님은 선생님이 보내드린 공유 링크로 리포트를 보실 수 있습니다.</p></div>`;
      return;
    }
    root.innerHTML = `<div class="app"><aside class="side noprint">
        <button class="btn pri" id="new">+ 새 학생</button>
        <input class="i" id="q" placeholder="이름 검색" value="${esc(S.q)}">
        <div class="list" id="list"></div></aside>
      <main class="main"><div class="wrap" id="main"></div></main></div>`;
    document.getElementById("new").onclick = () => { S.cur = null; S.files = []; history.replaceState(null, "", location.pathname); formView(); renderList(); };
    document.getElementById("q").oninput = (e) => { S.q = e.target.value; renderList(); };
    await loadList();
    const id = location.hash.startsWith("#s-") ? location.hash.slice(3) : null;
    if (id) open(id); else homeView();
  }

  async function loadList() {
    const { data, error } = await sb.from("sr_students").select("id,name,age,entered,analyzed_at,updated_at,share_enabled").order("updated_at", { ascending: false });
    if (error) { document.getElementById("list").innerHTML = `<div class="msg err">${esc(error.message)}</div>`; return; }
    S.list = data;
    renderList();
  }
  function renderList() {
    const el = document.getElementById("list");
    if (!el) return;
    const rows = S.list.filter((s) => !S.q || s.name.includes(S.q.trim()));
    el.innerHTML = rows.length ? rows.map((s) => `<button class="stu ${S.cur && S.cur.id === s.id ? "on" : ""}" data-id="${esc(s.id)}"><b>${esc(s.name)}${s.age ? ` (${esc(s.age)})` : ""}${s.analyzed_at ? `<span class="dot ok">분석 완료</span>` : `<span class="dot">분석 전</span>`}</b><small>${s.entered ? "입소 " + esc(s.entered) + " · " : ""}수정 ${esc(fmtDate(s.updated_at))}${s.share_enabled ? " · 공유 중" : ""}</small></button>`).join("") : `<p class="note">${S.list.length ? "검색 결과가 없습니다." : "아직 학생이 없습니다."}</p>`;
    el.querySelectorAll(".stu").forEach((b) => (b.onclick = () => open(b.dataset.id)));
  }

  function homeView() {
    document.getElementById("main").innerHTML = `<div class="panel"><h1 style="margin:0 0 6px;font-size:28px">학생 진로·학습 분석</h1>
      <p>학생 자료를 넣으면 AI가 강점과 보완할 부분을 찾고, 진학 로드맵과 실행 계획을 만들어 드립니다.</p>
      <div class="grid3" style="margin-top:16px">
        <div class="box"><div class="lb">1. 자료 입력</div>진학 목표, 진로 적성, 성적 기록을 붙여 넣거나 성적표·계획 슬라이드를 사진/PDF로 첨부합니다.</div>
        <div class="box"><div class="lb">2. AI 분석</div>강점·보완점, 진학 로드맵, 보완 실행 계획, 자료끼리 맞지 않는 부분을 정리합니다.</div>
        <div class="box"><div class="lb">3. 학부모 공유</div>리포트마다 공유 링크를 만들어 카톡으로 보냅니다. 링크는 언제든 끌 수 있습니다.</div>
      </div><div class="bar" style="margin-top:18px"><button class="btn pri" id="go">+ 새 학생 추가</button></div></div>`;
    document.getElementById("go").onclick = () => document.getElementById("new").click();
  }

  async function open(id) {
    const { data, error } = await sb.from("sr_students").select("*").eq("id", id).maybeSingle();
    if (error || !data) { homeView(); return; }
    S.cur = data; S.files = [];
    history.replaceState(null, "", "#s-" + id);
    renderList();
    data.report ? reportView() : formView();
  }

  // ── 입력 폼 ──
  function formView(msg = "") {
    const c = S.cur, inp = (c && c.input) || {};
    document.getElementById("main").innerHTML = `<form class="panel" id="f">
      <h1 style="margin:0;font-size:26px">${c ? esc(c.name) + " 자료 수정" : "새 학생"}</h1>
      ${msg ? `<div class="msg err">${esc(msg)}</div>` : ""}
      <div class="grid3"><div><label class="f" for="name">이름</label><input class="i" id="name" required value="${esc(c ? c.name : "")}"></div>
      <div><label class="f" for="age">나이</label><input class="i" id="age" type="number" min="5" max="40" value="${esc(c ? c.age ?? "" : "")}"></div>
      <div><label class="f" for="entered">입소 시기</label><input class="i" id="entered" placeholder="2026년 2월" value="${esc(c ? c.entered ?? "" : "")}"></div></div>
      ${FIELDS.map(([k, l, ph, rows]) => `<label class="f" for="${k}">${l}</label><textarea class="i" id="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(inp[k] || "")}</textarea>`).join("")}
      <label class="f" for="fi">자료 첨부<small>성적표·진학 계획 슬라이드 사진 또는 PDF (최대 10개, 분석에만 쓰고 저장하지 않음)</small></label>
      <input class="i" id="fi" type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf">
      <div class="files" id="fl"></div>
      <div class="bar" style="margin-top:20px"><button class="btn pri" id="an" type="submit">저장하고 AI 분석</button><button class="btn" type="button" id="sv">저장만</button>${c && c.report ? `<button class="btn" type="button" id="cx">리포트로 돌아가기</button>` : ""}</div>
      <p class="note">첨부 파일에서 읽은 점수와 계획은 분석 후 '성적·학습 기록'에 글로 덧붙여 두어, 다음에 다시 분석할 때도 쓰입니다.</p></form>`;
    renderFiles();
    document.getElementById("fi").onchange = (e) => addFiles(e.target.files);
    document.getElementById("f").onsubmit = (e) => { e.preventDefault(); save(true); };
    document.getElementById("sv").onclick = () => save(false);
    const cx = document.getElementById("cx"); if (cx) cx.onclick = reportView;
  }
  function renderFiles() {
    const el = document.getElementById("fl");
    if (!el) return;
    el.innerHTML = S.files.map((f, i) => `<span>${esc(f.name)}<button type="button" data-i="${i}" aria-label="빼기">✕</button></span>`).join("");
    el.querySelectorAll("button").forEach((b) => (b.onclick = () => { S.files.splice(+b.dataset.i, 1); renderFiles(); }));
  }
  async function addFiles(list) {
    for (const f of list) {
      if (S.files.length >= 10) break;
      try {
        if (f.type === "application/pdf") {
          if (f.size > 8e6) { alertBox(`${f.name}: PDF는 8MB 이하만 됩니다.`); continue; }
          const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1]); r.onerror = no; r.readAsDataURL(f); });
          S.files.push({ name: f.name, type: f.type, data });
        } else {
          const bmp = await createImageBitmap(f);
          const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
          const cv = document.createElement("canvas");
          cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
          const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height);
          S.files.push({ name: f.name, type: "image/jpeg", data: cv.toDataURL("image/jpeg", 0.85).split(",")[1] });
        }
      } catch { alertBox(`${f.name}을(를) 읽지 못했습니다.`); }
    }
    renderFiles();
  }
  function alertBox(t) {
    const f = document.getElementById("f");
    if (!f) return;
    const d = document.createElement("div"); d.className = "msg err"; d.textContent = t; f.insertBefore(d, f.children[1]);
  }

  function readForm() {
    const v = (id) => document.getElementById(id).value.trim();
    const input = {}; FIELDS.forEach(([k]) => (input[k] = v(k)));
    return { name: v("name"), age: v("age") ? +v("age") : null, entered: v("entered") || null, input };
  }

  async function save(analyze) {
    if (S.busy) return;
    const row = readForm();
    if (!row.name) return alertBox("이름을 적어 주세요.");
    const q = S.cur ? sb.from("sr_students").update(row).eq("id", S.cur.id) : sb.from("sr_students").insert(row);
    const { data, error } = await q.select().single();
    if (error) return alertBox("저장하지 못했습니다: " + error.message);
    S.cur = data;
    history.replaceState(null, "", "#s-" + data.id);
    await loadList();
    if (analyze) run(); else (data.report ? reportView() : formView());
  }

  // ── AI 분석 ──
  async function run() {
    S.busy = true;
    const t0 = Date.now();
    const main = document.getElementById("main");
    main.innerHTML = `<div class="panel"><div class="bar"><span class="spin"></span><b>${esc(S.cur.name)} 학생 자료를 분석하고 있습니다</b></div><p class="note" id="el">보통 1~2분 걸립니다. 이 화면을 닫지 말아 주세요.</p></div>`;
    const tick = setInterval(() => { const e = document.getElementById("el"); if (e) e.textContent = `${Math.round((Date.now() - t0) / 1000)}초 지났습니다. 보통 1~2분 걸립니다. 이 화면을 닫지 말아 주세요.`; }, 1000);
    const c = S.cur;
    const { data, error } = await sb.functions.invoke("sr-analyze", { body: { input: { name: c.name, age: c.age ? String(c.age) : "", entered: c.entered || "", ...c.input }, files: S.files.map(({ type, data }) => ({ type, data })), today: today() } });
    clearInterval(tick);
    S.busy = false;
    if (error || !data || !data.report) return formView("분석하지 못했습니다: " + (error ? await errMsg(error) : "응답이 비어 있습니다."));
    const report = data.report;
    const input = { ...c.input };
    if (S.files.length && report.sourceText) input.records = `${input.records ? input.records + "\n\n" : ""}[첨부 자료에서 읽은 내용 · ${today()}]\n${report.sourceText}`;
    delete report.sourceText;
    const { data: row, error: e2 } = await sb.from("sr_students").update({ report, input, analyzed_at: new Date().toISOString() }).eq("id", c.id).select().single();
    if (e2) return formView("결과를 저장하지 못했습니다: " + e2.message);
    S.cur = row; S.files = [];
    await loadList();
    reportView();
  }

  // ── 리포트 ──
  function reportView(note = "") {
    const c = S.cur;
    const main = document.getElementById("main");
    const link = c.share_enabled && c.share_token ? shareUrl(c.share_token) : "";
    main.innerHTML = `<div class="noprint" style="margin-bottom:18px">
      <div class="bar"><button class="btn" id="ed">자료 수정</button><button class="btn" id="re">다시 분석</button><button class="btn" id="cp">요약 복사</button><button class="btn" id="pr">인쇄·PDF</button><span style="flex:1"></span><button class="btn warn" id="dl">삭제</button></div>
      <div class="panel share"><b>학생·학부모 공유</b>
        ${link ? `<p class="note" style="margin:4px 0 8px">이 링크를 받은 사람은 로그인 없이 리포트를 볼 수 있습니다. '확인이 필요한 부분'은 보이지 않습니다.</p>
          <div class="bar"><input class="i" id="lk" readonly value="${esc(link)}"><button class="btn pri" id="lc">링크 복사</button><a class="btn" href="${esc(link)}" target="_blank" rel="noopener">미리보기</a></div>
          <div class="bar" style="margin-top:8px"><button class="btn" id="ln">새 링크로 바꾸기</button><button class="btn warn" id="lo">공유 끄기</button></div>`
        : `<p class="note" style="margin:4px 0 8px">공유가 꺼져 있습니다. 링크를 만들면 카톡 등으로 보낼 수 있습니다.</p><button class="btn pri" id="lm">공유 링크 만들기</button>`}
      </div>${note ? `<div class="msg">${esc(note)}</div>` : ""}</div><div id="rp"></div>`;
    window.SR.render(document.getElementById("rp"), c, { internal: true });
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on("ed", () => formView());
    on("re", () => formView());
    on("pr", () => window.print());
    on("cp", async () => { try { await navigator.clipboard.writeText(window.SR.toText(c)); reportView("요약을 복사했습니다."); } catch { reportView("복사하지 못했습니다. 브라우저 권한을 확인해 주세요."); } });
    on("lc", async () => { const lk = document.getElementById("lk"); try { await navigator.clipboard.writeText(lk.value); reportView("공유 링크를 복사했습니다."); } catch { lk.select(); } });
    const setShare = async (patch, msg) => {
      const { data, error } = await sb.from("sr_students").update(patch).eq("id", c.id).select().single();
      if (error) return reportView("바꾸지 못했습니다: " + error.message);
      S.cur = data; await loadList(); reportView(msg);
    };
    on("lm", () => setShare({ share_enabled: true, share_token: c.share_token || token() }, "공유 링크를 만들었습니다."));
    on("ln", () => setShare({ share_enabled: true, share_token: token() }, "새 링크로 바꿨습니다. 예전 링크는 더 이상 열리지 않습니다."));
    on("lo", () => setShare({ share_enabled: false }, "공유를 껐습니다. 링크가 더 이상 열리지 않습니다."));
    on("dl", () => {
      const b = document.getElementById("dl");
      if (b.dataset.sure) {
        sb.from("sr_students").delete().eq("id", c.id).then(({ error }) => {
          if (error) return reportView("삭제하지 못했습니다: " + error.message);
          S.cur = null; history.replaceState(null, "", location.pathname); loadList(); homeView();
        });
      } else { b.dataset.sure = "1"; b.textContent = "정말 삭제할까요? 한 번 더 누르세요"; }
    });
  }

  document.getElementById("logout").onclick = () => sb.auth.signOut();
  sb.auth.onAuthStateChange((ev, session) => {
    const changed = (S.session && S.session.user.id) !== (session && session.user.id);
    S.session = session;
    if (changed || ev === "SIGNED_OUT" || ev === "INITIAL_SESSION") setTimeout(route, 0);
  });
}
