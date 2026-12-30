/* ===== PWA helper: 앱 설치 버튼 · 설치 안내 모달 · 설치 배너 · Service Worker 등록 =====
 *
 *  Shared by busan-guide (ja / zh-TW) and for-Travel-movie (ko). The UI language
 *  comes from <html lang>; the service worker is resolved from this script's own
 *  URL (assets/pwa.js → ../sw.js, i.e. the site root sw.js with default scope).
 *
 *   · Android Chrome/Edge : one tap on the button fires the native install prompt
 *                            (beforeinstallprompt is captured early in <head>)
 *   · iPhone / iPad Safari & any browser without the prompt : a localized 2-step
 *                            guide modal (share button [□↑] → Add to Home Screen)
 *   · Installed app (display-mode: standalone) : the button and banner hide themselves.
 */
(function () {
  'use strict';

  var ROOT = document.documentElement;
  var LANG = (ROOT.lang || 'ko').toLowerCase();
  var KEY = LANG.indexOf('zh') === 0 ? 'zh' : LANG.indexOf('ja') === 0 ? 'ja' : LANG.indexOf('en') === 0 ? 'en' : 'ko';
  var SITE = 'busan-guide';

  /* ---------- GA4 events (sent only when gtag is present) ---------- */
  function gaEvent(name, params) {
    try {
      if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    } catch (e) {}
  }

  function trackStandaloneOpenOnce() {
    try {
      if (sessionStorage.getItem('pwa-standalone-open-tracked')) return;
      sessionStorage.setItem('pwa-standalone-open-tracked', '1');
    } catch (e) {}
    gaEvent('pwa_standalone_open', { site: SITE });
  }

  var STR = {
    ja: {
      btn: 'アプリ追加',
      btnAria: 'アプリをインストール（ホーム画面に追加）',
      bannerTitle: 'ホーム画面に追加してアプリのように',
      bannerSub: 'オフラインでも両替計算・指差し会話・マイコースが使えます',
      bannerCta: '追加する',
      bannerLater: 'あとで閉じる',
      modalTitle: 'ホーム画面に追加',
      modalLead: 'ホーム画面のアイコンから1タップで開けて、電波がない場所でも基本情報が読めます。',
      step1Share: '画面下の共有ボタン［□↑］をタップ',
      step1ShareSub: 'Safari の下部中央にあります',
      step2Add: '「ホーム画面に追加」をタップ',
      step2AddSub: 'メニューを少し下にスクロール → 右上の「追加」で完了',
      step1Menu: '右上の「⋮」メニューをタップ',
      step2Install: '「アプリをインストール」または「ホーム画面に追加」をタップ',
      step2InstallSub: '「インストール」をタップすると完了です',
      step1Desktop: 'アドレスバー右のインストールアイコンをクリック',
      step2Desktop: 'または右上「⋮」→「アプリをインストール」',
      note: 'iPhone・iPad は Safari で開いたときだけ追加できます。',
      close: '閉じる'
    },
    zh: {
      btn: '安裝App',
      btnAria: '安裝 App（加到主畫面）',
      bannerTitle: '加到主畫面，像 App 一樣使用',
      bannerSub: '離線也能用匯率換算、韓語指指卡和我的行程',
      bannerCta: '加入',
      bannerLater: '稍後再說',
      modalTitle: '加到主畫面',
      modalLead: '從主畫面圖示一鍵開啟，沒有網路也能查看基本資訊。',
      step1Share: '點下方中央的分享按鈕［□↑］',
      step1ShareSub: '在 Safari 下方工具列',
      step2Add: '點「加入主畫面」',
      step2AddSub: '選單往下捲動 → 右上角「新增」完成',
      step1Menu: '點右上角「⋮」選單',
      step2Install: '點「安裝應用程式」或「加到主畫面」',
      step2InstallSub: '再點「安裝」就完成',
      step1Desktop: '點網址列右側的安裝圖示',
      step2Desktop: '或右上「⋮」→「安裝應用程式」',
      note: 'iPhone・iPad 請用 Safari 開啟本頁後再加入。',
      close: '關閉'
    },
    en: {
      btn: 'Install app',
      btnAria: 'Install the app (add to home screen)',
      bannerTitle: 'Add to your home screen and use it like an app',
      bannerSub: 'Converter, phrase cards and My Route work even offline',
      bannerCta: 'Add',
      bannerLater: 'Not now',
      modalTitle: 'Add to home screen',
      modalLead: 'Open it in one tap from the home screen icon, and basic info stays readable with no signal.',
      step1Share: 'Tap the share button [□↑] at the bottom of the screen',
      step1ShareSub: 'In the middle of the Safari toolbar at the bottom',
      step2Add: 'Tap “Add to Home Screen”',
      step2AddSub: 'Scroll the menu a little → tap “Add” at the top right to finish',
      step1Menu: 'Tap the “⋮” menu at the top right',
      step2Install: 'Tap “Install app” or “Add to Home screen”',
      step2InstallSub: 'Tap “Install” to finish',
      step1Desktop: 'Click the install icon at the right of the address bar',
      step2Desktop: 'Or top-right “⋮” → “Install app”',
      note: 'On iPhone and iPad you can only add it from Safari.',
      close: 'Close'
    },
    ko: {
      btn: '앱 설치',
      btnAria: '앱 설치（홈 화면에 추가）',
      bannerTitle: '홈 화면에 추가하고 앱처럼',
      bannerSub: '오프라인에서도 환율 계산·회화 카드·내 동선이 열려요',
      bannerCta: '추가',
      bannerLater: '나중에',
      modalTitle: '홈 화면에 추가',
      modalLead: '홈 화면 아이콘으로 한 번에 열고, 신호가 없어도 기본 정보를 볼 수 있어요.',
      step1Share: '하단 공유 버튼［□↑］을 탭',
      step1ShareSub: 'Safari 아래쪽 툴바 가운데에 있어요',
      step2Add: '「홈 화면에 추가」를 탭',
      step2AddSub: '메뉴를 조금 내려 → 오른쪽 위 「추가」를 누르면 완료',
      step1Menu: '오른쪽 위 「⋮」 메뉴를 탭',
      step2Install: '「앱 설치」 또는 「홈 화면에 추가」를 탭',
      step2InstallSub: '「설치」를 누르면 완료',
      step1Desktop: '주소창 오른쪽의 설치 아이콘을 클릭',
      step2Desktop: '또는 오른쪽 위 「⋮」 → 「앱 설치」',
      note: 'iPhone·iPad는 Safari에서 연 상태에서만 추가할 수 있어요.',
      close: '닫기'
    }
  }[KEY];

  var BANNER_KEY = 'pwa-install-banner-dismissed-' + KEY;
  var BANNER_VERSION = '20261219';

  var ICON = {
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M8 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-2"/></svg>',
    add: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M12 11.5v5"/><path d="M9.5 14h5"/></svg>',
    menu: '<svg class="pwa-fill" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>',
    install: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11"/><path d="m7.5 10 4.5 4.5L16.5 10"/><path d="M4 20h16"/></svg>'
  };

  var ua = navigator.userAgent || '';
  var isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /android/i.test(ua);

  var deferredPrompt = null;
  var bannerEl = null;
  var modalEl = null;
  var lastFocus = null;

  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  /* ---------- Service Worker ---------- */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var scriptEl = document.currentScript ||
      document.querySelector('script[src*="pwa.js"]');
    var src = scriptEl ? scriptEl.getAttribute('src') : 'assets/pwa.js';
    var swUrl;
    try {
      swUrl = new URL('../sw.js', new URL(src, location.href)).href;
    } catch (e) { return; }
    var hadController = !!navigator.serviceWorker.controller;
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) { hadController = true; return; }
      if (reloading) return;
      reloading = true;
      location.reload();
    });
    var boot = function () {
      navigator.serviceWorker.register(swUrl, { updateViaCache: 'none' }).then(function (reg) {
        var last = 0;
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState !== 'visible') return;
          var now = Date.now();
          if (now - last < 10 * 60 * 1000) return;   /* at most one update check per 10 min */
          last = now;
          try { reg.update(); } catch (e) {}
        });
      }).catch(function () {});
    };
    if (document.readyState === 'complete') boot();
    else window.addEventListener('load', boot, { once: true });
  }

  /* ---------- UI: header button ---------- */
  function buildButton() {
    var existing = document.getElementById('pwa-install-btn');
    if (existing) return existing;
    var tools = document.querySelector('.header-tools');
    if (!tools) return null;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'pwa-install-btn';
    btn.className = 'pwa-install-btn';
    btn.hidden = true;
    btn.setAttribute('aria-label', STR.btnAria);
    btn.innerHTML = '<span class="pwa-install-ico" aria-hidden="true">📲</span>' +
      '<span class="pwa-install-label">' + STR.btn + '</span>';
    var sb = tools.querySelector('.sb-head');
    if (sb) tools.insertBefore(btn, sb); else tools.appendChild(btn);
    btn.addEventListener('click', installClick);
    return btn;
  }

  /* ---------- Install flow ---------- */
  function currentPrompt() {
    return deferredPrompt || window.__pwaInstallPrompt || null;
  }

  function installClick() {
    var prompt = currentPrompt();
    if (prompt && typeof prompt.prompt === 'function') {
      deferredPrompt = null;
      window.__pwaInstallPrompt = null;
      try {
        prompt.prompt();
        if (prompt.userChoice && typeof prompt.userChoice.then === 'function') {
          prompt.userChoice.then(function (choice) {
            if (choice && choice.outcome === 'accepted') {
              hideInstallUI();
              gaEvent('pwa_install_prompt_accept', { site: SITE });
            }
          }).catch(function () {});
        }
      } catch (e) {
        openModal();
      }
      return;
    }
    openModal();
  }

  /* ---------- UI: guide modal ---------- */
  function stepsFor() {
    if (isIOS) {
      return [
        { icon: ICON.share, title: STR.step1Share, sub: STR.step1ShareSub },
        { icon: ICON.add, title: STR.step2Add, sub: STR.step2AddSub }
      ];
    }
    if (isAndroid) {
      return [
        { icon: ICON.menu, title: STR.step1Menu, sub: '' },
        { icon: ICON.install, title: STR.step2Install, sub: STR.step2InstallSub }
      ];
    }
    return [
      { icon: ICON.install, title: STR.step1Desktop, sub: '' },
      { icon: ICON.menu, title: STR.step2Desktop, sub: '' }
    ];
  }

  function buildModal() {
    if (modalEl) return modalEl;
    var steps = stepsFor().map(function (s, i) {
      return '<li class="pwa-step">' +
        '<span class="pwa-step-num" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="pwa-step-icon">' + s.icon + '</span>' +
        '<span class="pwa-step-body"><strong>' + s.title + '</strong>' +
        (s.sub ? '<em>' + s.sub + '</em>' : '') + '</span></li>';
    }).join('');
    var d = document.createElement('div');
    d.className = 'pwa-modal';
    d.id = 'pwa-modal';
    d.hidden = true;
    d.innerHTML =
      '<div class="pwa-modal-card" role="dialog" aria-modal="true" aria-labelledby="pwa-modal-title" aria-describedby="pwa-modal-lead">' +
        '<button type="button" class="pwa-modal-x" id="pwa-modal-x" aria-label="' + STR.close + '">✕</button>' +
        '<h2 id="pwa-modal-title"><span aria-hidden="true">📱</span> ' + STR.modalTitle + '</h2>' +
        '<p class="pwa-modal-lead" id="pwa-modal-lead">' + STR.modalLead + '</p>' +
        '<ol class="pwa-steps">' + steps + '</ol>' +
        '<p class="pwa-modal-note">' + STR.note + '</p>' +
        '<button type="button" class="pwa-modal-ok" id="pwa-modal-ok">' + STR.close + '</button>' +
      '</div>';
    document.body.appendChild(d);
    modalEl = d;
    d.addEventListener('click', function (ev) { if (ev.target === d) closeModal(); });
    d.querySelector('#pwa-modal-x').addEventListener('click', closeModal);
    d.querySelector('#pwa-modal-ok').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (ev) {
      if (d.hidden) return;
      if (ev.key === 'Escape') { closeModal(); return; }
      if (ev.key !== 'Tab') return;
      var f = d.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    });
    return d;
  }

  function openModal() {
    var d = buildModal();
    lastFocus = document.activeElement;
    d.hidden = false;
    document.body.classList.add('pwa-modal-open');
    var ok = d.querySelector('#pwa-modal-ok');
    if (ok) ok.focus();
  }

  function closeModal() {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    document.body.classList.remove('pwa-modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus(); } catch (e) {}
    }
  }

  /* ---------- UI: dismissible install banner (mobile) ---------- */
  function bannerDismissed() {
    try { return localStorage.getItem(BANNER_KEY) === BANNER_VERSION; } catch (e) { return false; }
  }

  function buildBanner() {
    if (bannerEl) return bannerEl;
    var el = document.createElement('div');
    el.className = 'pwa-banner';
    el.id = 'pwa-banner';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', STR.modalTitle);
    el.innerHTML =
      '<span class="pwa-banner-ico" aria-hidden="true">📱</span>' +
      '<span class="pwa-banner-text"><strong>' + STR.bannerTitle + '</strong><em>' + STR.bannerSub + '</em></span>' +
      '<button type="button" class="pwa-banner-cta" id="pwa-banner-cta">' + STR.bannerCta + '</button>' +
      '<button type="button" class="pwa-banner-x" id="pwa-banner-x" aria-label="' + STR.bannerLater + '">✕</button>';
    document.body.appendChild(el);
    bannerEl = el;
    el.querySelector('#pwa-banner-cta').addEventListener('click', installClick);
    el.querySelector('#pwa-banner-x').addEventListener('click', dismissBanner);
    return el;
  }

  function showBanner() {
    if (isStandalone() || bannerDismissed()) return;
    if (!(isIOS || isAndroid || (window.matchMedia && window.matchMedia('(max-width: 600px)').matches))) return;
    var el = buildBanner();
    if (el.classList.contains('is-on')) return;
    requestAnimationFrame(function () { el.classList.add('is-on'); });
  }

  function dismissBanner() {
    try { localStorage.setItem(BANNER_KEY, BANNER_VERSION); } catch (e) {}
    if (bannerEl) { bannerEl.remove(); bannerEl = null; }
  }

  function hideInstallUI() {
    ROOT.classList.add('pwa-is-standalone');
    var btn = document.getElementById('pwa-install-btn');
    if (btn) btn.hidden = true;
    if (bannerEl) { bannerEl.remove(); bannerEl = null; }
    closeModal();
  }

  /* ---------- boot ---------- */
  registerSW();

  function init() {
    var btn = buildButton();
    if (isStandalone()) { hideInstallUI(); trackStandaloneOpenOnce(); return; }
    if (btn) btn.hidden = false;

    if (window.__pwaInstallPrompt) deferredPrompt = window.__pwaInstallPrompt;

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      window.__pwaInstallPrompt = e;
      showBanner();
    });

    window.addEventListener('appinstalled', function () {
      deferredPrompt = null;
      window.__pwaInstallPrompt = null;
      try { localStorage.setItem(BANNER_KEY, BANNER_VERSION); } catch (e) {}
      hideInstallUI();
      gaEvent('pwa_install', { site: SITE, lang: (document.documentElement && document.documentElement.lang) || 'ja' });
    });

    if (deferredPrompt) showBanner();
    if (isIOS || isAndroid) setTimeout(showBanner, 1800);

    try {
      var mq = window.matchMedia('(display-mode: standalone)');
      var onChange = function () { if (mq.matches) hideInstallUI(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    } catch (e) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
