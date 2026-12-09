// 성적 입력 칸 (고졸 검정고시 · 모의고사 · 월말평가) — 표 입력, 줄·과목 추가, 리포트 표/추이 그래프 자동 생성
(function () {
  const { esc } = window.SR;
  const arr = (v) => (Array.isArray(v) ? v : []);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // key, 제목, 리포트 표 제목, 앞쪽 정보 칸 수(구분·일자 등), 기본 열, 예시(placeholder), 평균 계산 여부
  const DEFS = [
    { key: "gedm", title: "중졸 검정고시", rtitle: "중졸 검정고시 점수표", info: 2, cols: ["구분", "일자", "국어", "수학", "영어", "사회", "과학", "선택"], ph: ["4월 실전 (중졸)", "26.04.04", "80"], avg: true, best: true, optional: true },
    { key: "ged", title: "고졸 검정고시", rtitle: "고졸 검정고시 점수표", info: 2, cols: ["구분", "일자", "국어", "수학", "영어", "사회", "과학", "도덕", "한국사"], ph: ["4월 실전 (고졸)", "26.04.04", "84"], avg: true, best: true },
    { key: "mock", title: "모의고사 (전국연합 학력평가)", rtitle: "전국연합 학력평가", info: 2, cols: ["구분", "일자", "국어", "수학", "영어", "사회", "과학", "한국사"], ph: ["직접 써도 됩니다", "2026.12.03", "26 (7등급)"], avg: false },
    { key: "monthly", title: "월말평가", rtitle: "월말평가", info: 1, cols: ["회차", "국어", "수학", "영어", "사회", "과학", "도덕"], ph: ["5월", "고A 49.5"], avg: true, trend: true },
  ];
  const num = (v) => { const m = /-?\d+(?:\.\d+)?/.exec(String(v || "").replace(/\(.*?\)/g, "")); return m ? +m[0] : null; };
  const round1 = (x) => Math.round(x * 10) / 10;

  function empty(def) { return { cols: def.cols.slice(), rows: [def.cols.map(() => "")], note: "" }; }
  function blank() { const o = {}; DEFS.forEach((d) => (o[d.key] = empty(d))); return o; }

  // 예전 리포트 표 → 입력 칸 (평균 열, '최고점' 줄은 자동 계산이라 뺌)
  function fromReport(report) {
    const out = blank();
    let found = false;
    arr(report && report.tables).forEach((t) => {
      const ti = t.title || "";
      const def = /중졸/.test(ti) ? DEFS.find((x) => x.key === "gedm") : /검정/.test(ti) ? DEFS.find((x) => x.key === "ged") : /학력평가|모의/.test(ti) ? DEFS.find((x) => x.key === "mock") : /월말/.test(ti) ? DEFS.find((x) => x.key === "monthly") : null;
      if (!def) return;
      const cols = arr(t.columns).slice();
      const ai = cols.findIndex((c) => /평균/.test(c));
      const keep = cols.map((_, i) => i !== ai);
      out[def.key] = {
        cols: cols.filter((_, i) => keep[i]),
        rows: arr(t.rows).filter((r) => !/최고점/.test(r[0] || "")).map((r) => r.filter((_, i) => keep[i]).map((v) => (v == null ? "" : String(v)))),
        note: t.note || "",
      };
      found = true;
    });
    return found ? out : null;
  }

  function clean(sc) {
    const o = clone(sc);
    Object.keys(o).forEach((k) => { if (k.startsWith("_show_")) delete o[k]; });
    DEFS.forEach((d) => { if (o[d.key]) o[d.key].rows = arr(o[d.key].rows).filter((r) => r.some((v) => String(v).trim())); });
    return o;
  }
  const hasData = (sc) => !!sc && DEFS.some((d) => sc[d.key] && arr(sc[d.key].rows).some((r) => r.some((v) => String(v).trim())));

  // 입력 칸 → 리포트 표·추이
  function toReport(sc) {
    const tables = [];
    let trend = null;
    DEFS.forEach((d) => {
      const t = sc && sc[d.key];
      if (!t) return;
      const rows = arr(t.rows).filter((r) => r.some((v) => String(v).trim()));
      if (!rows.length) return;
      const cols = t.cols.map((c, i) => (d.key === "mock" && i < 2 && /^(구분|일자)$/.test(c) ? ["시험", "푼 날짜"][i] : c));
      let outRows = rows.map((r) => cols.map((_, i) => (String(r[i] ?? "").trim() || "-")));
      if (d.avg) {
        cols.push("평균");
        outRows = outRows.map((r) => { const ns = r.slice(d.info).map(num).filter((x) => x != null); return [...r, ns.length >= 2 ? String(round1(ns.reduce((a, b) => a + b, 0) / ns.length)) : "-"]; });
      }
      const hl = [outRows.length - 1];
      if (d.best && rows.length >= 2) {
        const best = cols.map((c, i) => {
          if (i === 0) return "과목별 최고점";
          if (i < d.info) return "";
          if (c === "평균") return "";
          const ns = rows.map((r) => num(r[i])).filter((x) => x != null);
          return ns.length ? String(Math.max(...ns)) : "-";
        });
        const bn = best.slice(d.info, -1).map(num).filter((x) => x != null);
        best[best.length - 1] = bn.length >= 2 ? String(round1(bn.reduce((a, b) => a + b, 0) / bn.length)) : "-";
        outRows.push(best);
        hl[0] = outRows.length - 1;
      }
      tables.push({ title: d.rtitle, note: t.note || "", columns: cols, rows: outRows, hl, src: "scores" });
      if (d.trend && rows.length >= 2) {
        const series = t.cols.slice(d.info).map((name, k) => ({ name, values: rows.map((r) => num(r[d.info + k])) })).filter((s) => s.values.filter((v) => v != null).length >= 2);
        if (series.length) trend = { title: `${d.rtitle} 추이`, labels: rows.map((r) => String(r[0] || "").trim() || "-"), series, src: "scores" };
      }
    });
    return { tables, trend };
  }

  // 리포트에 반영: 입력 칸에서 만든 표로 같은 종류의 표를 바꾸고, 다른 표는 그대로 둔다
  function mergeIntoReport(report, sc) {
    const { tables, trend } = toReport(sc);
    const r = report ? clone(report) : {};
    const same = (t) => t.src === "scores" || /검정|학력평가|모의|월말/.test(t.title || "");
    r.tables = [...tables, ...arr(r.tables).filter((t) => !same(t))];
    if (trend) r.trend = trend; else if (r.trend && r.trend.src === "scores") delete r.trend;
    return r;
  }

  // ── 모의고사 표: 구분 칸에 시험 연도·월·학년 고르기 (고르면 "2026년 고1 6월 학평"처럼 채움) ──
  const MOCK_LAB = ["시험 (연도·월·학년)", "푼 날짜"];
  function parseExam(t) {
    t = String(t || "");
    const y4 = /(20\d{2})/.exec(t), y2 = /(?:^|\D)(\d{2})년/.exec(t);
    const m = /(\d{1,2})월/.exec(t), g = /고\s*([123])/.exec(t);
    return { y: y4 ? +y4[1] : y2 ? 2000 + +y2[1] : "", m: m ? +m[1] : "", g: g ? +g[1] : "" };
  }
  const examText = (o) => [o.y ? `${o.y}년` : "", o.g ? `고${o.g}` : "", o.m ? `${o.m}월` : ""].filter(Boolean).join(" ") + (o.y || o.m ? " 학평" : "");
  function mockPick(ri, val) {
    const o = parseExam(val), ny = new Date().getFullYear();
    const sel = (k, list, cur, lab, ph) => `<select class="i sm" data-mk="${ri}.${k}" aria-label="${ph}"><option value="">${ph}</option>${list.map((v) => `<option value="${v}" ${v === cur ? "selected" : ""}>${lab(v)}</option>`).join("")}</select>`;
    return `<div class="mpk">${sel("y", Array.from({ length: ny + 2 - 2010 }, (_, k) => ny + 1 - k), o.y, (v) => v + "년", "연도")}${sel("m", [3, 4, 5, 6, 7, 9, 10, 11, 12, 1, 2, 8], o.m, (v) => v + "월", "월")}${sel("g", [1, 2, 3], o.g, (v) => "고" + v, "학년")}</div>`;
  }

  // ── 편집 UI ──
  const rowsHave = (t) => !!t && arr(t.rows).some((r) => r.some((v) => String(v).trim()));
  function html(sc) {
    const add = DEFS.filter((d) => d.optional && !sc["_show_" + d.key] && !rowsHave(sc[d.key])).map((d) => `<button type="button" class="btn sm" data-sa="show" data-k="${d.key}">+ ${esc(d.title)} 칸 추가</button>`).join("");
    return (add ? `<div class="bar">${add}</div>` : "") + DEFS.filter((d) => !d.optional || sc["_show_" + d.key] || rowsHave(sc[d.key])).map((d) => {
      const t = sc[d.key] || (sc[d.key] = empty(d));
      if (!t.rows.length) t.rows.push(t.cols.map(() => "")); // 입력할 줄이 하나도 없으면 빈 줄 하나
      const isMock = d.key === "mock";
      const head = t.cols.map((c, i) => `<th>${i < d.info ? esc(isMock && MOCK_LAB[i] && /^(구분|일자)$/.test(c) ? MOCK_LAB[i] : c) : `<div class="sch"><input class="i sm" data-sch="${d.key}.${i}" value="${esc(c)}" aria-label="과목 이름"><button type="button" class="ib" data-sa="delcol" data-k="${d.key}" data-i="${i}" aria-label="과목 빼기">✕</button></div>`}</th>`).join("");
      const rows = t.rows.map((r, ri) => `<tr>${t.cols.map((_, ci) => `<td>${isMock && ci === 0 ? mockPick(ri, r[0]) : ""}<input class="i sm" data-sc="${d.key}.${ri}.${ci}" value="${esc(r[ci] ?? "")}" placeholder="${esc(ri === 0 ? (d.ph[ci] ?? d.ph[d.ph.length - 1]) : "")}"></td>`).join("")}<td><button type="button" class="ib" data-sa="delrow" data-k="${d.key}" data-i="${ri}" aria-label="줄 빼기">✕</button></td></tr>`).join("");
      return `<fieldset class="scf"><legend>${esc(d.title)}</legend>
        <div class="tw"><table class="sct${isMock ? " mock" : ""}"><thead><tr>${head}<th></th></tr></thead><tbody>${rows}</tbody></table></div>
        <div class="bar"><button type="button" class="btn sm" data-sa="addrow" data-k="${d.key}">+ 줄 추가</button><button type="button" class="btn sm" data-sa="addcol" data-k="${d.key}">+ 과목 추가</button>
        <span class="note" style="margin-top:8px">${d.avg ? "평균은 자동으로 계산됩니다." : "점수와 등급을 함께 적어도 됩니다. 예: 26 (7등급)"}</span></div>
        <label class="f" style="font-size:13px">표 아래 메모</label><input class="i sm" data-scn="${d.key}" value="${esc(t.note || "")}" placeholder="예: 7월 수학은 고1 6월 문제입니다.">
      </fieldset>`;
    }).join("");
  }
  function bind(box, sc) {
    const redraw = () => { box.innerHTML = html(sc); };
    box.oninput = (e) => {
      const t = e.target;
      if (t.dataset.sc) { const [k, r, c] = t.dataset.sc.split("."); sc[k].rows[+r][+c] = t.value; }
      else if (t.dataset.sch) { const [k, i] = t.dataset.sch.split("."); sc[k].cols[+i] = t.value; }
      else if (t.dataset.scn) sc[t.dataset.scn].note = t.value;
    };
    box.onchange = (e) => {
      const t = e.target;
      if (!t.dataset.mk) return;
      const [ri, k] = t.dataset.mk.split("."), row = sc.mock.rows[+ri];
      const o = parseExam(row[0]);
      o[k] = t.value === "" ? "" : +t.value;
      // 연도·월·학년 말고 다른 말(예: "수능", "고1 문제")이 있으면 지우지 않고 그대로 둔다
      const rest = String(row[0] || "").replace(/20\d{2}년?|\d{2}년|\d{1,2}월|고\s*[123]|학평/g, "").replace(/\s+/g, " ").trim();
      const base = /수능|모의|평가/.test(rest) ? examText(o).replace(/ 학평$/, "") : examText(o);
      row[0] = (base + (rest ? " " + rest : "")).trim();
      const inp = box.querySelector(`[data-sc="mock.${ri}.0"]`); if (inp) inp.value = row[0];
    };
    box.onclick = (e) => {
      const b = e.target.closest("[data-sa]");
      if (!b) return;
      const k = b.dataset.k, i = +b.dataset.i, d = DEFS.find((x) => x.key === k), t = sc[k] || (sc[k] = empty(d));
      if (b.dataset.sa === "show") { sc["_show_" + k] = true; if (!sc[k]) sc[k] = empty(d); }
      else if (b.dataset.sa === "addrow") t.rows.push(t.cols.map(() => ""));
      else if (b.dataset.sa === "delrow") { t.rows.splice(i, 1); if (!t.rows.length) t.rows.push(t.cols.map(() => "")); }
      else if (b.dataset.sa === "addcol") { t.cols.push("새 과목"); t.rows.forEach((r) => r.push("")); }
      else if (b.dataset.sa === "delcol") { if (i < d.info) return; t.cols.splice(i, 1); t.rows.forEach((r) => r.splice(i, 1)); }
      redraw();
    };
    redraw();
  }

  window.SRS = { DEFS, blank, fromReport, clean, hasData, toReport, mergeIntoReport, html, bind };
})();
