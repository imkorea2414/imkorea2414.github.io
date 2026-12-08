// 성적 입력 칸 (고졸 검정고시 · 모의고사 · 월말평가) — 표 입력, 줄·과목 추가, 리포트 표/추이 그래프 자동 생성
(function () {
  const { esc } = window.SR;
  const arr = (v) => (Array.isArray(v) ? v : []);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // key, 제목, 리포트 표 제목, 앞쪽 정보 칸 수(구분·일자 등), 기본 열, 예시(placeholder), 평균 계산 여부
  const DEFS = [
    { key: "gedm", title: "중졸 검정고시", rtitle: "중졸 검정고시 점수표", info: 2, cols: ["구분", "일자", "국어", "수학", "영어", "사회", "과학", "선택"], ph: ["4월 실전 (중졸)", "26.04.04", "80"], avg: true, best: true, optional: true },
    { key: "ged", title: "고졸 검정고시", rtitle: "고졸 검정고시 점수표", info: 2, cols: ["구분", "일자", "국어", "수학", "영어", "사회", "과학", "도덕", "한국사"], ph: ["4월 실전 (고졸)", "26.04.04", "84"], avg: true, best: true },
    { key: "mock", title: "모의고사 (전국연합 학력평가)", rtitle: "전국연합 학력평가", info: 2, cols: ["구분", "일자", "국어", "수학", "영어", "사회", "과학", "한국사"], ph: ["9월 모의고사 (고2)", "2026.09", "26 (7등급)"], avg: false },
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
      const cols = t.cols.slice();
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

  // ── 편집 UI ──
  const rowsHave = (t) => !!t && arr(t.rows).some((r) => r.some((v) => String(v).trim()));
  function html(sc) {
    const add = DEFS.filter((d) => d.optional && !sc["_show_" + d.key] && !rowsHave(sc[d.key])).map((d) => `<button type="button" class="btn sm" data-sa="show" data-k="${d.key}">+ ${esc(d.title)} 칸 추가</button>`).join("");
    return (add ? `<div class="bar">${add}</div>` : "") + DEFS.filter((d) => !d.optional || sc["_show_" + d.key] || rowsHave(sc[d.key])).map((d) => {
      const t = sc[d.key] || (sc[d.key] = empty(d));
      const head = t.cols.map((c, i) => `<th>${i < d.info ? esc(c) : `<div class="sch"><input class="i sm" data-sch="${d.key}.${i}" value="${esc(c)}" aria-label="과목 이름"><button type="button" class="ib" data-sa="delcol" data-k="${d.key}" data-i="${i}" aria-label="과목 빼기">✕</button></div>`}</th>`).join("");
      const rows = t.rows.map((r, ri) => `<tr>${t.cols.map((_, ci) => `<td><input class="i sm" data-sc="${d.key}.${ri}.${ci}" value="${esc(r[ci] ?? "")}" placeholder="${esc(ri === 0 ? (d.ph[ci] ?? d.ph[d.ph.length - 1]) : "")}"></td>`).join("")}<td><button type="button" class="ib" data-sa="delrow" data-k="${d.key}" data-i="${ri}" aria-label="줄 빼기">✕</button></td></tr>`).join("");
      return `<fieldset class="scf"><legend>${esc(d.title)}</legend>
        <div class="tw"><table class="sct"><thead><tr>${head}<th></th></tr></thead><tbody>${rows}</tbody></table></div>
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
