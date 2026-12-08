# 리뉴젠 학생 로드맵

학생별 진로·학습 자료와 리포트(강점·보완점, 슬라이드형 진학 로드맵, 보완 실행 계획, 확인이 필요한 부분)를 모아 보고 학생·학부모에게 공유하는 교직원용 웹앱입니다. (AI 분석 기능은 뺌 — 리포트는 따로 만들어 넣음)

- 선생님 화면: `index.html` — 누구나 회원가입 → 관리자가 "사용자 관리"에서 승인해야 사용 (계정 단위 승인)
- 학부모 공유 화면: `share.html?t=…` — 리포트마다 만드는 공유 링크(로그인 없음, 언제든 끄기·바꾸기 가능)

## 구성
- Supabase 프로젝트: `student-roadmap` (lsyumarmsbsgshhyfhrb, 서울, imkorea.mission 무료 조직)
- 데이터: `public.sr_students` (RLS: `sr_can_access()` = 승인된 계정만)
- 가입·승인: `public.sr_members` (user_id, status pending/approved/rejected, is_admin). 관리자: yhkun77@gmail.com
- 공유: `public.sr_get_shared(token)` — 공유가 켜진 리포트만, 내부용 `checks` 제외
- 로그인: 이메일·비밀번호. Supabase Auth에서 가입 허용 + 이메일 확인 끔 (승인이 관문)
- 호스팅: GitHub Pages (정적 파일, 빌드 없음)

학생 개인정보는 이 저장소에 올리지 않습니다. 모든 학생 데이터는 Supabase에만 저장됩니다.
