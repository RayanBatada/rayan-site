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
  var pages = ["home", "projects", "resume", "contact"];
  var links = document.querySelectorAll(".rail a[href^='#']");
  var other = document.querySelector(".rail .switch");
  var first = true;
  function show() {
    var page = location.hash.slice(1);
    if (pages.indexOf(page) < 0) page = "home";
    links.forEach(function (a) {
      if (a.getAttribute("href") === "#" + page) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    other.href = other.dataset.base + (page === "home" ? "" : "#" + page);
    window.scrollTo(0, 0);
    if (first) { first = false; return; }
    document.getElementById(page + "-title").focus({ preventScroll: true });
  }
  // The site puts you at the top itself; the browser restoring an old scroll position
  // after a reload made the page jump.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("hashchange", function () { root.classList.add("moved"); show(); });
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
        btn.classList.add("done");
        btn.setAttribute("aria-label", "Email address copied");
        status.textContent = text + " copied to your clipboard.";
        setTimeout(function () {
          btn.classList.remove("done");
          btn.setAttribute("aria-label", "Copy email address");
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
  // Project filter: one pill per tool, built from the projects themselves. A project shows
  // when it uses any selected tool; with none selected ("all"), every project shows.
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
    var all = pill("all", "");
    names.forEach(function (n) { pill(n.toLowerCase().replace(/\s+/g, "-"), n); });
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
      note.textContent = picked.length ? "Showing " + shown + " of " + projects.length + " projects" : "";
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".pill-tag");
      if (!b) return;
      if (!b.dataset.value) chosen = {};
      else if (chosen[b.dataset.value]) delete chosen[b.dataset.value];
      else chosen[b.dataset.value] = true;
      apply();
    });
    box.hidden = false;
    apply();
  }
})();
