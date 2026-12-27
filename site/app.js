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

  function syncLanguageToURL(lang) {
    try {
      var url = new URL(window.location.href);
      if (lang === 'en') url.searchParams.set('lang', 'en');
      else url.searchParams.delete('lang');
      window.history.replaceState(null, '', url.toString());
    } catch (error) {
      /* History API unavailable: ignore. */
    }
  }

  var currentLanguage = detectInitialLanguage();
  applyLanguage(currentLanguage);
  syncLanguageToURL(currentLanguage);

  document.addEventListener('click', function (event) {
    var target = event.target.closest ? event.target.closest('[data-set-lang]') : null;
    if (!target) return;
    var lang = target.getAttribute('data-set-lang');
    if (SUPPORTED.indexOf(lang) === -1) return;
    currentLanguage = lang;
    applyLanguage(lang);
    persistLanguage(lang);
    syncLanguageToURL(lang);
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
      syncLanguageToURL(currentLanguage);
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
    var mobileCta = document.querySelector('[data-mobile-cta]');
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

      if (mobileCta) {
        var ctaDismissed = false;
        try {
          ctaDismissed = window.sessionStorage.getItem('alarma-cta-dismissed') === '1';
        } catch (error) {
          ctaDismissed = false;
        }
        var viewportH = window.innerHeight || 800;
        var docH = document.documentElement.scrollHeight;
        var showCta =
          !ctaDismissed &&
          window.innerWidth <= 760 &&
          window.scrollY > viewportH * 0.4 &&
          window.scrollY + viewportH < docH - 260;
        mobileCta.classList.toggle('is-visible', showCta);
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
  /* Light / dark theme toggle (persisted in localStorage)               */
  /* ------------------------------------------------------------------ */

  function initThemeToggle() {
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    if (!buttons.length) return;

    function isDark() {
      return document.documentElement.getAttribute('data-theme') === 'dark';
    }

    function syncButtons() {
      for (var i = 0; i < buttons.length; i += 1) {
        buttons[i].setAttribute('aria-pressed', isDark() ? 'true' : 'false');
      }
    }

    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener('click', function () {
        if (isDark()) document.documentElement.removeAttribute('data-theme');
        else document.documentElement.setAttribute('data-theme', 'dark');
        try {
          window.localStorage.setItem('alarma-theme', isDark() ? 'dark' : 'light');
        } catch (error) {
          /* Ignore storage failures. */
        }
        syncButtons();
      });
    }

    syncButtons();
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

  function fallbackCopyText(text) {
    try {
      var textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      var ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopyText(text);
      });
    }
    return fallbackCopyText(text);
  }

  function initCopyEmail() {
    var buttons = document.querySelectorAll('[data-copy-email]');
    for (var i = 0; i < buttons.length; i += 1) {
      (function (button) {
        button.addEventListener('click', function () {
          var email = button.getAttribute('data-copy-email');
          var label = button.querySelector('span') || button;
          if (!email) return;
          copyTextToClipboard(email)
            .then(function () {
              button.classList.add('is-copied');
              label.textContent = currentLanguage === 'es' ? 'Copiado ✓' : 'Copied ✓';
              window.setTimeout(function () {
                button.classList.remove('is-copied');
                label.textContent = currentLanguage === 'es' ? 'Copiar email' : 'Copy email';
              }, 1800);
            })
            .catch(function () {
              label.textContent = currentLanguage === 'es' ? 'No se pudo copiar' : 'Copy failed';
              window.setTimeout(function () {
                label.textContent = currentLanguage === 'es' ? 'Copiar email' : 'Copy email';
              }, 1800);
            });
        });
      })(buttons[i]);
    }
  }

  function initMobileCTA() {
    var cta = document.querySelector('[data-mobile-cta]');
    if (!cta) return;
    var closeBtn = cta.querySelector('[data-mobile-cta-close]');
    if (!closeBtn) return;
    closeBtn.addEventListener('click', function () {
      try {
        window.sessionStorage.setItem('alarma-cta-dismissed', '1');
      } catch (error) {
        /* Ignore storage failures. */
      }
      cta.classList.remove('is-visible');
    });
  }

  /* ------------------------------------------------------------------ */
  /* Support FAQ search + category filters                               */
  /* ------------------------------------------------------------------ */

  function initSupportFaq() {
    var toolsList = document.querySelectorAll('[data-support-tools]');
    if (!toolsList.length) return;

    for (var i = 0; i < toolsList.length; i += 1) {
      (function (tools) {
        var scope = tools.closest('[data-lang]') || tools.parentElement;
        if (!scope) return;
        var search = tools.querySelector('[data-faq-search]');
        var chips = Array.prototype.slice.call(tools.querySelectorAll('[data-faq-chip]'));
        var empty = scope.querySelector('[data-faq-empty]');
        var groups = Array.prototype.slice.call(scope.querySelectorAll('.faq-group'));
        var activeCategory = 'all';

        function applyFilter() {
          var query = search ? search.value.trim().toLowerCase() : '';
          var anyVisible = false;

          groups.forEach(function (group) {
            var category = group.getAttribute('data-faq-category') || 'all';
            var categoryMatches = activeCategory === 'all' || category === activeCategory;
            var groupHasVisible = false;

            Array.prototype.forEach.call(group.querySelectorAll('details.faq-item'), function (item) {
              var text = (item.textContent || '').toLowerCase();
              var matches = categoryMatches && (!query || text.indexOf(query) !== -1);
              item.hidden = !matches;
              if (matches) groupHasVisible = true;
            });

            group.hidden = !groupHasVisible;
            if (groupHasVisible) anyVisible = true;
          });

          if (empty) empty.hidden = anyVisible;
        }

        if (search) search.addEventListener('input', applyFilter);

        chips.forEach(function (chip) {
          chip.addEventListener('click', function () {
            activeCategory = chip.getAttribute('data-faq-chip') || 'all';
            chips.forEach(function (other) {
              other.setAttribute('aria-pressed', other === chip ? 'true' : 'false');
            });
            applyFilter();
          });
        });

        applyFilter();
      })(toolsList[i]);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Interactive challenge demos                                         */
  /* ------------------------------------------------------------------ */

  function setLocalizedText(element, es, en) {
    if (!element) return;
    element.setAttribute('data-es', es);
    element.setAttribute('data-en', en);
    element.textContent = currentLanguage === 'es' ? es : en;
  }

  function updateDemoStatus(root, es, en, kind) {
    var status = root.querySelector('[data-demo-status]');
    if (!status) return;
    setLocalizedText(status, es, en);
    status.classList.remove('is-success', 'is-error');
    if (kind) status.classList.add(kind);
  }

  function initMathDemo(root) {
    var options = Array.prototype.slice.call(root.querySelectorAll('.demo-math-opt'));
    var reset = root.querySelector('[data-demo-reset]');
    var card = root.querySelector('.demo-math-card');
    var solved = false;

    function resetMath() {
      solved = false;
      options.forEach(function (option) {
        option.disabled = false;
        option.classList.remove('correct', 'is-wrong');
      });
      if (reset) reset.hidden = true;
      if (card) card.classList.remove('is-shaking');
      updateDemoStatus(root, '¿Cuál es la respuesta correcta?', 'Which answer is correct?', null);
    }

    options.forEach(function (option) {
      option.addEventListener('click', function () {
        if (solved) return;
        if (option.hasAttribute('data-correct')) {
          solved = true;
          option.classList.add('correct');
          options.forEach(function (other) {
            other.disabled = true;
          });
          if (reset) reset.hidden = false;
          updateDemoStatus(root, '¡Correcto! Reto superado.', 'Correct! Challenge complete.', 'is-success');
        } else {
          option.classList.add('is-wrong');
          if (card) {
            card.classList.remove('is-shaking');
            void card.offsetWidth;
            card.classList.add('is-shaking');
          }
          updateDemoStatus(root, 'Casi. Inténtalo de nuevo.', 'Almost. Try again.', 'is-error');
          window.setTimeout(function () {
            option.classList.remove('is-wrong');
          }, 500);
        }
      });
    });

    if (reset) reset.addEventListener('click', resetMath);
  }

  function initShakeDemo(root) {
    var progress = 0;
    var completed = false;
    var motionAttached = false;
    var lastShake = 0;
    var bar = root.querySelector('[data-demo-bar]');
    var action = root.querySelector('[data-demo-action]');
    var sensorBtn = root.querySelector('[data-demo-sensor]');
    var reset = root.querySelector('[data-demo-reset]');

    function render() {
      if (bar) bar.style.setProperty('--progress', String(progress));
      if (action) action.disabled = completed;
    }

    function detachSensor() {
      if (motionAttached) {
        window.removeEventListener('devicemotion', onMotion);
        motionAttached = false;
      }
    }

    function complete() {
      completed = true;
      progress = 1;
      render();
      if (reset) reset.hidden = false;
      updateDemoStatus(root, '¡Reto superado!', 'Challenge complete!', 'is-success');
      detachSensor();
    }

    function addProgress(amount) {
      if (completed) return;
      progress = Math.min(1, progress + amount);
      render();
      if (progress >= 1) complete();
    }

    function resetShake() {
      completed = false;
      progress = 0;
      render();
      if (reset) reset.hidden = true;
      updateDemoStatus(root, 'Pulsa para simular una sacudida', 'Tap to simulate a shake', null);
    }

    function onMotion(event) {
      var acceleration = event.accelerationIncludingGravity || event.acceleration;
      if (!acceleration) return;
      var magnitude =
        Math.abs(acceleration.x || 0) + Math.abs(acceleration.y || 0) + Math.abs(acceleration.z || 0);
      var now = Date.now();
      if (magnitude > 20 && now - lastShake > 120) {
        lastShake = now;
        addProgress(0.12);
        if (!completed) {
          updateDemoStatus(root, '¡Eso es! Sigue así…', "That's it! Keep going…", null);
        }
      }
    }

    if (action) {
      action.addEventListener('click', function () {
        if (completed) return;
        addProgress(0.2);
        if (!completed) updateDemoStatus(root, 'Sigue sacudiendo…', 'Keep shaking…', null);
      });
    }

    if (reset) reset.addEventListener('click', resetShake);

    if (
      sensorBtn &&
      typeof window.DeviceMotionEvent !== 'undefined' &&
      typeof window.DeviceMotionEvent.requestPermission === 'function' &&
      (navigator.maxTouchPoints || 0) > 0
    ) {
      sensorBtn.hidden = false;
      sensorBtn.addEventListener('click', function () {
        window.DeviceMotionEvent.requestPermission()
          .then(function (state) {
            if (state === 'granted') {
              motionAttached = true;
              window.addEventListener('devicemotion', onMotion);
              sensorBtn.hidden = true;
              updateDemoStatus(root, 'Sensor activo: sacude el iPhone.', 'Sensor active: shake your iPhone.', null);
            } else {
              updateDemoStatus(
                root,
                'Permiso de movimiento denegado. Usa el botón de simular.',
                'Motion permission denied. Use the simulate button.',
                'is-error'
              );
            }
          })
          .catch(function () {
            updateDemoStatus(
              root,
              'No se pudo activar el sensor. Usa el botón de simular.',
              'Could not enable the sensor. Use the simulate button.',
              'is-error'
            );
          });
      });
    }

    render();
  }

  function initMemoryDemo(root) {
    var tiles = Array.prototype.slice.call(root.querySelectorAll('.mem-tile'));
    var action = root.querySelector('[data-demo-action]');
    var reset = root.querySelector('[data-demo-reset]');
    var sequence = [0, 2, 1, 3];
    var step = 0;
    var playing = false;
    var inputEnabled = false;
    var timers = [];

    function clearTimers() {
      timers.forEach(function (timer) {
        window.clearTimeout(timer);
      });
      timers = [];
    }

    function lightTile(index, duration, cls) {
      var tile = tiles[index];
      if (!tile) return;
      var className = cls || 'is-lit';
      tile.classList.add(className);
      timers.push(
        window.setTimeout(function () {
          tile.classList.remove(className);
        }, duration)
      );
    }

    function resetMemory() {
      clearTimers();
      step = 0;
      playing = false;
      inputEnabled = false;
      tiles.forEach(function (tile) {
        tile.classList.remove('is-lit', 'is-wrong');
      });
      if (reset) reset.hidden = true;
      if (action) {
        action.disabled = false;
        setLocalizedText(action, 'Reproducir secuencia', 'Play sequence');
      }
      updateDemoStatus(root, 'Pulsa reproducir y repite la secuencia', 'Press play and repeat the sequence', null);
    }

    function playSequence() {
      clearTimers();
      step = 0;
      inputEnabled = false;
      playing = true;
      tiles.forEach(function (tile) {
        tile.classList.remove('is-lit', 'is-wrong');
      });
      if (reset) reset.hidden = true;
      if (action) {
        action.disabled = true;
        setLocalizedText(action, 'Reproduciendo…', 'Playing…');
      }
      updateDemoStatus(root, 'Observa la secuencia…', 'Watch the sequence…', null);

      sequence.forEach(function (tileIndex, index) {
        timers.push(
          window.setTimeout(function () {
            lightTile(tileIndex, 380);
          }, 300 + index * 560)
        );
      });

      timers.push(
        window.setTimeout(function () {
          playing = false;
          inputEnabled = true;
          if (action) {
            action.disabled = false;
            setLocalizedText(action, 'Repetir', 'Replay');
          }
          updateDemoStatus(root, 'Ahora repítela en orden.', 'Now repeat it in order.', null);
        }, 300 + sequence.length * 560 + 150)
      );
    }

    tiles.forEach(function (tile, index) {
      tile.addEventListener('click', function () {
        if (!inputEnabled) {
          updateDemoStatus(root, 'Primero pulsa reproducir.', 'Press play first.', null);
          return;
        }
        if (index === sequence[step]) {
          step += 1;
          lightTile(index, 200);
          if (step >= sequence.length) {
            inputEnabled = false;
            if (reset) reset.hidden = false;
            updateDemoStatus(root, '¡Secuencia correcta! Reto superado.', 'Correct sequence! Challenge complete.', 'is-success');
          }
        } else {
          tile.classList.add('is-wrong');
          timers.push(
            window.setTimeout(function () {
              tile.classList.remove('is-wrong');
            }, 450)
          );
          step = 0;
          updateDemoStatus(root, 'Secuencia incorrecta. Inténtalo de nuevo.', 'Wrong sequence. Try again.', 'is-error');
        }
      });
    });

    if (action) {
      action.addEventListener('click', function () {
        if (!playing) playSequence();
      });
    }
    if (reset) reset.addEventListener('click', resetMemory);

    resetMemory();
  }

  function initTapsDemo(root) {
    var button = root.querySelector('[data-tap-button]');
    var bar = root.querySelector('[data-demo-bar]');
    var reset = root.querySelector('[data-demo-reset]');
    var counter = root.querySelector('[data-demo-counter]');
    var goal = 12;
    var progress = 0;
    var completed = false;
    var decayTimer = null;

    function render() {
      if (bar) bar.style.setProperty('--progress', String(progress));
      if (counter) counter.textContent = Math.round(progress * goal) + '/' + goal;
    }

    function stopDecay() {
      if (decayTimer) {
        window.clearInterval(decayTimer);
        decayTimer = null;
      }
    }

    function startDecay() {
      if (decayTimer) return;
      decayTimer = window.setInterval(function () {
        if (completed || progress <= 0) {
          stopDecay();
          return;
        }
        progress = Math.max(0, progress - 0.025);
        render();
      }, 120);
    }

    function resetTaps() {
      stopDecay();
      completed = false;
      progress = 0;
      render();
      if (button) button.disabled = false;
      if (reset) reset.hidden = true;
      updateDemoStatus(root, 'Toca rápido hasta llenar la barra', 'Tap fast to fill the bar', null);
    }

    if (button) {
      button.addEventListener('click', function () {
        if (completed) return;
        progress = Math.min(1, progress + 1 / goal);
        render();
        if (progress >= 1) {
          completed = true;
          stopDecay();
          button.disabled = true;
          if (reset) reset.hidden = false;
          updateDemoStatus(root, '¡Reto superado!', 'Challenge complete!', 'is-success');
        } else {
          startDecay();
        }
      });
    }

    if (reset) reset.addEventListener('click', resetTaps);
    resetTaps();
  }

  function initHoldDemo(root) {
    var button = root.querySelector('[data-hold-button]');
    var ring = root.querySelector('[data-hold-ring]');
    var time = root.querySelector('[data-hold-time]');
    var reset = root.querySelector('[data-demo-reset]');
    var DURATION = 3000;
    var startTime = null;
    var raf = null;
    var holding = false;
    var completed = false;

    function setProgress(value) {
      if (ring) ring.style.strokeDashoffset = String(409 * (1 - value));
      if (time) time.textContent = String(Math.max(0, Math.ceil((1 - value) * 3)));
    }

    function tick(now) {
      if (!holding) return;
      if (startTime === null) startTime = now;
      var progress = Math.min(1, (now - startTime) / DURATION);
      setProgress(progress);
      if (progress >= 1) {
        completed = true;
        holding = false;
        raf = null;
        if (reset) reset.hidden = false;
        updateDemoStatus(root, '¡Reto superado!', 'Challenge complete!', 'is-success');
        return;
      }
      raf = window.requestAnimationFrame(tick);
    }

    function begin(event) {
      if (completed || holding) return;
      if (event && event.type === 'keydown') {
        if (event.repeat) return;
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
      }
      holding = true;
      startTime = null;
      updateDemoStatus(root, 'No sueltes…', 'Don’t let go…', null);
      raf = window.requestAnimationFrame(tick);
    }

    function cancel(event) {
      if (!holding || completed) return;
      if (event && event.type === 'keyup' && event.key !== ' ' && event.key !== 'Enter') return;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
      holding = false;
      setProgress(0);
      updateDemoStatus(root, '¡No sueltes! Vuelve a intentarlo.', 'Don’t let go! Try again.', 'is-error');
    }

    function resetHold() {
      completed = false;
      holding = false;
      startTime = null;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
      setProgress(0);
      if (reset) reset.hidden = true;
      updateDemoStatus(root, 'Mantén pulsado 3 segundos', 'Hold for 3 seconds', null);
    }

    if (button) {
      button.addEventListener('pointerdown', function (event) {
        try {
          button.setPointerCapture(event.pointerId);
        } catch (error) {
          /* Ignore capture failures. */
        }
        begin(event);
      });
      button.addEventListener('pointerup', cancel);
      button.addEventListener('pointercancel', cancel);
      button.addEventListener('lostpointercapture', function () {
        if (holding) cancel();
      });
      button.addEventListener('keydown', begin);
      button.addEventListener('keyup', cancel);
      button.addEventListener('contextmenu', function (event) {
        event.preventDefault();
      });
    }

    if (reset) reset.addEventListener('click', resetHold);
    resetHold();
  }

  function initInteractiveDemos() {
    var demos = document.querySelectorAll('[data-demo]');
    for (var i = 0; i < demos.length; i += 1) {
      var root = demos[i];
      var kind = root.getAttribute('data-demo');
      if (kind === 'math') initMathDemo(root);
      else if (kind === 'shake') initShakeDemo(root);
      else if (kind === 'memory') initMemoryDemo(root);
      else if (kind === 'taps') initTapsDemo(root);
      else if (kind === 'hold') initHoldDemo(root);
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
    initMobileCTA();
    initSupportFaq();
    initInteractiveDemos();
    initThemeToggle();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
