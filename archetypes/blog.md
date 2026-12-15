---
title: "{{ replace .File.ContentBaseName "-" " " | title }}"
date: {{ .Date }}
draft: true
description: ""        # 카드에 보일 한 줄 요약 (비우면 본문 앞부분 사용)
tags: []               # 예: ["회고", "kotlin"]
cover: ""              # 선택: 카드 이미지 경로 (예: "/images/cover.png")
---

