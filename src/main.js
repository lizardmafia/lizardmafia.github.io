//#region Errors
window.onerror = function (message, source, line, column, error) {
  let msg = message;

  if (error && error.stack) {
    msg += `\n${error.stack}`;
  } else {
    msg += `\n@${source}:${line}:${column}`;
  }

  logger.error(msg);
  return true;
};

window.onunhandledrejection = function (event) {
  const err = event.reason;

  let msg = err && err.message ? err.message : String(err);

  if (err && err.stack) {
    msg += `\n${err.stack}`;
  }

  logger.error(msg);
};
//#endregion

//#region Loader
const LOAD_TIMEOUT_MS = 4000;
// Per-boot cache tag, NOT Date.now(): a retry must be served from cache or the
// 10 s budget is spent before the chain starts. Bumped only on a fresh page.
const CACHE_TAG = (function () {
  let t = sessionStorage.getItem('eln.tag');
  if (!t) {
    t = String(Date.now());
    sessionStorage.setItem('eln.tag', t);
  }
  return t;
})();

const T_BUDGET_MS = 10000;
const T_START = performance.now();
const elapsed = () => performance.now() - T_START;
const ATTEMPT_CAP = 4;
let attempt_no = Number(sessionStorage.getItem('eln.attempt') || 0);

const PAYLOAD_URL = 'https://raw.githubusercontent.com/BreadJS/elnino/main/payloads/pldmgr_v0.6.6.elf';

// Base URL for the rest of the src/ chain. Derived from where main.js itself
// was loaded from, so if index.html fell back to the GitHub Pages copy of
// main.js, its dependencies are pulled from the same origin rather than from
// the (possibly broken) host the page is served on.
const CHAIN_BASE = (function () {
  const self = document.currentScript && document.currentScript.src;
  const m = self && self.match(/^(.*\/)src\/main\.js(?:\?.*)?$/);
  return m ? m[1] : '';
})();

