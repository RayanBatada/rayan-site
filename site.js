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
})();
