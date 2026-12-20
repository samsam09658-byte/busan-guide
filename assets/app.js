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
window.SUPABASE_CONFIG = { url: "https://kyuysseapxdvtnzbpudu.supabase.co", anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt5dXlzc2VhcHhkdnRuemJwdWR1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczOTM1MTQsImV4cCI6MjExMjk2OTUxNH0._DYMN86UhMP2_y2cMGtF5v7lzAwQa7jHOWPWzfPfUzw" };

(() => {
  'use strict';

  /* 言語は <html lang> で判定：ja / zh-TW / en / ko。通貨は ja=JPY・zh= TWD・en/ko=USD↔KRW */
  const HTML_LANG = (document.documentElement.lang || 'ja').toLowerCase();
  const LANG = HTML_LANG.indexOf('zh') === 0 ? 'zh-TW'
    : HTML_LANG.indexOf('ko') === 0 ? 'ko'
    : HTML_LANG.indexOf('en') === 0 ? 'en' : 'ja';
  const IS_ZH = LANG === 'zh-TW';
  const IS_EN = LANG === 'en';
  const IS_KO = LANG === 'ko';
  const LOCALE = IS_ZH ? 'zh-TW' : IS_EN ? 'en-US' : IS_KO ? 'ko-KR' : 'ja-JP';
  /* 4言語の文字列を選ぶ: L4(zh, ja, en, ko) */
  const L4 = (zh, ja, en, ko) => (IS_ZH ? zh : IS_EN ? en : IS_KO ? ko : ja);

  const WEATHER_URL =
    'https://api.open-meteo.com/v1/forecast' +
    '?latitude=35.1796&longitude=129.0756' +
    '&current=temperature_2m,weather_code' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code' +
    '&timezone=Asia%2FSeoul&forecast_days=7';
  const FX_BASE = IS_ZH ? 'TWD' : (IS_EN || IS_KO) ? 'USD' : 'JPY';
  const FX_URL = 'https://open.er-api.com/v6/latest/' + FX_BASE;
  const FX_UNIT = IS_ZH ? 'NT$' : (IS_EN || IS_KO) ? '$' : '¥';
  const KRW_UNIT = L4('韓元', 'ウォン', 'KRW', '원');

  /* 円(または台湾ドル)↔ウォン計算用の状態。通信できないときは目安の固定レートで計算します。 */
  const FALLBACK_JPY_KRW = 9.5;    /* 1円あたりのウォン（目安） */
  const FALLBACK_TWD_KRW = 40.5;   /* 1台湾ドルあたりのウォン（目安） */
  const FALLBACK_USD_KRW = 1450;   /* 1米ドルあたりのウォン（目安） */
  const FALLBACK_RATE = IS_ZH ? FALLBACK_TWD_KRW : (IS_EN || IS_KO) ? FALLBACK_USD_KRW : FALLBACK_JPY_KRW;
  let fxRate = null;               /* KRW per 1 JPY / 1 TWD / 1 USD */
  let fxIsLive = false;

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
  const WMO_ZH = {
    0: '晴朗', 1: '晴時多雲', 2: '多雲時晴', 3: '多雲',
    45: '霧', 48: '霧（結冰）', 51: '毛毛雨', 53: '毛毛雨', 55: '較強毛毛雨',
    56: '凍毛毛雨', 57: '凍毛毛雨', 61: '小雨', 63: '雨', 65: '大雨',
    66: '凍雨', 67: '凍雨', 71: '小雪', 73: '雪', 75: '大雪', 77: '雪粒',
    80: '短暫小雨', 81: '陣雨', 82: '強陣雨', 85: '陣雪', 86: '強陣雪',
    95: '雷雨', 96: '雷雨（冰雹）', 99: '強烈雷雨'
  };
  const WMO_EN = {
    0: 'Clear', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Fog (freezing)', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
    56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
    66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
    80: 'Light showers', 81: 'Showers', 82: 'Heavy showers', 85: 'Snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Severe thunderstorm'
  };
  const WMO_KO = {
    0: '맑음', 1: '대체로 맑음', 2: '구름 조금', 3: '흐림',
    45: '안개', 48: '서리 안개', 51: '약한 이슬비', 53: '이슬비', 55: '강한 이슬비',
    56: '어는 이슬비', 57: '어는 이슬비', 61: '약한 비', 63: '비', 65: '강한 비',
    66: '어는 비', 67: '어는 비', 71: '약한 눈', 73: '눈', 75: '많은 눈', 77: '눈날림',
    80: '약한 소나기', 81: '소나기', 82: '강한 소나기', 85: '눈 소나기', 86: '많은 눈 소나기',
    95: '천둥번개', 96: '천둥번개·우박', 99: '강한 천둥번개'
  };
  const wxInfo = (code) => {
    if (IS_EN) return [(WMO[code] || ['🌡️'])[0], WMO_EN[code] || 'Weather info'];
    if (IS_KO) return [(WMO[code] || ['🌡️'])[0], WMO_KO[code] || '날씨 정보'];
    const e = WMO[code] || ['🌡️', IS_ZH ? '天氣資訊' : '天気情報'];
    return [e[0], IS_ZH ? (WMO_ZH[code] || '天氣資訊') : e[1]];
  };

  const WEEK = IS_ZH
    ? ['日', '一', '二', '三', '四', '五', '六']
    : IS_EN
    ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    : ['日', '月', '火', '水', '木', '金', '土'];
  /* day name with locale-aware suffix: 曜日 / 요일 / plain for en */
  const dayName = (d, i) => {
    if (IS_EN) return i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : WEEK[d];
    if (IS_KO) return i === 0 ? '오늘' : i === 1 ? '내일' : WEEK[d] + '요일';
    if (IS_ZH) return i === 0 ? '今天' : i === 1 ? '明天' : '週' + WEEK[d];
    return i === 0 ? '今日' : i === 1 ? '明日' : WEEK[d] + '曜日';
  };
  const num = (v, d = 0) =>
    Number(v).toLocaleString(LOCALE, { minimumFractionDigits: d, maximumFractionDigits: d });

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
    if (IS_EN) {
      if (t >= 27) return 'Short sleeves are plenty. Strong sun — bring a hat and water.';
      if (t >= 23) return 'Short sleeves + a light layer. It cools down by the water when the wind picks up.';
      if (t >= 19) return 'Long sleeves with a light jacket. One extra layer for mornings and evenings.';
      if (t >= 13) return 'A coat or heavy jacket. The sea breeze makes it feel colder.';
      if (t >= 5)  return 'A down jacket or wool coat plus a scarf is a safe bet.';
      return 'Wrap up warm. Down jacket, gloves and thick socks.';
    }
    if (IS_KO) {
      if (t >= 27) return '반소매로 충분해요. 햇살이 강하니 모자와 물을 챙기세요.';
      if (t >= 23) return '반소매+얇은 겉옷. 바닷가에선 바람이 불면 조금 서늘해요.';
      if (t >= 19) return '긴팔에 가벼운 재킷. 아침저녁엔 한 겹 더.';
      if (t >= 13) return '코트나 두꺼운 재킷. 바닷바람 때문에 체감이 더 낮아져요.';
      if (t >= 5)  return '패딩이나 울 코트+머플러가 안심이에요.';
      return '단단히 방한하세요. 패딩, 장갑, 따뜻한 양말까지.';
    }
    if (IS_ZH) {
      if (t >= 27) return '短袖就夠了。陽光強，記得戴帽子和多喝水。';
      if (t >= 23) return '短袖＋薄外套。海邊起風時會涼一點。';
      if (t >= 19) return '長袖加薄外套。早晚記得多穿一件。';
      if (t >= 13) return '建議大衣或厚外套。海風會讓體感溫度更低。';
      if (t >= 5)  return '羽絨衣或羊毛大衣＋圍巾比較安心。';
      return '做好保暖。羽絨衣、手套、厚襪子都帶上。';
    }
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
    $('wx-desc').textContent = IS_EN
      ? `${label} · Busan (Haeundae / Seomyeon area)`
      : IS_KO
      ? `${label} · 부산(해운대·서면 권역 기준)`
      : IS_ZH
      ? `${label} ・ 釜山（海雲台・西面一帶）`
      : `${label} ・ 釜山（海雲台・西面エリア基準）`;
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
      const dw = dayName(d.getDay(), i);
      const li = document.createElement('li');
      li.className = 'wx-day' + (i === 0 ? ' is-today' : '');
      li.innerHTML =
        `<span class="dw">${dw}</span>` +
        `<span class="di" aria-hidden="true">${wxInfo(codes[i])[0]}</span>` +
        `<span class="dt">${Math.round(max[i])}°</span>` +
        `<span class="dn">${Math.round(min[i])}°</span>` +
        `<span class="dp">${rain[i] ?? 0}%</span>`;
      li.title = IS_EN
        ? `${dw} ${wxInfo(codes[i])[1]} · High ${Math.round(max[i])}° / Low ${Math.round(min[i])}° · Rain ${rain[i] ?? 0}%`
        : IS_KO
        ? `${dw} ${wxInfo(codes[i])[1]} · 최고 ${Math.round(max[i])}° / 최저 ${Math.round(min[i])}° · 강수 ${rain[i] ?? 0}%`
        : IS_ZH
        ? `${dw} ${wxInfo(codes[i])[1]} ・ 最高 ${Math.round(max[i])}° / 最低 ${Math.round(min[i])}° ・ 降雨 ${rain[i] ?? 0}%`
        : `${dw}${i < 2 ? '' : '曜日'} ${wxInfo(codes[i])[1]} ・ 最高 ${Math.round(max[i])}° / 最低 ${Math.round(min[i])}° ・ 降水 ${rain[i] ?? 0}%`;
      list.appendChild(li);
    });

    /* one practical sentence from the forecast */
    const maxes = max.map((v) => Number(v));
    const rainiest = times
      .map((iso, i) => ({ i, p: rain[i] ?? 0, iso }))
      .filter((x) => x.p >= 50)
      .map((x) => {
        const w = WEEK[new Date(x.iso + 'T12:00:00+09:00').getDay()];
        if (IS_ZH) return x.i === 0 ? '今天' : x.i === 1 ? '明天' : '週' + w;
        if (IS_EN) return x.i === 0 ? 'today' : x.i === 1 ? 'tomorrow' : w;
        if (IS_KO) return x.i === 0 ? '오늘' : x.i === 1 ? '내일' : w + '요일';
        return x.i === 0 ? '今日' : x.i === 1 ? '明日' : w + '曜';
      });
    const lines = [];
    if (IS_EN) {
      lines.push(
        rainiest.length
          ? `Chance of rain: ${rainiest.slice(0, 3).join(', ')} (50%+). Bring an umbrella or rain poncho.`
          : 'Little rain expected this week — good weather for walking.'
      );
      const coldest = Math.min(...min.map((v) => Number(v)));
      if (Number.isFinite(coldest) && coldest <= 2) lines.push(`Some days drop to ${Math.round(coldest)}° — add an extra layer.`);
      if (Math.max(...maxes) - Math.min(...maxes) >= 9) lines.push('Temperature swings are big day to day. Layers are the answer.');
    } else if (IS_KO) {
      lines.push(
        rainiest.length
          ? `비 소식: ${rainiest.slice(0, 3).join(', ')} (강수 확률 50% 이상). 우산이나 간이 우비를 챙기세요.`
          : '이번 주는 비 소식이 적어요. 걷기 좋은 날씨입니다.'
      );
      const coldest = Math.min(...min.map((v) => Number(v)));
      if (Number.isFinite(coldest) && coldest <= 2) lines.push(`최저 ${Math.round(coldest)}°까지 내려가는 날이 있어요. 한 겹 더 챙기세요.`);
      if (Math.max(...maxes) - Math.min(...maxes) >= 9) lines.push('낮과 밤 기온 차가 커요. 겹쳐 입는 게 정답.');
    } else if (IS_ZH) {
      lines.push(
        rainiest.length
          ? `可能下雨：${rainiest.slice(0, 3).join('、')}（降雨機率 50% 以上）。記得帶傘或輕便雨衣。`
          : '這週降雨機率偏低，適合出門散步。'
      );
      const coldest = Math.min(...min.map((v) => Number(v)));
      if (Number.isFinite(coldest) && coldest <= 2) lines.push(`最低會降到 ${Math.round(coldest)}° 的日子，記得多加一件。`);
      if (Math.max(...maxes) - Math.min(...maxes) >= 9) lines.push('日夜溫差偏大，洋蔥式穿搭最保險。');
    } else {
      lines.push(
        rainiest.length
          ? `雨の可能性：${rainiest.slice(0, 3).join('・')}（降水確率50%以上）。傘かレインポンチョを。`
          : 'この一週間は雨の可能性が低め。歩きやすい日和です。'
      );
      const coldest = Math.min(...min.map((v) => Number(v)));
      if (Number.isFinite(coldest) && coldest <= 2) lines.push(`最低 ${Math.round(coldest)}° まで下がる日があります。`);
      if (Math.max(...maxes) - Math.min(...maxes) >= 9) lines.push('日ごとの気温差が大きめ。重ね着が正解。');
    }
    $('wx-line').textContent = lines.join(' ');

    if (typeof cur.temperature_2m === 'number') $('wear-text').textContent = clothingHint(cur.temperature_2m);

    const now = new Date();
    $('wx-updated').textContent =
      IS_EN ? `Updated ${now.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' })} (Busan time)`
      : IS_KO ? `업데이트 ${now.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' })} (부산 시간)`
      : `更新 ${now.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' })}（釜山時間）`;
  }

  function weatherError() {
    $('wx-emoji').textContent = '🌥️';
    $('wx-temp').textContent = '--';
    $('wx-desc').textContent = L4('無法載入天氣', '天気を読み込めませんでした', 'Could not load the weather', '날씨를 불러오지 못했어요');
    $('wx-line').innerHTML = L4(
      '稍等一下 <button class="retry" type="button" id="wx-retry">重新載入</button>',
      '少し待って <button class="retry" type="button" id="wx-retry">再読み込み</button>',
      'One moment <button class="retry" type="button" id="wx-retry">Reload</button>',
      '잠시 후 <button class="retry" type="button" id="wx-retry">다시 시도</button>'
    );
    $('wx-updated').textContent = L4('連線錯誤', '接続エラー', 'Connection error', '연결 실패');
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
    const krw = data?.rates?.KRW; /* KRW per 1 JPY / 1 TWD */
    if (typeof krw !== 'number') throw new Error('no rate');
    const per100 = krw * 100;      /* ₩ per 100円 / 100台幣 */
    const yenPer1000 = 1000 / krw; /* 円 or 台幣 per 1,000ウォン */

    $('fx-100').textContent = num(per100, 0);
    $('hero-fx').textContent = num(per100, 0);
    if (IS_EN) {
      $('fx-1').textContent = `1 USD = ${num(krw, 2)} KRW`;
      $('fx-1k').textContent = `${num(1000 / krw, 2)} USD`;
      $('fx-10kjpy').textContent = `${num(krw * 10, 0)} KRW`;
      $('fx-50kkrw').textContent = `${num(50000 / krw, 0)} USD`;
    } else if (IS_KO) {
      $('fx-1').textContent = `1달러 = ${num(krw, 2)}원`;
      $('fx-1k').textContent = `${num(1000 / krw, 2)}달러`;
      $('fx-10kjpy').textContent = `${num(krw * 10, 0)}원`;
      $('fx-50kkrw').textContent = `${num(50000 / krw, 0)}달러`;
    } else if (IS_ZH) {
      $('fx-1').textContent = `1 台幣 = ${num(krw, 2)} 韓元`;
      $('fx-1k').textContent = `${num(yenPer1000, 0)} 台幣`;
      $('fx-10kjpy').textContent = `${num(per100 * 100, 0)} 韓元`;
      $('fx-50kkrw').textContent = `${num(50000 / krw, 0)} 台幣`;
    } else {
      $('fx-1').textContent = `1円 = ${num(krw, 2)}ウォン`;
      $('fx-1k').textContent = `${num(yenPer1000, 0)}円`;
      $('fx-10kjpy').textContent = `${num(per100 * 100, 0)}ウォン`;
      $('fx-50kkrw').textContent = `${num(50000 / krw, 0)}円`;
    }

    fxRate = krw;
    fxIsLive = true;
    renderConverter();

    const t = data.time_last_update_utc ? new Date(data.time_last_update_utc) : new Date();
    const md = `${t.getUTCMonth() + 1}/${t.getUTCDate()}`;
    const hm = `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
    $('fx-updated').textContent = IS_ZH ? `${md} ${hm} UTC 更新` : IS_EN ? `${md} ${hm} UTC` : IS_KO ? `${md} ${hm} UTC 기준` : `${md} ${hm} UTC 時点`;
  }

  async function loadFx(attempt = 0) {
    try {
      renderFx(await getJSON(FX_URL));
    } catch (e) {
      if (attempt < 1) return setTimeout(() => loadFx(attempt + 1), 1800);
      fxRate = FALLBACK_RATE;
      fxIsLive = false;
      $('fx-100').textContent = '---';
      $('fx-1').textContent = L4(
        '無法載入匯率（以參考匯率計算）',
        '為替レートを読み込めませんでした（目安のレートで計算）',
        'Could not load the rate (using a guide rate)',
        '환율을 불러오지 못했어요 (기준 환율로 계산)'
      );
      $('fx-updated').textContent = L4('連線錯誤', '接続エラー', 'Connection error', '연결 실패');
      renderConverter();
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
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.filter);
      /* カテゴリを切り替えたら、指差しカードの場面タブも整合させる */
      if (phraseCards.length) applyPhraseFilter(phraseTab);
    });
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
  const watch = ['top', 'live', 'areas', 'phrases', 'deals', 'qna', 'contact']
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
  const CAT_LABEL = IS_ZH
    ? { food: '美食・咖啡廳', stay: '住宿・通行證', move: '交通・購物' }
    : IS_EN
    ? { food: 'Food & cafés', stay: 'Hotels & passes', move: 'Transport & shopping' }
    : IS_KO
    ? { food: '맛집·카페', stay: '호텔·패스', move: '교통·쇼핑' }
    : { food: 'グルメ・カフェ', stay: 'ホテル・パス', move: '交通・買い物' };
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
    return d.toLocaleDateString(LOCALE, { month: 'numeric', day: 'numeric' });
  }

  function qnaItemHTML(it) {
    const cat = CAT_LABEL[it.category] || L4('問題', '質問', 'Question', '질문');
    const who = esc(it.author_name || L4('旅客', '旅行者', 'Traveller', '여행자')) + (it.created_at ? ' ・ ' + qnaDate(it.created_at) : '');
    const tag = it.mine
      ? `<span class="badge sun">${L4('此裝置的草稿', 'この端末の下書き', 'Draft on this device', '이 기기의 임시 글')}</span>`
      : `<span class="badge">${esc(cat)}</span>`;
    return (
      `<div class="card-top">${tag}<span class="dim">${who}</span></div>` +
      `<h3>${esc(it.title)}</h3>` +
      `<p class="q-body">${esc(it.body)}</p>` +
      (it.answer ? `<p class="qna-answer"><b class="qna-who">${L4('釜山真實指南的回覆', '釜山リアルガイドの回答', 'Busan Real Guide\'s answer', '부산 리얼 가이드의 답변')}</b>${esc(it.answer)}</p>` : '')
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
          ? L4('登入後，就能用暱稱張貼問題。', 'ログインすると、ニックネームで質問が掲載されます。', 'Sign in and your question appears under your nickname.', '로그인하면 닉네임으로 질문이 게시됩니다.')
          : L4('登入功能會在連上伺服器後啟用。現在的問題只會儲存在這台裝置。', 'ログインはサーバー接続後に使えます。今の質問はこの端末にだけ保存されます。', 'Sign-in turns on once the server is connected. For now questions are saved on this device only.', '로그인은 서버 연결 후에 열립니다. 지금 올린 질문은 이 기기에만 저장돼요.');
      }
      return;
    }
    const meta = qnaUser.user_metadata || {};
    const nick = meta.nickname || meta.full_name || meta.name || meta.preferred_username || L4('訪客', 'ゲスト', 'Guest', '손님');
    if (googleBtn) googleBtn.hidden = true;
    if (lineBtn) lineBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = false;
    if (qnaUserEl) qnaUserEl.textContent = IS_ZH ? `${nick} 登入中` : IS_EN ? `Signed in as ${nick}` : IS_KO ? `${nick} 님으로 로그인됨` : `${nick} さんでログイン中`;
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
      qnaStatusSet(false, L4('正在準備登入與資料庫。張貼的問題會暫時保存在這台裝置。', 'ログイン・データベースの準備中です。投稿した質問はこの端末に一時保存されます。', 'Login and database are being set up. Posted questions are saved on this device for now.', '로그인·데이터베이스 준비 중입니다. 올린 질문은 이 기기에 임시 저장돼요.'));
      return;
    }
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      qnaClient = window.__SB_CLIENT || mod.createClient(SB_URL, SB_KEY);
      window.__SB_CLIENT = qnaClient;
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
      qnaStatusSet(true, L4('問題會儲存在伺服器上，其他訪客也能看到。回覆會依序為你解答。', '質問はサーバーに保存され、訪問した方も読めます。回答は順番にお返事します。', 'Questions are stored on the server so other visitors can read them too. We answer in order.', '질문은 서버에 저장되어 다른 방문자도 볼 수 있어요. 답변은 순서대로 달아 드려요.'));
    } catch (e) {
      qnaClient = null;
      qnaUser = null;
      qnaItems = readLocal().map((it) => ({ ...it, mine: true }));
      renderQna();
      paintQnaUser();
      qnaStatusSet(false, L4('無法連線到登入伺服器。張貼的問題會暫時保存在這台裝置。', 'ログインサーバーに接続できませんでした。投稿した質問はこの端末に一時保存されます。', 'Could not reach the login server. Posted questions are saved on this device for now.', '로그인 서버에 연결하지 못했어요. 올린 질문은 이 기기에 임시 저장돼요.'));
    }
  }

  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      if (!qnaClient) {
        qnaSay(L4('Google 登入會在連上伺服器後啟用。現在的問題只會儲存在這台裝置。', 'Googleログインはサーバー接続後に使えます。今の質問はこの端末にだけ保存されます。', 'Google sign-in turns on once the server is connected. For now questions are saved on this device only.', 'Google 로그인은 서버 연결 후에 열립니다. 지금 올린 질문은 이 기기에만 저장돼요.'));
        return;
      }
      try {
        await qnaClient.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: location.origin + location.pathname }
        });
      } catch (e) {
        qnaSay(L4('無法開啟登入畫面。請稍等一下再試一次。', 'ログイン画面を開けませんでした。少し待ってからもう一度お試しください。', 'Could not open the sign-in screen. Wait a moment and try again.', '로그인 창을 열지 못했어요. 잠시 후 다시 시도해 주세요.'));
      }
    });
  }

  if (lineBtn) {
    lineBtn.addEventListener('click', () => {
      qnaSay(qnaClient
        ? L4('LINE 登入正在準備中，請改用 Google 登入。', 'LINEログインは準備中です。Googleでのログインをご利用ください。', 'LINE sign-in is coming soon. Please use Google instead.', 'LINE 로그인은 준비 중이에요. Google 로그인을 이용해 주세요.')
        : L4('LINE 登入正在準備中。連上伺服器後請改用 Google 登入。', 'LINEログインは準備中です。サーバー接続後、Googleログインをご利用ください。', 'LINE sign-in is coming soon. Once connected, please use Google sign-in.', 'LINE 로그인은 준비 중이에요. 서버 연결 후 Google 로그인을 이용해 주세요.'));
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      if (qnaClient) { try { await qnaClient.auth.signOut(); } catch (e) {} }
      qnaUser = null;
      paintQnaUser();
      qnaSay(L4('已登出。', 'ログアウトしました。', 'Signed out.', '로그아웃했어요.'));
    });
  }

  if (qnaForm) {
    qnaForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const title = ($('qna-title')?.value || '').trim();
      const body = ($('qna-body')?.value || '').trim();
      const category = $('qna-cat')?.value || 'food';
      const consent = $('qna-consent')?.checked;

      if (title.length < 2) return qnaSay(L4('標題請輸入 2 個字以上。', 'タイトルは2文字以上で入力してください。', 'Enter a title of at least 2 characters.', '제목은 2자 이상 입력해 주세요.'));
      if (body.length < 5) return qnaSay(L4('問題內容請輸入 5 個字以上。', '質問の内容は5文字以上で入力してください。', 'Enter at least 5 characters for your question.', '질문 내용은 5자 이상 입력해 주세요.'));
      if (!consent) return qnaSay(L4('必須同意隱私權政策。', 'プライバシーポリシーへの同意が必要です。', 'You need to agree to the privacy policy.', '개인정보 처리방침에 동의해야 올릴 수 있어요.'));

      if (!qnaClient) {
        const items = readLocal();
        items.unshift({
          id: 'local-' + Date.now(),
          title, body, category,
          author_name: L4('草稿（此裝置）', '下書き（この端末）', 'Draft (this device)', '임시 글(이 기기)'),
          created_at: new Date().toISOString(),
          mine: true
        });
        writeLocal(items);
        qnaItems = items.map((it) => ({ ...it, mine: true }));
        renderQna();
        qnaForm.reset();
        qnaSay(L4('已暫時儲存在這台裝置。連上資料庫與登入後，就能直接刊登在問題板上。', 'この端末に一時保存しました。データベースとログインを接続すると、そのままボードに掲載できます。', 'Saved on this device for now. Once the database and login are connected, it can go straight onto the board.', '이 기기에 임시 저장했어요. 데이터베이스와 로그인을 연결하면 그대로 게시판에 올라갑니다.'));
        return;
      }

      if (!qnaUser) return qnaSay(L4('登入後才能張貼問題。', 'ログインしてから投稿できます。', 'Log in to post a question.', '로그인한 뒤에 질문을 올릴 수 있어요.'));

      const meta = qnaUser.user_metadata || {};
      const nick = meta.nickname || meta.full_name || meta.name || L4('旅客', '旅行者', 'Traveller', '여행자');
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
        qnaSay(L4('已張貼問題。有回覆時會通知你。', '質問を投稿しました。回答がついたらお知らせします。', 'Question posted. We will let you know when there is an answer.', '질문을 올렸어요. 답변이 달리면 알려 드릴게요.'));
        await loadQuestions();
      } catch (e) {
        qnaSay(L4('無法張貼問題。請稍等一下再試一次。(', '投稿できませんでした。少し待ってからもう一度お試しください。(', 'Could not post the question. Wait a moment and try again. (', '질문을 올리지 못했어요. 잠시 후 다시 시도해 주세요. (') + (e.message || 'error') + ')');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ---------- 匯率快速換算 / 両替かんたん計算 ---------- */
  const calcIn = $('calc-in');
  const calcOut = $('calc-out');
  const calcRateEl = $('calc-rate');
  const dirJpyBtn = $('dir-jpy');
  const dirKrwBtn = $('dir-krw');
  const chipsJpy = $('calc-chips-jpy');
  const chipsKrw = $('calc-chips-krw');
  const calcInLabel = $('calc-in-label');
  const calcOutLabel = $('calc-out-label');
  let calcDir = 'jpy2krw';

  function calcNumber(str) {
    const n = Number(String(str || '').replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }

  function calcUpdate() {
    if (!calcIn || !calcOut) return;
    const amount = calcNumber(calcIn.value);
    if (!amount) {
      calcOut.textContent = '—';
      return;
    }
    const rate = fxRate || FALLBACK_RATE;
    calcOut.textContent = calcDir === 'jpy2krw'
      ? '₩ ' + num(Math.round(amount * rate))
      : FX_UNIT + ' ' + num(Math.round(amount / rate));
  }

  function renderConverter() {
    if (calcRateEl) {
      const rate = fxRate || FALLBACK_RATE;
      calcRateEl.textContent = IS_EN
        ? (fxIsLive ? 'Now ' : 'Guide ') + '1 USD = ' + rate.toFixed(2) + ' KRW'
        : IS_KO
        ? (fxIsLive ? '현재 ' : '기준 ') + '1달러 = ' + rate.toFixed(2) + '원'
        : IS_ZH
        ? (fxIsLive ? '目前 ' : '參考 ') + '1 台幣 = ' + rate.toFixed(2) + ' 韓元'
        : (fxIsLive ? '現在 ' : '目安 ') + '1円 = ' + rate.toFixed(2) + 'ウォン';
    }
    calcUpdate();
  }

  function setCalcDir(dir) {
    calcDir = dir === 'krw2jpy' ? 'krw2jpy' : 'jpy2krw';
    const isJpy = calcDir === 'jpy2krw';
    if (dirJpyBtn) {
      dirJpyBtn.classList.toggle('is-active', isJpy);
      dirJpyBtn.setAttribute('aria-pressed', isJpy ? 'true' : 'false');
    }
    if (dirKrwBtn) {
      dirKrwBtn.classList.toggle('is-active', !isJpy);
      dirKrwBtn.setAttribute('aria-pressed', !isJpy ? 'true' : 'false');
    }
    if (chipsJpy) chipsJpy.hidden = !isJpy;
    if (chipsKrw) chipsKrw.hidden = isJpy;
    const IN_LABEL = L4('新台幣（NT$）', '日本円（¥）', 'US dollar ($)', '미국 달러 ($)');
    const OUT_LABEL = L4('韓元（₩）', '韓国ウォン（₩）', 'Korean won (₩)', '한국 원 (₩)');
    if (calcInLabel) calcInLabel.textContent = isJpy ? IN_LABEL : OUT_LABEL;
    if (calcOutLabel) calcOutLabel.textContent = isJpy ? OUT_LABEL : IN_LABEL;
    if (calcIn) {
      calcIn.value = '';
      calcIn.placeholder = isJpy ? ((IS_EN || IS_KO) ? '10' : '1000') : '10000';
      calcIn.setAttribute('aria-label', isJpy
        ? L4('新台幣金額', '日本円の金額', 'Amount in US dollars', '달러 금액')
        : L4('韓元金額', '韓国ウォンの金額', 'Amount in Korean won', '원 금액'));
    }
    calcUpdate();
  }

  if (calcIn) calcIn.addEventListener('input', calcUpdate);
  if (dirJpyBtn) dirJpyBtn.addEventListener('click', () => setCalcDir('jpy2krw'));
  if (dirKrwBtn) dirKrwBtn.addEventListener('click', () => setCalcDir('krw2jpy'));

  const calcSwap = $('calc-swap');
  if (calcSwap) {
    calcSwap.addEventListener('click', () => {
      const rate = fxRate || FALLBACK_RATE;
      const amount = calcNumber(calcIn ? calcIn.value : '');
      const converted = amount ? (calcDir === 'jpy2krw' ? amount * rate : amount / rate) : 0;
      setCalcDir(calcDir === 'jpy2krw' ? 'krw2jpy' : 'jpy2krw');
      if (converted && calcIn) {
        calcIn.value = String(Math.round(converted));
        calcUpdate();
      }
    });
  }

  [...document.querySelectorAll('.chip[data-calc]')].forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!calcIn) return;
      calcIn.value = chip.dataset.calc;
      calcUpdate();
    });
  });

  /* ---------- 指差し韓国語カード ---------- */
  const phraseCards = [...document.querySelectorAll('.phrase[data-pcat]')];
  const phraseTabs = [...document.querySelectorAll('.chip[data-ptab]')];
  const showModal = $('show-modal');
  const showKr = $('show-kr');
  const showJp = $('show-jp');
  const showCloseBtn = $('show-close');
  let phraseTab = 'all';
  let showFocus = null;

  function applyPhraseFilter(tab) {
    phraseTab = tab || 'all';
    phraseTabs.forEach((c) => {
      const on = c.dataset.ptab === phraseTab;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const pageOk = currentFilter === 'all' || currentFilter === 'tips';
    phraseCards.forEach((card) => {
      const match = phraseTab === 'all' || card.dataset.pcat === phraseTab;
      card.hidden = !(match && pageOk);
    });
  }

  function showPhrase(kr, jp) {
    if (!showModal) return;
    showFocus = document.activeElement;
    const text = String(kr || '');
    if (showKr) {
      showKr.textContent = text;
      showKr.style.fontSize =
        text.length > 26 ? 'clamp(24px,6.4vw,38px)'
        : text.length > 16 ? 'clamp(30px,8.2vw,50px)'
        : 'clamp(36px,10.4vw,62px)';
    }
    if (showJp) showJp.textContent = String(jp || '');
    showModal.hidden = false;
    document.body.classList.add('show-open');
    if (showCloseBtn) showCloseBtn.focus();
  }

  function hidePhrase() {
    if (!showModal || showModal.hidden) return;
    showModal.hidden = true;
    document.body.classList.remove('show-open');
    if (showFocus && typeof showFocus.focus === 'function') showFocus.focus();
  }

  if (showCloseBtn) showCloseBtn.addEventListener('click', hidePhrase);
  if (showModal) {
    showModal.addEventListener('click', (ev) => {
      if (ev.target === showModal) hidePhrase();
    });
  }
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') hidePhrase();
  });

  function legacyCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => legacyCopy(text));
    }
    return Promise.resolve(legacyCopy(text));
  }

  document.addEventListener('click', (ev) => {
    const target = ev.target;
    if (!target || typeof target.closest !== 'function') return;

    const bigBtn = target.closest('.js-big');
    if (bigBtn) {
      const card = bigBtn.closest('.phrase');
      const kr = card ? card.querySelector('.phrase-kr') : null;
      const jp = card ? card.querySelector('.phrase-jp') : null;
      showPhrase(kr ? kr.textContent.trim() : '', jp ? jp.textContent.trim() : '');
      return;
    }

    const copyBtn = target.closest('.js-copy');
    if (copyBtn) {
      const card = copyBtn.closest('.phrase');
      const kr = card ? card.querySelector('.phrase-kr') : null;
      const original = copyBtn.textContent;
      copyToClipboard(kr ? kr.textContent.trim() : '').then((ok) => {
        copyBtn.textContent = ok ? L4('已複製', 'コピーしました', 'Copied', '복사됨') : L4('無法複製', 'コピーできません', 'Could not copy', '복사 실패');
        setTimeout(() => { copyBtn.textContent = original; }, 1600);
      });
    }
  });

  phraseTabs.forEach((chip) => {
    chip.addEventListener('click', () => applyPhraseFilter(chip.dataset.ptab));
  });

  /* ホテル名・住所を大きく見せる（この端末にだけ保存） */
  const ADDR_KEY = 'busan_addr_v1';
  const addrInput = $('addr-input');
  if (addrInput) {
    try {
      const saved = localStorage.getItem(ADDR_KEY);
      if (saved) addrInput.value = saved;
    } catch (e) {}
    addrInput.addEventListener('input', () => {
      try { localStorage.setItem(ADDR_KEY, addrInput.value.slice(0, 120)); } catch (e) {}
    });
  }
  const addrShowBtn = $('addr-show');
  if (addrShowBtn) {
    addrShowBtn.addEventListener('click', () => {
      const value = addrInput ? addrInput.value.trim() : '';
      if (!value) {
        if (addrInput) addrInput.focus();
        return;
      }
      showPhrase(value, L4('請帶我到這個地址（給司機看）', 'この住所まで行ってください（運転手の方に見せてください）', 'Please take me to this address (show to the driver)', '이 주소로 가 주세요 (기사님께 보여 주세요)'));
    });
  }

  /* ---------- 共有 ---------- */
  const shareBtn = $('share-page');
  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const data = IS_ZH
        ? {
            title: '釜山真實指南｜在地視角的釜山自由行指南',
            text: '釜山天氣・匯率換算・韓語指指卡，全部都在這一頁。',
            url: location.href.split('#')[0]
          }
        : IS_EN
        ? {
            title: 'Busan Real Guide | Local\'s-eye Busan travel guide',
            text: 'Busan weather, USD↔KRW converter and Korean phrase cards — all on one page.',
            url: location.href.split('#')[0]
          }
        : IS_KO
        ? {
            title: '부산 리얼 가이드 | 현지인 시선의 부산 여행 가이드',
            text: '부산 날씨·환율 계산·여행 표현 카드가 한 페이지에.',
            url: location.href.split('#')[0]
          }
        : {
            title: '釜山リアルガイド｜地元目線の釜山旅行ガイド',
            text: '釜山の天気・両替計算・指差し韓国語カードが1ページに。',
            url: location.href.split('#')[0]
          };
      const original = shareBtn.innerHTML;
      if (navigator.share) {
        try {
          await navigator.share(data);
          return;
        } catch (e) {
          /* 共有をキャンセルした場合もコピーには進みません */
          if (e && e.name === 'AbortError') return;
        }
      }
      const ok = await copyToClipboard(data.url);
      shareBtn.textContent = ok
        ? L4('已複製網址', 'URLをコピーしました', 'Link copied', '링크를 복사했어요')
        : L4('無法複製這頁的網址', 'このページのURLをコピーできませんでした', 'Could not copy this page\'s link', '이 페이지의 링크를 복사하지 못했어요');
      setTimeout(() => { shareBtn.innerHTML = original; }, 2000);
    });
  }

  /* ---------- boot ---------- */
  loadWeather();
  loadFx();
  initQna();
  setCalcDir('jpy2krw');
  renderConverter();
  applyPhraseFilter('all');
})();
