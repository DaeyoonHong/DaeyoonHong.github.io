---
title: "{{ replace .File.ContentBaseName "-" " " }}"
# 커밋 메시지에 "#번호" 를 넣으면 이 글에 연결된다. 번호는 자동으로 다음 번호가 들어간다 (겹치지 않게 주의).
number: {{ $n := 0 }}{{ range where site.RegularPages "Section" "commits" }}{{ with .Params.number }}{{ if gt (int .) $n }}{{ $n = int . }}{{ end }}{{ end }}{{ end }}{{ add $n 1 }}
date: {{ .Date }}
draft: false
description: ""        # 목록에 보일 한 줄 설명
repos: []              # 선택: 관련 저장소 표시용 (예: ["DaeyoonHong/my-app"])
---

## 목표

## 진행 메모
