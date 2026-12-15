#!/usr/bin/env python3
"""Commit Log 연동 스크립트.

동작
1. content/commits/*.md 의 front matter 에서 글 번호(number)를 모은다.
2. hugo.toml [params.commitLog] repos 에 적힌 저장소들의 최근 커밋을 훑는다.
3. 커밋 메시지에 "#번호" 가 있고 그 번호의 글이 있으면, 커밋 상세(바뀐 파일 등)를 가져와
   data/commits.json 에 글 번호별로 저장한다.  → Hugo 가 각 글 아래에 커밋 목록을 그린다.

번호 인식 규칙
- "#12 로그인 구현", "로그인 구현 #12", "fix: 오타 #3 #4" 처럼 '#숫자' 를 인식한다.
- "(#34)" 처럼 괄호 안에 있는 번호는 GitHub PR 번호(스쿼시 merge)로 보고 무시한다.

- 표준 라이브러리만 사용 (Python 3.11+, Mac / Windows / Linux 동일)
- 환경 변수 GITHUB_TOKEN 이 있으면 사용 (없어도 공개 저장소는 동작, 단 시간당 60회 제한)
- 실패하면 기존 data/commits.json 을 그대로 두고 종료 코드 0 으로 끝난다 (배포를 막지 않기 위해)

실행:  python scripts/sync_commits.py
"""
from __future__ import annotations

import json
import os
import re
import sys
import tomllib
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "hugo.toml"
POSTS = ROOT / "content" / "commits"
OUT = ROOT / "data" / "commits.json"
API = "https://api.github.com"
MAX_FILES = 30  # 커밋 하나에 보여줄 최대 파일 수

# '#숫자' (앞이 글자/숫자/&/( 가 아니고, 뒤가 숫자/글자가 아닐 때)
REF = re.compile(r"(?<![0-9A-Za-z_&(/])#(\d+)(?![0-9A-Za-z_)])")


def load_settings() -> dict:
    with CONFIG.open("rb") as f:
        cfg = tomllib.load(f)
    s = cfg.get("params", {}).get("commitLog", {})
    return {
        "repos": [r for r in s.get("repos", []) if r],
        "scan": int(s.get("scanPerRepo", 300)),
        "skip_merges": bool(s.get("skipMerges", True)),
        "tz": s.get("timezone", "Asia/Seoul"),
    }


def post_numbers() -> set[int]:
    """content/commits/ 글들의 number 값을 모은다."""
    nums: set[int] = set()
    for md in POSTS.rglob("*.md"):
        if md.name == "_index.md":
            continue
        text = md.read_text(encoding="utf-8")
        fm = re.match(r"^---\s*\n(.*?)\n---", text, re.S)
        if not fm:
            continue
        m = re.search(r"^number:\s*[\"']?(\d+)", fm.group(1), re.M)
        if m:
            nums.add(int(m.group(1)))
    return nums


def find_refs(message: str) -> list[int]:
    return sorted({int(n) for n in REF.findall(message)})


def get_tz(name: str):
    try:
        from zoneinfo import ZoneInfo  # Windows 는 tzdata 패키지가 없으면 실패할 수 있다

        return ZoneInfo(name)
    except Exception:
        return timezone(timedelta(hours=9)) if name == "Asia/Seoul" else timezone.utc


def api_get(path: str, token: str | None):
    req = urllib.request.Request(API + path)
    req.add_header("Accept", "application/vnd.github+json")
    req.add_header("X-GitHub-Api-Version", "2022-11-28")
    req.add_header("User-Agent", "hugo-commit-log-sync")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


def list_commits(repo: str, limit: int, token: str | None) -> list[dict]:
    out: list[dict] = []
    page = 1
    while len(out) < limit:
        batch = api_get(f"/repos/{repo}/commits?per_page=100&page={page}", token)
        if not batch:
            break
        out.extend(batch)
        if len(batch) < 100:
            break
        page += 1
    return out[:limit]


def commit_detail(repo: str, sha: str, refs: list[int], token: str | None, tz) -> dict:
    d = api_get(f"/repos/{repo}/commits/{sha}", token)
    c = d["commit"]
    message = c.get("message", "").strip()
    title, _, body = message.partition("\n")
    when = datetime.fromisoformat(c["author"]["date"].replace("Z", "+00:00")).astimezone(tz)
    files = d.get("files", []) or []
    return {
        "repo": repo,
        "repo_name": repo.split("/", 1)[-1],
        "sha": sha,
        "url": d.get("html_url", f"https://github.com/{repo}/commit/{sha}"),
        "title": title.strip(),
        "body": body.strip(),
        "author": c["author"].get("name", ""),
        "date": when.isoformat(),
        "refs": refs,
        "additions": d.get("stats", {}).get("additions", 0),
        "deletions": d.get("stats", {}).get("deletions", 0),
        "files": [
            {
                "filename": f["filename"],
                "status": f.get("status", ""),
                "additions": f.get("additions", 0),
                "deletions": f.get("deletions", 0),
            }
            for f in files[:MAX_FILES]
        ],
        "files_truncated": max(len(files) - MAX_FILES, 0),
    }


def main() -> int:
    settings = load_settings()
    numbers = post_numbers()
    if not settings["repos"]:
        print("[commit-log] hugo.toml 의 [params.commitLog] repos 가 비어 있어 건너뜁니다.")
        return 0
    if not numbers:
        print("[commit-log] content/commits/ 에 number 가 있는 글이 없어 건너뜁니다.")
        return 0

    token = os.environ.get("GITHUB_TOKEN") or None
    tz = get_tz(settings["tz"])
    posts: dict[str, list[dict]] = {}
    unknown: dict[int, int] = {}
    try:
        for repo in settings["repos"]:
            linked = 0
            for item in list_commits(repo, settings["scan"], token):
                if settings["skip_merges"] and len(item.get("parents", [])) > 1:
                    continue
                refs = find_refs(item["commit"].get("message", ""))
                hit = [n for n in refs if n in numbers]
                for n in refs:
                    if n not in numbers:
                        unknown[n] = unknown.get(n, 0) + 1
                if not hit:
                    continue
                detail = commit_detail(repo, item["sha"], hit, token, tz)
                for n in hit:
                    posts.setdefault(str(n), []).append(detail)
                linked += 1
            print(f"[commit-log] {repo}: 연결된 커밋 {linked}개")
    except (urllib.error.URLError, KeyError, ValueError) as e:
        print(f"[commit-log] 가져오기 실패, 기존 데이터를 유지합니다: {e}", file=sys.stderr)
        return 0

    for lst in posts.values():
        lst.sort(key=lambda x: x["date"], reverse=True)
    if unknown:
        print("[commit-log] 글이 없는 번호(무시됨): " + ", ".join(f"#{n}" for n in sorted(unknown)))

    data = {
        "generated_at": datetime.now(tz).isoformat(timespec="seconds"),
        "repos": settings["repos"],
        "posts": dict(sorted(posts.items(), key=lambda kv: int(kv[0]))),
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    total = sum(len(v) for v in posts.values())
    print(f"[commit-log] 글 {len(posts)}개에 커밋 {total}건 연결 → {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
