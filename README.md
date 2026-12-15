# DaeyoonHong.github.io

Hugo + GitHub Pages 로 만든 개인 블로그. 주소: https://daeyoonhong.github.io

- **Blog**: 개발하면서 느낀 감상 (카드, 태그 필터)
- **Wiki**: 개발 지식 정리 (카드, 태그 필터)
- **Commit Log**: 사이드 프로젝트 작업 기록. 커밋 메시지의 `#번호` 로 여러 저장소의 커밋이 자동 연결
- **Resume**: 좌상단 프로필의 Resume 버튼
- 상단 중앙 전체 검색 ( `/` 키), 다크/라이트 모드 전환

## 처음 한 번: 설치

Mac 과 Windows 모두 같은 방법으로 작업한다. 필요한 것은 Git, Hugo, Python(Commit Log 를 로컬에서 볼 때만) 세 가지다.

| | Mac | Windows (PowerShell) |
|---|---|---|
| Git | `brew install git` | `winget install Git.Git` |
| Hugo | `brew install hugo` | `winget install Hugo.Hugo.Extended` |
| Python 3.11+ | `brew install python` | `winget install Python.Python.3.12` |

`hugo version` 이 **0.158.0 이상**이면 된다. (배포는 0.172.1 사용)

## 저장소 받기

```bash
git clone https://github.com/DaeyoonHong/DaeyoonHong.github.io.git
cd DaeyoonHong.github.io
```

테마를 저장소 안(`layouts/`, `assets/`)에 직접 넣어 두어서 submodule 이 없다. clone 만 하면 끝.

## 로컬에서 보기

```bash
hugo server -D      # -D: draft 글도 보기
```

브라우저에서 http://localhost:1313 접속. 파일을 저장하면 바로 반영된다.

Commit Log 를 로컬에서도 보고 싶으면 (선택):

```bash
python scripts/sync_commits.py   # Mac 은 python3
```

> 이 명령이 만든 `data/commits.json` 변경은 커밋하지 않아도 된다. 배포할 때 GitHub Actions 가 다시 만든다.

## 글 쓰기

```bash
hugo new content blog/my-first-post.md     # Blog
hugo new content wiki/docker-basics.md     # Wiki
hugo new content commits/todo-app-mvp.md   # Commit Log (번호 자동 지정)
```

- 파일 이름은 **영문 소문자 + 하이픈**만 쓴다.
- 만들어진 파일의 `draft: true` 를 `false` 로 바꿔야 사이트에 보인다.
- 태그는 front matter 의 `tags: ["git", "회고"]` 로 단다.
- 자세한 규칙은 [AGENTS.md](AGENTS.md) 참고 (AI 에게 글을 맡길 때도 이 파일을 따른다).

## 배포

```bash
git add .
git commit -m "post: 첫 글"
git push
```

`main` 에 push 하면 GitHub Actions(`.github/workflows/deploy.yml`)가 빌드해서 1~2분 뒤 사이트에 반영된다.
진행 상황은 저장소의 **Actions** 탭에서 볼 수 있다. 매일 새벽 6시경에도 자동 실행되어 Commit Log 가 갱신된다.

### 처음 한 번만: Pages 설정

저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 선택.

## Commit Log: Git 연동

**사용 흐름**

1. 작업 기록 글을 만든다: `hugo new content commits/todo-app-mvp.md` → `number: 3` 처럼 다음 번호가 자동으로 들어간다.
2. 사이드 프로젝트 저장소에서 커밋할 때 메시지에 그 번호를 넣는다.
   ```bash
   git commit -m "#3 로그인 화면 구현"
   git commit -m "API 에러 처리 #3 #4"   # 여러 글에 동시에 연결 가능
   ```
3. 블로그가 다시 배포되면(블로그에 push 하거나, 매일 새벽 자동 실행) 커밋이 `#3` 글 아래에 붙는다.
   바로 반영하고 싶으면 블로그 저장소 **Actions → Deploy blog → Run workflow**.

**연동할 저장소 등록** (`hugo.toml`)

```toml
[params.commitLog]
  repos = ["DaeyoonHong/todo-app", "some-org/team-project"]
  scanPerRepo = 300   # 저장소마다 최근 몇 개 커밋까지 확인할지
```

- 블로그 저장소가 아니라 **내가 개발하는 프로젝트 저장소**를 적는다. 다른 사람 저장소(참여 중인 팀 프로젝트)도 된다.
- 괄호 안 번호 `(#34)` 는 GitHub PR 번호로 보고 무시한다. 대신 GitHub 는 커밋의 `#3` 을 그 저장소의 이슈 3번 링크로도 보여 준다(블로그 연동에는 영향 없음).
- **공개 저장소**는 추가 설정 없이 동작한다.
- **비공개 저장소**도 연동하려면 토큰이 필요하다.
  1. GitHub → Settings → Developer settings → Fine-grained tokens 에서 해당 저장소의 **Contents: Read-only** 권한 토큰 생성
  2. 블로그 저장소 Settings → Secrets and variables → Actions 에 `COMMIT_LOG_TOKEN` 이름으로 등록
  3. 주의: 연결된 커밋의 메시지와 파일 이름이 블로그에 공개된다.

## 자주 바꾸는 곳

| 바꾸고 싶은 것 | 파일 |
|---|---|
| 블로그 제목, 프로필 사진, 탭 이름 | `hugo.toml` |
| 페이지별 색상 | `assets/css/main.css` 상단 "페이지별 색상" |
| Resume 내용 | `content/resume.md` |
| 페이지 소개 문구 | `content/blog/_index.md`, `content/wiki/_index.md`, `content/commits/_index.md` |

## 폴더 구조

```
├── hugo.toml                 사이트 설정
├── content/
│   ├── blog/                 Blog 글
│   ├── wiki/                 Wiki 글
│   ├── commits/              Commit Log 작업 기록 (number 로 커밋과 연결)
│   └── resume.md             Resume
├── data/commits.json         연결된 커밋 데이터 (자동 생성, 직접 수정 X)
├── layouts/                  HTML 템플릿 (테마)
├── assets/css, assets/js     스타일, 검색·태그 필터·다크모드 스크립트
├── archetypes/               hugo new 로 만들 때 쓰는 글 템플릿
├── scripts/sync_commits.py   커밋 메시지의 #번호를 찾아 글과 연결하는 스크립트
├── .github/workflows/        자동 배포
└── AGENTS.md                 AI 작업 규칙
```
