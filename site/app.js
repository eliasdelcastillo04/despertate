/* Alarma Retos — language switcher (es/en). No tracking, no external requests. */
(function () {
  'use strict';

  var STORAGE_KEY = 'alarma-retos-lang';
  var SUPPORTED = ['es', 'en'];
  var root = document.documentElement;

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

  var current = detectInitialLanguage();
  applyLanguage(current);

  document.addEventListener('click', function (event) {
    var target = event.target.closest ? event.target.closest('[data-set-lang]') : null;
    if (!target) return;
    var lang = target.getAttribute('data-set-lang');
    if (SUPPORTED.indexOf(lang) === -1) return;
    current = lang;
    applyLanguage(lang);
    persistLanguage(lang);
  });

  // Respect system-level language changes if the visitor has no saved preference.
  window.addEventListener('languagechange', function () {
    var hasSaved = false;
    try {
      hasSaved = !!window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      hasSaved = false;
    }
    if (!hasSaved) applyLanguage(normalize(navigator.language) || 'es');
  });
})();
