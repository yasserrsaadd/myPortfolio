/* =========================================================
   Yasser Saad — Portfolio interactions (vanilla JS)
   ========================================================= */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Loader ---------- */
  document.body.classList.add("loading");
  function hideLoader() {
    var loader = document.getElementById("loader");
    if (loader) loader.classList.add("done");
    document.body.classList.remove("loading");
    document.body.classList.add("ready");
  }
  if (document.readyState === "complete") {
    setTimeout(hideLoader, 300);
  } else {
    window.addEventListener("load", function () { setTimeout(hideLoader, 300); });
    // Fallback in case some image is slow
    setTimeout(hideLoader, 2500);
  }

  /* ---------- Year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Nav: scrolled state, hide on scroll down, progress bar ---------- */
  var nav = document.getElementById("nav");
  var progress = document.getElementById("scrollProgress");
  var backToTop = document.getElementById("backToTop");
  var lastY = window.scrollY;
  var ticking = false;

  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";

    nav.classList.toggle("scrolled", y > 30);
    var menuOpen = nav.classList.contains("menu-open");
    nav.classList.toggle("hidden", !menuOpen && y > lastY && y > 400);
    if (backToTop) backToTop.classList.toggle("show", y > 700);

    // Parallax on hero blobs
    if (!reduceMotion && y < window.innerHeight) {
      var blobs = document.querySelectorAll(".blob");
      for (var i = 0; i < blobs.length; i++) {
        blobs[i].style.translate = "0 " + y * (0.15 + i * 0.1) + "px";
      }
    }

    lastY = y;
    ticking = false;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) {
      requestAnimationFrame(onScroll);
      ticking = true;
    }
  }, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");
  function setMenu(open) {
    toggle.classList.toggle("open", open);
    links.classList.toggle("open", open);
    nav.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  toggle.addEventListener("click", function () {
    setMenu(!links.classList.contains("open"));
  });
  links.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () { setMenu(false); });
  });

  /* ---------- Active nav link on scroll ---------- */
  var navLinks = document.querySelectorAll(".nav-link");
  var sections = Array.prototype.map.call(navLinks, function (l) {
    return document.querySelector(l.getAttribute("href"));
  });
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var id = "#" + entry.target.id;
          navLinks.forEach(function (l) {
            l.classList.toggle("active", l.getAttribute("href") === id);
          });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { if (s) spy.observe(s); });
  }

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");

  // Stagger project cards by column so each row cascades in
  function staggerProjects() {
    var cols = window.innerWidth > 1024 ? 3 : window.innerWidth > 680 ? 2 : 1;
    var visible = document.querySelectorAll(".project:not(.is-hidden)");
    visible.forEach(function (card, i) {
      if (!card.classList.contains("in")) card.style.setProperty("--stagger", i % cols);
    });
  }
  staggerProjects();

  function reveal(el) {
    el.classList.add("in");
    // Clear the stagger delay once revealed so hover effects respond instantly
    setTimeout(function () { el.style.setProperty("--stagger", 0); }, 1400);
    el.querySelectorAll(".skill-pct").forEach(countPct);
  }

  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          reveal(entry.target);
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -60px 0px" });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  } else {
    reveals.forEach(reveal);
  }

  /* ---------- Counters ---------- */
  function animateNumber(el, target, suffix, duration) {
    if (reduceMotion) { el.textContent = target + suffix; return; }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function countPct(el) {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    setTimeout(function () {
      animateNumber(el, parseInt(el.dataset.pct, 10), "%", 1400);
    }, 250);
  }

  /* ---------- Project filters ---------- */
  var filters = document.querySelectorAll(".filter");
  var projects = document.querySelectorAll(".project");
  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filters.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var f = btn.dataset.filter;
      var shown = 0;
      projects.forEach(function (p) {
        var match = f === "all" || p.dataset.cat === f;
        p.classList.remove("pop");
        p.classList.toggle("is-hidden", !match);
        if (match) {
          p.classList.add("in");
          p.style.animationDelay = (shown * 60) + "ms";
          void p.offsetWidth; // restart animation
          p.classList.add("pop");
          shown++;
        }
      });
    });
  });

  /* ---------- 3D tilt + spotlight on cards ---------- */
  function addTilt(el, strength) {
    el.addEventListener("mousemove", function (e) {
      var rect = el.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width;
      var y = (e.clientY - rect.top) / rect.height;
      el.classList.add("tilting");
      el.style.setProperty("--mx", x * 100 + "%");
      el.style.setProperty("--my", y * 100 + "%");
      el.style.transform =
        "perspective(900px) rotateX(" + (0.5 - y) * strength + "deg) rotateY(" + (x - 0.5) * strength + "deg) translateY(-6px)";
    });
    el.addEventListener("mouseleave", function () {
      el.classList.remove("tilting");
      el.style.transform = "";
    });
  }
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".project").forEach(function (p) { addTilt(p, 8); });
    document.querySelectorAll(".tilt").forEach(function (p) { addTilt(p, 12); });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".magnetic").forEach(function (btn) {
      btn.addEventListener("mousemove", function (e) {
        var rect = btn.getBoundingClientRect();
        var x = e.clientX - rect.left - rect.width / 2;
        var y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = "translate(" + x * 0.25 + "px," + y * 0.35 + "px)";
      });
      btn.addEventListener("mouseleave", function () { btn.style.transform = ""; });
    });
  }

  /* ---------- Cursor glow ---------- */
  var glow = document.getElementById("cursorGlow");
  if (glow && finePointer && !reduceMotion) {
    var gx = 0, gy = 0, tx = 0, ty = 0, glowRunning = false;
    window.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
      glow.classList.add("on");
      if (!glowRunning) { glowRunning = true; requestAnimationFrame(moveGlow); }
    });
    document.addEventListener("mouseleave", function () { glow.classList.remove("on"); });
    function moveGlow() {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = "translate(" + gx + "px," + gy + "px)";
      if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) requestAnimationFrame(moveGlow);
      else glowRunning = false;
    }
  }
})();
