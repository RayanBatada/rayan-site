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
  // Project filter: one pill per tool, built from the projects themselves. One tool is
  // picked at a time; with none picked ("all"), every project shows.
  var box = document.querySelector("#projects .filters");
  if (box) {
    var projects = [].slice.call(document.querySelectorAll("#projects [data-tools]"));
    var tools = {};
    projects.forEach(function (p) { p.dataset.tools.split("|").forEach(function (x) { tools[x] = true; }); });
    var names = Object.keys(tools).sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });
    var chosen = {};
    var note = document.getElementById("filter-status");
    function pill(label, value) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pill-tag";
      b.textContent = label;
      b.dataset.value = value;
      b.setAttribute("aria-pressed", "false");
      box.appendChild(b);
      return b;
    }
    var all = pill("All", "");
    names.forEach(function (n) { pill(n, n); });
    function apply() {
      var picked = Object.keys(chosen);
      var shown = 0;
      projects.forEach(function (p) {
        var uses = p.dataset.tools.split("|");
        var on = !picked.length || uses.some(function (u) { return chosen[u]; });
        p.hidden = !on;
        if (on) shown++;
      });
      [].forEach.call(box.children, function (b) {
        b.setAttribute("aria-pressed", b.dataset.value ? (chosen[b.dataset.value] ? "true" : "false") : (picked.length ? "false" : "true"));
      });
      // A group (projects, experience) hides when none of its rows match.
      [].forEach.call(document.querySelectorAll("#projects .group"), function (g) {
        g.hidden = !g.querySelector("[data-tools]:not([hidden])");
      });
      note.textContent = picked.length ? "Showing " + shown + " of " + projects.length : "";
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".pill-tag");
      if (!b) return;
      // One tool at a time: picking a tool shows only its projects; picking it again,
      // or "all", shows everything.
      var v = b.dataset.value;
      var wasOn = !!(v && chosen[v]);
      chosen = {};
      if (v && !wasOn) chosen[v] = true;
      apply();
    });
    box.hidden = false;
    apply();
  }
})();
