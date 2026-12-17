/* Studio motion layer. Runs after site.js. Everything here is decoration:
   the pages read and work without it, and reduced motion gets the still version. */
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var vh = window.innerHeight;
  window.addEventListener("resize", function () { vh = window.innerHeight; }, { passive: true });

  /* Mark the current page in the navigation. */
  var here = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    var target = (a.getAttribute("href") || "").split("/").pop();
    if (target && target === here) a.setAttribute("aria-current", "page");
  });

  /* Header: hide while reading down, come back on the way up. */
  var header = document.querySelector(".site-header");
  var menuBtn = document.querySelector(".menu-btn");
  var lastY = window.scrollY;
  function headerTick() {
    if (!header) return;
    var y = window.scrollY;
    var open = menuBtn && menuBtn.getAttribute("aria-expanded") === "true";
    if (!reduce && !open && y > 480 && y > lastY + 4) header.classList.add("is-hidden");
    else if (y < lastY - 4 || y < 480 || open) header.classList.remove("is-hidden");
    lastY = y;
  }
  if (header) header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });

  /* Hero heading lines. */
  document.querySelectorAll(".st-lines").forEach(function (h) {
    h.querySelectorAll(".st-line").forEach(function (line, i) { line.style.setProperty("--i", i); });
  });

  /* Section headings fill with ink as they scroll in. */
  var fills = [];
  if (!reduce) {
    document.querySelectorAll("main h2, .close-band h2").forEach(function (h) {
      if (h.closest(".check-main") || h.closest(".st-no-fill") || h.closest("[hidden]")) return;
      h.classList.add("st-fill");
      fills.push(h);
    });
  }

  /* Staggered children. */
  document.querySelectorAll("[data-stagger]").forEach(function (box) {
    Array.prototype.forEach.call(box.children, function (child, i) {
      child.classList.add("st-reveal");
      child.style.setProperty("--i", i % 6);
    });
  });

  /* Inner pages: reveal the common blocks without touching their markup. */
  document.querySelectorAll(
    ".st-body .card, .st-body .diagram, .st-body .deliver, .st-body .need, .st-body .recon-figure, " +
    ".st-body figure, .st-body .flow li, .st-body .apply-steps li, .st-body .faq-item, .st-body table"
  ).forEach(function (el) {
    if (el.closest(".st-reveal") || el.closest(".st-page-hero")) return;
    el.classList.add("st-reveal");
  });

  var watched = document.querySelectorAll(".st-reveal, .st-unmask, .st-row, [data-draw]");
  if (reduce || !("IntersectionObserver" in window)) {
    watched.forEach(function (el) { el.classList.add("is-in"); if (el.hasAttribute("data-draw")) el.classList.add("is-drawn"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        if (entry.target.hasAttribute("data-draw")) entry.target.classList.add("is-drawn");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    watched.forEach(function (el) { io.observe(el); });
  }

  /* Step line that draws as you scroll. */
  var stepLists = document.querySelectorAll(".st-steps");

  function clamp(n) { return Math.max(0, Math.min(1, n)); }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      headerTick();
      fills.forEach(function (h) {
        var r = h.getBoundingClientRect();
        if (r.bottom < -50 || r.top > vh + 50) return;
        var p = clamp((vh * 0.9 - r.top) / (vh * 0.42));
        h.style.setProperty("--fill", p.toFixed(3));
      });
      stepLists.forEach(function (list) {
        var r = list.getBoundingClientRect();
        var p = reduce ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.25));
        list.style.setProperty("--p", p.toFixed(3));
        var steps = list.querySelectorAll(".st-step");
        steps.forEach(function (s, i) { s.classList.toggle("is-lit", p >= i / steps.length + 0.02 || reduce); });
      });
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  onScroll();

  /* ---------- Home scene ---------- */
  var scene = document.querySelector(".st-scene");
  if (scene) runScene(scene);

  function runScene(scene) {
    var inner = scene.querySelector(".st-scene-inner");
    var bloom = scene.querySelector(".st-bloom");
    var cursor = scene.querySelector(".st-cursor");
    var flow = scene.querySelector(".st-flow");
    var wins = {};
    scene.querySelectorAll(".st-win").forEach(function (w) { wins[w.getAttribute("data-win")] = w; });

    scene.querySelectorAll(".st-grid").forEach(function (g) {
      Array.prototype.forEach.call(g.querySelectorAll("span"), function (s, i) { s.style.setProperty("--k", i); });
    });
    scene.querySelectorAll(".st-bars i").forEach(function (b, i) { b.style.setProperty("--k", i); });

    /* Each window starts folded into the center of the scene. */
    function placeFold() {
      var sw = scene.clientWidth, sh = scene.clientHeight;
      Object.keys(wins).forEach(function (k) {
        var w = wins[k];
        var cx = w.offsetLeft + w.offsetWidth / 2;
        var cy = w.offsetTop + w.offsetHeight / 2;
        w.style.setProperty("--fx", (sw / 2 - cx) + "px");
        w.style.setProperty("--fy", (bloom.offsetTop - cy) + "px");
      });
    }

    /* Dashed lines from each source to the model. */
    var sources = ["ehr", "bill", "bank", "ledger"];
    var targets = ["close", "mail"];
    var paths = {};
    function drawFlow() {
      if (!flow) return;
      var sw = scene.clientWidth, sh = scene.clientHeight;
      flow.setAttribute("viewBox", "0 0 " + sw + " " + sh);
      flow.innerHTML = "";
      var bx = sw / 2, by = bloom.offsetTop;
      sources.concat(targets).forEach(function (k) {
        var w = wins[k];
        if (!w || w.offsetParent === null || getComputedStyle(w).display === "none") return;
        var cx = w.offsetLeft + w.offsetWidth / 2;
        var cy = w.offsetTop + w.offsetHeight / 2;
        var mx = (cx + bx) / 2;
        var d = "M" + cx + "," + cy + " C" + mx + "," + cy + " " + mx + "," + by + " " + bx + "," + by;
        var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", d);
        flow.appendChild(p);
        paths[k] = p;
      });
    }

    function layout() { placeFold(); drawFlow(); }
    layout();
    var rt;
    window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(layout, 150); });

    if (reduce) {
      scene.classList.add("is-on");
      scene.querySelectorAll(".st-ci, .st-tick").forEach(function (el) { el.classList.add("is-done"); });
      scene.querySelectorAll(".st-tag").forEach(function (t) { t.classList.add("ok"); t.textContent = "Matched"; });
      scene.querySelectorAll("[data-pack]").forEach(function (el) { el.classList.add("is-drawn"); });
      scene.querySelectorAll("[data-mail]").forEach(function (el) { el.classList.add("is-sent"); });
      return;
    }

    /* Gentle depth on pointer move (desktop). */
    if (window.matchMedia("(pointer: fine)").matches) {
      scene.addEventListener("pointermove", function (e) {
        var r = scene.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        inner.style.transform = "perspective(1600px) rotateY(" + (x * 4).toFixed(2) + "deg) rotateX(" + (-y * 4).toFixed(2) + "deg)";
      });
      scene.addEventListener("pointerleave", function () { inner.style.transform = ""; });
    }

    var running = false, visible = false, timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearAll() { timers.forEach(clearTimeout); timers = []; }

    function cursorTo(el, dx, dy) {
      var x, y;
      if (el === "pill") {
        var pill = scene.querySelector(".st-pill");
        x = pill.offsetLeft + pill.offsetWidth * 0.18;
        y = pill.offsetTop + pill.offsetHeight * 0.6;
      } else {
        x = el.offsetLeft + el.offsetWidth * (dx || 0.62);
        y = el.offsetTop + el.offsetHeight * (dy || 0.55);
      }
      cursor.style.left = (x / scene.clientWidth * 100) + "%";
      cursor.style.top = (y / scene.clientHeight * 100) + "%";
    }
    function click() {
      cursor.classList.remove("is-click");
      void cursor.offsetWidth;
      cursor.classList.add("is-click");
    }
    function pulse() {
      bloom.classList.remove("is-pulse");
      void bloom.offsetWidth;
      bloom.classList.add("is-pulse");
    }
    function activate(k) {
      Object.keys(wins).forEach(function (n) { wins[n].classList.toggle("is-active", n === k); });
      Object.keys(paths).forEach(function (n) { paths[n].classList.toggle("is-live", n === k); });
    }
    function visibleWin(k) { var w = wins[k]; return w && getComputedStyle(w).display !== "none"; }

    function reset() {
      scene.querySelectorAll(".st-ci").forEach(function (el) { el.classList.remove("is-done"); });
      scene.querySelectorAll(".st-li .st-tick").forEach(function (el) { el.classList.remove("is-done"); });
      scene.querySelectorAll(".st-tag[data-flip]").forEach(function (t) { t.classList.remove("ok"); t.textContent = t.getAttribute("data-flip"); });
      scene.querySelectorAll("[data-pack]").forEach(function (el) { el.classList.remove("is-drawn"); });
      scene.querySelectorAll("[data-mail]").forEach(function (el) { el.classList.remove("is-sent"); });
    }

    function cycle() {
      if (!running) return;
      reset();
      var t = 300;
      cursor.classList.add("is-on");
      cursorTo("pill");
      later(click, t + 700);
      t += 1300;

      sources.forEach(function (k) {
        if (!visibleWin(k)) return;
        later(function () { cursorTo(wins[k]); }, t);
        later(function () {
          click();
          activate(k);
          var w = wins[k];
          w.querySelectorAll(".st-tag[data-flip]").forEach(function (tag) { tag.classList.add("ok"); tag.textContent = "Matched"; });
          w.querySelectorAll(".st-li .st-tick").forEach(function (tk, i) { setTimeout(function () { tk.classList.add("is-done"); }, i * 140); });
        }, t + 950);
        later(pulse, t + 1500);
        t += 1700;
      });

      if (visibleWin("close")) {
        later(function () { cursorTo(wins.close, 0.2, 0.4); }, t);
        later(function () { activate("close"); }, t + 900);
        wins.close.querySelectorAll(".st-ci").forEach(function (ci, i) {
          later(function () {
            var r = ci.getBoundingClientRect(), s = scene.getBoundingClientRect();
            cursor.style.left = ((r.left - s.left + 8) / s.width * 100) + "%";
            cursor.style.top = ((r.top - s.top + r.height / 2) / s.height * 100) + "%";
          }, t + 900 + i * 650);
          later(function () { click(); ci.classList.add("is-done"); }, t + 1300 + i * 650);
        });
        t += 900 + 650 * 4 + 400;
      }

      later(function () { cursorTo(wins.pack, 0.7, 0.62); }, t);
      later(function () { click(); activate("pack"); wins.pack.querySelector("[data-pack]").classList.add("is-drawn"); pulse(); }, t + 950);
      t += 2600;

      if (visibleWin("mail")) {
        later(function () { cursorTo(wins.mail, 0.3, 0.75); }, t);
        later(function () { click(); activate("mail"); wins.mail.querySelector("[data-mail]").classList.add("is-sent"); }, t + 950);
        t += 2400;
      }

      later(function () { activate(null); cursorTo("pill"); }, t);
      later(function () { cursor.classList.remove("is-on"); }, t + 1400);
      later(cycle, t + 3200);
    }

    function start() {
      if (running) return;
      running = true;
      scene.classList.add("is-on");
      layout();
      later(cycle, 1500);
    }
    function stop() { running = false; clearAll(); activate(null); }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !document.hidden) start(); else stop();
      }, { threshold: 0.2 }).observe(scene);
    } else { start(); }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop(); else if (visible) start();
    });
  }

  /* ---------- Inner page art ---------- */

  var TICK = '<svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-4.9"/></svg>';
  var bloomCount = 0;
  function bloomHTML() {
    var id = "st-bg-" + (++bloomCount);
    var petals = "";
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2;
      petals += '<circle cx="' + (100 + Math.cos(a) * 44).toFixed(1) + '" cy="' + (100 + Math.sin(a) * 44).toFixed(1) + '" r="40"/>';
    }
    return '<div class="st-bloom" aria-hidden="true"><svg viewBox="0 0 200 200"><defs><radialGradient id="' + id + '" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#6FAEB1"/><stop offset="1" stop-color="#0B555B"/></radialGradient></defs>' +
      '<g class="st-petals" fill="url(#' + id + ')" opacity="0.92">' + petals + '</g><circle cx="100" cy="100" r="52" fill="#0B555B"/>' +
      '<g transform="translate(70 70) scale(1.875)" fill="none" stroke="#F4F8F8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="16" cy="9.5" rx="7" ry="2.8"/><path d="M9 9.5 V22.5 c0 1.55 3.13 2.8 7 2.8 s7 -1.25 7 -2.8 V9.5"/><path d="M9 16 c0 1.55 3.13 2.8 7 2.8 s7 -1.25 7 -2.8"/></g></svg></div>';
  }
  function win(title, inner, cls) {
    return '<div class="st-win-body ' + (cls || "") + '"><div class="st-bar-top"><span class="st-dots"><i></i><i></i><i></i></span><span class="st-title">' +
      title + '</span></div><div class="st-win-in">' + inner + "</div></div>";
  }
  function sk(n) {
    var out = "";
    for (var i = 0; i < n; i++) out += '<span class="st-sk' + (i % 3 === 1 ? " s2" : i % 3 === 2 ? " s3" : "") + '"></span>';
    return out;
  }

  function orbit(el, items, speed) {
    el.classList.add("st-orbit");
    var html = '<svg class="st-orbit-path" viewBox="0 0 100 86" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="50" cy="43" rx="38" ry="34"/><ellipse cx="50" cy="43" rx="24" ry="21"/></svg>';
    html += bloomHTML();
    html += '<div class="st-orbit-ring" style="--orbit:' + (speed || 80) + 's">';
    items.forEach(function (it, i) {
      var a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
      var x = 50 + Math.cos(a) * 38;
      var y = 50 + Math.sin(a) * 39;
      html += '<div class="st-ow" style="--ox:' + x.toFixed(2) + "%;--oy:" + y.toFixed(2) + '%"><div><div class="st-win-body st-chip-win"><span class="st-ico">' +
        String(i + 1).padStart(2, "0") + "</span>" + it + "</div></div></div>";
    });
    html += "</div>";
    el.innerHTML = html;
    requestAnimationFrame(function () { el.querySelector(".st-bloom").style.cssText = "opacity:1;transform:translate(-50%,-50%) scale(1)"; });
  }

  function pipe(el, steps) {
    el.classList.add("st-pipe");
    var n = steps.length;
    var html = '<svg class="st-pipe-lines" viewBox="0 0 100 86" preserveAspectRatio="none" aria-hidden="true"><path id="st-pipe-path" d="';
    var pts = steps.map(function (s) { return s.pos; });
    html += "M" + pts.map(function (p) { return p[0] + "," + p[1]; }).join(" L") + '"/></svg>';
    steps.forEach(function (s, i) {
      html += '<div class="st-win" style="--x:' + s.box[0] + "%;--y:" + s.box[1] + "%;--w:" + s.box[2] + '%;--t:' + (7 + i) + 's;--dy:' + (i % 2 ? 8 : -8) + 'px">' +
        win(s.title, '<span class="st-step-no">' + String(i + 1).padStart(2, "0") + '</span><span class="st-step-name">' + s.name + "</span>" + (s.extra || ""), s.cls) + "</div>";
    });
    if (!reduce) html += '<span class="st-runner"></span>';
    el.innerHTML = html;
    if (n && !reduce) {
      var runner = el.querySelector(".st-runner");
      var fit = function () {
        var w = el.clientWidth, h = el.clientHeight;
        var path = "M" + pts.map(function (p) { return (p[0] / 100 * w - 5).toFixed(1) + "," + (p[1] / 86 * h - 5).toFixed(1); }).join(" L");
        runner.style.offsetPath = "path('" + path + "')";
      };
      fit();
      window.addEventListener("resize", fit);
    }
  }

  function fan(el, docs) {
    el.classList.add("st-fan");
    var html = "";
    docs.forEach(function (d, i) {
      html += '<div class="st-doc" style="--tx:' + d.tx + ";--ty:" + d.ty + ";--rot:" + d.rot + ";--d:" + (i * 120) + 'ms;z-index:' + (i + 1) + '"><div class="st-win" style="opacity:1;transform:none;position:static;--t:' + (7 + i) + "s;--dy:" + (i % 2 ? 8 : -8) + 'px">' + win(d.title, d.inner) + "</div></div>";
    });
    el.innerHTML = html;
    if (reduce) el.classList.add("is-on");
    else setTimeout(function () { el.classList.add("is-on"); }, 300);
  }

  var arts = {
    services: function (el) {
      orbit(el, ["Pipelines and model", "Power BI", "Close and FP&amp;A", "Reconciliation and AR", "AI and automation"], 90);
    },
    who: function (el) {
      orbit(el, ["Medical practices", "Specialty and ASCs", "Pharmacy groups", "MSOs and PE groups", "Teams with a BI team"], 100);
    },
    how: function (el) {
      pipe(el, [
        { title: "Form", name: "Send the short form", box: [2, 6, 44], pos: [24, 16] },
        { title: "Call", name: "Talk it through", box: [54, 22, 44], pos: [76, 32] },
        { title: "Assessment", name: "Get the written assessment", box: [2, 44, 44], pos: [24, 54] },
        { title: "Monthly", name: "Setup, then monthly", box: [54, 62, 44], pos: [76, 72] }
      ]);
    },
    briefing: function (el) {
      pipe(el, [
        { title: "Power BI model", name: "Query", box: [2, 6, 44], pos: [24, 16], extra: '<span class="st-sk"></span><span class="st-sk s2"></span>' },
        { title: "AI service", name: "Draft", box: [54, 26, 44], pos: [76, 38], cls: "st-typing", extra: '<span class="st-sk"></span><span class="st-sk s2"></span><span class="st-sk s3"></span>' },
        { title: "Outlook", name: "Send", box: [16, 56, 52], pos: [42, 68], extra: '<span class="st-tag ok" style="justify-self:start">Sent</span>' }
      ]);
    },
    samples: function (el) {
      fan(el, [
        { title: "Data model", tx: "-26cqw", ty: "-14cqw", rot: "-7deg", inner: '<div class="st-ledger">' + sk(8) + "</div>" },
        { title: "Written assessment", tx: "24cqw", ty: "-12cqw", rot: "6deg", inner: sk(6) },
        { title: "Briefing email", tx: "22cqw", ty: "18cqw", rot: "4deg", inner: '<div class="st-mail"><div class="st-from"><span class="st-avatar"></span><span class="st-sk s2"></span></div>' + sk(3) + "</div>" },
        { title: "Board pack", tx: "-6cqw", ty: "6cqw", rot: "-1.5deg", inner: '<div data-draw class="is-drawn"><div class="st-pack-kpis"><div><span class="st-sk s3"></span><b></b></div><div><span class="st-sk s3"></span><b></b></div><div><span class="st-sk s3"></span><b></b></div></div><div class="st-bars" style="height:64px"><i style="--h:40%"></i><i style="--h:62%"></i><i style="--h:50%"></i><i style="--h:78%"></i><i style="--h:66%"></i><i style="--h:90%"></i></div></div>' }
      ]);
    }
  };

  document.querySelectorAll("[data-art]").forEach(function (el) {
    var fn = arts[el.getAttribute("data-art")];
    if (fn) fn(el);
  });
})();
