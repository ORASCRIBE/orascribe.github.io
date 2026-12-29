/* ORASCRIBE — site behaviour. No dependencies, no tracking. */
(function () {
  "use strict";

  var config = window.ORASCRIBE_CONFIG || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- Header ---------- */
  var header = $("[data-header]");
  var lastScrolled = false;
  function onScroll() {
    var scrolled = window.scrollY > 12;
    if (scrolled !== lastScrolled) {
      header.classList.toggle("is-scrolled", scrolled);
      lastScrolled = scrolled;
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile navigation ---------- */
  var menuToggle = $("[data-menu-toggle]");
  var mobileNav = $("[data-mobile-nav]");
  if (menuToggle && mobileNav) {
    var setMenu = function (open) {
      menuToggle.setAttribute("aria-expanded", String(open));
      mobileNav.hidden = !open;
      document.body.style.overflow = open ? "hidden" : "";
    };
    menuToggle.addEventListener("click", function () {
      setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
    });
    $$("a", mobileNav).forEach(function (link) {
      link.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.matchMedia("(min-width: 861px)").addEventListener("change", function (e) {
      if (e.matches) setMenu(false);
    });
  }

  /* ---------- Reveals ---------- */
  var revealables = $$("[data-reveal]");
  if (!reduceMotion.matches && "IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealables.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Counters ---------- */
  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (isNaN(target)) return;
    if (reduceMotion.matches) { el.textContent = String(target); return; }
    var start = null;
    var duration = 950;
    function tick(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  var counters = $$("[data-count]");
  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          countObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { countObserver.observe(el); });
  }

  /* ---------- Hero parallax ---------- */
  var parallaxEl = $("[data-parallax]");
  if (parallaxEl && !reduceMotion.matches && window.matchMedia("(pointer: fine)").matches) {
    var targetX = 0, targetY = 0, currentX = 0, currentY = 0, raf = null;
    function renderParallax() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      parallaxEl.style.transform = "translate3d(" + currentX.toFixed(2) + "px," + (currentY + scrollY * -0.018).toFixed(2) + "px,0)";
      if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
        raf = requestAnimationFrame(renderParallax);
      } else {
        raf = null;
      }
    }
    function kickParallax() { if (raf === null) raf = requestAnimationFrame(renderParallax); }
    window.addEventListener("mousemove", function (e) {
      var cx = window.innerWidth / 2;
      var cy = window.innerHeight / 2;
      targetX = ((e.clientX - cx) / cx) * 5;
      targetY = ((e.clientY - cy) / cy) * 4;
      kickParallax();
    }, { passive: true });
    window.addEventListener("scroll", function () {
      targetY = 0;
      kickParallax();
    }, { passive: true });
  }

  /* ---------- Launch film ---------- */
  var film = $("[data-film]");
  var playButton = $("[data-film-play]");
  var filmNote = $("[data-film-note]");
  var localVideo = null;
  var youtubeId = null;

  function youtubeIdFrom(url) {
    if (!url || url.indexOf("[") === 0) return null;
    var m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : null;
  }
  youtubeId = youtubeIdFrom(config.youtubeUrl);

  function setNote(text) {
    if (filmNote) filmNote.textContent = text;
  }

  /* Chapter highlighting: the row whose start is the latest one passed. */
  var chapterButtons = $$("[data-chapter]");
  var chapterStarts = chapterButtons.map(function (button) {
    return parseFloat(button.getAttribute("data-chapter")) || 0;
  });
  function setActiveChapter(time) {
    var active = -1;
    for (var i = 0; i < chapterStarts.length; i++) {
      if (time + 0.25 >= chapterStarts[i]) active = i;
    }
    chapterButtons.forEach(function (button, index) {
      var li = button.parentElement;
      var on = index === active;
      li.classList.toggle("is-active", on);
      if (on) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }
  function clearActiveChapter() {
    chapterButtons.forEach(function (button) {
      button.parentElement.classList.remove("is-active");
      button.removeAttribute("aria-current");
    });
  }

  function mountYouTube(start) {
    var iframe = document.createElement("iframe");
    var params = "autoplay=1&rel=0&modestbranding=1&playsinline=1";
    if (start) params += "&start=" + Math.floor(start);
    iframe.src = "https://www.youtube-nocookie.com/embed/" + youtubeId + "?" + params;
    iframe.title = "ORASCRIBE product demo";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.setAttribute("loading", "eager");
    film.innerHTML = "";
    film.appendChild(iframe);
    film.classList.add("is-playing");
    clearActiveChapter();
    setNote("Playing the ORASCRIBE launch film.");
  }

  function mountLocal(start) {
    if (!config.launchFilm) {
      setNote("The launch film is not available right now. The interface preview above is real.");
      return;
    }
    var video = document.createElement("video");
    video.src = config.launchFilm;
    video.controls = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = "auto";
    video.poster = film.getAttribute("data-poster") || "";
    video.setAttribute("aria-label", "ORASCRIBE launch film");
    video.addEventListener("loadedmetadata", function () {
      if (start) {
        try { video.currentTime = start; } catch (err) { /* metadata race */ }
        video.play().catch(function () {});
      }
    });
    video.addEventListener("timeupdate", function () {
      setActiveChapter(video.currentTime);
    });
    video.addEventListener("error", function () {
      setNote("The launch film could not be loaded. The interface preview above is real.");
      if (localVideo) {
        localVideo.remove();
        localVideo = null;
        film.classList.remove("is-playing");
        var poster = document.createElement("img");
        poster.className = "film-poster";
        poster.src = film.getAttribute("data-poster");
        poster.alt = "The ORASCRIBE transcript view.";
        film.appendChild(poster);
      }
    });
    film.innerHTML = "";
    film.appendChild(video);
    film.classList.add("is-playing");
    localVideo = video;
    setNote("Playing the ORASCRIBE launch film.");
    video.focus({ preventScroll: true });
  }

  function playFilm(start) {
    if (youtubeId) mountYouTube(start);
    else mountLocal(start);
  }
  if (playButton) playButton.addEventListener("click", function () { playFilm(0); });

  chapterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var start = parseFloat(button.getAttribute("data-chapter")) || 0;
      if (localVideo) {
        localVideo.currentTime = start;
        localVideo.play().catch(function () {});
        localVideo.focus({ preventScroll: true });
        setActiveChapter(start);
        return;
      }
      clearActiveChapter();
      playFilm(start);
    });
  });

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Keyboard focus for skip target ---------- */
  var main = $("#main");
  if (main) main.setAttribute("tabindex", "-1");

  /* ===== GSAP + LENIS (smooth scroll) ===== */
  var lenis = null;
  if (typeof Lenis !== "undefined") {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      direction: "vertical",
      gestureDirection: "vertical",
      smooth: true,
      mouseMultiplier: 1,
      smoothTouch: false,
      touchMultiplier: 2,
      infinite: false,
    });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  /* ===== GSAP: Text reveal on load ===== */
  gsap.registerPlugin(ScrollTrigger);
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduceMotion && typeof gsap !== "undefined") {
    /* Reveal hero title lines */
    gsap.from(".hero-title .line", {
      y: 60, opacity: 0, duration: 0.9, ease: "power3.out",
      stagger: 0.15, delay: 0.2
    });
    gsap.from(".hero-lede, .hero-actions, .hero-note", {
      y: 30, opacity: 0, duration: 0.8, ease: "power3.out",
      stagger: 0.12, delay: 0.6
    });

    /* Number pop-in for stats */
    gsap.from(".stat-num", {
      scale: 0, opacity: 0, duration: 0.8, ease: "back.out(1.7)",
      stagger: 0.15, scrollTrigger: { trigger: ".proof", start: "top 70%" }
    });

    /* Agent tiles stagger reveal */
    gsap.from(".agent-tile", {
      y: 40, opacity: 0, duration: 0.7, ease: "power3.out",
      stagger: 0.08, scrollTrigger: { trigger: ".agent-tiles", start: "top 80%" }
    });

    /* Copy command tile reveal */
    gsap.from(".copy-command-tile", {
      y: 30, opacity: 0, duration: 0.7, ease: "power3.out",
      scrollTrigger: { trigger: ".copy-command-tile", start: "top 85%" }
    });

    /* Tool rows reveal */
    gsap.from(".tool-row", {
      x: -30, opacity: 0, duration: 0.6, ease: "power3.out",
      stagger: 0.06, scrollTrigger: { trigger: ".tools-list", start: "top 80%" }
    });

    /* Steps reveal */
    gsap.from(".step", {
      x: -30, opacity: 0, duration: 0.6, ease: "power3.out",
      stagger: 0.12, scrollTrigger: { trigger: ".steps", start: "top 80%" }
    });
  }

  /* ===== 3D Tilt on agent tiles ===== */
  $$(".agent-tile").forEach(function (tile) {
    tile.addEventListener("mousemove", function (e) {
      if (reduceMotion) return;
      var rect = tile.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      var centerX = rect.width / 2;
      var centerY = rect.height / 2;
      var rotateX = ((y - centerY) / centerY) * -5;
      var rotateY = ((x - centerX) / centerX) * 5;
      tile.style.transform = "perspective(1000px) rotateX(" + rotateX + "deg) rotateY(" + rotateY + "deg) translateY(-6px)";
    });
    tile.addEventListener("mouseleave", function () {
      tile.style.transform = "perspective(1000px) rotateX(0) rotateY(0) translateY(0)";
    });
  });

  /* ===== Click agent tile -> smooth transition to page ===== */
  $$(".agent-tile[data-href]").forEach(function (tile) {
    tile.addEventListener("click", function () {
      var href = tile.getAttribute("data-href");
      if (!href) return;
      var overlay = document.querySelector(".page-transition");
      if (overlay) {
        overlay.classList.add("active");
        setTimeout(function () { window.location.href = href; }, 500);
      } else {
        window.location.href = href;
      }
    });
  });

  /* ===== Copy button with toast + success check ===== */
  var copyBtns = $$(".copy-btn-tile, .copy-btn");
  copyBtns.forEach(function (btn) {
    var codeId = btn.getAttribute("data-copy");
    var codeEl = document.getElementById(codeId);
    if (!codeEl || !codeId) return;
    btn.addEventListener("click", function () {
      var text = codeEl.textContent || codeEl.innerText;
      navigator.clipboard.writeText(text).then(function () {
        btn.classList.add("copied");
        var svg = btn.querySelector("svg");
        if (svg) svg.style.transform = "rotate(90deg)";
        showToast("Copied to clipboard");
        setTimeout(function () {
          btn.classList.remove("copied");
          if (svg) svg.style.transform = "";
        }, 1200);
      });
    });
  });

  /* ===== Toast notification ===== */
  function showToast(message) {
    var toast = document.querySelector(".toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg><span>' + message + '</span>';
      document.body.appendChild(toast);
    }
    toast.querySelector("span").textContent = message;
    toast.classList.add("show");
    setTimeout(function () { toast.classList.remove("show"); }, 2500);
  }

  /* ===== Like button toggle ===== */
  $$(".like-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.classList.toggle("liked");
    });
  });

  /* ===== Checkbox check toggle ===== */
  $$(".checkbox-check").forEach(function (cb) {
    cb.addEventListener("click", function () {
      cb.classList.toggle("checked");
      var svg = cb.querySelector("svg");
      if (svg) svg.style.opacity = cb.classList.contains("checked") ? "1" : "0";
    });
  });

  /* ===== Learn more hover effect ===== */
  $$(".learn-more").forEach(function (lm) {
    lm.addEventListener("mouseenter", function () { lm.classList.add("hovered"); });
    lm.addEventListener("mouseleave", function () { lm.classList.remove("hovered"); });
  });

  /* ===== Dropdown menu morph ===== */
  $$(".dropdown-morph").forEach(function (dm) {
    var toggle = dm.querySelector("[data-dropdown-toggle]");
    var menu = dm.querySelector(".dropdown-menu-morph");
    if (!toggle || !menu) return;
    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      dm.classList.toggle("open");
    });
    document.addEventListener("click", function () { dm.classList.remove("open"); });
  });

  /* ===== Input clear with dissolve ===== */
  $$(".input-clear-wrapper").forEach(function (wrapper) {
    var input = wrapper.querySelector("input");
    var clearBtn = wrapper.querySelector(".input-clear-btn");
    if (!input || !clearBtn) return;
    input.addEventListener("focus", function () { wrapper.classList.add("focused"); });
    input.addEventListener("blur", function () { wrapper.classList.remove("focused"); });
    input.addEventListener("input", function () {
      clearBtn.style.opacity = input.value.length > 0 ? "1" : "0";
      clearBtn.style.transform = input.value.length > 0 ? "translateY(-50%) scale(1)" : "translateY(-50%) scale(0)";
    });
    clearBtn.addEventListener("click", function () {
      input.value = "";
      input.focus();
      clearBtn.style.opacity = "0";
      clearBtn.style.transform = "translateY(-50%) scale(0)";
    });
  });

  /* ===== Error stage shake trigger (example on failed copy) ===== */
  $$(".copy-btn-tile").forEach(function (btn) {
    var codeId = btn.getAttribute("data-copy");
    var codeEl = document.getElementById(codeId);
    btn.addEventListener("click", function () {
      navigator.clipboard.writeText(codeEl ? codeEl.textContent : "").catch(function () {
        btn.classList.add("error-shake");
        setTimeout(function () { btn.classList.remove("error-shake"); }, 400);
      });
    });
  });

  /* ===== Confetti burst on first copy ===== */
  var confettiShown = false;
  function burstConfetti() {
    if (confettiShown) return;
    confettiShown = true;
    var confetti = document.createElement("div");
    confetti.className = "confetti";
    document.body.appendChild(confetti);
    for (var i = 0; i < 60; i++) {
      var piece = document.createElement("div");
      piece.className = "confetti-piece";
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.background = ["#336633", "#cc99cc", "#7a4a7b", "#b8d1b8"][Math.floor(Math.random() * 4)];
      piece.style.animationDelay = Math.random() * 0.5 + "s";
      piece.style.animationDuration = (1 + Math.random() * 1.5) + "s";
      confetti.appendChild(piece);
    }
    setTimeout(function () { confetti.remove(); confettiShown = false; }, 2000);
  }

  /* ===== Skeleton loader reveal ===== */
  $$(".skeleton-reveal").forEach(function (el) {
    setTimeout(function () {
      el.classList.remove("skeleton-reveal");
      el.classList.add("revealed");
      if (typeof gsap !== "undefined" && !reduceMotion) {
        gsap.from(el, { y: 20, opacity: 0, duration: 0.6, ease: "power3.out" });
      }
    }, 1200);
  });
})();
