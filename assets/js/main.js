/* 블로그 동작: 다크모드 전환, 댓글, 태그 필터, 전체 검색, Commit Log 앵커 */
(function () {
  "use strict";

  /* ---------- 1. 다크 / 라이트 모드 ---------- */
  var root = document.documentElement;
  var toggle = document.getElementById("theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
      setGiscusTheme(next);
    });
  }

  /* 댓글(giscus) 테마를 사이트 테마에 맞춘다 */
  function setGiscusTheme(theme) {
    var frame = document.querySelector("iframe.giscus-frame");
    if (frame) frame.contentWindow.postMessage({ giscus: { setConfig: { theme: theme } } }, "https://giscus.app");
  }
  var comments = document.getElementById("comments");
  if (comments) {
    var g = document.createElement("script");
    g.src = "https://giscus.app/client.js";
    g.async = true;
    g.crossOrigin = "anonymous";
    var attrs = {
      "data-repo": comments.dataset.repo,
      "data-repo-id": comments.dataset.repoId,
      "data-category": comments.dataset.category,
      "data-category-id": comments.dataset.categoryId,
      "data-mapping": "pathname",
      "data-strict": "1",
      "data-reactions-enabled": "1",
      "data-emit-metadata": "0",
      "data-input-position": "top",
      "data-theme": root.getAttribute("data-theme") === "dark" ? "dark" : "light",
      "data-lang": "ko"
      // data-loading="lazy" 는 쓰지 않는다: 화면에 들어온 뒤에야 불러오기 시작해 늦게 뜬다
    };
    Object.keys(attrs).forEach(function (k) { g.setAttribute(k, attrs[k]); });
    comments.appendChild(g);
    // giscus 가 첫 메시지를 보내면 (= 댓글 창 준비 완료) 로딩 안내를 지운다
    window.addEventListener("message", function onGiscus(e) {
      if (e.origin !== "https://giscus.app" || !(e.data && e.data.giscus)) return;
      comments.classList.add("loaded");
      window.removeEventListener("message", onGiscus);
    });
  }

  /* ---------- 2. 태그 필터 (Blog / Wiki 는 태그, Commit Log 는 저장소) ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll(".tag-chip"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".card, .log-item"));
  var emptyMsg = document.querySelector(".filter-empty");

  function applyTag(tag, pushState) {
    var known = !tag || chips.some(function (c) { return c.dataset.tag === tag; });
    if (!known) tag = "";
    chips.forEach(function (c) { c.classList.toggle("active", c.dataset.tag === tag); });
    var shown = 0;
    cards.forEach(function (card) {
      var tags = (card.dataset.tags || "").split(",");
      var ok = !tag || tags.indexOf(tag) !== -1;
      card.hidden = !ok;
      if (ok) shown++;
    });
    if (emptyMsg) emptyMsg.hidden = shown !== 0;
    if (pushState) {
      var url = new URL(location.href);
      if (tag) url.searchParams.set("tag", tag); else url.searchParams.delete("tag");
      history.replaceState(null, "", url);
    }
  }

  if (chips.length) {
    chips.forEach(function (c) {
      c.addEventListener("click", function () { applyTag(c.dataset.tag, true); });
    });
    // 카드 안의 #태그를 눌러도 페이지 이동 없이 필터링
    document.querySelectorAll(".card .card-tag").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        applyTag(a.dataset.tag, true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
    var initial = new URLSearchParams(location.search).get("tag");
    if (initial) applyTag(initial.toLowerCase(), false);
  }

  /* ---------- 3. 전체 검색 ---------- */
  var box = document.getElementById("search");
  var input = document.getElementById("search-input");
  var results = document.getElementById("search-results");
  var LABEL = { blog: "Blog", wiki: "Wiki", commits: "Commit" };
  var index = null, loading = null, selected = -1, current = [];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function highlight(text, terms) {
    var out = esc(text);
    terms.forEach(function (t) {
      if (!t) return;
      var re = new RegExp("(" + esc(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi");
      out = out.replace(re, "<mark>$1</mark>");
    });
    return out;
  }
  function load() {
    if (index) return Promise.resolve(index);
    if (!loading) {
      loading = fetch(box.dataset.index)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          index = data.map(function (d) {
            d._title = (d.title || "").toLowerCase();
            d._tags = (d.tags || []).join(" ").toLowerCase();
            d._body = ((d.desc || "") + " " + (d.content || "")).toLowerCase();
            return d;
          });
          return index;
        })
        .catch(function () { index = []; return index; });
    }
    return loading;
  }
  function search(q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    var hits = [];
    index.forEach(function (d) {
      var score = 0;
      for (var i = 0; i < terms.length; i++) {
        var t = terms[i], s = 0;
        if (d._title.indexOf(t) !== -1) s += 10;
        if (d._tags.indexOf(t) !== -1) s += 6;
        if (d._body.indexOf(t) !== -1) s += 1;
        if (!s) return;           // 모든 단어가 들어 있어야 결과에 포함
        score += s;
      }
      hits.push({ d: d, score: score });
    });
    hits.sort(function (a, b) { return b.score - a.score || (b.d.date || "").localeCompare(a.d.date || ""); });
    return hits.slice(0, 12).map(function (h) { return h.d; });
  }
  function render(q) {
    var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    current = search(q);
    selected = -1;
    if (!q.trim()) { results.hidden = true; return; }
    if (!current.length) {
      results.innerHTML = '<div class="sr-empty">"' + esc(q) + '" 에 대한 결과가 없어요.</div>';
    } else {
      results.innerHTML = current.map(function (d, i) {
        return '<a class="sr-item" role="option" data-i="' + i + '" href="' + esc(d.url) + '">' +
          '<div class="sr-top"><span class="sr-badge ' + esc(d.section) + '">' + esc(LABEL[d.section] || d.section) + '</span>' +
          '<span class="sr-title">' + highlight(d.title, terms) + '</span></div>' +
          (d.desc ? '<div class="sr-desc">' + highlight(d.desc, terms) + '</div>' : "") +
          "</a>";
      }).join("");
    }
    results.hidden = false;
  }
  function move(delta) {
    var items = results.querySelectorAll(".sr-item");
    if (!items.length) return;
    selected = (selected + delta + items.length) % items.length;
    items.forEach(function (el, i) { el.classList.toggle("selected", i === selected); });
    items[selected].scrollIntoView({ block: "nearest" });
  }

  if (box && input && results) {
    var timer;
    input.addEventListener("focus", load);
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { load().then(function () { render(input.value); }); }, 120);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") {
        var d = current[selected >= 0 ? selected : 0];
        if (d) { e.preventDefault(); location.href = d.url; }
      } else if (e.key === "Escape") { results.hidden = true; input.blur(); }
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) results.hidden = true; });
    // "/" 키로 검색창 바로 열기
    document.addEventListener("keydown", function (e) {
      var tag = (e.target.tagName || "").toLowerCase();
      if (e.key === "/" && tag !== "input" && tag !== "textarea" && !e.target.isContentEditable) {
        e.preventDefault(); input.focus();
      }
    });
  }

  /* ---------- 4. Commit Log: #c-xxxxxxx 로 들어오면 그 커밋을 펼친다 ---------- */
  function openHash() {
    if (!/^#c-[0-9a-f]{7}$/.test(location.hash)) return;
    var el = document.getElementById(location.hash.slice(1));
    if (el) {
      var det = el.querySelector("details");
      if (det) det.open = true;
      el.scrollIntoView({ block: "start" });
    }
  }
  openHash();
  window.addEventListener("hashchange", openHash);
})();
