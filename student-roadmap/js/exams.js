// 모의고사 문항 기록 (앱에서 직접 입력): input.exams ↔ report.diag
// 선생님이 시험·틀린 번호·고른 답·틀린 이유·풀이 메모를 넣으면 리포트의 '모의고사 문항 진단'에 바로 나오고,
// "오늘 밤 자동 분석"을 켜 두면(pending) 밤 작업이 단원·배점·정답률·보완 방법을 채운다.
(function () {
  const { esc } = window.SR;
  const ERR = window.SR.ERR;
  const arr = (v) => (Array.isArray(v) ? v : []);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const MONTHS = [3, 4, 5, 6, 7, 9, 10, 11];
  const GRADES = ["고1", "고2", "고3"];
  const SUBJ = ["국어", "수학", "영어", "한국사", "사회탐구", "과학탐구"];
  const nowY = () => new Date().getFullYear();
  const ymOf = (x) => { const m = /^(\d{4})-(\d{1,2})/.exec(x.date || ""); return m ? { y: +m[1], m: +m[2] } : null; };
  const autoTitle = (x) => { const d = ymOf(x); return d ? `${d.y}년 ${d.m}월 ${x.grade ? x.grade + " " : ""}전국연합학력평가` : ""; };
  const numOf = (v) => { const m = /\d+/.exec(String(v ?? "")); return m ? +m[0] : 9999; };
  const sortItems = (items) => items.sort((a, b) => numOf(a.no) - numOf(b.no));

  function fromInput(input) {
    return arr(input && input.exams).map((x) => ({ ...clone(x), items: arr(x.items).map(clone) }));
  }
  function newExam() {
    const d = new Date(), m = d.getMonth() + 1;
    const mm = MONTHS.filter((k) => k <= m).pop() || 3;
    return { date: `${d.getFullYear()}-${String(mm).padStart(2, "0")}`, grade: "", subject: "수학", score: "", items: [], pending: true, by: "app" };
  }
  function clean(list) {
    return arr(list)
      .filter((x) => x.subject || arr(x.items).length || x.score)
      .map((x) => {
        const o = clone(x);
        o.items = sortItems(arr(o.items).filter((it) => String(it.no ?? "").trim()).map((it) => {
          const q = { ...it, no: /^\d+$/.test(String(it.no).trim()) ? +String(it.no).trim() : String(it.no).trim() };
          ["chosen", "answer", "unit", "points", "why"].forEach((k) => { if (typeof q[k] === "string") q[k] = q[k].trim(); if (q[k] === "") delete q[k]; });
          if (!q.error) delete q.error;
          return q;
        }));
        if (!o.title || o.title === o._auto) o.title = autoTitle(o);
        delete o._auto;
        if (!o.taken) delete o.taken;
        o.key = [o.date, o.grade, o.subject].filter(Boolean).join(" ");
        return o;
      });
  }
  const hasData = (list) => arr(list).length > 0;

  // input.exams → report.diag (밤 작업이 쓴 요약·보완 방법·단원표는 그대로 가져간다)
  function mergeIntoReport(report, list) {
    const r = report ? clone(report) : {};
    // 최근에 푼 시험이 앞 (기출을 나중에 풀었으면 푼 날짜 기준)
    const when = (x) => String(x.taken || x.date || "");
    const exams = arr(list).slice().sort((a, b) => when(b).localeCompare(when(a))).map((x) => ({
      title: x.title || autoTitle(x), subject: x.subject || "", date: x.date || "", ...(x.taken ? { taken: x.taken } : {}), score: x.score || "",
      summary: x.summary || "", items: arr(x.items).filter((it) => it.correct !== true),
      ...(arr(x.units).length ? { units: x.units } : {}), steps: arr(x.steps), ...(x.pending ? { pending: true } : {}),
    }));
    if (exams.length) r.diag = { summary: arr(r.diag && r.diag.summary), exams };
    else delete r.diag;
    return r;
  }

  // ── 편집 UI ──
  function html(list, drive) {
    const opt = (vals, cur, lab = (v) => v) => vals.map((v) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${lab(v)}</option>`).join("");
    const errOpts = (cur) => `<option value="">모름 (밤에 자동 분석)</option>${Object.entries(ERR).map(([k, [l]]) => `<option value="${k}" ${k === cur ? "selected" : ""}>${l}</option>`).join("")}`;
    const cards = list.map((x, i) => {
      const d = ymOf(x) || { y: nowY(), m: 3 };
      // 기출 시험지를 푸는 경우도 있어서 2010년부터 고를 수 있게 한다 (최근 연도가 위)
      const years = Array.from({ length: nowY() + 2 - 2010 }, (_, k) => nowY() + 1 - k);
      if (!years.includes(d.y)) years.unshift(d.y);
      const auto = autoTitle(x);
      const done = x.summary || arr(x.steps).length || arr(x.items).some((it) => it.fix);
      const rows = x.items.map((it, j) => `<tr>
        <td><input class="i sm" data-xi="${i}.${j}.no" value="${esc(it.no)}" inputmode="numeric" aria-label="번호"></td>
        <td><input class="i sm" data-xi="${i}.${j}.chosen" value="${esc(it.chosen ?? "")}" placeholder="비움" aria-label="고른 답"></td>
        <td><input class="i sm" data-xi="${i}.${j}.answer" value="${esc(it.answer ?? "")}" placeholder="자동" aria-label="정답"></td>
        <td><input class="i sm" data-xi="${i}.${j}.unit" value="${esc(it.unit ?? "")}" placeholder="자동" aria-label="단원"></td>
        <td><input class="i sm" data-xi="${i}.${j}.points" value="${esc(it.points ?? "")}" placeholder="자동" inputmode="numeric" aria-label="배점"></td>
        <td><select class="i sm" data-xi="${i}.${j}.error" aria-label="틀린 이유">${errOpts(it.error)}</select></td>
        <td><input class="i sm" data-xi="${i}.${j}.why" value="${esc(it.why ?? "")}" placeholder="예: 부호를 반대로 씀" aria-label="풀이 메모"></td>
        <td><button type="button" class="ib" data-xa="delit" data-i="${i}" data-j="${j}" aria-label="문항 빼기">✕</button></td></tr>`).join("");
      return `<fieldset class="scf exf"><legend>${esc(x.title && x.title !== x._auto ? x.title : auto || `시험 ${i + 1}`)}${x.subject ? ` · ${esc(x.subject)}` : ""}</legend>
        <div class="exg">
          <div><label class="f">시험 연도·월</label><div class="row2"><select class="i sm" data-x="${i}.y">${opt(years, d.y, (v) => v + "년")}</select><select class="i sm" data-x="${i}.m">${opt(Array.from({ length: 12 }, (_, k) => k + 1), d.m, (v) => v + "월")}</select></div></div>
          <div><label class="f">학년</label><select class="i sm" data-x="${i}.grade"><option value="">선택</option>${opt(GRADES, x.grade)}</select></div>
          <div><label class="f">과목</label><input class="i sm" data-x="${i}.subject" list="exsubj" value="${esc(x.subject || "")}" placeholder="수학 (선택과목)"></div>
          <div><label class="f">점수·등급</label><input class="i sm" data-x="${i}.score" value="${esc(x.score || "")}" placeholder="47점 (5등급)"></div>
        </div>
        <div class="grid2 exg2"><div><label class="f">시험 이름 <small>비워 두면 자동</small></label><input class="i sm" data-x="${i}.title" value="${esc(x.title && x.title !== auto ? x.title : "")}" placeholder="${esc(auto)}"></div>
        <div><label class="f">푼 날짜 <small>선택. 지난 기출을 나중에 풀었으면 실제로 푼 날</small></label><input class="i sm" type="date" data-x="${i}.taken" value="${esc(x.taken || "")}"></div></div>
        <label class="f">틀린 문항 번호 <small>쉼표나 띄어쓰기로 여러 개 (비운 문항도 넣으세요)</small></label>
        <div class="row2"><input class="i sm" id="exq${i}" placeholder="7, 9, 14, 21" inputmode="numeric"><button type="button" class="btn sm" style="margin-top:0" data-xa="addnos" data-i="${i}">표에 넣기</button></div>
        ${x.items.length ? `<div class="tw"><table class="sct ext"><thead><tr><th>번호</th><th>고른 답</th><th>정답</th><th>단원</th><th>배점</th><th>틀린 이유</th><th>풀이 메모 (본 그대로)</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : ""}
        <div class="bar"><button type="button" class="btn sm" data-xa="addit" data-i="${i}">+ 문항 한 줄</button><span style="flex:1"></span><button type="button" class="btn sm warn" data-xa="delex" data-i="${i}">이 시험 빼기</button></div>
        <label class="ck" style="margin-top:8px"><input type="checkbox" data-x="${i}.pending" ${x.pending ? "checked" : ""}> 오늘 밤 자동 분석으로 빈칸(정답·단원·배점·정답률)과 보완 방법 채우기</label>
        ${done && !x.pending ? `<p class="note" style="margin:4px 0 0">자동 분석이 끝난 시험입니다. 고치면 다시 분석하도록 표시됩니다.</p>` : ""}
      </fieldset>`;
    }).join("");
    return `<p class="note" style="margin:4px 0 0">전국연합 학력평가처럼 공개된 모의고사는 번호와 고른 답만 넣어도 됩니다. 틀린 이유는 풀이를 보고 아는 만큼만 고르세요.${drive ? ` 풀이 사진은 <a href="${esc(drive)}" target="_blank" rel="noopener">학생 드라이브 폴더</a>에 올리면 밤에 같이 읽습니다.` : " 풀이 사진은 학생 드라이브 폴더에 올리면 밤에 같이 읽습니다."}</p>
      <datalist id="exsubj">${SUBJ.map((s) => `<option value="${s}">`).join("")}</datalist>
      ${cards}<div class="bar"><button type="button" class="btn sm" data-xa="addex">+ 시험 추가</button></div>`;
  }

  function bind(box, list, drive) {
    const redraw = () => { box.innerHTML = html(list, drive); };
    const touch = (i) => { list[i].pending = true; const c = box.querySelector(`[data-x="${i}.pending"]`); if (c) c.checked = true; };
    const onEdit = (e) => {
      const t = e.target;
      if (t.dataset.x) {
        const [i, k] = t.dataset.x.split("."), x = list[+i];
        if (k === "pending") { x.pending = t.checked; return; }
        if (k === "y" || k === "m") {
          const d = ymOf(x) || { y: nowY(), m: 3 };
          d[k] = +t.value;
          x.date = `${d.y}-${String(d.m).padStart(2, "0")}`;
        } else if (k === "title") x.title = t.value.trim();
        else x[k] = t.value;
        touch(+i);
        if (e.type === "change" && /^(y|m|grade|subject)$/.test(k)) { const keep = x.title; if (keep && keep === x._auto) x.title = ""; redraw(); }
      } else if (t.dataset.xi) {
        const [i, j, k] = t.dataset.xi.split(".");
        list[+i].items[+j][k] = t.value;
        touch(+i);
      }
    };
    box.oninput = onEdit;
    box.onchange = onEdit;
    box.onclick = (e) => {
      const b = e.target.closest("[data-xa]");
      if (!b) return;
      const a = b.dataset.xa, i = +b.dataset.i, x = list[i];
      if (a === "addex") list.push(newExam());
      else if (a === "delex") {
        if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "한 번 더 누르면 빼기 (저장해야 반영)"; return; }
        list.splice(i, 1);
      }
      else if (a === "addit") { x.items.push({ no: "" }); touch(i); }
      else if (a === "delit") { x.items.splice(+b.dataset.j, 1); touch(i); }
      else if (a === "addnos") {
        const q = box.querySelector("#exq" + i);
        const nos = (q.value.match(/\d+/g) || []).map(Number);
        const have = new Set(x.items.map((it) => String(it.no)));
        nos.forEach((n) => { if (!have.has(String(n))) { x.items.push({ no: n }); have.add(String(n)); } });
        sortItems(x.items);
        if (nos.length) touch(i);
      }
      redraw();
    };
    // 자동으로 만든 제목은 시기·학년을 바꾸면 따라 바뀌게 표시해 둔다
    list.forEach((x) => { if (x.title && x.title === autoTitle(x)) x._auto = x.title; });
    redraw();
  }

  window.SRX = { fromInput, clean, hasData, mergeIntoReport, bind, newExam, autoTitle };
})();
