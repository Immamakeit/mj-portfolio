# 정민지 포트폴리오

회계 · 인사 · 급여 · 경영지원 4년 6개월, 정민지의 개인 포트폴리오 사이트입니다.

**사이트:** https://jungminji-at-work.netlify.app

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/Immamakeit/mj-portfolio)

## 구성

- `index.html` — 페이지 전체 (9개 섹션)
- `styles.css` — 장부 용지 컨셉 스타일, 반응형, `prefers-reduced-motion` 대응
- `main.js` — 스크롤 등장 효과, 대차 검산표 애니메이션, 경력 원장 펼침, 역량 탭, 입사~퇴사 인사 흐름, 실무 도구 5종(연차·연장근로수당·분개·부가세·자금 흐름), 증빙 서류철(책장/펼침 보기)과 뷰어
- `assets/` — 사진
- `assets/docs/` — 증빙 서류(경력증명서, 자격증, 졸업증명서, 경력기술서) 이미지. 생년월일, 연락처, 주소, 주민등록번호, 자격번호, 문서·발급번호, 검증코드는 가린 뒤 이미지로 다시 만들었습니다. 원본 PDF는 저장소에 넣지 않습니다.
- `netlify.toml` — 빌드 없이 루트를 그대로 배포, 보안·캐시 헤더

빌드 단계가 없는 정적 사이트입니다. 프레임워크와 패키지 설치가 필요 없습니다.

## 로컬에서 보기

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Netlify 배포

1. 위의 **Deploy to Netlify** 버튼을 누르거나, Netlify에서 *Add new site → Import an existing project → GitHub* 로 이 저장소를 고릅니다.
2. Build command는 비워 두고 Publish directory는 `.` 그대로 둡니다 (`netlify.toml`에 이미 설정됨).
3. 배포 후 *Site configuration → Change site name* 에서 주소를 바꿀 수 있습니다.

이후 `main` 브랜치에 push하면 자동으로 다시 배포됩니다.

## 내용 수정

증빙 서류 목록과 설명은 `main.js`의 `DOCS` 배열에 있습니다.

경력, 자격, 문구는 모두 `index.html`에 있습니다. 근무 개월 수를 바꾸면 경력 원장의 막대 길이(`--w`)와 상단 검산표의 `data-count` 값도 함께 맞춰 주세요.
