// Version 2: theme switch, the current page in the rail, tabs, copy email, and the switch
// to version 1 that keeps the page you are on.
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
  var links = document.querySelectorAll(".rail a[href^='#']");
  var other = document.querySelector(".rail .switch");
  var first = true;
  var visited = 0;
  function show() {
    var page = location.hash.slice(1);
    var el = page && document.getElementById(page);
    if (!el || !el.classList.contains("view")) { page = "home"; el = document.getElementById("home"); }
    var parent = el.dataset.parent || page;
    root.dataset.page = page;
    links.forEach(function (a) {
      if (a.getAttribute("href") === "#" + parent) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    // Version 1 has no detail pages, so the switch goes to the parent page there.
    other.href = other.dataset.base + (parent === "home" ? "" : "#" + parent);
    window.scrollTo(0, 0);
    if (first) { first = false; return; }
    document.getElementById(page + "-title").focus({ preventScroll: true });
  }
  // The site puts you at the top itself; the browser restoring an old scroll position
  // after a reload made the page jump.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("hashchange", function () { root.classList.add("moved"); visited++; show(); });
  // Back on a detail page returns to wherever you came from inside the site; opened
  // straight from a link, it goes to the parent page.
  document.querySelectorAll("[data-back]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (visited > 0) { e.preventDefault(); history.back(); }
    });
  });
  show();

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
    btn.addEventListener("click", function () {
      var text = btn.dataset.copy;
      var done = function () {
        var label = btn.getAttribute("aria-label");
        btn.classList.add("done");
        btn.setAttribute("aria-label", "Copied");
        status.textContent = text + " copied to your clipboard.";
        setTimeout(function () {
          btn.classList.remove("done");
          btn.setAttribute("aria-label", label);
          status.textContent = "";
        }, 1800);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {
        status.textContent = "Copy didn’t work here. The address is " + text + ".";
      });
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
