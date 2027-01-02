// 선생님 화면: 로그인 → 학생 목록 → 자료 입력 → 리포트·공유 링크
{
  const { esc, fmtDate } = window.SR;
  const sb = supabase.createClient(window.SR_CONFIG.url, window.SR_CONFIG.key);
  const root = document.getElementById("root");
  const S = { session: null, list: [], cur: null, busy: false, q: "" };
  const DRIVE_ROOT = "https://drive.google.com/drive/folders/1lIVviejZ0j4HekMLSpArrz9njF-8accp";
  const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : "");
  const FIELDS = [
    ["goal", "진학 목표", "예: 수시 학생부교과 일반 (검정고시 + 수능최저) / 학과 미정, 2028학년도 지원 예상", 2],
    ["career", "진로 적성", "흥미(예: R 현실형·C 관습형), 적성, 가치관, 관심 직업", 3],
    ["records", "기타 기록·메모", "위 표에 넣기 어려운 기록 (상담 내용, 특이사항 등)", 3],
    ["plan", "현재 학습 계획", "시기별 수강 과목, 다음 검정고시 응시 과목 등 (그림 로드맵은 '로드맵 만들기'에서)", 4],
    ["memo", "담임 메모·요청 사항", "예: 수학 보완 계획을 자세히, 학부모 상담용으로 쉽게", 2],
  ];
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const token = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const shareUrl = (t) => new URL("share.html?t=" + encodeURIComponent(t), location.href.split("#")[0]).href;


  async function loadComms() {
    let { data, error } = await sb.from("sr_communities").select("name,drive").order("sort").order("name");
    if (error) ({ data } = await sb.from("sr_communities").select("name").order("sort").order("name"));
    S.comms = (data || []).map((r) => r.name);
    S.commDrive = {}; (data || []).forEach((r) => { if (r.drive) S.commDrive[r.name] = r.drive; });
    return S.comms;
  }
  const commSel = (id, val, opts = {}) => `<select class="i${opts.sm ? " sm" : ""}" id="${id}" ${opts.attr || ""}>${opts.empty !== false ? `<option value="">${opts.emptyText || "공동체 미지정"}</option>` : ""}${(S.comms || []).map((c) => `<option ${c === val ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>`;

  // ── 로그인 ──
  function loginView(msg = "", mode = "login", ok = "") {
    document.getElementById("logout").hidden = true;
    document.getElementById("who").textContent = "";
    const su = mode === "signup";
    root.innerHTML = `<div class="login panel">
      <div class="tabs" style="margin-top:0"><button type="button" class="tab ${su ? "" : "on"}" id="t_in">로그인</button><button type="button" class="tab ${su ? "on" : ""}" id="t_up">회원가입</button></div>
      <h1>${su ? "회원가입" : "로그인"}</h1>
      <p class="note">${su ? "가입하면 관리자 승인 뒤에 쓸 수 있습니다." : "이메일과 비밀번호로 로그인하세요."}</p>
      ${msg ? `<div class="msg err">${esc(msg)}</div>` : ""}${ok ? `<div class="msg">${esc(ok)}</div>` : ""}
      <form id="lf">
        ${su ? `<label class="f" for="nm">이름</label><input class="i" id="nm" required autocomplete="name" placeholder="관리자가 알아볼 수 있게 실명으로">
        <label class="f" for="cm">공동체</label><select class="i" id="cm" required><option value="">불러오는 중…</option></select>` : ""}
        <label class="f" for="em">이메일</label><input class="i" id="em" type="email" autocomplete="username" required>
        <label class="f" for="pw">비밀번호${su ? " <small>8자 이상</small>" : ""}</label><input class="i" id="pw" type="password" autocomplete="${su ? "new-password" : "current-password"}" minlength="${su ? 8 : 1}" required>
        ${su ? `<label class="f" for="pw2">비밀번호 확인</label><input class="i" id="pw2" type="password" autocomplete="new-password" required>` : ""}
        <div class="bar" style="margin-top:16px"><button class="btn pri" style="flex:1">${su ? "가입하고 승인 요청" : "로그인"}</button></div>
      </form>
      <p class="note" style="margin-top:14px">${su ? "학생·학부모님은 가입할 필요 없이 선생님이 보내 드린 공유 링크로 보시면 됩니다." : "비밀번호를 잊었다면 관리자에게 문의해 주세요."}</p></div>`;
    if (su) loadComms().then((cs) => { const el = document.getElementById("cm"); if (el) el.innerHTML = `<option value="">공동체를 고르세요</option>` + cs.map((c) => `<option>${esc(c)}</option>`).join(""); });
    document.getElementById("t_in").onclick = () => loginView("", "login");
    document.getElementById("t_up").onclick = () => loginView("", "signup");
    document.getElementById("lf").onsubmit = async (e) => {
      e.preventDefault();
      const email = em.value.trim(), password = pw.value;
      if (!su) {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) loginView(error.message === "Invalid login credentials" ? "이메일 또는 비밀번호가 맞지 않습니다." : error.message === "Email not confirmed" ? "이메일 확인이 아직 안 된 계정입니다. 관리자에게 문의해 주세요." : "로그인하지 못했습니다: " + error.message);
        return;
      }
      if (password !== pw2.value) return loginView("비밀번호 확인이 맞지 않습니다.", "signup");
      const name = nm.value.trim(), community = cm.value;
      if (!community) return loginView("공동체를 골라 주세요.", "signup");
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name, community } } });
      if (error) return loginView(/registered|exists/i.test(error.message) ? "이미 가입된 이메일입니다. 로그인해 주세요." : /not allowed|disabled/i.test(error.message) ? "지금은 회원가입을 받지 않고 있습니다. 관리자에게 문의해 주세요." : "가입하지 못했습니다: " + error.message, "signup");
      if (!data.session) return loginView("", "login", "가입했습니다. 이메일로 온 확인 링크를 누른 뒤 로그인해 주세요.");
      // 로그인된 상태 → 승인 요청은 accessView에서 자동으로 보냄
    };
  }

  async function route() {
    if (!S.session) return loginView();
    const [{ data: ok }, { data: adm }] = await Promise.all([sb.rpc("sr_can_access"), sb.rpc("sr_is_admin")]);
    S.admin = adm === true;
    const { data: meRow } = await sb.from("sr_members").select("community,see_all,is_admin,status").eq("user_id", S.session.user.id).maybeSingle();
    S.me = meRow || {};
    S.all = !!(S.me.status === "approved" && (S.me.is_admin || S.me.see_all));
    await loadComms();
    document.getElementById("who").textContent = (S.session.user.email || "") + (ok === true ? (S.all ? " · 전체 보기" : S.me.community ? " · " + S.me.community : " · 공동체 미지정") : "");
    document.getElementById("logout").hidden = false;
    if (ok !== true || (!S.all && !S.me.community)) return accessView();
    root.innerHTML = `<div class="app"><aside class="side noprint">
        <button class="btn pri" id="new">+ 새 학생</button>
        <button class="btn" id="rel" title="다른 화면·다른 선생님이 고친 내용을 다시 불러옵니다">↻ 새로고침</button>
        <button class="btn" id="slk">점수 입력 링크</button>
        <a class="btn" href="bulk.html" target="_blank" rel="noopener">점수 한꺼번에 입력</a>
        <a class="btn" href="classes.html" target="_blank" rel="noopener">분기 수업 배치</a>
        ${S.admin ? `<button class="btn" id="mem">사용자 관리 <span class="dot ok" id="pend" hidden></span></button>` : ""}
        <input class="i" id="q" placeholder="이름 검색" value="${esc(S.q)}">
        ${S.all ? `<select class="i" id="cf"><option value="">모든 공동체</option>${(S.comms || []).map((c) => `<option ${c === S.cf ? "selected" : ""}>${esc(c)}</option>`).join("")}<option value="-" ${S.cf === "-" ? "selected" : ""}>공동체 미지정</option></select>` : ""}
        ${(() => { const d = !S.all && S.me.community && safeUrl((S.commDrive || {})[S.me.community]); return `<a class="drv" href="${esc(d || DRIVE_ROOT)}" target="_blank" rel="noopener">${d ? esc(S.me.community) + " 드라이브 폴더 ↗" : "구글 드라이브 자료 폴더 ↗"}</a>`; })()}
        <div class="list" id="list"></div></aside>
      <main class="main"><div class="wrap" id="main"></div></main></div>`;
    document.getElementById("new").onclick = () => { S.cur = null; history.replaceState(null, "", location.pathname); formView(); renderList(); };
    document.getElementById("slk").onclick = () => scoreLinksView();
    document.getElementById("rel").onclick = () => refresh();
    document.getElementById("q").oninput = (e) => { S.q = e.target.value; renderList(); };
    if (S.all) document.getElementById("cf").onchange = (e) => { S.cf = e.target.value; renderList(); };
    if (S.admin) { document.getElementById("mem").onclick = () => membersView(); countPending(); }
    await loadList();
    const id = location.hash.startsWith("#s-") ? location.hash.slice(3) : null;
    if (id) open(id); else homeView();
  }


  // ── 승인 전 계정 ──
  async function accessView() {
    const u = S.session.user;
    let { data: me } = await sb.from("sr_members").select("*").eq("user_id", u.id).maybeSingle();
    if (!me) {
      const name = (u.user_metadata && (u.user_metadata.name || u.user_metadata.full_name)) || "";
      const md = u.user_metadata || {};
      const community = (S.comms || []).includes(md.community) ? md.community : null;
      const { error } = await sb.from("sr_members").insert({ user_id: u.id, email: (u.email || "").toLowerCase(), name, community });
      if (!error) me = { status: "pending", requested_at: new Date().toISOString() };
    }
    const body = !me ? `<div class="msg err">승인 요청을 보내지 못했습니다. 새로고침해 주세요.</div>`
      : me.status === "approved" ? `<div class="msg">승인되었습니다. 마지막으로 <b>내 공동체</b>를 골라 주세요. 같은 공동체 학생들이 보이게 됩니다.</div>
        <label class="f" for="mycm">공동체</label>${commSel("mycm", "", { emptyText: "공동체를 고르세요" })}
        <div class="bar" style="margin-top:10px"><button class="btn pri" id="mycmb">이 공동체로 정하기</button></div>
        <p class="note">한 번 정하면 바꿀 때는 관리자에게 요청해 주세요.</p>`
      : me.status === "pending" ? `<div class="msg">가입이 완료되어 <b>관리자 승인을 기다리고 있습니다</b> (${esc(fmtDate(me.requested_at))} 요청). 승인되면 이 화면을 새로고침해 주세요.</div>`
      : `<div class="msg err">이 계정은 사용이 승인되지 않았습니다. 필요하면 관리자에게 문의해 주세요.</div>`;
    root.innerHTML = `<div class="login panel"><h1>승인 대기</h1><p class="note">${esc(u.email || "")}</p>${body}
      <div class="bar" style="margin-top:14px"><button class="btn pri" id="rf">새로고침</button><button class="btn" id="out">로그아웃</button></div>
      <p class="note" style="margin-top:16px">학생 성적 정보를 다루기 때문에 관리자가 확인한 계정만 쓸 수 있습니다.</p></div>`;
    document.getElementById("rf").onclick = () => route();
    const mb = document.getElementById("mycmb");
    if (mb) mb.onclick = async () => {
      const c = document.getElementById("mycm").value;
      if (!c) return;
      const { error } = await sb.rpc("sr_set_my_community", { c });
      if (error) { mb.insertAdjacentHTML("afterend", `<div class="msg err">${esc(error.message)}</div>`); return; }
      route();
    };
    document.getElementById("out").onclick = () => sb.auth.signOut();
  }

  // ── 사용자 관리 (관리자) ──
  async function countPending() {
    const { count } = await sb.from("sr_members").select("user_id", { count: "exact", head: true }).eq("status", "pending");
    const d = document.getElementById("pend");
    if (d) { d.hidden = !count; d.textContent = `승인 대기 ${count || 0}`; }
  }
  const OWNER = (m) => (m.email || "").toLowerCase() === "yhkun77@gmail.com";

  // ── 점수 입력 링크 (학생마다 상시 링크 하나: 시험을 볼 때마다 학생이 시험·날짜·점수·틀린 문항을 넣으면 그 학생 모의고사 표·문항 진단에 바로 기록) ──
  const scoreUrl = (t) => new URL("score.html?t=" + encodeURIComponent(t), location.href.split("#")[0]).href;
  const SJ = ["국어", "수학", "영어", "사회", "과학", "한국사"];
  const cell = (v) => { if (v && v.grade === "미응시") return "미응시"; const c = !v ? "" : v.raw && v.grade ? `${v.raw} (${v.grade}등급)` : v.raw || (v.grade ? v.grade + "등급" : ""); const w = v && Array.isArray(v.wrong) && v.wrong.length ? ` · 틀림 ${v.wrong.join(",")}` : ""; return (c && v.pick ? `${v.pick} ${c}` : c) + w; };
  async function scoreLinksView(note = "", err = false) {
    S.cur = null; history.replaceState(null, "", location.pathname); renderList();
    const main = document.getElementById("main");
    const vis = S.list.filter((x) => !S.cf || (S.cf === "-" ? !x.community : x.community === S.cf)).slice().sort((a, b) => a.name.localeCompare(b.name, "ko"));
    const [{ data: links, error }, { data: ents }] = await Promise.all([
      sb.from("sr_student_links").select("token,student_id,enabled"),
      sb.from("sr_mock_entries").select("id,student_id,exam,taken,vals,updated_at").order("updated_at", { ascending: false }).limit(300),
    ]);
    if (error) { main.innerHTML = `<div class="msg err">점수 입력 링크를 불러오지 못했습니다: ${esc(error.message)}</div>`; return; }
    const L = Object.fromEntries((links || []).map((l) => [l.student_id, l]));
    const byS = {}; (ents || []).forEach((x) => (byS[x.student_id] = byS[x.student_id] || []).push(x));
    const nm = Object.fromEntries(S.list.map((x) => [x.id, x.name]));
    const miss = vis.filter((x) => !L[x.id]);
    const withL = vis.filter((x) => L[x.id]);
    main.innerHTML = `<div class="panel"><h1 style="margin:0 0 6px;font-size:26px">점수 입력 링크</h1>
      <p class="note">학생마다 <b>계속 쓰는 링크</b>가 하나씩 있습니다. 모의고사를 볼 때마다 학생이 같은 링크로 <b>어떤 시험인지·언제 봤는지·과목별 점수와 등급·틀린 문항</b>을 넣으면, 그 학생의 <b>모의고사 표</b>에 시험마다 한 줄씩 쌓이고 틀린 문항은 <b>모의고사 문항 진단</b>에 들어가 그날 밤 자동 분석됩니다. 같은 시험을 다시 넣으면 같은 줄이 고쳐집니다.</p>
      ${note ? `<div class="msg ${err ? "err" : ""}">${esc(note)}</div>` : ""}
      <div class="bar" style="margin:12px 0">
        <button class="btn pri" id="slall" ${withL.length ? "" : "disabled"}>모든 링크 한 번에 복사 (${withL.length}명)</button>
        ${miss.length ? `<button class="btn" id="slmk">링크 없는 학생 ${miss.length}명 링크 만들기</button>` : ""}
        <button class="btn" id="slrel">새로고침</button>
        <a class="btn" href="cuts.html" target="_blank" rel="noopener">시험별 등급컷 (자동 등급)</a></div>
      <p class="note">학생이 원점수를 넣으면 <b>등급이 자동으로</b> 매겨집니다. 영어·한국사는 절대평가 기준, 국어·수학(선택과목)·사회·과학(과목별)은 <b>시험별 등급컷</b> 표를 씁니다.</p>
      <div class="tw"><table class="srt"><thead><tr><th>학생</th><th>넣은 시험</th><th>최근 시험</th><th>링크</th></tr></thead><tbody>
      ${vis.map((x) => { const l = L[x.id], es = byS[x.id] || []; const last = es[0];
        return `<tr><th>${esc(x.name)}${x.age ? ` <small class="mute">(${esc(x.age)})</small>` : ""}</th><td>${es.length ? es.length + "번" : "-"}</td>
          <td>${last ? `${esc(last.exam)}<br><small class="mute">${last.taken ? esc(String(last.taken).replace(/-/g, ".")) + " 응시" : ""}</small>` : "-"}</td>
          <td>${l ? `<button class="btn sm" data-cp="${esc(x.id)}">복사</button> <a href="${esc(scoreUrl(l.token))}" target="_blank" rel="noopener">열기</a> <button class="btn sm" data-off="${esc(x.id)}">${l.enabled ? "끄기" : "켜기"}</button> <button class="btn sm" data-re="${esc(x.id)}">새 링크로 바꾸기</button>${l.enabled ? "" : ` <span class="dot">꺼짐</span>`}` : `<button class="btn sm" data-mk="${esc(x.id)}">링크 만들기</button>`}</td></tr>`; }).join("")}
      </tbody></table></div>
      <h2 style="margin:22px 0 8px;font-size:20px">최근에 들어온 점수</h2>
      ${(ents || []).length ? `<div class="tw"><table class="srt"><thead><tr><th>학생</th><th>시험 · 응시일</th>${SJ.map((s) => `<th>${s}</th>`).join("")}<th>고치기</th></tr></thead><tbody>
        ${(ents || []).filter((x) => nm[x.student_id]).slice(0, 60).map((x) => `<tr><th>${esc(nm[x.student_id])}</th><td>${esc(x.exam)}<br><small class="mute">${x.taken ? esc(String(x.taken).replace(/-/g, ".")) : ""}</small></td>${SJ.map((s) => `<td>${esc(cell((x.vals || {})[s]))}</td>`).join("")}<td>${L[x.student_id] ? `<a href="${esc(scoreUrl(L[x.student_id].token) + "&e=" + encodeURIComponent(x.id))}" target="_blank" rel="noopener">고치기</a>` : "-"}</td></tr>`).join("")}
      </tbody></table></div>` : `<p class="note">아직 들어온 점수가 없습니다.</p>`}
      <p class="note" style="margin-top:10px">링크는 학생 본인에게만 보내 주세요. 링크가 다른 사람에게 퍼졌으면 <b>새 링크로 바꾸기</b>(옛 링크는 끊김), 잠시 막으려면 <b>끄기</b>를 누르세요. 학생이 잘못 넣은 점수는 위 <b>최근에 들어온 점수</b>의 <b>고치기</b>를 누르세요. 그 학생의 입력 화면이 그 시험을 고치는 상태로 열리고, 저장하면 모의고사 표·문항 진단·구글 시트까지 함께 맞춰집니다. (학생 페이지의 '입력 자료 보기·수정'에서 표를 직접 고치면, 학생이 링크에서 그 시험을 다시 저장할 때 덮어써질 수 있습니다.)</p></div>`;
    const on = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
    const copy = async (txt, msg) => { try { await navigator.clipboard.writeText(txt); scoreLinksView(msg); } catch { scoreLinksView("복사하지 못했습니다. 브라우저 권한을 확인해 주세요.", true); } };
    on("slall", () => copy("[리뉴젠] 시험 점수 입력 링크 (모의고사를 볼 때마다 이 링크로 넣어 주세요)\n" + withL.map((x) => `${x.name}: ${scoreUrl(L[x.id].token)}`).join("\n"), `${withL.length}명 링크를 복사했습니다. 이름 옆 링크가 그 학생 것입니다.`));
    on("slrel", () => scoreLinksView());
    on("slmk", async () => { const { error: e } = await sb.from("sr_student_links").insert(miss.map((x) => ({ token: token(), student_id: x.id }))); scoreLinksView(e ? "링크를 만들지 못했습니다: " + e.message : `${miss.length}명 링크를 만들었습니다.`, !!e); });
    main.querySelectorAll("[data-mk]").forEach((b) => (b.onclick = async () => { const { error: e } = await sb.from("sr_student_links").insert({ token: token(), student_id: b.dataset.mk }); scoreLinksView(e ? e.message : "링크를 만들었습니다.", !!e); }));
    main.querySelectorAll("[data-cp]").forEach((b) => (b.onclick = () => { const x = vis.find((y) => y.id === b.dataset.cp); copy(`${x.name} 시험 점수 입력: ${scoreUrl(L[x.id].token)}`, `${x.name} 링크를 복사했습니다.`); }));
    main.querySelectorAll("[data-off]").forEach((b) => (b.onclick = async () => { const l = L[b.dataset.off]; const { error: e } = await sb.from("sr_student_links").update({ enabled: !l.enabled }).eq("student_id", b.dataset.off); scoreLinksView(e ? e.message : l.enabled ? "링크를 껐습니다 (다시 켜면 같은 링크로 쓸 수 있음)." : "링크를 켰습니다.", !!e); }));
    main.querySelectorAll("[data-re]").forEach((b) => (b.onclick = async () => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "정말? 한 번 더"; return; }
      const { error: e } = await sb.from("sr_student_links").update({ token: token() }).eq("student_id", b.dataset.re);
      scoreLinksView(e ? e.message : "새 링크로 바꿨습니다. 옛 링크는 더 이상 열리지 않습니다. 새 링크를 복사해 보내 주세요.", !!e); }));
  }

  async function membersView(note = "", err = false) {
    S.cur = null; history.replaceState(null, "", location.pathname); renderList();
    const main = document.getElementById("main");
    const { data, error } = await sb.from("sr_members").select("*").order("requested_at", { ascending: false });
    if (error) { main.innerHTML = `<div class="msg err">${esc(error.message)}</div>`; return; }
    const me = S.session.user.id;
    const st = { pending: "승인 대기", approved: "사용 중", rejected: "거절·중지" };
    const ord = { pending: 0, approved: 1, rejected: 2 };
    const rows = data.slice().sort((x, y) => ord[x.status] - ord[y.status]);
    const pend = rows.filter((m) => m.status === "pending").length;
    main.innerHTML = `<div class="panel"><h1 style="margin:0 0 6px;font-size:26px">사용자 관리</h1>
      <p class="note">앱 주소를 알려 주면 누구나 회원가입할 수 있고, 여기서 <b>승인</b>해야 학생 자료를 보고 쓸 수 있습니다. '관리자'로 지정한 사람도 승인할 수 있습니다.</p>
      <div class="bar"><input class="i sm" id="applink" readonly value="${esc(location.href.split("#")[0].split("?")[0])}" style="flex:1 1 260px"><button class="btn" id="cpl">앱 주소 복사</button></div>
      ${note ? `<div class="msg ${err ? "err" : ""}">${esc(note)}</div>` : ""}
      ${pend ? `<div class="msg"><b>승인 대기 ${pend}명</b>이 있습니다.</div>` : ""}
      ${rows.length ? `<div class="tw" style="margin-top:12px"><table><thead><tr><th>이름</th><th>이메일</th><th>공동체</th><th>보기 범위</th><th>상태</th><th>가입일</th><th>관리</th></tr></thead><tbody>${rows.map((m) => `<tr class="${m.status === "pending" ? "hl" : ""}"><th>${esc(m.name || "-")}${m.is_admin ? ` <span class="dot ok">${OWNER(m) ? "기본 관리자" : "관리자"}</span>` : ""}</th><td>${esc(m.email || "")}</td><td>${commSel("mc-" + m.user_id, m.community || "", { sm: true, attr: `data-mc="${esc(m.user_id)}"` })}</td><td>${m.is_admin ? `<span class="note">전체 (관리자)</span>` : `<label class="ck"><input type="checkbox" data-sa="${esc(m.user_id)}" ${m.see_all ? "checked" : ""}> 전체 보기</label>`}</td><td>${st[m.status]}</td><td>${esc(fmtDate(m.requested_at))}</td><td><div class="bar" style="justify-content:center;flex-wrap:nowrap">${
        m.status !== "approved" ? `<button class="btn pri sm" data-a="ok" data-u="${esc(m.user_id)}">승인</button>` : ""}${
        m.status === "pending" ? `<button class="btn sm" data-a="no" data-u="${esc(m.user_id)}">거절</button>` : ""}${
        OWNER(m) ? `<span class="note">변경 불가</span>` : m.status === "approved" ? `<button class="btn sm" data-a="${m.is_admin ? "unadm" : "adm"}" data-u="${esc(m.user_id)}">${m.is_admin ? "관리자 해제" : "관리자로 지정"}</button><button class="btn warn sm" data-a="no" data-u="${esc(m.user_id)}">사용 중지</button>` : ""}</div></td></tr>`).join("")}</tbody></table></div>`
      : `<p class="msg">아직 가입한 사람이 없습니다.</p>`}</div>
      <div class="panel" style="margin-top:16px"><h2 style="margin:0 0 6px;font-size:20px">공동체</h2>
      <p class="note">가입할 때 고르는 공동체 목록입니다. 선생님은 <b>자기 공동체 학생만</b> 보고, '전체 보기'에 체크한 사람과 관리자는 모든 공동체를 봅니다.<br>공동체를 추가하면 매일 밤 자동 작업 때 구글 드라이브 '리뉴젠 학생 로드맵 자료' 안에 <b>같은 이름의 폴더</b>가 만들어집니다(📁). 그 공동체 학생 폴더는 그 안에 만들면 됩니다.</p>
      <div class="bar">${(S.comms || []).map((c) => `<span class="chip">${esc(c)}${safeUrl((S.commDrive || {})[c]) ? ` <a class="x" href="${esc(S.commDrive[c])}" target="_blank" rel="noopener" title="드라이브 폴더 열기">📁</a>` : ` <span class="note" title="밤 자동 작업 때 드라이브 폴더가 만들어집니다">(폴더 준비 중)</span>`} <button class="x" title="이름 바꾸기" data-cr="${esc(c)}">✎</button><button class="x" title="삭제" data-cd="${esc(c)}">×</button></span>`).join("") || `<span class="note">아직 공동체가 없습니다. 먼저 추가해 주세요.</span>`}</div>
      <div class="bar" style="margin-top:10px"><input class="i sm" id="nc" placeholder="새 공동체 이름" style="flex:1 1 200px"><button class="btn sm pri" id="ncb">공동체 추가</button></div></div>`;
    document.getElementById("cpl").onclick = async () => { try { await navigator.clipboard.writeText(document.getElementById("applink").value); membersView("앱 주소를 복사했습니다. 선생님께 보내 주세요."); } catch { document.getElementById("applink").select(); } };
    const upd = async (u, patch, okMsg) => {
      const { error: x } = await sb.from("sr_members").update(patch).eq("user_id", u);
      membersView(x ? "바꾸지 못했습니다: " + x.message : okMsg, !!x);
    };
    main.querySelectorAll("select[data-mc]").forEach((el) => (el.onchange = () => upd(el.dataset.mc, { community: el.value || null }, "공동체를 바꿨습니다. 그 사람이 새로고침하면 적용됩니다.")));
    main.querySelectorAll("input[data-sa]").forEach((el) => (el.onchange = () => upd(el.dataset.sa, { see_all: el.checked }, el.checked ? "모든 공동체를 볼 수 있게 했습니다." : "자기 공동체만 보게 했습니다.")));
    const ncb = document.getElementById("ncb");
    ncb.onclick = async () => {
      const n = document.getElementById("nc").value.trim();
      if (!n) return;
      const { error: x } = await sb.from("sr_communities").insert({ name: n, sort: (S.comms || []).length });
      await loadComms(); membersView(x ? (/duplicate/.test(x.message) ? "이미 있는 공동체입니다." : "추가하지 못했습니다: " + x.message) : `'${n}' 공동체를 추가했습니다.`, !!x);
    };
    main.querySelectorAll("button[data-cr]").forEach((b) => (b.onclick = async () => {
      const old = b.dataset.cr, n = (prompt("새 이름", old) || "").trim();
      if (!n || n === old) return;
      const { error: x } = await sb.from("sr_communities").update({ name: n }).eq("name", old);
      await loadComms(); membersView(x ? "바꾸지 못했습니다: " + x.message : "이름을 바꿨습니다. 학생·선생님의 공동체 이름도 함께 바뀝니다.", !!x);
    }));
    main.querySelectorAll("button[data-cd]").forEach((b) => (b.onclick = async () => {
      const c = b.dataset.cd;
      if (!confirm(`'${c}' 공동체를 지울까요? 이 공동체 학생과 선생님은 '공동체 미지정'이 되어, 관리자·전체 보기 사용자만 보게 됩니다.`)) return;
      const { error: x } = await sb.from("sr_communities").delete().eq("name", c);
      await loadComms(); membersView(x ? "지우지 못했습니다: " + x.message : "지웠습니다.", !!x);
    }));
    main.querySelectorAll("button[data-a]").forEach((b) => (b.onclick = async () => {
      const a = b.dataset.a, u = b.dataset.u;
      if (rows.some((m) => m.user_id === u && OWNER(m))) return membersView("기본 관리자 계정은 바꿀 수 없습니다.", true);
      if (u === me && (a === "no" || a === "unadm")) return membersView("본인 계정은 중지하거나 관리자 해제할 수 없습니다.", true);
      const patch = a === "ok" ? { status: "approved" } : a === "no" ? { status: "rejected", is_admin: false } : { is_admin: a === "adm" };
      const { error: x } = await sb.from("sr_members").update({ ...patch, decided_at: new Date().toISOString(), decided_by: me }).eq("user_id", u);
      membersView(x ? "바꾸지 못했습니다: " + x.message : a === "ok" ? "승인했습니다. 그 사람이 새로고침하면 바로 쓸 수 있습니다." : "저장했습니다.", !!x);
      countPending();
    }));
  }

  async function loadList() {
    const { data, error } = await sb.from("sr_students").select("id,name,age,entered,analyzed_at,updated_at,share_enabled,community").order("updated_at", { ascending: false });
    if (error) { document.getElementById("list").innerHTML = `<div class="msg err">${esc(error.message)}</div>`; return; }
    S.list = data;
    renderList();
  }
  function renderList() {
    const el = document.getElementById("list");
    if (!el) return;
    const rows = S.list.filter((s) => (!S.q || s.name.includes(S.q.trim())) && (!S.cf || (S.cf === "-" ? !s.community : s.community === S.cf)));
    el.innerHTML = rows.length ? rows.map((s) => `<button class="stu ${S.cur && S.cur.id === s.id ? "on" : ""}" data-id="${esc(s.id)}"><b>${esc(s.name)}${s.age ? ` (${esc(s.age)})` : ""}${s.analyzed_at ? `<span class="dot ok">리포트</span>` : `<span class="dot">자료만</span>`}</b><small>${S.all ? (s.community ? esc(s.community) : "<i>공동체 미지정</i>") + " · " : ""}${s.entered ? "입소 " + esc(s.entered) + " · " : ""}수정 ${esc(fmtDate(s.updated_at))}${s.share_enabled ? " · 공유 중" : ""}</small></button>`).join("") : `<p class="note">${S.list.length ? "검색 결과가 없습니다." : "아직 학생이 없습니다."}</p>`;
    el.querySelectorAll(".stu").forEach((b) => (b.onclick = () => open(b.dataset.id)));
  }

  function homeView() {
    document.getElementById("main").innerHTML = `<div class="panel"><h1 style="margin:0 0 6px;font-size:28px">학생 진로·학습 분석</h1>
      <p>학생별 진로·학습 자료와 리포트(강점·보완점, 진학 로드맵, 실행 계획)를 모아 보고, 학생·학부모님께 공유합니다.</p>
      <div class="grid3" style="margin-top:16px">
        <div class="box"><div class="lb">1. 자료 입력</div>진학 목표, 진로 적성, 성적 기록, 현재 학습 계획을 학생별로 저장합니다.</div>
        <div class="box"><div class="lb">2. 리포트 보기</div>강점·보완점, 슬라이드형 진학 로드맵, 보완 실행 계획, 확인이 필요한 부분을 한 화면에서 봅니다.</div>
        <div class="box"><div class="lb">3. 학부모 공유</div>리포트마다 공유 링크를 만들어 카톡으로 보냅니다. 링크는 언제든 끌 수 있습니다.</div>
      </div><div class="bar" style="margin-top:18px"><button class="btn pri" id="go">+ 새 학생 추가</button></div></div>`;
    document.getElementById("go").onclick = () => document.getElementById("new").click();
  }

  // 새로고침: 학생 목록과 지금 보고 있는 학생을 다시 불러온다 (보던 화면 그대로)
  async function refresh() {
    const b = document.getElementById("rel"); if (b) { b.disabled = true; b.textContent = "불러오는 중…"; }
    await loadList();
    if (S.cur && S.cur.id) await open(S.cur.id);
    if (b) { b.disabled = false; b.textContent = "↻ 새로고침"; }
  }

  async function open(id) {
    const { data, error } = await sb.from("sr_students").select("*").eq("id", id).maybeSingle();
    if (error || !data) { homeView(); return; }
    S.cur = data;
    history.replaceState(null, "", "#s-" + id);
    renderList();
    data.report ? reportView() : formView();
  }

  // ── 입력 폼 ──
  const fieldHTML = ([k, l, ph, rows]) => `<label class="f" for="${k}">${l}</label><textarea class="i" id="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(((S.cur && S.cur.input) || {})[k] || "")}</textarea>`;
  function formView(msg = "", ok = "") {
    const c = S.cur, inp = (c && c.input) || {};
    const base = window.SRS.blank();
    const got = inp.scores || window.SRS.fromReport(c && c.report) || {};
    S.sc = { ...base, ...JSON.parse(JSON.stringify(got)) };
    document.getElementById("main").innerHTML = `<form class="panel" id="f">
      <h1 style="margin:0;font-size:26px">${c ? esc(c.name) + " 자료 수정" : "새 학생"}</h1>
      ${msg ? `<div class="msg err">${esc(msg)}</div>` : ""}${ok ? `<div class="msg">${esc(ok)}</div>` : ""}
      ${c && !c.report ? `<p class="note">아직 리포트가 없습니다. 아래 "로드맵 만들기"로 진학 로드맵부터 만들 수 있습니다.</p>` : ""}
      <div class="grid3"><div><label class="f" for="name">이름</label><input class="i" id="name" required value="${esc(c ? c.name : "")}"></div>
      <div><label class="f" for="age">나이</label><input class="i" id="age" type="number" min="5" max="40" value="${esc(c ? c.age ?? "" : "")}"></div>
      <div><label class="f" for="entered">입소 시기</label><input class="i" id="entered" placeholder="2026년 2월" value="${esc(c ? c.entered ?? "" : "")}"></div></div>
      <label class="f" for="scm">공동체</label>${S.all ? commSel("scm", c ? c.community || "" : "") : `<input class="i" id="scm" readonly value="${esc((c && c.community) || S.me.community || "")}">`}
      <label class="f" for="sdrive">구글 드라이브 자료 폴더</label><input class="i" id="sdrive" type="url" placeholder="https://drive.google.com/drive/folders/... (학생 이름 폴더 주소)" value="${esc(((c && c.input) || {}).drive || "")}">
      <p class="note" style="margin:4px 0 0">드라이브 '리뉴젠 학생 로드맵 자료' 폴더 안의 이 학생 폴더 주소를 붙여 넣으면 리포트 위에 바로가기 버튼이 생깁니다.</p>
      ${FIELDS.slice(0, 4).map(fieldHTML).join("")}
      <h2 class="fh">진로·진학 방향</h2><div id="trbox">${window.SRT ? window.SRT.formHTML(inp.track) : ""}</div>
      <h2 class="fh">성적 기록</h2><div id="scbox"></div>
      <h2 class="fh">모의고사 문항 기록</h2><div id="exbox"></div>
      ${FIELDS.slice(4).map(fieldHTML).join("")}
      <div class="bar" style="margin-top:20px"><button class="btn pri" id="sv" type="submit">저장</button>${c ? `<button class="btn" type="button" id="rmb">${c.report && c.report.plans && c.report.plans.length ? "로드맵 편집" : "로드맵 만들기"}</button>` : ""}${c && c.report ? `<button class="btn" type="button" id="cx">리포트로 돌아가기</button>` : ""}</div>
</form>`;
    window.SRS.bind(document.getElementById("scbox"), S.sc);
    if (window.SRT && window.SRT.bindForm) window.SRT.bindForm(document.getElementById("trbox"));
    S.ex = window.SRX.fromInput(inp);
    window.SRX.bind(document.getElementById("exbox"), S.ex, safeUrl(inp.drive));
    document.getElementById("f").onsubmit = (e) => { e.preventDefault(); save(); };
    const cx = document.getElementById("cx"); if (cx) cx.onclick = reportView;
    const rmb = document.getElementById("rmb"); if (rmb) rmb.onclick = roadmapView;
  }
  function alertBox(t) {
    const f = document.getElementById("f");
    if (!f) return;
    const d = document.createElement("div"); d.className = "msg err"; d.textContent = t; f.insertBefore(d, f.children[1]);
  }

  function readForm() {
    const v = (id) => document.getElementById(id).value.trim();
    // 폼에 없는 값(밤 작업이 넣은 기록 등)은 그대로 두고 폼 칸만 덮어쓴다
    const input = { ...((S.cur && S.cur.input) || {}) }; FIELDS.forEach(([k]) => (input[k] = v(k)));
    input.drive = safeUrl(v("sdrive"));
    if (window.SRT) { const tr = window.SRT.readForm(input.track); if (tr) input.track = tr; else delete input.track; }
    return { name: v("name"), age: v("age") ? +v("age") : null, entered: v("entered") || null, community: v("scm") || null, input };
  }

  async function save() {
    if (S.busy) return;
    const row = readForm();
    if (!row.name) return alertBox("이름을 적어 주세요.");
    if (!S.all && !row.community) return alertBox("공동체가 지정되지 않아 저장할 수 없습니다. 관리자에게 문의해 주세요.");
    row.input.scores = window.SRS.clean(S.sc || {});
    row.input.exams = window.SRX.clean(S.ex || []);
    if (!row.input.exams.length) delete row.input.exams;
    const had = S.cur && S.cur.report;
    const base = had || { name: row.name, age: row.age, entered: row.entered, faith: row.input.faith, life: row.input.life };
    let rep = null;
    if (window.SRS.hasData(row.input.scores) || (had && had.tables)) rep = window.SRS.mergeIntoReport(base, row.input.scores);
    if (row.input.exams || (had && had.diag)) rep = window.SRX.mergeIntoReport(rep || base, row.input.exams || []);
    // 진로·진학 방향은 공유 화면에서도 보이도록 리포트에도 넣는다
    if (row.input.track || (had && had.track)) { rep = rep || JSON.parse(JSON.stringify(base)); if (row.input.track) { const { pending, ...tr } = row.input.track; rep.track = tr; } else delete rep.track; }
    if (rep) {
      row.report = rep;
      if (!S.cur || !S.cur.analyzed_at) row.analyzed_at = new Date().toISOString();
    }
    const q = S.cur ? sb.from("sr_students").update(row).eq("id", S.cur.id) : sb.from("sr_students").insert(row);
    const { data, error } = await q.select().single();
    if (error) return alertBox("저장하지 못했습니다: " + error.message);
    S.cur = data;
    history.replaceState(null, "", "#s-" + data.id);
    await loadList();
    data.report ? reportView() : formView("", "저장했습니다.");
  }


  // ── 리포트 ──
  // ── 로드맵 편집 ──
  function roadmapView() {
    if (!S.cur) return;
    history.replaceState(null, "", "#s-" + S.cur.id);
    window.SRE.open({
      el: document.getElementById("main"), sb, student: S.cur,
      onDone: async (row, msg) => { S.cur = row; await loadList(); reportView(msg); },
      onCancel: () => (S.cur.report ? reportView() : formView()),
    });
  }
  function printRoadmap() {
    document.body.classList.add("print-rm");
    const off = () => { document.body.classList.remove("print-rm"); window.removeEventListener("afterprint", off); };
    window.addEventListener("afterprint", off);
    window.print();
    setTimeout(off, 1500);
  }

  function reportView(note = "") {
    const c = S.cur;
    const main = document.getElementById("main");
    const link = c.share_enabled && c.share_token ? shareUrl(c.share_token) : "";
    main.innerHTML = `<div class="noprint" style="margin-bottom:18px">
      <div class="bar"><button class="btn pri" id="rm">로드맵 편집</button><button class="btn" id="ed">입력 자료 보기·수정</button><button class="btn" id="cp">요약 복사</button><button class="btn" id="pr">인쇄·PDF</button><button class="btn" id="prm">로드맵만 인쇄 (가로)</button>${(() => { const d = safeUrl(((c.input) || {}).drive); return `<a class="btn" href="${esc(d || DRIVE_ROOT)}" target="_blank" rel="noopener">${d ? "드라이브 자료 ↗" : "드라이브 (전체 폴더) ↗"}</a>`; })()}<button class="btn" id="rrel">↻ 새로고침</button><span style="flex:1"></span><button class="btn warn" id="dl">삭제</button></div>
      <div class="panel share"><b>학생·학부모 공유</b>
        ${link ? `<p class="note" style="margin:4px 0 8px">이 링크를 받은 사람은 로그인 없이 리포트를 볼 수 있습니다. '확인이 필요한 부분'은 보이지 않습니다.</p>
          <div class="bar"><input class="i" id="lk" readonly value="${esc(link)}"><button class="btn pri" id="lc">링크 복사</button><a class="btn" href="${esc(link)}" target="_blank" rel="noopener">미리보기</a></div>
          <div class="bar" style="margin-top:8px"><button class="btn" id="ln">새 링크로 바꾸기</button><button class="btn warn" id="lo">공유 끄기</button></div>`
        : `<p class="note" style="margin:4px 0 8px">공유가 꺼져 있습니다. 링크를 만들면 카톡 등으로 보낼 수 있습니다.</p><button class="btn pri" id="lm">공유 링크 만들기</button>`}
      </div>${note ? `<div class="msg">${esc(note)}</div>` : ""}</div><div id="rp"></div>`;
    window.SR.render(document.getElementById("rp"), c, { internal: true });
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on("ed", () => formView());
    on("rm", roadmapView);
    on("prm", () => printRoadmap());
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
    on("rrel", () => refresh());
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
