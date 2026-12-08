// 학생 진로·학습 분석: 교직원만 호출 가능. Claude API로 리포트 JSON을 만든다.
// 필요한 Secret: ANTHROPIC_API_KEY (Supabase 대시보드 > Edge Functions > Secrets)
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MODEL = Deno.env.get("SR_MODEL") ?? "claude-sonnet-5-5";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SCHEMA = `{
 "name":"이름","age":18,"entered":"2026년 2월",
 "headline":"핵심 진단 한 문장",
 "tracks":[{"tag":"수시","title":"학생부교과 일반","sub":"검정고시 + 수능최저"}],
 "aptitude":{"summary":"","interest":"","ability":"","values":"","jobs":[""]} 또는 null,
 "faith":"신앙/선교 활동","life":"생활 훈련",
 "strengths":["점수·근거가 들어간 한 줄"],"needs":["점수·근거가 들어간 한 줄"],
 "analysis":[{"head":"굵게 보일 결론 한 문장","body":"근거 1~2문장"}],
 "tables":[{"title":"검정고시 점수표","note":"짧은 주석","columns":["구분","일자","국어"],"rows":[["4월 실전","26.04.04","84"]],"hl":[2]}],
 "trend":{"title":"월말평가 추이","labels":["5월","6월"],"series":[{"name":"국어","values":[49.5,null]}]} 또는 null,
 "plans":[{
   "title":"진학 계획 · 수시 (학생부교과 일반)",
   "desc":"계획 요약 1~2문장",
   "tags":[{"tag":"국내입시 (수시)","text":"학생부교과 일반 (검정고시 + 수능최저)"}],
   "note":"* 학과 미정",
   "startYear":2026,"endYear":2027,"ageStart":18,
   "segments":[{"label":"2월 입소","from":"2026-02","to":"2026-03"},{"label":"4-8월","from":"2026-04","to":"2026-08"}],
   "current":{"from":"2026-09","to":"2026-12"},
   "events":[{"at":"2026-04","label":"4월 고졸 검정고시","detail":"전과목"}],
   "subjects":["국어","수학","영어","과학","사회"],
   "blocks":[
     {"seg":0,"subject":"*","text":"검정고시 집중 (수학, 과학, 도덕)","level":"focus"},
     {"seg":1,"subject":"국어","text":"고A 국어","level":"a"},
     {"seg":4,"segTo":5,"subject":"국어","text":"고B 국어","level":"b"},
     {"seg":4,"segTo":5,"subject":"수학","text":"계획 없음","level":"gap"}
   ]
 }],
 "actions":[{"when":"12월 2주~1월","title":"수학 기초 재정비","items":["구체적 행동(과목·빈도·측정 방법)"]}],
 "checks":[{"title":"짧은 제목","body":"무엇이 맞지 않는지, 무엇을 확인해야 하는지"}],
 "sourceText":"첨부 파일에서 읽어낸 점수·계획을 표 형태 텍스트로 정리. 첨부가 없으면 빈 문자열"
}`;

