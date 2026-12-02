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

  // ---- Interactive interest tiles: tap to toggle, like picking interests in the app ----
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".tiles .tile"));
  tiles.forEach(function (tile) {
    tile.setAttribute("role", "button");
    tile.setAttribute("tabindex", "0");
    tile.setAttribute("aria-pressed", tile.classList.contains("on") ? "true" : "false");
    function toggle() {
      var on = tile.classList.toggle("on");
      tile.setAttribute("aria-pressed", on ? "true" : "false");
      if (!reduce) {
        tile.classList.remove("tapped");
        void tile.offsetWidth; // restart the bounce
        tile.classList.add("tapped");
      }
    }
    tile.addEventListener("click", toggle);
    tile.addEventListener("keydown", function (e) {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); toggle(); }
    });
    tile.addEventListener("animationend", function () { tile.classList.remove("tapped"); });
  });

  // ---- Mascot easter egg: click a decorative star for a spin and a little spark ----
  var mascots = Array.prototype.slice.call(
    document.querySelectorAll(".hero-friend, .friend, .dot-star, .person .peek")
  );
  mascots.forEach(function (star) {
    star.style.cursor = "pointer";
    star.addEventListener("click", function (e) {
      e.stopPropagation();
      if (!reduce) {
        var r = star.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2);
        star.classList.remove("mascot-spin");
        void star.offsetWidth;
        star.classList.add("mascot-spin");
      }
    });
    star.addEventListener("animationend", function () { star.classList.remove("mascot-spin"); });
  });

  // ---- Ambient shooting stars: an occasional streak drifts across the page ----
  if (!reduce) {
    var scheduleStar = function () {
      var wait = 8000 + Math.random() * 7000; // every 8–15s
      setTimeout(function () {
        if (document.hidden) { scheduleStar(); return; }
        var s = document.createElement("span");
        s.className = "sky-star";
        var startX = window.innerWidth * (0.1 + Math.random() * 0.7);
        var startY = window.innerHeight * (0.05 + Math.random() * 0.35);
        s.style.left = startX + "px";
        s.style.top = startY + "px";
        s.style.setProperty("--tx", (180 + Math.random() * 260).toFixed(0) + "px");
        s.style.setProperty("--ty", (90 + Math.random() * 140).toFixed(0) + "px");
        s.style.setProperty("--dur", (1200 + Math.random() * 700).toFixed(0) + "ms");
        document.body.appendChild(s);
        requestAnimationFrame(function () { s.classList.add("go"); });
        setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 2200);
        scheduleStar();
      }, wait);
    };
    scheduleStar();
  }

  // ---- Hero parallax: sparkles and mascot drift gently with the cursor ----
  if (!reduce && finePointer) {
    var hero = document.querySelector(".hero");
    if (hero) {
      var sparkles = Array.prototype.slice.call(hero.querySelectorAll(".spk"));
      var mascot = hero.querySelector(".hero-friend");
      var depths = sparkles.map(function () { return 10 + Math.random() * 14; });
      var ticking = false, px = 0, py = 0;
      hero.addEventListener("mousemove", function (e) {
        var r = hero.getBoundingClientRect();
        px = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);   // -1..1
        py = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(function () {
            sparkles.forEach(function (sp, i) {
              var d = depths[i];
              sp.style.translate = (px * d).toFixed(1) + "px " + (py * d).toFixed(1) + "px";
            });
            if (mascot) mascot.style.transform = "translate(" + (px * -16).toFixed(1) + "px," + (py * -16).toFixed(1) + "px)";
            ticking = false;
          });
        }
      }, { passive: true });
      hero.addEventListener("mouseleave", function () {
        sparkles.forEach(function (sp) { sp.style.translate = ""; });
        if (mascot) mascot.style.transform = "";
      });
    }
  }
})();
