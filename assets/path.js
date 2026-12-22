/* Step path on the home page. The dotted line draws between the numbered stops
   as the section scrolls through the viewport, and each stop and card lights up
   when the line reaches it. Reduced motion shows the finished drawing at once. */
(function () {
  var section = document.querySelector(".dp-section");
  if (!section) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var road = section.querySelector(".dp-road");
  var maskPath = section.querySelector(".dp-mask-path");
  var stops = Array.prototype.slice.call(section.querySelectorAll(".dp-dot, .dp-end"));
  var labels = Array.prototype.slice.call(section.querySelectorAll(".dp-label"));
  var list = section.querySelector(".dp-cards");
  var cards = Array.prototype.slice.call(section.querySelectorAll(".dp-card"));

  function showAll() {
    if (maskPath) maskPath.removeAttribute("stroke-dasharray");
    section.style.setProperty("--p", 1);
    stops.concat(labels, cards).forEach(function (el) { el.classList.add("is-on"); });
  }

  if (reduce || !maskPath || !("requestAnimationFrame" in window)) { showAll(); return; }

  maskPath.setAttribute("stroke-dasharray", "1 1");

  function clamp(n) { return Math.max(0, Math.min(1, n)); }

  // Progress runs from 0 when the box's top reaches 85% of the viewport
  // to 1 when it reaches 30%, so the drawing finishes while it is in view.
  function progressOf(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var start = vh * 0.85;
    var end = vh * 0.3 - r.height * 0.35;
    return clamp((start - r.top) / (start - end));
  }

  var last = -1;
  function update() {
    var wide = road && road.offsetParent !== null;
    var p = progressOf(wide ? road : list);
    if (Math.abs(p - last) < 0.002) return;
    last = p;

    if (wide) {
      maskPath.setAttribute("stroke-dashoffset", String(1 - p));
      stops.forEach(function (el, i) {
        var on = p >= parseFloat(el.getAttribute("data-at") || "1");
        el.classList.toggle("is-on", on);
        if (labels[i]) labels[i].classList.toggle("is-on", on);
        if (cards[i]) cards[i].classList.toggle("is-on", on || cards[i].classList.contains("is-on"));
      });
    } else {
      section.style.setProperty("--p", p.toFixed(3));
      var total = list.offsetHeight || 1;
      cards.forEach(function (card) {
        var at = (card.offsetTop + 30) / total;
        if (p >= at) card.classList.add("is-on");
      });
    }
    if (p >= 1) cards.forEach(function (c) { c.classList.add("is-on"); });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; update(); });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { last = -1; onScroll(); }, { passive: true });
  update();
})();
