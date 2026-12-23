// The theme switch, and keyboard focus when the view changes. The page works without it:
// the resume view is plain CSS on #resume, and the theme follows the system.
(function () {
  var root = document.documentElement;
  var dark = window.matchMedia("(prefers-color-scheme: dark)");
  var button = document.getElementById("theme");

  function current() {
    return root.dataset.theme || (dark.matches ? "dark" : "light");
  }
  function label() {
    var next = current() === "dark" ? "light" : "dark";
    button.setAttribute("aria-label", "Switch to " + next + " theme");
    button.title = "Switch to " + next + " theme";
  }
  button.addEventListener("click", function () {
    var next = current() === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
    label();
  });
  dark.addEventListener("change", label);
  label();

  // A view change starts at the top, and focus moves to the new view's heading so a
  // keyboard or screen reader user lands in it.
  var first = true;
  function view() {
    var onResume = location.hash === "#resume";
    window.scrollTo(0, 0);
    if (first) { first = false; return; }
    var heading = document.getElementById(onResume ? "resume-title" : "home-title");
    heading.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", view);
  view();

  // Escape on the resume goes back to the home view (not history.back(): someone who
  // opened #resume from a link would leave the site).
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && location.hash === "#resume") location.hash = "";
  });
})();
