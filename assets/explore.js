/* BUSAN REAL GUIDE · 釜山リアルガイド
   ① 探索マップ（Leaflet + OpenStreetMap・無料/APIキー不要）
   ② 時間と旅スタイルで選ぶクイックコース
   ③ 保存した場所 → マイ釜山コース（並べ替え・コピー・共有）
   読み込み設定はページ側の window.EXPLORE_CONFIG = { lang:'ja'|'zh-TW', assets:'assets/' }。

   設計メモ:
   - 地図データは OpenStreetMap のタイルのみ。API キー・有料サービスは使いません。
   - CDN が落ちている環境では、地図の代わりにスポット一覧（Googleマップのリンク付き）を出します。
   - マイコースは saved.js の保存箱（Supabase saved_items）と同じ内容を 'sb:items' イベントで受け取り、
     地図から「コースに入れる」で足した場所（localStorage）と合わせて並べます。
     保存箱そのものは消しません（外すのはこのコース表示だけ）。 */

(function () {
  'use strict';

  var CFG = window.EXPLORE_CONFIG || {};
  var LANG = CFG.lang === 'zh-TW' ? 'zh-TW' : CFG.lang === 'en' ? 'en' : CFG.lang === 'ko' ? 'ko' : 'ja';
  var BASE = typeof CFG.assets === 'string' ? CFG.assets : '';
  var SITE = CFG.site === 'fukuoka' ? 'fukuoka' : 'busan';

  /* ---------- 文言 ---------- */
  function L2(ja, zh) { var o = { ja: ja }; o['zh-TW'] = zh; return o; }
  var T_ALL = {
    ja: {
      jump: 'このエリアの解説へ',
      maps: 'ルート',
      add: '＋コース',
      added: '✓追加済み',
      toastAdd: 'マイコースに追加しました',
      toastRemove: 'マイコースから外しました',
      toastCourse: 'このコースのスポットをマイコースに追加しました',
      copyOk: 'コピーしました。KakaoTalk・LINE にそのまま貼れます。',
      copyNg: 'コピーできませんでした。画面を長押しして選択してください。',
      shareTitle: 'わたしの釜山コース',
      shareFail: '共有できませんでした。テキストをコピーしてお使いください。',
      routeEmpty: 'まだ場所がありません。地図のピン、または下のボタンから追加できます。',
      routeCount: function (n) { return n + 'か所'; },
      noPlace: '場所の登録なし',
      savedPage: '保存したページを開く',
      up: '上へ',
      down: '下へ',
      remove: 'コースから外す',
      courseMap: '地図で見る',
      courseDir: 'ルートを開く',
      courseAdd: 'このコースを追加',
      mapFail: '地図のライブラリを読み込めませんでした。かわりにスポット一覧を表示しています。',
      mapHint: 'ピンをタップすると写真とひとことが出ます。',
      routeTitle: '【わたしの釜山コース】',
      routeDirLabel: 'ルート',
      routeCredit: 'BUSAN REAL GUIDE ・ 釜山リアルガイド'
    },
    'zh-TW': {
      jump: '看這一區的介紹',
      maps: '路線',
      add: '＋加入行程',
      added: '✓已加入',
      toastAdd: '已加入我的行程',
      toastRemove: '已從行程移除',
      toastCourse: '已把這個行程的景點加入我的行程',
      copyOk: '已複製，可直接貼到 KakaoTalk・LINE。',
      copyNg: '無法複製，請長按畫面選取文字。',
      shareTitle: '我的釜山行程',
      shareFail: '無法分享，請複製文字後使用。',
      routeEmpty: '還沒有地點。可以從地圖圖示或下方按鈕加入。',
      routeCount: function (n) { return n + ' 個地點'; },
      noPlace: '未登錄地點',
      up: '往上',
      down: '往下',
      remove: '從行程移除',
      courseMap: '在地圖上看',
      courseDir: '開啟路線',
      courseAdd: '加入這個行程',
      mapFail: '無法載入地圖程式庫，改為顯示景點清單。',
      mapHint: '點一下圖示就會出現照片和一句介紹。',
      routeTitle: '【我的釜山行程】',
      routeDirLabel: '路線',
      routeCredit: 'BUSAN REAL GUIDE ・ 釜山真實指南'
    },
    en: {
      jump: 'Go to this area\'s guide',
      maps: 'Route',
      add: '＋ Route',
      added: '✓ Added',
      toastAdd: 'Added to My Busan route',
      toastRemove: 'Removed from My Busan route',
      toastCourse: 'Added the stops of this course to My Busan route',
      copyOk: 'Copied. Paste it straight into KakaoTalk or LINE.',
      copyNg: 'Could not copy. Long-press the screen to select.',
      shareTitle: 'My Busan route',
      shareFail: 'Could not share. Copy the text instead.',
      routeEmpty: 'No places yet. Add them from the map pins or the buttons below.',
      routeCount: function (n) { return n + ' places'; },
      noPlace: 'No place registered',
      savedPage: 'Open the saved page',
      up: 'Move up',
      down: 'Move down',
      remove: 'Remove from route',
      courseMap: 'Show on map',
      courseDir: 'Open route',
      courseAdd: 'Add this course',
      mapFail: 'Could not load the map library. Showing the spot list instead.',
      mapHint: 'Tap a pin for a photo and a one-liner.',
      routeTitle: '【My Busan route】',
      routeDirLabel: 'Route',
      routeCredit: 'BUSAN REAL GUIDE ・ Busan Real Guide',
      siteUrl: 'https://samsam09658-byte.github.io/busan-guide/en/'
    },
    ko: {
      jump: '이 권역 소개 보기',
      maps: '길찾기',
      add: '＋코스',
      added: '✓ 추가됨',
      toastAdd: '내 부산 코스에 담았어요',
      toastRemove: '내 부산 코스에서 뺐어요',
      toastCourse: '이 코스의 장소를 내 부산 코스에 담았어요',
      copyOk: '복사했어요. 카카오톡·LINE에 그대로 붙여넣을 수 있어요.',
      copyNg: '복사하지 못했어요. 화면을 길게 눌러 선택해 주세요.',
      shareTitle: '내 부산 코스',
      shareFail: '공유하지 못했어요. 텍스트를 복사해서 사용해 주세요.',
      routeEmpty: '아직 장소가 없어요. 지도 핀이나 아래 버튼에서 담을 수 있어요.',
      routeCount: function (n) { return n + '곳'; },
      noPlace: '등록된 장소 없음',
      savedPage: '저장한 페이지 열기',
      up: '위로',
      down: '아래로',
      remove: '코스에서 빼기',
      courseMap: '지도에서 보기',
      courseDir: '길찾기 열기',
      courseAdd: '이 코스 담기',
      mapFail: '지도 라이브러리를 불러오지 못했어요. 대신 장소 목록을 보여 드립니다.',
      mapHint: '핀을 누르면 사진과 한 줄 설명이 나옵니다.',
      routeTitle: '【내 부산 코스】',
      routeDirLabel: '길찾기',
      routeCredit: 'BUSAN REAL GUIDE ・ 부산 리얼 가이드',
      siteUrl: 'https://samsam09658-byte.github.io/busan-guide/ko/'
    }
  };
  var T = T_ALL[LANG] || T_ALL.ja;

  /* en / ko translations keyed by the Japanese source string (L2(ja, zh)) */
  var XL = {"多大浦海水浴場（夕日）": {"en": "Dadaepo Beach (sunset)", "ko": "다대포 해수욕장 (노을)"}, "沙下区・釜山西部": {"en": "Saha-gu · west Busan", "ko": "사하구·서부 부산"}, "島と山の稜線の向こうへ沈む夕日。12月は17時15分ごろ。": {"en": "The sun sets behind the island and mountain ridges. Around 17:15 in December.", "ko": "섬과 산 능선 뒤로 지는 노을. 12월엔 오후 5시 15분 무렵."}, "フォトスポットへ": {"en": "Photo spot", "ko": "포토 스팟 보기"}, "民楽水辺公園（夕日・広安大橋）": {"en": "Millak Waterfront Park (sunset, Gwangan Bridge)", "ko": "민락수변공원 (노을·광안대교)"}, "水営区・広安里／民楽": {"en": "Suyeong-gu · Gwangalli / Millak", "ko": "수영구·광안리/민락"}, "ビルの間から広安大橋を切り取る夕日スポット。": {"en": "A sunset spot that frames Gwangan Bridge between buildings.", "ko": "건물 사이로 광안대교를 담는 노을 스팟."}, "ザ・ベイ101（水たまりリフレクション）": {"en": "The Bay 101 (puddle reflection)", "ko": "더베이 101 (물웅덩이 반영)"}, "海雲台区・マリンシティ": {"en": "Haeundae-gu · Marine City", "ko": "해운대구·마린시티"}, "雨の後の水たまりにマリンシティの夜景が映る撮影名所。": {"en": "A famous photo spot where Marine City's night view mirrors in puddles after rain.", "ko": "비 온 뒤 물웅덩이에 마린시티 야경이 비치는 촬영 명소."}, "三楽生態公園（桜並木）": {"en": "Samnak Eco Park (cherry blossom road)", "ko": "삼락생태공원 (벚꽃길)"}, "沙上区・洛東江": {"en": "Sasang-gu · Nakdong River", "ko": "사상구·낙동강"}, "洛東堤防の桜トンネル。3月下旬〜4月上旬が見頃。": {"en": "A cherry tunnel along the Nakdong levee. Best from late March to early April.", "ko": "낙동제방의 벚꽃 터널. 3월 말~4월 초가 절정."}, "アトリエ・スミダ 海雲台ミポ店": {"en": "Atelier SMIDA Haeundae Mipo", "ko": "아틀리에 스미다 해운대 미포점"}, "海雲台・ミポ（Mipo）": {"en": "Haeundae · Mipo", "ko": "해운대·미포"}, "窓一面に海が広がる果物ケーキの店。全メニュー10%クーポン。": {"en": "A fruit-cake shop with a wall of windows onto the sea. 10% off the whole menu.", "ko": "창 가득 바다가 펼쳐진 과일 케이크 가게. 전 메뉴 10% 쿠폰."}, "お店とクーポン": {"en": "Shop & coupon", "ko": "가게·쿠폰"}, "カフェ・セドナ 徳川店": {"en": "Cafe Sedona Deokcheon", "ko": "카페 세도나 덕천점"}, "北区・徳川（トクチョン）": {"en": "Buk-gu · Deokcheon", "ko": "북구·덕천"}, "手作りジャンボン・チャバタのテイクアウト専門カフェ。": {"en": "A takeaway café famous for its house-made jambon ciabatta.", "ko": "수제 잠봉 치아바타 테이크아웃 전문 카페."}, "お店の紹介": {"en": "About the shop", "ko": "가게 소개"}, "ウソン・ドンカス 徳川店": {"en": "Wooseong Donkatsu Deokcheon", "ko": "우성돈까스 덕천점"}, "北区・亀浦／徳川": {"en": "Buk-gu · Gupo / Deokcheon", "ko": "북구·구포/덕천"}, "地元の人が通うトンカツ食堂。冬はキムチうどん。": {"en": "A neighbourhood tonkatsu canteen locals go to. Kimchi udon in winter.", "ko": "현지인이 다니는 돈까스 식당. 겨울엔 김치우동."}, "青沙浦（スカイカプセル）": {"en": "Cheongsapo (Sky Capsule)", "ko": "청사포(스카이캡슐)"}, "海雲台・青沙浦": {"en": "Haeundae · Cheongsapo", "ko": "해운대·청사포"}, "スカイカプセルの終点。海辺列車はその先の松亭（ソンジョン）まで走ります。灯台とカフェの町。": {"en": "The far end of the Sky Capsule. The beach train runs on to Songjeong. A town of lighthouses and cafés.", "ko": "스카이캡슐의 종점. 해변열차는 그 너머 송정까지 달립니다. 등대와 카페의 마을."}, "チケットを見る": {"en": "See tickets", "ko": "티켓 보기"}, "海雲台ビーチ": {"en": "Haeundae Beach", "ko": "해운대 해수욕장"}, "釜山 海雲台区": {"en": "Busan · Haeundae-gu", "ko": "부산 해운대구"}, "幅の広い砂浜。冬は人が少なく、朝の散歩がいちばん気持ちいい。": {"en": "A wide beach. Quiet in winter; morning walks are at their best.", "ko": "폭 넓은 백사장. 겨울엔 사람이 적어 아침 산책이 가장 좋다."}, "エリアの歩き方": {"en": "Area guide", "ko": "권역 가이드"}, "広安里ビーチ": {"en": "Gwangalli Beach", "ko": "광안리 해수욕장"}, "水営区・広安里": {"en": "Suyeong-gu · Gwangalli", "ko": "수영구·광안리"}, "日没後に広安大橋がライトアップ。ビーチ沿いにカフェと屋台。": {"en": "Gwangan Bridge lights up after sunset. Cafés and stalls along the beach.", "ko": "해 질 녘 이후 광안대교가 불을 밝힌다. 해변을 따라 카페와 노점."}, "チャガルチ市場": {"en": "Jagalchi Market", "ko": "자갈치시장"}, "中区・南浦洞": {"en": "Jung-gu · Nampo-dong", "ko": "중구·남포동"}, "1階で魚を選び、2階で調理してもらう市場。": {"en": "Pick fish on the 1st floor, have it cooked on the 2nd.", "ko": "1층에서 생선을 고르고 2층에서 요리해 먹는 시장."}, "甘川文化村": {"en": "Gamcheon Culture Village", "ko": "감천문화마을"}, "沙下区・甘川": {"en": "Saha-gu · Gamcheon", "ko": "사하구·감천"}, "色とりどりの家が重なる坂の村。朝の光がやわらかい。": {"en": "A hillside village of colourful houses. Morning light is soft.", "ko": "알록달록한 집들이 겹겹이 쌓인 언덕 마을. 아침 빛이 부드럽다."}, "南浦洞・国際市場": {"en": "Nampo-dong · Gukje Market", "ko": "남포동·국제시장"}, "中区・国際市場のあたり": {"en": "Jung-gu · around Gukje Market", "ko": "중구·국제시장 주변"}, "ホトクと練り物の屋台通り。豚クッパの店も朝から。": {"en": "A street of hotteok and fish-cake stalls. Pork-soup shops open early too.", "ko": "호떡과 어묵 노점 거리. 돼지국밥집도 아침부터."}, "西面（ソミョン）": {"en": "Seomyeon", "ko": "서면"}, "釜山鎮区・西面": {"en": "Busanjin-gu · Seomyeon", "ko": "부산진구·서면"}, "釜山最大の繁華街。地下街と焼肉、K-ビューティが集まります。": {"en": "Busan's biggest downtown: underground mall, KBBQ and K-beauty in one place.", "ko": "부산 최대 번화가. 지하상가와 고기구이, K-뷰티가 모여 있다."}, "田浦カフェ通り": {"en": "Jeonpo Café Street", "ko": "전포 카페거리"}, "釜山鎮区・田浦": {"en": "Busanjin-gu · Jeonpo", "ko": "부산진구·전포"}, "古着と雑貨、小さなカフェの路地。昼過ぎから店が揃います。": {"en": "Lanes of vintage clothes, small shops and tiny cafés. Most open after noon.", "ko": "빈티지 의류와 소품, 작은 카페 골목. 낮 지나면 가게가 다 들어선다."}, "海東龍宮寺": {"en": "Haedong Yonggungsa", "ko": "해동용궁사"}, "機張（キジャン）": {"en": "Gijang", "ko": "기장"}, "崖の上に立つ海辺の寺。階段が多いので動きやすい靴で。": {"en": "A seaside temple on the cliff. Many stairs — wear easy shoes.", "ko": "절벽 위에 선 바다 사찰. 계단이 많아 편한 신발을 신자."}, "太宗台（影島）": {"en": "Taejongdae (Yeongdo)", "ko": "태종대(영도)"}, "影島区・東三": {"en": "Yeongdo-gu · Dongsam", "ko": "영도구·동삼"}, "断崖と海の遊園地。いまはタヌビ列車が運休中で、代わりの無料周回バス（水〜日）で回れます。": {"en": "Cliffs and a seaside park. The Danubi train is suspended; a free shuttle bus runs instead (Wed–Sun).", "ko": "절벽과 바다 유원지. 지금은 다누비 열차가 운행 중단이라 무료 순환버스(수~일)로 돈다."}, "金海国際空港": {"en": "Gimhae International Airport", "ko": "김해국제공항"}, "江西区・大渚": {"en": "Gangseo-gu · Daejeo", "ko": "강서구·대저"}, "市内へは軽電鉄＋地下鉄が安くて確実。夜はタクシーを。": {"en": "Into town, light rail + subway is cheap and reliable. Take a taxi at night.", "ko": "시내로는 경전철+지하철이 저렴하고 확실. 밤에는 택시를."}, "空港からの移動": {"en": "Airport access", "ko": "공항에서 오기"}, "海雲台 2時間さんぽ": {"en": "Haeundae in 2 hours", "ko": "해운대 2시간 산책"}, "約2時間 ・ 徒歩＋海岸列車": {"en": "About 2 hours · walk + beach train", "ko": "약 2시간 · 도보+해변열차"}, "着いた日や出発前のすき間時間に。海沿いだけを歩く、いちばん軽いコースです。": {"en": "For arrival day or the gap before departure. The lightest course — it only walks the seafront.", "ko": "도착한 날이나 출발 전 빈 시간에. 바닷가만 걷는 가장 가벼운 코스."}, "砂浜を尾浦（ミポ）方向へ。冬は人が少なく歩きやすいです。": {"en": "Walk the beach toward Mipo. Quiet and easy to walk in winter.", "ko": "백사장을 미포 방향으로. 겨울엔 사람이 적어 걷기 좋다."}, "オーシャンビューでケーキとコーヒー。10%クーポンを画面で提示。": {"en": "Cake and coffee with the ocean view. Show the 10% coupon on your screen.", "ko": "오션뷰로 케이크와 커피. 10% 쿠폰을 화면으로 보여 준다."}, "ミポ駅からスカイカプセルで青沙浦へ。海側の席なら、ずっと海が見えます。": {"en": "Sky Capsule from Mipo to Cheongsapo. Sit on the sea side and the view never leaves you.", "ko": "미포역에서 스카이캡슐로 청사포까지. 바다 쪽 좌석이면 내내 바다가 보인다."}, "南浦洞・チャガルチ 半日": {"en": "Nampo-dong · Jagalchi, half day", "ko": "남포동·자갈치 반나절"}, "約4時間 ・ 地下鉄1号線＋村バス": {"en": "About 4 hours · Line 1 + village bus", "ko": "약 4시간 · 지하철 1호선+마을버스"}, "市場と坂の街を、午後から夕方まで。歩く距離は短めです。": {"en": "Markets and hillside lanes from afternoon to evening. Short on walking.", "ko": "시장과 언덕 골목을 오후부터 저녁까지. 걷는 거리는 짧다."}, "1階で魚を見て2階で食べる方式。先に値段と調理代を確認します。": {"en": "Look at the fish on the 1st floor, eat on the 2nd. Check the price and cooking fee first.", "ko": "1층에서 생선을 보고 2층에서 먹는 방식. 가격과 조리비를 먼저 확인."}, "国際市場・BIFF広場でホトクと練り物。小銭があると早いです。": {"en": "Hotteok and fish cakes at Gukje Market and BIFF Square. Coins make it quicker.", "ko": "국제시장·BIFF 광장에서 호떡과 어묵. 동전이 있으면 빠르다."}, "土城駅から村バスで10分。坂と階段が多いので歩きやすい靴で。": {"en": "10 min by village bus from Toseong Station. Slopes and stairs — wear easy shoes.", "ko": "토성역에서 마을버스로 10분. 경사와 계단이 많아 편한 신발을."}, "海と街を1日で": {"en": "Sea and city in one day", "ko": "바다와 도심을 하루에"}, "約8時間 ・ 東海線＋地下鉄＋タクシー": {"en": "About 8 hours · Donghae Line + subway + taxi", "ko": "약 8시간 · 동해선+지하철+택시"}, "午前は東の海、午後は海雲台、夜は広安里。東から西へ一方通行で動くと迷いません。": {"en": "Morning at the eastern sea, afternoon in Haeundae, evening in Gwangalli. Go east to west and you won't get lost.", "ko": "오전엔 동쪽 바다, 오후엔 해운대, 밤엔 광안리. 동에서 서로 한 방향으로 움직이면 헷갈리지 않는다."}, "崖の上の寺。午前の光がいちばんきれいで、人も少ないです。": {"en": "The temple on the cliff. Morning light is the prettiest and it is quieter.", "ko": "절벽 위의 사찰. 오전 빛이 가장 예쁘고 사람도 적다."}, "ミポでランチ代わりのケーキとコーヒー。10%クーポンが使えます。": {"en": "Cake and coffee in place of lunch at Mipo. The 10% coupon works here.", "ko": "미포에서 점심 대신 케이크와 커피. 10% 쿠폰을 쓸 수 있다."}, "スカイカプセルでミポ→青沙浦。夕方の回から埋まるので早めに。": {"en": "Sky Capsule Mipo → Cheongsapo. Evening slots fill first, so go early.", "ko": "스카이캡슐로 미포→청사포. 저녁 회차부터 차니 일찍."}, "夕食と広安大橋の夜景。日没後30分がいちばん濃い色になります。": {"en": "Dinner and Gwangan Bridge at night. The colours are deepest 30 minutes after sunset.", "ko": "저녁과 광안대교 야경. 해 진 뒤 30분이 색이 가장 진하다."}, "雨の日コース": {"en": "Rainy-day course", "ko": "비 오는 날 코스"}, "約4時間 ・ 地下鉄＋地下街（外は最小限）": {"en": "About 4 hours · subway + underground mall (minimal time outside)", "ko": "약 4시간 · 지하철+지하상가(야외 최소)"}, "雨予報の日は、屋根のある場所だけをつなぎます。濡れずに、カフェで長めに休けい。": {"en": "On rainy days, link only places with a roof. Stay dry and linger in a café.", "ko": "비 예보인 날은 지붕 있는 곳만 잇는다. 젖지 않고 카페에서 길게 쉬어 간다."}, "西面地下街。濡れずに長く歩けます。": {"en": "Seomyeon Underground Mall. Walk a long way without getting wet.", "ko": "서면 지하상가. 젖지 않고 길게 걸을 수 있다."}, "路地のカフェでゆっくり。昼過ぎから開く店が多いです。": {"en": "Slow down in a lane café. Many open after noon.", "ko": "골목 카페에서 느긋하게. 낮 지나서 여는 곳이 많다."}, "屋内カフェから雨の広安大橋を眺める。地下鉄2号線で直通です。": {"en": "Watch rainy Gwangan Bridge from an indoor café. Line 2 goes straight there.", "ko": "실내 카페에서 비 오는 광안대교를 바라본다. 지하철 2호선 직통."}, "初めての釜山・外せない5か所": {"en": "First Busan: 5 essentials", "ko": "첫 부산·놓칠 수 없는 5곳"}, "1泊2日 ・ 地下鉄＋タクシー": {"en": "2 days, 1 night · subway + taxi", "ko": "1박 2일 · 지하철+택시"}, "迷ったらこれ。定番だけを、無理のない順番で並べました。": {"en": "When in doubt, this. Only the classics, in an easy order.", "ko": "고민되면 이걸로. 정석만 무리 없는 순서로."}, "1日目 午後": {"en": "Day 1 afternoon", "ko": "1일차 오후"}, "南浦洞・チャガルチで市場と豚クッパ。": {"en": "Markets and pork soup in Nampo-dong · Jagalchi.", "ko": "남포동·자갈치에서 시장과 돼지국밥."}, "1日目 夜": {"en": "Day 1 night", "ko": "1일차 밤"}, "広安大橋の夜景。ビーチ沿いで夕食を。": {"en": "Gwangan Bridge at night. Dinner along the beach.", "ko": "광안대교 야경. 해변에서 저녁."}, "2日目 午前": {"en": "Day 2 morning", "ko": "2일차 오전"}, "甘川文化村。村バスで上まで行くと楽です。": {"en": "Gamcheon Culture Village. The village bus up saves energy.", "ko": "감천문화마을. 마을버스로 위까지 가면 편하다."}, "2日目 昼": {"en": "Day 2 midday", "ko": "2일차 낮"}, "海雲台ビーチとランチ。": {"en": "Haeundae Beach and lunch.", "ko": "해운대 해변과 점심."}, "2日目 午後": {"en": "Day 2 afternoon", "ko": "2일차 오후"}, "スカイカプセルで青沙浦へ。締めにちょうどいいです。": {"en": "Sky Capsule to Cheongsapo — a fine way to finish.", "ko": "스카이캡슐로 청사포까지. 마무리로 딱 좋다."}};

  var tx = function (v) {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (v[LANG]) return v[LANG];
    var x = XL[v.ja];
    if (x && x[LANG]) return x[LANG];
    return v.ja || '';
  };

  /* ---------- スポット（緯度・経度は 2026-12 に Googleマップ・カカオマップで確認した WGS84 座標） ---------- */
  var PLACES = [
    {
      id: 'smida', cat: 'coupon', emoji: '🎟️', lat: 35.158650, lng: 129.171034,
      img: 'photos/smida-ocean.jpg', badge: '10%',
      name: L2('アトリエ・スミダ 海雲台ミポ店', 'Atelier SMIDA 海雲臺尾浦店'),
      area: L2('海雲台・ミポ（Mipo）', '海雲臺・尾浦'),
      one: L2('窓一面に海が広がる果物ケーキの店。全メニュー10%クーポン。', '整面窗都是海景的水果蛋糕店，全品項 10% 優惠。'),
      jump: '#smida', jumpLab: L2('お店とクーポン', '店家與優惠'),
      maps: '아틀리에 스미다 미포점',
      keys: ['アトリエ・スミダ', 'スミダ', 'SMIDA', '스미다', 'Atelier SMIDA', '阿特里耶']
    },
    {
      id: 'sedona', cat: 'food', emoji: '🥪', lat: 35.206130, lng: 129.004830,
      img: 'photos/sedona-jambon.jpg',
      name: L2('カフェ・セドナ 徳川店', 'Cafe Sedona 德川店'),
      area: L2('北区・徳川（トクチョン）', '北區・德川'),
      one: L2('手作りジャンボン・チャバタのテイクアウト専門カフェ。', '手工火腿巧巴達專賣的外帶咖啡店。'),
      jump: '#sedona', jumpLab: L2('お店の紹介', '店家介紹'),
      maps: '카페세도나 덕천점',
      keys: ['セドナ', 'カフェ・セドナ', 'Cafe Sedona', '세도나', 'Sedona', '塞多納']
    },
    {
      id: 'wooseong', cat: 'food', emoji: '🍱', lat: 35.206430, lng: 129.004880,
      img: 'photos/wooseong-katsunabe.jpg',
      name: L2('ウソン・ドンカス 徳川店', 'Wooseong 炸豬排 德川店'),
      area: L2('北区・亀浦／徳川', '北區・龜浦／德川'),
      one: L2('地元の人が通うトンカツ食堂。冬はキムチうどん。', '當地人常去的炸豬排食堂，冬天吃泡菜烏龍麵。'),
      jump: '#wooseong', jumpLab: L2('お店の紹介', '店家介紹'),
      maps: '우성돈까스 덕천점',
      keys: ['ウソン', '우성', 'Wooseong']
    },
    {
      id: 'blueline', cat: 'sight', emoji: '🚋', lat: 35.161373, lng: 129.191876,
      img: 'photos/area-haeundae.jpg',
      name: L2('青沙浦（スカイカプセル）', '青沙浦（天空膠囊）'),
      area: L2('海雲台・青沙浦', '海雲臺・青沙浦'),
      one: L2('スカイカプセルの終点。海辺列車はその先の松亭（ソンジョン）まで走ります。灯台とカフェの町。', '天空膠囊的終點，海岸列車再往松亭。燈塔與咖啡廳的小鎮。'),
      jump: '#deals', jumpLab: L2('チケットを見る', '看票券'),
      maps: '청사포',
      keys: ['青沙浦', 'チョンサポ', 'ブルーラインパーク', 'スカイカプセル', '블루라인', 'Sky Capsule']
    },
    {
      id: 'haeundae', cat: 'sight', emoji: '🌊', lat: 35.1592, lng: 129.1590,
      img: 'photos/area-haeundae.jpg',
      name: L2('海雲台ビーチ', '海雲臺海水浴場'),
      area: L2('釜山 海雲台区', '釜山 海雲臺區'),
      one: L2('幅の広い砂浜。冬は人が少なく、朝の散歩がいちばん気持ちいい。', '沙灘很寬，冬天人少，清晨散步最舒服。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '해운대해수욕장',
      keys: ['海雲台', '海雲臺', 'ヘウンデ', '해운대', 'Haeundae', '海云台']
    },
    {
      id: 'gwangalli', cat: 'sight', emoji: '🌉', lat: 35.153170, lng: 129.118670,
      img: 'photos/stay-gwangalli.jpg',
      name: L2('広安里ビーチ', '廣安里海水浴場'),
      area: L2('水営区・広安里', '水營區・廣安里'),
      one: L2('日没後に広安大橋がライトアップ。ビーチ沿いにカフェと屋台。', '日落後廣安大橋點燈，海灘邊有咖啡廳與攤販。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '광안리해수욕장',
      keys: ['広安里', '廣安里', 'クァンアンリ', '광안리', 'Gwangalli', '广安里']
    },
    {
      id: 'jagalchi', cat: 'food', emoji: '🐟', lat: 35.096630, lng: 129.030800,
      img: 'photos/area-nampo.jpg',
      name: L2('チャガルチ市場', '札嘎其市場'),
      area: L2('中区・南浦洞', '中區・南浦洞'),
      one: L2('1階で魚を選び、2階で調理してもらう市場。', '一樓挑海鮮、二樓代煮的市場。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '자갈치시장',
      keys: ['チャガルチ', '자갈치', 'Jagalchi', '札嘎其']
    },
    {
      id: 'gamcheon', cat: 'sight', emoji: '🏘️', lat: 35.097393, lng: 129.010592,
      img: 'photos/stay-nampo.jpg',
      name: L2('甘川文化村', '甘川文化村'),
      area: L2('沙下区・甘川', '沙下區・甘川'),
      one: L2('色とりどりの家が重なる坂の村。朝の光がやわらかい。', '彩色房子層層疊疊的山坡村落，上午光線柔和。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '감천문화마을',
      keys: ['甘川', 'カムチョン', '감천', 'Gamcheon']
    },
    {
      id: 'nampo', cat: 'food', emoji: '🥟', lat: 35.099449, lng: 129.028890,
      img: 'photos/area-nampo.jpg',
      name: L2('南浦洞・国際市場', '南浦洞・國際市場'),
      area: L2('中区・国際市場のあたり', '中區・國際市場一帶'),
      one: L2('ホトクと練り物の屋台通り。豚クッパの店も朝から。', '糖餅與魚板的攤販街，豬肉湯飯早上就開。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '부산 국제시장',
      keys: ['南浦洞', 'ナンポ', '남포', 'Nampo', '国际市场', '国際市場']
    },
    {
      id: 'seomyeon', cat: 'food', emoji: '🛍️', lat: 35.1573, lng: 129.0595,
      img: 'photos/area-seomyeon.jpg',
      name: L2('西面（ソミョン）', '西面'),
      area: L2('釜山鎮区・西面', '釜山鎮區・西面'),
      one: L2('釜山最大の繁華街。地下街と焼肉、K-ビューティが集まります。', '釜山最大商圈，地下街、烤肉與美妝都在這裡。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '서면역',
      keys: ['西面', 'ソミョン', '서면', 'Seomyeon']
    },
    {
      id: 'jeonpo', cat: 'food', emoji: '☕', lat: 35.1553, lng: 129.0663,
      img: 'photos/area-seomyeon.jpg',
      name: L2('田浦カフェ通り', '田浦咖啡街'),
      area: L2('釜山鎮区・田浦', '釜山鎮區・田浦'),
      one: L2('古着と雑貨、小さなカフェの路地。昼過ぎから店が揃います。', '古著、雜貨與小咖啡廳的巷弄，下午店家才陸續開。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '전포카페거리',
      keys: ['田浦', 'チョンポ', '전포', 'Jeonpo']
    },
    {
      id: 'haedong', cat: 'sight', emoji: '⛩️', lat: 35.1884, lng: 129.2230,
      img: 'photos/area-gijang.jpg',
      name: L2('海東龍宮寺', '海東龍宮寺'),
      area: L2('機張（キジャン）', '機張'),
      one: L2('崖の上に立つ海辺の寺。階段が多いので動きやすい靴で。', '建在懸崖上的海邊寺廟，階梯多，穿好走的鞋。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '해동용궁사',
      keys: ['海東龍宮寺', 'ヘドンヨングンサ', '해동용궁사', 'Haedong']
    },
    {
      id: 'taejongdae', cat: 'sight', emoji: '🌲', lat: 35.053070, lng: 129.087200,
      img: 'photos/area-gijang.jpg',
      name: L2('太宗台（影島）', '太宗臺（影島）'),
      area: L2('影島区・東三', '影島區'),
      one: L2('断崖と海の遊園地。いまはタヌビ列車が運休中で、代わりの無料周回バス（水〜日）で回れます。', '斷崖與海景公園。Danubi 遊園列車目前停駛，改搭免費循環巴士（週三～週日）。'),
      jump: '#areas', jumpLab: L2('エリアの歩き方', '分區玩法'),
      maps: '태종대',
      keys: ['太宗台', '太宗臺', 'テジョンデ', '태종대', 'Taejongdae', '影島', 'ヨンド']
    },
    {
      id: 'gimhae', cat: 'move', emoji: '✈️', lat: 35.172870, lng: 128.947180,
      img: '',
      name: L2('金海国際空港', '金海國際機場'),
      area: L2('江西区・大渚', '江西區'),
      one: L2('市内へは軽電鉄＋地下鉄が安くて確実。夜はタクシーを。', '進市區搭輕軌轉地鐵便宜又穩，深夜改搭計程車。'),
      jump: '#tips', jumpLab: L2('空港からの移動', '機場交通'),
      maps: '김해국제공항',
      keys: ['金海', 'キムヘ', '김해', 'Gimhae', '空港']
    },
    {
      id: 'dadaepo', cat: 'sight', emoji: '🌅', lat: 35.047222, lng: 128.961681,
      img: 'photos/photospot-dadaepo-1.jpg',
      name: L2('多大浦海水浴場（夕日）', '多大浦海水浴場（夕陽）'),
      area: L2('沙下区・釜山西部', '沙下區・釜山西部'),
      one: L2('島と山の稜線の向こうへ沈む夕日。12月は17時15分ごろ。', '太陽落在島嶼與山稜線後方的夕陽，12 月約 17:15。'),
      jump: '#photospot-dadaepo', jumpLab: L2('フォトスポットへ', '看拍照景點'),
      maps: '다대포해수욕장',
      keys: ['多大浦', 'ダデポ', '다대포', 'Dadaepo', 'Dadaepo Beach']
    },
    {
      id: 'gwangan-sunset', cat: 'sight', emoji: '🌉', lat: 35.154345, lng: 129.131981,
      img: 'photos/photospot-gwangan-sunset.jpg',
      name: L2('民楽水辺公園（夕日・広安大橋）', '民樂水邊公園（夕陽・廣安大橋）'),
      area: L2('水営区・広安里／民楽', '水營區・廣安里／民樂'),
      one: L2('ビルの間から広安大橋を切り取る夕日スポット。', '從兩棟樓之間框住廣安大橋的夕陽景點。'),
      jump: '#photospot-gwangan', jumpLab: L2('フォトスポットへ', '看拍照景點'),
      maps: '민락수변공원',
      keys: ['民楽', 'ミルラク', '민락', 'Millak', 'Millak Waterfront Park']
    },
    {
      id: 'bay101', cat: 'sight', emoji: '🌃', lat: 35.156594, lng: 129.152087,
      img: 'photos/photospot-bay101.jpg',
      name: L2('ザ・ベイ101（水たまりリフレクション）', 'The Bay 101（水窪倒影）'),
      area: L2('海雲台区・マリンシティ', '海雲台區・Marine City'),
      one: L2('雨の後の水たまりにマリンシティの夜景が映る撮影名所。', '雨後水窪倒映 Marine City 夜景的拍照名所。'),
      jump: '#photospot-bay101', jumpLab: L2('フォトスポットへ', '看拍照景點'),
      maps: '더베이101',
      keys: ['ベイ101', 'ザ・ベイ', '더베이', 'Bay 101', 'Bay101', 'The Bay 101']
    },
    {
      id: 'samnak-cherry', cat: 'sight', emoji: '🌸', lat: 35.169104, lng: 128.973176,
      img: 'photos/photospot-samnak-cherry.jpg',
      name: L2('三楽生態公園（桜並木）', '三樂生態公園（櫻花路）'),
      area: L2('沙上区・洛東江', '沙上區・洛東江'),
      one: L2('洛東堤防の桜トンネル。3月下旬〜4月上旬が見頃。', '洛東堤防的櫻花隧道，3 月底～4 月初最美。'),
      jump: '#photospot-samnak', jumpLab: L2('フォトスポットへ', '看拍照景點'),
      maps: '삼락생태공원',
      keys: ['三楽', 'サムナク', '삼락', 'Samnak', '벚꽃', '桜並木', '櫻花']
    }
  ];

  var placeById = {};
  PLACES.forEach(function (p) { placeById[p.id] = p; });

  function pname(p) { return p && p.name ? tx(p.name) : ''; }
  function parea(p) { return p && p.area ? tx(p.area) : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $id(id) { return document.getElementById(id); }

  /* ---------- クイックコース ---------- */
  var COURSES = [
    {
      id: '2h',
      title: L2('海雲台 2時間さんぽ', '海雲臺 2 小時散步'),
      meta: L2('約2時間 ・ 徒歩＋海岸列車', '約 2 小時 ・ 步行＋海岸列車'),
      lead: L2('着いた日や出発前のすき間時間に。海沿いだけを歩く、いちばん軽いコースです。', '抵達當天或出發前的空檔最適合。只沿著海邊走，最輕鬆的行程。'),
      steps: [
        { p: 'haeundae', time: '0:00', note: L2('砂浜を尾浦（ミポ）方向へ。冬は人が少なく歩きやすいです。', '沿沙灘往尾浦方向走，冬天人少好走。') },
        { p: 'smida', time: '0:30', note: L2('オーシャンビューでケーキとコーヒー。10%クーポンを画面で提示。', '在海景第一排吃蛋糕喝咖啡，出示 10% 優惠畫面。') },
        { p: 'blueline', time: '1:15', note: L2('ミポ駅からスカイカプセルで青沙浦へ。海側の席なら、ずっと海が見えます。', '從尾浦站搭天空膠囊到青沙浦，選海側的座位就一路看得到海。') }
      ]
    },
    {
      id: 'half',
      title: L2('南浦洞・チャガルチ 半日', '南浦洞・札嘎其 半日'),
      meta: L2('約4時間 ・ 地下鉄1号線＋村バス', '約 4 小時 ・ 地鐵1號線＋村巴'),
      lead: L2('市場と坂の街を、午後から夕方まで。歩く距離は短めです。', '從下午到傍晚逛市場與山坡小巷，步行距離不長。'),
      steps: [
        { p: 'jagalchi', time: '11:00', note: L2('1階で魚を見て2階で食べる方式。先に値段と調理代を確認します。', '一樓挑魚、二樓代煮。先確認價格與料理費。') },
        { p: 'nampo', time: '12:30', note: L2('国際市場・BIFF広場でホトクと練り物。小銭があると早いです。', '國際市場・BIFF 廣場吃糖餅與魚板，準備零錢更快。') },
        { p: 'gamcheon', time: '14:30', note: L2('土城駅から村バスで10分。坂と階段が多いので歩きやすい靴で。', '土城站搭村巴約 10 分鐘。坡道階梯多，穿好走的鞋。') }
      ]
    },
    {
      id: 'full',
      title: L2('海と街を1日で', '一天走完海與市區'),
      meta: L2('約8時間 ・ 東海線＋地下鉄＋タクシー', '約 8 小時 ・ 東海線＋地鐵＋計程車'),
      lead: L2('午前は東の海、午後は海雲台、夜は広安里。東から西へ一方通行で動くと迷いません。', '上午東邊的海、下午海雲臺、晚上廣安里，一路由東往西走就不會亂。'),
      steps: [
        { p: 'haedong', time: '09:00', note: L2('崖の上の寺。午前の光がいちばんきれいで、人も少ないです。', '懸崖上的寺廟，上午光線最美、人也少。') },
        { p: 'smida', time: '12:30', note: L2('ミポでランチ代わりのケーキとコーヒー。10%クーポンが使えます。', '在尾浦用蛋糕和咖啡代替午餐，可用 10% 優惠。') },
        { p: 'blueline', time: '14:00', note: L2('スカイカプセルでミポ→青沙浦。夕方の回から埋まるので早めに。', '搭天空膠囊從尾浦到青沙浦，傍晚班次很快就滿，早點去。') },
        { p: 'gwangalli', time: '17:30', note: L2('夕食と広安大橋の夜景。日没後30分がいちばん濃い色になります。', '吃晚餐看廣安大橋夜景，日落後 30 分鐘顏色最美。') }
      ]
    },
    {
      id: 'rain',
      title: L2('雨の日コース', '雨天行程'),
      meta: L2('約4時間 ・ 地下鉄＋地下街（外は最小限）', '約 4 小時 ・ 地鐵＋地下街（少走戶外）'),
      lead: L2('雨予報の日は、屋根のある場所だけをつなぎます。濡れずに、カフェで長めに休けい。', '預報下雨的日子，只把有屋頂的地方串起來，不淋雨、在咖啡廳坐久一點。'),
      steps: [
        { p: 'seomyeon', time: '11:00', note: L2('西面地下街。濡れずに長く歩けます。', '西面地下街，不用淋雨就能走很久。') },
        { p: 'jeonpo', time: '13:00', note: L2('路地のカフェでゆっくり。昼過ぎから開く店が多いです。', '在巷弄咖啡廳慢慢坐，多數店下午才開。') },
        { p: 'gwangalli', time: '15:30', note: L2('屋内カフェから雨の広安大橋を眺める。地下鉄2号線で直通です。', '在室內咖啡廳看雨中的廣安大橋，地鐵2號線直達。') }
      ]
    },
    {
      id: 'first',
      title: L2('初めての釜山・外せない5か所', '第一次釜山・必去 5 個地方'),
      meta: L2('1泊2日 ・ 地下鉄＋タクシー', '兩天一夜 ・ 地鐵＋計程車'),
      lead: L2('迷ったらこれ。定番だけを、無理のない順番で並べました。', '不知道怎麼排就選這個，只放經典景點，順序輕鬆。'),
      steps: [
        { p: 'nampo', time: L2('1日目 午後', '第1天 下午'), note: L2('南浦洞・チャガルチで市場と豚クッパ。', '南浦洞・札嘎其逛市場吃豬肉湯飯。') },
        { p: 'gwangalli', time: L2('1日目 夜', '第1天 晚上'), note: L2('広安大橋の夜景。ビーチ沿いで夕食を。', '廣安大橋夜景，在海灘邊吃晚餐。') },
        { p: 'gamcheon', time: L2('2日目 午前', '第2天 上午'), note: L2('甘川文化村。村バスで上まで行くと楽です。', '甘川文化村，搭村巴上山比較輕鬆。') },
        { p: 'haeundae', time: L2('2日目 昼', '第2天 中午'), note: L2('海雲台ビーチとランチ。', '海雲臺海水浴場和午餐。') },
        { p: 'blueline', time: L2('2日目 午後', '第2天 下午'), note: L2('スカイカプセルで青沙浦へ。締めにちょうどいいです。', '搭天空膠囊到青沙浦，收尾剛剛好。') }
      ]
    }
  ];

  function courseById(id) {
    for (var i = 0; i < COURSES.length; i += 1) if (COURSES[i].id === id) return COURSES[i];
    return null;
  }

  /* 1か所への道順（現在地からのルート） */
  function dirTo(p) {
    if (!p || typeof p.lat !== 'number') return 'https://www.google.com/maps';
    return 'https://www.google.com/maps/dir/?api=1&destination=' + p.lat + ',' + p.lng;
  }

  /* Googleマップの経路リンク（座標ベース・最大10地点） */
  function dirLink(places) {
    var pts = places.filter(function (p) { return p && typeof p.lat === 'number'; });
    if (!pts.length) return '';
    if (pts.length === 1) {
      return 'https://www.google.com/maps/search/?api=1&query=' + pts[0].lat + ',' + pts[0].lng;
    }
    var coords = pts.slice(0, 10).map(function (p) { return p.lat + ',' + p.lng; });
    var origin = coords[0];
    var dest = coords[coords.length - 1];
    var mid = coords.slice(1, -1);
    var url = 'https://www.google.com/maps/dir/?api=1&travelmode=transit' +
      '&origin=' + encodeURIComponent(origin) +
      '&destination=' + encodeURIComponent(dest);
    if (mid.length) url += '&waypoints=' + encodeURIComponent(mid.join('|'));
    return url;
  }

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- トースト ---------- */
  var toastEl = null;
  var toastTimer = null;
  function toast(msg) {
    if (!msg) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'explore-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2100);
  }

  /* ---------- 地図 ---------- */
  var map = null;
  var markerLayer = null;
  var mapCat = 'all';
  var mapTried = false;

  function pinHTML(p) {
    return '<span class="map-pin pin-' + p.cat + '">' +
      '<i class="pin-ico" aria-hidden="true">' + p.emoji + '</i>' +
      (p.badge ? '<b class="pin-badge">' + esc(p.badge) + '</b>' : '') +
      '</span>';
  }

  function popupHTML(p) {
    var img = p.img ? '<img class="map-pop-img" src="' + esc(BASE + p.img) + '" alt="' + esc(pname(p)) + '" loading="lazy" width="480" height="300">' : '';
    return '<div class="map-pop">' + img +
      '<div class="map-pop-body">' +
      '<p class="map-pop-area">' + esc(parea(p)) + '</p>' +
      '<strong class="map-pop-name">' + esc(pname(p)) + '</strong>' +
      '<p class="map-pop-one">' + esc(tx(p.one)) + '</p>' +
      '<div class="map-pop-act">' +
      '<a class="mini-btn primary" href="' + esc(p.jump) + '">' + esc(tx(p.jumpLab)) + '</a>' +
      '<a class="mini-btn" href="' + dirTo(p) + '" target="_blank" rel="noopener">' + esc(T.maps) + '</a>' +
      '<button type="button" class="mini-btn add" data-add-place="' + esc(p.id) + '">' + esc(T.add) + '</button>' +
      '</div></div></div>';
  }

  function drawMarkers(fit) {
    if (!map || !markerLayer || !window.L) return;
    markerLayer.clearLayers();
    var pts = [];
    PLACES.forEach(function (p) {
      if (mapCat !== 'all' && p.cat !== mapCat) return;
      var name = pname(p);
      var m = window.L.marker([p.lat, p.lng], {
        icon: window.L.divIcon({
          className: 'pin-wrap',
          html: pinHTML(p),
          iconSize: [32, 32],
          iconAnchor: [16, 16],
          popupAnchor: [0, -18]
        }),
        title: name,
        alt: name,
        keyboard: true,
        riseOnHover: true
      });
      m.bindPopup(popupHTML(p), { maxWidth: 262, minWidth: 238, closeButton: true, autoPanPadding: [22, 22] });
      if (m.bindTooltip) {
        m.bindTooltip(name, { direction: 'top', offset: [0, -16], className: 'map-tip', opacity: 1 });
      }
      m.addTo(markerLayer);
      pts.push([p.lat, p.lng]);
    });
    if (fit !== false && pts.length) {
      var b = window.L.latLngBounds(pts);
      map.fitBounds(b, { padding: [30, 30], maxZoom: 12 });
    }
    markAddedPins();
  }

  function markAddedPins() {
    var list = buildEntries();
    var ids = {};
    list.forEach(function (e) { if (e.place) ids[e.place.id] = 1; });
    document.querySelectorAll('[data-add-place]').forEach(function (btn) {
      var on = !!ids[btn.getAttribute('data-add-place')];
      btn.classList.toggle('is-in', on);
      /* ポップアップ内のボタンだけ文言を変える（一覧のチップは場所名を残す） */
      if (btn.classList.contains('mini-btn')) btn.textContent = on ? T.added : T.add;
    });
  }

  function mapFallback(el) {
    var html = '<div class="map-fallback"><p class="map-fallback-note">' + esc(T.mapFail) + '</p><ul>' +
      PLACES.map(function (p) {
        return '<li><span class="mf-ico" aria-hidden="true">' + p.emoji + '</span>' +
          '<a href="' + esc(p.jump) + '"><b>' + esc(pname(p)) + '</b><span>' + esc(parea(p)) + '</span></a>' +
          '<a class="mf-map" href="' + dirTo(p) + '" target="_blank" rel="noopener">' + esc(T.maps) + '</a></li>';
      }).join('') + '</ul></div>';
    el.innerHTML = html;
    el.classList.add('is-fallback');
  }

  function initMap() {
    var el = $id('busan-map');
    if (!el || mapTried) return;
    mapTried = true;
    if (!window.L) { mapFallback(el); return; }
    try {
      map = window.L.map(el, {
        scrollWheelZoom: false,
        zoomControl: true,
        attributionControl: true,
        worldCopyJump: false
      }).setView([35.14, 129.09], 11);
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      }).addTo(map);
      markerLayer = window.L.layerGroup().addTo(map);
      drawMarkers(true);
      /* ページのスクロールを奪わないよう、ホイール拡大はあえて有効にしません。
         拡大は +/- ボタン、ダブルタップ、ピンチで行えます。 */
    } catch (e) {
      map = null;
      mapFallback(el);
      return;
    }
    if (window.ResizeObserver) {
      try {
        new window.ResizeObserver(function () {
          if (map) map.invalidateSize();
        }).observe(el);
      } catch (e) { /* 古いブラウザは無視 */ }
    }
  }

  function fitPlaces(places) {
    if (!map || !places.length || !window.L) return;
    var bounds = window.L.latLngBounds(places.map(function (p) { return [p.lat, p.lng]; }));
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
  }

  function setMapCat(cat) {
    mapCat = cat;
    document.querySelectorAll('[data-mcat]').forEach(function (b) {
      var on = b.getAttribute('data-mcat') === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    drawMarkers(true);
  }

  /* ---------- クイックコース描画 ---------- */
  var currentCourse = '2h';

  function renderCourse(id) {
    var c = courseById(id) || COURSES[0];
    currentCourse = c.id;
    var host = $id('course-panel');
    document.querySelectorAll('[data-course]').forEach(function (b) {
      var on = b.getAttribute('data-course') === c.id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (!host) return;
    var places = c.steps.map(function (s) { return placeById[s.p]; }).filter(Boolean);
    var dir = dirLink(places);
    host.innerHTML =
      '<div class="course-top">' +
      '<div class="course-title-wrap">' +
      '<p class="course-eyebrow">QUICK COURSE</p>' +
      '<h3>' + esc(tx(c.title)) + '</h3>' +
      '</div>' +
      '<span class="course-meta">' + esc(tx(c.meta)) + '</span>' +
      '</div>' +
      '<p class="course-lead">' + esc(tx(c.lead)) + '</p>' +
      '<ol class="course-steps">' +
      c.steps.map(function (s) {
        var p = placeById[s.p] || {};
        return '<li class="course-step">' +
          '<span class="cs-time">' + esc(tx(s.time)) + '</span>' +
          '<span class="cs-dot" aria-hidden="true">' + (p.emoji || '•') + '</span>' +
          '<div class="cs-body">' +
          '<b class="cs-name">' + esc(pname(p)) + '</b>' +
          '<span class="cs-area">' + esc(parea(p)) + '</span>' +
          '<span class="cs-note">' + esc(tx(s.note)) + '</span>' +
          '</div>' +
          (p.jump ? '<a class="cs-link" href="' + esc(p.jump) + '">' + esc(tx(p.jumpLab)) + '</a>' : '') +
          '</li>';
      }).join('') +
      '</ol>' +
      '<div class="course-actions">' +
      '<button class="btn small primary" type="button" data-course-map="' + esc(c.id) + '">🗺️ ' + esc(T.courseMap) + '</button>' +
      (dir ? '<a class="btn small ghost" href="' + esc(dir) + '" target="_blank" rel="noopener">' + esc(T.courseDir) + '</a>' : '') +
      '<button class="btn small ghost" type="button" data-course-add="' + esc(c.id) + '">' + esc(T.courseAdd) + '</button>' +
      '</div>';
  }

  /* ---------- マイコース ---------- */
  var K_ADD = 'busan_route_add_v1';
  var K_ORDER = 'busan_route_order_v1';
  var K_HIDE = 'busan_route_hide_v1';
  var localAdds = [];
  var routeOrder = [];
  var routeHidden = [];
  var savedRows = [];

  function readJSON(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || 'null');
      return Array.isArray(v) ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* 保存できなくても表示は続ける */ }
  }

  function placeFromTitle(title) {
    var t = String(title || '');
    for (var i = 0; i < PLACES.length; i += 1) {
      var keys = PLACES[i].keys || [];
      for (var j = 0; j < keys.length; j += 1) {
        if (keys[j] && t.indexOf(keys[j]) >= 0) return PLACES[i];
      }
    }
    return null;
  }

  function buildEntries() {
    var out = [];
    var seen = {};
    savedRows.forEach(function (row) {
      var p = placeFromTitle(row.title);
      var key = p ? 'p:' + p.id : 's:' + (row.item_key || row.title);
      if (hiddenHas(key)) return;
      if (seen[key]) return;
      seen[key] = 1;
      out.push({ key: key, place: p, title: row.title || '', memo: row.memo || '', url: row.url || '', saved: true });
    });
    localAdds.forEach(function (pid) {
      var p = placeById[pid];
      if (!p) return;
      var key = 'p:' + pid;
      if (hiddenHas(key)) return;
      if (seen[key]) return;
      seen[key] = 1;
      out.push({ key: key, place: p, title: pname(p), memo: '', url: '', saved: false });
    });
    var pos = {};
    routeOrder.forEach(function (k, i) { pos[k] = i; });
    out.sort(function (a, b) {
      var ia = Object.prototype.hasOwnProperty.call(pos, a.key) ? pos[a.key] : 9999;
      var ib = Object.prototype.hasOwnProperty.call(pos, b.key) ? pos[b.key] : 9999;
      return ia - ib;
    });
    return out;
  }

  function hiddenHas(key) { return routeHidden.indexOf(key) >= 0; }

  function renderRoute() {
    var list = buildEntries();
    var host = $id('route-list');
    var empty = $id('route-empty');
    var count = $id('route-count');

    if (count) count.textContent = T.routeCount(list.length);
    if (empty) empty.hidden = list.length > 0;

    if (host) {
      host.innerHTML = list.map(function (e, i) {
        var nm = e.place ? pname(e.place) : e.title;
        var areaTxt = e.place ? parea(e.place) : T.noPlace;
        return '<li class="route-item" data-key="' + esc(e.key) + '">' +
          '<span class="route-no" aria-hidden="true">' + (i + 1) + '</span>' +
          '<div class="route-body">' +
          '<b>' + esc(nm) + '</b>' +
          '<span class="route-area">' + esc(areaTxt) + '</span>' +
          (e.memo ? '<span class="route-memo">' + esc(e.memo) + '</span>' : '') +
          (e.place
            ? '<a class="route-map" href="https://maps.google.com/?q=' + e.place.lat + ',' + e.place.lng + '" target="_blank" rel="noopener">Google Maps</a>'
            : (e.url ? '<a class="route-map" href="' + esc(e.url) + '">' + esc(T.savedPage) + '</a>' : '')) +
          '</div>' +
          '<div class="route-ctl">' +
          '<button type="button" data-move="up" aria-label="' + esc(T.up) + '" title="' + esc(T.up) + '">↑</button>' +
          '<button type="button" data-move="down" aria-label="' + esc(T.down) + '" title="' + esc(T.down) + '">↓</button>' +
          '<button type="button" data-remove="1" aria-label="' + esc(T.remove) + '" title="' + esc(T.remove) + '">✕</button>' +
          '</div>' +
          '</li>';
      }).join('');
    }

    var dir = $id('route-dir');
    var link = dirLink(list.map(function (e) { return e.place; }).filter(Boolean));
    if (dir) {
      if (link) {
        dir.setAttribute('href', link);
        dir.classList.remove('is-off');
      } else {
        dir.setAttribute('href', '#explorer');
        dir.classList.add('is-off');
      }
    }
    ['route-copy', 'route-share'].forEach(function (id) {
      var b = $id(id);
      if (b) b.disabled = list.length === 0;
    });
    markAddedPins();
  }

  function addPlace(pid, silent) {
    var p = placeById[pid];
    if (!p) return;
    var key = 'p:' + pid;
    var i = routeHidden.indexOf(key);
    if (i >= 0) routeHidden.splice(i, 1);
    if (localAdds.indexOf(pid) < 0) localAdds.push(pid);
    writeJSON(K_ADD, localAdds);
    writeJSON(K_HIDE, routeHidden);
    renderRoute();
    if (!silent) toast(T.toastAdd);
  }

  function removeEntry(key) {
    var list = buildEntries();
    if (!list.length) return;
    if (routeHidden.indexOf(key) < 0) routeHidden.push(key);
    var idx = localAdds.indexOf(String(key).replace(/^p:/, ''));
    if (idx >= 0) localAdds.splice(idx, 1);
    writeJSON(K_HIDE, routeHidden);
    writeJSON(K_ADD, localAdds);
    renderRoute();
    toast(T.toastRemove);
  }

  function moveEntry(key, dir) {
    var list = buildEntries();
    var i = -1;
    for (var n = 0; n < list.length; n += 1) if (list[n].key === key) { i = n; break; }
    if (i < 0) return;
    var j = i + dir;
    if (j < 0 || j >= list.length) return;
    var tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
    routeOrder = list.map(function (e) { return e.key; });
    writeJSON(K_ORDER, routeOrder);
    renderRoute();
    var row = document.querySelector('.route-item[data-key="' + key.replace(/"/g, '\\"') + '"]');
    if (row && row.querySelector('[data-move="' + (dir < 0 ? 'up' : 'down') + '"]')) {
      /* 押したボタンにフォーカスを戻して、続けて並べ替えられるようにする */
      var btn = row.querySelector('[data-move="' + (dir < 0 ? 'up' : 'down') + '"]');
      try { btn.focus({ preventScroll: true }); } catch (e) { btn.focus(); }
    }
  }

  function routeText(list) {
    var lines = [T.routeTitle];
    list.forEach(function (e, i) {
      var nm = e.place ? pname(e.place) : e.title;
      var areaTxt = e.place ? '（' + parea(e.place) + '）' : '';
      lines.push((i + 1) + '. ' + nm + areaTxt + (e.memo ? ' — ' + e.memo : ''));
      if (e.place) lines.push('   https://maps.google.com/?q=' + e.place.lat + ',' + e.place.lng);
    });
    var dir = dirLink(list.map(function (e) { return e.place; }).filter(Boolean));
    if (dir) lines.push('', T.routeDirLabel + ': ' + dir);
    lines.push('', T.routeCredit + '  ' + (T.siteUrl || 'https://samsam09658-byte.github.io/busan-guide/'));
    return lines.join('\n');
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
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function say(msg) {
    var el = $id('route-msg');
    if (!el) return;
    el.textContent = msg || '';
  }

  /* ---------- イベント ---------- */
  function bind() {
    /* 地図のカテゴリ */
    document.querySelectorAll('[data-mcat]').forEach(function (b) {
      b.addEventListener('click', function () { setMapCat(b.getAttribute('data-mcat')); });
    });

    /* クイックコースのチップ */
    document.querySelectorAll('[data-course]').forEach(function (b) {
      b.addEventListener('click', function () { renderCourse(b.getAttribute('data-course')); });
    });

    /* コース内のボタン／地図の「＋コース」／おすすめチップ（委譲） */
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || typeof t.closest !== 'function') return;

      var addBtn = t.closest('[data-add-place]');
      if (addBtn) {
        ev.preventDefault();
        var pid = addBtn.getAttribute('data-add-place');
        addPlace(pid, false);
        return;
      }

      var mapBtn = t.closest('[data-course-map]');
      if (mapBtn) {
        var c = courseById(mapBtn.getAttribute('data-course-map'));
        if (!c) return;
        var places = c.steps.map(function (s) { return placeById[s.p]; }).filter(Boolean);
        setMapCat('all');
        fitPlaces(places);
        var target = $id('explorer');
        if (target && target.scrollIntoView) {
          try { target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); }
          catch (e) { target.scrollIntoView(); }
          if (map) setTimeout(function () { map.invalidateSize(); fitPlaces(places); }, 420);
        }
        return;
      }

      var addCourse = t.closest('[data-course-add]');
      if (addCourse) {
        var cc = courseById(addCourse.getAttribute('data-course-add'));
        if (!cc) return;
        cc.steps.forEach(function (s) { if (placeById[s.p]) addPlace(s.p, true); });
        toast(T.toastCourse);
        return;
      }

      var moveBtn = t.closest('[data-move]');
      if (moveBtn) {
        var row = moveBtn.closest('.route-item');
        if (!row) return;
        moveEntry(row.getAttribute('data-key'), moveBtn.getAttribute('data-move') === 'up' ? -1 : 1);
        return;
      }

      var rmBtn = t.closest('[data-remove]');
      if (rmBtn) {
        var r = rmBtn.closest('.route-item');
        if (!r) return;
        removeEntry(r.getAttribute('data-key'));
        return;
      }
    });

    /* コピー / 共有 */
    var copyBtn = $id('route-copy');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var list = buildEntries();
        if (!list.length) return;
        copyText(routeText(list)).then(function (ok) {
          say(ok ? T.copyOk : T.copyNg);
          toast(ok ? T.copyOk : T.copyNg);
        });
      });
    }

    var shareBtn = $id('route-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var list = buildEntries();
        if (!list.length) return;
        var payload = { title: T.shareTitle, text: routeText(list) };
        if (navigator.share) {
          navigator.share(payload).catch(function (e) {
            if (e && e.name === 'AbortError') return;
            copyText(payload.text).then(function (ok) {
              say(ok ? T.copyOk : T.shareFail);
            });
          });
          return;
        }
        copyText(payload.text).then(function (ok) {
          say(ok ? T.copyOk : T.shareFail);
          toast(ok ? T.copyOk : T.shareFail);
        });
      });
    }

    /* タブ切替や検索で地図が再表示されたときにサイズを測り直す */
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || typeof t.closest !== 'function') return;
      if (t.closest('.tab[data-filter]')) {
        setTimeout(function () { if (map) map.invalidateSize(); }, 90);
      }
    });
    window.addEventListener('resize', function () {
      if (map) map.invalidateSize();
    });

    /* 保存箱（saved.js）の内容を受け取る */
    document.addEventListener('sb:items', function (ev) {
      var d = (ev && ev.detail) || {};
      savedRows = Array.isArray(d.items) ? d.items : [];
      renderRoute();
    });
  }

  /* ---------- 起動 ---------- */
  function boot() {
    var pre = window.__SB_SAVED;
    if (pre && Array.isArray(pre.items)) savedRows = pre.items;
    localAdds = readJSON(K_ADD, []).filter(function (id) { return !!placeById[id]; });
    routeOrder = readJSON(K_ORDER, []);
    routeHidden = readJSON(K_HIDE, []);
    bind();
    initMap();
    renderCourse(currentCourse);
    renderRoute();
    /* saved.js が先に読まれている場合に備えて、少し後にもう一度読む */
    setTimeout(renderRoute, 2600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
