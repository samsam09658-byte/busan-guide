/* ===== Friend invite / share sheet (assets/share.js) =====
 *  Shared by busan-guide (ja / zh-TW / en / ko) and for-Travel-movie (ko / ja / en).
 *
 *   · Header pill next to the install button  → opens the share sheet
 *   · Footer invite card                       → opens the share sheet
 *   · Sheet options : native share (navigator.share), copy invite text + UTM link,
 *                     LINE, X, and WhatsApp / Facebook on zh-TW & en pages
 *   · GA4 : gtag('event', 'share', { method, content_type: 'invite', page_lang })
 *
 *  No personal data is collected or stored.
 */
(function () {
  'use strict';

  var ROOT = document.documentElement;
  var LANG_RAW = ROOT.lang || 'ko';
  var lower = LANG_RAW.toLowerCase();
  var KEY = lower.indexOf('zh') === 0 ? 'zh' : lower.indexOf('ja') === 0 ? 'ja' : lower.indexOf('en') === 0 ? 'en' : 'ko';
  var rawSite = (window.SHARE_CONFIG && window.SHARE_CONFIG.site) ||
    (window.EXPLORE_CONFIG && window.EXPLORE_CONFIG.site) ||
    (window.SAVED_CONFIG && window.SAVED_CONFIG.site) || '';
  var SITE = /busan/i.test(rawSite) || (!rawSite && /busan-guide/i.test(location.pathname)) ? 'busan' : 'fukuoka';

  /* Natural one-line invite copy (no AI tone) */
  var MSG = {
    busan: {
      ja: '釜山行くなら、タクシー料金に両替レート、地図、写真スポットまで1ページにまとめた無料ガイドが便利だよ。',
      zh: '釜山自由行先存這個：計程車費率、即時匯率、地圖、拍照景點，免費一次看完。',
      en: 'For Busan: taxi fares, a live currency converter, maps and photo spots — all in one free guide.',
      ko: '부산 여행 갈 때 보기 좋은 무료 가이드야. 택시 요금, 환율 계산기, 지도 핀, 사진 스팟 다 모았어.'
    },
    fukuoka: {
      ja: '福岡行くなら、近郊バスの時刻表に両替、地図まで1ページにまとめた無料ガイドが便利だよ。',
      zh: '福岡自由行先存這個：近郊巴士時刻表、即時匯率、地圖，免費一次看完。',
      en: 'For Fukuoka: Kyushu bus timetables, a live currency converter and maps — all in one free guide.',
      ko: '후쿠오카 여행 갈 때 보기 좋은 무료 가이드야. 근교 버스 시간표, 환율 계산기, 지도 핀 다 모았어.'
    }
  };

  var TITLES = {
    busan: { ja: '釜山リアルガイド', zh: '釜山真實指南', en: 'Busan Real Guide', ko: '부산 리얼 가이드' },
    fukuoka: { ja: 'フクニャン｜福岡旅行ガイド', zh: '福岡旅遊指南', en: 'Fukunyan | Fukuoka travel guide', ko: '후쿠냥｜후쿠오카 여행 가이드' }
  };

  var T = {
    ja: {
      btn: '友達にシェア',
      btnAria: 'このページを友達にシェア',
      title: '友達にシェア',
      lead: '一緒に行く人に、このページをそのまま送れます。',
      native: '共有メニューを開く',
      nativeSub: 'LINE・メッセージなど',
      copy: 'リンクをコピー',
      copySub: '招待メッセージも一緒にコピー',
      line: 'LINEで送る',
      x: 'Xでシェア',
      whatsapp: 'WhatsAppで送る',
      facebook: 'Facebookでシェア',
      copied: 'リンクをコピーしました',
      copyFail: 'コピーできませんでした。URLを長押しで選択してください。',
      close: '閉じる',
      ctaBtn: '友達にシェア'
    },
    zh: {
      btn: '分享給朋友',
      btnAria: '把這個頁面分享給朋友',
      title: '分享給朋友',
      lead: '直接傳給一起去旅行的朋友。',
      native: '開啟分享選單',
      nativeSub: 'LINE・訊息等',
      copy: '複製連結',
      copySub: '連邀請文字一起複製',
      line: '用 LINE 傳送',
      x: '分享到 X',
      whatsapp: '用 WhatsApp 傳送',
      facebook: '分享到 Facebook',
      copied: '已複製連結',
      copyFail: '無法複製，請長按網址手動複製。',
      close: '關閉',
      ctaBtn: '分享給朋友'
    },
    en: {
      btn: 'Share',
      btnAria: 'Share this page with a friend',
      title: 'Share with a friend',
      lead: 'Send this guide straight to whoever is travelling with you.',
      native: 'Open share menu',
      nativeSub: 'LINE, Messages and more',
      copy: 'Copy link',
      copySub: 'Copies the invite message too',
      line: 'Share on LINE',
      x: 'Share on X',
      whatsapp: 'Share on WhatsApp',
      facebook: 'Share on Facebook',
      copied: 'Link copied',
      copyFail: 'Could not copy — long-press the URL to copy it.',
      close: 'Close',
      ctaBtn: 'Share with a friend'
    },
    ko: {
      btn: '친구 추천',
      btnAria: '이 페이지를 친구에게 추천하기',
      title: '친구에게 추천하기',
      lead: '같이 갈 친구에게 이 페이지를 바로 보내세요.',
      native: '공유 메뉴 열기',
      nativeSub: '카카오톡·문자 등',
      copy: '링크 복사',
      copySub: '초대 문구까지 함께 복사돼요',
      line: 'LINE으로 보내기',
      x: 'X에 공유',
      whatsapp: 'WhatsApp으로 보내기',
      facebook: 'Facebook에 공유',
      copied: '링크를 복사했어요',
      copyFail: '복사하지 못했어요. 주소를 길게 눌러 직접 복사해 주세요.',
      close: '닫기',
      ctaBtn: '친구에게 추천하기'
    }
  };

  var CTA = {
    busan: {
      ja: ['このガイド、一緒に行く人にも送ってみませんか？', 'タクシー料金・両替・地図・写真スポットが1ページにまとまってます。'],
      zh: ['這份指南對你有幫助嗎？傳給一起去釜山的朋友吧', '計程車費率、即時匯率、地圖、拍照景點一次看完。'],
      en: ['Found this useful? Send it to whoever is coming with you.', 'Taxi fares, currency converter, maps and photo spots in one page.'],
      ko: ['이 가이드가 도움 되셨나요? 같이 갈 친구에게 보내 주세요', '택시 요금·환율 계산기·지도 핀·사진 스팟이 한 페이지에 다 있어요.']
    },
    fukuoka: {
      ja: ['このガイド、一緒に行く人にも送ってみませんか？', '近郊バスの時刻表・両替・地図が1ページにまとまってます。'],
      zh: ['這份指南對你有幫助嗎？傳給一起去福岡的朋友吧', '近郊巴士時刻表、即時匯率、地圖一次看完。'],
      en: ['Found this useful? Send it to whoever is coming with you.', 'Kyushu bus timetables, currency converter and maps in one page.'],
      ko: ['이 가이드가 도움 되셨나요? 같이 갈 친구에게 보내 주세요', '근교 버스 시간표·환율 계산기·지도 핀을 한 페이지에 다 모았어요.']
    }
  };

  var t = T[KEY];
  var msg = MSG[SITE][KEY] || MSG[SITE].en;
  var cta = CTA[SITE][KEY] || CTA[SITE].en;
  var HAS_NATIVE = typeof navigator.share === 'function';
  var SHOW_EXTRA = KEY === 'zh' || KEY === 'en';

  function buildShareUrl() {
    var path = location.pathname.replace(/index\.html$/i, '');
    var u = new URL(location.origin + path);
    u.searchParams.set('utm_source', 'friend_share');
    u.searchParams.set('utm_medium', 'share');
    u.searchParams.set('utm_campaign', 'invite');
    return u.href;
  }

  var SHARE_URL = buildShareUrl();
  var LINE_HREF = 'https://social-plugins.line.me/lineit/share?url=' + encodeURIComponent(SHARE_URL);
  var X_HREF = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(msg) + '&url=' + encodeURIComponent(SHARE_URL);
  var WA_HREF = 'https://wa.me/?text=' + encodeURIComponent(msg + '\n' + SHARE_URL);
  var FB_HREF = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(SHARE_URL);

  function esc(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function track(method) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'share', {
          method: method,
          content_type: 'invite',
          page_lang: LANG_RAW
        });
      }
    } catch (e) { /* analytics is best effort */ }
  }

  /* ---------- sticky header pill ---------- */
  function mountHeaderButton() {
    if (document.getElementById('share-invite-btn')) return;
    var tools = document.querySelector('.header-tools');
    if (!tools) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'share-invite-btn';
    btn.className = 'invite-btn';
    btn.setAttribute('data-invite-open', '');
    btn.setAttribute('aria-label', t.btnAria);
    btn.innerHTML = '<span class="invite-btn-ico" aria-hidden="true">📤</span>' +
      '<span class="invite-btn-label">' + esc(t.btn) + '</span>';
    var sb = tools.querySelector('.sb-head');
    if (sb) tools.insertBefore(btn, sb); else tools.appendChild(btn);
  }

  /* ---------- footer invite card ---------- */
  function mountFooterCard() {
    if (document.getElementById('invite-cta')) return;
    var footer = document.querySelector('.site-footer');
    if (!footer) return;
    var card = document.createElement('section');
    card.id = 'invite-cta';
    card.className = 'wrap invite-cta';
    card.innerHTML =
      '<div class="invite-cta-card">' +
        '<div class="invite-cta-text">' +
          '<strong>' + esc(cta[0]) + '</strong>' +
          '<span>' + esc(cta[1]) + '</span>' +
        '</div>' +
        '<button type="button" class="invite-cta-btn" data-invite-open>' +
          '<span aria-hidden="true">📤</span> ' + esc(t.ctaBtn) +
        '</button>' +
      '</div>';
    footer.insertBefore(card, footer.firstChild);
  }

  function linkOpt(id, href, cls, icoCls, ico, label, method) {
    return '<a class="invite-opt ' + cls + '" id="' + id + '" href="' + href + '" target="_blank" rel="noopener" data-method="' + method + '">' +
      '<span class="invite-opt-ico ' + icoCls + '" aria-hidden="true">' + ico + '</span>' +
      '<span class="invite-opt-body"><strong>' + esc(label) + '</strong></span>' +
      '<span class="invite-opt-arrow" aria-hidden="true">↗</span>' +
    '</a>';
  }

  /* ---------- share sheet ---------- */
  function buildModal() {
    if (document.getElementById('invite-modal')) return;
    var modal = document.createElement('div');
    modal.id = 'invite-modal';
    modal.className = 'invite-modal';
    modal.hidden = true;

    var html =
      '<div class="invite-sheet" role="dialog" aria-modal="true" aria-labelledby="invite-title">' +
        '<button type="button" class="invite-x" data-invite-close aria-label="' + esc(t.close) + '">✕</button>' +
        '<h2 id="invite-title">' + esc(t.title) + '</h2>' +
        '<p class="invite-lead">' + esc(t.lead) + '</p>' +
        '<p class="invite-preview">' + esc(msg) + '</p>' +
        '<div class="invite-opts">';

    if (HAS_NATIVE) {
      html += '<button type="button" class="invite-opt invite-opt--main" id="invite-native">' +
        '<span class="invite-opt-ico" aria-hidden="true">📤</span>' +
        '<span class="invite-opt-body"><strong>' + esc(t.native) + '</strong><em>' + esc(t.nativeSub) + '</em></span>' +
      '</button>';
    }
    html += '<button type="button" class="invite-opt' + (HAS_NATIVE ? '' : ' invite-opt--main') + '" id="invite-copy">' +
        '<span class="invite-opt-ico" aria-hidden="true">🔗</span>' +
        '<span class="invite-opt-body"><strong>' + esc(t.copy) + '</strong><em>' + esc(t.copySub) + '</em></span>' +
      '</button>';
    html += linkOpt('invite-line', LINE_HREF, 'invite-opt--line', 'invite-opt-sq', 'LINE', t.line, 'line');
    html += linkOpt('invite-x', X_HREF, 'invite-opt--x', 'invite-opt-sq', 'X', t.x, 'x');
    if (SHOW_EXTRA) {
      html += linkOpt('invite-wa', WA_HREF, 'invite-opt--wa', 'invite-opt-sq', 'WA', t.whatsapp, 'whatsapp');
      html += linkOpt('invite-fb', FB_HREF, 'invite-opt--fb', 'invite-opt-sq', 'f', t.facebook, 'facebook');
    }
    html += '</div></div>';
    modal.innerHTML = html;
    document.body.appendChild(modal);
  }

  var lastFocus = null;
  var hideTimer = null;

  function openSheet() {
    var m = document.getElementById('invite-modal');
    if (!m) return;
    lastFocus = document.activeElement;
    clearTimeout(hideTimer);
    m.hidden = false;
    void m.offsetHeight;
    m.classList.add('is-on');
    document.body.classList.add('invite-open');
    track('open_invite');
    var first = m.querySelector(HAS_NATIVE ? '#invite-native' : '#invite-copy');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 80);
  }

  function closeSheet() {
    var m = document.getElementById('invite-modal');
    if (!m || m.hidden) return;
    m.classList.remove('is-on');
    document.body.classList.remove('invite-open');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { m.hidden = true; }, 190);
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus(); } catch (e) {}
    }
  }

  /* ---------- actions ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  var toastTimer = null;
  function showToast(text) {
    var el = document.getElementById('invite-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'invite-toast';
      el.className = 'invite-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2600);
  }

  function copyInvite() {
    var text = msg + '\n' + SHARE_URL;
    copyText(text).then(function (ok) {
      if (ok) {
        track('copy_link');
        closeSheet();
        showToast(t.copied);
      } else {
        showToast(t.copyFail);
      }
    });
  }

  function nativeShare() {
    if (!HAS_NATIVE) { copyInvite(); return; }
    var data = { title: TITLES[SITE][KEY] || TITLES[SITE].en, text: msg, url: SHARE_URL };
    navigator.share(data).then(function () {
      track('native');
      closeSheet();
    }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      copyInvite();
    });
  }

  /* ---------- wiring ---------- */
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    var opener = target.closest('[data-invite-open], #share-page, #share-invite-btn, .invite-cta-btn');
    if (opener) {
      e.preventDefault();
      openSheet();
      return;
    }
    if (target.closest('[data-invite-close]') || target.id === 'invite-modal') {
      closeSheet();
      return;
    }
    if (target.closest('#invite-copy')) { copyInvite(); return; }
    if (target.closest('#invite-native')) { nativeShare(); return; }

    var shareLink = target.closest('a.invite-opt[data-method]');
    if (shareLink) {
      track(shareLink.getAttribute('data-method'));
      closeSheet();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      var m = document.getElementById('invite-modal');
      if (m && !m.hidden) closeSheet();
    }
  });

  function init() {
    mountHeaderButton();
    mountFooterCard();
    buildModal();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
