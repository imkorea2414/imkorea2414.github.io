// 진학 로드맵 편집기: 슬라이드 서식 그대로, 학생마다 로드맵을 만들고 고친다.
// window.SRE.open({ el, sb, student, onDone(msg), onCancel })
(function () {
  const { esc } = window.SR;
  const LEVELS = [["a", "고A"], ["b", "고B 이상"], ["base", "기초·고졸"], ["focus", "검정고시 집중"], ["gap", "계획 없음"]];
  const DEF_SUBJ = ["국어", "수학", "영어", "과학", "사회"];
  const arr = (v) => (Array.isArray(v) ? v : []);
  const pad = (n) => String(n).padStart(2, "0");
  const ymOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ── 기본 틀 (리뉴젠 일정: 1-3월 / 4-8월 / 9-12월, 4월·8월 고졸 검정고시) ──
  function blank(student, report) {
    const y = new Date().getFullYear();
    const segs = [], events = [];
    [y, y + 1].forEach((yy) => {
      segs.push({ label: "1-3월", from: `${yy}-01`, to: `${yy}-03` }, { label: "4-8월", from: `${yy}-04`, to: `${yy}-08` }, { label: "9-12월", from: `${yy}-09`, to: `${yy}-12` });
      events.push({ at: `${yy}-04`, label: "4월 고졸 검정고시", detail: "" }, { at: `${yy}-09`, label: "8월 고졸검정고시", detail: "" });
    });
    const now = ymOf(new Date());
    const cur = segs.find((s) => s.from <= now && now <= s.to);
    const inp = (student && student.input) || {};
    return {
      title: "진학 계획 · 수시 (학생부교과 일반)", desc: "", note: "",
      tags: [{ tag: "국내입시 (수시)", text: "학생부교과 일반 (검정고시 + 수능최저)" }],
      startYear: y, endYear: y + 1, ageStart: (student && student.age) || "",
      current: cur ? { from: cur.from, to: cur.to } : { from: "", to: "" },
      faith: (report && report.faith) || inp.faith || "", life: (report && report.life) || inp.life || "",
      segments: segs, events, subjects: DEF_SUBJ.slice(), blocks: [],
    };
  }

  // 저장 형식(plan) ↔ 편집 형식(ep): 블록을 칸(과목×구간)으로 펼치고, 저장할 때 같은 내용이 이어진 칸을 하나로 합친다.
  function toEdit(p) {
    const ep = clone(p);
    ep.tags = arr(ep.tags); ep.segments = arr(ep.segments); ep.events = arr(ep.events);
    ep.subjects = arr(ep.subjects).length ? ep.subjects : DEF_SUBJ.slice();
    ep.current = ep.current || { from: "", to: "" };
    const n = ep.segments.length;
    ep.stars = Array.from({ length: n }, () => ({ on: false, text: "", level: "focus" }));
    ep.cells = {};
    ep.subjects.forEach((s) => (ep.cells[s] = Array.from({ length: n }, () => ({ text: "", level: "a" }))));
    arr(p.blocks).forEach((b) => {
      const a = +b.seg, z = b.segTo != null ? +b.segTo : a;
      for (let i = a; i <= z && i < n; i++) {
        const join = i > a;
        if (b.subject === "*" || !b.subject) ep.stars[i] = { on: true, text: b.text || "", level: b.level || "focus", join };
        else if (ep.cells[b.subject]) ep.cells[b.subject][i] = { text: b.text || "", level: b.level || "a", join };
      }
    });
    delete ep.blocks;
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
    ep.subjects.forEach((sub) => {
      const row = ep.cells[sub] || [];
      let k = 0;
      while (k < n) {
        const c = row[k];
        if (ep.stars[k].on || !c || (!c.text.trim() && c.level !== "gap")) { k++; continue; }
        const text = c.text.trim() || "계획 없음";
        let j = k;
        while (j + 1 < n && !ep.stars[j + 1].on && row[j + 1] && row[j + 1].join) j++;
        blocks.push({ seg: k, ...(j > k ? { segTo: j } : {}), subject: sub, text, level: c.level });
        k = j + 1;
      }
    });
    p.blocks = blocks;
    p.startYear = +ep.startYear || new Date().getFullYear();
    p.endYear = Math.max(+ep.endYear || p.startYear, p.startYear);
    p.ageStart = ep.ageStart === "" ? "" : +ep.ageStart;
    if (!p.current || !p.current.from) delete p.current;
    p.tags = arr(ep.tags).filter((t) => t.tag || t.text);
    delete p.cells; delete p.stars;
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
          <fieldset><legend>기본</legend>
            <label class="f">계획 이름</label>${input("title", ep.title)}
            <label class="f">설명 <small>로드맵 위에 나오는 한두 문장</small></label><textarea class="i sm" rows="2" data-p="desc">${esc(ep.desc || "")}</textarea>
            <div class="grid3"><div><label class="f">시작 연도</label>${input("startYear", ep.startYear, 'type="number" min="2000" max="2100"')}</div>
            <div><label class="f">끝 연도</label>${input("endYear", ep.endYear, 'type="number" min="2000" max="2100"')}</div>
            <div><label class="f">시작 연도 나이</label>${input("ageStart", ep.ageStart, 'type="number" min="5" max="40"')}</div></div>
            <div class="grid3"><div><label class="f">현재 시기 시작</label>${input("current.from", ep.current.from, 'type="month"')}</div>
            <div><label class="f">현재 시기 끝</label>${input("current.to", ep.current.to, 'type="month"')}</div>
            <div><label class="f">오른쪽 위 메모</label>${input("note", ep.note, 'placeholder="* 학과 미정"')}</div></div>
          </fieldset>
          <fieldset><legend>진학 목표 태그</legend>
            ${ep.tags.map((t, i) => `<div class="row2">${input(`tags.${i}.tag`, t.tag, 'placeholder="국내입시 (수시)"')}${input(`tags.${i}.text`, t.text, 'placeholder="학생부교과 일반 (검정고시 + 수능최저)"')}${x("deltag", i)}</div>`).join("")}
            <button type="button" class="btn sm" data-act="addtag">+ 태그</button>
          </fieldset>
          <fieldset><legend>신앙/선교 · 생활</legend>
            <label class="f">신앙/선교</label>${input("faith", ep.faith)}
            <label class="f">생활</label>${input("life", ep.life)}
          </fieldset>
          <fieldset><legend>구간 <small>막대 위에 나오는 학습 시기</small></legend>
            ${ep.segments.map((s, i) => `<div class="row3"><span class="no">${i + 1}</span>${input(`segments.${i}.label`, s.label, 'placeholder="4-8월"')}${input(`segments.${i}.from`, s.from, 'type="month"')}<span>~</span>${input(`segments.${i}.to`, s.to, 'type="month"')}<button type="button" class="ib" data-act="up" data-i="${i}" aria-label="위로">↑</button><button type="button" class="ib" data-act="down" data-i="${i}" aria-label="아래로">↓</button>${x("delseg", i)}</div>`).join("")}
            <button type="button" class="btn sm" data-act="addseg">+ 구간</button>
          </fieldset>
          <fieldset><legend>시험·이정표 <small>검은 박스 + 빨간 응시 과목</small></legend>
            ${ep.events.map((e, i) => `<div class="row3">${input(`events.${i}.at`, e.at, 'type="month"')}${input(`events.${i}.label`, e.label, 'placeholder="4월 고졸 검정고시"')}${input(`events.${i}.detail`, e.detail, 'placeholder="국어 사회 한국사 도덕"')}${x("delev", i)}</div>`).join("")}
            <button type="button" class="btn sm" data-act="addev">+ 시험·이정표</button>
          </fieldset>
          <fieldset class="wide"><legend>과목별 학습 <small>칸마다 수업을 쓰고 색을 고르세요. “앞 칸과 이어서”를 체크하면 긴 막대 하나로 그려집니다</small></legend>
            <label class="f">과목 <small>쉼표로 구분</small></label><input class="i sm" id="subj" value="${esc(ep.subjects.join(", "))}">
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
                return `<td>${jo}${canJoin && c.join ? `<div class="joined">← 하나의 막대</div>` : input(`cells.${sub}.${i}.text`, c.text, 'placeholder="고A 국어"') + lvSel(`cells.${sub}.${i}.level`, c.level)}</td>`;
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
          <div class="bar"><button type="button" class="btn" data-act="new">기본 틀로 시작</button>${ep ? `<button type="button" class="btn" data-act="dup">이 로드맵 복제</button>` : ""}
          <select class="i sm" id="from" style="max-width:280px"><option value="">다른 학생 로드맵 복사…</option>${(E.others || []).map((o, k) => `<option value="${k}">${esc(o.label)}</option>`).join("")}</select>
          ${ep ? `<span style="flex:1"></span><button type="button" class="btn warn" data-act="delplan">이 로드맵 삭제</button>` : ""}</div>
        </div></div>`;
      preview();
    }

    function curEp() { return E.eps[E.i]; }
    function reshape(fn) { const ep = curEp(); fn(ep); E.dirty = true; render(); }

    el.oninput = (e) => {
      const t = e.target;
      if (t.id === "subj") return;
      const p = t.dataset.p;
      if (!p || !curEp()) return;
      if (t.type === "checkbox") {
        setPath(curEp(), p, t.checked);
        const m = /^(?:cells\.(.+)|stars)\.(\d+)\.join$/.exec(p);
        if (m && t.checked) {
          const ep = curEp(), i = +m[2], row = m[1] ? ep.cells[m[1]] : ep.stars;
          let k = i - 1; while (k > 0 && row[k].join) k--;
          row[i].text = row[k].text; row[i].level = row[k].level;
        }
        E.dirty = true; render(); return;
      }
      setPath(curEp(), p, t.value);
      if (/^(title)$/.test(p)) { const b = el.querySelector(`.tab[data-i="${E.i}"]`); if (b) b.textContent = t.value || `계획 ${E.i + 1}`; }
      if (/^segments\.\d+\.label$/.test(p)) { /* 표 머리 갱신은 다시 그릴 때 */ }
      schedule();
    };
    el.onchange = (e) => {
      const t = e.target;
      if (t.id === "subj" && curEp()) {
        reshape((ep) => {
          const list = t.value.split(/[,·]/).map((v) => v.trim()).filter(Boolean);
          const n = ep.segments.length, cells = {};
          list.forEach((s) => (cells[s] = ep.cells[s] || Array.from({ length: n }, () => ({ text: "", level: "a" }))));
          ep.subjects = list; ep.cells = cells;
        });
      } else if (t.id === "from" && t.value !== "") {
        const o = E.others[+t.value];
        const ep = toEdit(o.plan);
        ep.ageStart = student.age || ep.ageStart;
        if (report) { ep.faith = report.faith || ep.faith; ep.life = report.life || ep.life; }
        else { ep.faith = (student.input && student.input.faith) || ""; ep.life = (student.input && student.input.life) || ""; }
        E.eps.push(ep); E.i = E.eps.length - 1; E.dirty = true; E.note = `${o.label}을(를) 복사했습니다. 이 학생에 맞게 고친 뒤 저장하세요.`; E.err = false; render();
      } else if (/^segments\.\d+\.label$/.test(t.dataset.p || "")) render();
    };
    el.onclick = async (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const a = b.dataset.act, i = +b.dataset.i;
      const n = () => curEp().segments.length;
      if (a === "tab") { E.i = i; E.note = ""; render(); }
      else if (a === "addtag") reshape((ep) => ep.tags.push({ tag: "", text: "" }));
      else if (a === "deltag") reshape((ep) => ep.tags.splice(i, 1));
      else if (a === "addev") reshape((ep) => ep.events.push({ at: "", label: "", detail: "" }));
      else if (a === "delev") reshape((ep) => ep.events.splice(i, 1));
      else if (a === "addseg") reshape((ep) => { ep.segments.push({ label: "", from: "", to: "" }); ep.stars.push({ on: false, text: "", level: "focus", join: false }); ep.subjects.forEach((s) => ep.cells[s].push({ text: "", level: "a", join: false })); });
      else if (a === "delseg") reshape((ep) => { ep.segments.splice(i, 1); ep.stars.splice(i, 1); ep.subjects.forEach((s) => ep.cells[s].splice(i, 1)); });
      else if (a === "up" || a === "down") {
        const j = a === "up" ? i - 1 : i + 1;
        if (j < 0 || j >= n()) return;
        reshape((ep) => { const sw = (arr2) => { [arr2[i], arr2[j]] = [arr2[j], arr2[i]]; }; sw(ep.segments); sw(ep.stars); ep.subjects.forEach((s) => sw(ep.cells[s])); });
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

  window.SRE = { open, blank, toEdit, fromEdit };
})();
