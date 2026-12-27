#!/usr/bin/env node
/* Automated QA for the Alarma Retos public site.
 * Static checks always run; browser checks run when Chrome/Chromium is available.
 * Usage: node scripts/check-site.mjs
 */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_site');
const PAGES = ['index.html', 'privacy.html', 'support.html', 'terms.html'];

const failures = [];
const passes = [];
function check(condition, label, detail) {
  if (condition) {
    passes.push(label);
    console.log(`  PASS  ${label}`);
  } else {
    failures.push(detail ? `${label}: ${detail}` : label);
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
    }
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ */
/* 1. Build + static checks                                            */
/* ------------------------------------------------------------------ */
console.log('Building site...');
execFileSync('bash', [path.join(ROOT, 'scripts', 'build-site.sh')], { stdio: 'inherit' });

console.log('\nStatic checks');
function findHashed(dir, prefix, ext) {
  const abs = path.join(OUT, dir);
  const files = fs.readdirSync(abs).filter((f) => f.startsWith(prefix + '.') && f.endsWith(ext));
  return files[0] || null;
}
const cssFile = findHashed('.', 'styles', '.css');
const jsFile = findHashed('.', 'app', '.js');
const faviconFile = path.join('assets', findHashed('assets', 'favicon', '.svg') || '');
const ogFile = path.join('assets', findHashed('assets', 'og-image', '.png') || '');

check(!!cssFile, 'fingerprinted stylesheet exists', cssFile || 'missing');
check(!!jsFile, 'fingerprinted script exists', jsFile || 'missing');
check(fs.existsSync(path.join(OUT, faviconFile)), 'fingerprinted favicon exists', faviconFile);
check(fs.existsSync(path.join(OUT, ogFile)), 'fingerprinted OG image exists', ogFile);

for (const extra of ['404.html', 'robots.txt', 'sitemap.xml']) {
  check(fs.existsSync(path.join(OUT, extra)), `extra file exists: ${extra}`);
}

const idsByPage = {};
for (const page of PAGES) {
  const html = fs.readFileSync(path.join(OUT, page), 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  idsByPage[page] = ids;
  check(html.includes(cssFile), `${page} references fingerprinted CSS`);
  check(html.includes(jsFile), `${page} references fingerprinted JS`);
  check(html.includes(faviconFile.split(path.sep).join('/')), `${page} references fingerprinted favicon`);
  check(html.includes(ogFile.split(path.sep).join('/')), `${page} references fingerprinted OG image`);
  check(!/(href|src)="(styles\.css|app\.js)"/.test(html), `${page} has no un-fingerprinted refs`);
  check(html.includes('<link rel="canonical"'), `${page} has canonical link`);
  check(html.includes('property="og:image"'), `${page} has og:image`);
  check(html.includes('name="twitter:card"'), `${page} has twitter card`);
  check(html.includes('data-back-to-top'), `${page} has back-to-top control`);
  check(html.includes('classList.add(\'js\')'), `${page} enables progressive enhancement class`);

  const svgs = [...html.matchAll(/<svg\b[^>]*>/g)].map((m) => m[0]);
  const missingDims = svgs.filter((tag) => !/\swidth="/.test(tag) || !/\sheight="/.test(tag) || !/focusable="false"/.test(tag));
  check(missingDims.length === 0, `${page} SVGs have explicit size + focusable=false`, `${missingDims.length} bad`);
}

// Internal links and anchors
for (const page of PAGES) {
  const html = fs.readFileSync(path.join(OUT, page), 'utf8');
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  for (const href of hrefs) {
    if (/^(https?:|mailto:)/.test(href)) continue;
    const [target, fragment] = href.split('#');
    const targetPage = target || page;
    if (!fs.existsSync(path.join(OUT, targetPage))) {
      check(false, `${page} link exists`, href);
      continue;
    }
    if (fragment && idsByPage[targetPage] && !idsByPage[targetPage].has(fragment)) {
      check(false, `${page} anchor exists`, href);
    }
  }
}
check(true, 'internal links and anchors verified');

const indexHtmlOut = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
check(indexHtmlOut.includes('application/ld+json'), 'index has JSON-LD structured data');
check(indexHtmlOut.includes('data-tabs-toggle'), 'index has autoplay pause/resume control');
const supportHtmlOut = fs.readFileSync(path.join(OUT, 'support.html'), 'utf8');
check((supportHtmlOut.match(/data-copy-email=/g) || []).length === 2, 'support has copy-email buttons (es/en)');

/* ------------------------------------------------------------------ */
/* 2. Browser checks (headless Chrome over CDP)                        */
/* ------------------------------------------------------------------ */
function resolveChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

const chromePath = resolveChrome();
if (!chromePath) {
  console.log('\nBrowser checks skipped: Chrome/Chromium not found (set CHROME_PATH).');
  finish();
} else {
  await runBrowserChecks();
  finish();
}

function finish() {
  console.log(`\n${passes.length} passed, ${failures.length} failed`);
  if (failures.length) {
    console.error('FAILURES:\n - ' + failures.join('\n - '));
    process.exit(1);
  }
}

async function runBrowserChecks() {
  console.log('\nBrowser checks (headless Chrome)');
  const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.txt': 'text/plain; charset=utf-8',
    '.xml': 'application/xml; charset=utf-8',
  };
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const filePath = path.join(OUT, rel);
    if (!filePath.startsWith(OUT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(fs.readFileSync(filePath));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/`;

  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'alarma-site-check-'));
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${profileDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  const cleanup = async () => {
    try { chrome.kill('SIGKILL'); } catch {}
    await new Promise((resolve) => server.close(resolve));
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
  };

  try {
    // Wait for DevTools port file
    const portFile = path.join(profileDir, 'DevToolsActivePort');
    let devtoolsPort = null;
    for (let i = 0; i < 80; i += 1) {
      if (fs.existsSync(portFile)) {
        devtoolsPort = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
        break;
      }
      await sleep(100);
    }
    if (!devtoolsPort) throw new Error('Chrome DevTools port not available');
    const BASE = `http://127.0.0.1:${devtoolsPort}`;

    async function openPage(url, { width, height, mobile, reduced = false }) {
      const res = await fetch(`${BASE}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' });
      const info = await res.json();
      const ws = new WebSocket(info.webSocketDebuggerUrl);
      let nextId = 0;
      const pending = new Map();
      const errors = [];
      ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.id && pending.has(message.id)) {
          pending.get(message.id)(message.error ? { error: message.error } : message.result);
          pending.delete(message.id);
        } else if (message.method === 'Runtime.exceptionThrown') {
          errors.push(message.params.exceptionDetails?.text || 'exception');
        } else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
          errors.push(message.params.entry.text);
        }
      };
      await new Promise((resolve) => (ws.onopen = resolve));
      const send = (method, params = {}) =>
        new Promise((resolve) => {
          const id = ++nextId;
          pending.set(id, resolve);
          ws.send(JSON.stringify({ id, method, params }));
        });
      await send('Page.enable');
      await send('Runtime.enable');
      await send('Log.enable');
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile });
      if (reduced) {
        await send('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
        });
      }
      await send('Page.navigate', { url });
      await sleep(1300);
      const evalJS = async (expression) => {
        const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
        return r && r.result ? r.result.value : r;
      };
      return {
        evalJS,
        errors,
        close: () => fetch(`${BASE}/json/close/${info.id}`),
      };
    }

    // Every page: desktop + mobile renders, no overflow, no oversized icons, no errors
    for (const page of PAGES) {
      for (const viewport of [
        { name: 'desktop', width: 1440, height: 900, mobile: false },
        { name: 'mobile', width: 390, height: 844, mobile: true },
      ]) {
        const tab = await openPage(baseUrl + page + '?lang=es', viewport);
        const state = await tab.evalJS(`(() => {
          const vw = window.innerWidth;
          const isDiagram = (el) => el.closest('.demo') || el.closest('.dash-ring-wrap');
          const bigIcons = [];
          document.querySelectorAll('svg').forEach((el) => {
            if (isDiagram(el)) return;
            const style = getComputedStyle(el);
            if (style.display === 'none') return;
            const r = el.getBoundingClientRect();
            if (r.width > 0 && (r.width > 56 || r.height > 56)) {
              bigIcons.push({ cls: el.getAttribute('class') || '', w: Math.round(r.width), h: Math.round(r.height) });
            }
          });
          const brokenImages = Array.from(document.querySelectorAll('img'))
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.getAttribute('src'));
          return {
            title: document.title,
            lang: document.documentElement.lang,
            overflow: document.documentElement.scrollWidth > vw + 1,
            bigIcons,
            brokenImages,
            backToTop: !!document.querySelector('[data-back-to-top]')
          };
        })()`);
        const tag = `${page} [${viewport.name}]`;
        check(!!state.title, `${tag} has title`);
        check(state.lang === 'es', `${tag} language applied`, state.lang);
        check(!state.overflow, `${tag} no horizontal overflow`, JSON.stringify(state));
        check(state.bigIcons.length === 0, `${tag} icons are bounded`, JSON.stringify(state.bigIcons));
        check(state.brokenImages.length === 0, `${tag} all images load`, JSON.stringify(state.brokenImages));
        check(state.backToTop, `${tag} back-to-top present`);
        check(tab.errors.length === 0, `${tag} no console/runtime errors`, tab.errors.join('; '));
        await tab.close();
      }
    }

    // Landing interactions (desktop)
    {
      const tab = await openPage(baseUrl + 'index.html?lang=es', { width: 1440, height: 900, mobile: false });
      // Progressive scroll to trigger every reveal
      const pageHeight = await tab.evalJS('document.documentElement.scrollHeight');
      for (let y = 0; y <= pageHeight; y += 480) {
        await tab.evalJS(`window.scrollTo(0, ${y})`);
        await sleep(90);
      }
      await sleep(700);
      const reveals = await tab.evalJS(`({
        hidden: document.querySelectorAll('[data-reveal]:not(.is-visible)').length,
        total: document.querySelectorAll('[data-reveal]').length,
        backVisible: document.querySelector('[data-back-to-top]').classList.contains('is-visible'),
        progress: document.querySelector('[data-scroll-progress]').style.transform
      })`);
      check(reveals.hidden === 0, 'all reveals become visible after full scroll', JSON.stringify(reveals));
      check(reveals.backVisible, 'back-to-top appears after scrolling');
      check(/scaleX\(/.test(reveals.progress), 'scroll progress updates', reveals.progress);

      // Tabs: click + keyboard + pause toggle
      const tabsState = await tab.evalJS(`(() => {
        document.querySelector('#retos').scrollIntoView({ block: 'center', behavior: 'instant' });
        const shakeTab = document.querySelector('#tab-shake');
        shakeTab.click();
        const afterClick = {
          selected: shakeTab.getAttribute('aria-selected'),
          shakeHidden: document.querySelector('#panel-shake').hidden,
          mathHidden: document.querySelector('#panel-math').hidden
        };
        shakeTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        const afterEnd = {
          selected: document.querySelector('#tab-hold').getAttribute('aria-selected'),
          holdHidden: document.querySelector('#panel-hold').hidden
        };
        const toggle = document.querySelector('[data-tabs-toggle]');
        toggle.click();
        const paused = { pressed: toggle.getAttribute('aria-pressed'), label: toggle.querySelector('span').textContent };
        toggle.click();
        const resumed = { pressed: toggle.getAttribute('aria-pressed'), label: toggle.querySelector('span').textContent };
        return { afterClick, afterEnd, paused, resumed };
      })()`);
      check(
        tabsState.afterClick.selected === 'true' &&
          tabsState.afterClick.shakeHidden === false &&
          tabsState.afterClick.mathHidden === true,
        'challenge tab click switches panel',
        JSON.stringify(tabsState.afterClick)
      );
      check(
        tabsState.afterEnd.selected === 'true' && tabsState.afterEnd.holdHidden === false,
        'challenge tabs support keyboard End',
        JSON.stringify(tabsState.afterEnd)
      );
      check(
        tabsState.paused.pressed === 'true' && /Reanudar/.test(tabsState.paused.label),
        'autoplay pause button switches to resume',
        JSON.stringify(tabsState.paused)
      );
      check(
        tabsState.resumed.pressed === 'false' && /Pausar/.test(tabsState.resumed.label),
        'autoplay resume button switches back',
        JSON.stringify(tabsState.resumed)
      );

      // Language toggle + scrollspy
      const langState = await tab.evalJS(`(() => {
        document.querySelector('[data-set-lang="en"]').click();
        const en = { lang: document.documentElement.lang, title: document.title, toggleLabel: document.querySelector('[data-tabs-toggle] span').textContent };
        document.querySelector('[data-set-lang="es"]').click();
        const es = { lang: document.documentElement.lang };
        return { en, es };
      })()`);
      check(langState.en.lang === 'en' && /Wake up/.test(langState.en.title), 'language switch updates document', JSON.stringify(langState.en));
      check(langState.es.lang === 'es', 'language switch back to Spanish');

      // Back-to-top click scrolls to top
      await tab.evalJS(`document.querySelector('[data-back-to-top]').click()`);
      await sleep(1000);
      const scrollY = await tab.evalJS('window.scrollY');
      check(scrollY < 60, 'back-to-top scrolls to the top', `scrollY=${scrollY}`);
      check(tab.errors.length === 0, 'landing has no console/runtime errors', tab.errors.join('; '));
      await tab.close();
    }

    // Reduced motion
    {
      const tab = await openPage(baseUrl + 'index.html?lang=es', {
        width: 1440,
        height: 900,
        mobile: false,
        reduced: true,
      });
      const rm = await tab.evalJS(`({
        hiddenReveals: document.querySelectorAll('[data-reveal]:not(.is-visible)').length,
        autoplay: document.querySelectorAll('.tab-btn.is-autoplay').length,
        toggleDisplay: getComputedStyle(document.querySelector('[data-tabs-toggle]')).display,
        counters: Array.from(document.querySelectorAll('[data-count-to]')).map((e) => e.textContent),
        ring: document.querySelector('[data-dash-ring-value]').textContent,
        timeline: getComputedStyle(document.querySelector('[data-timeline-fill]')).transform
      })`);
      check(rm.hiddenReveals === 0, 'reduced motion reveals everything immediately', JSON.stringify(rm));
      check(rm.autoplay === 0, 'reduced motion disables tab autoplay');
      check(rm.toggleDisplay === 'none', 'reduced motion hides autoplay toggle');
      check(rm.counters.join(',') === '100,0,0,0' && rm.ring === '87', 'reduced motion shows final counter values', JSON.stringify(rm));
      await tab.close();
    }

    // 404 page is self-contained
    {
      const res = await fetch(baseUrl + '404.html');
      const html = await res.text();
      check(res.status === 200 && html.includes('/despertate/'), '404 page is self-contained');
    }
  } catch (error) {
    check(false, 'browser checks completed', error && error.message ? error.message : String(error));
  } finally {
    await cleanup();
  }
}
