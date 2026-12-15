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
    setNote("Playing the YouTube demo. The embed only loads when you press play.");
  }

  function mountLocal(start) {
    if (!config.launchFilm) {
      setNote("The launch film is being prepared. The interface preview above is real.");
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
      setNote("The launch film is still being prepared. The interface preview above is real.");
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
    setNote("Playing the self-hosted launch film. No embed, no third-party request.");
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
})();
