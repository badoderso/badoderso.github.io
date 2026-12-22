/* Terminal Toolkit — interactions, animations & effects (v2) */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ================= 1. Scroll: progress, nav, orb parallax, top-btn ================= */
  var bar = $(".progress");
  var nav = $(".nav");
  var orbs = $$(".bg .orb");
  var topBtn = $(".top-btn");
  var ticking = false;

  function onScrollFrame() {
    ticking = false;
    var sy = window.scrollY || window.pageYOffset;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? (sy / max) * 100 : 0) + "%";
    if (nav) nav.classList.toggle("scrolled", sy > 12);
    if (topBtn) topBtn.classList.toggle("show", sy > 640);
    if (!reduced) {
      orbs.forEach(function (o) {
        var f = parseFloat(o.getAttribute("data-speed") || "0.06");
        o.style.setProperty("--oy", (sy * f).toFixed(1) + "px");
      });
    }
  }
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) { ticking = true; requestAnimationFrame(onScrollFrame); }
    },
    { passive: true }
  );
  onScrollFrame();

  if (topBtn) {
    topBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
  }

  /* ================= 1b. WM bar clock ================= */
  (function clock() {
    var el = $("#clock");
    if (!el) return;
    var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    function pad(n) { return n < 10 ? "0" + n : "" + n; }
    function update() {
      var d = new Date();
      el.textContent = DAYS[d.getDay()] + " " + pad(d.getDate()) + " " +
        MONTHS[d.getMonth()] + "  " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    }
    update();
    setInterval(update, 10000);
  })();

  /* ================= 2. Mobile nav ================= */
  var toggle = $(".nav-toggle");
  function closeNav() {
    document.body.classList.remove("nav-open");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }
  if (toggle) {
    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = document.body.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".nav-links a").forEach(function (a) {
      a.addEventListener("click", closeNav);
    });
    document.addEventListener("click", function (e) {
      if (document.body.classList.contains("nav-open") &&
          !e.target.closest(".nav-links") &&
          !e.target.closest(".nav-toggle")) {
        closeNav();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 760) closeNav();
    });
  }

  /* ================= 3. Active nav link ================= */
  (function markActive() {
    var file = location.pathname.split("/").pop() || "index.html";
    $$(".nav-links a").forEach(function (a) {
      var href = (a.getAttribute("href") || "").split("/").pop();
      if (href === file) a.classList.add("active");
    });
  })();

  /* ================= 4. Scroll reveal ================= */
  var revealEls = $$(".reveal");
  document.querySelectorAll(".stagger").forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.classList.add("reveal");
      child.style.transitionDelay = Math.min(i * 90, 720) + "ms";
      revealEls.push(child);
    });
  });
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ================= 5. Animated counters (scramble/decrypt) ================= */
  function animateCounter(el) {
    var target = parseFloat(el.getAttribute("data-counter")) || 0;
    var suffix = el.getAttribute("data-suffix") || "";
    var prefix = el.getAttribute("data-prefix") || "";
    var digits = String(Math.round(target));
    var GLYPHS = "0123456789";
    var dur = 1100;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var t = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      var resolved = Math.floor(eased * digits.length);
      var out = "";
      for (var i = 0; i < digits.length; i++) {
        out += i < resolved
          ? digits.charAt(i)
          : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
      }
      el.textContent = prefix + out + suffix;
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = prefix + digits + suffix;
    }
    requestAnimationFrame(step);
  }
  var counters = $$("[data-counter]");
  if ("IntersectionObserver" in window && !reduced) {
    var cio = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            animateCounter(e.target);
            cio.unobserve(e.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(function (c) {
      c.textContent =
        (c.getAttribute("data-prefix") || "") +
        (parseFloat(c.getAttribute("data-counter")) || 0).toLocaleString("en-US") +
        (c.getAttribute("data-suffix") || "");
    });
  }

  /* ================= 6. Card spotlight (mouse glow) ================= */
  if (finePointer) {
    $$(".glass").forEach(function (card) {
      card.addEventListener("mousemove", function (ev) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((ev.clientX - r.left) / r.width) * 100 + "%");
        card.style.setProperty("--my", ((ev.clientY - r.top) / r.height) * 100 + "%");
      });
    });
  }

  /* ================= 7. 3D tilt (subtle) ================= */
  if (!reduced && finePointer) {
    $$("[data-tilt]").forEach(function (el) {
      var strength = 3;
      el.style.transformStyle = "preserve-3d";
      el.addEventListener("mousemove", function (ev) {
        var r = el.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width - 0.5;
        var y = (ev.clientY - r.top) / r.height - 0.5;
        el.style.transform =
          "perspective(900px) rotateX(" + (-y * strength).toFixed(2) + "deg) rotateY(" +
          (x * strength).toFixed(2) + "deg) translateY(-5px)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transform = "";
      });
    });
  }

  /* ================= 8. Copy buttons ================= */
  function flash(btn) {
    var old = btn.textContent;
    btn.classList.add("done");
    btn.textContent = "copied";
    setTimeout(function () {
      btn.classList.remove("done");
      btn.textContent = old;
    }, 1400);
  }
  $$("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy") || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () { flash(btn); },
          function () { flash(btn); }
        );
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
        flash(btn);
      }
    });
  });

  /* ================= 9. Cursor glow follower (desktop) ================= */
  (function cursorGlow() {
    var glow = $(".cursor-glow");
    if (!glow || reduced || !finePointer) return;
    var tx = innerWidth / 2, ty = innerHeight / 3;
    var cx = tx, cy = ty;
    var running = false;

    document.addEventListener("mousemove", function (ev) {
      tx = ev.clientX;
      ty = ev.clientY;
      document.body.classList.add("cursor-on");
      if (!running) { running = true; requestAnimationFrame(loop); }
    });

    function loop() {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      glow.style.left = cx.toFixed(1) + "px";
      glow.style.top = cy.toFixed(1) + "px";
      if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
        requestAnimationFrame(loop);
      } else {
        running = false;
      }
    }
  })();

  /* ================= 10. Hero particle network ================= */
  (function particles() {
    var canvas = $("canvas.net");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pts = [];
    var W = 0, H = 0;
    var rafId = null;
    var inView = true;
    var accentCol = getComputedStyle(document.body).getPropertyValue("--a1").trim() || "#fabd2f";

    function hexToRgb(h) {
      h = h.replace("#", "");
      if (h.length === 3) {
        h = h.split("").map(function (c) { return c + c; }).join("");
      }
      var n = parseInt(h, 16);
      return isNaN(n) ? [120, 160, 255] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var accentRgb = hexToRgb(accentCol);

    function isMobile() { return window.innerWidth < 720; }

    function resize() {
      var r = canvas.parentElement.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var max = isMobile() ? 36 : 80;
      var count = Math.min(Math.floor((W * H) / (isMobile() ? 24000 : 16000)), max);
      pts = [];
      for (var i = 0; i < count; i++) {
        pts.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.6 + 0.6
        });
      }
    }

    function tick() {
      rafId = null;
      ctx.clearRect(0, 0, W, H);
      var linkDist = isMobile() ? 100 : 120;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10;
        if (p.y > H + 10) p.y = -10;
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j];
          var dx = p.x - q.x, dy = p.y - q.y;
          var d2 = dx * dx + dy * dy;
          var lim = linkDist * linkDist;
          if (d2 < lim) {
            var a = (1 - Math.sqrt(d2) / linkDist) * 0.22;
            ctx.strokeStyle = "rgba(" + accentRgb[0] + "," + accentRgb[1] + "," + accentRgb[2] + "," + a.toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = accentCol;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      if (!reduced && inView && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function start() {
      if (rafId === null && !document.hidden && inView) {
        rafId = requestAnimationFrame(tick);
      }
    }

    if (reduced) {
      resize();
      tick();
      window.addEventListener("resize", function () {
        resize();
        tick();
      });
      return;
    }

    resize();
    start();
    window.addEventListener("resize", function () {
      resize();
      start();
    });
    document.addEventListener("visibilitychange", start);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            inView = e.isIntersecting;
            if (inView) start();
          });
        },
        { threshold: 0.02 }
      ).observe(canvas);
    }
  })();

  /* ================= 11. Terminal typewriter ================= */
  var SCRIPTS = {
    home: [
      { c: "gh repo list badoderso --visibility public" },
      { o: [
        { t: "badoderso/NppLX                C++     public", cls: "ok" },
        { t: "badoderso/Passwortcheck        Python  public", cls: "ok" },
        { t: "badoderso/WayWake               Kotlin public", cls: "ok" },
        { t: "badoderso/badoderso.github.io  HTML    public", cls: "hl" }
      ] },
      { c: "npplx --to-pdf notes.md notes.pdf" },
      { o: [{ t: "exported notes.md -> notes.pdf  (headless Qt6)", cls: "ok" }] },
      { c: "uv run main.py  # Passwortcheck" },
      { o: [
        { t: "generated 20-char password via secrets", cls: "dim" },
        { t: "all regex security rules passed", cls: "ok" }
      ] }
    ],
    npplx: [
      { c: "npplx --version" },
      { o: [{ t: "NppLX 1.2.1 (Qt6 + QScintilla, 129 languages)", cls: "hl" }] },
      { c: "npplx --to-pdf README.md README.pdf" },
      { o: [
        { t: "rendering Markdown headings, tables & code ...", cls: "dim" },
        { t: "wrote README.pdf successfully", cls: "ok" }
      ] },
      { c: "npplx --to-pdf notes.txt letter.pdf --plain" },
      { o: [{ t: "wrote letter.pdf (plain text mode)", cls: "ok" }] }
    ],
    waywake: [
      { c: "git clone https://github.com/badoderso/WayWake.git" },
      { o: [{ t: "cloned WayWake (FOSS GPS alarm clock)", cls: "dim" }] },
      { c: "./gradlew assembleRelease" },
      { o: [{ t: "WayWake v4.2.0 built successfully (AGPLv3)", cls: "ok" }] },
      { c: "adb install -r app-release.apk" },
      { o: [
        { t: "WayWake installed on device", cls: "hl" },
        { t: "ski mode ready: barometer + GPS", cls: "ok" }
      ] }
    ],
    pw: [
      { c: "uv run main.py" },
      { o: [{ t: "Passwortcheck GUI started (Tkinter)", cls: "hl" }] },
      { o: [
        { t: "generator: length = max(len, min_len, 16)", cls: "dim" },
        { t: "source: python secrets (CSPRNG)", cls: "dim" },
        { t: "classes: [a-z] [A-Z] [0-9] [symbols]", cls: "ok" },
        { t: "copied secure password to clipboard", cls: "ok" }
      ] }
    ]
  };

  function addCmdLine(body, text, prompt) {
    var ln = document.createElement("div");
    ln.className = "ln";
    var p = document.createElement("span");
    p.className = "p";
    p.textContent = prompt + " ";
    var t = document.createElement("span");
    t.textContent = text;
    ln.appendChild(p);
    ln.appendChild(t);
    body.appendChild(ln);
  }

  function addOutLine(body, text, cls) {
    var ln = document.createElement("div");
    ln.className = "ln" + (cls ? " " + cls : "");
    ln.textContent = text;
    body.appendChild(ln);
  }

  var BOOT = [
    "[    0.000000] badoderso.github.io: booting ...",
    "[    0.084231] gruvbox: color profile loaded (dark, hard)",
    "[    0.152407] i3: workspaces mounted [1] [2] [3]",
    "[    0.221866] github: public repositories synced",
    "[    0.310502] ready."
  ];

  function typeTerm(body, key) {
    var steps = SCRIPTS[key];
    if (!steps) return;
    if (reduced) {
      BOOT.forEach(function (b) { addOutLine(body, b, "dim"); });
      steps.forEach(function (s) {
        if (s.c !== undefined) addCmdLine(body, s.c, s.p !== undefined ? s.p : "❯");
        if (s.o) s.o.forEach(function (l) { addOutLine(body, l.t, l.cls); });
      });
      return;
    }

    var caret = document.createElement("span");
    caret.className = "caret";

    function addLine(cls) {
      var ln = document.createElement("div");
      ln.className = "ln" + (cls ? " " + cls : "");
      body.appendChild(ln);
      body.scrollTop = body.scrollHeight;
      return ln;
    }

    function runBoot(idx, done) {
      if (idx >= BOOT.length) {
        setTimeout(done, 350);
        return;
      }
      var ln = addLine("dim");
      ln.textContent = BOOT[idx];
      setTimeout(function () { runBoot(idx + 1, done); }, 95);
    }

    function runStep(idx) {
      if (idx >= steps.length) {
        setTimeout(function () {
          body.innerHTML = "";
          runStep(0);
        }, 6000);
        return;
      }
      var s = steps[idx];
      if (s.c !== undefined) {
        var prompt = s.p !== undefined ? s.p : "❯";
        var ln = addLine();
        var p = document.createElement("span");
        p.className = "p";
        p.textContent = prompt + (prompt ? " " : "");
        ln.appendChild(p);
        var t = document.createElement("span");
        ln.appendChild(t);
        ln.appendChild(caret);
        var i = 0;
        (function typeChar() {
          if (i <= s.c.length) {
            t.textContent = s.c.slice(0, i);
            i++;
            setTimeout(typeChar, 22 + Math.random() * 38);
          } else {
            setTimeout(function () { runStep(idx + 1); }, 420);
          }
        })();
      } else if (s.o) {
        var j = 0;
        (function nextOut() {
          if (j < s.o.length) {
            var l = s.o[j];
            var ln2 = addLine(l.cls);
            ln2.textContent = l.t;
            j++;
            setTimeout(nextOut, 150);
          } else {
            setTimeout(function () { runStep(idx + 1); }, 520);
          }
        })();
      }
    }
    runBoot(0, function () { runStep(0); });
  }

  $$("[data-term]").forEach(function (body) {
    typeTerm(body, body.getAttribute("data-term"));
  });

  /* ================= 12. Subtle parallax on hero visual ================= */
  if (!reduced && finePointer) {
    var visual = $(".hero-visual");
    var hero = $(".hero");
    if (visual && hero) {
      hero.addEventListener("mousemove", function (ev) {
        if (document.body.classList.contains("term-max")) return;
        var r = hero.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width - 0.5;
        var y = (ev.clientY - r.top) / r.height - 0.5;
        visual.style.transform =
          "translate(" + (x * 10).toFixed(1) + "px," + (y * 8).toFixed(1) + "px)";
      });
      hero.addEventListener("mouseleave", function () {
        visual.style.transform = "";
      });
    }
  }

  /* ================= 12b. Terminal window controls ================= */
  (function termControls() {
    $$(".term").forEach(function (term) {
      var actions = $(".term-actions", term);
      if (!actions) return;
      var minBtn = $(".wa-min", actions);
      var maxBtn = $(".wa-max", actions);
      var closeBtn = $(".wa-close", actions);
      if (!minBtn || !maxBtn || !closeBtn) return;

      var restore = document.createElement("button");
      restore.type = "button";
      restore.className = "term-restore";
      restore.textContent = "\u276F restore terminal";

      function onMaxKey(e) {
        if (e.key === "Escape") setMax(false);
      }
      function setMax(on) {
        term.classList.toggle("max", on);
        document.body.classList.toggle("term-max", on);
        document.removeEventListener("keydown", onMaxKey);
        if (on) document.addEventListener("keydown", onMaxKey);
      }

      minBtn.addEventListener("click", function () {
        var collapsed = term.classList.toggle("min");
        minBtn.setAttribute("aria-expanded", collapsed ? "true" : "false");
      });
      maxBtn.addEventListener("click", function () {
        setMax(!term.classList.contains("max"));
      });
      closeBtn.addEventListener("click", function () {
        setMax(false);
        term.classList.add("closed");
        if (!restore.parentNode) term.parentNode.insertBefore(restore, term.nextSibling);
      });
      restore.addEventListener("click", function () {
        term.classList.remove("closed");
        if (restore.parentNode) restore.parentNode.removeChild(restore);
      });
    });
  })();

  /* ================= 13. Live GitHub public repositories sync ================= */
  (function syncPublicRepos() {
    var grid = $("#repo-grid");
    if (!grid || !window.fetch) return;
    var EXCLUDE = {};
    var GH_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.75 2.69 1.25 3.34.95.1-.74.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18.92-.26 1.9-.38 2.88-.39.98.01 1.96.13 2.88.39 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.66.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .3.2.67.8.55A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>';

    function esc(s) {
      return String(s || "").replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    fetch("https://api.github.com/users/badoderso/repos?type=public&sort=pushed&per_page=100")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (repos) {
        if (!Array.isArray(repos)) return;
        var filtered = repos.filter(function (repo) {
          return repo && !repo.private && !EXCLUDE[String(repo.name || "").toLowerCase()];
        });
        var statEl = $("#stat-repo-count");
        if (statEl) {
          statEl.setAttribute("data-counter", String(filtered.length));
          statEl.textContent = String(filtered.length);
        }
        var existing = {};
        $$("[data-repo]", grid).forEach(function (el) {
          existing[el.getAttribute("data-repo").toLowerCase()] = true;
        });
        filtered.forEach(function (repo) {
          var key = String(repo.name || "").toLowerCase();
          if (existing[key]) return;
          var card = document.createElement("article");
          card.className = "proj-card glass reveal in";
          card.setAttribute("data-tilt", "");
          card.setAttribute("data-repo", repo.name);
          var lang = repo.language ? '<span class="chip c2">' + esc(repo.language) + "</span>" : "";
          var stars = repo.stargazers_count > 0 ? '<span class="chip c4">&#9733; ' + esc(repo.stargazers_count) + "</span>" : "";
          card.innerHTML =
            '<div class="icon-big">' +
              '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6l-5 6 5 6"/><path d="M16 6l5 6-5 6"/></svg>' +
            "</div>" +
            "<h3>" + esc(repo.name) + "</h3>" +
            '<p class="tagline">' + esc(repo.description || "Public open-source repository on GitHub.") + "</p>" +
            '<div class="chips">' + lang + stars + '<span class="chip c1">public</span></div>' +
            '<div class="proj-actions">' +
              '<a class="proj-link" href="' + esc(repo.html_url) + '" target="_blank" rel="noopener">Open repository' +
                '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
              "</a>" +
              '<a class="gh-btn" href="' + esc(repo.html_url) + '" target="_blank" rel="noopener" aria-label="' + esc(repo.name) + ' on GitHub">' + GH_ICON + "</a>" +
            "</div>";
          grid.appendChild(card);
        });
      })
      .catch(function () { /* keep static fallback cards */ });
  })();
})();
