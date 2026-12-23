// Both versions: theme switch, the current page in the rail (version 2) or header (version 1),
// copy buttons, award notes, the project filter, the switch to the other version that keeps
// the page you are on, and a reload that keeps your place.
(function () {
  var root = document.documentElement;
  var system = window.matchMedia("(prefers-color-scheme: dark)");
  var theme = document.getElementById("theme");
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}

  function themeLabel() {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    theme.setAttribute("aria-label", "Switch to " + next + " theme");
    theme.dataset.label = next === "dark" ? "Dark mode" : "Light mode";
    if (!theme.closest(".rail")) theme.title = "Switch to " + next + " theme";
  }
  theme.addEventListener("click", function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    root.classList.add("switching");
    root.dataset.theme = next;
    saved = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    themeLabel();
    setTimeout(function () { root.classList.remove("switching"); }, 400);
  });
  system.addEventListener("change", function () {
    if (saved !== "light" && saved !== "dark") {
      root.dataset.theme = system.matches ? "dark" : "light";
      themeLabel();
    }
  });
  themeLabel();

  // Pages
  // Any section.view is a page: the four main ones and a detail page per project and
  // experience. A detail page lights up its parent in the rail (Projects or Resume).
  var links = document.querySelectorAll(".rail a[href^='#'], .top nav a[href^='#']");
  var other = document.querySelector(".switch");
  // The head script picks the page before anything is drawn (no glimpse of Home on a
  // reload of another page); this keeps that choice in step as you move around.
  var boot = document.getElementById("boot-page");
  if (!boot) { boot = document.createElement("style"); boot.id = "boot-page"; document.head.appendChild(boot); }
  // A reload keeps your place: the position is saved as the page goes away and put back
  // when it comes back. Moving to another page still starts at its top.
  function spot() { return "scroll:" + location.pathname + location.hash; }
  var entry = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
  var restoreY = null;
  if (entry && entry.type === "reload") {
    try { var savedY = sessionStorage.getItem(spot()); if (savedY !== null) restoreY = +savedY; } catch (e) {}
  }
  function keep() { try { sessionStorage.setItem(spot(), String(Math.round(window.scrollY))); } catch (e) {} }
  window.addEventListener("pagehide", keep);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") keep(); });
  var first = true;
  // How many steps into the site this history entry is. It lives in the entry itself, so
  // the browser's own back and forward buttons keep it right; 0 means you arrived here
  // from outside, so Back goes to the parent page instead of leaving the site.
  var depth = history.state && typeof history.state.depth === "number" ? history.state.depth : 0;
  if (!history.state) history.replaceState({ depth: 0 }, "");
  var moved = false;
  function show() {
    var page = location.hash.slice(1);
    var el = page && document.getElementById(page);
    if (!el || !el.classList.contains("view")) { page = "home"; el = document.getElementById("home"); }
    var parent = el.dataset.parent || page;
    root.dataset.page = page;
    boot.textContent = page === "home" ? "" : ":root #" + page + ".view{display:block}:root #home{display:none}";
    links.forEach(function (a) {
      if (a.getAttribute("href") === "#" + parent) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    // Both versions have every page, detail pages included, so the switch keeps it exactly.
    if (other) other.href = other.dataset.base + (page === "home" ? "" : "#" + page);
    if (first) {
      first = false;
      window.scrollTo(0, restoreY !== null ? restoreY : 0);
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById(page + "-title").focus({ preventScroll: true });
  }
  // The site puts you at the top itself; the browser restoring an old scroll position
  // after a reload made the page jump.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("hashchange", function () {
    if (history.state && typeof history.state.depth === "number") depth = history.state.depth;
    else { depth += 1; history.replaceState({ depth: depth }, ""); }
    moved = true;
    root.classList.add("moved");
    show();
  });
  // Back on a detail page returns to wherever you came from inside the site; opened
  // straight from a link, it goes to the parent page.
  document.querySelectorAll("[data-back]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (depth > 0) { e.preventDefault(); history.back(); }
    });
  });
  show();
  // Fonts or images finishing late can shift the page; put the reader back unless they
  // have already moved.
  if (restoreY !== null) {
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) {
      window.addEventListener(t, function () { moved = true; }, { once: true, passive: true });
    });
    var again = function () { if (!moved) window.scrollTo(0, restoreY); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
    window.addEventListener("load", again);
  }

  // Tabs: click, or arrow keys once a tab has focus.
  var tabs = [].slice.call(document.querySelectorAll("[role='tab']"));
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { select(tab); });
    tab.addEventListener("keydown", function (e) {
      var step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!step) return;
      var next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
      e.preventDefault();
    });
  });

  // Copy email
  var status = document.getElementById("copy-status");
  document.querySelectorAll(".copy").forEach(function (btn) {
    var label = btn.getAttribute("aria-label");
    var timer = null;
    btn.addEventListener("click", function () {
      var text = btn.dataset.copy;
      var done = function () {
        btn.classList.add("done");
        btn.setAttribute("aria-label", "Copied");
        status.textContent = text + " copied to your clipboard.";
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove("done");
          btn.setAttribute("aria-label", label);
          status.textContent = "";
        }, 1800);
      };
      var failed = function () { status.textContent = "Copy didn’t work here. The address is " + text + "."; };
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(done, failed); return; }
      // Older browsers: copy through a hidden text box.
      var area = document.createElement("textarea");
      area.value = text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
      document.body.appendChild(area); area.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(area);
      ok ? done() : failed();
    });
  });
  // Award notes: hover or focus shows them; a tap toggles them on touch screens.
  document.querySelectorAll(".info-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var box = btn.parentNode;
      var open = !box.classList.contains("open");
      document.querySelectorAll(".info.open").forEach(function (o) { o.classList.remove("open"); });
      if (open) box.classList.add("open");
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".info")) document.querySelectorAll(".info.open").forEach(function (o) { o.classList.remove("open"); });
  });
  // Escape closes any note that is showing; it stays closed until the pointer or focus
  // leaves that award and comes back.
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".info").forEach(function (o) { o.classList.remove("open"); o.classList.add("hush"); });
  });
  document.querySelectorAll(".info").forEach(function (o) {
    var wake = function () { o.classList.remove("hush"); };
    o.addEventListener("mouseleave", wake);
    o.addEventListener("focusout", wake);
  });
  // Project filter: a search over every tool and project name, with suggestions as you
  // type, and a short row of the main tools as one-click filters. Both drive one filter:
  // a picked tool (exact match) or typed text (any tool, project name or summary).
  var search = document.querySelector("#projects .tool-search");
  var box = document.querySelector("#projects .filters");
  if (search && box) {
    var input = document.getElementById("tool-q");
    var list = document.getElementById("tool-list");
    var note = document.getElementById("filter-status");
    var rows = [].slice.call(document.querySelectorAll("#projects [data-tools]"));
    var users = {};
    rows.forEach(function (r) {
      var name = r.querySelector(".row-title").textContent;
      r.dataset.tools.split("|").forEach(function (t) { (users[t] = users[t] || []).push(name); });
    });
    // A main-tools button can stand for one tool ("Python") or a group ("SQL=MySQL,T-SQL").
    var groups = {};
    var featured = (box.dataset.featured || "").split("|").map(function (entry) {
      var part = entry.split("=");
      var members = (part[1] ? part[1].split(",") : [part[0]]).filter(function (t) { return users[t]; });
      if (!members.length) return null;
      if (part[1]) groups[part[0]] = members;
      return part[0];
    }).filter(Boolean);
    function membersOf(label) { return groups[label] || [label]; }
    function usersOf(label) {
      var names = [];
      membersOf(label).forEach(function (t) { users[t].forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
      return names;
    }
    var tools = Object.keys(users).concat(Object.keys(groups).filter(function (g) { return !users[g]; }));
    var exact = null, shown = [], active = -1;
    function pill(label, value) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pill-tag";
      b.textContent = label;
      b.dataset.value = value;
      b.setAttribute("aria-pressed", "false");
      box.appendChild(b);
    }
    pill("All", "");
    featured.forEach(function (t) { pill(t, t); });
    function words(r) {
      var line = r.querySelector(".row-line");
      return (r.querySelector(".row-title").textContent + " " + (line ? line.textContent : "")).toLowerCase();
    }
    function apply() {
      var q = input.value.trim().toLowerCase(), n = 0;
      rows.forEach(function (r) {
        var uses = r.dataset.tools.split("|");
        var on = exact ? membersOf(exact).some(function (t) { return uses.indexOf(t) >= 0; })
          : !q || words(r).indexOf(q) >= 0 || uses.some(function (t) { return t.toLowerCase().indexOf(q) >= 0; });
        r.hidden = !on;
        if (on) n++;
      });
      [].forEach.call(box.children, function (b) {
        var on = b.dataset.value ? b.dataset.value === exact : !exact && !q;
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var said = "\u201c" + input.value.trim() + "\u201d";
      note.textContent = n === rows.length ? ""
        : !n ? "Nothing matches " + said
        : exact ? n + (n === 1 ? " project uses " : " projects use ") + exact
        : n + (n === 1 ? " project matches " : " projects match ") + said;
    }
    function close() {
      list.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }
    function mark() {
      [].forEach.call(list.children, function (li, i) { li.setAttribute("aria-selected", i === active ? "true" : "false"); });
      if (active >= 0) input.setAttribute("aria-activedescendant", "tool-opt-" + active);
      else input.removeAttribute("aria-activedescendant");
    }
    // Suggestions: tools whose name contains what you typed, names that start with it first,
    // then the most used. Each shows its project, or how many projects use it.
    function suggest() {
      var q = input.value.trim().toLowerCase();
      shown = q ? tools.filter(function (t) { return t.toLowerCase().indexOf(q) >= 0; }) : [];
      shown.sort(function (a, b) {
        var rank = function (t) { t = t.toLowerCase(); return t === q ? 0 : t.indexOf(q) === 0 ? 1 : 2; };
        var pa = rank(a), pb = rank(b);
        return pa - pb || usersOf(b).length - usersOf(a).length || a.toLowerCase().localeCompare(b.toLowerCase());
      });
      shown = shown.slice(0, 6);
      list.textContent = "";
      shown.forEach(function (t, i) {
        var li = document.createElement("li");
        li.id = "tool-opt-" + i;
        li.setAttribute("role", "option");
        var name = document.createElement("span");
        name.textContent = t;
        var where = document.createElement("span");
        where.className = "n";
        var who = usersOf(t);
        where.textContent = who.length === 1 ? who[0] : who.length + " projects";
        li.appendChild(name);
        li.appendChild(where);
        li.addEventListener("mousedown", function (e) { e.preventDefault(); pick(t); });
        list.appendChild(li);
      });
      active = shown.length ? 0 : -1;
      mark();
      if (shown.length) { list.hidden = false; input.setAttribute("aria-expanded", "true"); } else close();
    }
    function pick(t) { exact = t; input.value = t; close(); apply(); }
    function clear() { exact = null; input.value = ""; close(); apply(); }
    input.addEventListener("input", function () { exact = null; suggest(); apply(); });
    input.addEventListener("keydown", function (e) {
      var open = !list.hidden;
      if (!open && e.key === "ArrowDown" && input.value && !exact) { suggest(); e.preventDefault(); }
      else if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        active = (active + (e.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length;
        mark();
        e.preventDefault();
      } else if (open && active >= 0 && (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey))) {
        // Enter or Tab finishes the word with the highlighted tool.
        pick(shown[active]);
        e.preventDefault();
      } else if (e.key === "Escape") {
        if (open) close(); else clear();
        e.preventDefault();
        e.stopPropagation();
      }
    });
    input.addEventListener("blur", close);
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".pill-tag");
      if (!b) return;
      var v = b.dataset.value;
      if (!v || v === exact) clear(); else pick(v);
    });
    search.hidden = false;
    box.hidden = false;
    apply();
  }
})();
