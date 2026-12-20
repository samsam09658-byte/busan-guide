/* Pickle · 커뮤니티 게시판 + 🚕 택시 쉐어 (community.js)
   Supabase tables: community_posts / community_comments / taxi_shares / taxi_share_comments
   설정: window.COMMUNITY_CONFIG = { site: 'busan' | 'fukuoka', lang: 'ja' | 'zh-TW' | 'ko' }
                              (없으면 window.SAVED_CONFIG 에서 유도)
   로그인 클라이언트는 saved.js / app.js 가 만든 window.__SB_CLIENT 를 공유합니다. */
window.COMMUNITY_CONFIG = window.COMMUNITY_CONFIG || (() => {
  const sc = window.SAVED_CONFIG || {};
  return {
    site: sc.site === 'fukunyan' ? 'fukuoka' : 'busan',
    lang: sc.lang === 'ko' ? 'ko' : sc.lang === 'zh-TW' ? 'zh-TW' : sc.lang === 'en' ? 'en' : 'ja'
  };
})();

(() => {
  'use strict';

  const CFG = window.COMMUNITY_CONFIG || {};
  const SITE = CFG.site === 'fukuoka' ? 'fukuoka' : 'busan';
  const LANG = CFG.lang === 'ko' ? 'ko' : CFG.lang === 'zh-TW' ? 'zh-TW' : CFG.lang === 'en' ? 'en' : 'ja';
  const LOCALE = LANG === 'ko' ? 'ko-KR' : LANG === 'zh-TW' ? 'zh-TW' : LANG === 'en' ? 'en-US' : 'ja-JP';
  const IS_KO = LANG === 'ko';
  const IS_ZH = LANG === 'zh-TW';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ------------------------------------------------------------------ */
  /* 문구                                                                */
  /* ------------------------------------------------------------------ */
  const T = {
    ja: {
      boardTitle: '🗣️ 旅行者の声 — クチコミ・質問・お得情報',
      boardSub: '旅行者が実際に体験したこと・知りたいことを、みんなで共有する掲示板です。',
      boardLive: 'どなたでも読めます。ログインすると投稿・コメントができます。',
      catAll: 'すべて', catQuestion: '質問', catReview: 'クチコミ', catTip: '情報・お得情報',
      empty: 'まだ投稿がありません。最初のひとことをどうぞ。',
      formTitle: '新しく投稿する',
      titleLabel: 'タイトル', titlePh: '例）海雲台の朝ごはん、ここがおいしかった',
      catLabel: 'カテゴリ',
      bodyLabel: '本文', bodyPh: '体験したこと・知りたいことを書いてみてください。',
      post: '投稿する',
      loginRequired: 'ログインすると投稿・コメントができます。',
      login: 'ログイン',
      minTitle: 'タイトルは2文字以上で入力してください。',
      minBody: '本文は2文字以上で入力してください。',
      commentPh: 'コメントを書く（意見・追加情報など）',
      commentSend: 'コメントする',
      noComment: 'まだコメントはありません。',
      commentWord: 'コメント',
      del: '削除',
      delConfirm: '削除しますか？',
      working: '送信中…',
      err: '送信できませんでした。少し待ってからもう一度お試しください。',
      loading: '読み込み中…',
      preparing: 'ただいま準備中です。もうしばらくお待ちください。',
      author: '旅行者',
      commentErr: 'コメントを送信できませんでした。',
      commentMin: 'コメントを入力してください。',
      posted: '投稿しました。',
      commented: 'コメントを追加しました。',

      txTitle: '🚕 タクシー相乗り募集',
      txSub: '空港 ⇄ 主要駅の決まった区間だけ。同じ日の旅行者どうしでタクシー代を分け合う掲示板です。',
      txSafetyTitle: '安全のためのルール',
      txSafety1: '区間は下の4つ（空港 ⇄ 明るい主要駅）から選ぶだけで、自由な目的地は入力できません。',
      txSafety2: '電話番号・KakaoTalk・LINE ID などの個人連絡先は書き込まないでください。やり取りはこのページのコメントで。',
      txSafety3: '待ち合わせは駅の改札や観光案内所など、人通りの多い明るい場所にしましょう。',
      txSafety4: '必ず正式な営業タクシー（許可を受けたタクシー）をご利用ください。一般の自家用車や白タク（無許可の有償輸送）に料金を払って同乗することは、法律で禁止されています。',
      txSafety5: '当サイトは配車・手配・決済には一切関与しません。料金は乗車時にメーター料金を同乗者どうしで1/Nに分ける場合のみを想定しています。',
      txRoute: '区間', txDir: '方向', txVehicle: '車両', txDate: '乗車日', txTime: '出発時刻',
      txSeats: '募集人数（自分を含む）', txNote: 'メモ（荷物の数・待ち合わせ場所など）',
      txNotePh: '例）スーツケース2個／4番出口付近で待ち合わせ',
      txNoteWarn: '連絡先は書かないでください。',
      dirToCity: '空港 → 市内（ホテルへ）', dirToAirport: '市内 → 空港（帰国日）',
      vehStandard: '普通タクシー（〜4名）', vehJumbo: '大型タクシー・ジャンボ（〜6名・大型スーツケースOK）',
      perPerson: '予想1人あたり', unit: '人', about: '約',
      txSubmit: '募集する',
      txEmpty: 'まだ募集はありません。最初の募集を出してみましょう。',
      txOpen: '募集中', txClosed: '募集終了',
      txJoined: '参加', txLeft: 'あと', txLeftUnit: '人',
      txClose: '募集を終了する', txReopen: '募集を再開する',
      txDateInvalid: '乗車日を入力してください。',
      txTimeInvalid: '出発時刻を入力してください。',
      txPosted: '募集を投稿しました。',
      txSaveErr: '募集を更新できませんでした。',
      txNoteLabel: 'メモ',
      jumboRate: '×1.4'
    },
    'zh-TW': {
      boardTitle: '🗣️ 旅客心聲 — 心得・提問・攻略資訊',
      boardSub: '分享親身經驗、旅遊提問與實用攻略的交流板。',
      boardLive: '任何人都可以閱讀。登入後即可發文與留言。',
      catAll: '全部', catQuestion: '提問', catReview: '心得', catTip: '攻略資訊',
      empty: '還沒有貼文，來分享第一則吧。',
      formTitle: '發佈新貼文',
      titleLabel: '標題', titlePh: '例）海雲台早餐，這家很好吃',
      catLabel: '分類',
      bodyLabel: '內容', bodyPh: '寫下你的體驗或想問的事。',
      post: '發佈',
      loginRequired: '登入後即可發文與留言。',
      login: '登入',
      minTitle: '標題請輸入 2 個字以上。',
      minBody: '內容請輸入 2 個字以上。',
      commentPh: '寫下留言（想法、補充資訊等）',
      commentSend: '送出留言',
      noComment: '還沒有留言。',
      commentWord: '留言',
      del: '刪除',
      delConfirm: '確定要刪除嗎？',
      working: '傳送中…',
      err: '無法送出，請稍後再試一次。',
      loading: '載入中…',
      preparing: '目前正在準備中，請稍後再試一次。',
      author: '旅客',
      commentErr: '留言無法送出。',
      commentMin: '請輸入留言內容。',
      posted: '已發佈。',
      commented: '已新增留言。',

      txTitle: '🚕 計程車共乘揪團',
      txSub: '只限機場 ⇄ 主要車站的固定路線。和同一天的旅伴一起分攤計程車費用的交流板。',
      txSafetyTitle: '安全守則',
      txSafety1: '路線只能從下方 4 個（機場 ⇄ 明亮的主要車站）中選擇，無法自由輸入目的地。',
      txSafety2: '請勿填寫電話號碼、KakaoTalk、LINE ID 等個人聯絡方式，請在本頁留言區協調。',
      txSafety3: '集合地點請選車站剪票口或觀光案內所等明亮、人多的場所。',
      txSafety4: '請務必搭乘正式營業計程車（合法領有執照的計程車）。付費搭乘一般自用車或白牌車（未經許可的收費載客）在當地屬違法行為。',
      txSafety5: '本網站完全不介入叫車、派遣與付款。費用僅限同乘者於現場依計程車跳表金額 1/N 分攤。',
      txRoute: '路線', txDir: '方向', txVehicle: '車型', txDate: '乘車日期', txTime: '出發時間',
      txSeats: '招募人數（含自己）', txNote: '備註（行李件數・集合地點等）',
      txNotePh: '例）2 個大行李箱／在 4 號出口附近集合',
      txNoteWarn: '請勿填寫聯絡方式。',
      dirToCity: '機場 → 市區（前往飯店）', dirToAirport: '市區 → 機場（回程日）',
      vehStandard: '一般計程車（〜4人）', vehJumbo: '大型計程車・廂型車（〜6人・大行李OK）',
      perPerson: '預估每人費用', unit: '人', about: '約',
      txSubmit: '發起共乘',
      txEmpty: '還沒有人發起共乘，來試試看吧。',
      txOpen: '招募中', txClosed: '已結束',
      txJoined: '參加', txLeft: '還缺', txLeftUnit: '人',
      txClose: '結束招募', txReopen: '重新招募',
      txDateInvalid: '請選擇乘車日期。',
      txTimeInvalid: '請選擇出發時間。',
      txPosted: '已發佈共乘資訊。',
      txSaveErr: '無法更新共乘資訊。',
      txNoteLabel: '備註',
      jumboRate: '×1.4'
    },
    ko: {
      boardTitle: '🗣️ 여행자 후기·질문·꿀팁 게시판',
      boardSub: '직접 다녀온 후기와 궁금한 점, 알짜 정보를 함께 나누는 자유 소통 게시판이에요.',
      boardLive: '누구나 읽을 수 있어요. 로그인하면 글과 댓글을 남길 수 있습니다.',
      catAll: '전체', catQuestion: '질문', catReview: '후기', catTip: '정보·꿀팁',
      empty: '아직 글이 없어요. 첫 글을 남겨 주세요.',
      formTitle: '새 글 쓰기',
      titleLabel: '제목', titlePh: '예) 하카타 아침 식사, 여기가 좋았어요',
      catLabel: '분류',
      bodyLabel: '본문', bodyPh: '다녀온 경험이나 궁금한 점을 적어 주세요.',
      post: '올리기',
      loginRequired: '로그인하면 글과 댓글을 남길 수 있어요.',
      login: '로그인',
      minTitle: '제목은 2자 이상 입력해 주세요.',
      minBody: '본문은 2자 이상 입력해 주세요.',
      commentPh: '댓글 남기기 (의견·추가 정보 등)',
      commentSend: '댓글 남기기',
      noComment: '아직 댓글이 없어요.',
      commentWord: '댓글',
      del: '삭제',
      delConfirm: '삭제할까요?',
      working: '전송 중…',
      err: '등록하지 못했어요. 잠시 후 다시 시도해 주세요.',
      loading: '불러오는 중…',
      preparing: '지금 준비 중이에요. 조금만 기다려 주세요.',
      author: '여행자',
      commentErr: '댓글을 등록하지 못했어요.',
      commentMin: '댓글 내용을 입력해 주세요.',
      posted: '등록했어요.',
      commented: '댓글을 남겼어요.',

      txTitle: '🚕 택시 쉐어 모집',
      txSub: '공항 ⇄ 주요 역, 정해진 구간만. 같은 날 여행자끼리 택시비를 나눠 내는 게시판이에요.',
      txSafetyTitle: '안전을 위한 약속',
      txSafety1: '구간은 아래 4곳(공항 ⇄ 밝은 주요 역) 중에서만 고를 수 있고, 자유 목적지는 입력할 수 없어요.',
      txSafety2: '전화번호·카카오톡·라인 ID 같은 개인 연락처는 적지 마세요. 조율은 이 페이지 댓글로 해 주세요.',
      txSafety3: '만남 장소는 역 개찰구나 관광안내소처럼 밝고 사람 많은 곳으로 정하세요.',
      txSafety4: '정식 영업용 택시(허가받은 택시)만 이용해 주세요. 일반 자가용이나 백택시(무허가 유상 운송)에 돈을 내고 함께 타는 것은 법으로 금지되어 있습니다.',
      txSafety5: '이 사이트는 배차·호출·결제에 전혀 관여하지 않습니다. 요금은 탑승자끼리 현장에서 미터기 요금을 1/N로 나눠 내는 경우만 해당합니다.',
      txRoute: '구간', txDir: '방향', txVehicle: '차량', txDate: '탑승 날짜', txTime: '출발 시각',
      txSeats: '모집 인원 (본인 포함)', txNote: '메모 (캐리어 수·만남 장소 등)',
      txNotePh: '예) 캐리어 2개 / 4번 출구 근처에서 만나요',
      txNoteWarn: '연락처는 적지 마세요.',
      dirToCity: '공항 → 시내 (숙소로)', dirToAirport: '시내 → 공항 (귀국일)',
      vehStandard: '일반 택시 (최대 4명)', vehJumbo: '대형 택시·점보/벤 (최대 6명 · 큰 캐리어 다수)',
      perPerson: '1인당 예상 요금', unit: '명', about: '약 ',
      txSubmit: '모집 올리기',
      txEmpty: '아직 모집 글이 없어요. 첫 모집을 올려 보세요.',
      txOpen: '모집 중', txClosed: '모집 마감',
      txJoined: '참여', txLeft: '남은 자리', txLeftUnit: '자리',
      txClose: '모집 마감하기', txReopen: '다시 모집하기',
      txDateInvalid: '탑승 날짜를 선택해 주세요.',
      txTimeInvalid: '출발 시각을 선택해 주세요.',
      txPosted: '모집 글을 올렸어요.',
      txSaveErr: '모집 글을 수정하지 못했어요.',
      txNoteLabel: '메모',
      jumboRate: '×1.4'
    },
    en: {
      boardTitle: '🗣️ Travellers\' voices — reviews, questions & tips',
      boardSub: 'A board where travellers share what they experienced and what they want to know.',
      boardLive: 'Anyone can read. Log in to post and comment.',
      catAll: 'All', catQuestion: 'Questions', catReview: 'Reviews', catTip: 'Tips & deals',
      empty: 'No posts yet. Be the first to say something.',
      formTitle: 'New post',
      titleLabel: 'Title', titlePh: 'e.g.) Breakfast in Haeundae — this place was great',
      catLabel: 'Category',
      bodyLabel: 'Post', bodyPh: 'Share what you experienced or what you would like to know.',
      post: 'Post',
      loginRequired: 'Log in to post and comment.',
      login: 'Log in',
      minTitle: 'Enter a title of at least 2 characters.',
      minBody: 'Enter a message of at least 2 characters.',
      commentPh: 'Write a comment (opinion, extra info…)',
      commentSend: 'Comment',
      noComment: 'No comments yet.',
      commentWord: 'Comments',
      del: 'Delete',
      delConfirm: 'Delete this?',
      working: 'Sending…',
      err: 'Could not send. Wait a moment and try again.',
      loading: 'Loading…',
      preparing: 'Getting ready. Please wait a moment.',
      author: 'Traveller',
      commentErr: 'Could not send the comment.',
      commentMin: 'Enter a comment.',
      posted: 'Posted.',
      commented: 'Comment added.',

      txTitle: '🚕 Taxi share — find riders',
      txSub: 'Fixed routes only: airport ⇄ major station. Split the taxi fare with travellers heading out on the same day.',
      txSafetyTitle: 'Safety rules',
      txSafety1: 'Pick only one of the 4 routes below (airport ⇄ a busy major station). Free-text destinations cannot be entered.',
      txSafety2: 'Never write phone numbers, KakaoTalk or LINE IDs. Arrange things in the comments on this page.',
      txSafety3: 'Meet at the station ticket gate or tourist information centre — a bright, busy place.',
      txSafety4: 'Always use a licensed taxi. Paying for a ride in a private car or an unlicensed taxi is illegal.',
      txSafety5: 'This site is not involved in dispatch, arrangement or payment at all. Fares are only meant to be split 1/N between riders on the meter fare.',
      txRoute: 'Route', txDir: 'Direction', txVehicle: 'Vehicle', txDate: 'Ride date', txTime: 'Departure time',
      txSeats: 'Seats wanted (including you)', txNote: 'Notes (bags, meeting point…)',
      txNotePh: 'e.g.) 2 suitcases / meet near Exit 4',
      txNoteWarn: 'Do not write contact details.',
      dirToCity: 'Airport → city (to hotel)', dirToAirport: 'City → airport (day of return)',
      vehStandard: 'Regular taxi (up to 4)', vehJumbo: 'Large taxi / van (up to 6 · big suitcases OK)',
      perPerson: 'Estimated per person', unit: ' ppl', about: 'approx. ',
      txSubmit: 'Post a ride',
      txEmpty: 'No ride offers yet. Be the first.',
      txOpen: 'Open', txClosed: 'Closed',
      txJoined: 'joined', txLeft: '·', txLeftUnit: ' seats left',
      txClose: 'Close this offer', txReopen: 'Reopen this offer',
      txDateInvalid: 'Choose a ride date.',
      txTimeInvalid: 'Choose a departure time.',
      txPosted: 'Offer posted.',
      txSaveErr: 'Could not update the offer.',
      txNoteLabel: 'Note',
      jumboRate: '×1.4'
    }
  }[LANG];

  const CAT_LABEL = {
    question: T.catQuestion,
    review: T.catReview,
    tip: T.catTip
  };

  /* ------------------------------------------------------------------ */
  /* 고정 구간 (안전한 거점만 · 자유 입력 금지)                           */
  /* ------------------------------------------------------------------ */
  const CUR = SITE === 'busan' ? 'KRW' : 'JPY';
  const ROUTES = SITE === 'busan'
    ? [
        { key: 'gimhae_seomyeon', fareMin: 18000, fareMax: 18000,
          airport: { ja: '金海空港', 'zh-TW': '金海機場', ko: '김해공항', en: 'Gimhae Airport' },
          hub: { ja: '西面（ソミョン）駅', 'zh-TW': '西面站', ko: '서면역', en: 'Seomyeon Station' } },
        { key: 'gimhae_busan', fareMin: 20000, fareMax: 20000,
          airport: { ja: '金海空港', 'zh-TW': '金海機場', ko: '김해공항', en: 'Gimhae Airport' },
          hub: { ja: '釜山駅', 'zh-TW': '釜山站', ko: '부산역', en: 'Busan Station' } },
        { key: 'gimhae_nampo', fareMin: 20000, fareMax: 20000,
          airport: { ja: '金海空港', 'zh-TW': '金海機場', ko: '김해공항', en: 'Gimhae Airport' },
          hub: { ja: '南浦（ナムポ）駅', 'zh-TW': '南浦站', ko: '남포역', en: 'Nampo Station' } },
        { key: 'gimhae_haeundae', fareMin: 25000, fareMax: 25000,
          airport: { ja: '金海空港', 'zh-TW': '金海機場', ko: '김해공항', en: 'Gimhae Airport' },
          hub: { ja: '海雲台・広安里', 'zh-TW': '海雲台・廣安里', ko: '해운대·광안리', en: 'Haeundae · Gwangalli' } }
      ]
    : [
        { key: 'fuk_airport_hakata', fareMin: 1500, fareMax: 1800,
          airport: { ja: '福岡空港', 'zh-TW': '福岡機場', ko: '후쿠오카공항', en: 'Fukuoka Airport' },
          hub: { ja: '博多駅', 'zh-TW': '博多站', ko: '하카타역', en: 'Hakata Station' } },
        { key: 'fuk_airport_tenjin', fareMin: 2200, fareMax: 2500,
          airport: { ja: '福岡空港', 'zh-TW': '福岡機場', ko: '후쿠오카공항', en: 'Fukuoka Airport' },
          hub: { ja: '天神駅', 'zh-TW': '天神站', ko: '텐진역', en: 'Tenjin Station' } },
        { key: 'fuk_airport_nakasu', fareMin: 2000, fareMax: 2400,
          airport: { ja: '福岡空港', 'zh-TW': '福岡機場', ko: '후쿠오카공항', en: 'Fukuoka Airport' },
          hub: { ja: '中洲・キャナルシティ', 'zh-TW': '中洲・運河城', ko: '나카스·캐널시티', en: 'Nakasu · Canal City' } },
        { key: 'fuk_airport_dazaifu', fareMin: 4500, fareMax: 6000,
          airport: { ja: '福岡空港', 'zh-TW': '福岡機場', ko: '후쿠오카공항', en: 'Fukuoka Airport' },
          hub: { ja: '太宰府駅', 'zh-TW': '太宰府站', ko: '다자이후역', en: 'Dazaifu Station' } }
      ];
  const ROUTE_BY_KEY = Object.fromEntries(ROUTES.map((r) => [r.key, r]));

  const VEH_LABEL = { standard: T.vehStandard, jumbo: T.vehJumbo };
  const DIR_LABEL = { to_city: T.dirToCity, to_airport: T.dirToAirport };

  function fmtNum(n) {
    return Math.round(Number(n) || 0).toLocaleString('en-US');
  }
  function money(n) {
    return (CUR === 'KRW' ? '₩' : '¥') + fmtNum(n);
  }
  function fareRangeText(r) {
    return r.fareMin === r.fareMax ? money(r.fareMin) : `${money(r.fareMin)}〜${fmtNum(r.fareMax)}`;
  }
  function routeLine(r, direction) {
    const a = r.airport[LANG] || r.airport.en || '';
    const h = r.hub[LANG] || r.hub.en || '';
    return direction === 'to_airport' ? `${h} → ${a}` : `${a} → ${h}`;
  }
  function routeLabel(r) {
    const a = r.airport[LANG] || '';
    const h = r.hub[LANG] || '';
    return `${a} ⇄ ${h}（${fareRangeText(r)}）`;
  }
  function perPersonValues(r, vehicle, seats) {
    const mul = vehicle === 'jumbo' ? 1.4 : 1;
    const lo = r.fareMin * mul;
    const hi = r.fareMax * mul;
    const round = CUR === 'KRW' ? 100 : 10;
    const pl = Math.max(round, Math.round(lo / seats / round) * round);
    const ph = Math.max(round, Math.round(hi / seats / round) * round);
    return { lo, hi, pl, ph, mul };
  }
  function perPersonHTML(r, vehicle, seats) {
    const v = perPersonValues(r, vehicle, seats);
    const mulTxt = vehicle === 'jumbo' ? ` ${T.jumboRate}` : '';
    const total = r.fareMin === r.fareMax
      ? money(Math.round(v.lo))
      : `${money(Math.round(v.lo))}〜${fmtNum(Math.round(v.hi))}`;
    const per = v.pl === v.ph ? `${T.about}${money(v.pl)}` : `${T.about}${money(v.pl)}〜${fmtNum(v.ph)}`;
    const calc = `${total}${mulTxt} ÷ ${seats}${T.unit} = ${per}`;
    return `<div class="tx-pp"><span class="tx-pp-label">${T.perPerson}</span>` +
      `<strong class="tx-pp-val">${per}<small>／${seats}${T.unit}</small></strong>` +
      `<span class="tx-pp-calc">${esc(calc)}</span></div>`;
  }

  /* ------------------------------------------------------------------ */
  /* 상태                                                                */
  /* ------------------------------------------------------------------ */
  let client = null;
  let user = null;
  let booted = false;

  function nickOf(u) {
    if (!u) return T.author;
    const meta = u.user_metadata || {};
    return meta.nickname || meta.name || meta.full_name || (u.email || '').split('@')[0] || T.author;
  }

  function openLogin() {
    const b = document.getElementById('sb-auth-btn');
    if (b) b.click();
  }

  async function ensureClient() {
    const sb = window.SUPABASE_CONFIG || {};
    const url = typeof sb.url === 'string' ? sb.url.trim() : '';
    const key = typeof sb.anonKey === 'string' ? sb.anonKey.trim() : '';
    if (!/^https?:\/\//.test(url) || key.length < 20) return null;
    for (let i = 0; i < 45 && !window.__SB_CLIENT; i += 1) await sleep(100);
    if (window.__SB_CLIENT) return window.__SB_CLIENT;
    try {
      const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
      if (!window.__SB_CLIENT) window.__SB_CLIENT = mod.createClient(url, key);
      return window.__SB_CLIENT;
    } catch (e) {
      return null;
    }
  }

  function fmtDate(iso, withWeekday) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    try {
      const opt = withWeekday
        ? { month: 'numeric', day: 'numeric', weekday: 'short' }
        : { year: 'numeric', month: 'numeric', day: 'numeric' };
      return d.toLocaleDateString(LOCALE, opt);
    } catch (e) {
      return d.toLocaleDateString();
    }
  }
  function parseYMD(s) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(s || ''));
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function fmtRideDate(s) {
    const d = parseYMD(s);
    if (!d) return String(s || '');
    try {
      return d.toLocaleDateString(LOCALE, { month: 'numeric', day: 'numeric', weekday: 'short' });
    } catch (e) { return String(s || ''); }
  }
  function todayYMD() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  /* ------------------------------------------------------------------ */
  /* 공통: 댓글 영역                                                     */
  /* ------------------------------------------------------------------ */
  // comments: array of rows {id, body, author_id, author_name, created_at}
  function commentsHTML(comments, fkName, fkId) {
    const rows = (comments || []).map((c) => {
      const mine = user && c.author_id === user.id;
      return (
        `<li class="bd-comment" data-cid="${esc(c.id)}">` +
          `<div class="bd-comment-top"><b>${esc(c.author_name || T.author)}</b>` +
          `<span class="dim">${esc(fmtDate(c.created_at))}</span>` +
          (mine ? `<button type="button" class="bd-del bd-del--c" data-del-comment="${esc(c.id)}" data-fk="${fkName}" data-fkid="${esc(fkId)}" aria-label="${T.del}">✕</button>` : '') +
          `</div>` +
          `<p class="bd-comment-body">${esc(c.body)}</p>` +
        `</li>`
      );
    }).join('');
    return (
      `<div class="bd-comments">` +
        `<p class="bd-comments-title">${T.commentWord} <span class="bd-ccount">${(comments || []).length}</span></p>` +
        `<ul class="bd-comment-list">${rows}</ul>` +
        `<p class="bd-nocomment"${(comments && comments.length) ? ' hidden' : ''}>${T.noComment}</p>` +
        `<form class="bd-comment-form" data-fk="${fkName}" data-fkid="${esc(fkId)}" novalidate>` +
          `<input type="text" class="bd-comment-input" maxlength="1000" placeholder="${esc(T.commentPh)}" aria-label="${esc(T.commentPh)}" autocomplete="off">` +
          `<button type="submit" class="bd-comment-send">${T.commentSend}</button>` +
        `</form>` +
        `<p class="bd-comment-login">${T.loginRequired} <button type="button" class="bd-login-btn">${T.login}</button></p>` +
        `<p class="bd-comment-msg" role="status" aria-live="polite"></p>` +
      `</div>`
    );
  }

  /* ================================================================== */
  /* 1) 커뮤니티 게시판                                                  */
  /* ================================================================== */
  const boardRoot = document.getElementById('community-root');
  const B = {
    posts: [],
    comments: {},   // post_id -> [comments]
    cat: 'all',
    ready: false
  };

  function boardShell() {
    boardRoot.innerHTML =
      `<div class="bd-head">` +
        `<div><h2>${T.boardTitle}</h2><p class="bd-sub">${T.boardSub}</p></div>` +
      `</div>` +
      `<div class="qna-status bd-status" id="bd-status" role="status" aria-live="polite"><span aria-hidden="true">⏳</span><span>${T.loading}</span></div>` +
      `<div class="qna-filters bd-filters" role="group" aria-label="${esc(T.catLabel)}">` +
        `<button class="chip is-active" type="button" data-bdcat="all" aria-pressed="true">${T.catAll}</button>` +
        `<button class="chip" type="button" data-bdcat="question" aria-pressed="false">${T.catQuestion}</button>` +
        `<button class="chip" type="button" data-bdcat="review" aria-pressed="false">${T.catReview}</button>` +
        `<button class="chip" type="button" data-bdcat="tip" aria-pressed="false">${T.catTip}</button>` +
      `</div>` +
      `<ul class="bd-list" id="bd-list"></ul>` +
      `<p class="bd-empty" id="bd-empty" hidden>${T.empty}</p>` +
      `<div class="card qna-compose bd-compose">` +
        `<h3 class="bd-compose-title">✏️ ${T.formTitle}</h3>` +
        `<form class="qna-form" id="bd-form" novalidate>` +
          `<label class="field"><span>${T.titleLabel}</span>` +
            `<input id="bd-title" type="text" maxlength="100" placeholder="${esc(T.titlePh)}" autocomplete="off" required></label>` +
          `<label class="field"><span>${T.catLabel}</span>` +
            `<select id="bd-cat">` +
              `<option value="question">${T.catQuestion}</option>` +
              `<option value="review">${T.catReview}</option>` +
              `<option value="tip">${T.catTip}</option>` +
            `</select></label>` +
          `<label class="field"><span>${T.bodyLabel}</span>` +
            `<textarea id="bd-body" rows="4" maxlength="2000" placeholder="${esc(T.bodyPh)}" required></textarea></label>` +
          `<div class="qna-actions">` +
            `<button class="btn primary" type="submit" id="bd-submit">${T.post}</button>` +
            `<p class="fine" id="bd-msg" role="status" aria-live="polite"></p>` +
          `</div>` +
          `<p class="bd-comment-login bd-form-login">${T.loginRequired} <button type="button" class="bd-login-btn">${T.login}</button></p>` +
        `</form>` +
      `</div>`;
  }

  function boardStatusSet(live, text) {
    const el = $('#bd-status', boardRoot);
    if (!el) return;
    el.classList.toggle('is-live', !!live);
    el.innerHTML = `<span aria-hidden="true">${live ? '☁️' : '🔧'}</span><span>${esc(text)}</span>`;
  }

  function renderPosts() {
    const list = $('#bd-list', boardRoot);
    if (!list) return;
    const rows = B.posts.filter((p) => B.cat === 'all' || p.category === B.cat);
    list.innerHTML = rows.map((p) => {
      const cs = B.comments[p.id] || [];
      const mine = user && p.author_id === user.id;
      return (
        `<li class="bd-item" data-cat="${esc(p.category)}" data-id="${esc(p.id)}">` +
          `<div class="card-top">` +
            `<span class="badge bd-badge bd-badge--${esc(p.category)}">${esc(CAT_LABEL[p.category] || p.category)}</span>` +
            `<span class="dim">${esc(p.author_name || T.author)} ・ ${esc(fmtDate(p.created_at))}</span>` +
            (mine ? `<button type="button" class="bd-del bd-del--post" data-del-post="${esc(p.id)}" aria-label="${T.del}">✕ ${T.del}</button>` : '') +
          `</div>` +
          `<h3>${esc(p.title)}</h3>` +
          `<p class="bd-body">${esc(p.body)}</p>` +
          commentsHTML(cs, 'community_comments', p.id) +
        `</li>`
      );
    }).join('');
    const empty = $('#bd-empty', boardRoot);
    if (empty) empty.hidden = rows.length > 0;
    if (!rows.length && B.ready) empty.hidden = false;
    // 내가 쓴 글/댓글이 있는 카드 표시
    $$('.bd-item', boardRoot).forEach((el) => {
      const p = B.posts.find((x) => x.id === el.dataset.id);
      el.classList.toggle('is-mine', !!(p && user && p.author_id === user.id));
    });
    boardRoot.classList.toggle('is-auth', !!user);
  }

  function applyBoardCat() {
    $$('.chip[data-bdcat]', boardRoot).forEach((c) => {
      const on = c.dataset.bdcat === B.cat;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderPosts();
  }

  async function loadPosts() {
    if (!client) return;
    try {
      const { data, error } = await client
        .from('community_posts')
        .select('id,site,lang,category,title,body,author_id,author_name,created_at')
        .eq('site', SITE)
        .order('created_at', { ascending: false })
        .limit(60);
      if (error) throw error;
      B.posts = data || [];
      B.comments = {};
      const ids = B.posts.map((p) => p.id);
      if (ids.length) {
        const cr = await client
          .from('community_comments')
          .select('id,post_id,body,author_id,author_name,created_at')
          .in('post_id', ids)
          .order('created_at', { ascending: true })
          .limit(1000);
        if (!cr.error) {
          (cr.data || []).forEach((c) => {
            (B.comments[c.post_id] = B.comments[c.post_id] || []).push(c);
          });
        }
      }
      B.ready = true;
      boardStatusSet(true, T.boardLive);
      renderPosts();
    } catch (e) {
      boardStatusSet(false, T.preparing);
    }
  }

  function boardMsg(text) {
    const m = $('#bd-msg', boardRoot);
    if (m) m.textContent = text;
  }

  function bindBoard() {
    boardRoot.addEventListener('click', async (ev) => {
      const t = ev.target instanceof Element ? ev.target : null;
      if (!t) return;

      const loginBtn = t.closest('.bd-login-btn');
      if (loginBtn) { openLogin(); return; }

      const chip = t.closest('.chip[data-bdcat]');
      if (chip) { B.cat = chip.dataset.bdcat; applyBoardCat(); return; }

      const delPost = t.closest('[data-del-post]');
      if (delPost) {
        if (!client || !user) return;
        if (!window.confirm(T.delConfirm)) return;
        try {
          const { error } = await client.from('community_posts').delete()
            .eq('id', delPost.dataset.delPost).eq('author_id', user.id);
          if (error) throw error;
          await loadPosts();
        } catch (e) { boardMsg(T.err); }
        return;
      }

    });

    boardRoot.addEventListener('submit', async (ev) => {
      const f = ev.target instanceof Element ? ev.target : null;
      if (!f || f.id !== 'bd-form') return;
      ev.preventDefault();
      if (!client) return boardMsg(T.preparing);
      if (!user) return boardMsg(T.loginRequired);
      const title = ($('#bd-title', boardRoot).value || '').trim();
      const body = ($('#bd-body', boardRoot).value || '').trim();
      const category = $('#bd-cat', boardRoot).value || 'question';
      if (title.length < 2) return boardMsg(T.minTitle);
      if (body.length < 2) return boardMsg(T.minBody);
      const btn = $('#bd-submit', boardRoot);
      if (btn) btn.disabled = true;
      boardMsg(T.working);
      try {
        const { error } = await client.from('community_posts').insert({
          site: SITE, lang: LANG, category, title, body,
          author_id: user.id, author_name: nickOf(user)
        });
        if (error) throw error;
        f.reset();
        boardMsg(T.posted);
        await loadPosts();
      } catch (e) {
        boardMsg(T.err);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* 댓글 추가/삭제 — 게시판·택시 쉐어 양쪽 공용 */
  function bindComments(root) {
    root.addEventListener('click', async (ev) => {
      const t = ev.target instanceof Element ? ev.target : null;
      if (!t) return;
      const delC = t.closest('[data-del-comment]');
      if (!delC) return;
      if (!client || !user) return;
      if (!window.confirm(T.delConfirm)) return;
      const fk = delC.dataset.fk === 'taxi_share_comments' ? 'taxi_share_comments' : 'community_comments';
      try {
        const { error } = await client.from(fk).delete()
          .eq('id', delC.dataset.delComment).eq('author_id', user.id);
        if (error) throw error;
        if (fk === 'community_comments') await loadPosts();
        else await loadShares();
      } catch (e) {
        const card = delC.closest('.bd-item,.tx-item');
        const m = card && card.querySelector('.bd-comment-msg');
        if (m) m.textContent = T.err;
      }
    });

    root.addEventListener('submit', async (ev) => {
      const f = ev.target instanceof Element ? ev.target : null;
      if (!f) return;
      const cf = f.closest('.bd-comment-form');
      if (!cf) return;
      ev.preventDefault();
      const msgEl = f.parentElement && f.parentElement.querySelector('.bd-comment-msg');
      const say = (s) => { if (msgEl) msgEl.textContent = s; };
      if (!client) return say(T.preparing);
      if (!user) return say(T.loginRequired);
      const input = f.querySelector('.bd-comment-input');
      const body = (input && input.value || '').trim();
      if (!body) return say(T.commentMin);
      const fk = cf.dataset.fk === 'taxi_share_comments' ? 'taxi_share_comments' : 'community_comments';
      const fkId = cf.dataset.fkid;
      const row = { body, author_id: user.id, author_name: nickOf(user) };
      row[fk === 'taxi_share_comments' ? 'share_id' : 'post_id'] = fkId;
      const btn = f.querySelector('.bd-comment-send');
      if (btn) btn.disabled = true;
      say(T.working);
      try {
        const { error } = await client.from(fk).insert(row);
        if (error) throw error;
        if (input) input.value = '';
        if (fk === 'community_comments') await loadPosts();
        else await loadShares();
      } catch (e) {
        say(T.commentErr);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ================================================================== */
  /* 2) 🚕 택시 쉐어                                                     */
  /* ================================================================== */
  const taxiRoot = document.getElementById('taxi-share-root');
  const X = { shares: [], comments: {}, ready: false };

  function taxiShell() {
    const routeOpts = ROUTES.map((r) => `<option value="${esc(r.key)}">${esc(routeLabel(r))}</option>`).join('');
    taxiRoot.innerHTML =
      `<div class="bd-head">` +
        `<div><h2>${T.txTitle}</h2><p class="bd-sub">${T.txSub}</p></div>` +
      `</div>` +
      `<div class="tx-safety" role="note">` +
        `<strong>🛡️ ${T.txSafetyTitle}</strong>` +
        `<ul><li>${T.txSafety1}</li><li>${T.txSafety2}</li><li>${T.txSafety3}</li><li>${T.txSafety4}</li><li>${T.txSafety5}</li></ul>` +
      `</div>` +
      `<div class="qna-status bd-status" id="tx-status" role="status" aria-live="polite"><span aria-hidden="true">⏳</span><span>${T.loading}</span></div>` +
      `<form class="card qna-compose tx-form" id="tx-form" novalidate>` +
        `<h3 class="bd-compose-title">🚕 ${T.txSubmit}</h3>` +
        `<div class="qna-form">` +
          `<label class="field"><span>${T.txRoute}</span><select id="tx-route">${routeOpts}</select></label>` +
          `<div class="tx-grid2">` +
            `<label class="field"><span>${T.txDir}</span>` +
              `<select id="tx-dir">` +
                `<option value="to_city">${esc(T.dirToCity)}</option>` +
                `<option value="to_airport">${esc(T.dirToAirport)}</option>` +
              `</select></label>` +
            `<label class="field"><span>${T.txVehicle}</span>` +
              `<select id="tx-vehicle">` +
                `<option value="standard">${esc(T.vehStandard)}</option>` +
                `<option value="jumbo">${esc(T.vehJumbo)}</option>` +
              `</select></label>` +
          `</div>` +
          `<div class="tx-grid2">` +
            `<label class="field"><span>${T.txDate}</span><input type="date" id="tx-date" min="${todayYMD()}" required></label>` +
            `<label class="field"><span>${T.txTime}</span><input type="time" id="tx-time" value="14:00" required></label>` +
          `</div>` +
          `<label class="field"><span>${T.txSeats}</span><select id="tx-seats"></select></label>` +
          `<label class="field"><span>${T.txNote}</span>` +
            `<textarea id="tx-note" rows="2" maxlength="300" placeholder="${esc(T.txNotePh)}"></textarea></label>` +
          `<p class="tx-warn">⚠️ ${T.txNoteWarn}</p>` +
          `<div class="tx-pp-wrap" id="tx-pp" aria-live="polite"></div>` +
          `<p class="bd-comment-login tx-form-login">${T.loginRequired} <button type="button" class="bd-login-btn">${T.login}</button></p>` +
          `<div class="qna-actions">` +
            `<button class="btn primary" type="submit" id="tx-submit">${T.txSubmit}</button>` +
            `<p class="fine" id="tx-msg" role="status" aria-live="polite"></p>` +
          `</div>` +
        `</div>` +
      `</form>` +
      `<ul class="tx-list" id="tx-list"></ul>` +
      `<p class="bd-empty" id="tx-empty" hidden>${T.txEmpty}</p>`;
  }

  function seatsOptions(vehicle, keep) {
    const max = vehicle === 'jumbo' ? 6 : 4;
    const sel = $('#tx-seats', taxiRoot);
    if (!sel) return max;
    const curVal = keep != null ? keep : Number(sel.value) || 3;
    let html = '';
    for (let n = 2; n <= max; n += 1) {
      html += `<option value="${n}"${n === Math.min(Math.max(curVal, 2), max) ? ' selected' : ''}>${n}${T.unit}</option>`;
    }
    sel.innerHTML = html;
    return max;
  }

  function paintTxPP() {
    const route = ROUTE_BY_KEY[$('#tx-route', taxiRoot)?.value] || ROUTES[0];
    const vehicle = $('#tx-vehicle', taxiRoot)?.value === 'jumbo' ? 'jumbo' : 'standard';
    const seats = Number($('#tx-seats', taxiRoot)?.value) || 3;
    const box = $('#tx-pp', taxiRoot);
    if (box) box.innerHTML = perPersonHTML(route, vehicle, seats);
  }

  function taxiStatusSet(live, text) {
    const el = $('#tx-status', taxiRoot);
    if (!el) return;
    el.classList.toggle('is-live', !!live);
    el.innerHTML = `<span aria-hidden="true">${live ? '☁️' : '🔧'}</span><span>${esc(text)}</span>`;
  }

  function sortShares(rows) {
    return rows.slice().sort((a, b) => {
      const ao = a.status === 'open' ? 0 : 1;
      const bo = b.status === 'open' ? 0 : 1;
      if (ao !== bo) return ao - bo;
      const ak = `${a.ride_date} ${a.ride_time}`;
      const bk = `${b.ride_date} ${b.ride_time}`;
      if (ak !== bk) return ak < bk ? -1 : 1;
      return String(b.created_at).localeCompare(String(a.created_at));
    });
  }

  function shareHTML(s) {
    const r = ROUTE_BY_KEY[s.route_key];
    const vehicle = s.vehicle_type === 'jumbo' ? 'jumbo' : 'standard';
    const total = Number(s.seats_total) || 2;
    const taken = Math.min(total, Math.max(1, Number(s.seats_taken) || 1));
    const mine = user && s.author_id === user.id;
    const open = s.status !== 'closed';
    const cs = X.comments[s.id] || [];
    const routeText = r ? routeLine(r, s.direction) : s.route_key;
    const pp = r ? perPersonHTML(r, vehicle, total) : '';
    const left = Math.max(0, total - taken);
    return (
      `<li class="tx-item${open ? '' : ' is-closed'}${mine ? ' is-mine' : ''}" data-id="${esc(s.id)}">` +
        `<div class="card-top">` +
          `<span class="tx-pill ${open ? 'is-open' : 'is-closed'}">${open ? T.txOpen : T.txClosed}</span>` +
          `<span class="dim">${esc(s.author_name || T.author)} ・ ${esc(fmtDate(s.created_at))}</span>` +
          (mine ? `<button type="button" class="bd-del bd-del--post" data-del-share="${esc(s.id)}" aria-label="${T.del}">✕ ${T.del}</button>` : '') +
        `</div>` +
        `<h3 class="tx-route">${esc(routeText)}</h3>` +
        `<div class="tx-meta">` +
          `<span>📅 ${esc(fmtRideDate(s.ride_date))} ${esc(s.ride_time)}</span>` +
          `<span>🚗 ${esc(VEH_LABEL[vehicle])}</span>` +
          `<span>👥 ${taken}/${total}${T.unit} ${T.txJoined}${left > 0 ? ` · ${T.txLeft} ${left}${T.txLeftUnit}` : ''}</span>` +
        `</div>` +
        pp +
        (s.note ? `<p class="tx-note"><b>${T.txNoteLabel}</b> ${esc(s.note)}</p>` : '') +
        (mine
          ? `<div class="tx-own">` +
              `<div class="tx-seats-ctl">` +
                `<button type="button" class="tx-mini" data-seats-dec="${esc(s.id)}" aria-label="-1">−</button>` +
                `<span>${taken}/${total}${T.unit}</span>` +
                `<button type="button" class="tx-mini" data-seats-inc="${esc(s.id)}" aria-label="+1">＋</button>` +
              `</div>` +
              `<button type="button" class="tx-toggle" data-toggle-share="${esc(s.id)}">${open ? T.txClose : T.txReopen}</button>` +
            `</div>`
          : '') +
        commentsHTML(cs, 'taxi_share_comments', s.id) +
      `</li>`
    );
  }

  function renderShares() {
    const list = $('#tx-list', taxiRoot);
    if (!list) return;
    const rows = sortShares(X.shares);
    list.innerHTML = rows.map(shareHTML).join('');
    const empty = $('#tx-empty', taxiRoot);
    if (empty) empty.hidden = rows.length > 0 || !X.ready;
    taxiRoot.classList.toggle('is-auth', !!user);
  }

  async function loadShares() {
    if (!client) return;
    try {
      const { data, error } = await client
        .from('taxi_shares')
        .select('id,site,lang,route_key,direction,vehicle_type,ride_date,ride_time,seats_total,seats_taken,note,author_id,author_name,status,created_at')
        .eq('site', SITE)
        .order('created_at', { ascending: false })
        .limit(80);
      if (error) throw error;
      X.shares = data || [];
      X.comments = {};
      const ids = X.shares.map((s) => s.id);
      if (ids.length) {
        const cr = await client
          .from('taxi_share_comments')
          .select('id,share_id,body,author_id,author_name,created_at')
          .in('share_id', ids)
          .order('created_at', { ascending: true })
          .limit(1000);
        if (!cr.error) {
          (cr.data || []).forEach((c) => {
            (X.comments[c.share_id] = X.comments[c.share_id] || []).push(c);
          });
        }
      }
      X.ready = true;
      taxiStatusSet(true, T.boardLive);
      renderShares();
    } catch (e) {
      taxiStatusSet(false, T.preparing);
    }
  }

  function taxiMsg(text) {
    const m = $('#tx-msg', taxiRoot);
    if (m) m.textContent = text;
  }

  async function patchShare(id, patch) {
    if (!client || !user) return;
    try {
      const { error } = await client.from('taxi_shares').update(patch).eq('id', id).eq('author_id', user.id);
      if (error) throw error;
      await loadShares();
    } catch (e) {
      taxiMsg(T.txSaveErr);
    }
  }

  function bindTaxi() {
    const syncSeats = () => {
      const vehicle = $('#tx-vehicle', taxiRoot)?.value === 'jumbo' ? 'jumbo' : 'standard';
      seatsOptions(vehicle);
      paintTxPP();
    };
    ['#tx-route', '#tx-dir', '#tx-vehicle', '#tx-seats', '#tx-time', '#tx-date'].forEach((sel) => {
      const el = $(sel, taxiRoot);
      if (el) el.addEventListener('change', () => {
        if (sel === '#tx-vehicle') seatsOptions($('#tx-vehicle', taxiRoot).value === 'jumbo' ? 'jumbo' : 'standard');
        paintTxPP();
      });
    });

    taxiRoot.addEventListener('click', async (ev) => {
      const t = ev.target instanceof Element ? ev.target : null;
      if (!t) return;
      const loginBtn = t.closest('.bd-login-btn');
      if (loginBtn) { openLogin(); return; }

      const delShare = t.closest('[data-del-share]');
      if (delShare) {
        if (!client || !user) return;
        if (!window.confirm(T.delConfirm)) return;
        try {
          const { error } = await client.from('taxi_shares').delete()
            .eq('id', delShare.dataset.delShare).eq('author_id', user.id);
          if (error) throw error;
          await loadShares();
        } catch (e) { taxiMsg(T.err); }
        return;
      }

      const dec = t.closest('[data-seats-dec]');
      const inc = t.closest('[data-seats-inc]');
      if (dec || inc) {
        const id = (dec || inc).dataset.seatsDec || (dec || inc).dataset.seatsInc;
        const s = X.shares.find((x) => x.id === id);
        if (!s) return;
        const total = Number(s.seats_total) || 2;
        const cur = Number(s.seats_taken) || 1;
        const next = Math.min(total, Math.max(1, cur + (inc ? 1 : -1)));
        if (next === cur) return;
        await patchShare(id, { seats_taken: next });
        return;
      }

      const tog = t.closest('[data-toggle-share]');
      if (tog) {
        const id = tog.dataset.toggleShare;
        const s = X.shares.find((x) => x.id === id);
        if (!s) return;
        await patchShare(id, { status: s.status === 'closed' ? 'open' : 'closed' });
      }
    });

    taxiRoot.addEventListener('submit', async (ev) => {
      const f = ev.target instanceof Element ? ev.target : null;
      if (!f) return;
      if (f.id !== 'tx-form') return; // 댓글 폼은 공통 핸들러에서 처리
      ev.preventDefault();
      if (!client) return taxiMsg(T.preparing);
      if (!user) return taxiMsg(T.loginRequired);
      const route = ROUTE_BY_KEY[$('#tx-route', taxiRoot)?.value] || ROUTES[0];
      const direction = $('#tx-dir', taxiRoot)?.value === 'to_airport' ? 'to_airport' : 'to_city';
      const vehicle = $('#tx-vehicle', taxiRoot)?.value === 'jumbo' ? 'jumbo' : 'standard';
      const rideDate = ($('#tx-date', taxiRoot)?.value || '').trim();
      const rideTime = ($('#tx-time', taxiRoot)?.value || '').trim().slice(0, 5);
      const seatsTotal = Number($('#tx-seats', taxiRoot)?.value) || 3;
      const note = ($('#tx-note', taxiRoot)?.value || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rideDate)) return taxiMsg(T.txDateInvalid);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(rideTime)) return taxiMsg(T.txTimeInvalid);
      const maxSeats = vehicle === 'jumbo' ? 6 : 4;
      const seats = Math.min(maxSeats, Math.max(2, seatsTotal));
      const btn = $('#tx-submit', taxiRoot);
      if (btn) btn.disabled = true;
      taxiMsg(T.working);
      try {
        const { error } = await client.from('taxi_shares').insert({
          site: SITE, lang: LANG, route_key: route.key, direction, vehicle_type: vehicle,
          ride_date: rideDate, ride_time: rideTime, seats_total: seats, seats_taken: 1,
          note: note || null, author_id: user.id, author_name: nickOf(user), status: 'open'
        });
        if (error) throw error;
        const noteEl = $('#tx-note', taxiRoot);
        if (noteEl) noteEl.value = '';
        taxiMsg(T.txPosted);
        await loadShares();
      } catch (e) {
        taxiMsg(T.err);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  /* ================================================================== */
  /* 부팅                                                                */
  /* ================================================================== */
  async function boot() {
    if (booted) return;
    booted = true;

    if (boardRoot) { boardShell(); bindBoard(); bindComments(boardRoot); }
    if (taxiRoot) {
      taxiShell();
      seatsOptions('standard', 3);
      paintTxPP();
      bindTaxi();
      bindComments(taxiRoot);
    }

    client = await ensureClient();
    if (!client) {
      if (boardRoot) boardStatusSet(false, T.preparing);
      if (taxiRoot) taxiStatusSet(false, T.preparing);
      return;
    }
    try {
      const { data } = await client.auth.getSession();
      user = (data && data.session && data.session.user) || null;
    } catch (e) { user = null; }

    if (boardRoot) { boardRoot.classList.toggle('is-auth', !!user); renderPosts(); }
    if (taxiRoot) { taxiRoot.classList.toggle('is-auth', !!user); renderShares(); }

    client.auth.onAuthStateChange((_e, session) => {
      user = (session && session.user) || null;
      /* supabase-js 규칙: 콜백 안에서 바로 다른 요청을 보내지 않고 다음 틱으로 넘깁니다. */
      setTimeout(() => {
        if (boardRoot) renderPosts();
        if (taxiRoot) renderShares();
        if (user) { if (boardRoot) loadPosts(); if (taxiRoot) loadShares(); }
      }, 0);
    });

    if (boardRoot) loadPosts();
    if (taxiRoot) loadShares();
  }

  const start = () => boot();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
