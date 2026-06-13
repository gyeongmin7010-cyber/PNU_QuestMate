# PNU QuestMate - Netlify 배포형 프로토타입

부산대 공개 페이지의 식단, 좌석현황, 공지사항, 학사일정을 Netlify Functions로 불러와 앱 화면에 표시하는 팀프로젝트 결과물입니다.

## 폴더 구조

```txt
PNU_QuestMate_Netlify/
├─ index.html
├─ package.json
├─ netlify.toml
└─ netlify/
   └─ functions/
      └─ pnu-data.js
```

## 핵심 기능

- `/.netlify/functions/pnu-data` 서버리스 함수가 부산대 공개 페이지를 가져옴
- 식단, 좌석현황, 공지사항, 학사일정을 JSON으로 변환
- 프론트 화면에서 실시간 새로고침
- 받아온 데이터를 바탕으로 오늘의 캠퍼스 퀘스트 생성
- 효원 스탬프북 인터랙션 제공

## 배포 방법 A: GitHub + Netlify 권장

1. 이 폴더 전체를 GitHub 새 저장소에 업로드
2. Netlify 접속
3. `Add new site` → `Import an existing project`
4. GitHub 저장소 선택
5. Build command는 비워둬도 됨
6. Publish directory: `.`
7. Deploy

`netlify.toml`에 함수 경로가 들어 있어 Netlify가 `netlify/functions/pnu-data.js`를 감지합니다.

## 배포 방법 B: Netlify CLI

```bash
npm install -g netlify-cli
netlify login
cd PNU_QuestMate_Netlify
netlify init
netlify deploy --prod
```

## 로컬 테스트

```bash
npm install -g netlify-cli
cd PNU_QuestMate_Netlify
netlify dev
```

브라우저에서 `http://localhost:8888` 접속 후 `실시간 데이터 새로고침` 버튼을 누릅니다.

## 발표 때 강조할 점

- 부산대 앱과 달리 단순 조회가 아니라 데이터를 조합해 퀘스트를 생성한다.
- 개인정보를 받지 않고 공개 데이터만 사용한다.
- Netlify Functions를 사용해 브라우저 CORS 문제를 피하고 서버 측에서 데이터를 가져온다.
- 시연 중 새로고침 버튼을 눌러 업데이트 시각과 카드 내용이 바뀌는 것을 보여준다.

## 주의

부산대 공개 페이지의 HTML 구조가 바뀌면 파싱 규칙을 수정해야 할 수 있습니다. 이 점은 프로토타입 한계로 발표하면 됩니다.
