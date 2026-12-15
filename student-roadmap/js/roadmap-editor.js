// 진학 로드맵 편집기: 슬라이드 서식 그대로, 학생마다 로드맵을 만들고 고친다.
// window.SRE.open({ el, sb, student, onDone(msg), onCancel })
(function () {
  const { esc } = window.SR;
  const LEVELS = [["a", "고A"], ["b", "고B"], ["c", "고C·수능"], ["ma", "중A"], ["mb", "중B"], ["base", "기초 과정"], ["focus", "검정고시 집중"], ["toeic", "토익·어학원 집중"], ["self", "개별학습"], ["act", "활동·서류"], ["gap", "계획 없음"]];
  const DEF_SUBJ = ["국어", "수학", "영어", "과학", "사회"];
  const arr = (v) => (Array.isArray(v) ? v : []);
  const pad = (n) => String(n).padStart(2, "0");
  const ymOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // 과목 줄 + 따로 하는 학습 줄(개별학습 등, '전 과목 묶음'에 덮이지 않음)
  const rowsOf = (ep) => [...ep.subjects, ...ep.extras];
  const isX = (ep, r) => ep.extras.includes(r);
  const newCell = (ep, r) => ({ text: "", level: isX(ep, r) ? "self" : "a", join: false });
  const splitList = (v) => [...new Set(String(v || "").split(/[,·]/).map((x) => x.trim()).filter(Boolean))];
  // 연월 계산 도우미
  const ymAdd = (ym, k) => { const [y, m] = ym.split("-").map(Number); const t = y * 12 + (m - 1) + k; return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`; };
  const ymLabel = (ym) => { if (!ym) return ""; const [y, m] = ym.split("-").map(Number); return `${y}년 ${m}월`; };
  const ymRange = (a, b) => { const out = []; for (let x = a; x <= b && out.length < 120; x = ymAdd(x, 1)) out.push(x); return out; };
  const mOf = (ym) => +ym.split("-")[1];
  const autoLabel = (s) => (s.from && s.to ? (s.from === s.to ? `${mOf(s.from)}월` : `${mOf(s.from)}-${mOf(s.to)}월`) : "");
  // ── 자동 채우기: ① 구간 칸을 정하면 뒤 구간이 한 단계씩 올라가며 채워진다 ──
  const LADDER = ["base", "ma", "mb", "a", "b", "c"];
  const TONG = (sub) => sub === "과학" || sub === "사회";
  function autoText(lv, sub) {
    if (lv === "base") return `기초 ${sub}`;
    if (lv === "ma") return `중A ${sub}`;
    if (lv === "mb") return `중B ${sub}`;
    if (lv === "a") return TONG(sub) ? `통합${sub}` : `고A ${sub}`;
    if (lv === "b") return TONG(sub) ? `고B 통합${sub}` : `고B ${sub}`;
    return TONG(sub) ? `통합${sub} 기출 (수능)` : `고C ${sub} (수능)`;
  }
  // 선생님이 쓴 칸(auto 아님)을 기준으로, 비어 있거나 자동으로 채운 칸만 다시 채운다
  function autofill(ep, sub) {
    if (!ep.autoOK || !ep.subjects.includes(sub)) return;
    const row = ep.cells[sub]; if (!row) return;
    let base = null;
    for (let i = 0; i < row.length; i++) {
      const c = row[i];
      if (ep.stars[i] && ep.stars[i].on) continue; // 전 과목 묶음 구간은 건너뛴다 (단계도 그대로)
      const mine = !c.auto && (c.text.trim() || c.level === "gap") && !(i > 0 && c.join);
      if (mine) { base = { text: c.text.trim(), level: c.level }; continue; }
      if (i > 0 && c.join && !c.auto) continue; // 선생님이 이어 붙인 칸은 그대로
      if (!c.auto && c.text.trim()) continue;
      if (!base) { if (c.auto) row[i] = { text: "", level: "a", join: false }; continue; }
      const k = LADDER.indexOf(base.level);
      const next = k < 0 ? { ...base } : { level: LADDER[Math.min(k + 1, LADDER.length - 1)], text: "" };
      if (k >= 0) next.text = autoText(next.level, sub);
      // 앞 칸과 같은 내용(고C에 닿았거나 토익처럼 그대로 가는 칸)이면 하나의 막대로 잇는다
      const prev = row[i - 1], same = i > 0 && !(ep.stars[i - 1] && ep.stars[i - 1].on) && prev && prev.text.trim() === next.text && prev.level === next.level;
      row[i] = { text: next.text, level: next.level, join: !!same, auto: true };
      base = next;
    }
  }
  // 이미 짜인 로드맵(① 뒤에 선생님이 쓴 칸이 있음)은 자동 채우기를 켜지 않는다
  const isEmptyPlan = (ep) => ep.subjects.every((sub) => (ep.cells[sub] || []).every((c, i) => i === 0 || !c.text.trim()));
  // 나누는 방식: 각 덩어리의 [시작월, 끝월] (끝월이 시작월보다 작으면 다음 해로 넘어감)
  const PRESETS = {
    renewgen: { name: "리뉴젠 기본 (1-3월 · 4-8월 · 9-12월)", parts: [[1, 3], [4, 8], [9, 12]] },
    half: { name: "반년 (1-6월 · 7-12월)", parts: [[1, 6], [7, 12]] },
    quarter: { name: "분기 (3개월씩)", parts: [[1, 3], [4, 6], [7, 9], [10, 12]] },
    term: { name: "학기 (3-8월 · 9-2월)", parts: [[3, 8], [9, 2]] },
    year: { name: "1년씩", parts: [[1, 12]] },
  };
  function partEnd(ym, parts) {
    const [y, m] = ym.split("-").map(Number);
    for (const [a, b] of parts) {
      if (a <= b && m >= a && m <= b) return `${y}-${pad(b)}`;
      if (a > b && (m >= a || m <= b)) return m >= a ? `${y + 1}-${pad(b)}` : `${y}-${pad(b)}`;
    }
    return ym;
  }
  function buildPeriod(o) {
    const start = o.entry, end = `${+o.entry.slice(0, 4) + o.years - 1}-12`;
    const segs = [];
    for (let c = start; c <= end && segs.length < 40;) { let e = partEnd(c, PRESETS[o.preset].parts); if (e > end) e = end; segs.push({ label: "", from: c, to: e }); c = ymAdd(e, 1); }
    // 입소 달이 짧게 잘리면(1달) 다음 구간과 합친다 (예: 3월 입소 → 3-8월)
    const span = (g) => (+g.to.slice(0, 4) * 12 + mOf(g.to)) - (+g.from.slice(0, 4) * 12 + mOf(g.from)) + 1;
    if (segs.length > 1 && span(segs[0]) < 2) { segs[1].from = segs[0].from; segs.shift(); }
    if (segs.length) segs[0].label = `${mOf(start)}월 입소`;
    const events = [];
    const sy = +start.slice(0, 4), ey = +end.slice(0, 4);
    for (let y = sy; y <= ey; y++) {
      const inR = (m) => `${y}-${m}` >= start && `${y}-${m}` <= end;
      if (o.gedm) {
        if (inR("04")) events.push({ at: `${y}-04`, label: "4월 중졸 검정고시", detail: "" });
        if (inR("08")) events.push({ at: `${y}-08`, label: "8월 중졸 검정고시", detail: "" });
      }
      if (o.ged) {
        if (inR("04")) events.push({ at: `${y}-04`, label: "4월 고졸 검정고시", detail: "" });
        if (inR("08")) events.push({ at: `${y}-08`, label: "8월 고졸 검정고시", detail: "" });
      }
      if (o.csat && `${y}-11` >= start && `${y}-11` <= end) events.push({ at: `${y}-11`, label: `${y + 1}학년도 수능`, detail: "" });
    }
    return { startYear: sy, startMonth: 0, endYear: ey, segments: segs, events };
  }

  // ── 기본 틀 (리뉴젠 일정: 1-3월 / 4-8월 / 9-12월, 4월·8월 고졸 검정고시) ──
  function blank(student, report) {
    const now = new Date(), y = now.getFullYear();
    const per = buildPeriod({ entry: `${y}-${pad(now.getMonth() + 1)}`, years: 2, preset: "renewgen", ged: true, csat: false });
    const inp = (student && student.input) || {};
    return {
      title: "진학 계획 · 수시 (학생부교과 일반)", desc: "", note: "",
      tags: [{ tag: "국내입시 (수시)", text: "학생부교과 일반 (검정고시 + 수능최저)" }],
      ...per, ageStart: (student && student.age) || "", curMode: "auto",
      faith: (report && report.faith) || inp.faith || "", life: (report && report.life) || inp.life || "",
      subjects: DEF_SUBJ.slice(), extras: [], blocks: [],
    };
  }

  // 저장 형식(plan) ↔ 편집 형식(ep): 블록을 칸(과목×구간)으로 펼치고, 저장할 때 같은 내용이 이어진 칸을 하나로 합친다.
  function toEdit(p) {
    const ep = clone(p);
    ep.tags = arr(ep.tags); ep.segments = arr(ep.segments); ep.events = arr(ep.events);
    ep.subjects = arr(ep.subjects).length ? ep.subjects : DEF_SUBJ.slice();
    ep.extras = arr(ep.extras).filter((x) => x && !ep.subjects.includes(x));
    if (!ep.curMode) {
      const c = ep.current, k = c ? ep.segments.findIndex((x) => x.from === c.from && x.to === c.to) : -1;
      ep.curMode = k >= 0 ? String(k) : c && c.from ? "keep" : "none";
    }
    const n = ep.segments.length;
    ep.stars = Array.from({ length: n }, () => ({ on: false, text: "", level: "focus" }));
    ep.cells = {};
    rowsOf(ep).forEach((s) => (ep.cells[s] = Array.from({ length: n }, () => ({ text: "", level: isX(ep, s) ? "self" : "a" }))));
    arr(p.blocks).forEach((b) => {
      const a = +b.seg, z = b.segTo != null ? +b.segTo : a;
      for (let i = a; i <= z && i < n; i++) {
        const join = i > a;
        if (b.subject === "*" || !b.subject) ep.stars[i] = { on: true, text: b.text || "", level: b.level || "focus", join };
        else if (ep.cells[b.subject]) ep.cells[b.subject][i] = { text: b.text || "", level: b.level || "a", join };
      }
    });
    delete ep.blocks;
    ep.autoOK = isEmptyPlan(ep);
    return ep;
  }
  function fromEdit(ep) {
    const p = clone(ep);
    const n = ep.segments.length, blocks = [];
    let i = 0;
    while (i < n) {
      const st = ep.stars[i];
      if (st && st.on) {
        let j = i;
        while (j + 1 < n && ep.stars[j + 1].on && ep.stars[j + 1].join) j++;
        blocks.push({ seg: i, ...(j > i ? { segTo: j } : {}), subject: "*", text: st.text, level: st.level });
        i = j + 1;
      } else i++;
    }
    rowsOf(ep).forEach((sub) => {
      const row = ep.cells[sub] || [];
      const cover = (i) => !isX(ep, sub) && ep.stars[i].on; // 개별학습 줄은 전 과목 묶음에 덮이지 않는다
      let k = 0;
      while (k < n) {
        const c = row[k];
        if (cover(k) || !c || (!c.text.trim() && c.level !== "gap")) { k++; continue; }
        const text = c.text.trim() || "계획 없음";
        let j = k;
        while (j + 1 < n && !cover(j + 1) && row[j + 1] && row[j + 1].join) j++;
        blocks.push({ seg: k, ...(j > k ? { segTo: j } : {}), subject: sub, text, level: c.level });
        k = j + 1;
      }
    });
    p.blocks = blocks;
    p.startYear = +ep.startYear || new Date().getFullYear();
    p.endYear = Math.max(+ep.endYear || p.startYear, p.startYear);
    if (+ep.startMonth) p.startMonth = Math.min(12, Math.max(1, +ep.startMonth)); else delete p.startMonth;
    p.ageStart = ep.ageStart === "" ? "" : +ep.ageStart;
    p.segments = arr(ep.segments).map((x) => ({ ...x, label: (x.label || "").trim() || autoLabel(x) }));
    const now = `${new Date().getFullYear()}-${pad(new Date().getMonth() + 1)}`;
    if (ep.curMode === "auto") { const c = p.segments.find((x) => x.from <= now && now <= x.to); if (c) p.current = { from: c.from, to: c.to }; else delete p.current; }
    else if (/^\d+$/.test(ep.curMode || "") && p.segments[+ep.curMode]) { const c = p.segments[+ep.curMode]; p.current = { from: c.from, to: c.to }; }
    else if (ep.curMode !== "keep") delete p.current;
    if (p.current && !p.current.from) delete p.current;
    delete p.curMode;
    p.tags = arr(ep.tags).filter((t) => t.tag || t.text);
    if (!p.extras.length) delete p.extras;
    delete p.cells; delete p.stars; delete p.autoOK;
    return p;
  }

  function setPath(o, path, v) {
    const ks = path.split(".");
    let x = o;
    for (let i = 0; i < ks.length - 1; i++) x = x[/^\d+$/.test(ks[i]) ? +ks[i] : ks[i]];
    const last = ks[ks.length - 1];
    x[/^\d+$/.test(last) ? +last : last] = v;
  }

  function open(ctx) {
    const { el, sb, student } = ctx;
    const report = student.report || null;
    const inp0 = student.input || {};
    const E = { eps: arr(report && report.plans).map((p) => { const ep = toEdit(p); if (!ep.faith) ep.faith = (report && report.faith) || inp0.faith || ""; if (!ep.life) ep.life = (report && report.life) || inp0.life || ""; return ep; }), i: 0, dirty: false, others: null, note: "" };
    const name = (report && report.name) || student.name;
    const age = (report && report.age) || student.age || "";
    let timer = null;

    function preview() {
      const pv = el.querySelector("#rmpv");
      if (!pv) return;
      const ep = E.eps[E.i];
      pv.innerHTML = ep ? window.SR.roadmap(fromEdit(ep), name, ep.ageStart === "" ? age : ep.ageStart) : "";
    }
    const schedule = () => { E.dirty = true; clearTimeout(timer); timer = setTimeout(preview, 120); };

    function monthOpts(val, min) {
      const ep = curEp(); if (!ep) return "";
      const sy = +ep.startYear || new Date().getFullYear(), ey = Math.max(+ep.endYear || sy, sy);
      let list = ymRange(`${sy}-${pad(+ep.startMonth || 1)}`, `${ey}-12`);
      if (min) list = list.filter((v) => v >= min);
      if (val && !list.includes(val)) list = [val, ...list];
      return `${val ? "" : '<option value="">시기 선택</option>'}${list.map((v) => `<option value="${v}" ${v === val ? "selected" : ""}>${ymLabel(v)}</option>`).join("")}`;
    }
    function chain(ep) {
      for (let i = 1; i < ep.segments.length; i++) {
        const prev = ep.segments[i - 1];
        if (prev.to) ep.segments[i].from = ymAdd(prev.to, 1);
        if (ep.segments[i].to && ep.segments[i].to < ep.segments[i].from) ep.segments[i].to = ep.segments[i].from;
      }
    }
    function input(path, val, attrs = "") { return `<input class="i sm" data-p="${path}" value="${esc(val ?? "")}" ${attrs}>`; }
    function lvSel(path, val) { return `<select class="i sm" data-p="${path}">${LEVELS.map(([k, l]) => `<option value="${k}" ${k === val ? "selected" : ""}>${l}</option>`).join("")}</select>`; }
    const x = (act, i) => `<button type="button" class="ib" data-act="${act}" data-i="${i}" aria-label="빼기">✕</button>`;

    function render() {
      const ep = E.eps[E.i];
      const tabs = E.eps.map((p, i) => `<button type="button" class="tab ${i === E.i ? "on" : ""}" data-act="tab" data-i="${i}">${esc(p.title || `계획 ${i + 1}`)}</button>`).join("");
      let body = "";
      if (!ep) {
        body = `<div class="msg">아직 로드맵이 없습니다. 아래에서 시작 방법을 고르세요.</div>`;
      } else {
        const segH = ep.segments.map((s, i) => `<th>${"①②③④⑤⑥⑦⑧⑨⑩⑪⑫"[i] || i + 1} ${esc(s.label)}</th>`).join("");
        body = `
        <div id="rmpv" class="rmpv"></div>
        <div class="edg">
          <fieldset class="wide quick"><legend>기간 빠른 설정 <small>고르고 '이대로 만들기'를 누르면 구간·검정고시·수능 표시가 한 번에 만들어집니다</small></legend>
            <div class="qgrid">
              <div><label class="f">입소 시기</label><div class="row2"><select class="i sm" id="q_y">${Array.from({ length: 8 }, (_, k) => new Date().getFullYear() - 3 + k).map((y) => `<option ${y === +(ep.segments[0] ? ep.segments[0].from : "").slice(0, 4) || (!ep.segments[0] && y === new Date().getFullYear()) ? "selected" : ""}>${y}</option>`).join("")}</select><select class="i sm" id="q_m">${Array.from({ length: 12 }, (_, k) => k + 1).map((m) => `<option value="${m}" ${ep.segments[0] && mOf(ep.segments[0].from) === m ? "selected" : ""}>${m}월</option>`).join("")}</select></div></div>
              <div><label class="f">기간</label><select class="i sm" id="q_n">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === Math.max(1, (+ep.endYear || 0) - (+ep.startYear || 0) + 1) ? "selected" : ""}>${n}년</option>`).join("")}</select></div>
              <div><label class="f">입소 때 나이</label><input class="i sm" id="q_age" type="number" min="5" max="40" value="${esc(ep.ageStart ?? "")}"></div>
              <div><label class="f">나누는 방식</label><select class="i sm" id="q_p">${Object.entries(PRESETS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join("")}</select></div>
            </div>
            <div class="bar" style="margin-top:10px"><label class="ck"><input type="checkbox" id="q_gedm"> 4월·8월 중졸 검정고시 표시</label><label class="ck"><input type="checkbox" id="q_ged" checked> 4월·8월 고졸 검정고시 표시</label><label class="ck"><input type="checkbox" id="q_csat"> 11월 수능 표시</label><span style="flex:1"></span><button type="button" class="btn pri sm" data-act="quick">이대로 만들기</button></div>
          </fieldset>
          <fieldset><legend>기본</legend>
            <label class="f">계획 이름</label>${input("title", ep.title)}
            <label class="f">설명 <small>로드맵 위에 나오는 한두 문장</small></label><textarea class="i sm" rows="2" data-p="desc">${esc(ep.desc || "")}</textarea>
            <label class="f">오른쪽 위 메모</label>${input("note", ep.note, 'placeholder="* 학과 미정"')}
          </fieldset>
          <fieldset><legend>연도·나이·현재 시기</legend>
            <div class="grid3"><div><label class="f">시작 연도</label>${input("startYear", ep.startYear, 'type="number" min="2000" max="2100"')}</div>
            <div><label class="f">끝 연도</label>${input("endYear", ep.endYear, 'type="number" min="2000" max="2100"')}</div>
            <div><label class="f">시작 연도 나이</label>${input("ageStart", ep.ageStart, 'type="number" min="5" max="40"')}</div></div>
            <label class="f">막대 시작 달 <small>보통은 '자동'으로 두세요. 첫 구간이 시작하는 달부터 그려서 칸 너비가 기간에 맞습니다</small></label>
            <select class="i sm" data-p="startMonth"><option value="0" ${!+ep.startMonth ? "selected" : ""}>자동 (첫 구간부터)</option>${Array.from({ length: 12 }, (_, k) => k + 1).map((m) => `<option value="${m}" ${m === +ep.startMonth ? "selected" : ""}>${m}월부터</option>`).join("")}</select>
            <p class="hint">${ep.ageStart !== "" && ep.startYear ? Array.from({ length: Math.max(1, +ep.endYear - +ep.startYear + 2) }, (_, k) => `${+ep.startYear + k}년 ${+ep.ageStart + k}세`).join(" → ") : "나이를 넣으면 연도별 나이가 막대 위에 표시됩니다."}</p>
            <label class="f">현재 시기 <small>빨간 막대</small></label>
            <select class="i sm" data-p="curMode"><option value="auto" ${ep.curMode === "auto" ? "selected" : ""}>오늘 날짜 기준 자동</option>${ep.segments.map((x, i) => `<option value="${i}" ${ep.curMode === String(i) ? "selected" : ""}>${i + 1}번 구간: ${esc(x.label || autoLabel(x))} (${ymLabel(x.from)}~)</option>`).join("")}<option value="none" ${ep.curMode === "none" ? "selected" : ""}>표시 안 함</option>${ep.curMode === "keep" ? `<option value="keep" selected>지금 값 유지</option>` : ""}</select>
          </fieldset>
          <fieldset><legend>진학 목표 태그</legend>
            ${ep.tags.map((t, i) => `<div class="row2">${input(`tags.${i}.tag`, t.tag, 'placeholder="국내입시 (수시)"')}${input(`tags.${i}.text`, t.text, 'placeholder="학생부교과 일반 (검정고시 + 수능최저)"')}${x("deltag", i)}</div>`).join("")}
            <button type="button" class="btn sm" data-act="addtag">+ 태그</button>
          </fieldset>
          <fieldset><legend>구간 <small>끝나는 달만 고르면 다음 구간이 이어집니다</small></legend>
            ${ep.segments.map((sg, i) => `<div class="row3"><span class="no">${i + 1}</span>${input(`segments.${i}.label`, sg.label, `placeholder="${esc(autoLabel(sg) || "이름")}"`)}<span class="from">${i === 0 ? `<select class="i sm" data-p="segments.0.from">${monthOpts(sg.from)}</select>` : esc(ymLabel(sg.from))}부터</span><select class="i sm" data-p="segments.${i}.to">${monthOpts(sg.to, sg.from)}</select><span>까지</span><button type="button" class="ib" data-act="delseg" data-i="${i}" aria-label="빼기">✕</button></div>`).join("")}
            <button type="button" class="btn sm" data-act="addseg">+ 다음 구간</button>
          </fieldset>
          <fieldset><legend>시험·이정표 <small>검은 박스 + 빨간 응시 과목</small></legend>
            ${ep.events.map((e, i) => `<div class="row3"><select class="i sm" data-p="events.${i}.at">${monthOpts(e.at)}</select>${input(`events.${i}.label`, e.label, 'placeholder="4월 고졸 검정고시"')}${input(`events.${i}.detail`, e.detail, 'placeholder="응시 과목"')}${x("delev", i)}</div>`).join("")}
            <div class="bar"><button type="button" class="btn sm" data-act="addev" data-k="mged4">+ 4월 중졸</button><button type="button" class="btn sm" data-act="addev" data-k="mged8">+ 8월 중졸</button><button type="button" class="btn sm" data-act="addev" data-k="ged4">+ 4월 고졸</button><button type="button" class="btn sm" data-act="addev" data-k="ged8">+ 8월 고졸</button><button type="button" class="btn sm" data-act="addev" data-k="csat">+ 수능</button><button type="button" class="btn sm" data-act="addev" data-k="toeic">+ 토익 시험</button><button type="button" class="btn sm" data-act="addev" data-k="">+ 직접 입력</button></div>
          </fieldset>
          <fieldset class="wide"><legend>과목별 학습 <small>칸마다 수업을 쓰고 색을 고르세요. “앞 칸과 이어서”를 체크하면 긴 막대 하나로 그려집니다</small></legend>
            <label class="f">과목 <small>쉼표로 구분</small></label><input class="i sm" id="subj" value="${esc(ep.subjects.join(", "))}">
            <label class="f">따로 하는 학습 줄 <small>기탄수학 같은 개별학습처럼 과목 수업과 따로 표시할 줄. 토익·어학원 집중 기간에도 가려지지 않습니다 (쉼표로 구분)</small></label>
            <div class="row2"><input class="i sm" id="extras" value="${esc(ep.extras.join(", "))}" placeholder="개별학습">${ep.extras.includes("개별학습") ? "" : `<button type="button" class="btn sm" data-act="addx">+ 개별학습 줄</button>`}</div>
            ${ep.autoOK ? `<p class="hint"><b>자동 채우기 켜짐:</b> ① 구간 칸에 과정을 쓰고 색을 고르면, 뒤 구간이 한 단계씩(기초 → 중A → 중B → 고A → 고B → 고C·수능) 자동으로 채워집니다. 흐린 글씨가 자동 칸이고, 고치면 그 칸부터 다시 이어집니다.</p>` : ""}<p class="hint">토익·어학원(예: 인투어학원) 집중 기간은 '전 과목 묶음'을 체크하고 색을 <b>토익·어학원 집중</b>으로 고르세요. 영어만 토익으로 바꾸는 기간이면 영어 칸에서 같은 색을 고르면 됩니다.</p>
            <div class="tw"><table class="edt"><thead><tr><th>과목</th>${segH}</tr></thead><tbody>
              <tr class="star"><th>전 과목 묶음</th>${ep.segments.map((s, i) => {
                const st = ep.stars[i], canJoin = i > 0 && st.on && ep.stars[i - 1].on;
                const jo = canJoin ? `<label class="ck"><input type="checkbox" data-p="stars.${i}.join" ${st.join ? "checked" : ""}> 앞 칸과 이어서</label>` : "";
                const body = st.on ? (canJoin && st.join ? `<div class="joined">← 하나의 막대</div>` : input(`stars.${i}.text`, st.text, 'placeholder="검정고시 집중 (수학, 과학, 도덕)"') + lvSel(`stars.${i}.level`, st.level)) : "";
                return `<td><label class="ck"><input type="checkbox" data-p="stars.${i}.on" ${st.on ? "checked" : ""}> 전 과목 하나로</label>${jo}${body}</td>`;
              }).join("")}</tr>
              ${ep.subjects.map((sub) => `<tr><th>${esc(sub)}</th>${ep.segments.map((s, i) => {
                if (ep.stars[i].on) return `<td class="off">전 과목 묶음</td>`;
                const c = ep.cells[sub][i], canJoin = i > 0 && !ep.stars[i - 1].on;
                const jo = canJoin ? `<label class="ck"><input type="checkbox" data-p="cells.${sub}.${i}.join" ${c.join ? "checked" : ""}> 앞 칸과 이어서</label>` : "";
                return `<td${c.auto ? ' class="auto" title="① 구간을 바탕으로 자동으로 채운 칸입니다. 고치면 이 칸이 새 기준이 됩니다."' : ""}>${jo}${canJoin && c.join ? `<div class="joined">← 하나의 막대</div>` : input(`cells.${sub}.${i}.text`, c.text, 'placeholder="고A 국어"') + lvSel(`cells.${sub}.${i}.level`, c.level)}</td>`;
              }).join("")}</tr>`).join("")}
              ${ep.extras.map((sub) => `<tr class="xrow"><th>${esc(sub)}<small>따로 표시</small></th>${ep.segments.map((s, i) => {
                const c = ep.cells[sub][i], canJoin = i > 0;
                const jo = canJoin ? `<label class="ck"><input type="checkbox" data-p="cells.${sub}.${i}.join" ${c.join ? "checked" : ""}> 앞 칸과 이어서</label>` : "";
                return `<td>${jo}${canJoin && c.join ? `<div class="joined">← 하나의 막대</div>` : input(`cells.${sub}.${i}.text`, c.text, 'placeholder="기탄수학 E단계"') + lvSel(`cells.${sub}.${i}.level`, c.level)}</td>`;
              }).join("")}</tr>`).join("")}
            </tbody></table></div>
          </fieldset>
        </div>`;
      }
      el.innerHTML = `<div class="panel">
        <div class="bar"><h1 style="margin:0;font-size:24px;flex:1">${esc(student.name)} 진학 로드맵</h1><button type="button" class="btn" data-act="cancel">닫기</button><button type="button" class="btn pri" data-act="save">저장</button></div>
        ${E.note ? `<div class="msg ${E.err ? "err" : ""}">${esc(E.note)}</div>` : ""}
        <div class="tabs">${tabs}</div>
        ${body}
        <div class="newbox"><b>새 로드맵 추가</b>
          <div class="bar"><button type="button" class="btn" data-act="new">기본 틀로 시작</button>${window.SRT ? `<button type="button" class="btn" data-act="track">진학 경로로 만들기</button>` : ""}${ep ? `<button type="button" class="btn" data-act="dup">이 로드맵 복제</button>` : ""}
          <select class="i sm" id="from" style="max-width:280px"><option value="">다른 학생 로드맵 복사…</option>${(E.others || []).map((o, k) => `<option value="${k}">${esc(o.label)}</option>`).join("")}</select>
          ${ep ? `<span style="flex:1"></span><button type="button" class="btn warn" data-act="delplan">이 로드맵 삭제</button>` : ""}</div>
        </div></div>`;
      preview();
    }

    function curEp() { return E.eps[E.i]; }
    function reshape(fn) { const ep = curEp(); fn(ep); E.dirty = true; render(); }

    el.oninput = (e) => {
      const t = e.target;
      if (t.id === "subj" || t.id === "extras") return;
      const p = t.dataset.p;
      if (!p || !curEp()) return;
      if (t.type === "checkbox") {
        setPath(curEp(), p, t.checked);
        const m = /^(?:cells\.(.+)|stars)\.(\d+)\.join$/.exec(p);
        if (m && t.checked) {
          const ep = curEp(), i = +m[2], row = m[1] ? ep.cells[m[1]] : ep.stars;
          let k = i - 1; while (k > 0 && row[k].join) k--;
          row[i].text = row[k].text; row[i].level = row[k].level; row[i].auto = false;
        }
        if (curEp().autoOK) curEp().subjects.forEach((sub) => autofill(curEp(), sub));
        E.dirty = true; render(); return;
      }
      setPath(curEp(), p, t.value);
      { const m = /^cells\.(.+)\.(\d+)\.(text|level)$/.exec(p); if (m) { const c = curEp().cells[m[1]][+m[2]]; if (c.auto) { c.auto = false; t.closest("td") && t.closest("td").classList.remove("auto"); } if (m[3] === "level" && curEp().autoOK) { autofill(curEp(), m[1]); E.dirty = true; render(); return; } } }
      if (/^segments\.\d+\.(to|from)$/.test(p)) { chain(curEp()); E.dirty = true; render(); return; }
      if (/^(startYear|endYear|ageStart|curMode|startMonth)$/.test(p) && t.tagName === "SELECT") { E.dirty = true; render(); return; }
      if (/^(title)$/.test(p)) { const b = el.querySelector(`.tab[data-i="${E.i}"]`); if (b) b.textContent = t.value || `계획 ${E.i + 1}`; }
      if (/^segments\.\d+\.label$/.test(p)) { /* 표 머리 갱신은 다시 그릴 때 */ }
      schedule();
    };
    el.onchange = (e) => {
      const t = e.target;
      if ((t.id === "subj" || t.id === "extras") && curEp()) {
        reshape((ep) => {
          const list = splitList(t.value);
          if (t.id === "subj") { ep.subjects = list; ep.extras = ep.extras.filter((x) => !list.includes(x)); }
          else ep.extras = list.filter((x) => !ep.subjects.includes(x));
          const n = ep.segments.length, cells = {};
          rowsOf(ep).forEach((s) => (cells[s] = ep.cells[s] || Array.from({ length: n }, () => newCell(ep, s))));
          ep.cells = cells;
          if (ep.autoOK) ep.subjects.forEach((sub) => autofill(ep, sub));
        });
      } else if (t.id === "from" && t.value !== "") {
        const o = E.others[+t.value];
        const ep = toEdit(o.plan);
        ep.curMode = "auto";
        if (student.age) ep.ageStart = +student.age - (new Date().getFullYear() - +ep.startYear);
        if (report) { ep.faith = report.faith || ep.faith; ep.life = report.life || ep.life; }
        else { ep.faith = (student.input && student.input.faith) || ""; ep.life = (student.input && student.input.life) || ""; }
        E.eps.push(ep); E.i = E.eps.length - 1; E.dirty = true; E.note = `${o.label}을(를) 복사했습니다. 이 학생에 맞게 고친 뒤 저장하세요.`; E.err = false; render();
      } else if (/^cells\.(.+)\.\d+\.text$/.test(t.dataset.p || "") && curEp() && curEp().autoOK) {
        const sub = /^cells\.(.+)\.\d+\.text$/.exec(t.dataset.p)[1];
        autofill(curEp(), sub); render();
      } else if (/^(segments\.\d+\.label|startYear|endYear|ageStart)$/.test(t.dataset.p || "")) render();
    };
    el.onclick = async (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const a = b.dataset.act, i = +b.dataset.i;
      const n = () => curEp().segments.length;
      if (a === "tab") { E.i = i; E.note = ""; render(); }
      else if (a === "addx") reshape((ep) => { if (!rowsOf(ep).includes("개별학습")) { ep.extras.push("개별학습"); ep.cells["개별학습"] = Array.from({ length: ep.segments.length }, () => newCell(ep, "개별학습")); } });
      else if (a === "addtag") reshape((ep) => ep.tags.push({ tag: "", text: "" }));
      else if (a === "deltag") reshape((ep) => ep.tags.splice(i, 1));
      else if (a === "addev") reshape((ep) => {
        const k = b.dataset.k, y = (() => { const now = new Date().getFullYear(); return now >= +ep.startYear && now <= +ep.endYear ? now : +ep.startYear; })();
        if (k === "ged4") ep.events.push({ at: `${y}-04`, label: "4월 고졸 검정고시", detail: "" });
        else if (k === "ged8") ep.events.push({ at: `${y}-08`, label: "8월 고졸 검정고시", detail: "" });
        else if (k === "mged4") ep.events.push({ at: `${y}-04`, label: "4월 중졸 검정고시", detail: "" });
        else if (k === "mged8") ep.events.push({ at: `${y}-08`, label: "8월 중졸 검정고시", detail: "" });
        else if (k === "csat") ep.events.push({ at: `${y}-11`, label: `${y + 1}학년도 수능`, detail: "" });
        else if (k === "toeic") ep.events.push({ at: "", label: "토익 시험", detail: "" });
        else ep.events.push({ at: "", label: "", detail: "" });
        ep.events.sort((p1, p2) => (p1.at || "9999").localeCompare(p2.at || "9999"));
      });
      else if (a === "delev") reshape((ep) => ep.events.splice(i, 1));
      else if (a === "addseg") reshape((ep) => {
        const last = ep.segments[ep.segments.length - 1];
        const from = last && last.to ? ymAdd(last.to, 1) : `${ep.startYear || new Date().getFullYear()}-01`;
        const to = partEnd(from, PRESETS.renewgen.parts);
        ep.segments.push({ label: "", from, to });
        if (+to.slice(0, 4) > +ep.endYear) ep.endYear = +to.slice(0, 4);
        ep.stars.push({ on: false, text: "", level: "focus", join: false }); rowsOf(ep).forEach((s) => ep.cells[s].push(newCell(ep, s)));
        if (ep.autoOK) ep.subjects.forEach((sub) => autofill(ep, sub));
      });
      else if (a === "quick") {
        const ep = curEp();
        const has = rowsOf(ep).some((sub) => ep.cells[sub].some((c) => c.text.trim())) || ep.stars.some((x) => x.on);
        if (has && !b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "과목 칸이 비워집니다. 한 번 더 누르면 적용"; return; }
        const v = (id) => el.querySelector("#" + id);
        const per = buildPeriod({ entry: `${v("q_y").value}-${pad(v("q_m").value)}`, years: +v("q_n").value, preset: v("q_p").value, ged: v("q_ged").checked, gedm: v("q_gedm").checked, csat: v("q_csat").checked });
        reshape((ep2) => {
          Object.assign(ep2, per);
          ep2.ageStart = v("q_age").value === "" ? "" : +v("q_age").value;
          ep2.curMode = "auto";
          const n = ep2.segments.length;
          ep2.stars = Array.from({ length: n }, () => ({ on: false, text: "", level: "focus", join: false }));
          rowsOf(ep2).forEach((sub) => (ep2.cells[sub] = Array.from({ length: n }, () => newCell(ep2, sub))));
          ep2.autoOK = true;
        });
        E.note = "기간을 만들었습니다. 이제 아래 '과목별 학습' 칸을 채우세요."; E.err = false; render();
      }
      else if (a === "delseg") reshape((ep) => { ep.segments.splice(i, 1); ep.stars.splice(i, 1); rowsOf(ep).forEach((s) => ep.cells[s].splice(i, 1)); chain(ep); if (ep.autoOK) ep.subjects.forEach((sub) => autofill(ep, sub)); });
      else if (a === "up" || a === "down") {
        const j = a === "up" ? i - 1 : i + 1;
        if (j < 0 || j >= n()) return;
        reshape((ep) => { const sw = (arr2) => { [arr2[i], arr2[j]] = [arr2[j], arr2[i]]; }; sw(ep.segments); sw(ep.stars); rowsOf(ep).forEach((s) => sw(ep.cells[s])); });
      }
      else if (a === "track") {
        const t = (student.input && student.input.track) || (report && report.track);
        if (!t || !t.path) { E.note = "먼저 '입력 자료 보기·수정'에서 진로·진학 방향(진학 경로·계열·목표 학년도)을 골라 저장하세요."; E.err = true; render(); return; }
        const p = window.SRT.genPlan(t, student);
        const ep = toEdit(p); ep.curMode = "auto";
        ep.faith = (report && report.faith) || (student.input && student.input.faith) || ""; ep.life = (report && report.life) || (student.input && student.input.life) || "";
        E.eps.push(ep); E.i = E.eps.length - 1; E.dirty = true; E.note = "진학 경로로 로드맵 기본 틀을 만들었습니다. 학생에 맞게 고친 뒤 저장하세요."; E.err = false; render();
      }
      else if (a === "new") { E.eps.push(toEdit(blank(student, report))); E.i = E.eps.length - 1; E.dirty = true; E.note = "기본 틀을 넣었습니다. 구간·시험·과목 칸을 이 학생에 맞게 채우세요."; E.err = false; render(); }
      else if (a === "dup") { const c = clone(curEp()); c.title = (c.title || "계획") + " (복사본)"; E.eps.push(c); E.i = E.eps.length - 1; E.dirty = true; render(); }
      else if (a === "delplan") {
        if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "한 번 더 누르면 삭제 (저장해야 반영)"; return; }
        E.eps.splice(E.i, 1); E.i = Math.max(0, E.i - 1); E.dirty = true; E.note = "삭제했습니다. 저장을 눌러야 반영됩니다."; E.err = false; render();
      }
      else if (a === "cancel") {
        if (E.dirty && !b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "저장 안 하고 닫기"; return; }
        ctx.onCancel();
      }
      else if (a === "save") {
        b.disabled = true; b.textContent = "저장 중…";
        const plans = E.eps.map(fromEdit);
        const base = report ? clone(report) : { name: student.name, age: student.age, entered: student.entered, faith: (student.input && student.input.faith) || "", life: (student.input && student.input.life) || "" };
        base.plans = plans;
        const patch = { report: base };
        if (!student.analyzed_at) patch.analyzed_at = new Date().toISOString();
        const { data, error } = await sb.from("sr_students").update(patch).eq("id", student.id).select().single();
        if (error) { E.note = "저장하지 못했습니다: " + error.message; E.err = true; render(); return; }
        ctx.onDone(data, "로드맵을 저장했습니다.");
      }
    };

    render();
    // 다른 학생 로드맵 목록 (복사용)
    sb.from("sr_students").select("id,name,report").neq("id", student.id).not("report", "is", null).then(({ data }) => {
      E.others = [];
      (data || []).forEach((s) => arr(s.report && s.report.plans).forEach((p) => E.others.push({ label: `${s.name} · ${p.title || "진학 계획"}`, plan: p })));
      const sel = el.querySelector("#from");
      if (sel && E.others.length) render();
    });
  }

  window.SRE = { open, blank, toEdit, fromEdit, autofill };
})();
