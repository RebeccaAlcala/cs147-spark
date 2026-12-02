// Spark site motion. Everything here is progressive: without JavaScript the page is fully visible.
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll reveal: fade and rise as sections come into view, staggered within a row.
  var targets = document.querySelectorAll(
    ".section-head, .steps .card, .milestone, .person, .logo-band .wrap > *"
  );
  targets.forEach(function (el) {
    el.classList.add("reveal");
    var siblings = el.parentElement ? Array.prototype.slice.call(el.parentElement.children) : [];
    var i = Math.min(siblings.indexOf(el), 4);
    el.style.setProperty("--d", i * 55 + "ms");
  });

  if (reduce || !("IntersectionObserver" in window)) {
    targets.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    targets.forEach(function (el) { io.observe(el); });
  }

  // Nav picks up a soft shadow once you scroll.
  var nav = document.querySelector(".nav");
  // The nav link for the section you are in is picked out, like the app's tab bar.
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav li a"));
  var spied = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });
  function spy() {
    var cur = -1;
    spied.forEach(function (s, i) {
      if (s && s.getBoundingClientRect().top <= 120) cur = i;
    });
    links.forEach(function (a, i) {
      if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  function onScroll() {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 8);
    spy();
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---- Celebration: a small confetti burst on the two "payoff" mockup buttons ----
  // Lightweight in-house canvas (no library), brand colors only. Skipped under reduced motion.
  var BRAND = ["#FFD62E", "#2A4FD6", "#7CC4F8", "#C9F5A8"]; // spark, royal, sky, mint
  var canvas, ctx, parts = [], raf = null;

  function sizeCanvas() {
    if (!canvas) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(x, y) {
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "confetti-canvas";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      sizeCanvas();
      window.addEventListener("resize", sizeCanvas, { passive: true });
    }
    for (var i = 0; i < 70; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 4 + Math.random() * 7;
      parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 5,
        g: 0.18 + Math.random() * 0.12, size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        color: BRAND[(Math.random() * BRAND.length) | 0], life: 0, ttl: 70 + Math.random() * 40
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life++; p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.ttl);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
      if (p.life >= p.ttl || p.y - 20 > window.innerHeight) parts.splice(i, 1);
    }
    if (parts.length) { raf = requestAnimationFrame(tick); }
    else { raf = null; if (canvas) { canvas.remove(); canvas = null; ctx = null; } }
  }

  var LABEL = { checkin: "I'm here", match: "Say hi" };
  var DONE = { checkin: "Checked in", match: "Said hi" };
  Array.prototype.forEach.call(document.querySelectorAll(".spark-celebrate"), function (btn) {
    btn.addEventListener("click", function () {
      if (btn.classList.contains("is-done")) return;
      var kind = btn.getAttribute("data-celebrate");
      if (!reduce) {
        var r = btn.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2);
      }
      btn.classList.add("is-done");
      btn.textContent = DONE[kind] || "Done";
      setTimeout(function () {
        btn.classList.remove("is-done");
        btn.textContent = LABEL[kind] || "Done";
      }, 2600);
    });
  });

  // ---- Intro: two stars fly in, meet with a spark, and open into the logo ----
  // The CSS animation (stars + logo) is driven by the .intro-on class set in <head>.
  // Here we only add the spark at the meeting point and lift the curtain when it's done.
  var introEl = document.querySelector(".intro");
  if (introEl && document.documentElement.classList.contains("intro-on")) {
    var introStart = window.__introStart || Date.now();
    var at = function (t, fn) { setTimeout(fn, Math.max(0, t - (Date.now() - introStart))); };

    at(1040, function () {
      if (!reduce) burst(window.innerWidth / 2, window.innerHeight * 0.48); // the spark where they meet
    });
    at(2350, function () { introEl.classList.add("intro-done"); });        // fade the overlay
    at(2900, function () {                                                  // reveal the page
      document.documentElement.classList.remove("intro-on");
      if (introEl.parentNode) introEl.parentNode.removeChild(introEl);
    });
  }

  // ---- Cursor stardust: a gentle trail of little stars follows the pointer ----
  // Only on devices with a real pointer, and never under reduced motion.
  var finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  if (!reduce && finePointer) {
    var STAR_COLORS = ["#7CC4F8", "#C9F5A8", "#2A4FD6", "#E7CDFB", "#FAD0CB", "#FFD62E"];
    var lastX = 0, lastY = 0, lastT = 0;
    document.addEventListener("mousemove", function (e) {
      var now = performance.now ? performance.now() : Date.now();
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (now - lastT < 45 || dx * dx + dy * dy < 90) return; // throttle by time and distance
      lastT = now; lastX = e.clientX; lastY = e.clientY;
      var size = 6 + Math.random() * 8;
      var s = document.createElement("span");
      s.className = "cursor-star";
      s.style.left = (e.clientX - size / 2) + "px";
      s.style.top = (e.clientY - size / 2) + "px";
      s.style.width = s.style.height = size + "px";
      s.style.background = STAR_COLORS[(Math.random() * STAR_COLORS.length) | 0];
      s.style.setProperty("--tx", ((Math.random() - 0.5) * 20).toFixed(1) + "px");
      s.style.setProperty("--r", ((Math.random() * 140 - 70) | 0) + "deg");
      document.body.appendChild(s);
      setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 760);
    }, { passive: true });
  }
})();
