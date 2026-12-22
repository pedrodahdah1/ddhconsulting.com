(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-condensed", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  var reveals = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else if (reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -24px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  }

  function pageFile() {
    var file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    return file || "index.html";
  }

  function hrefFile(href) {
    if (!href) return "";
    var clean = href.split("#")[0].split("?")[0];
    if (!clean) return "";
    return (clean.split("/").pop() || "").toLowerCase();
  }

  function markCurrentNav() {
    var here = pageFile();
    var isHome = here === "index.html" || here === "";
    document.querySelectorAll(".nav-links a, .menu-panel a").forEach(function (a) {
      var target = hrefFile(a.getAttribute("href"));
      if (target && target === here) a.setAttribute("aria-current", "page");
      else if (a.getAttribute("aria-current") === "page" && target && target !== here) a.removeAttribute("aria-current");
    });
    var brand = document.querySelector(".site-header .brand");
    if (brand && isHome) brand.setAttribute("aria-current", "page");
  }
  markCurrentNav();

  var menuBtn = document.querySelector(".menu-btn");
  var panel = document.getElementById("menu-panel");
  var lastFocus = null;

  function menuOpen() {
    return menuBtn && menuBtn.getAttribute("aria-expanded") === "true";
  }

  function setMenu(open) {
    if (!menuBtn || !panel) return;
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
    panel.hidden = !open;
    document.body.classList.toggle("nav-open", open);
    if (header) header.classList.remove("is-hidden");
    if (open) {
      lastFocus = document.activeElement;
      var first = panel.querySelector("a, button");
      if (first) first.focus();
    } else if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus();
    } else {
      menuBtn.focus();
    }
  }

  if (menuBtn && panel) {
    menuBtn.setAttribute("aria-label", "Menu");
    menuBtn.addEventListener("click", function () {
      setMenu(!menuOpen());
    });
    panel.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        setMenu(false);
      });
    });
    document.addEventListener("keydown", function (e) {
      if (!menuOpen()) return;
      if (e.key === "Escape") {
        e.preventDefault();
        setMenu(false);
        return;
      }
      if (e.key !== "Tab") return;
      var focusable = [menuBtn].concat(Array.prototype.slice.call(panel.querySelectorAll("a, button")));
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1180 && menuOpen()) setMenu(false);
    });
  }

  function track(name, params) {
    if (typeof gtag === "function") gtag("event", name, params || {});
  }

  function ctaTarget(href) {
    if (!href) return "";
    var hash = href.indexOf("#") >= 0 ? href.slice(href.indexOf("#")) : "";
    var file = hrefFile(href);
    if (hash === "#request") return "request";
    if (file === "diagnostic.html") return "diagnostic";
    if (file === "samples.html") return "samples";
    if (file === "apply.html") return "apply";
    return "";
  }

  function ctaLocation(el) {
    if (el.closest(".mobile-cta")) return "mobile_sticky";
    if (el.closest(".menu-panel")) return "mobile_menu";
    if (el.closest(".site-header")) return "header";
    if (el.closest(".st-hero, .st-page-hero, .hero, .dx-hero")) return "hero";
    if (el.closest(".close-band, .dx-close")) return "closing";
    if (el.closest("footer")) return "footer";
    return "body";
  }

  document.addEventListener("click", function (e) {
    var link = e.target.closest("a");
    if (!link) return;
    var href = link.getAttribute("href") || "";
    var target = ctaTarget(href);
    if (!target) return;
    track("cta_click", { cta_location: ctaLocation(link), cta_target: target });
  });

  document.querySelectorAll(".faq-q").forEach(function (q) {
    q.addEventListener("click", function () {
      var item = q.parentElement;
      var was = item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach(function (i) {
        i.classList.remove("open");
        var btn = i.querySelector(".faq-q");
        if (btn) btn.setAttribute("aria-expanded", "false");
      });
      if (!was) {
        item.classList.add("open");
        q.setAttribute("aria-expanded", "true");
        var question = (q.childNodes[0] && q.childNodes[0].textContent ? q.childNodes[0].textContent : q.textContent || "").replace(/\s+/g, " ").trim();
        track("faq_open", { question: question.slice(0, 80) });
      }
    });
  });

  (function trackScrollDepth() {
    var marks = [25, 50, 75, 90];
    var sent = {};
    function depth() {
      var doc = document.documentElement;
      var scrollable = Math.max(doc.scrollHeight, document.body.scrollHeight) - window.innerHeight;
      if (scrollable <= 0) return 100;
      return Math.min(100, Math.round((window.scrollY / scrollable) * 100));
    }
    function check() {
      var pct = depth();
      marks.forEach(function (mark) {
        if (pct >= mark && !sent[mark]) {
          sent[mark] = true;
          track("scroll_depth", { percent: mark });
        }
      });
    }
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check, { passive: true });
    check();
  })();

  (function mobileStickyCta() {
    var here = pageFile();
    if (here === "diagnostic.html" || here === "apply.html") return;
    if (!document.querySelector(".site-header .menu-btn, .site-header .header-actions")) return;

    var bar = document.createElement("div");
    bar.className = "mobile-cta";
    bar.hidden = true;
    bar.innerHTML = '<a class="btn btn-primary" href="diagnostic.html">Free contract-rate check</a>';
    document.body.appendChild(bar);

    var mq = window.matchMedia("(max-width: 768px)");
    var hero = document.querySelector(".st-hero") || document.querySelector(".st-page-hero") || document.querySelector(".dx-hero") || document.querySelector(".hero");
    var closing = document.querySelector(".close-band, .dx-close");
    var footer = document.querySelector("footer");
    var closingInView = false;
    var footerInView = false;

    function pastHero() {
      if (!hero) return window.scrollY > 180;
      return hero.getBoundingClientRect().bottom <= 8;
    }

    function update() {
      var show = mq.matches && pastHero() && !closingInView && !footerInView && !menuOpen();
      bar.hidden = !show;
      document.body.classList.toggle("has-mobile-cta", show);
    }

    if ("IntersectionObserver" in window) {
      var watch = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (closing && entry.target === closing) closingInView = entry.isIntersecting;
          if (footer && entry.target === footer) footerInView = entry.isIntersecting;
        });
        update();
      }, { threshold: 0.08 });
      if (closing) watch.observe(closing);
      if (footer) watch.observe(footer);
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    if (mq.addEventListener) mq.addEventListener("change", update);
    else if (mq.addListener) mq.addListener(update);
    update();
  })();

  var dialog = document.getElementById("visual-dialog");
  if (dialog && dialog.showModal) {
    var dialogImg = dialog.querySelector("img");
    document.querySelectorAll(".gallery-open").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var img = btn.querySelector("img");
        dialogImg.src = img.currentSrc || img.src;
        dialogImg.alt = img.alt;
        dialog.showModal();
      });
    });
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  document.querySelectorAll('a[href*="calendly.com"]').forEach(function (a) {
    a.addEventListener("click", function () {
      if (typeof gtag === "function") gtag("event", "book_call_click");
    });
  });

  var calc = document.getElementById("arCalc");
  if (!calc) return;
  var collectionsInput = document.getElementById("collections");
  var daysInput = document.getElementById("daysAr");
  var rateInput = document.getElementById("leakRate");
  var cashMath = document.getElementById("cashMath");
  var leakMath = document.getElementById("leakMath");
  var cashOut = document.getElementById("cashOut");
  var leakOut = document.getElementById("leakOut");

  function readNum(el) {
    var raw = String(el.value).replace(/,/g, "").trim();
    if (!raw) return null;
    var n = Number(raw);
    if (!isFinite(n) || n < 0) return null;
    return n;
  }

  function group(n) {
    return Math.round(n).toLocaleString("en-US");
  }

  function groupInput(n) {
    return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  function renderCalc() {
    var collections = readNum(collectionsInput);
    var days = readNum(daysInput);
    var rate = readNum(rateInput);
    if (collections === null || days === null || rate === null) {
      cashMath.textContent = "Annual collections divided by 365, times days in accounts receivable.";
      leakMath.textContent = "Annual collections times the share missed or underpaid.";
      cashOut.textContent = "Enter your figures";
      cashOut.classList.add("calc-pending");
      leakOut.textContent = "";
      leakOut.classList.add("calc-pending");
      return;
    }
    var cash = collections / 365 * days;
    var missed = collections * (rate / 100);
    cashMath.textContent = groupInput(collections) + " / 365 x " + groupInput(days) + " days.";
    leakMath.textContent = groupInput(collections) + " x " + groupInput(rate) + " percent.";
    cashOut.textContent = group(cash);
    leakOut.textContent = group(missed);
    cashOut.classList.remove("calc-pending");
    leakOut.classList.remove("calc-pending");
  }

  function paintInput(el) {
    var n = readNum(el);
    if (n === null) return;
    el.value = groupInput(n);
  }

  [collectionsInput, daysInput, rateInput].forEach(function (el) {
    el.addEventListener("blur", function () { paintInput(el); });
  });
  calc.addEventListener("submit", function (e) { e.preventDefault(); });
  calc.addEventListener("input", renderCalc);
  renderCalc();
})();
