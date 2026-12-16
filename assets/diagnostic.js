(function () {
  var root = document.documentElement;
  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var narrowQuery = window.matchMedia("(max-width: 767px)");

  function reduced() {
    return reduceQuery.matches;
  }

  if (reduced()) root.classList.add("dx-reduce");

  var reveals = document.querySelectorAll(".page-diagnostic .dx-reveal, .page-diagnostic .dx-settle, .page-diagnostic .dx-unmask");

  function show(el) {
    el.classList.add("is-in");
  }

  function inView(el) {
    var rect = el.getBoundingClientRect();
    var viewH = window.innerHeight || document.documentElement.clientHeight || 0;
    return rect.bottom > 0 && rect.top < viewH * 0.92;
  }

  if (reduced() || !("IntersectionObserver" in window)) {
    reveals.forEach(show);
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        show(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: "0px 0px 12% 0px" });
    reveals.forEach(function (el) {
      if (inView(el)) show(el);
      else io.observe(el);
    });
    window.setTimeout(function () {
      reveals.forEach(function (el) {
        if (!el.classList.contains("is-in")) show(el);
      });
      io.disconnect();
    }, 1600);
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

  var hero = document.querySelector(".page-diagnostic .dx-hero");
  var header = document.querySelector(".page-diagnostic .site-header");

  function updateHeader() {
    if (!hero || !header) return;
    header.classList.toggle("dx-past-hero", hero.getBoundingClientRect().bottom <= 0);
  }

  window.addEventListener("scroll", function () {
    updateHeader();
    requestUpdate();
  }, { passive: true });
  window.addEventListener("resize", function () {
    updateHeader();
    if (!parallaxOn()) {
      layers.forEach(function (el) { el.style.transform = ""; });
      return;
    }
    requestUpdate();
  }, { passive: true });
  updateHeader();
  updateParallax();
})();
