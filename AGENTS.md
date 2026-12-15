# AI 작업 규칙

이 저장소는 Hugo 로 만든 개인 블로그다. AI(Claude 등)가 글을 쓰거나 사이트를 고칠 때 이 규칙을 따른다.

## 사이트 구조

| 페이지 | 폴더 | 용도 | 형식 |
|---|---|---|---|
| Blog | `content/blog/` | 개발하면서 느낀 감상 (소통용) | 카드 + 태그 |
| Wiki | `content/wiki/` | 개발 지식 정리 (기록용) | 카드 + 태그 |
| Commit Log | `content/commits/` | 사이드 프로젝트 작업 기록 + 연결된 커밋 | 글 목록, 태그 없음 |
| Resume | `content/resume.md` | 작성자 이력 요약 | 단일 페이지 |

- 카테고리는 없다. 분류는 **태그로만** 한다.
- 디자인은 미니멀하고 심플하게 유지한다 (그림자·그라데이션·장식 추가 금지, 포인트 색은 페이지별 1개).

## Git 연동 (Commit Log)

- Commit Log 글마다 고유한 `number` 가 있다.
- 사이드 프로젝트 저장소의 커밋 메시지에 `#번호` 를 넣으면 같은 번호의 글 아래에 그 커밋이 자동으로 붙는다.
  예: `git commit -m "#12 로그인 API 추가"`
- 괄호 안 번호 `(#34)` 는 GitHub PR 번호로 보고 무시한다.
- 연동할 저장소 목록: `hugo.toml` 의 `[params.commitLog] repos` (블로그 저장소가 아니라 개발 중인 프로젝트 저장소)
- `data/commits.json` 은 `scripts/sync_commits.py` 가 배포 때 자동으로 만든다. **직접 수정하지 않는다.**
- 새 작업 기록은 `hugo new content commits/<slug>.md` 로 만든다. 다음 번호가 자동으로 들어간다.
  **번호는 절대 겹치면 안 되고, 한 번 정한 번호는 바꾸지 않는다** (이미 커밋 메시지에 쓰였을 수 있으므로).
- Commit Log 글에는 `tags` 를 쓰지 않는다.

## 새 글 쓰기

1. 파일 경로: `content/blog/<slug>.md`, `content/wiki/<slug>.md`, `content/commits/<slug>.md`
   - 이미지가 있으면 폴더로 만든다: `content/wiki/<slug>/index.md` + 같은 폴더에 이미지
2. `<slug>` 규칙: **영문 소문자, 숫자, 하이픈(-)만**. 예: `docker-network-basics`
   (Mac/Windows 는 대소문자를 구분하지 않지만 배포 서버는 구분하므로)
3. front matter 는 아래 형식을 지킨다.

```yaml
---
title: "글 제목"
date: 2026-12-15T10:00:00+09:00   # 한국 시간
draft: true                       # 사람이 검토하기 전에는 true
description: "카드와 검색에 보일 한 줄 요약 (60자 안팎)"
tags: ["git", "회고"]
---
```

4. 태그 규칙
   - 소문자로 쓴다. 기술 이름은 영어(`docker`, `kotlin`), 그 밖에는 한국어(`회고`, `독서`) 가능.
   - **새 태그를 만들기 전에 기존 태그를 먼저 찾아 재사용한다.**
     `grep -rh "^tags:" content/` 로 확인.
   - 글 하나에 1~4개.
5. 본문은 `##` 부터 시작한다 (`#` 은 제목이 쓴다).
6. Wiki 글은 `## 요약 / ## 내용 / ## 참고` 구조를 권장한다.

## 작업 방식

- AI 는 `main` 에 직접 push 하지 않는다. **브랜치를 만들고 PR 을 연다.** 사람이 검토 후 merge 하면 자동 배포된다.
- 글을 새로 쓸 때는 `draft: true` 로 두고, 사람이 공개를 결정하면 `false` 로 바꾼다.
- 변경 후 `hugo --gc` 로 빌드 에러가 없는지 확인한다.
- 비밀번호, 토큰, 회사 내부 정보, 개인정보를 글에 넣지 않는다.

## 디자인 수정

- 페이지 색상: `assets/css/main.css` 의 "페이지별 색상" 부분
- 탭 이름/순서: `hugo.toml` 의 `[[params.tabs]]`
- 레이아웃: `layouts/` (Hugo 0.146+ 템플릿 구조)
- 검색 인덱스: `layouts/home.json` → `/index.json`
