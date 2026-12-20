/* Gobbo – offline, avviso di aggiornamento e schermata di installazione all'apertura
   (pulsante su Android, guida su iPhone/iPad). */
(function () {
  var css = document.createElement('style');
  css.textContent =
    'html,body{touch-action:manipulation}' +
    '.pwa-bar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;' +
    'max-width:480px;margin:0 auto;display:flex;gap:10px;align-items:center;padding:12px 14px;border-radius:16px;' +
    'background:#120c1c;border:1px solid #33224f;color:#fff;font:600 15px/1.35 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.6)}' +
    '.pwa-bar span{flex:1}' +
    '.pwa-bar button{font:700 15px system-ui,sans-serif;min-height:44px;padding:0 14px;border-radius:12px;border:0;cursor:pointer}' +
    '.pwa-bar .ok{background:#9b5cff;color:#fff}.pwa-bar .no{background:transparent;color:#aaa;padding:0 8px}' +
    '#pwa-welcome{position:fixed;top:0;left:0;right:0;bottom:0;z-index:9998;background:#000;color:#eee;display:flex;' +
    'align-items:center;justify-content:center;padding:24px;font-family:system-ui,Roboto,sans-serif;overflow:auto}' +
    '#pwa-welcome .w{max-width:440px;width:100%;text-align:center}' +
    '#pwa-welcome img{width:120px;height:120px;border-radius:26px;box-shadow:0 0 40px rgba(155,92,255,.45)}' +
    '#pwa-welcome h1{font-size:32px;margin:18px 0 6px}#pwa-welcome h1 span{color:#9b5cff}' +
    '#pwa-welcome p{color:#bbb;line-height:1.5;margin:6px 0 18px;font-size:16px}' +
    '#pwa-welcome ul{text-align:left;color:#ddd;line-height:1.7;margin:0 auto 22px;padding-left:22px;max-width:340px}' +
    '#pwa-welcome .steps{text-align:left;background:#120c1c;border:1px solid #33224f;border-radius:14px;padding:14px 16px;' +
    'line-height:1.6;margin-bottom:18px;font-size:16px}' +
    '#pwa-welcome .steps b{color:#c9a6ff}' +
    '#pwa-welcome button{display:block;width:100%;font:700 18px system-ui,sans-serif;min-height:54px;border-radius:14px;' +
    'border:0;cursor:pointer;margin-bottom:10px}' +
    '#pwa-welcome .go{background:#9b5cff;color:#fff}#pwa-welcome .go:active{background:#b388ff}' +
    '#pwa-welcome .later{background:transparent;color:#999;border:1px solid #33224f}';
  document.head.appendChild(css);

  function bar(html, okText, onOk) {
    if (document.querySelector('.pwa-bar')) return;
    var el = document.createElement('div');
    el.className = 'pwa-bar';
    el.innerHTML = '<span>' + html + '</span>' +
      (okText ? '<button class="ok">' + okText + '</button>' : '') +
      '<button class="no" aria-label="Chiudi">✕</button>';
    if (okText) el.querySelector('.ok').onclick = function () { el.parentNode.removeChild(el); onOk(); };
    el.querySelector('.no').onclick = function () { el.parentNode.removeChild(el); };
    document.body.appendChild(el);
  }

  // 1) Offline + aggiornamenti
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        function askUpdate(worker) {
          bar('È disponibile una nuova versione di Gobbo.', 'Aggiorna', function () { worker.postMessage('SKIP_WAITING'); });
        }
        if (reg.waiting && navigator.serviceWorker.controller) askUpdate(reg.waiting);
        reg.addEventListener('updatefound', function () {
          var w = reg.installing;
          w.addEventListener('statechange', function () {
            if (w.state === 'installed' && navigator.serviceWorker.controller) askUpdate(w);
          });
        });
        setInterval(function () { reg.update(); }, 60 * 60 * 1000);
      })['catch'](function () {});
      var reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (reloaded) return; reloaded = true; location.reload();
      });
    });
  }

  // 2) Schermata di installazione all'apertura
  var installed = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) || navigator.standalone === true;
  if (installed) return;

  var KEY = 'gobbo-install-later';
  try { if (Date.now() - Number(localStorage.getItem(KEY) || 0) < 7 * 864e5) return; } catch (e) {}

  var ua = navigator.userAgent;
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferred = null, screenEl = null;

  function close(later) {
    if (later) { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} }
    if (screenEl && screenEl.parentNode) screenEl.parentNode.removeChild(screenEl);
    screenEl = null;
  }

  function show(mode) {
    if (screenEl) close(false);
    var share = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'style="vertical-align:-3px"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8"/></svg>';
    var body;
    if (mode === 'prompt') {
      body = '<button class="go">⬇ Installa Gobbo</button>';
    } else if (mode === 'ios') {
      body = '<div class="steps">1. Tocca <b>Condividi</b> ' + share + ' nella barra di Safari<br>' +
        '2. Scegli <b>Aggiungi alla schermata Home</b><br>3. Tocca <b>Aggiungi</b></div>';
    } else {
      body = '<div class="steps">1. Tocca il menu <b>⋮</b> in alto a destra del browser<br>' +
        '2. Scegli <b>Installa app</b> oppure <b>Aggiungi a schermata Home</b><br>' +
        '3. Conferma: l\'icona di Gobbo compare tra le app</div>';
    }
    screenEl = document.createElement('div');
    screenEl.id = 'pwa-welcome';
    screenEl.innerHTML = '<div class="w"><img src="icon-512.png" alt="">' +
      '<h1>Gob<span>bo</span></h1>' +
      '<p>I testi dal vivo, comandati dal pedale.<br>Installalo sul tablet per usarlo come un\'app:</p>' +
      '<ul><li>si apre dall\'icona, a schermo intero</li><li>funziona anche senza internet</li>' +
      '<li>la scaletta resta salvata sul tablet</li></ul>' + body +
      '<button class="later">Continua nel browser</button></div>';
    document.body.appendChild(screenEl);
    var go = screenEl.querySelector('.go');
    if (go) go.onclick = function () {
      if (!deferred) return;
      deferred.prompt();
      if (deferred.userChoice) deferred.userChoice.then(function (r) { if (r && r.outcome === 'accepted') close(false); });
      deferred = null;
    };
    screenEl.querySelector('.later').onclick = function () { close(true); };
  }

  function start() {
    if (isIOS) { show('ios'); return; }
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferred = e; show('prompt');
    });
    // se il browser non offre il pulsante (browser vecchio o diverso da Chrome), mostra la guida
    setTimeout(function () { if (!deferred && !screenEl) show('manual'); }, 2500);
  }
  window.addEventListener('appinstalled', function () { close(false); });
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
