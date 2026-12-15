/* BUSAN REAL GUIDE · 釜山リアルガイド
   Live weather (Open-Meteo, Busan) + JPY/KRW rate (open.er-api.com),
   card filtering, in-page search, clothing hint, and the Q&A board
   (local preview by default, Supabase + Google login once configured).
   No cookies, no trackers. The only storage is localStorage for Q&A preview drafts. */

/* ── Q&A ボード設定 ───────────────────────────────────────────────────────────
   url と anonKey が空のあいだはローカルプレビュー（このブラウザの localStorage）
   で動きます。2つを埋めると、それだけで Supabase Auth（Google）＋questions
   テーブルの読み書きに切り替わります。
     url      Supabase → Project Settings → API → Project URL
     anonKey  Supabase → Project Settings → API → anon public key
   テーブルとポリシーの SQL は work/supabase_setup.sql にあります。 */
window.SUPABASE_CONFIG = { url: "", anonKey: "" };

(() => {
  'use strict';

  const WEATHER_URL =
    'https://api.open-meteo.com/v1/forecast' +
    '?latitude=35.1796&longitude=129.0756' +
    '&current=temperature_2m,weather_code' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code' +
    '&timezone=Asia%2FSeoul&forecast_days=7';
  const FX_URL = 'https://open.er-api.com/v6/latest/JPY';

  const $ = (id) => document.getElementById(id);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* WMO weather codes → emoji + Japanese label */
  const WMO = {
    0:  ['☀️', '快晴'],
    1:  ['🌤️', '晴れ時々くもり'],
    2:  ['⛅', 'くもり時々晴れ'],
    3:  ['☁️', 'くもり'],
    45: ['🌫️', '霧'],
    48: ['🌫️', '霧（着氷）'],
    51: ['🌦️', '弱い霧雨'],
    53: ['🌦️', '霧雨'],
    55: ['🌧️', '強い霧雨'],
    56: ['🌧️', '着氷性の霧雨'],
    57: ['🌧️', '着氷性の霧雨'],
    61: ['🌧️', '弱い雨'],
    63: ['🌧️', '雨'],
    65: ['🌧️', '強い雨'],
    66: ['🌧️', '着氷性の雨'],
    67: ['🌧️', '着氷性の雨'],
    71: ['🌨️', '弱い雪'],
    73: ['🌨️', '雪'],
    75: ['❄️', '大雪'],
    77: ['🌨️', '霧雪'],
    80: ['🌦️', '弱いにわか雨'],
    81: ['🌦️', 'にわか雨'],
    82: ['⛈️', '激しいにわか雨'],
    85: ['🌨️', 'にわか雪'],
    86: ['❄️', '強いにわか雪'],
    95: ['⛈️', '雷雨'],
    96: ['⛈️', '雷雨（ひょう）'],
    99: ['⛈️', '激しい雷雨']
  };
  const wxInfo = (code) => WMO[code] || ['🌡️', '天気情報'];

  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
  const num = (v, d = 0) =>
    Number(v).toLocaleString('ja-JP', { minimumFractionDigits: d, maximumFractionDigits: d });

  async function getJSON(url, ms = 9000) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store', referrerPolicy: 'no-referrer' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------- weather ---------- */
  function clothingHint(t) {
    if (t >= 27) return '半袖で十分。日差しが強いので帽子と水分を。';
    if (t >= 23) return '半袖＋薄い羽織り。海辺は風が出ると涼しくなります。';
    if (t >= 19) return '長袖に軽いジャケット。朝晩は1枚多く。';
    if (t >= 13) return 'コートか厚手のジャケットを。海風で体感は下がります。';
    if (t >= 5)  return 'ダウンかウールコート＋マフラーが安心。';
    return 'しっかり防寒を。ダウン、手袋、温かい靴下まで。';
  }

  function renderWeather(data) {
    const cur = data.current || {};
    const daily = data.daily || {};
    const [emoji, label] = wxInfo(cur.weather_code);

    $('wx-emoji').textContent = emoji;
    $('wx-temp').textContent = num(cur.temperature_2m, 1);
    $('wx-desc').textContent = `${label} ・ 釜山（海雲台・西面エリア基準）`;
    $('hero-temp').textContent = num(cur.temperature_2m, 0);

    const times = daily.time || [];
    const max = daily.temperature_2m_max || [];
    const min = daily.temperature_2m_min || [];
    const rain = daily.precipitation_probability_max || [];
    const codes = daily.weather_code || [];

    const list = $('wx-days');
    list.textContent = '';
    times.forEach((iso, i) => {
      const d = new Date(iso + 'T12:00:00+09:00');
      const dw = i === 0 ? '今日' : i === 1 ? '明日' : WEEK[d.getDay()] + '';
      const li = document.createElement('li');
      li.className = 'wx-day' + (i === 0 ? ' is-today' : '');
      li.innerHTML =
        `<span class="dw">${dw}</span>` +
        `<span class="di" aria-hidden="true">${wxInfo(codes[i])[0]}</span>` +
        `<span class="dt">${Math.round(max[i])}°</span>` +
        `<span class="dn">${Math.round(min[i])}°</span>` +
        `<span class="dp">${rain[i] ?? 0}%</span>`;
      li.title = `${dw}${i < 2 ? '' : '曜日'} ${wxInfo(codes[i])[1]} ・ 最高 ${Math.round(max[i])}° / 最低 ${Math.round(min[i])}° ・ 降水 ${rain[i] ?? 0}%`;
      list.appendChild(li);
    });

    /* one practical sentence from the forecast */
    const maxes = max.map((v) => Number(v));
    const rainiest = times
      .map((iso, i) => ({ i, p: rain[i] ?? 0, iso }))
      .filter((x) => x.p >= 50)
      .map((x) => (x.i === 0 ? '今日' : x.i === 1 ? '明日' : WEEK[new Date(x.iso + 'T12:00:00+09:00').getDay()] + '曜'));
    const lines = [];
    lines.push(
      rainiest.length
        ? `雨の可能性：${rainiest.slice(0, 3).join('・')}（降水確率50%以上）。傘かレインポンチョを。`
        : 'この一週間は雨の可能性が低め。歩きやすい日和です。'
    );
    const coldest = Math.min(...min.map((v) => Number(v)));
    if (Number.isFinite(coldest) && coldest <= 2) lines.push(`最低 ${Math.round(coldest)}° まで下がる日があります。`);
    if (Math.max(...maxes) - Math.min(...maxes) >= 9) lines.push('日ごとの気温差が大きめ。重ね着が正解。');
    $('wx-line').textContent = lines.join(' ');

    if (typeof cur.temperature_2m === 'number') $('wear-text').textContent = clothingHint(cur.temperature_2m);

    const now = new Date();
    $('wx-updated').textContent =
      `更新 ${now.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' })}（釜山時間）`;
  }

  function weatherError() {
    $('wx-emoji').textContent = '🌥️';
    $('wx-temp').textContent = '--';
    $('wx-desc').textContent = '天気を読み込めませんでした';
    $('wx-line').innerHTML = '少し待って <button class="retry" type="button" id="wx-retry">再読み込み</button>';
    $('wx-updated').textContent = '接続エラー';
    $('wx-days').textContent = '';
    const btn = $('wx-retry');
    if (btn) btn.addEventListener('click', () => loadWeather(0), { once: true });
  }

  async function loadWeather(attempt = 0) {
    try {
      renderWeather(await getJSON(WEATHER_URL));
    } catch (e) {
      /* one quiet retry: forecast APIs occasionally answer 429 on shared IPs */
      if (attempt < 1) {
        setTimeout(() => loadWeather(attempt + 1), 1800);
      } else {
        weatherError();
      }
    }
  }

  /* ---------- FX ---------- */
  function renderFx(data) {
    const krw = data?.rates?.KRW; /* KRW per 1 JPY */
    if (typeof krw !== 'number') throw new Error('no rate');
    const per100 = krw * 100;      /* ₩ per 100円 */
    const yenPer1000 = 1000 / krw; /* 円 per 1,000ウォン */

    $('fx-100').textContent = num(per100, 0);
    $('fx-1').textContent = `1円 = ${num(krw, 2)}ウォン`;
    $('hero-fx').textContent = num(per100, 0);
    $('fx-1k').textContent = `${num(yenPer1000, 0)}円`;
    $('fx-10kjpy').textContent = `${num(per100 * 100, 0)}ウォン`;
    $('fx-50kkrw').textContent = `${num(50000 / krw, 0)}円`;

    const t = data.time_last_update_utc ? new Date(data.time_last_update_utc) : new Date();
    const md = `${t.getUTCMonth() + 1}/${t.getUTCDate()}`;
    const hm = `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
    $('fx-updated').textContent = `${md} ${hm} UTC 時点`;
  }

  async function loadFx(attempt = 0) {
    try {
      renderFx(await getJSON(FX_URL));
    } catch (e) {
      if (attempt < 1) return setTimeout(() => loadFx(attempt + 1), 1800);
      $('fx-100').textContent = '---';
      $('fx-1').textContent = '為替レートを読み込めませんでした';
      $('fx-updated').textContent = '接続エラー';
    }
  }

  /* ---------- filtering ---------- */
  const sections = [...document.querySelectorAll('main > section')];
  const cards = [...document.querySelectorAll('[data-cat]')].filter(
    (el) => el.dataset.cat !== 'all'
  );
  const tabButtons = [...document.querySelectorAll('.tab[data-filter]')];

  let currentFilter = 'all';

  function applyFilter(cat) {
    currentFilter = cat;
    tabButtons.forEach((b) => {
      const on = b.dataset.filter === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    cards.forEach((card) => {
      const match = cat === 'all' || card.dataset.cat === cat;
      card.hidden = !match;
    });

    sections.forEach((sec) => {
      const own = [...sec.querySelectorAll('[data-cat]')];
      if (!own.length) return;
      const visible = own.some((el) => !el.hidden);
      sec.classList.toggle('is-empty', !visible);
    });
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
  });

  /* ---------- search ---------- */
  const searchInputs = [$('search'), $('search-m')].filter(Boolean);
  const runSearch = (value, source) => {
    searchInputs.forEach((el) => { if (el !== source) el.value = value; });
    const q = value.trim().toLowerCase();
    if (!q) {
      applyFilter(currentFilter);
      return;
    }
    tabButtons.forEach((b) => {
      b.classList.remove('is-active');
      b.setAttribute('aria-selected', 'false');
    });
    cards.forEach((card) => {
      card.hidden = !card.textContent.toLowerCase().includes(q);
    });
    sections.forEach((sec) => {
      const own = [...sec.querySelectorAll('[data-cat]')];
      if (!own.length) return;
      sec.classList.toggle('is-empty', !own.some((el) => !el.hidden));
    });
  };
  searchInputs.forEach((el) => {
    el.addEventListener('input', () => runSearch(el.value, el));
  });

  /* ---------- bottom nav highlight ---------- */
  const navLinks = [...document.querySelectorAll('.bottom-nav a')];
  const watch = ['top', 'live', 'areas', 'deals', 'qna', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && watch.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          navLinks.forEach((a) =>
            a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id)
          );
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    watch.forEach((el) => io.observe(el));
  }

  /* ---------- reveal on scroll ---------- */
  if (!reduced && 'IntersectionObserver' in window) {
    const revealable = [...document.querySelectorAll('.card, .pr-card, .banner')];
    revealable.forEach((el) => el.classList.add('reveal'));
    const ro = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('reveal', 'in');
            ro.unobserve(en.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    revealable.forEach((el) => ro.observe(el));
    /* failsafe: never leave content invisible if the observer stays quiet */
    setTimeout(() => revealable.forEach((el) => el.classList.add('in')), 2500);
  }

  /* ---------- Q&A board ---------- */
  const QNA_SITE = 'busan';
  const QNA_KEY = 'busan_qna_preview_v1';
  const CAT_LABEL = { food: 'グルメ・カフェ', stay: 'ホテル・パス', move: '交通・買い物' };
  const SB = window.SUPABASE_CONFIG || {};
  const SB_URL = typeof SB.url === 'string' ? SB.url.trim() : '';
  const SB_KEY = typeof SB.anonKey === 'string' ? SB.anonKey.trim() : '';
  const SB_READY = /^https?:\/\//.test(SB_URL) && SB_KEY.length > 20;

  const qnaList = $('qna-list');
  const qnaStatus = $('qna-status');
  const qnaUserEl = $('qna-user');
  const qnaMsg = $('qna-msg');
  const qnaForm = $('qna-form');
  const googleBtn = $('google-login');
  const lineBtn = $('line-login');
  const logoutBtn = $('qna-logout');

  let qnaCat = 'all';
  let qnaItems = [];
  let qnaClient = null;
  let qnaUser = null;

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const readLocal = () => {
    try {
      const v = JSON.parse(localStorage.getItem(QNA_KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  };
  const writeLocal = (items) => {
    try { localStorage.setItem(QNA_KEY, JSON.stringify(items.slice(0, 40))); } catch (e) {}
  };

  function qnaSay(text) {
    if (qnaMsg) qnaMsg.textContent = text;
  }
  function qnaStatusSet(live, text) {
    if (!qnaStatus) return;
    qnaStatus.classList.toggle('is-live', !!live);
    qnaStatus.innerHTML =
      `<span aria-hidden="true">${live ? '☁️' : '🔧'}</span><span>${esc(text)}</span>`;
  }

  function qnaDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
  }

  function qnaItemHTML(it) {
    const cat = CAT_LABEL[it.category] || '質問';
    const who = esc(it.author_name || '旅行者') + (it.created_at ? ' ・ ' + qnaDate(it.created_at) : '');
    const tag = it.mine
      ? '<span class="badge sun">この端末の下書き</span>'
      : `<span class="badge">${esc(cat)}</span>`;
    return (
      `<div class="card-top">${tag}<span class="dim">${who}</span></div>` +
      `<h3>${esc(it.title)}</h3>` +
      `<p class="q-body">${esc(it.body)}</p>` +
      (it.answer ? `<p class="qna-answer"><b class="qna-who">釜山リアルガイドの回答</b>${esc(it.answer)}</p>` : '')
    );
  }

  function renderQna() {
    if (!qnaList) return;
    [...qnaList.querySelectorAll('.qna-item.is-mine')].forEach((el) => el.remove());
    const anchor = qnaList.querySelector('.qna-item');
    qnaItems.slice().reverse().forEach((it) => {
      const li = document.createElement('li');
      li.className = 'qna-item is-mine';
      li.dataset.qcat = it.category || 'food';
      li.innerHTML = qnaItemHTML(it);
      qnaList.insertBefore(li, anchor || qnaList.firstChild);
    });
    applyQnaFilter();
  }

  function applyQnaFilter() {
    if (!qnaList) return;
    let shown = 0;
    [...qnaList.querySelectorAll('.qna-item')].forEach((el) => {
      const ok = qnaCat === 'all' || el.dataset.qcat === qnaCat;
      el.hidden = !ok;
      if (ok) shown += 1;
    });
    const empty = $('qna-empty');
    if (empty) empty.hidden = shown > 0;
  }

  [...document.querySelectorAll('.chip[data-qcat]')].forEach((chip) => {
    chip.addEventListener('click', () => {
      qnaCat = chip.dataset.qcat;
      [...document.querySelectorAll('.chip[data-qcat]')].forEach((c) => {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      applyQnaFilter();
    });
  });

  function paintQnaUser() {
    if (!qnaUser) {
      if (googleBtn) googleBtn.hidden = false;
      if (lineBtn) lineBtn.hidden = false;
      if (logoutBtn) logoutBtn.hidden = true;
      if (qnaUserEl) {
        qnaUserEl.textContent = qnaClient
          ? 'ログインすると、ニックネームで質問が掲載されます。'
          : 'ログインはサーバー接続後に使えます。今の質問はこの端末にだけ保存されます。';
      }
      return;
    }
    const meta = qnaUser.user_metadata || {};
    const nick = meta.nickname || meta.full_name || meta.name || meta.preferred_username || 'ゲスト';
    if (googleBtn) googleBtn.hidden = true;
    if (lineBtn) lineBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = false;
    if (qnaUserEl) qnaUserEl.textContent = `${nick} さんでログイン中`;
  }

  async function saveProfile(consent) {
    /* ログインした会員のニックネーム・メール・同意をサイト別に1行で保存します。 */
    if (!qnaClient || !qnaUser) return;
    try {
      const meta = qnaUser.user_metadata || {};
      await qnaClient.from('profiles').upsert({
        id: qnaUser.id,
        site: QNA_SITE,
        provider: (qnaUser.app_metadata || {}).provider || null,
        email: qnaUser.email || null,
        nickname: meta.nickname || meta.name || meta.full_name || null,
        marketing_agree: !!consent
      }, { onConflict: 'id,site' });
    } catch (e) {
      /* 会員情報の保存に失敗しても投稿は続行します。 */
    }
  }

  async function loadQuestions() {
    if (!qnaClient) return;
    try {
      const { data, error } = await qnaClient
        .from('questions')
        .select('id,title,body,category,author_name,answer,created_at')
        .eq('site', QNA_SITE)
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      qnaItems = (data || []).map((it) => ({ ...it, mine: false }));
      renderQna();
    } catch (e) {
      /* 画面には下書きを出したままにする */
    }
  }

  async function initQna() {
    if (!qnaList) return;
    if (!SB_READY) {
      qnaItems = readLocal().map((it) => ({ ...it, mine: true }));
      renderQna();
      qnaStatusSet(false, 'ログイン・データベースの準備中です。投稿した質問はこの端末に一時保存されます。');
      return;
    }
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      qnaClient = mod.createClient(SB_URL, SB_KEY);
      const { data } = await qnaClient.auth.getSession();
      qnaUser = (data && data.session && data.session.user) || null;
      paintQnaUser();
      if (qnaUser) saveProfile(false);
      qnaClient.auth.onAuthStateChange((_evt, session) => {
        qnaUser = (session && session.user) || null;
        paintQnaUser();
        loadQuestions();
      });
      await loadQuestions();
      qnaStatusSet(true, '質問はサーバーに保存され、訪問した方も読めます。回答は順番にお返事します。');
    } catch (e) {
      qnaClient = null;
      qnaUser = null;
      qnaItems = readLocal().map((it) => ({ ...it, mine: true }));
      renderQna();
      paintQnaUser();
      qnaStatusSet(false, 'ログインサーバーに接続できませんでした。投稿した質問はこの端末に一時保存されます。');
    }
  }

  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      if (!qnaClient) {
        qnaSay('Googleログインはサーバー接続後に使えます。今の質問はこの端末にだけ保存されます。');
        return;
      }
      try {
        await qnaClient.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: location.origin + location.pathname }
        });
      } catch (e) {
        qnaSay('ログイン画面を開けませんでした。少し待ってからもう一度お試しください。');
      }
    });
  }

  if (lineBtn) {
    lineBtn.addEventListener('click', () => {
      qnaSay(qnaClient
        ? 'LINEログインは準備中です。Googleでのログインをご利用ください。'
        : 'LINEログインは準備中です。サーバー接続後、Googleログインをご利用ください。');
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if (qnaClient) { try { await qnaClient.auth.signOut(); } catch (e) {} }
      qnaUser = null;
      paintQnaUser();
      qnaSay('ログアウトしました。');
    });
  }

  if (qnaForm) {
    qnaForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const title = ($('qna-title')?.value || '').trim();
      const body = ($('qna-body')?.value || '').trim();
      const category = $('qna-cat')?.value || 'food';
      const consent = $('qna-consent')?.checked;

      if (title.length < 2) return qnaSay('タイトルは2文字以上で入力してください。');
      if (body.length < 5) return qnaSay('質問の内容は5文字以上で入力してください。');
      if (!consent) return qnaSay('プライバシーポリシーへの同意が必要です。');

      if (!qnaClient) {
        const items = readLocal();
        items.unshift({
          id: 'local-' + Date.now(),
          title, body, category,
          author_name: '下書き（この端末）',
          created_at: new Date().toISOString(),
          mine: true
        });
        writeLocal(items);
        qnaItems = items.map((it) => ({ ...it, mine: true }));
        renderQna();
        qnaForm.reset();
        qnaSay('この端末に一時保存しました。データベースとログインを接続すると、そのままボードに掲載できます。');
        return;
      }

      if (!qnaUser) return qnaSay('ログインしてから投稿できます。');

      const meta = qnaUser.user_metadata || {};
      const nick = meta.nickname || meta.full_name || meta.name || '旅行者';
      const btn = $('qna-submit');
      if (btn) btn.disabled = true;
      try {
        const { error } = await qnaClient.from('questions').insert({
          site: QNA_SITE,
          user_id: qnaUser.id,
          author_name: nick,
          category,
          title,
          body
        });
        if (error) throw error;
        await saveProfile(consent);
        qnaForm.reset();
        qnaSay('質問を投稿しました。回答がついたらお知らせします。');
        await loadQuestions();
      } catch (e) {
        qnaSay('投稿できませんでした。少し待ってからもう一度お試しください。(' + (e.message || 'error') + ')');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ---------- boot ---------- */
  loadWeather();
  loadFx();
  initQna();
})();
