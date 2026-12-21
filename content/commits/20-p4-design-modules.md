---
title: "P4 설계: 모듈 구조와 모듈별 기능·인터페이스"
number: 20
date: 2026-12-21T21:16:00+09:00
draft: false
description: "BLDC: P4 design.md 모듈 구조와 모듈별 기능·인터페이스 초안"
repos: ["DaeyoonHong/BLDC"]
---

## 목표

- P4 `design.md`의 모듈 구조(1.1절)와 모듈별 기능·인터페이스(2·3절) 초안 작성

## 진행 메모

- 소프트웨어 모듈을 ASW 7개(core, state, motion, loop, modulation, transform, math), BSW 7개(driver, hal_pwm, hal_time, thread, watchdog, cdev, stats), host 3개로 나눔
- AUTOSAR 계층 형식의 모듈 아키텍처 그림(SVG)과 의존 규칙, 실행 문맥 정리
- 좌표 변환 4종(Clarke, Park, 역Clarke, 역Park)은 transform에 모으고, modulation은 변조 방식별 차이만 맡김
- 기존 핀 배정·갱신 방식·duty 단위는 BSW hal_pwm 절 아래로 이동

## 남은 것

- 1.2절 HAL ops 시그니처
- 모듈별로 정할 것: Q 포맷 표(math), 주기 유지·동시 접근 보호(thread), 감시 방식(watchdog), ioctl 명령·단위(cdev), 99.9 % 통계 방법(stats)