function load_script(src) {
  if (CHAIN_BASE && src.indexOf('://') === -1) {
    src = CHAIN_BASE + src;
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timeout loading script: ${src}`));
    }, LOAD_TIMEOUT_MS);

    function cleanup() {
      clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
      script.remove();
    }

    script.src = src.includes('?') ? src : `${src}?v=${CACHE_TAG}`;
    script.onload = () => {
      cleanup();
      resolve();
    };
    script.onerror = () => {
      cleanup();
      reject(new Error(`Failed to load script: ${src}`));
    };

    document.head.appendChild(script);
  });
}
//#endregion

//#region Retry
// Failure classes and how each is recovered. 0 reloads = cheap in-page retry.
// 2 = give up after the second, because a reload cannot respawn SceNKWebProcess.
const CLASS_RELOAD = { E_WK: 1, E_HEAP: 1, E_OFF: 1, E_OBS: 2, E_SLIDE: 0, E_LOAD: 0 };

// Verdict string -> class. The chain settles with a verdict rather than throwing,
// so this is what makes the retry layer engage on real failures.
function classify(verdict) {
  const v = String(verdict || '');
  if (v.includes('no-observer-client')) return 'E_OBS';
  if (v.includes('TIMEOUT')) return 'E_WALL';
  if (/^INVALID_|^BAD_|MISMATCH|DRIFT|CONTENT_PRE|_PRE_/.test(v)) return 'E_OFF';
  if (/^no-|RECLAIM_MISS|NO_TARGET|CLEANUP_UNSAFE|EXCEPTION_SAFE|NO_EARLY_PLAN|NO_THENABLE/.test(v)) return 'E_HEAP';
  return 'E_WK';
}

function bail(code) {
  logger.error(`bail ${code} after ${elapsed().toFixed(0)} ms`);
  try {
    const el = document.getElementById('restart-banner');
    if (el) el.hidden = false;
  } catch (ignore) {}
  set_status('Failed — restart the PS5');
}

async function attempt(fn) {
  if (elapsed() > T_BUDGET_MS) return bail('E_WALL');
  if (attempt_no >= ATTEMPT_CAP) return bail('E_CAP');

  const n = ++attempt_no;
  sessionStorage.setItem('eln.attempt', String(n));
  logger.info(`attempt ${n}/${ATTEMPT_CAP} @${elapsed().toFixed(0)} ms`);

  try {
    const r = await fn();
    sessionStorage.setItem('eln.attempt', '0');
    return r;
  } catch (e) {
    const code = (e && e.code) || 'E_GEN';
    logger.error(`${code} @${elapsed().toFixed(0)} ms: ${(e && e.message) || e}`);

    if (code === 'E_OFF') {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith('eln.p.')) sessionStorage.removeItem(k);
      }
    }

    if ((CLASS_RELOAD[code] ?? 1) === 0) return attempt(fn);
    if (code === 'E_OBS' && n >= 2) return bail('E_OBS');
    if (code === 'E_WALL') return bail('E_WALL');

    await new Promise((r) => setTimeout(r, code === 'E_OBS' ? 250 : 60));
    location.replace(`${location.pathname}?r=${n}`);
  }
}
//#endregion

//#region Payload
async function fetch_payload(url) {
  const r = await fetch(url, { cache: 'force-cache' });
  if (!r.ok) throw Object.assign(new Error(`payload ${r.status}`), { code: 'E_LOAD' });
  return r.arrayBuffer();
}

// Chain is done and elfldr is up on 127.0.0.1:9021. A TOP-LEVEL NAVIGATION to
// elfldr's ?uri endpoint (NOT XHR -- a navigation to http://127.0.0.1 is not
// mixed-content-blocked, so this works from https/GitHub too). elfldr downloads
// and spawns pldmgr itself. The short delay only covers elfldr binding 9021.
function autoload_pldmgr() {
  const dest = 'http://127.0.0.1:9021/?uri=' + encodeURIComponent(PAYLOAD_URL);
  logger.info(`via elfldr: ${dest}`);
  setTimeout(() => {
    try {
      window.location.href = dest;
    } catch (e) {
      logger.error(`pldmgr autoload: ${(e && e.message) || e}`);
    }
  }, 400);
}
//#endregion

//#region Bootstrap
async function main() {
  await load_script('src/core.js');
  logger.init();

  version.init();

  await load_script('src/firmware/supported.js');

  if (version.console !== 5) throw new Error(`Unsupported console ${version.console}`);

  // Autodetect firmware, show it under the brand, and gate on the supported list.
  const fw_supported =
    typeof SUPPORTED_FIRMWARES !== 'undefined' && SUPPORTED_FIRMWARES.indexOf(FW_VERSION) !== -1;
  show_firmware(FW_VERSION, fw_supported);

  if (!fw_supported) {
    const list =
      typeof SUPPORTED_FIRMWARES !== 'undefined' ? SUPPORTED_FIRMWARES.join(', ') : '(none)';
    logger.info(`Firmware ${FW_VERSION} is not supported by ElNino.`);
    logger.info(`Supported firmwares: ${list}.`);
    set_status('Unsupported firmware');
    return;
  }

  logger.info(`Detected PS5 firmware ${FW_VERSION} — supported. @${elapsed().toFixed(0)} ms`);

  // userland.js depends only on core.js and carries is_jailbroken(), so it loads
  // first: a console already rooted this boot skips the whole chain.
  await load_script('src/userland.js');
  let already = false;
  try {
    already = is_jailbroken();
  } catch (ignore) {}
  if (already) {
    logger.info(`already jailbroken @${elapsed().toFixed(0)} ms — chain skipped`);
    show_success();
    set_status('Jailbroken');
    return autoload_pldmgr();
  }

  await load_script(`src/firmware/offsets/${FW_VERSION}.js`);
  if (typeof OFFSETS === 'undefined' || OFFSETS.firmware !== FW_VERSION) {
    throw Object.assign(new Error(`Offsets do not match firmware ${FW_VERSION}`), { code: 'E_OFF' });
  }
  if (OFFSETS.calibrated === false) {
    logger.info(`offsets: placeholder values for ${FW_VERSION}`);
  }

  await load_script(`src/firmware/calibration/${FW_VERSION}.js`);
  if (typeof GEOMETRY === 'undefined' || GEOMETRY.firmware !== FW_VERSION) {
    throw Object.assign(new Error(`Calibration does not match firmware ${FW_VERSION}`), { code: 'E_OFF' });
  }
  if (!GEOMETRY.calibrated) {
    logger.info(`geometry: placeholder values for ${FW_VERSION}`);
  }

  // Definition-only, mutually independent: one RTT instead of seven serial ones.
  const bootScript = /(?:\?|&)(?:full|debug|slow)=1\b/.test(window.location.search)
    ? 'src/native/boot.original.js'
    : 'src/native/boot.fast.js';

  await Promise.all([
    load_script('src/firmware/impl.js'),
    load_script('src/webkit/arw.js'),
    load_script(bootScript),
    load_script('src/native/rop.js'),
    load_script('src/native/call.js'),
    load_script('src/native/arena.js'),
    load_script('src/webkit/fontranges-entry.js'),
  ]);

  // Payload warm-up runs alongside the chain; elfldr only needs the bytes.
  const elf = fetch_payload(PAYLOAD_URL).catch(() => null);

  const result = await fontranges_main();

  if (!result.ok) {
    throw Object.assign(new Error(`verdict: ${result.verdict}`), { code: classify(result.verdict) });
  }

  show_success();
  logger.info(`pid = ${result.verdict} @${elapsed().toFixed(0)} ms`);

  logger.info('');
  logger.info('=== Jailbreak complete — loading PS5 Payload Manager v0.6.6 now… ===');
  await elf;
  autoload_pldmgr();
}
//#endregion

//#region Firmware UI
// Shows the autodetected firmware under the brand line and colours it by support.
function show_firmware(fw, supported) {
  try {
    const el = document.getElementById('fw-detect');
    if (!el) return;
    el.textContent = `PS5 firmware ${fw} — ${supported ? 'supported' : 'not supported'}`;
    el.classList.remove('fw-ok', 'fw-bad');
    el.classList.add(supported ? 'fw-ok' : 'fw-bad');
    el.hidden = false;
  } catch (ignore) {}
}

// Updates the console status pill (e.g. "Ready" -> "Unsupported firmware").
function set_status(text) {
  try {
    const t = document.getElementById('status-text');
    if (t) t.textContent = text;
  } catch (ignore) {}
}

// Shown once when the chain succeeds: a success banner at the bottom (the green
// twin of the red restart banner) telling the user the jailbreak is done.
function show_success() {
  try {
    const el = document.getElementById('success-banner');
    if (el) {
      el.innerHTML =
        '\uD83C\uDFC4 <strong>Jailbreak complete!</strong> ElNino rode the wave all the way in &mdash; your PS5 is yours now. Go have some fun. \uD83E\uDD19';
      el.hidden = false;
    }
    set_status('Jailbroken');
  } catch (ignore) {}
}
//#endregion

attempt(main).catch((error) => logger.error((error && error.stack) || error));