/* Pickle · 会員ログイン + 保存箱 / 회원 로그인 + 내 저장함
   Supabase Auth(メール・Google) と saved_items テーブルを使います。
   設定は同ページの window.SUPABASE_CONFIG (app.js の先頭) をそのまま読みます。
   キーが空のときは「準備中」表示だけ行い、ページの他の機能は止めません。 */
window.SAVED_CONFIG = window.SAVED_CONFIG || { site: 'busan', lang: 'ja' };

(() => {
  'use strict';

  const CFG = window.SAVED_CONFIG || {};
  const SITE = CFG.site || 'busan';
  const LANG = CFG.lang === 'ko' ? 'ko' : CFG.lang === 'zh-TW' ? 'zh-TW' : CFG.lang === 'en' ? 'en' : 'ja';
  /* app.js が window.SUPABASE_CONFIG を入れた後に読む（下の boot で再取得） */
  const readCfg = () => {
    const sb = window.SUPABASE_CONFIG || {};
    const url = typeof sb.url === 'string' ? sb.url.trim() : '';
    const key = typeof sb.anonKey === 'string' ? sb.anonKey.trim() : '';
    return { url, key, ready: /^https?:\/\//.test(url) && key.length > 20 };
  };
  let CFG_KEY = '';

  const T = {
    ja: {
      login: 'ログイン',
      mybox: '保存箱',
      loginTitle: 'ログイン / 会員登録',
      loginLead: '保存した情報は、どの端末からでも同じアカウントで見られます。',
      email: 'メールアドレス',
      password: 'パスワード（8文字以上）',
      nickname: 'ニックネーム（任意）',
      optin: '福岡の新しい宿オープン情報・限定クーポンをメールで受け取る（任意）',
      signin: 'ログイン',
      signup: '新規登録',
      google: 'Googleで続ける',
      or: 'または',
      logout: 'ログアウト',
      saved: '保存しました',
      removed: '保存を解除しました',
      needLogin: 'ログインすると保存できます。',
      boxTitle: '保存箱（マイノート）',
      boxEmpty: 'まだ保存した情報はありません。カードの☆を押すとここに入ります。',
      boxLead: '気になった場所・ホテル・クーポンをメモ付きで保存できます。',
      memo: 'メモ',
      memoPh: '例）2日目の昼に行く / 予算 1万ウォン',
      add: '自分で追加',
      addTitle: 'タイトル',
      addPh: '行きたい場所・店名など',
      delete: '削除',
      close: '閉じる',
      tabAll: 'すべて',
      tabHotel: 'ホテル',
      tabFood: 'グルメ',
      tabTip: '情報',
      working: '処理中…',
      badEmail: 'メールアドレスの形式を確認してください。',
      badPass: 'パスワードは8文字以上で入力してください。',
      signupOk: '登録できました。ログインしています…',
      confirmMail: '確認メールを送りました。メールのリンクを開いてからログインしてください。',
      errAuth: 'ログインできませんでした。メールとパスワードをご確認ください。',
      notReady: 'ただいま準備中です。もうしばらくお待ちください。',
      preparing: 'ログイン機能を準備しています。',
      greet: 'さん',
      items: '件',
      savedOn: '保存日',
      loginHint: 'メールで登録するか、Googleで続けられます。',
      snsNote: 'Kakao・LINEログインは準備中です。'
    },
    ko: {
      login: '로그인',
      mybox: '내 저장함',
      loginTitle: '로그인 / 회원가입',
      loginLead: '저장한 정보는 다른 기기에서도 같은 계정으로 볼 수 있어요.',
      email: '이메일',
      password: '비밀번호 (8자 이상)',
      nickname: '닉네임 (선택)',
      optin: '후쿠오카 새 숙소 오픈 소식·한정 쿠폰을 이메일로 받기 (선택)',
      signin: '로그인',
      signup: '회원가입',
      google: 'Google로 계속하기',
      or: '또는',
      logout: '로그아웃',
      saved: '저장했어요',
      removed: '저장을 해제했어요',
      needLogin: '로그인하면 저장할 수 있어요.',
      boxTitle: '내 저장함 (마이 노트)',
      boxEmpty: '아직 저장한 정보가 없어요. 카드의 ☆를 누르면 여기로 들어옵니다.',
      boxLead: '마음에 든 맛집·숙소·쿠폰을 메모와 함께 저장해 두세요.',
      memo: '메모',
      memoPh: '예) 2일차 점심에 갈 곳 / 예산 1만원',
      add: '직접 추가',
      addTitle: '제목',
      addPh: '가고 싶은 곳·가게 이름',
      delete: '삭제',
      close: '닫기',
      tabAll: '전체',
      tabHotel: '숙소',
      tabFood: '맛집',
      tabTip: '정보',
      working: '처리 중…',
      badEmail: '이메일 형식을 확인해 주세요.',
      badPass: '비밀번호는 8자 이상 입력해 주세요.',
      signupOk: '가입됐어요. 로그인 중…',
      confirmMail: '확인 메일을 보냈어요. 메일의 링크를 연 뒤 로그인해 주세요.',
      errAuth: '로그인하지 못했어요. 이메일과 비밀번호를 확인해 주세요.',
      notReady: '지금 준비 중이에요. 조금만 기다려 주세요.',
      preparing: '로그인 기능을 준비하고 있어요.',
      greet: '님',
      items: '개',
      savedOn: '저장일',
      loginHint: '이메일로 가입하거나 Google로 계속할 수 있어요.',
      snsNote: '카카오·LINE 로그인은 준비 중입니다.'
    },
    'zh-TW': {
      login: '登入',
      mybox: '收藏箱',
      loginTitle: '登入 / 註冊會員',
      loginLead: '收藏的資訊，用同一個帳號在任何裝置都能查看。',
      email: '電子郵件',
      password: '密碼（8 個字元以上）',
      nickname: '暱稱（選填）',
      optin: '接收福岡新住宿開幕資訊與限定優惠券通知（選填）',
      signin: '登入',
      signup: '註冊新帳號',
      google: '使用 Google 繼續',
      or: '或',
      logout: '登出',
      saved: '已儲存',
      removed: '已取消儲存',
      needLogin: '登入後就能儲存。',
      boxTitle: '收藏箱（我的筆記）',
      boxEmpty: '還沒有收藏任何資訊。按卡片上的 ☆ 就會收藏到這裡。',
      boxLead: '可以把喜歡的地點・住宿・優惠券連同備註存起來。',
      memo: '備註',
      memoPh: '例如：第2天中午要去 / 預算 1 萬韓元',
      add: '自己新增',
      addTitle: '標題',
      addPh: '想去的地點・店名等',
      delete: '刪除',
      close: '關閉',
      tabAll: '全部',
      tabHotel: '住宿',
      tabFood: '美食',
      tabTip: '資訊',
      working: '處理中…',
      badEmail: '請確認電子郵件格式。',
      badPass: '密碼請輸入 8 個字元以上。',
      signupOk: '註冊完成，正在登入…',
      confirmMail: '已寄出驗證信。請開啟信中的連結後再登入。',
      errAuth: '無法登入。請確認電子郵件與密碼。',
      notReady: '目前正在準備中，請再稍等一下。',
      preparing: '正在準備登入功能。',
      greet: '，您好',
      items: '筆',
      savedOn: '收藏日',
      loginHint: '可以用電子郵件註冊，或使用 Google 繼續。',
      snsNote: 'Kakao・LINE 登入正在準備中。'
    },
    en: {
      login: 'Log in',
      mybox: 'Saved',
      loginTitle: 'Log in / Sign up',
      loginLead: 'Saved items can be viewed on any device with the same account.',
      email: 'Email address',
      password: 'Password (8+ characters)',
      nickname: 'Nickname (optional)',
      optin: 'Email me news about new Fukuoka stays and limited coupons (optional)',
      signin: 'Log in',
      signup: 'Sign up',
      google: 'Continue with Google',
      or: 'or',
      logout: 'Log out',
      saved: 'Saved',
      removed: 'Removed from saved',
      needLogin: 'Log in to save.',
      boxTitle: 'Saved (My notes)',
      boxEmpty: 'Nothing saved yet. Press ☆ on a card to add it here.',
      boxLead: 'Save places, hotels and coupons you like, together with a memo.',
      memo: 'Memo',
      memoPh: 'e.g.) Day 2 lunch / budget ₩10,000',
      add: 'Add your own',
      addTitle: 'Title',
      addPh: 'Place or shop you want to visit',
      delete: 'Delete',
      close: 'Close',
      tabAll: 'All',
      tabHotel: 'Hotels',
      tabFood: 'Food',
      tabTip: 'Info',
      working: 'Working…',
      badEmail: 'Check the email address format.',
      badPass: 'Enter a password of 8+ characters.',
      signupOk: 'Signed up. Logging you in…',
      confirmMail: 'We sent a confirmation email. Open the link in it, then log in.',
      errAuth: 'Could not log in. Check your email and password.',
      notReady: 'Getting ready. Please wait a moment.',
      preparing: 'Setting up login.',
      greet: '',
      items: 'items',
      savedOn: 'Saved on',
      loginHint: 'Sign up with email or continue with Google.',
      snsNote: 'Kakao · LINE login is coming soon.'
    }
  }[LANG];

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const $ = (sel, root = document) => root.querySelector(sel);
  const slug = (s) =>
    String(s || '').toLowerCase().replace(/[\s\u3000]+/g, '-').replace(/[^\w\-ぁ-んァ-ヶ一-龠가-힣]/g, '').slice(0, 60);

  let client = null;
  let user = null;
  let items = [];        // saved_items rows
  let boxFilter = 'all';

  /* ---------- markup ---------- */
  function buildUI() {
    const tools = $('.header-tools');
    if (tools && !$('#sb-auth-btn')) {
      const wrap = document.createElement('div');
      wrap.className = 'sb-head';
      wrap.innerHTML =
        `<button type="button" class="sb-btn sb-btn--login" id="sb-auth-btn">
           <span aria-hidden="true">👤</span><span class="sb-btn-label">${T.login}</span>
         </button>
         <button type="button" class="sb-btn sb-btn--box" id="sb-box-btn" aria-expanded="false">
           <span aria-hidden="true">★</span><span class="sb-btn-label">${T.mybox}</span>
           <span class="sb-count" id="sb-count" hidden>0</span>
         </button>`;
      tools.appendChild(wrap);
    }

    if (!$('#sb-modal')) {
      const d = document.createElement('div');
      d.id = 'sb-modal';
      d.className = 'sb-modal';
      d.hidden = true;
      d.innerHTML =
        `<div class="sb-modal-card" role="dialog" aria-modal="true" aria-labelledby="sb-modal-title">
           <button type="button" class="sb-x" id="sb-modal-x" aria-label="${T.close}">✕</button>
           <h2 id="sb-modal-title">${T.loginTitle}</h2>
           <p class="sb-lead">${T.loginLead}</p>
           <div class="sb-user" id="sb-user" hidden></div>
           <form id="sb-form" class="sb-form">
             <label>${T.email}<input type="email" id="sb-email" autocomplete="email" required></label>
             <label>${T.password}<input type="password" id="sb-pass" autocomplete="current-password" minlength="8" required></label>
             <label id="sb-nick-wrap">${T.nickname}<input type="text" id="sb-nick" autocomplete="nickname" maxlength="20"></label>
             <label class="sb-optin" id="sb-optin-wrap"><input type="checkbox" id="sb-optin"><span>${T.optin}</span></label>
             <div class="sb-row">
               <button type="submit" class="sb-primary" id="sb-signin">${T.signin}</button>
               <button type="button" class="sb-ghost" id="sb-signup">${T.signup}</button>
             </div>
           </form>
           <p class="sb-or"><span>${T.or}</span></p>
           <button type="button" class="sb-google" id="sb-google">${T.google}</button>
           <p class="sb-note">${T.snsNote}</p>
           <p class="sb-msg" id="sb-msg" role="status"></p>
           <button type="button" class="sb-logout" id="sb-logout" hidden>${T.logout}</button>
         </div>`;
      document.body.appendChild(d);
    }

    if (!$('#sb-box')) {
      const b = document.createElement('aside');
      b.id = 'sb-box';
      b.className = 'sb-box';
      b.hidden = true;
      b.setAttribute('aria-label', T.boxTitle);
      b.innerHTML =
        `<div class="sb-box-head">
           <h2>${T.boxTitle}</h2>
           <button type="button" class="sb-x" id="sb-box-x" aria-label="${T.close}">✕</button>
         </div>
         <p class="sb-lead">${T.boxLead}</p>
         <div class="sb-tabs" role="tablist">
           <button type="button" class="sb-tab is-active" data-bf="all" role="tab" aria-selected="true">${T.tabAll}</button>
           <button type="button" class="sb-tab" data-bf="hotel" role="tab" aria-selected="false">${T.tabHotel}</button>
           <button type="button" class="sb-tab" data-bf="food" role="tab" aria-selected="false">${T.tabFood}</button>
           <button type="button" class="sb-tab" data-bf="tip" role="tab" aria-selected="false">${T.tabTip}</button>
         </div>
         <ul class="sb-list" id="sb-list"></ul>
         <p class="sb-empty" id="sb-empty">${T.boxEmpty}</p>
         <form class="sb-add" id="sb-add">
           <input type="text" id="sb-add-title" placeholder="${T.addPh}" maxlength="80" required>
           <input type="text" id="sb-add-memo" placeholder="${T.memoPh}" maxlength="200">
           <button type="submit" class="sb-primary">${T.add}</button>
         </form>
       </aside>`;
      document.body.appendChild(b);
    }
    bindUI();
  }

  /* ---------- stars on cards ---------- */
  const CARD_CATS = { hotel: 'hotel', stay: 'hotel', food: 'food', coupon: 'tip', tip: 'tip', move: 'tip', area: 'tip' };

  function decorateCards() {
    const cards = [...document.querySelectorAll('main .card, main .pr-card, main [data-cat].card')];
    cards.forEach((card) => {
      if (card.hasAttribute('data-no-star')) return;
      if (card.querySelector('.sb-star')) return;
      const titleEl = card.querySelector('h3, h2, .card-title, strong');
      const title = (titleEl ? titleEl.textContent : card.textContent).trim().replace(/\s+/g, ' ').slice(0, 120);
      if (!title) return;
      const key = SITE + '|' + (card.id || slug(title));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sb-star';
      btn.dataset.key = key;
      btn.dataset.title = title;
      btn.dataset.cat = CARD_CATS[card.dataset.cat] || 'tip';
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', LANG === 'ja' ? '保存する' : LANG === 'ko' ? '저장하기' : LANG === 'en' ? 'Save' : '收藏');
      btn.textContent = '☆';
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        toggleSave(btn);
      });
      card.classList.add('has-sb-star');
      card.appendChild(btn);
    });
  }

  /* 저장 목록을 페이지의 다른 기능(지도·마이코스)에 알립니다. 읽기 전용 사본입니다. */
  function emitItems() {
    var payload = { items: items.slice(), loggedIn: !!user };
    window.__SB_SAVED = payload;   /* 늦게 읽는 스크립트(지도·마이코스)용 사본 */
    try {
      document.dispatchEvent(new CustomEvent('sb:items', { detail: payload }));
    } catch (e) { /* CustomEvent 미지원 브라우저는 무시 */ }
  }

  function paintStars() {
    document.querySelectorAll('.sb-star').forEach((btn) => {
      const on = items.some((it) => it.item_key === btn.dataset.key);
      btn.classList.toggle('is-on', on);
      btn.textContent = on ? '★' : '☆';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- data ---------- */
  function paintAuth() {
    const btn = $('#sb-auth-btn');
    const label = btn && btn.querySelector('.sb-btn-label');
    const authBox = $('#sb-form');
    const userBox = $('#sb-user');
    const out = $('#sb-logout');
    const count = $('#sb-count');
    if (count) {
      count.textContent = String(items.length);
      count.hidden = items.length === 0;
    }
    if (!user) {
      if (label) label.textContent = T.login;
      if (btn) btn.classList.remove('is-in');
      if (authBox) authBox.hidden = false;
      if (userBox) userBox.hidden = true;
      if (out) out.hidden = true;
      return;
    }
    const meta = user.user_metadata || {};
    const nick = meta.nickname || meta.name || meta.full_name || (user.email || '').split('@')[0] || 'Guest';
    if (label) label.textContent = nick;
    if (btn) btn.classList.add('is-in');
    if (authBox) authBox.hidden = true;
    if (userBox) {
      userBox.hidden = false;
      userBox.textContent = `${nick}${T.greet} · ${user.email || ''}`;
    }
    if (out) out.hidden = false;
  }

  function itemHTML(it) {
    const d = it.created_at ? new Date(it.created_at) : null;
    const date = d && !isNaN(d) ? d.toLocaleDateString(LANG === 'ja' ? 'ja-JP' : LANG === 'ko' ? 'ko-KR' : LANG === 'en' ? 'en-US' : 'zh-TW', { month: 'numeric', day: 'numeric' }) : '';
    const link = it.url
      ? `<a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.title)}</a>`
      : esc(it.title);
    return (
      `<div class="sb-item-main">
         <strong>${link}</strong>
         ${it.memo ? `<span class="sb-item-memo">${esc(it.memo)}</span>` : ''}
         <span class="sb-item-meta">${esc(it.category || '')}${date ? ' · ' + date : ''}</span>
       </div>
       <button type="button" class="sb-item-del" data-del="${esc(it.item_key)}" aria-label="${T.delete}">✕</button>`
    );
  }

  function paintList() {
    const list = $('#sb-list');
    const empty = $('#sb-empty');
    if (!list) return;
    const rows = items.filter((it) => boxFilter === 'all' || (it.category || 'tip') === boxFilter);
    list.innerHTML = rows
      .map((it) => `<li class="sb-item" data-key="${esc(it.item_key)}">${itemHTML(it)}</li>`)
      .join('');
    if (empty) empty.hidden = rows.length > 0;
    list.querySelectorAll('[data-del]').forEach((b) => {
      b.addEventListener('click', () => removeSave(b.dataset.del));
    });
  }

  function say(text) {
    const m = $('#sb-msg');
    if (m) m.textContent = text;
  }

  async function loadItems() {
    if (!client || !user) { items = []; paintStars(); paintList(); paintAuth(); return; }
    try {
      const { data, error } = await client
        .from('saved_items')
        .select('item_key,title,category,memo,url,created_at')
        .eq('site', SITE)
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      items = data || [];
    } catch (e) {
      items = [];
    }
    paintStars();
    paintList();
    paintAuth();
    emitItems();
  }

  async function toggleSave(btn) {
    if (!user) {
      say(T.needLogin);
      openModal();
      return;
    }
    const key = btn.dataset.key;
    const existing = items.find((it) => it.item_key === key);
    if (existing) return removeSave(key);
    const row = {
      user_id: user.id,
      site: SITE,
      item_key: key,
      title: btn.dataset.title,
      category: btn.dataset.cat || 'tip',
      url: location.pathname + location.hash
    };
    try {
      const { data, error } = await client.from('saved_items').insert(row).select().maybeSingle();
      if (error) throw error;
      if (data) items.unshift(data);
      paintStars();
      paintList();
      paintAuth();
      emitItems();
    } catch (e) {
      say(T.notReady);
    }
  }

  async function removeSave(key) {
    const it = items.find((x) => x.item_key === key);
    if (!it || !user) return;
    try {
      const { error } = await client.from('saved_items').delete().eq('user_id', user.id).eq('item_key', key).eq('site', SITE);
      if (error) throw error;
      items = items.filter((x) => x.item_key !== key);
      paintStars();
      paintList();
      paintAuth();
      emitItems();
    } catch (e) {
      say(T.notReady);
    }
  }

  /* ---------- modal & box ---------- */
  function openModal() {
    const m = $('#sb-modal');
    if (m) { m.hidden = false; document.body.classList.add('sb-lock'); }
    const f = $('#sb-email');
    if (f && !user) setTimeout(() => f.focus(), 40);
  }
  function closeModal() {
    const m = $('#sb-modal');
    if (m) m.hidden = true;
    document.body.classList.remove('sb-lock');
  }
  function openBox() {
    const b = $('#sb-box');
    if (!b) return;
    b.hidden = false;
    document.body.classList.add('sb-lock');
    paintList();
    if (!user) say(T.needLogin);
  }
  function closeBox() {
    const b = $('#sb-box');
    if (b) b.hidden = true;
    document.body.classList.remove('sb-lock');
  }

  function bindUI() {
    $('#sb-auth-btn')?.addEventListener('click', openModal);
    $('#sb-box-btn')?.addEventListener('click', openBox);
    $('#sb-modal-x')?.addEventListener('click', closeModal);
    $('#sb-box-x')?.addEventListener('click', closeBox);
    $('#sb-modal')?.addEventListener('click', (ev) => { if (ev.target.id === 'sb-modal') closeModal(); });
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      closeModal();
      closeBox();
    });

    document.querySelectorAll('.sb-tab').forEach((t) => {
      t.addEventListener('click', () => {
        boxFilter = t.dataset.bf;
        document.querySelectorAll('.sb-tab').forEach((x) => {
          const on = x === t;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        paintList();
      });
    });

    $('#sb-add')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      if (!user) { say(T.needLogin); return; }
      const title = ($('#sb-add-title')?.value || '').trim();
      const memo = ($('#sb-add-memo')?.value || '').trim();
      if (title.length < 2) return;
      const row = {
        user_id: user.id,
        site: SITE,
        item_key: SITE + '|note-' + Date.now().toString(36),
        title,
        category: 'tip',
        memo: memo || null,
        url: null
      };
      try {
        const { data, error } = await client.from('saved_items').insert(row).select().maybeSingle();
        if (error) throw error;
        if (data) items.unshift(data);
        $('#sb-add-title').value = '';
        $('#sb-add-memo').value = '';
        paintList();
        paintAuth();
      } catch (e) {
        say(T.notReady);
      }
    });

    const form = $('#sb-form');
    form?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      await authSubmit(false);
    });
    $('#sb-signup')?.addEventListener('click', async () => {
      await authSubmit(true);
    });
    $('#sb-google')?.addEventListener('click', async () => {
      if (!client) return say(T.notReady);
      try {
        await client.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: location.origin + location.pathname }
        });
      } catch (e) {
        say(T.notReady);
      }
    });
    $('#sb-logout')?.addEventListener('click', async () => {
      if (client) { try { await client.auth.signOut(); } catch (e) {} }
      user = null;
      items = [];
      paintAuth();
      paintStars();
      paintList();
      emitItems();
      say('');
      closeModal();
    });
  }

  async function authSubmit(isSignup) {
    if (!client) return say(T.notReady);
    const email = ($('#sb-email')?.value || '').trim();
    const pass = ($('#sb-pass')?.value || '');
    const nick = ($('#sb-nick')?.value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say(T.badEmail);
    if (pass.length < 8) return say(T.badPass);
    say(T.working);
    try {
      if (isSignup) {
        const { data, error } = await client.auth.signUp({
          email,
          password: pass,
          options: { data: { nickname: nick || email.split('@')[0] } }
        });
        if (error) throw error;
        if (!data.session) {
          say(T.confirmMail);
          return;
        }
        say(T.signupOk);
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
        say('');
      }
      const s = await client.auth.getSession();
      user = (s.data && s.data.session && s.data.session.user) || null;
      paintAuth();
      await saveProfile(isSignup ? { marketingOptIn: !!($('#sb-optin') && $('#sb-optin').checked) } : null);
      await loadItems();
      if (user) closeModal();
    } catch (e) {
      say((e && e.message) ? e.message : T.errAuth);
    }
  }

  async function saveProfile(extra) {
    if (!client || !user) return;
    try {
      const meta = user.user_metadata || {};
      const row = {
        id: user.id,
        site: SITE,
        provider: (user.app_metadata || {}).provider || 'email',
        email: user.email || null,
        nickname: meta.nickname || meta.name || null,
        preferred_city: SITE === 'busan' ? 'busan' : 'fukuoka'
      };
      /* 신규 회원가입 때만 선택한 수신 동의를 기록합니다(로그인 시 기존 값 유지). */
      if (extra && typeof extra.marketingOptIn === 'boolean') {
        row.marketing_opt_in = extra.marketingOptIn;
        row.marketing_opt_in_at = extra.marketingOptIn ? new Date().toISOString() : null;
      }
      await client.from('profiles').upsert(row, { onConflict: 'id,site' });
    } catch (e) {}
  }

  async function boot() {
    buildUI();
    decorateCards();
    const cfg = readCfg();
    CFG_KEY = cfg.key;
    if (!cfg.ready) {
      const b = $('#sb-auth-btn .sb-btn-label');
      if (b) b.textContent = T.login;
      say(T.preparing);
      paintAuth();
      emitItems();
      return;
    }
    try {
      /* Q&A ボードと同じクライアントを共有する（二重ログインを避ける） */
      for (let i = 0; i < 30 && !window.__SB_CLIENT; i += 1) {
        await new Promise((r) => setTimeout(r, 100));
      }
      if (window.__SB_CLIENT) {
        client = window.__SB_CLIENT;
      } else {
        const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
        client = mod.createClient(cfg.url, cfg.key);
        window.__SB_CLIENT = client;
      }
      const { data } = await client.auth.getSession();
      user = (data && data.session && data.session.user) || null;
      paintAuth();
      if (user) await saveProfile();
      client.auth.onAuthStateChange((_e, session) => {
        user = (session && session.user) || null;
        paintAuth();
        loadItems();
      });
      await loadItems();
    } catch (e) {
      client = null;
      say(T.notReady);
    }
  }

  /* app.js は defer の後続スクリプトなので、DOMContentLoaded まで待って設定を読む */
  let booted = false;
  const start = () => { if (booted) return; booted = true; boot(); };
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
    setTimeout(start, 1200);
  } else {
    document.addEventListener('DOMContentLoaded', start, { once: true });
    setTimeout(start, 1200);
  }
})();
