// The theme switch, the current page in the header, and keyboard focus on a page change.
// Without scripts the pages still work (plain CSS on the address) and the theme follows
// the system.
(function () {
  var root = document.documentElement;
  var system = window.matchMedia("(prefers-color-scheme: dark)");
  var button = document.getElementById("theme");
  var saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}

  function label() {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    button.setAttribute("aria-label", "Switch to " + next + " theme");
    button.title = "Switch to " + next + " theme";
  }
  button.addEventListener("click", function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    root.classList.add("switching");
    root.dataset.theme = next;
    saved = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    label();
    setTimeout(function () { root.classList.remove("switching"); }, 400);
  });
  // Until someone uses the switch, the site keeps following the system's setting.
  system.addEventListener("change", function () {
    if (saved !== "light" && saved !== "dark") {
      root.dataset.theme = system.matches ? "dark" : "light";
      label();
    }
  });
  label();

  var pages = ["home", "projects", "resume", "contact"];
  var links = document.querySelectorAll("nav a");
  var other = document.querySelector("nav .switch");
  var first = true;
  function show() {
    var page = location.hash.slice(1);
    if (pages.indexOf(page) < 0) page = "home";
    root.dataset.page = page;
    links.forEach(function (a) {
      if (a.getAttribute("href") === "#" + page) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    // The switch to version 2 keeps the page you are on.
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
      note.textContent = picked.length ? "Showing " + shown + " of " + projects.length + " projects" : "";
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
