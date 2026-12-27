/* Alarma Retos — language switcher and motion layer (vanilla JS, no tracking). */
(function () {
  'use strict';

  var STORAGE_KEY = 'alarma-retos-lang';
  var SUPPORTED = ['es', 'en'];
  var root = document.documentElement;

  var reduceMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion() {
    return !!(reduceMotionQuery && reduceMotionQuery.matches);
  }

  /* ------------------------------------------------------------------ */
  /* Language (es/en)                                                    */
  /* ------------------------------------------------------------------ */

  function normalize(value) {
    if (!value) return null;
    var lower = String(value).toLowerCase();
    if (lower.indexOf('es') === 0) return 'es';
    if (lower.indexOf('en') === 0) return 'en';
    return null;
  }

  function detectInitialLanguage() {
    try {
      var params = new URLSearchParams(window.location.search);
      var fromQuery = normalize(params.get('lang'));
      if (fromQuery) return fromQuery;
      var saved = normalize(window.localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    } catch (error) {
      /* Private browsing or blocked storage: fall back to navigator language. */
    }
    return normalize(navigator.language) || 'es';
  }

  function setTextTranslations(lang) {
    var nodes = document.querySelectorAll('[data-es][data-en]');
    for (var i = 0; i < nodes.length; i += 1) {
      var node = nodes[i];
      var value = lang === 'es' ? node.getAttribute('data-es') : node.getAttribute('data-en');
      if (value !== null) {
        node.textContent = value;
      }
    }
  }

  function setLangBlocks(lang) {
    var blocks = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < blocks.length; i += 1) {
      var block = blocks[i];
      var blockLang = block.getAttribute('data-lang');
      block.hidden = blockLang !== lang;
      block.setAttribute('lang', blockLang);
    }
  }

  function updateMeta(lang) {
    var title = root.getAttribute(lang === 'es' ? 'data-title-es' : 'data-title-en');
    if (title) document.title = title;

    var description = root.getAttribute(lang === 'es' ? 'data-desc-es' : 'data-desc-en');
    var meta = document.querySelector('meta[name="description"]');
    if (description && meta) meta.setAttribute('content', description);

    root.setAttribute('lang', lang);
    root.setAttribute('data-active-lang', lang);
  }

  function updateToggle(lang) {
    var buttons = document.querySelectorAll('[data-set-lang]');
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      var target = button.getAttribute('data-set-lang');
      button.setAttribute('aria-pressed', target === lang ? 'true' : 'false');
    }
  }

  function applyLanguage(lang) {
    if (SUPPORTED.indexOf(lang) === -1) lang = 'es';
    setLangBlocks(lang);
    setTextTranslations(lang);
    updateMeta(lang);
    updateToggle(lang);
  }

  function persistLanguage(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (error) {
      /* Ignore storage failures. */
    }
  }

  var currentLanguage = detectInitialLanguage();
  applyLanguage(currentLanguage);

  document.addEventListener('click', function (event) {
    var target = event.target.closest ? event.target.closest('[data-set-lang]') : null;
    if (!target) return;
    var lang = target.getAttribute('data-set-lang');
    if (SUPPORTED.indexOf(lang) === -1) return;
    currentLanguage = lang;
    applyLanguage(lang);
    persistLanguage(lang);
  });

  window.addEventListener('languagechange', function () {
    var hasSaved = false;
    try {
      hasSaved = !!window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      hasSaved = false;
    }
    if (!hasSaved) {
      currentLanguage = normalize(navigator.language) || 'es';
      applyLanguage(currentLanguage);
    }
  });

  /* ------------------------------------------------------------------ */
  /* Scroll-linked effects: progress bar, header state, timeline rail    */
  /* ------------------------------------------------------------------ */

  function initScrollEffects() {
    var header = document.querySelector('.site-header');
    var progressBar = document.querySelector('[data-scroll-progress]');
    var timelineFill = document.querySelector('[data-timeline-fill]');
    var timeline = timelineFill ? timelineFill.closest('[data-timeline]') : null;
    var backToTop = document.querySelector('[data-back-to-top]');
    var spyLinks = Array.prototype.slice.call(document.querySelectorAll('.site-nav a[href*="#"]'));
    var ticking = false;

    function update() {
      ticking = false;

      if (header) {
        header.classList.toggle('is-scrolled', window.scrollY > 12);
      }

      if (backToTop) {
        backToTop.classList.toggle('is-visible', window.scrollY > 640);
      }

      if (progressBar) {
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      }

      if (timelineFill && timeline) {
        if (prefersReducedMotion()) {
          timelineFill.style.transform = 'scaleY(1)';
        } else {
          var rect = timeline.getBoundingClientRect();
          var viewport = window.innerHeight || 800;
          var raw = (viewport * 0.62 - rect.top) / Math.max(1, rect.height);
          var progress = Math.min(1, Math.max(0, raw));
          timelineFill.style.transform = 'scaleY(' + progress.toFixed(4) + ')';
        }
      }

      if (spyLinks.length) {
        var viewportHeight = window.innerHeight || 800;
        var marker = viewportHeight * 0.42;
        var activeId = null;
        spyLinks.forEach(function (link) {
          var href = link.getAttribute('href') || '';
          var hashIndex = href.indexOf('#');
          if (hashIndex === -1) return;
          var section = document.getElementById(href.slice(hashIndex + 1));
          if (!section) return;
          var sectionRect = section.getBoundingClientRect();
          if (sectionRect.top <= marker && sectionRect.bottom > marker) {
            activeId = href.slice(hashIndex + 1);
          }
        });
        spyLinks.forEach(function (link) {
          var href = link.getAttribute('href') || '';
          var hashIndex = href.indexOf('#');
          var id = hashIndex === -1 ? null : href.slice(hashIndex + 1);
          var isActive = id !== null && id === activeId;
          link.classList.toggle('is-active', isActive);
          if (isActive) link.setAttribute('aria-current', 'location');
          else if (link.getAttribute('aria-current') === 'location') link.removeAttribute('aria-current');
        });
      }
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    update();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
  }

  /* ------------------------------------------------------------------ */
  /* Reveal on scroll                                                    */
  /* ------------------------------------------------------------------ */

  function initReveal() {
    var elements = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
    if (!elements.length) return;

    elements.forEach(function (element) {
      var delay = parseInt(element.getAttribute('data-delay') || '0', 10);
      if (delay > 0) {
        element.style.setProperty('--reveal-delay', delay + 'ms');
      }
    });

    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
      elements.forEach(function (element) {
        element.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px -10% 0px' }
    );

    elements.forEach(function (element) {
      observer.observe(element);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Animated counters                                                   */
  /* ------------------------------------------------------------------ */

  function initCounters() {
    var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count-to]'));
    if (!counters.length) return;

    function format(element, value) {
      var decimals = parseInt(element.getAttribute('data-decimals') || '0', 10);
      return value.toFixed(decimals);
    }

    function animate(element, target) {
      if (prefersReducedMotion()) {
        element.textContent = format(element, target);
        return;
      }

      var duration = 1300;
      var start = null;

      function step(now) {
        if (start === null) start = now;
        var progress = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = format(element, target * eased);
        if (progress < 1) {
          window.requestAnimationFrame(step);
        } else {
          element.textContent = format(element, target);
        }
      }

      window.requestAnimationFrame(step);
    }

    var targets = counters.map(function (element) {
      var parsed = parseFloat(element.getAttribute('data-count-to'));
      return isNaN(parsed) ? 0 : parsed;
    });

    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
      counters.forEach(function (element, index) {
        element.textContent = format(element, targets[index]);
      });
      return;
    }

    counters.forEach(function (element) {
      element.textContent = format(element, 0);
    });

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var index = counters.indexOf(entry.target);
            animate(entry.target, targets[index]);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );

    counters.forEach(function (element) {
      observer.observe(element);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Interactive challenge tabs                                          */
  /* ------------------------------------------------------------------ */

  function initChallengeTabs() {
    var rootEl = document.querySelector('[data-tabs]');
    if (!rootEl) return;

    var tabs = Array.prototype.slice.call(rootEl.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(rootEl.querySelectorAll('[role="tabpanel"]'));
    if (!tabs.length) return;

    var toggle = rootEl.querySelector('[data-tabs-toggle]');
    var panelsEl = rootEl.querySelector('.panels');
    var currentIndex = 0;
    var autoTimer = null;
    var userPaused = false;
    var hoverPaused = false;
    var focusPaused = false;
    var AUTOPLAY_MS = 5500;

    function canAutoplay() {
      return !prefersReducedMotion() && !userPaused && !hoverPaused && !focusPaused;
    }

    function updateToggle() {
      if (!toggle) return;
      toggle.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      var label = toggle.querySelector('span');
      if (!label) return;
      var esLabel = userPaused ? 'Reanudar recorrido' : 'Pausar recorrido';
      var enLabel = userPaused ? 'Resume tour' : 'Pause tour';
      label.setAttribute('data-es', esLabel);
      label.setAttribute('data-en', enLabel);
      label.textContent = currentLanguage === 'es' ? esLabel : enLabel;
    }

    function stopAutoplay() {
      if (autoTimer) {
        window.clearInterval(autoTimer);
        autoTimer = null;
      }
      tabs.forEach(function (tab) {
        tab.classList.remove('is-autoplay');
      });
    }

    function setActive(index, moveFocus) {
      currentIndex = (index + tabs.length) % tabs.length;

      tabs.forEach(function (tab, i) {
        var selected = i === currentIndex;
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        tab.classList.remove('is-autoplay');
      });

      panels.forEach(function (panel, i) {
        panel.hidden = i !== currentIndex;
      });

      if (canAutoplay()) {
        var activeTab = tabs[currentIndex];
        void activeTab.offsetWidth;
        activeTab.classList.add('is-autoplay');
      }

      if (moveFocus) {
        tabs[currentIndex].focus();
      }
    }

    function startAutoplay() {
      stopAutoplay();
      if (!canAutoplay()) return;

      tabs[currentIndex].classList.add('is-autoplay');
      autoTimer = window.setInterval(function () {
        setActive(currentIndex + 1, false);
      }, AUTOPLAY_MS);
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        setActive(index, false);
        startAutoplay();
      });

      tab.addEventListener('keydown', function (event) {
        var key = event.key;
        var next = null;
        if (key === 'ArrowRight' || key === 'ArrowDown') next = index + 1;
        else if (key === 'ArrowLeft' || key === 'ArrowUp') next = index - 1;
        else if (key === 'Home') next = 0;
        else if (key === 'End') next = tabs.length - 1;

        if (next !== null) {
          event.preventDefault();
          setActive(next, true);
          startAutoplay();
        }
      });
    });

    if (toggle) {
      toggle.addEventListener('click', function () {
        userPaused = !userPaused;
        updateToggle();
        if (userPaused) stopAutoplay();
        else startAutoplay();
      });
    }

    if (panelsEl) {
      panelsEl.addEventListener('pointerenter', function (event) {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        hoverPaused = true;
        stopAutoplay();
      });
      panelsEl.addEventListener('pointerleave', function (event) {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        hoverPaused = false;
        startAutoplay();
      });
    }

    rootEl.addEventListener('focusin', function (event) {
      if (event.target === toggle) {
        focusPaused = false;
        return;
      }
      focusPaused = true;
      stopAutoplay();
    });
    rootEl.addEventListener('focusout', function (event) {
      if (event.relatedTarget && rootEl.contains(event.relatedTarget)) return;
      focusPaused = false;
      startAutoplay();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    });

    updateToggle();
    setActive(0, false);
    startAutoplay();
  }

  /* ------------------------------------------------------------------ */
  /* Hero phone subtle pointer tilt (fine pointers only)                 */
  /* ------------------------------------------------------------------ */

  function initHeroTilt() {
    var stage = document.querySelector('[data-hero-parallax]');
    if (!stage || prefersReducedMotion()) return;
    if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var tilt = stage.querySelector('.phone-tilt');
    if (!tilt) return;

    stage.addEventListener('pointermove', function (event) {
      var rect = stage.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = (event.clientX - rect.left) / rect.width - 0.5;
      var py = (event.clientY - rect.top) / rect.height - 0.5;
      var rotateY = Math.max(-7, Math.min(7, px * 14));
      var rotateX = Math.max(-7, Math.min(7, -py * 14));
      tilt.style.transform =
        'rotateY(' + rotateY.toFixed(2) + 'deg) rotateX(' + rotateX.toFixed(2) + 'deg)';
    });

    stage.addEventListener('pointerleave', function () {
      tilt.style.transform = '';
    });
  }

  /* ------------------------------------------------------------------ */
  /* Small count-up inside the metrics ring                              */
  /* ------------------------------------------------------------------ */

  function initDashRing() {
    var card = document.querySelector('[data-dash-card]');
    var value = document.querySelector('[data-dash-ring-value]');
    if (!card || !value) return;

    var target = parseFloat(value.getAttribute('data-ring-target') || '87');
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      value.textContent = target.toFixed(0);
      return;
    }

    value.textContent = '0';

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          var start = null;
          var duration = 1200;
          function step(now) {
            if (start === null) start = now;
            var progress = Math.min(1, (now - start) / duration);
            var eased = 1 - Math.pow(1 - progress, 3);
            value.textContent = Math.round(target * eased).toString();
            if (progress < 1) window.requestAnimationFrame(step);
          }
          window.requestAnimationFrame(step);
        });
      },
      { threshold: 0.3 }
    );

    observer.observe(card);
  }

  /* ------------------------------------------------------------------ */
  /* Back to top + copy email helpers                                    */
  /* ------------------------------------------------------------------ */

  function initBackToTop() {
    var button = document.querySelector('[data-back-to-top]');
    if (!button) return;
    button.addEventListener('click', function () {
      try {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      } catch (error) {
        window.scrollTo(0, 0);
      }
    });
  }

  function initCopyEmail() {
    var buttons = document.querySelectorAll('[data-copy-email]');
    for (var i = 0; i < buttons.length; i += 1) {
      (function (button) {
        button.addEventListener('click', function () {
          var email = button.getAttribute('data-copy-email');
          var label = button.querySelector('span') || button;
          if (!email || !navigator.clipboard || !navigator.clipboard.writeText) return;
          navigator.clipboard
            .writeText(email)
            .then(function () {
              button.classList.add('is-copied');
              label.textContent = currentLanguage === 'es' ? 'Copiado ✓' : 'Copied ✓';
              window.setTimeout(function () {
                button.classList.remove('is-copied');
                label.textContent = currentLanguage === 'es' ? 'Copiar email' : 'Copy email';
              }, 1800);
            })
            .catch(function () {
              /* Clipboard blocked: leave the label unchanged. */
            });
        });
      })(buttons[i]);
    }
  }

  /* ------------------------------------------------------------------ */

  function init() {
    initScrollEffects();
    initReveal();
    initCounters();
    initChallengeTabs();
    initHeroTilt();
    initDashRing();
    initBackToTop();
    initCopyEmail();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
