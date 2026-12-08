# 리뉴젠 학생 로드맵

학생 자료(진학 목표, 진로 적성, 성적 기록, 계획 슬라이드 사진/PDF)를 넣으면 AI가
강점·보완점, 진학 로드맵, 보완 실행 계획, 확인이 필요한 부분을 정리해 주는 교직원용 웹앱입니다.

- 선생님 화면: `index.html` — 관리자가 만든 계정으로 로그인 + "사용자 관리"에 등록된 이메일만 사용
- 학부모 공유 화면: `share.html?t=…` — 리포트마다 만드는 공유 링크(로그인 없음, 언제든 끄기·바꾸기 가능)

## 구성
- Supabase 프로젝트: `student-roadmap` (lsyumarmsbsgshhyfhrb, 서울, imkorea.mission 무료 조직)
- 데이터: `public.sr_students` (RLS: `sr_can_access()` = 등록된 이메일만)
- 등록 목록: `public.sr_allowed` (email, is_admin). 인증된 이메일만 인정
- 공유: `public.sr_get_shared(token)` — 공유가 켜진 리포트만, 내부용 `checks` 제외
- 로그인: 이메일·비밀번호 (관리자가 Supabase Authentication → Users에서 계정 생성, 공개 가입 끔)
- AI 분석: Edge Function `sr-analyze` (`supabase/functions/sr-analyze`) — 이 프로젝트에 배포 + Secret `ANTHROPIC_API_KEY` 필요 (아직 배포 안 함)
- 호스팅: GitHub Pages (정적 파일, 빌드 없음)

학생 개인정보는 이 저장소에 올리지 않습니다. 모든 학생 데이터는 Supabase에만 저장됩니다.
