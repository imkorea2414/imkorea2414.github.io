# 리뉴젠 학생 로드맵

학생 자료(진학 목표, 진로 적성, 성적 기록, 계획 슬라이드 사진/PDF)를 넣으면 AI가
강점·보완점, 진학 로드맵, 보완 실행 계획, 확인이 필요한 부분을 정리해 주는 교직원용 웹앱입니다.

- 선생님 화면: `index.html` — 관리자가 '사용자 관리'에 등록한 이메일만 사용 (Google 로그인). 리뉴젠 홈페이지 teacher·admin 계정은 등록 없이 사용
- 학부모 공유 화면: `share.html?t=…` — 리포트마다 만드는 공유 링크(로그인 없음, 언제든 끄기·바꾸기 가능)

## 구성
- 데이터: 리뉴젠 Supabase `public.sr_students` (RLS: `sr_can_access()` = 홈페이지 교직원 또는 등록된 이메일)
- 등록 목록: `public.sr_allowed` (email, is_admin). 인증된 이메일만 인정. 홈페이지 `profiles.role`은 바꾸지 않음
- 공유: `public.sr_get_shared(token)` — 공유가 켜진 리포트만, 내부용 `checks` 제외
- AI 분석: Edge Function `sr-analyze` (`supabase/functions/sr-analyze`) → Claude API
  - Supabase > Edge Functions > Secrets 에 `ANTHROPIC_API_KEY` 필요
  - 모델 변경: Secret `SR_MODEL` (기본 `claude-sonnet-5-5`)
- 호스팅: GitHub Pages (정적 파일, 빌드 없음)

학생 개인정보는 이 저장소에 올리지 않습니다. 모든 학생 데이터는 Supabase에만 저장됩니다.
