/* BUSAN REAL GUIDE · 釜山リアルガイド
   Live weather (Open-Meteo, Busan) + JPY/KRW rate (open.er-api.com),
   card filtering, in-page search, clothing hint.
   No cookies, no storage, no third-party scripts, no trackers. */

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
  const tabButtons = [...document.querySelectorAll('.tab')];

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
  const watch = ['top', 'live', 'areas', 'deals', 'contact']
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

  /* ---------- boot ---------- */
  loadWeather();
  loadFx();
})();
