// Lightweight SPA router: show/hide views and initialize view-specific handlers
(function () {
  const views = Array.from(document.querySelectorAll(".view"));
  const navLinks = Array.from(document.querySelectorAll("[data-view]"));

  function showView(name) {
    views.forEach((v) => v.classList.toggle("hidden", v.id !== `view-${name}`));
    // dispatch event for view init
    const ev = new CustomEvent("view:show", { detail: { view: name } });
    window.dispatchEvent(ev);
  }

  // default
  function route() {
    const hash = location.hash.replace("#", "");
    const name = hash || "home";
    showView(name);
  }

  navLinks.forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const name = a.dataset.view;
      if (!name) return;
      location.hash = name;
    });
  });

  window.addEventListener("hashchange", route);
  // initial
  document.addEventListener("DOMContentLoaded", route);

  // expose helper
  window.SPA = { showView };
})();