function prompt(input: Record<string, string>, today: string) {
  const f = (k: string, label: string) => (input[k] ? `【${label}】\n${input[k]}\n` : "");
  return `너는 리뉴젠 아카데미(검정고시·대입을 준비하는 기숙형 대안교육 기관)의 진로·학습 컨설턴트다.
아래 학생 자료(텍스트와 첨부 파일)를 읽고, 담임과 학부모가 함께 보는 "학생 진로·학습 종합 자료"를 만든다.

규칙
1. 점수·날짜·과목은 자료에 있는 것만 쓴다. 없는 값은 지어내지 말고 "-"로 둔다. 평균·차이는 직접 다시 계산해 확인한다.
2. 자료끼리 맞지 않는 부분, 오해할 수 있는 표기, 약한 과목인데 계획에 없는 칸, 학년도 표기 오류는 checks에 구체적으로 적는다. checks는 교직원 내부용이다.
3. 한국 입시 일정: 고졸 검정고시는 매년 4월·8월, 수능은 11월이며 N년 11월 수능은 (N+1)학년도 수능이다. 오늘은 ${today}.
4. 문장은 짧고 쉬운 존댓말(~입니다). 학부모도 읽으므로 학생을 깎아내리지 말고 사실과 다음 행동 중심으로 쓴다.
5. plans(로드맵): 자료에 계획이 있으면 그 계획을 그대로 옮긴다. 목표(수시·편입 등)가 여러 개면 plan을 여러 개 만든다.
   - segments는 시간 순서의 학습 구간(월 단위 from/to, "YYYY-MM"). startYear 1월~endYear 12월 안에 있어야 한다.
   - events는 검정고시·수능·편입 같은 시험/이정표. detail에는 응시 과목.
   - current는 오늘이 속한 구간.
   - blocks: 각 구간(seg = segments 인덱스)마다 과목별 수업을 적는다. 한 구간 전체를 한 가지로 할 때는 subject를 "*"로 한 블록만 쓴다. 같은 수업이 여러 구간에 이어지면 segTo(마지막 구간 인덱스)로 한 블록으로 쓴다.
     level: "focus"(검정고시 집중 등 묶음), "base"(고졸·기초 과정), "a"(고A), "b"(고B 이상·심화), "gap"(계획 없음 — 약점 과목이 비어 있을 때만).
   - 자료에 계획이 없으면 목표에 맞춰 제안하고 desc에 "제안"이라고 밝힌다.
6. actions는 앞으로 4~8주 안에 할 수 있는 구체적 보완 행동이다.
7. tables에는 검정고시·모의고사(학평)·월말평가 등 점수 기록을 원본 그대로 정리한다. hl은 강조할 행 번호(0부터).
8. trend는 같은 시험이 여러 달 반복된 기록(예: 월말평가)이 있을 때만, 없는 값은 null.

출력: 아래 형식의 JSON 객체 하나만. 코드블록·설명 없이.
${SCHEMA}

학생 자료
${f("name", "이름")}${f("age", "나이")}${f("entered", "입소")}${f("goal", "진학 목표")}${f("career", "진로 적성")}${f("faith", "신앙/선교")}${f("life", "생활")}${f("records", "성적·학습 기록")}${f("plan", "현재 학습 계획")}${f("memo", "담임 메모·요청 사항")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST만 됩니다." }, 405);

  const auth = req.headers.get("Authorization") ?? "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: staff, error: staffErr } = await sb.rpc("is_staff");
  if (staffErr || staff !== true) return json({ error: "교직원(teacher·admin) 계정만 분석할 수 있습니다." }, 403);

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "ANTHROPIC_API_KEY가 아직 설정되지 않았습니다. Supabase > Edge Functions > Secrets에 추가해 주세요.", code: "no_key" }, 500);

  let body: { input?: Record<string, string>; files?: { type: string; data: string }[]; today?: string };
  try { body = await req.json(); } catch { return json({ error: "요청 형식이 잘못되었습니다." }, 400); }
  const input = body.input ?? {};
  const files = (body.files ?? []).slice(0, 10);

  const content: unknown[] = [];
  for (const f of files) {
    if (f.type === "application/pdf") {
      content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data } });
    } else if (/^image\/(png|jpeg|gif|webp)$/.test(f.type)) {
      content.push({ type: "image", source: { type: "base64", media_type: f.type, data: f.data } });
    }
  }
  content.push({ type: "text", text: prompt(input, body.today ?? new Date().toISOString().slice(0, 10)) });

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 16000, messages: [{ role: "user", content }] }),
  });
  if (!r.ok) {
    const t = await r.text();
    return json({ error: `Claude API 오류 (${r.status})`, detail: t.slice(0, 500) }, 502);
  }
  const out = await r.json();
  const text: string = (out.content ?? []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
  const s = text.indexOf("{"), e = text.lastIndexOf("}");
  try {
    const report = JSON.parse(text.slice(s, e + 1));
    return json({ report, usage: out.usage, model: MODEL });
  } catch {
    return json({ error: "AI 응답을 읽지 못했습니다. 다시 시도해 주세요.", detail: text.slice(0, 500) }, 502);
  }
});
