(function () {
  var root = document.documentElement;
  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var narrowQuery = window.matchMedia("(max-width: 767px)");

  function reduced() {
    return reduceQuery.matches;
  }

  if (reduced()) root.classList.add("dx-reduce");

  var reveals = document.querySelectorAll(".page-diagnostic .dx-reveal");
  if (!reduced() && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.16, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  var layers = document.querySelectorAll("[data-parallax]");
  var ticking = false;

  function parallaxOn() {
    return !reduced() && !narrowQuery.matches && layers.length;
  }

  function updateParallax() {
    ticking = false;
    if (!parallaxOn()) {
      layers.forEach(function (el) { el.style.transform = ""; });
      return;
    }
    var viewH = window.innerHeight || 1;
    layers.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      var max = el.offsetHeight * 0.12;
      var center = rect.top + rect.height / 2;
      var delta = (center - viewH / 2) / viewH;
      var y = Math.max(-max, Math.min(max, delta * max));
      el.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
    });
  }

  function requestUpdate() {
    if (!parallaxOn()) return;
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateParallax);
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", function () {
    if (!parallaxOn()) {
      layers.forEach(function (el) { el.style.transform = ""; });
      return;
    }
    requestUpdate();
  }, { passive: true });
  updateParallax();
})();
