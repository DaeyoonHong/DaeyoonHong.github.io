---
title: "Git rebase vs merge"
date: 2026-12-15T11:00:00+09:00
draft: false
description: "두 브랜치를 합치는 두 가지 방법의 차이와 언제 무엇을 쓰는지"
tags: ["git"]
---

<!-- 예시 글입니다. 확인 후 지우거나 수정해 주세요. -->

## 요약

- **merge**: 두 브랜치의 이력을 그대로 두고 합치는 커밋을 하나 만든다.
- **rebase**: 내 커밋들을 대상 브랜치 끝으로 옮겨 이력을 한 줄로 만든다.

## 내용

```bash
# feature 브랜치를 main 위로 옮기기
git switch feature
git rebase main
```

이미 다른 사람과 공유한(push 한) 브랜치는 rebase 하지 않는다. 커밋 해시가 바뀌어 동료의 이력과 어긋나기 때문이다.

## 참고

- [Git Book - Rebasing](https://git-scm.com/book/en/v2/Git-Branching-Rebasing)
