// 예그린교회 앱 시안: 화면 전환(#/주소), 데이터는 이 기기(localStorage)에만 저장.
// 서버를 붙일 때는 load/save와 notify(발송)만 바꾸면 됨.
(function () {
  var KEY = 'yegreen-app-v1';
  var MEDIA = (window.MEDIA && window.MEDIA.lists) || {};
  var BULLETINS = window.BULLETINS || [];
  var DATA_ROOT = 'https://elenglish123-ux.github.io/yegreen-site/';
  var KINDS = [['sunday', '주일설교'], ['dawn', '새벽예배'], ['reading', '성경통독'], ['study', '성경공부'], ['friday', '금요철야']];   // 금요철야 = 유튜브 「금요성령집회」 (나연 2026-12-10)
  var CATS = { grace: '설교 은혜', thanks: '감사', pray: '기도제목', group: '목장 이야기', word: '📖 말씀 묵상', qt: '✍️ 필사', gpray: '🙏 목장 기도제목', qa: '📝 나눔 질문' };
  // 목사님 결정(2026-11-18): 등록 교인만, 가입 승인은 교역자
  var APPROVER = '교역자';   // 이름 대신 「교역자」 (나연 2026-12-05)
  var SENTENCE = '죄에서 멀어져 자유케 되는 교회';
  // 감사 챌린지는 기간 동안만 열림 — 새 챌린지는 여기에 한 줄 추가
  // 선교 소식 (앱에서만, 나라 이름만 — 선교사 이름은 안전 때문에 쓰지 않음)
  // 선교지 국기 (나연 2026-11-26: 지구 모양 대신 나라 국기)
  // 이모티콘 국기는 윈도 컴퓨터에서 글자로 보여서 국기 그림(flagcdn.com, 무료)을 씀
  var FLAGS = { '인도': 'in', '필리핀': 'ph', '파푸아뉴기니': 'pg', '파퓨아뉴기니': 'pg', '일본': 'jp', '북한': 'kp' };
  function flagOf(name) { var c = FLAGS[String(name).trim()]; return c ? '<img class="flag" src="https://flagcdn.com/w40/' + c + '.png" alt="' + esc(name) + ' 국기" loading="lazy">' : '<span class="flag-ic">' + (/선교회/.test(name) ? '🕊️' : '🌏') + '</span>'; }
  var MISSIONS = [
    ['인도', '선교사 후원'], ['필리핀', '선교사 후원'], ['파푸아뉴기니', '선교사 후원'], ['일본', '선교사 후원'],
    ['북한', '한국성결교회와 협력'], ['오픈도어선교회', '박해받는 교회 후원'],
  ];
  var SCOPES = { pastor: '목사님께만', group: '우리 목장', all: '교회 전체', me: '나만 보기', qt: '큐티 모임', sg: '소모임' };
  var ALERT_KINDS = [['notice', '교회 공지'], ['event', '예배·행사 안내'], ['sermon', '새 설교'], ['talk', '나눔 댓글 · 새 기도제목'], ['group', '목장 공지 · 모임']];
  var COLORS = ['#7ab648', '#2b86c5', '#c9a45c', '#d9776a', '#8a6fc4', '#3f9e8f'];

  // ---------- 저장 ----------
  function sample() {
    return {
      firstRun: true,
      big: false,
      me: null,          // { name, group, approved }
      admin: false,
      alerts: { notice: true, event: true, sermon: false, talk: true, group: true, diary: false, quiet: true },
      notifs: [
        { id: 'n1', kind: 'notice', title: '감사주간이 시작됐어요', body: '11월 9일부터 21일까지, 나눔 › 기도의 감사 기도로 함께해요.', url: '#/talk/prayer?p=vow&c=thanks', at: '11월 9일', read: false },
      ],
      posts: [
        { id: 'p0', notice: true, cat: 'thanks', scope: 'all', author: '교회 공지', text: '11월 9일부터 21일까지 감사주간이에요. 나눔 › 기도 「감사 기도」에 오늘의 감사를 적고 나눠 주세요.', at: '공지', count: 0, reacted: false, comments: [] },
        { id: 'p1', cat: 'pray', scope: 'all', author: '이소망', text: '이번 주 수술을 앞둔 어머니를 위해 함께 기도해 주세요.', at: '어제', count: 12, reacted: false, comments: [{ author: '박은혜', text: '어머님 위해 기도할게요 🙏' }] },
        { id: 'p2', cat: 'thanks', scope: 'all', author: '최믿음', text: '오랜만에 온 가족이 함께 예배드릴 수 있어서 감사했어요.', at: '2일 전', count: 9, reacted: false, comments: [] },
        { id: 'g1', cat: 'pray', scope: 'group', group: null, author: '정하늘', text: '다음 주 면접이 있어요. 준비한 만큼 잘 말할 수 있도록 기도 부탁드려요.', at: '어제', count: 6, reacted: false, comments: [] },
        { id: 'g2', cat: 'group', scope: 'group', group: null, author: '강온유', text: '지난 모임 때 나눈 말씀이 한 주 내내 힘이 됐어요.', at: '3일 전', count: 5, reacted: false, comments: [] },
      ],
      meeting: { text: '이번 주 금요일 저녁 7:30 · 목장 모임', going: null },
      diary: {},
      newcomer: null,
      sent: [],
    };
  }
  // 시안용 예시 목장 10개 (2026-11-25) — 이름·목자·모임·식구가 모두 다름. 사람 이름은 지어낸 예시
  var DEMO_GROUPS = [
    { name: '기쁨목장', leader: '김은혜', meet: '금요일 저녁 7:30 · 김은혜 집사님 댁', members: ['박하늘', '이소망', '최다윗', '정유진', '한믿음', '오세린', '윤찬양'] },
    { name: '소망목장', leader: '박한결', meet: '토요일 오전 10:00 · 교회 카페', members: ['서지안', '임도윤', '강나래', '조은별', '신하람', '문예준'] },
    { name: '사랑목장', leader: '이다정', meet: '주일 오후 1:30 · 교회 소그룹실', members: ['홍새벽', '배온유', '노하은', '남기쁨', '유시온', '권다온', '황주아', '송바름'] },
    { name: '은혜목장', leader: '최선한', meet: '목요일 저녁 8:00 · 줌(온라인)', members: ['안요셉', '구아름', '민서하', '양예린', '장루아'] },
    { name: '믿음목장', leader: '정바울', meet: '금요일 저녁 8:00 · 정바울 집사님 댁', members: ['고은찬', '하지율', '변세움', '어다엘', '진소율', '탁이안', '표하린'] },
    { name: '감사목장', leader: '윤미소', meet: '수요일 오전 11:00 · 교회 카페 (주부 모임)', members: ['우채원', '곽서윤', '편하나', '봉예서', '석지아', '천수아'] },
    { name: '평강목장', leader: '한지혜', meet: '토요일 저녁 6:00 · 함께 식사하며', members: ['길도현', '나윤호', '도한별', '라온유', '모세빈', '보람찬', '소예담', '오늘봄', '주하늘'] },
    { name: '온유목장', leader: '오정민', meet: '주일 오후 2:00 · 교회 2층', members: ['채온새', '추하람', '피예안', '하늘빛'] },
    { name: '빛과소금목장', leader: '서빛나', meet: '금요일 저녁 7:00 · 서빛나 집사님 댁', members: ['감주원', '경시우', '공하율', '단지후', '동새롬'] },
    { name: '청년목장', leader: '강하준', meet: '토요일 오후 4:00 · 교회 청년실', members: ['류민준', '마서진', '반지호', '선예찬', '설하윤', '성태오', '시은우', '엄채아', '여도하', '옥지민', '왕소담'] },
  ];
  function demoGroup(name) { return DEMO_GROUPS.filter(function (g) { return g.name === name; })[0] || null; }
  // 서버 연결(cloud.js): 켜져 있으면 공유 데이터(글·교인·알림…)는 서버에서 오고, 이 기기엔 개인 설정만 남음
  var YG = window.YG || { on: false };
  var CLOUD = !!YG.on;
  var S;
  // 「나만 보기」 글과 신앙 기록은 계정마다 따로 저장 (2026-12-17): 칸 이름 뒤에 ~내uid 가 붙음. 큰 글씨·첫 안내만 휴대폰 공통
  var DKEY = 'yegreen-device-v1', ACCT = '', ASKOLD = false;
  var PRIV = ['yegreen-prayer-v1', 'yegreen-word-v1', 'yegreen-qt-v1', 'yegreen-grace-v1'];   // 기도·묵상·필사·설교 은혜
  var KEEP = ['alerts', 'diary', 'readDone', 'notifRead', 'vowDone', 'thanksDays', 'routine', 'sermonDone', 'vowMin', 'serveRemind', 'gpRemind', 'clearVerse', 'customRoutines', 'customDone', 'rDone', 'notes', 'mPray', 'readMode', 'satNudge', 'qaWrite', 'qaOpen', 'oldNo', 'boardRead'];
  function getJ(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function pkey(base) { return CLOUD ? base + '~' + (ACCT || 'none') : base; }
  function privGet(base) { return CLOUD && !ACCT ? [] : getJ(pkey(base)) || []; }
  function privSet(base, list) { if (CLOUD && !ACCT) return false; try { localStorage.setItem(pkey(base), JSON.stringify(list)); return true; } catch (e) { return false; } }
  function fresh() { return { alerts: sample().alerts, diary: {}, notifRead: {} }; }
  if (CLOUD) {
    var dev = getJ(DKEY) || getJ(KEY + '-cloud') || {};
    S = Object.assign({ firstRun: dev.firstRun !== false, big: !!dev.big, admin: false, notifs: [], posts: [], meeting: { text: '', going: null }, sent: [] }, fresh());
  } else S = getJ(KEY) || sample();
  if (CLOUD) { S.me = null; S.cloudReady = false; }
  function save() {
    try {
      if (!CLOUD) return localStorage.setItem(KEY, JSON.stringify(S));
      // 서버 모드: 이 기기에는 개인 것만, 계정마다 따로 저장 (공유 데이터는 서버가 매번 다시 채움)
      localStorage.setItem(DKEY, JSON.stringify({ firstRun: S.firstRun, big: S.big }));
      if (!ACCT) return;
      var keep = {}; KEEP.forEach(function (k) { keep[k] = S[k]; });
      localStorage.setItem(pkey(KEY), JSON.stringify(keep));
    } catch (e) {}
  }
  // 예전 방식(계정 구분 없음)으로 남은 글: 로그인해 있던 분 것이면 그 계정으로 옮기고, 새로 로그인한 분께는 먼저 물어봄
  function oldCount() { return PRIV.reduce(function (n, b) { return n + (getJ(b) || []).length; }, 0) + Object.keys((getJ(KEY + '-cloud') || {}).notes || {}).length; }
  function oldAny() { return oldCount() > 0 || !!localStorage.getItem(KEY + '-cloud'); }
  function moveOld() {
    PRIV.forEach(function (b) {
      var raw = localStorage.getItem(b), old = getJ(b); if (!raw) return;
      if (!old || !old.length) { localStorage.removeItem(b); return; }
      var all = privGet(b).concat(old);
      localStorage.removeItem(b);                                  // 사진 필사가 크면 두 벌을 둘 자리가 없어서 먼저 비움
      if (!privSet(b, all)) localStorage.setItem(b, raw);          // 안 되면 그대로 되돌려 놓음 (글을 잃지 않게)
    });
    var o = getJ(KEY + '-cloud');
    if (o) {
      KEEP.forEach(function (k) {
        if (o[k] == null) return;
        var m = S[k];
        S[k] = m && typeof m === 'object' && !Array.isArray(m) && typeof o[k] === 'object' ? Object.assign({}, o[k], k === 'alerts' ? {} : m) : m == null || k === 'alerts' ? o[k] : m;
      });
      save();
      if (localStorage.getItem(pkey(KEY))) localStorage.removeItem(KEY + '-cloud');
    }
  }
  function useAccount(uid, justLoggedIn) {   // cloud.js 가 로그인·로그아웃 때 부름
    uid = uid || '';
    if (uid === ACCT) return;
    ACCT = uid; ASKOLD = false;
    KEEP.forEach(function (k) { delete S[k]; });
    Object.assign(S, fresh(), uid ? getJ(pkey(KEY)) || {} : {});
    if (!uid || !oldAny()) return;
    if (!justLoggedIn || !oldCount()) { if (!justLoggedIn) moveOld(); }
    else ASKOLD = !S.oldNo;
  }
  function privCounts() {
    return [['기도', privGet(PRIV[0]).length], ['말씀 묵상', privGet(PRIV[1]).length], ['필사', privGet(PRIV[2]).length], ['설교 은혜', privGet(PRIV[3]).length], ['설교 메모', Object.keys(S.notes || {}).length]].filter(function (x) { return x[1]; });
  }
  function dropAccount(uid) { PRIV.concat(KEY).forEach(function (b) { localStorage.removeItem(CLOUD ? b + '~' + uid : b); }); }

  // 서버에 쓰기: 실패하면 알려 주기 (성공하면 서버 변화가 화면을 다시 그림)
  function put(promise, okText) {
    return Promise.resolve(promise).then(function () { if (okText) toast(okText); }, function (e) { console.warn(e); toast('저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); });
  }

  // ---------- 도구 ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel) { return document.querySelector(sel); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function md(s) { var p = s.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일'; }
  var WEEK = '일월화수목금토';
  function thumb(id) { return 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; }
  function color(name) { var h = 0; for (var i = 0; i < name.length; i++) h += name.charCodeAt(i); return COLORS[h % COLORS.length]; }
  function av(name, size) { return '<span class="av" style="background:' + color(name) + (size ? ';width:' + size + 'px;height:' + size + 'px' : '') + '">' + esc(name.replace(/^예시\s*/, '').charAt(0) || '?') + '</span>'; }
  function nowLabel() { var d = new Date(); return (d.getHours() < 12 ? '오전 ' : '오후 ') + ((d.getHours() + 11) % 12 + 1) + ':' + pad(d.getMinutes()); }

  var ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
    news: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    talk: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>',
    more: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    help: '<path d="M4 5.500h16v11.500H11l-4.500 3.500V17H4z"/><path d="M10 9.300a2.050 2.050 0 1 1 2.900 1.900c-.6.300-.9.600-.9 1.200"/><path d="M12 14.500v.01"/>',
    find: '<circle cx="10" cy="8" r="3.6"/><path d="M3.5 19c.6-3.6 3.1-5.500 6.5-5.5 1 0 1.900.15 2.7.5"/><circle cx="16.5" cy="16.5" r="2.9"/><path d="m18.7 18.7 2.3 2.3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    dots: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  };
  function svg(k, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.9) + '" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>'; }

  function toast(text) {
    var old = $('.toast'); if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text;
    document.body.append(t);
    setTimeout(function () { t.remove(); }, 3200);
  }

  // 알림 한 건 받기: 알림함에 넣고, 휴대폰 알림(허용 시) 또는 화면 위 배너로 보여 줌
  function receive(msg) {
    if (msg.kind && S.alerts[msg.kind] === false) return false;
    S.notifs.unshift({ id: 'n' + Date.now(), kind: msg.kind, title: msg.title, body: msg.body, url: msg.url, at: '방금', read: false });
    save();
    showPush(msg);
    return true;
  }
  // 휴대폰 알림(허용 시) 또는 화면 위 배너
  function showPush(msg) {
    var shown = false;
    if (!localStorage.getItem('yg-push') && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker && navigator.serviceWorker.controller) {   // 서버 휴대폰 알림을 받는 기기면 앱 안에서는 배너만 (겹치지 않게)
      navigator.serviceWorker.ready.then(function (r) { r.showNotification(msg.title, { body: msg.body, icon: 'icon-192.png', data: { url: msg.url } }); });
      shown = true;
    }
    if (!shown) {
      var old = $('body > .push'); if (old) old.remove();
      var b = document.createElement('button');
      b.className = 'push';
      b.innerHTML = '<img src="icon-192.png" alt=""><div style="flex:1"><div class="app"><span>예그린교회</span><span>지금</span></div><b>' + esc(msg.title) + '</b><p>' + esc(msg.body) + '</p></div>';
      b.onclick = function () { b.remove(); location.hash = msg.url || '#/'; };
      document.body.append(b);
      setTimeout(function () { b.remove(); }, 6000);
    }
    renderTop();
  }
  // ---------- 앱을 닫아도 오는 휴대폰 알림 (웹 푸시, 나연 2026-12-10) ----------
  var PUSH_KEY = 'BG_sON5b7J4Hd_A03rajndnnIxzyOIKWHaqCCeDR7eiRYvZtg1yYI938MvrcNO6AUKIcRLs4OPypiJtKXgx3gfw';   // 공개 열쇠 (비밀 열쇠는 서버에만)
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isStandalone() { return window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches); }
  function pushReady() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext; }
  function b64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var r = atob(s), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  var pushDone = false, pushInfo = '';   // pushInfo: 이 기기 등록 상태 (알림 화면에 보임, 2026-12-10)
  function pushSubscribe(force) {   // 허락된 휴대폰이면 구독을 서버에 저장 (앱 열 때마다 한 번)
    if (force) { pushDone = false; localStorage.removeItem('yg-push'); }
    if (pushDone) return;
    var why = !CLOUD ? '시안 화면' : !YG.savePush ? '앱이 예전 버전' : !S.me || !S.me.approved ? '승인 전' : !pushReady() ? '이 브라우저는 지원 안 함' : Notification.permission !== 'granted' ? '알림 허용 안 됨' : '';
    if (why) { pushInfo = '등록 안 됨: ' + why; return; }
    pushDone = true; pushInfo = '등록하는 중…';
    navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(PUSH_KEY) }); });
    }).then(function (s) {
      var j = s.toJSON(), mark = (YG.myUid && YG.myUid()) + '|' + j.endpoint + '|' + dayKey(new Date());
      if (localStorage.getItem('yg-push') === mark) { pushInfo = '등록됨'; return; }   // 이미 저장한 기기
      return YG.savePush(j).then(function () { localStorage.setItem('yg-push', mark); pushInfo = '등록됨'; if (force) toast('이 휴대폰을 알림 받는 기기로 등록했어요.'); });
    }).catch(function (e) { pushDone = false; pushInfo = '등록하지 못했어요. 잠시 뒤 다시 눌러 주세요'; if (force) toast(pushInfo); console.warn('[알림]', e); });
  }
  function askPermission() {
    if (isIOS() && !isStandalone()) { toast('아이폰은 사파리 ⋯ → 공유 → 아래로 내려 「홈 화면에 추가」로 앱을 깐 뒤, 홈 화면 앱에서 켤 수 있어요.'); return; }
    if (!('Notification' in window) || !window.isSecureContext) { toast('이 화면에서는 휴대폰 알림을 켤 수 없어요. 앱 주소가 생기면 켤 수 있어요.'); return; }
    if (Notification.permission === 'denied') { toast('휴대폰에서 알림을 차단해 두셨어요. 알림 탭의 안내대로 설정에서 켜 주세요.'); if (!/^#\/alerts/.test(location.hash)) location.hash = '#/alerts'; return; }
    Notification.requestPermission().then(function (r) {
      toast(r === 'granted' ? '휴대폰 알림을 켰어요.' : '휴대폰 알림이 꺼져 있어요. 앱 안 알림함으로는 받을 수 있어요.');
      if (r === 'granted') { pushDone = false; pushSubscribe(); }
      if ($('#view') && /^#\/alerts|^#?\/?$/.test(location.hash)) route();
    });
  }

  // 오늘 함께 읽은 사람 수 (시안: 날짜로 정한 예시 숫자 + 나) — 서버 연결 후 실제 수로 바뀜
  function readCount(done) {
    if (CLOUD) return (S.reads && S.reads[dayKey(new Date())]) || 0;
    return seedCount(dayKey(new Date())) + (done ? 1 : 0);
  }
  // 최근 7일 함께 읽은 사람 수 막대그래프 (이름 없이 숫자만, 나연 2026-11-26)
  function dayReaders(k) { return CLOUD ? ((S.reads && S.reads[k]) || 0) : seedCount(k) + (S.readDone && S.readDone[k] ? 1 : 0); }
  function readBars(h) {   // h: 막대 최대 높이(px), 작게 넣을 때 36
    var now = new Date(), days = [];
    for (var i = 6; i >= 0; i--) { var d = new Date(now); d.setDate(d.getDate() - i); days.push({ d: d, k: dayKey(d), n: dayReaders(dayKey(d)) }); }
    var max = Math.max.apply(null, days.map(function (x) { return x.n; }).concat([1])), sum = days.reduce(function (a, x) { return a + x.n; }, 0);
    return '<div class="rbars"><div class="rb-h"><b>최근 7일</b><span>하루 평균 ' + Math.round(sum / 7) + '명</span></div><div class="rb-row">' + days.map(function (x, i) {
      return '<div class="rb' + (i === 6 ? ' today' : '') + '"><em>' + x.n + '</em><i style="height:' + Math.max(4, Math.round(x.n / max * (h || 64))) + 'px"></i><span>' + (i === 6 ? '오늘' : WEEK[x.d.getDay()]) + '</span></div>';
    }).join('') + '</div></div>';
  }
  function seedCount(k) {
    if (CLOUD) return (S.reads && S.reads[k]) || 0;
    var n = Math.floor(new Date(k + 'T00:00:00') / 864e5);
    return 24 + (n * 7919) % 13 - (new Date(k + 'T00:00:00').getDay() === 0 ? 6 : 0);
  }



  // ---------- 화면 위·아래 ----------
  var TABS = [['home', '홈', '#/'], ['play', '말씀', '#/sermons'], ['news', '소식', '#/news'], ['talk', '나눔', '#/talk'], ['more', '더보기', '#/more']];
  var current = { tab: 0, top: null };
  function renderTabs(tab) {
    var nav = $('#tabs');
    nav.hidden = tab < 0;
    $('#app').classList.toggle('no-tabs', tab < 0);
    nav.innerHTML = TABS.map(function (t, i) { return '<a href="' + t[2] + '"' + (i === tab ? ' class="on"' : '') + '>' + svg(t[0], i === tab ? 2.3 : 1.9) + t[1] + '</a>'; }).join('');
  }
  function unread() { return S.notifs.filter(function (n) { return !n.read; }).length; }
  function bellBtn() { var n = unread(); return '<a class="icon-btn" href="#/alerts" aria-label="알림">' + svg('bell', 2) + (n ? '<span class="badge">' + n + '</span>' : '') + '</a>'; }
  // top: { brand } | { title, right } | { back, title?, right, white }
  function renderTop(t) {
    if (t) current.top = t; else t = current.top;
    var el = $('#top');
    el.className = t.white ? 'white' : '';
    var left = t.brand ? '<div class="brand"><img src="logo-mark.svg" alt="">예그린교회 ' + (!CLOUD ? '<span class="demo-chip">시안</span>' : YG.mock ? '<span class="demo-chip">연습 서버</span>' : '') + '</div>'
      : t.back ? '<button class="back" data-back>' + svg('back', 2.4) + esc(t.back) + '</button>'
      : '<div class="top-title">' + esc(t.title) + '</div>';
    el.innerHTML = left + '<div class="icons">' + (t.right || '') + (t.bell ? bellBtn() : '') + '</div>';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-back]')) { if (history.length > 1) history.back(); else location.hash = '#/'; }
  });

  // ---------- 홈 ----------
  // 다가오는 일정을 주보 그대로 (나연 2026-11-26): 주일예배·오후 모임·주중 예배·모임 안내(이번 주 반복) + 소식에 날짜가 있는 행사
  function upcoming() {
    var b = BULLETINS[0];
    if (!b || !(b.weekday || b.meetings || b.worship)) return upcomingOld();
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var DAY = { '주일': 0, '일': 0, '월': 1, '화': 2, '수': 3, '목': 4, '금': 5, '토': 6 };
    var out = [];
    function nextOf(days) {   // 오늘부터 가장 가까운 그 요일
      var best = null;
      days.forEach(function (w) { var d = new Date(now); d.setDate(d.getDate() + (w - d.getDay() + 7) % 7); if (!best || d < best) best = d; });
      return best;
    }
    function daysIn(txt) {   // "화–금 오전 5:30" "수요일 오후 7:30" "주일 오후 2:30"
      var m = String(txt).match(/^\s*(주일|[일월화수목금토])(?:요일)?\s*[–~-]\s*(주일|[일월화수목금토])(?:요일)?/);
      if (m) { var a = DAY[m[1]], z = DAY[m[2]], r = []; for (var i = a; ; i = (i + 1) % 7) { r.push(i); if (i === z) break; } return { days: r, rest: txt.slice(m[0].length).trim(), label: m[1] + '–' + m[2] }; }
      m = String(txt).match(/^\s*(주일|[일월화수목금토])(?:요일)?/);
      return m ? { days: [DAY[m[1]]], rest: txt.slice(m[0].length).trim(), label: '' } : null;
    }
    function weekly(title, when, url) {
      var p = daysIn(when); if (!p) return;
      out.push({ date: dayKey(nextOf(p.days)), title: title, sub: (p.label ? p.label + ' ' : '') + p.rest, url: url, weekly: true });
    }
    var W = b.worship || {};
    // 정규예배(주일·새벽·수요·금요)와 목장 모임은 매주 같아서 뺌 (나연 2026-11-26) — 모임 안내와 특별 행사만
    lines(b.meetings).forEach(function (l) { var m = l.match(/^\[([^\]]+)\]\s*(.*)$/); if (m) weekly(m[1], m[2], '#/news?tab=jubo'); });
    // 소식에 날짜가 적힌 행사 (예: 12월 25일(금) 11시 성탄절 예배)
    var y0 = Number(b.date.slice(0, 4)), m0 = Number(b.date.slice(5, 7));
    (b.news || []).forEach(function (n) {
      var src = lines(n.b).concat([n.t]), hit = null;
      src.some(function (l) { var m = l.match(/(\d{1,2})월\s?(\d{1,2})일(?:\s*\((.)\))?/); if (m) { hit = { m: +m[1], d: +m[2], line: l }; return true; } return false; });
      if (!hit) return;
      var y = hit.m < m0 ? y0 + 1 : y0, dt = new Date(y, hit.m - 1, hit.d);
      out.push({ date: dayKey(dt), title: n.t.replace(/\s*안내$/, ''), sub: hit.line.replace(/^[^:：]{1,6}[:：]\s*/, '').replace(/(\d{1,2})월\s?(\d{1,2})일(\s*\(.\))?\s*/, '').trim() || n.t, url: '#/news?tab=jubo' });
    });
    var today = dayKey(now), week = new Date(now); week.setDate(week.getDate() + 6);
    var until = new Date(now); until.setDate(until.getDate() + 45);
    return out.filter(function (e) { return e.date >= today && (e.weekly ? e.date <= dayKey(week) : e.date <= dayKey(until)); })
      .sort(function (a, c) { return a.date < c.date ? -1 : a.date > c.date ? 1 : mins(a.sub) - mins(c.sub); });
    function mins(s) { var m = String(s).match(/(오전|오후)?\s*(\d{1,2})(?::(\d{2}))?\s*시?/); if (!m) return 9999; var h = +m[2] % 12 + (m[1] === '오후' ? 12 : 0); return h * 60 + (+m[3] || 0); }
  }
  function upcomingOld() {
    var today = dayKey(new Date());
    var list = [
      { date: '2026-11-22', title: '추수감사주일', sub: '감사주간 11.9 ~ 11.21', url: '#/news' },
      { date: '2026-12-25', title: '2차 새생명축제', sub: '오전 11시 · 성탄절 예배', url: '#/news' },
    ];
    var f = new Date(); f.setDate(f.getDate() + ((5 - f.getDay() + 7) % 7));
    list.push({ date: dayKey(f), title: '금요성령집회', sub: '오후 8:30 · 본당', url: '#/worship' });
    var until = new Date(); until.setDate(until.getDate() + 14);   // 2주 안 일정만 (나연 2026-11-26)
    return list.filter(function (e) { return e.date >= today && e.date <= dayKey(until); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 3);
  }
  // ---------- 홈 카드들 (2026-11-26) ----------
  function isStaffMe() { return CLOUD ? !!S.me && (S.me.role === 'pastor' || S.me.role === 'admin') : !!S.admin && (S.adminRole === 'pastor' || S.adminRole === 'admin'); }
  // ---------- 공지 (나연 2026-12-26): 누르면 그 공지 글이 열리고, 지난 공지를 모아 볼 수 있음 ----------
  function noticeAll() {
    var l = CLOUD ? (S.notices || []) : (S.notifs || []).filter(function (n) { return n.kind === 'notice' || n.kind === 'event'; }).map(function (n) { return Object.assign({ ts: Date.now(), by: '', to: 'all' }, n); });
    return l.filter(function (n) { return !/tab=jubo/.test(n.url || ''); });   // 「주보가 올라왔어요」는 지난 주보에서 봄
  }
  // 특별히 정해 둔 화면(주보·설교·목장방·교우 동정)이 있으면 그리로, 아니면 공지 글로
  function noticeUrl(n) { var sv = /^serve_(\d{4}-\d\d-\d\d)_/.exec(n.id || ''); if (sv) return '#/serve/' + sv[1]; return n.id && ['', '#/', '#/news', '#/worship'].indexOf(n.url || '') >= 0 && (n.kind === 'notice' || n.kind === 'event') ? '#/notices/' + n.id : n.url || '#/news'; }
  function noticeUnread() { return noticeAll().filter(function (n) { return !n.read && Date.now() - n.ts < 14 * 864e5; }).length; }
  function noticeBody() {
    var mon = '', l = noticeAll();
    return l.map(function (n) {
      var t = new Date(n.ts), m = t.getFullYear() + '년 ' + (t.getMonth() + 1) + '월', h = m !== mon ? '<div class="sec-title"><b>' + m + '</b></div>' : ''; mon = m;
      return h + '<a class="card nt-item" href="#/notices/' + esc(n.id) + '"><span class="nt-day"><b>' + t.getDate() + '</b><small>' + '일월화수목금토'[t.getDay()] + '요일</small></span><span class="nt-tx"><b>' + (n.read || Date.now() - n.ts > 14 * 864e5 ? '' : '<i></i>') + esc(n.title) + '</b><small>' + esc(n.body) + '</small></span><span class="bd-go">›</span></a>';
    }).join('') || '<p class="empty">아직 올라온 공지가 없어요.</p>';
  }
  // 공지 확인 (2026-12-31): 목사님·간사님만 숫자와 이름, 성도님께는 안내 한 줄
  var ckAt = 0, ckList = null, ckOpen = '';
  document.addEventListener('toggle', function (e) { var id = e.target.dataset && e.target.dataset.ck; if (id) ckOpen = e.target.open ? id : ckOpen === id ? '' : ckOpen; }, true);
  function noticeCheck(n) {
    if (!CLOUD || !YG.noticeCounted || !YG.noticeCounted(n) || !S.me || !S.me.approved) return '';
    if (!isStaffMe()) return '<p class="ck-ps ck-me">🔎 소식을 못 받는 분이 없도록 목사님과 간사님은 공지를 확인하셨는지 볼 수 있어요.</p>';
    if (Date.now() - ckAt > 60000) { ckAt = Date.now(); YG.noticeStats(function (l) { if (l) ckList = l; if (/^#\/notices\/./.test(location.hash)) route(); }); }
    var x = (ckList || []).filter(function (c) { return c.id === n.id; })[0], hd = '<div class="ck-t"><span>👀 공지 확인</span><small>🔒 목사님·간사님만</small></div>';
    if (!x) return '<div class="card ck">' + hd + '<p class="ck-ps">세는 중이에요…</p></div>';
    var lf = x.left || [];
    return '<div class="card ck">' + hd + '<div class="ck-n">' + x.seen + '명 <small>/ ' + x.total + '명이 확인했어요</small></div><div class="ck-m"><i style="width:' + (x.total ? Math.round(x.seen / x.total * 100) : 0) + '%"></i></div>' +
      (lf.length ? '<details data-ck="' + esc(n.id) + '"' + (ckOpen === n.id ? ' open' : '') + '><summary>아직 확인 안 된 분 ' + lf.length + '명 보기</summary>' + YG.leftByGroup(lf).map(function (g) { return '<div class="ck-g"><b>' + esc(g.g) + ' <small>' + g.n.length + '명</small></b><div>' + g.n.map(function (m) { return '<span>' + esc(m) + '</span>'; }).join('') + '</div></div>'; }).join('') +
        '<p class="ck-ps">알림이나 단톡방에서 이미 보신 분도 있어요. 못 본 것과 다를 수 있으니 안부를 물을 때 참고만 해 주세요.</p></details>' : '') + '</div>';
  }
  function noticePage(id) {
    renderTop({ back: '공지', white: true });
    if (!id) return '<div class="nt-zone">' + noticeBody() + '</div>';
    var l = noticeAll(), i = l.map(function (x) { return x.id; }).indexOf(id), n = l[i] || (S.notifs || []).filter(function (x) { return x.id === id; })[0];
    if (!n) return '<p class="empty">공지를 찾을 수 없어요.</p><a class="btn ghost" href="#/notices">지난 공지 모두 보기</a>';
    if (!n.read) { S.notifRead = S.notifRead || {}; S.notifRead[id] = true; n.read = true; (S.notifs || []).forEach(function (x) { if (x.id === id) x.read = true; }); save(); }
    if (CLOUD && YG.noticeSeen && S.me && S.me.approved) YG.noticeSeen(n);
    var go = { '#/worship': '예배·모임 안내 보기', '#/sermons': '말씀 보러 가기', '#/news?tab=family': '교우 동정 보기', '#/talk/group': '목장방 가기' }[n.url];
    var t = n.ts ? new Date(n.ts) : null, when = t ? t.getFullYear() + '년 ' + (t.getMonth() + 1) + '월 ' + t.getDate() + '일 (' + '일월화수목금토'[t.getDay()] + ')' : n.at || '';
    var older = i >= 0 ? l[i + 1] : null;
    return '<div class="card nt-zone nt-full"><div class="label">📣 ' + (n.to && n.to !== 'all' ? '우리 목장 공지' : '교회 공지') + ' · ' + when + '</div><div class="h1">' + esc(n.title) + '</div><div class="nt-body">' + esc(n.body).replace(/\n/g, '<br>').replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>') + '</div></div>' + noticeCheck(n) +
      (go ? '<a class="btn" href="' + esc(n.url) + '">' + go + '</a>' : '') +
      (older ? '<div class="sec-title"><b>이전 공지</b></div><a class="card nt-item" href="#/notices/' + esc(older.id) + '"><span class="nt-tx"><b>' + esc(older.title) + '</b><small>' + esc(older.body) + '</small></span><span class="bd-go">›</span></a>' : '') +
      '<a class="btn ghost" href="#/notices">지난 공지 모두 보기</a>';
  }
  // 휴대폰 알림이 아직 안 되는 분께만 홈 맨 위에 보임. 켜지면 저절로 사라지고, × 로 닫으면 3일 뒤 다시 (나연 2026-12-26)
  function homePush() {
    if (!CLOUD || !S.me || !S.me.approved || Date.now() - (S.pushHide || 0) < 3 * 864e5) return '';
    var ios = isIOS() && !isStandalone(), pm = 'Notification' in window ? Notification.permission : '';
    if (!ios && !pushReady()) return '';
    if (!ios && pm === 'granted' && !/못했어요/.test(pushInfo)) return '';
    var t = ios ? ['교회 소식 알림을 받으려면 앱을 홈 화면에 추가해 주세요', '방법 보기'] : pm === 'denied' ? ['휴대폰 알림이 차단되어 있어요', '다시 켜는 방법 보기'] : pm === 'granted' ? ['휴대폰 알림이 아직 등록되지 않았어요', '눌러서 등록하기'] : ['휴대폰 알림이 꺼져 있어요', '눌러서 알림 켜기'];
    return '<div class="card home-push"><button type="button" data-hpush="' + (ios || pm === 'denied' ? 'how' : pm === 'granted' ? 're' : 'ask') + '"><span class="hn-ic">🔔</span><span class="hn-tx"><b>' + t[0] + '</b><small>켜 두시면 앱을 닫아도 교회 공지가 와요.</small><em>' + t[1] + ' ›</em></span></button><button type="button" class="hn-x" data-hpushx aria-label="닫기">×</button></div>';
  }
  function homeNotice() {   // 홈 맨 위: 가장 최근 전체 공지 (나연 2026-11-26), × 로 닫으면 그 공지는 다시 안 뜸
    if (!S.me || !S.me.approved) return '';
    if (!CLOUD && !S.noticeSeed) { S.noticeSeed = 1; S.notifs.unshift({ id: 'n0', kind: 'notice', title: '예그린 앱이 출시되었습니다 🎉', body: '많은 사용 부탁드립니다. 쓰다가 궁금한 점은 교역자께 물어 주세요.', url: '#/', at: '오늘', read: false }); save(); }
    var n = (S.notifs || []).filter(function (x) { return x.kind === 'notice'; })[0];
    if (!n || (S.noticeHidden || {})[n.id]) return '';
    return '<div class="card home-notice"><a href="' + esc(noticeUrl(n)) + '"><span class="hn-ic">📣</span><span class="hn-tx"><b>' + esc(n.title) + '</b>' + (n.body ? '<small>' + esc(n.body) + '</small>' : '') + '<em>눌러서 자세히 보기 ›</em></span></a><button class="hn-x" data-nhide="' + esc(n.id) + '" aria-label="공지 닫기">×</button></div>';
  }  function homeStaff() {   // 목사님·관리자 전용 한 줄
    if (!S.me || !S.me.approved || !isStaffMe()) return '';
    prayerSeed4(); gpSeed();
    var pastor = CLOUD ? S.me.role === 'pastor' : S.adminRole === 'pastor';
    // 목사님께 온 기도 전부 (힘든 기도만이 아니라, 나연 2026-11-26). 힘든 기도가 끼어 있으면 ❗로 표시
    var toP = S.posts.filter(function (p) { return p.cat === 'pray' && p.scope === 'pastor' && !p.answered && !p.mine && !p.hidden; });
    var all = toP.length, hard = toP.filter(function (p) { return p.head === 'hard'; }).length;
    var groups = CLOUD ? (S.groups || []).map(function (g) { return g.name; }) : DEMO_GROUPS.map(function (g) { return g.name; });
    // 최근 7일 안에 올린 목장 수 (주가 바뀌어도 0이 되지 않게, 나연 2026-12-22)
    var led = gpGroups().filter(function (g) { return g.l; }), done = led.filter(function (g) { return S.posts.some(function (p) { return p.cat === 'gpray' && p.group === g.n && !p.hidden && p.ts > Date.now() - 7 * 864e5; }); }).length;
    var pend = (S.pending || []).length;
    var items = [];
    if (pastor) items.push('<a href="#/talk/prayer?t=pastor"' + (all ? ' class="alert"' : '') + '><b>' + (hard ? '❗ ' : '') + all + '</b><span>목사님께 온 기도</span></a>');
    if (groups.length) items.push('<a href="#/admin/gpray"><b>' + done + '/' + led.length + '</b><span>목장 기도제목</span></a>');
    items.push('<a href="#/admin/members"' + (pend ? ' class="alert"' : '') + '><b>' + pend + '</b><span>가입 신청</span></a>');
    items.push('<a href="#/admin/send"><b>📣</b><span>공지 보내기</span></a>');
    return '<div class="card home-staff"><div class="hs-t">' + (pastor ? '🙏 목사님께' : '🛠 관리자') + '</div><div class="hs-row">' + items.join('') + '</div></div>';
  }
  function graceOf(s) {   // 이 설교에 달린 은혜 글 + 나눈 사람 수
    graceSeed();
    var list = S.posts.filter(function (p) { return p.cat === 'grace' && p.vid === s.videoId && !p.hidden && canSee(p); });
    var who = {}; list.forEach(function (p) { who[p.uid || p.author || p.id] = 1; });
    return { list: list, people: Object.keys(who).length };
  }
  function homeGrace(s) {   // 말씀 제목 옆 빈 곳: 나눈 사람 수 + 나누기 (나연 2026-11-26)
    if (!s || !S.me || !S.me.approved) return '';
    var g = graceOf(s);
    return '<a class="hero-grace" href="#/sermons?v=' + s.videoId + '&g=1"><span class="hg-ico">💬</span><b>' + g.people + '명</b><small>나누기</small></a>';
  }
  function homeJuboMini() {   // 말씀 제목 옆: 주보 (나누기와 같은 크기, 금색) (나연 2026-12-05)
    var b = (window.BULLETINS || [])[0]; if (!b) return '';
    return '<a class="hero-grace hero-jubo" href="#/news?tab=jubo"><span class="hg-ico">📰</span><b>' + md(b.date) + '</b><small>주보</small></a>';
  }
  function homeGracePeek(s) {   // 카드 아래: 올라온 은혜 글 3개 + 「나도 은혜 나누기」 누르면 쓰는 칸이 펼쳐짐 (나연 2026-12-10 1번 시안)
    if (!s || !S.me || !S.me.approved) return '';
    var g = graceOf(s), url = '#/sermons?v=' + s.videoId + '&g=1';
    var top = g.list.slice(0, 3).map(function (p) { return '<a class="hg-line" href="' + url + '"><b>' + esc(p.author || '') + '</b> ' + esc(String(p.text || '').replace(/^\(예시\)\s*/, '').slice(0, 80)) + '</a>'; }).join('');
    return '<div class="hero-write hw2">' + (g.list.length ? '<div class="hg-list">' + top + '</div>' : '') +
      '<div class="hg-open-row"><button type="button" class="hg-open" data-hgopen>✏️ ' + (g.list.length ? '나도 은혜 나누기' : '이 설교로 받은 은혜 처음 나누기') + '</button>' +
      (g.list.length ? '<a class="hg-cnt" href="' + url + '">💬 ' + g.people + '명 ›</a>' : '') + '</div>' +
      '<form id="hgForm" class="hg-form" data-vid="' + esc(s.videoId) + '" hidden><textarea name="t" rows="2" maxlength="1000" required placeholder="이 설교로 받은 은혜와 이번 주 적용을 나눠 주세요."></textarea>' +
      '<div class="hw-row"><div class="chips" id="hgPick">' + WSCOPES.map(function (x) { return '<button type="button" class="chip' + (x[0] === 'all' ? ' on' : '') + '" data-v="' + x[0] + '">' + x[1].replace(' 보기', '').replace('우리 ', '').replace('교회 ', '') + '</button>'; }).join('') + '</div>' +
      '<button class="btn small">나누기</button></div></form></div>';  }  // 오늘의 신앙 루틴: 각자 고르는 칸 (나연 2026-11-26). 기본 = 성경읽기 · 오늘의 기도 · 이번 주 말씀
  var ROUTINES = [['read', '📖 성경읽기'], ['pray', '🙏 오늘의 기도'], ['sermon', '▶️ 이번 주 말씀'], ['grace', '💬 은혜 나누기'], ['thanks', '🌾 감사 한 가지'], ['pil', '✍️ 필사']];
  function routineOf(id) {
    var today = dayKey(new Date()), s = (MEDIA.sunday || [])[0];
    if (id === 'read') { var r = !!(S.readDone && S.readDone[today]), mn = missedDays().length; return { on: r, label: '📖 성경읽기', sub: r ? (mn ? '읽었어요 · 밀린 ' + mn + '일' : '읽었어요') : (mn ? '밀린 ' + mn + '일' : '오늘 말씀'), url: '#/talk/bible?s=read' }; }
    var rd = !!(S.rDone && S.rDone[id] && S.rDone[id][today]);
    if (id === 'pil') { var q = !!qtDays()[today] || rd; return { on: q, label: '✍️ 필사', sub: q ? '올렸어요' : '큐티인', url: '#/talk/bible?s=pil' }; }
    if (id === 'pray') {
      var vows = myVows().filter(function (x) { return !x.done && vowInfo(x).active; }), vowOn = vows.filter(function (x) { return vowInfo(x).todayOn; }).length;
      var prayed = prayers().some(function (x) { return x.day === today; }) || S.posts.some(function (p) { return p.mine && p.cat === 'pray' && p.ts && dayKey(new Date(p.ts)) === today; }) || (S.vowMin && Object.keys(S.vowMin).some(function (k) { return S.vowMin[k][today]; })) || rd;
      return vows.length ? { on: vowOn >= vows.length || rd, label: '🏁 기도 챌린지', sub: '오늘 ' + vowOn + '/' + vows.length, url: '#/talk/prayer?t=ch' } : { on: !!prayed, label: '🙏 오늘의 기도', sub: prayed ? '드렸어요' : '한 줄 기도', url: '#/talk/prayer' };
    }
    if (id === 'sermon') { var h = !!(s && S.sermonDone && S.sermonDone[s.videoId]); return { on: h, label: '▶️ 이번 주 말씀', sub: h ? '들었어요' : '설교 듣기', url: s ? '#/sermons?v=' + s.videoId : '#/sermons' }; }
    if (id === 'grace') { var g = rd || !!s && (graces().some(function (x) { return x.vid === s.videoId; }) || S.posts.some(function (p) { return p.mine && p.cat === 'grace' && p.vid === s.videoId; })); return { on: g, label: '💬 은혜 나누기', sub: g ? '나눴어요' : '이번 주', url: s ? '#/sermons?v=' + s.videoId + '&g=1' : '#/sermons' }; }
    if (/^c\d+$/.test(id)) {   // 직접 만든 칸: 누르면 오늘 체크 (나연 2026-11-26)
      var cu = (S.customRoutines || []).filter(function (x) { return x.id === id; })[0]; if (!cu) return null;
      var cd = !!((S.customDone || {})[id] || {})[today];
      return { on: cd, label: '✏️ ' + cu.name, sub: cd ? '했어요' : '눌러서 체크', url: '#/', toggle: id };
    }
    if (id === 'thanks') { var th = !!(S.thanksDays && S.thanksDays[today]); return { on: th, label: '🌾 감사 한 가지', sub: th ? '드렸어요' : '감사 기도', url: '#/talk/prayer?p=thanks' }; }
    return null;
  }
  function myRoutine() { var r = (S.routine || []).filter(function (id) { return ROUTINES.some(function (x) { return x[0] === id; }) || (S.customRoutines || []).some(function (x) { return x.id === id; }); }); return r.length ? r : ['read', 'pray', 'sermon']; }
  function homeRoutine() {
    if (!S.me || !S.me.approved) return '';
    var ids = myRoutine(), list = ids.map(function (id) { var x = routineOf(id); if (x) x.id = id; return x; }).filter(Boolean), n = list.filter(function (x) { return x.on; }).length;
    var edit = S.routineEdit ? '<div class="hr-edit"><div class="sub" style="font-size:.8rem;margin-bottom:6px">나에게 맞는 칸을 2~4개 골라 주세요</div><div class="chips" style="margin:0;flex-wrap:wrap;overflow:visible">' +
      ROUTINES.concat((S.customRoutines || []).map(function (c) { return [c.id, '✏️ ' + c.name]; })).map(function (x) { return '<button type="button" class="chip' + (ids.indexOf(x[0]) >= 0 ? ' on' : '') + '" data-rtog="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' +
      '<form class="row" id="rcForm" style="margin-top:8px;align-items:center"><input name="n" maxlength="10" placeholder="✏️ 직접 만들기 (예: 찬양 한 곡 듣기)" style="flex:1;min-width:0;font:inherit;font-size:.86rem;padding:8px 10px;border:1px solid #e3e0d8;border-radius:10px"><button class="btn small ghost" style="flex:0 0 auto">더하기</button></form>' +
      ((S.customRoutines || []).length ? '<div class="sub" style="font-size:.74rem;margin-top:6px">직접 만든 칸 지우기: ' + S.customRoutines.map(function (c) { return '<button type="button" class="hr-del" data-rcdel="' + c.id + '">' + esc(c.name) + ' ×</button>'; }).join(' ') + '</div>' : '') +
      '<button class="btn small" data-rdone style="margin-top:8px">완료</button></div>' : '';
    var clear = list.length && n === list.length;   // 오늘 루틴을 다 하면 카드가 밤하늘 빛으로 + 말씀 한 구절 (나연 2026-12-10)
    return '<div class="card home-routine' + (clear ? ' hr-clear' : '') + '"><div class="sec-title" style="margin:0 0 8px"><b>⭐ 오늘의 신앙 루틴</b><span class="sub">' + (n === list.length ? '다 했어요 🙌' : n + '/' + list.length) + ' · <button class="hr-set" data-redit>⚙ 바꾸기</button></span></div>' +
      edit + '<div class="hr-row" style="grid-template-columns:repeat(' + list.length + ',1fr)">' +
      list.map(function (x) { return '<button type="button" class="hr-it' + (x.on ? ' on' : '') + '" data-rck="' + x.id + '"><i>' + (x.on ? '✓' : '') + '</i><b>' + esc(x.label) + '</b><small>' + esc(x.sub) + '</small></button>'; }).join('') + '</div>' +
      (clear ? clearVerse() : '') +
      '<a class="hr-log" href="#/routine">📅 나의 신앙 기록 보기 ›</a></div>';
  }
  var CLEAR_VERSES = [
    ['여호와는 나의 목자시니 내가 부족함이 없으리로다', '시편 23:1'],
    ['내게 능력 주시는 자 안에서 내가 모든 것을 할 수 있느니라', '빌립보서 4:13'],
    ['항상 기뻐하라 쉬지 말고 기도하라 범사에 감사하라', '데살로니가전서 5:16-18'],
    ['너는 마음을 다하여 여호와를 의뢰하고 네 명철을 의지하지 말라', '잠언 3:5'],
    ['수고하고 무거운 짐 진 자들아 다 내게로 오라 내가 너희를 쉬게 하리라', '마태복음 11:28'],
    ['주의 말씀은 내 발에 등이요 내 길에 빛이니이다', '시편 119:105'],
    ['오직 여호와를 앙망하는 자는 새 힘을 얻으리니 독수리의 날개치며 올라감 같을 것이요', '이사야 40:31'],
    ['하나님을 사랑하는 자 곧 그 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라', '로마서 8:28'],
    ['너희 염려를 다 주께 맡기라 이는 저가 너희를 권고하심이니라', '베드로전서 5:7'],
    ['너희는 먼저 그의 나라와 그의 의를 구하라 그리하면 이 모든 것을 너희에게 더하시리라', '마태복음 6:33'],
    ['여호와를 기뻐하라 저가 네 마음의 소원을 이루어 주시리로다', '시편 37:4'],
    ['강하고 담대하라 두려워 말며 놀라지 말라 네가 어디로 가든지 네 하나님 여호와가 너와 함께 하느니라', '여호수아 1:9'],
    ['평안을 너희에게 끼치노니 곧 나의 평안을 너희에게 주노라', '요한복음 14:27'],
    ['하나님은 우리의 피난처시요 힘이시니 환난 중에 만날 큰 도움이시라', '시편 46:1'],
    ['이 날은 여호와의 정하신 것이라 이 날에 우리가 즐거워하고 기뻐하리로다', '시편 118:24'],
    ['너희는 가만히 있어 내가 하나님 됨을 알지어다', '시편 46:10'],
    ['여호와는 나의 빛이요 나의 구원이시니 내가 누구를 두려워하리요', '시편 27:1'],
    ['믿음은 바라는 것들의 실상이요 보지 못하는 것들의 증거니', '히브리서 11:1'],
    ['내 은혜가 네게 족하도다 이는 내 능력이 약한 데서 온전하여짐이라', '고린도후서 12:9'],
    ['나의 하나님이 그리스도 예수 안에서 영광 가운데 그 풍성한 대로 너희 모든 쓸 것을 채우시리라', '빌립보서 4:19'],
    ['두려워 말라 내가 너와 함께 함이니라 놀라지 말라 나는 네 하나님이 됨이니라', '이사야 41:10'],
    ['하나님이 세상을 이처럼 사랑하사 독생자를 주셨으니', '요한복음 3:16'],
  ];
  function clearVerse() {   // 하루에 한 구절, 그날 처음 다 했을 때 무작위로 골라 하루 동안 같은 구절
    var today = dayKey(new Date()), cv = S.clearVerse;
    if (!cv || cv.day !== today || !CLEAR_VERSES[cv.i]) { cv = S.clearVerse = { day: today, i: Math.floor(Math.random() * CLEAR_VERSES.length), fresh: 1 }; save(); }
    var v = CLEAR_VERSES[cv.i], fresh = cv.fresh; if (fresh) { delete cv.fresh; save(); }
    return '<div class="hr-verse' + (fresh ? ' fresh' : '') + '"><div class="hv-tag">✨ 오늘 루틴을 모두 마쳤어요</div><p>' + esc(v[0]) + '</p><span>' + esc(v[1]) + '</span></div>';
  }
  // 루틴 칸은 눌러서 체크만 (페이지로 안 넘어감), 체크한 날은 「나의 신앙 기록」에 쌓임 (나연 2026-12-05)
  function rdOf(id) { S.rDone = S.rDone || {}; return S.rDone[id] = S.rDone[id] || {}; }
  function routineDays(id) {
    var R = {}, add = function (o) { Object.keys(o || {}).forEach(function (k) { if (o[k]) R[k] = 1; }); };
    add(S.rDone && S.rDone[id]);
    if (id === 'read') add(S.readDone);
    if (id === 'pil') add(qtDays());
    if (id === 'thanks') add(thanksDays());
    if (id === 'sermon') Object.keys(S.sermonDone || {}).forEach(function (v) { var d = S.sermonDone[v]; if (typeof d === 'string') R[d] = 1; });
    if (id === 'pray') {
      prayers().forEach(function (x) { if (x.day) R[x.day] = 1; });
      S.posts.forEach(function (p) { if (p.mine && p.cat === 'pray' && p.ts) R[dayKey(new Date(p.ts))] = 1; });
      Object.keys(S.vowMin || {}).forEach(function (v) { add(S.vowMin[v]); });
    }
    if (id === 'grace') S.posts.forEach(function (p) { if (p.mine && p.cat === 'grace' && p.ts) R[dayKey(new Date(p.ts))] = 1; });
    if (/^c\d+$/.test(id)) add((S.customDone || {})[id]);
    return R;
  }
  function routineCheck(id) {   // 오늘 체크 켜기/끄기
    var k = dayKey(new Date()), s = (MEDIA.sunday || [])[0], x = routineOf(id); if (!x) return;
    if (id === 'read') { toggleRead(k); }
    else if (id === 'sermon' && s) { S.sermonDone = S.sermonDone || {}; if (S.sermonDone[s.videoId]) delete S.sermonDone[s.videoId]; else S.sermonDone[s.videoId] = k; }
    else if (id === 'thanks') { S.thanksDays = S.thanksDays || {}; if (S.thanksDays[k]) delete S.thanksDays[k]; else S.thanksDays[k] = 1; }
    else if (/^c\d+$/.test(id)) { S.customDone = S.customDone || {}; var D = S.customDone[id] = S.customDone[id] || {}; if (D[k]) delete D[k]; else D[k] = 1; }
    else { var M = rdOf(id); if (M[k]) delete M[k]; else if (x.on) { toast('오늘 이미 기록돼 있어요 ✓'); return; } else M[k] = 1; }
    save(); route();
    var y = routineOf(id); if (y && y.on) toast('오늘 체크했어요 ✓ 기록에 쌓였어요');
    else if (y && !y.on) toast('체크를 풀었어요');
    else if (x.on) toast('오늘 이미 기록돼 있어요 ✓');
  }
  function routinePage() {
    renderTop({ back: '뒤로', white: true });
    var now = new Date(), ids = myRoutine();
    var others = ROUTINES.map(function (x) { return x[0]; }).concat((S.customRoutines || []).map(function (c) { return c.id; })).filter(function (id) { return ids.indexOf(id) < 0 && Object.keys(routineDays(id)).length; });
    var card = function (id) {
      var x = routineOf(id); if (!x) return '';
      var g = monthGrid(routineDays(id), '✓'), all = Object.keys(routineDays(id)).length;
      return '<div class="card"><div class="sec-title" style="margin:0 0 8px"><b>' + esc(x.label) + '</b><span class="sub">' + (now.getMonth() + 1) + '월</span></div>' +
        '<div class="rd-stats"><div><b>' + g.streak + '</b><span>일 연속</span></div><div><b>' + g.month + '</b><span>이번 달</span></div><div><b>' + all + '</b><span>모두 합쳐</span></div></div>' + g.html +
        '<a class="sub" href="' + x.url + '" style="display:block;margin-top:8px;font-size:.8rem;color:var(--green-d)">' + esc(x.label.replace(/^\S+\s/, '')) + ' 화면으로 가기 ›</a></div>';
    };
    return '<div class="sec-title"><b>📅 나의 신앙 기록</b></div><p class="sub" style="margin:-4px 0 10px">홈에서 체크한 날이 여기에 쌓여요. 이 휴대폰에만 저장돼요.</p>' +
      ids.map(card).join('') + (others.length ? '<div class="sec-title"><b>예전에 했던 루틴</b></div>' + others.map(card).join('') : '');
  }
  // 이번 주일 섬김 목장 (주보 섬김 안내에서, 모든 교인에게) (나연 2026-12-10)
  function weekServe() {
    var today = dayKey(new Date()), hit = null;
    BULLETINS.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).some(function (b) {
      return (b.serve || []).some(function (s, i) {
        var d = new Date(b.date + 'T00:00:00'); d.setDate(d.getDate() + 7 * i); var k = dayKey(d);
        if (k >= today && daysTo(k) <= 6) { hit = { day: k, s: s }; return true; }
      });
    });
    if (!hit) return null;
    var rows = [['g', '안내'], ['c', '청소'], ['m', '식사·설거지']].map(function (r) {
      var names = String(hit.s[r[0]] || '').split(/\n|,|·/).map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== '섬김이'; });
      return names.length ? [r[1], names] : null;
    }).filter(Boolean);
    return rows.length ? { day: hit.day, rows: rows } : null;
  }
  function homeServeLine() {
    var w = weekServe(); if (!w) return '';
    var mine = S.me && gKey(S.me.group);
    return '<span class="hg-serve"><b>🍽 ' + (daysTo(w.day) === 0 ? '오늘' : '이번 주일') + '(' + md(w.day).replace('월 ', '/').replace('일', '') + ') 섬김</b>' +
      w.rows.map(function (r) { return '<span>' + r[0] + ' ' + r[1].map(function (n) { var me = mine && gKey(n) === mine; return me ? '<strong>' + esc(n.replace(/목장$/, '')) + '(우리)</strong>' : esc(n.replace(/목장$/, '')); }).join('·') + '</span>'; }).join('') + '</span>';
  }
  function homeGroup() {   // 우리 목장 한 줄 (+ 목자님: 기도제목 안 올렸으면 알림)
    if (!S.me || !S.me.approved) return '';
    if (!S.me.group) { var sv = homeServeLine(); return sv ? '<a class="card home-group" href="#/talk/group"><span class="hg-ic">🍽</span><span class="hg-tx">' + sv.replace('<b>🍽 ', '<b>') + '</span><span class="hj-go">›</span></a>' : ''; }   // 목장 없는 분도 이번 주 섬김은 보이게
    var dg = !CLOUD && demoGroup(S.me.group);
    var meet = CLOUD ? (S.meeting && S.meeting.text) : (S.meeting && S.meeting.custom ? S.meeting.text : dg ? dg.meet : '');
    var lead = amLeaderOf(S.me.group) && (CLOUD || !!dg);
    var miss = lead && !gpFresh(S.me.group);
    return '<a class="card home-group" href="' + (miss ? '#/talk/group?gp=edit' : '#/talk/group') + '"><span class="hg-ic">🏡</span><span class="hg-tx"><b>' + esc(S.me.group) + '</b><small>' +
      [meet ? '모임 ' + esc(meet) : ''].filter(Boolean).join(' · ') + '</small>' +
      (miss ? '<em>⏰ 이번 주 목장 기도제목을 나눠 주세요</em>' : '') + homeServeLine() + '</span><span class="hj-go">›</span></a>';
  }
  function bulletinNews() {
    var b = BULLETINS[0];
    var L = b ? b.news.filter(function (n) { return !/환영/.test(n.t); }) : [];
    // 시안에서만: 연극 모집 광고에 예시 포스터 (실제 서버에서는 주보 만들기에서 넣은 포스터만)
    var SIAN = [[/스크루테이프/, 'sian-poster.jpg'], [/새생명/, 'sian-poster-newlife.jpg'], [/추수감사/, 'sian-poster-thanks.jpg'], [/교적/, 'sian-poster-photo.jpg']];
    if (!CLOUD) L.forEach(function (n) { SIAN.forEach(function (s) { if (!n.poster && s[0].test(n.t)) n.poster = '../app/' + s[1]; }); });
    return L;
  }
  function lines(body) { return String(body || '').split('\n').map(function (l) { return l.trim().replace(/^(?:[-•·]|\*(?!\*))\s*/, ''); }).filter(Boolean); }
  function inl(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }

  // ---------- 오늘의 성경읽기 ----------
  // 본문은 저작권이 있어 넣지 않고, 대한성서공회 온라인 성경(개역개정)으로 연결만 함
  var BOOKS = ('창세기 창 gen|출애굽기 출 exo|레위기 레 lev|민수기 민 num|신명기 신 deu|여호수아 수 jos|사사기 삿 jdg|룻기 룻 rut|사무엘상 삼상 1sa|사무엘하 삼하 2sa|' +
    '열왕기상 왕상 1ki|열왕기하 왕하 2ki|역대상 대상 1ch|역대하 대하 2ch|에스라 스 ezr|느헤미야 느 neh|에스더 에 est|욥기 욥 job|시편 시 psa|잠언 잠 pro|전도서 전 ecc|아가 아 sng|' +
    '이사야 사 isa|예레미야 렘 jer|예레미야애가 애 lam|에스겔 겔 ezk|다니엘 단 dan|호세아 호 hos|요엘 욜 jol|아모스 암 amo|오바댜 옵 oba|요나 욘 jnh|미가 미 mic|나훔 나 nam|하박국 합 hab|' +
    '스바냐 습 zep|학개 학 hag|스가랴 슥 zec|말라기 말 mal|마태복음 마 mat|마가복음 막 mrk|누가복음 눅 luk|요한복음 요 jhn|사도행전 행 act|로마서 롬 rom|고린도전서 고전 1co|고린도후서 고후 2co|' +
    '갈라디아서 갈 gal|에베소서 엡 eph|빌립보서 빌 php|골로새서 골 col|데살로니가전서 살전 1th|데살로니가후서 살후 2th|디모데전서 딤전 1ti|디모데후서 딤후 2ti|디도서 딛 tit|빌레몬서 몬 phm|' +
    '히브리서 히 heb|야고보서 약 jas|베드로전서 벧전 1pe|베드로후서 벧후 2pe|요한일서 요일 1jn|요한이서 요이 2jn|요한삼서 요삼 3jn|유다서 유 jud|요한계시록 계 rev').split('|').map(function (b) { return b.split(' '); });
  function findBook(name) {
    return BOOKS.filter(function (b) { return b[0] === name || b[1] === name; })[0] || BOOKS.filter(function (b) { return b[0].indexOf(name) === 0; })[0];
  }
  // "요10-11", "눅 21-22", "요한복음 20-21장" → { name, code, from, to }
  function parseRange(text) {
    var m = String(text || '').replace(/\s+/g, '').match(/^([가-힣]+?)(\d+)(?:장)?(?:[-~](\d+))?장?$/);
    var b = m && findBook(m[1]);
    if (!b) return null;
    return { name: b[0], code: b[2], from: Number(m[2]), to: Number(m[3] || m[2]) };
  }
  // 폰에서 읽기 편한 개역개정 모바일 페이지(홀리넷). 대한성서공회 페이지는 폰에서 글이 옆으로 잘림
  // 성경 본문 사이트로 가는 링크는 목사님 의견 들을 때까지 모두 끔 (나연 2026-12-06). 정해지면 true + bibleUrl만 고치기
  var BIBLE_LINKS = false;
  function bibleUrl(code, chap) {
    var n = BOOKS.map(function (b) { return b[2]; }).indexOf(code) + 1;
    return 'https://www.holybible.or.kr/mobile/B_GAE/cgi/bibleftxt.php?VR=GAE&VL=' + n + '&CN=' + chap + '&CV=99';
  }
  // 성경읽기 진도표들 (주보). 시안에서 최근 주보가 오래됐으면 지난주·이번 주 예시 진도를 만들어 보여 줌
  function readPlans() {
    var L = BULLETINS.filter(function (b) { return b.reading && b.reading.length; });
    if (CLOUD) return L;
    var sun = new Date(dayKey(new Date()) + 'T00:00:00'); sun.setDate(sun.getDate() - sun.getDay());
    if (L.some(function (b) { return (sun - new Date(b.date + 'T00:00:00')) / 864e5 < 7; })) return L;
    var prev = new Date(sun); prev.setDate(prev.getDate() - 7);
    return [{ date: dayKey(sun), reading: ['요12-13', '요14-15', '요16-17', '요18-19', '요20-21', '행1-2', '행3-4'], demo: true },
      { date: dayKey(prev), reading: ['눅13-14', '눅15-16', '눅17-18', '눅19-20', '눅21-22', '눅23-24', '요1-3'], demo: true }].concat(L);
  }
  // 최근 2주 안에서 아직 안 읽은 지난 날 (오늘 제외), 오래된 날부터
  function missedDays() {
    var t = dayKey(new Date()), f0 = new Date(); f0.setDate(f0.getDate() - 13);
    var f = dayKey(f0), R = S.readDone || {}, seen = {}, out = [];
    // 처음 읽기를 체크한 날부터만 셈: 새로 가입한 분에게 「밀린 13일」이 뜨지 않게
    var first = Object.keys(R).filter(function (k) { return R[k]; }).sort()[0]; if (!first) return []; if (first > f) f = first;
    readPlans().forEach(function (b) {
      var st = new Date(b.date + 'T00:00:00');
      b.reading.slice(0, 7).forEach(function (tx, i) {
        var d = new Date(st); d.setDate(d.getDate() + i); var k = dayKey(d);
        if (tx && k < t && k >= f && !R[k] && !seen[k]) { seen[k] = 1; out.push({ key: k, d: d, text: tx, p: parseRange(tx) }); }
      });
    });
    return out.sort(function (a, b) { return a.key < b.key ? -1 : 1; });
  }
  // 토요일 오후 5시 뒤 앱을 열면, 이번 주(주일부터) 밀린 말씀이 있을 때 하루 한 번 안내 (닫힌 앱 알림은 서버 작업 뒤)
  function satNudge() {
    var now = new Date(), today = dayKey(now);
    if (!(S.me && S.me.approved) || (S.alerts && S.alerts.missed === false) || now.getDay() !== 6 || now.getHours() < 17 || (S.satNudge || '') === today) return;
    var sun = new Date(now); sun.setDate(sun.getDate() - 6);
    var n = missedDays().filter(function (x) { return x.key >= dayKey(sun); }).length;
    if (!n) return;
    S.satNudge = today; save();
    var ov = document.createElement('div'); ov.className = 'sat-nudge';
    ov.innerHTML = '<b>📖 이번 주 밀린 말씀 ' + n + '일</b><span>주일 전에 채워 볼까요? 몰아 읽어도 괜찮아요.</span><div class="row"><a class="btn small" href="#/talk/bible?s=read">읽으러 가기</a><button class="btn small ghost" type="button">다음에</button></div>';
    ov.querySelector('button').onclick = function () { ov.remove(); };
    ov.querySelector('a').onclick = function () { ov.remove(); };
    document.body.appendChild(ov);
  }
  function dayName(d) { return d.getDay() ? WEEK[d.getDay()] + '요일' : '주일'; }
  // 「딛,몬」처럼 장 없이 줄임말만 있으면 「디도서·빌레몬서」로 풀어 줌 (나연 2026-12-19)
  function fullBooks(text) {
    return String(text || '').split(/[,·\/]/).map(function (t) {
      t = t.trim(); var p = parseRange(t); if (p) return p.name + ' ' + p.from + (p.to > p.from ? '-' + p.to : '') + '장';
      var b = BOOKS.filter(function (x) { return x[0] === t || x[1] === t; })[0]; return b ? b[0] : t;
    }).filter(Boolean).join('·');
  }
  function rangeLabel(p, text) { return p ? esc(p.name) + ' ' + p.from + (p.to > p.from ? '-' + p.to : '') + '장' : esc(fullBooks(text)); }
  // 오늘 읽을 곳: 주보 진도(주일부터 7일) → 없으면 오늘 올라온 성경통독 영상
  function todayReading() {
    var now = new Date(), today = dayKey(now);
    var PL = readPlans();
    for (var i = 0; i < PL.length; i++) {
      var b = PL[i], start = new Date(b.date + 'T00:00:00');
      var idx = Math.floor((new Date(today + 'T00:00:00') - start) / 864e5);
      if (b.reading && idx >= 0 && idx < 7 && b.reading[idx]) return { text: b.reading[idx], from: '주보 성경읽기 진도' };
    }
    var v = (MEDIA.reading || []).filter(function (x) { return x.date === today; })[0];
    if (v) return { text: v.passage, from: esc(v.title) + ' 영상', video: v.videoId };
    return null;
  }
  function bindHome() {
    var hg = $('#hgForm');
    if (hg) {
      $('#hgPick').onclick = function (e) { var c = e.target.closest('[data-v]'); if (!c) return; $('#hgPick').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); };
      var ho = $('[data-hgopen]'); if (ho) ho.onclick = function () { hg.hidden = !hg.hidden; ho.classList.toggle('on', !hg.hidden); if (!hg.hidden) hg.t.focus(); };
      hg.onsubmit = function (e) { e.preventDefault(); var t = hg.t.value.trim(); if (!t) return; postGrace(hg.dataset.vid, $('#hgPick .on').dataset.v, t, hg.querySelector('.btn')); };
    }
    var re = $('[data-redit]'); if (re) re.onclick = function () { S.routineEdit = !S.routineEdit; save(); route(); };
    document.querySelectorAll('[data-rtog]').forEach(function (b) { b.onclick = function () { var r = myRoutine().slice(), id = b.dataset.rtog, i = r.indexOf(id); if (i >= 0) { if (r.length <= 2) { toast('2개 이상 골라 주세요'); return; } r.splice(i, 1); } else { if (r.length >= 4) { toast('4개까지 고를 수 있어요'); return; } r.push(id); } S.routine = ROUTINES.map(function (x) { return x[0]; }).concat((S.customRoutines || []).map(function (c) { return c.id; })).filter(function (k) { return r.indexOf(k) >= 0; }); save(); route(); }; });
    var rcf = $('#rcForm'); if (rcf) rcf.onsubmit = function (e) { e.preventDefault(); var n = rcf.n.value.trim(); if (!n) return; var r = myRoutine().slice(); if (r.length >= 4) { toast('4개까지 고를 수 있어요. 먼저 하나를 빼 주세요'); return; } S.customRoutines = S.customRoutines || []; var id = 'c' + Date.now(); S.customRoutines.push({ id: id, name: n }); r.push(id); S.routine = r; save(); route(); toast('「' + n + '」 칸을 만들었어요 ✏️'); };
    document.querySelectorAll('[data-rcdel]').forEach(function (b) { b.onclick = function () { var id = b.dataset.rcdel; S.customRoutines = (S.customRoutines || []).filter(function (c) { return c.id !== id; }); S.routine = myRoutine().filter(function (k) { return k !== id; }); if (S.routine.length < 2) S.routine = null; save(); route(); }; });
    document.querySelectorAll('[data-rck]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); routineCheck(a.dataset.rck); }; });
    var rd = $('[data-rdone]'); if (rd) rd.onclick = function () { S.routineEdit = false; save(); route(); };
    var hp = $('[data-hpush]'), hpx = $('[data-hpushx]');
    if (hp) hp.onclick = function () { var k = hp.dataset.hpush; if (k === 'how') location.hash = '#/alerts'; else if (k === 'ask') askPermission(); else { pushSubscribe(true); setTimeout(function () { if (/^#?\/?$/.test(location.hash)) route(); }, 2500); } };
    if (hpx) hpx.onclick = function () { S.pushHide = Date.now(); save(); route(); };
    document.querySelectorAll('[data-nhide]').forEach(function (x) { x.onclick = function () { S.noticeHidden = S.noticeHidden || {}; S.noticeHidden[x.dataset.nhide] = 1; save(); route(); }; });
    var b = $('[data-readdone]');
    if (b) b.onclick = function () { if (toggleRead(dayKey(new Date()))) toast('오늘 성경읽기를 마쳤어요 📖'); };
  }

  // 주보를 사진 대신 글로 (나연 2026-11-25: 사진은 휴대폰에서 너무 작음). 원본 사진은 맨 아래 접어 둠
  function juboText(b) {
    var p = b.verseRef && parseRange(String(b.verseRef).split(':')[0]);
    var days = ['주일', '월', '화', '수', '목', '금', '토'], start = new Date(b.date + 'T00:00:00');
    var W = b.worship || {}, M = b.mokjang || {}, F = b.fixed || {};
    // 주보는 칸마다 접어 두는 드롭다운 (나연 2026-12-05: 스크롤이 너무 길어서)
    function dd(title, inner, cls) { return inner ? '<details class="card jubo-sec jdd' + (cls ? ' ' + cls : '') + '"><summary><h3>' + title + '</h3></summary><div class="jdd-b">' + inner + '</div></details>' : ''; }
    function sec(title, inner) { return dd(title, inner); }
    function sub(title, inner) { return inner ? '<div class="jdd-sub"><div class="jsub">' + title + '</div>' + inner + '</div>' : ''; }
    function ul(text) { var L = lines(text); return L.length ? '<ul>' + L.map(function (l) { return '<li>' + inl(l) + '</li>'; }).join('') + '</ul>' : ''; }
    function rows(text) {   // "이름 | 시간 | 장소" 줄들 → 표
      var L = String(text || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean); if (!L.length) return '';
      return '<table class="jubo-t">' + L.map(function (l) { return '<tr>' + l.split('|').map(function (c) { return '<td>' + inl(c.trim()) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    }
    function paras(text) { return String(text || '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '<p>' + inl(x).replace(/\n/g, '<br>') + '</p>'; }).join(''); }
    var order = (W.order || []).filter(function (o) { return o.a || o.c || o.w; });
    function A(id) { return '<div class="jb-anchor" id="jb-' + id + '"></div>'; }
    // 주보가 길어서 맨 위에 바로가기 칩 (나연 2026-11-26)
    var jump = [['worship', '예배'], ['news', '광고'], ['week', '모임'], ['serve', '섬김'], ['mok', '목장'], ['read', '성경'], ['info', '안내']].filter(function (j) {
      return { worship: 1, news: (b.news || []).length, week: (b.weekday || []).length || b.meetings, serve: (b.serve || []).length, mok: M.summary || M.questions, read: (b.reading || []).length, info: 1 }[j[0]];
    });
    return '<div class="card jubo-cover"><div class="label">' + md(b.date) + ' 주일 주보' + (b.church && b.church.denom ? ' · ' + esc(b.church.denom) : '') + '</div>' +
        '<div class="jt">' + esc(b.title || '') + '</div>' + (b.titleEn ? '<div class="je">' + esc(b.titleEn) + '</div>' : '') +
        (b.verse ? '<p class="jverse">' + esc(b.verse) + '</p>' : '') +
        (b.verseRef ? (p && BIBLE_LINKS ? '<a class="jv" href="' + bibleUrl(p.code, p.from) + '" target="_blank" rel="noopener">📖 ' + esc(b.verseRef) + ' ›</a>' : '<div class="jv">📖 ' + esc(b.verseRef) + '</div>') : '') + '</div>' +
      // 예배
      A('worship') + sec('⛪ 주일 예배' + (W.times ? ' <small>' + esc(W.times) + '</small>' : ''),
        (order.length ? '<table class="jubo-order">' + order.map(function (o) { return '<tr' + (o.hi ? ' class="hi"' : '') + '><th>' + esc(o.a) + '</th><td>' + esc(o.c || '') + '</td><td class="w">' + esc(o.w || '') + '</td></tr>'; }).join('') + '</table>' : '') +
        (W.note ? '<p class="jnote">' + esc(W.note) + '</p>' : '') +
        (W.aftTitle ? '<div class="jaft"><b>' + esc(W.aftTime || '') + '</b> ' + esc(W.aftTitle) + '</div>' : '')) +
      // 교회 소식
      A('news') + dd('📣 교회 소식·광고 <small>' + (b.news || []).length + '개</small>', (b.news || []).map(function (n) { return '<details class="jnews"><summary>' + inl(n.t) + (n.poster ? ' <small>🖼 포스터</small>' : '') + '</summary>' + ul(n.b) + (n.poster ? '<a class="news-poster" href="' + esc(DATA_ROOT + n.poster) + '" data-zoom="' + esc(DATA_ROOT + n.poster) + '"><img src="' + esc(DATA_ROOT + n.poster) + '" alt="포스터" loading="lazy"><small>🔍 눌러서 크게 보기</small></a>' : '') + '</details>'; }).join('')).replace('<details', '<details open') +
      // 주중 예배 · 모임
      A('week') + dd('🕯 주중 예배 · 모임', (b.weekday || []).filter(function (w) { return w.n; }).map(function (w) { return '<div class="jwk"><b>' + esc(w.n) + '</b><span>' + esc(w.t || '') + '</span><p>' + esc(w.c || '').replace(/\n/g, '<br>') + '</p></div>'; }).join('') + sub('🤝 모임 안내', ul(b.meetings))) +
      // 섬김 안내: 주보처럼 날짜별 표 (안내 · 청소 · 식사/설거지)
      A('serve') + ((b.serve || []).filter(function (s) { return s.g || s.c || s.m; }).length ? '<details class="card jubo-sec jdd"><summary><h3>🍽 섬김 안내</h3></summary><div class="jdd-b"><div class="jserve-wrap"><table class="jserve-t"><tr><th></th>' +
        b.serve.map(function (s, i) { var d = new Date(start); d.setDate(d.getDate() + 7 * i); return '<th>' + (d.getMonth() + 1) + '/' + d.getDate() + '</th>'; }).join('') + '</tr>' +
        [['안내', 'g'], ['청소', 'c'], ['식사·설거지', 'm']].map(function (r) { return '<tr><th>' + r[0] + '</th>' + b.serve.map(function (s) { return '<td>' + esc(s[r[1]] || '').replace(/\n/g, '<br>') + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</table></div></div></details>' : '') +      // 목장
      A('mok') + (M.summary || M.questions ? '<details class="card jubo-sec jdd jubo-mok"><summary><h3>🏡 ' + esc(M.title || '목장') + (M.titleEn ? ' <small>' + esc(M.titleEn) + '</small>' : '') + '</h3></summary><div class="jdd-b">' +
        (M.steps ? '<div class="jsub">목장 순서</div>' + ul(M.steps) : '') +
        (M.summary ? '<div class="jsub">말씀 요약</div>' + paras(M.summary) : '') +
        (M.questions ? '<div class="jsub">나눔 질문</div><ol>' + lines(M.questions).map(function (q) { return '<li>' + inl(q) + '</li>'; }).join('') + '</ol>' : '') +
        (M.prayer ? '<div class="jsub">기도</div>' + ul(M.prayer) : '') + '</div></details>' : '') +
      A('read') + (b.reading && b.reading.length ? '<details class="card jubo-sec jdd"><summary><h3>📖 이번 주 성경읽기</h3></summary><div class="jdd-b"><div class="jubo-read">' + b.reading.slice(0, 7).map(function (r, i) {
        var d = new Date(start); d.setDate(d.getDate() + i);
        return '<div><b>' + days[i] + '</b><small>' + (d.getMonth() + 1) + '/' + d.getDate() + '</small><span>' + esc(r) + '</span></div>';
      }).join('') + '</div></div></details>' : '') +
      // 뒷면(표지 쪽)·교회 안내도 다 펼쳐서 (나연 2026-11-25)
      A('info') + dd('⛪ 교회 안내 <small>예배 시간 · 비전 · 선교지 · 오시는 길</small>', sub('🕐 예배 시간', (F.times1 || F.times2 || F.times3 ? rows([F.times1, F.times2, F.times3].filter(Boolean).join('\n')) : '')) +
      sub('🌿 예그린 비전', F.vision ? '<div class="jvision">' + lines(F.vision).map(function (l) { var x = l.split('|'); return '<div><b>' + esc((x[0] || '').trim()) + '</b><span>' + esc((x[1] || '').trim()) + '</span></div>'; }).join('') + '</div>' : '') +
      sub('🌏 함께하는 선교지', F.missions ? '<div class="jmis">' + lines(F.missions).map(function (l) { var x = l.split(/\s+-\s+/); return '<div>' + flagOf(x[0]) + ' ' + (x[1] ? '<b>' + esc(x[0]) + '</b> ' + esc(x[1]) : '<b>' + esc(x[0]) + '</b>') + '</div>'; }).join('') + '</div>' : '') +
      sub('🙋 새가족 등록 안내', F.newcomer ? '<div class="jflow">' + lines(F.newcomer).map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('<i>›</i>') + '</div>' : '') +
      sub('👥 선교회 안내', F.groups ? rows(F.groups) : '') +
      sub('📍 오시는 길', ul([F.address, F.directions].filter(Boolean).join('\n')))) +
      (F.pastor || F.phone ? '<div class="card jubo-foot">' + (F.pastor ? '<div>담임목사 <b>' + esc(F.pastor) + '</b>' + '' + '</div>' : '') +
        '<div>' + (F.phone ? '☎ <a href="tel:' + esc(F.phone) + '">' + esc(F.phone) + '</a>' : '') + (F.web ? ' · <a href="https://' + esc(String(F.web).replace(/^https?:\/\//, '')) + '" target="_blank" rel="noopener">' + esc(F.web) + '</a>' : '') + '</div></div>' : '') +      (b.images && b.images.length ? '<details class="card jubo-img"><summary>🖼 주보 원본 사진 보기</summary><div class="jubo">' + b.images.map(function (src, i) { return '<a href="' + esc(DATA_ROOT + src) + '" target="_blank" rel="noopener"><img src="' + esc(DATA_ROOT + src) + '" alt="주보 ' + (i + 1) + '면" loading="lazy"></a>'; }).join('') + '</div></details>' : '');
  }  function home() {
    setTimeout(gpRemind, 0);   // 목자: 주일 지나 기도제목 안 올렸으면 알림
    setTimeout(satNudge, 900);   // 토요일 저녁: 이번 주 밀린 말씀이 있으면 한 번 안내
    renderTop({ brand: true, bell: true, right: '<button type="button" class="icon-btn" data-helper aria-label="예그린 도우미">' + svg('help', 2) + '</button><a class="icon-btn" href="#/find" aria-label="교인 찾기">' + svg('find', 2) + '</a>' });   // 교인 찾기 (목사님 의견 2026-12-21)
    var s = (MEDIA.sunday || [])[0];
    var evs = upcoming(), byDay = [];   // 같은 날 일정은 한 줄로 묶음
    evs.forEach(function (e) { var g = byDay[byDay.length - 1]; if (g && g.date === e.date) g.items.push(e); else byDay.push({ date: e.date, items: [e] }); });
    var cut = new Date(); cut.setDate(cut.getDate() + 14); cut = dayKey(cut);   // 2주 안은 바로, 그 뒤는 「더보기」 (나연 2026-11-26)
    // 일정 종류별 작은 회색 아이콘 + 날짜 칸 색 (나연 2026-11-26: 「둘 다 해 봐」)
    var EVT = [['special', /축제|성탄|부활|추수|연극|행사|수련회|특별|세례|임직/], ['pray', /기도/], ['music', /찬양|중창|성가|찬양대/], ['serve', /청소|봉사|섬김|식사|주차/], ['mission', /전도|선교|노방/]];
    var EVI = {
      pray: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 8a4 4 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>',
      music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
      serve: '<path d="M3 21h18M6 21V10l6-5 6 5v11M10 21v-6h4v6"/>',
      mission: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
      special: '<path d="m12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z"/>',
      meet: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.2c3 0 6 1.8 6 5.8"/>',
    };
    function evType(e) { if (!e.weekly && !EVT.slice(1).some(function (x) { return x[1].test(e.title); })) return 'special'; var m = EVT.filter(function (x) { return x[1].test(e.title); })[0]; return m ? m[0] : 'meet'; }
    function evIco(t) { return '<svg class="ev-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + EVI[t] + '</svg>'; }
    var evRow = function (g) {
      var d = new Date(g.date + 'T00:00:00'), sp = g.items.some(function (e) { return evType(e) === 'special'; }), t0 = sp ? 'special' : evType(g.items[0]);
      return '<a class="ev' + (sp ? ' special' : '') + ' ev-t-' + t0 + '" href="' + g.items[0].url + '"><div class="day"><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + '월 ' + WEEK[d.getDay()] + '</small></div><div class="ev-list">' +
        g.items.map(function (e) { var ty = evType(e); return '<div class="ev-i-' + ty + '"><b class="t">' + evIco(ty) + esc(e.title) + '</b><span class="sub">' + esc(e.sub) + '</span></div>'; }).join('') + '</div></a>';
    };
    var near = byDay.slice(0, 3), far = byDay.slice(3);   // 3줄만 바로, 나머지는 「더보기」 (나연 2026-11-26)
    var ev = near.map(evRow).join('') + (far.length ? '<details class="ev-more"><summary>더보기 · 일정 ' + far.reduce(function (s, g) { return s + g.items.length; }, 0) + '개 더</summary>' + far.map(evRow).join('') + '</details>' : '');
    var news = bulletinNews().slice(0, 2).map(function (n, i) {
      return '<a href="#/news/' + i + '" style="display:block;padding:6px 0;font-size:.98rem">· ' + inl(n.t) + '</a>';
    }).join('');
    // 홈 다시 짜기 (나연 2026-11-26): 목사님 한 줄 → 말씀(작게) → 오늘의 신앙 루틴 → 우리 목장 → 일정(2주) → 주보·소식
    var b = BULLETINS[0];
    return homeLive() + homePush() + homeStaff() + homeNotice() + homeBoard() +
      // 말씀과 받은 은혜를 한 카드로 (나연 2026-11-26)
      (s ? '<div class="card hero sm hero-b"><a class="hero-main" href="#/sermons?v=' + s.videoId + '"><div class="thumb" style="background-image:url(' + thumb(s.videoId) + ')"><span class="play"></span></div>' +
        '</a><div class="hero-row"><a class="txt" href="#/sermons?v=' + s.videoId + '"><div class="label">이번 주 말씀' + (s.passage ? '<span class="hl-by">' + esc(s.passage) + '</span>' : '') + '</div><div class="h1 hl-one">' + esc(s.title) + '</div></a>' + homeJuboMini() + '</div>' + homeGracePeek(s) + '</div>' : '') +   // 제목 옆 빈 곳에 은혜 나누기 + 아래 미리보기 (나연 2026-11-26)
      homeRoutine() +   // 성경읽기는 루틴 칸 하나로 (큰 카드는 뺌, 나연 2026-11-26)
      homeGroup() +
      homeFamily() +
      (ev ? '<div class="card ev-card ev-colors"><div class="sec-title" style="margin:0 0 4px"><b>📅 다가오는 일정</b><a href="#/news?tab=jubo">주보</a></div>' + ev + '</div>' : '') +
      (false && b ? '<a class="card home-jubo" href="#/news?tab=jubo"><span class="hj-ic">📰</span><span class="hj-tx"><b>' + md(b.date) + ' 주보</b><small>' + esc(b.title || '') + (bulletinNews().length ? ' · 교회 소식 ' + bulletinNews().length + '개' : '') + '</small></span><span class="hj-go">보기 ›</span></a>' : '');
  }

  // ---------- 말씀 ----------
  // 설교 시리즈 (나연 2026-12-18): series.js + 홈페이지 설교 목록의 새 편([이름N])을 이어 붙임. 최근 시리즈부터
  var SERIES = (function () {
    var out = (window.SERIES || []).map(function (s) { return { name: s.name, items: s.items.slice() }; }), key = function (n) { return n.replace(/\s/g, ''); };
    (MEDIA.sunday || []).concat(MEDIA.friday || []).forEach(function (v) {
      var m = String(v.series || '').match(/^(.+?)\s*(?:시리즈)?\s*(\d{1,3})편?$/); if (!m) return;
      var s = out.filter(function (x) { return key(x.name) === key(m[1]); })[0], no = +m[2];
      if (!s) { s = { name: m[1].trim(), items: [] }; out.push(s); }
      if (s.items.some(function (x) { return x.no === no || x.videoId === v.videoId; })) return;
      s.items.push({ no: no, videoId: v.videoId, date: v.date, title: v.title, passage: v.passage, preacher: v.preacher });
    });
    out.forEach(function (s) {
      s.items.sort(function (a, b) { return a.no - b.no; });
      s.items.forEach(function (i) { i.label = s.name + ' ' + i.no + '편'; });
      s.last = s.items.reduce(function (d, i) { return i.date > d ? i.date : d; }, '');
    });
    return out.sort(function (a, b) { return a.last < b.last ? 1 : a.last > b.last ? -1 : 0; });
  })();
  function ymd(d) { return d ? d.slice(0, 4) + '.' + (+d.slice(5, 7)) + '.' + (+d.slice(8, 10)) : ''; }
  function seriesSpan(s) {
    var ds = s.items.map(function (i) { return i.date; }).filter(Boolean).sort(); if (!ds.length) return '';
    var a = ds[0], b = ds[ds.length - 1], f = function (d) { return d.slice(0, 4) + '년 ' + (+d.slice(5, 7)) + '월'; };
    return a.slice(0, 7) === b.slice(0, 7) ? f(a) : f(a) + ' ~ ' + (a.slice(0, 4) === b.slice(0, 4) ? (+b.slice(5, 7)) + '월' : f(b));
  }
  function seriesList() {
    return '<div class="sec-title" style="margin:6px 0 0"><b>설교 시리즈</b><span class="sub">' + SERIES.length + '개</span></div><div class="vlist" id="vlist">' + SERIES.map(function (s) {
      var txt = s.name + ' ' + s.items.map(function (i) { return i.title + ' ' + (i.passage || ''); }).join(' ');
      return '<a class="vrow srow" href="#/sermons?kind=series&s=' + encodeURIComponent(s.name) + '" data-s="' + esc(txt.toLowerCase()) + '"><div class="thumb" style="background-image:url(' + thumb(s.items[0].videoId) + ')"><span class="sr-n">' + s.items.length + '편</span></div><div><b>' + esc(s.name) + '</b><div class="sub">' + esc(seriesSpan(s)) + '</div></div></a>';
    }).join('') + '</div>';
  }
  var PLAY = false;   // 목록에서 눌러 들어왔을 때만 바로 재생
  function sermons(q) {
    var kind = q.kind || 'sunday', list = MEDIA[kind] || [];
    var all = [].concat.apply([], KINDS.map(function (k) { return (MEDIA[k[0]] || []).map(function (i) { return { item: i, kind: k[0] }; }); }));
    var hit = q.v && all.filter(function (x) { return x.item.videoId === q.v; })[0];
    if (hit && !q.kind) { kind = hit.kind; list = MEDIA[kind] || []; }
    var ser = null, sv = q.v && [].concat.apply([], SERIES.map(function (s) { return s.items.map(function (i) { return { s: s, i: i }; }); })).filter(function (x) { return x.i.videoId === q.v; })[0];
    if (kind === 'series') ser = SERIES.filter(function (s) { return s.name === q.s; })[0] || (sv && sv.s) || null;
    else if (!hit && sv) { kind = 'series'; ser = sv.s; }
    if (kind === 'series') hit = null;
    var cur = hit ? hit.item : list[0], play = PLAY; PLAY = false;
    if (ser) { var si = ser.items.filter(function (i) { return i.videoId === q.v; })[0] || ser.items[0]; cur = { videoId: si.videoId, date: si.date, title: si.title, passage: si.passage, preacher: si.preacher, series: si.label, full: true }; list = ser.items; }
    renderTop({ title: '말씀', right: '<button class="icon-btn" data-search aria-label="검색">' + svg('search', 2) + '</button>' });
    var html = '<div class="chips cser">' + KINDS.filter(function (k) { return k[0] !== 'reading' || kind === 'reading'; }).map(function (k) { return '<a class="chip' + (k[0] === kind ? ' on' : '') + '" href="#/sermons?kind=' + k[0] + '">' + k[1] + '</a>'; }).join('') + '<a class="chip' + (kind === 'series' ? ' on' : '') + '" href="#/sermons?kind=series">시리즈</a></div>' +
      '<input id="sq" placeholder="제목·본문으로 찾기" hidden>';
    if (cur) {
      html += '<div class="player"><iframe src="https://www.youtube.com/embed/' + cur.videoId + '?rel=0&playsinline=1' + (play ? '&autoplay=1' : '') + '" title="' + esc(cur.title) + '" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>' +
        '<div>' + (cur.series ? '<div class="label">' + esc(cur.series) + '</div>' : '') + '<div class="h1">' + esc(cur.title) + '</div><div class="sub">' + [cur.full ? ymd(cur.date) : md(cur.date), cur.passage, cur.preacher].filter(Boolean).map(esc).join(' · ') + '</div></div>' +
        sermonTools(cur) + graceBox(cur) + qaBox(cur);
    }
    if (kind === 'series') {
      if (!ser) return html + seriesList();
      return html + '<div class="sec-title" style="margin:6px 0 0"><b>' + esc(ser.name) + '</b><a href="#/sermons?kind=series">시리즈 목록</a></div><div class="vlist" id="vlist">' + ser.items.map(function (i) {
        return '<a class="vrow' + (i.videoId === cur.videoId ? ' on' : '') + '" href="#/sermons?kind=series&s=' + encodeURIComponent(ser.name) + '&v=' + i.videoId + '" data-s="' + esc((i.title + ' ' + (i.passage || '')).toLowerCase()) + '"><div class="thumb" style="background-image:url(' + thumb(i.videoId) + ')"></div><div><span class="sr-no">' + i.no + '편</span><b>' + esc(i.title) + '</b><div class="sub">' + [ymd(i.date), i.passage].filter(Boolean).map(esc).join(' · ') + '</div></div></a>';
      }).join('') + '</div>';
    }
    // 지난 설교는 3개만 바로(12-05), 나머지는 「더보기」 (나연 2026-11-26)
    function vrow(i) { return '<a class="vrow' + (cur && i.videoId === cur.videoId ? ' on' : '') + '" href="#/sermons?kind=' + kind + '&v=' + i.videoId + '" data-s="' + esc((i.title + ' ' + (i.passage || '')).toLowerCase()) + '"><div class="thumb" style="background-image:url(' + thumb(i.videoId) + ')"></div><div><b>' + esc(i.title) + '</b><div class="sub">' + [md(i.date), i.passage].filter(Boolean).map(esc).join(' · ') + '</div></div></a>'; }
    html += '<div class="sec-title" style="margin:6px 0 0"><b>지난 말씀</b><span class="sub">' + list.length + '편</span></div><div class="vlist" id="vlist">' + list.slice(0, 3).map(vrow).join('') +
      (list.length > 3 ? '<details class="vmore" id="vmore"><summary>지난 말씀 ' + (list.length - 3) + '편 더 보기</summary>' + list.slice(3).map(vrow).join('') + '</details>' : '') + '</div>' +      '<a class="btn ghost" href="https://www.youtube.com/@yegrin" target="_blank" rel="noopener">유튜브 채널에서 더 보기</a>';
    return html;
  }
  // 말씀 영상 아래 도구 (나연 2026-11-26): 다 들었어요 · 본문 바로 읽기 · 말씀 요약과 나눔 질문(그 주 주보) · 나만의 설교 노트
  function sermonTools(cur) {
    var me = S.me && S.me.approved, out = '<div class="stool-row">';
    if (me) out += '<button class="btn small' + (S.sermonDone && S.sermonDone[cur.videoId] ? '' : ' ghost') + '" data-sdone="' + esc(cur.videoId) + '">' + (S.sermonDone && S.sermonDone[cur.videoId] ? '✓ 이 말씀 들었어요' : '▶️ 다 들었어요') + '</button>';
    var first = String(cur.passage || '').split(/[,·]/)[0].split(':')[0].trim(), pr = first && parseRange(first);
    if (pr && BIBLE_LINKS) out += '<a class="btn small ghost" href="' + bibleUrl(pr.code, pr.from) + '" target="_blank" rel="noopener">📖 ' + esc(cur.passage) + ' 읽기</a>';
    out += '</div>';

    // 말씀 요약·나눔 질문·나의 설교 노트는 말씀 페이지에서 뺌 (나연 2026-12-05). 요약은 주보에서 봐요



    return out;
  }  // ---------- 영상 아래 「이 설교로 받은 은혜」 (나연 2026-11-25) ----------
  // 은혜 글은 cat 'grace' + vid(영상 번호). 교회 나눔 「설교 은혜」에도 함께 보임. 「나만 보기」는 이 휴대폰에(yegreen-grace-v1)
  var GKEY = 'yegreen-grace-v1';
  function graces() { return privGet(GKEY); }
  function graceSeed() {
    var s = (MEDIA.sunday || [])[0];
    if (CLOUD || S.graceSeed || !s) return;
    S.graceSeed = 1;
    S.posts.push(
      { id: 'gs1', cat: 'grace', vid: s.videoId, scope: 'all', author: '윤기쁨', text: '「범사에 감사하라」는 말씀이 이번 주 내내 마음에 남았어요. 불평이 나올 때마다 감사 한 가지를 먼저 찾아보기로 했어요.', at: '어제', count: 8, reacted: false, comments: [] },
      { id: 'gs2', cat: 'grace', vid: s.videoId, scope: 'all', author: '한사랑', text: '감사가 환경이 아니라 하나님을 바라보는 데서 나온다는 말씀이 좋았어요. 적용: 매일 밤 감사 세 줄 쓰기!', at: '2일 전', count: 5, reacted: false, comments: [] });
    save();
  }
  // 주일설교 영상인지: 나눔 질문은 주일설교에만, 새벽·성경공부·금요철야는 「이 말씀으로 받은 은혜」 (나연 2026-12-26)
  function isSunday(cur) { return (MEDIA.sunday || []).some(function (x) { return x.videoId === cur.videoId; }); }
  function graceBox(cur) {
    var gw = isSunday(cur) ? '이 설교로' : '이 말씀으로';
    if (!S.me || !S.me.approved) return '<a class="card grace-box" href="#/talk" style="display:block"><b>💬 ' + gw + ' 받은 은혜</b><p class="sub" style="margin:4px 0 0">교인 등록을 하면 은혜를 나누고 다른 분들 나눔도 볼 수 있어요 ›</p></a>';
    graceSeed();
    var list = graces().filter(function (x) { return x.vid === cur.videoId; }).map(function (x) { return { id: x.id, local: true, mine: true, text: x.text, at: x.at, scope: 'me', count: 0 }; })
      .concat(S.posts.filter(function (p) { return p.cat === 'grace' && p.vid === cur.videoId && !p.hidden && canSee(p); }).map(function (p) { return { id: p.id, mine: !!p.mine, text: p.text, at: p.at, scope: p.scope, author: p.author, count: p.count || 0, reacted: !!p.reacted }; }));
    var items = list.map(function (x) {
      return '<div class="gr-item"><div class="gr-top"><b>' + (x.mine ? '나' : esc(x.author || '')) + '</b><span>' + esc(x.at) + '</span><span class="ph-scope">' + wscopeOf(x.scope)[1] + '</span></div>' +
        '<p>' + esc(x.text) + '</p><div class="row">' +
        (!x.mine ? '<button class="btn small' + (x.reacted ? '' : ' ghost') + '" data-gamen="' + x.id + '">🙌 아멘 ' + x.count + '</button>' : (x.count ? '<span class="sub" style="font-size:.8rem">🙌 ' + x.count + '명이 아멘했어요</span>' : '')) +
        (x.mine ? '<button class="btn small ghost" data-gdel="' + x.id + '"' + (x.local ? ' data-local="1"' : '') + ' style="flex:0 0 auto">지우기</button>' : '') + '</div></div>';
    }).join('');
    var ppl = {}; list.forEach(function (x) { ppl[x.author || x.id] = 1; });   // 은혜 칸은 접어 두고 한 줄로 (나연 2026-11-26), 홈 「나누기」로 오면 펼침
    return '<details class="card grace-box" data-gvid="' + esc(cur.videoId) + '"' + (/[?&]g=1/.test(location.hash) || S.graceOpen === cur.videoId ? ' open' : '') + '><summary class="gb-sum"><b>💬 ' + gw + ' 받은 은혜</b><span>' + Object.keys(ppl).length + '명 · 나누기 ›</span></summary>' +
      '<form id="grForm" style="display:flex;flex-direction:column;gap:8px">' +
        '<textarea name="t" rows="3" maxlength="1000" required placeholder="' + gw + ' 받은 은혜와 이번 주 적용을 나눠 주세요."></textarea>' +
        '<div class="chips" id="grPick" style="margin:0;flex-wrap:wrap;overflow:visible">' + WSCOPES.map(function (s) { return '<button type="button" class="chip' + (s[0] === 'all' ? ' on' : '') + '" data-v="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
        '<button class="btn">은혜 나누기</button></form>' +
      (items ? '<div class="gr-list">' + items + '</div>' : '<p class="sub" style="text-align:center;margin:12px 0 2px">아직 나눈 은혜가 없어요. 첫 은혜를 나눠 주세요 🙏</p>') + '</details>';
  }
  // ---------- 「설교 요약 및 나눔 질문」은 목장방 안에 (고용진 목사님 의견 → 나연 2026-12-12: 목장 안이라야 책임감·참여율) ----------
  // 그 주 주보 「기도하는 목장」 요약·질문. 답은 cat 'qa', scope 'group', vid 'w'+주보 날짜, head 'Q번호'. 목장 식구만 봄
  // 그 주일 주보가 아직 없으면 2주 안의 이전 주보로 (나연 2026-12-12)
  function bulletinFor(cur) {
    var L = (window.BULLETINS || []).filter(function (b) { return b.mokjang && b.mokjang.questions && b.date <= cur.date && (new Date(cur.date) - new Date(b.date)) <= 14 * 864e5; });
    return L.sort(function (x, y) { return x.date < y.date ? 1 : -1; })[0] || null;
  }
  function qaWeekBulletin() {
    var today = dayKey(new Date());
    return (window.BULLETINS || []).filter(function (b) { return b.date <= today && b.mokjang && b.mokjang.questions; }).sort(function (x, y) { return x.date < y.date ? 1 : -1; })[0] || null;
  }
  function qaParts(b) {
    var M = b.mokjang;
    return { qs: String(M.questions || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean), paras: String(M.summary || '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean) };
  }
  // 목장방: 우리 목장 식구가 쓴 답만. 식구가 「교회 전체」로 나눈 답도 함께 보임 (나연 2026-12-18)
  function qaPosts(b, group) {
    var mates = {}; (S.people || []).forEach(function (m) { if (m.id && m.group === group) mates[m.id] = 1; });
    return S.posts.filter(function (p) {
      if (p.cat !== 'qa' || p.vid !== 'w' + b.date || p.hidden) return false;
      return p.scope === 'all' ? !!p.mine || !!mates[p.uid] : p.group === group && (!CLOUD || canSee(p));
    });
  }
  function qaSeed(b, group, names) {
    if (CLOUD || !names || names.length < 4) return;
    var k = b.date + group; S.qaSeed = S.qaSeed || {}; if (S.qaSeed[k]) return; S.qaSeed[k] = 1;
    S.posts.push(
      { id: 'qs1' + k, cat: 'qa', vid: 'w' + b.date, head: 'Q1', scope: 'group', group: group, author: names[2], text: '(예시) 모임에 못 가서 여기 남겨요. 요즘 일이 많아 지쳐 있었는데, 주님이 다시 일으키신다는 말씀에 힘을 얻었어요. 이번 주는 새벽 기도부터 다시 시작해 보려고요.', at: '어제', count: 3, reacted: false, comments: [] },
      { id: 'qs2' + k, cat: 'qa', vid: 'w' + b.date, head: 'Q3', scope: 'group', group: group, author: names[3], text: '(예시) 혼자 지내시는 옆집 할머니께 이번 주에 반찬을 조금 나눠 드리기로 했어요.', at: '2일 전', count: 5, reacted: false, comments: [] },
      { id: 'qs3' + k, cat: 'qa', vid: 'w' + b.date, head: 'Q2', scope: 'group', group: group, author: names[0], text: '(예시) 저는 휴대폰 보는 시간을 정돈해야겠어요. 자기 전 30분은 말씀 읽는 시간으로 바꿔 볼게요.', at: '3일 전', count: 4, reacted: false, comments: [] });
    save();
  }
  // 질문마다 바로 아래에 답 목록 + 답 칸 (나연 2026-12-12: 답하기를 하나로 모으지 말고 질문별로)
  function qaAnsItem(x, showScope) {
    return '<div class="qa-a"><div class="qa-a-top"><b>' + (x.mine ? '나' : esc(x.author || '')) + '</b><span>' + esc(x.at) + '</span>' + (showScope ? '<span class="ph-scope">' + wscopeOf(x.scope)[1] + '</span>' : '') + '</div>' +
      '<p>' + esc(String(x.text || '')) + '</p><div class="qa-a-act">' +
      (!x.mine ? '<button class="qa-amen' + (x.reacted ? ' on' : '') + '" data-gamen="' + x.id + '">🙌 아멘 ' + (x.count || 0) + '</button>' : (x.count ? '<span>🙌 ' + x.count + '명이 아멘했어요</span>' : '')) +
      (x.mine ? '<button class="qa-del" data-gdel="' + x.id + '">지우기</button>' : '') + '</div></div>';
  }
  function qaBlocks(P, list, wk) {
    return '<ol class="qa-qs qa-qs2">' + P.qs.map(function (q, i) {
      var n = i + 1, ans = list.filter(function (p) { return p.head === 'Q' + n; });
      return '<li class="qa-q" id="qaq' + n + '"><div class="qa-qt">' + esc(q) + '</div>' +
        (ans.length ? '<div class="qa-alist">' + ans.map(function (x) { return qaAnsItem(x, true); }).join('') + '</div>' : '') +
        '<details class="qa-write"' + (S.qaWriting === wk + n ? ' open' : '') + '><summary>✏️ ' + (ans.length ? '나도 답하기 · ' + ans.length + '명 나눔' : '이 질문에 답하기') + '</summary>' +
        '<form class="qa-qform" data-vid="' + wk + '" data-q="' + n + '"><textarea name="t" rows="2" maxlength="1000" required placeholder="' + n + '번 질문에 대한 내 생각을 나눠 주세요."></textarea>' +
        '<div class="hw-row">' + '<div class="chips qa-sc" style="margin:0">' + [['group', '🏡 우리 목장'], ['all', '⛪ 교회 전체']].map(function (x, k) { return '<button type="button" class="chip' + (k === 0 ? ' on' : '') + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<button class="btn small">나누기</button></div></form></details></li>';
    }).join('') + '</ol>';
  }
  // 목장방 카드: 드롭다운, 모든 성도가 자유롭게 (나연 2026-12-12)
  function mokQaCard(group, names) {
    var b = qaWeekBulletin(); if (!b || !group) return '';
    qaSeed(b, group, names);
    var P = qaParts(b), list = qaPosts(b, group), who = {}, wk = 'w' + b.date;
    list.forEach(function (x) { who[x.mine ? S.me.name : x.author] = 1; });
    var done = Object.keys(who), d = new Date(b.date + 'T00:00:00');
    var notice = '<div class="qa-notice">🙏 이번 주 말씀으로 받은 마음을 <b>자유롭게</b> 나눠 주세요.<br><span>목장 모임에 못 오신 분도 여기서 함께 나눌 수 있어요.</span></div>';
    var sum = P.paras.length ? '<details class="qa-more"><summary>📖 말씀 요약 보기</summary>' + P.paras.map(function (x) { return '<p class="qa-p">' + esc(x) + '</p>'; }).join('') + '</details>' : '';
    var writers = done.length ? '<div class="qa-prog"><div class="qa-prog-t"><b>' + done.length + '명</b>이 답을 나눴어요</div><div class="qa-who">' + done.map(function (n) { return '<span class="on">✓ ' + esc(n) + '</span>'; }).join('') + '</div></div>' : '';
    var open = S.qaOpen === wk || /[?&]qa=1/.test(location.hash);
    return '<details class="card qa-box qa-mok" id="mokQa" data-wk="' + wk + '"' + (open ? ' open' : '') + '><summary class="qa-sum"><span class="qa-sum-t"><b>📝 이번 주 나눔 질문</b><small>' + (d.getMonth() + 1) + '/' + d.getDate() + ' 설교 · ' + esc(b.title || '') + '</small></span>' +
      '<span class="qa-badge">' + done.length + '명 나눔 ›</span></summary>' +
      notice + writers + sum + '<div class="qa-h">나눔 질문</div>' + qaBlocks(P, list, wk) + '</details>';
  }
  // 말씀 화면: 은혜 칸 아래 「설교 요약 및 나눔 질문」, 이번 주 주보가 없으면 2주 안 이전 주보
  function qaBox(cur) {
    if (!isSunday(cur)) return '';
    var b = bulletinFor(cur); if (!b || !S.me || !S.me.approved) return '';
    var P = qaParts(b), wk = 'w' + b.date;
    var list = S.posts.filter(function (p) { return p.cat === 'qa' && p.vid === wk && !p.hidden && canSee(p); });
    var who = {}; list.forEach(function (x) { who[x.mine ? 'me' : x.author] = 1; });
    var sum = P.paras.length ? '<div class="qa-h">말씀 요약</div><p class="qa-p">' + esc(P.paras[0]) + '</p>' +
      (P.paras.length > 1 ? '<details class="qa-more"><summary>요약 더 보기</summary>' + P.paras.slice(1).map(function (x) { return '<p class="qa-p">' + esc(x) + '</p>'; }).join('') + '</details>' : '') : '';
    var open = S.qaOpen === wk || /[?&]q=1/.test(location.hash);
    return '<details class="card grace-box qa-box" id="mokQa" data-wk="' + wk + '"' + (open ? ' open' : '') + '><summary class="gb-sum"><b>📝 설교 요약 및 나눔 질문</b><span>' + Object.keys(who).length + '명 · 나누기 ›</span></summary>' +
      (b.date !== cur.date ? '<p class="qa-prev">📌 이번 주 주보가 올라오기 전이라 ' + md(b.date) + ' 주보의 나눔이에요</p>' : '') + sum +
      '<div class="qa-h">나눔 질문</div>' + qaBlocks(P, list, wk) + '</details>';
  }
  function bindQa() {
    var mqd = $('#mokQa'); if (!mqd) return;
    mqd.ontoggle = function () { S.qaOpen = mqd.open ? mqd.dataset.wk : null; save(); };
    if (/[?&]qa=1/.test(location.hash)) setTimeout(function () { window.scrollTo(0, mqd.getBoundingClientRect().top + window.scrollY - 70); }, 150);
    mqd.querySelectorAll('[data-gamen]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); react(b.dataset.gamen); route(); }; });
    mqd.querySelectorAll('[data-gdel]').forEach(function (b) { b.onclick = function (e) {
      e.preventDefault();
      if (!confirm('이 답을 지울까요? 되돌릴 수 없어요.')) return;
      var p = S.posts.filter(function (x) { return x.id === b.dataset.gdel; })[0]; if (!p) return;
      if (CLOUD) { put(YG.removePost(p), '지웠어요'); return; }
      S.posts = S.posts.filter(function (x) { return x !== p; }); save(); route();
    }; });
    mqd.querySelectorAll('.qa-write').forEach(function (w) { w.ontoggle = function () { if (w.open) { var t = w.querySelector('textarea'); if (t) t.focus({ preventScroll: true }); } }; });
    mqd.querySelectorAll('.qa-sc').forEach(function (sc) { sc.onclick = function (e) { var c = e.target.closest('[data-v]'); if (!c) return; sc.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); }); }; });
    mqd.querySelectorAll('.qa-qform').forEach(function (f) {
      f.onsubmit = function (e) {
        e.preventDefault();
        var t = f.t.value.trim(); if (!t) return;
        var on = f.querySelector('.qa-sc .on'), sc = on ? on.dataset.v : 'group', q = 'Q' + f.dataset.q;
        if (sc === 'group' && !S.me.group) { toast(CLOUD ? '아직 목장이 정해지지 않았어요.' : '목장방에서 목장을 먼저 골라 주세요.'); return; }
        var msg = (sc === 'all' ? '교회와' : '목장 식구들과') + ' 나눴어요 📝';
        S.qaOpen = f.dataset.vid; S.qaWriting = null;
        if (CLOUD) { f.querySelector('.btn').disabled = true; put(YG.addPost({ cat: 'qa', scope: sc, text: t, vid: f.dataset.vid, head: q }), msg); return; }
        S.posts.push({ id: 'p' + Date.now(), cat: 'qa', vid: f.dataset.vid, head: q, scope: sc, group: sc === 'group' ? S.me.group : undefined, author: S.me.name, text: t, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
        save(); toast(msg); route();
      };
    });
  }
  function postGrace(vid, scope, t, btn, after) {
    if (scope === 'me') { var l = graces(); l.unshift({ id: 'gr' + Date.now(), vid: vid, text: t, at: md(dayKey(new Date())) }); privSet(GKEY, l); toast('나만 보는 은혜로 저장했어요 🔒'); after ? after() : route(); return; }
    if (scope === 'group' && !S.me.group) { toast(CLOUD ? '아직 목장이 정해지지 않았어요.' : '목장방에서 목장을 먼저 골라 주세요.'); return; }
    var msg = scope === 'group' ? '목장 식구들과 은혜를 나눴어요 🏡' : '교회와 은혜를 나눴어요 ⛪';
    if (CLOUD) { if (btn) btn.disabled = true; put(YG.addPost({ cat: 'grace', scope: scope, text: t, vid: vid }), msg); return; }
    S.posts.unshift({ id: 'p' + Date.now(), cat: 'grace', vid: vid, scope: scope, group: scope === 'group' ? S.me.group : undefined, author: S.me.name, text: t, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
    save(); toast(msg); after ? after() : route();
  }
  function bindGrace() {
    bindQa();   // 은혜 칸 아래 「설교 요약 및 나눔 질문」
    var gbx = $('.grace-box:not(.qa-box)'); if (gbx) gbx.ontoggle = function () { S.graceOpen = gbx.open ? gbx.dataset.gvid : null; save(); };   // 펼친 채로 두기
    var f = $('#grForm'); if (!f) return;
    if (/[?&]g=1/.test(location.hash)) setTimeout(function () { var gb = $('.grace-box'); if (gb) { window.scrollTo(0, gb.getBoundingClientRect().top + window.scrollY - 70); f.t.focus({ preventScroll: true }); } }, 150);   // 홈에서 「나누기」로 오면 은혜 칸으로
    var vid = (location.hash.match(/[?&]v=([^&]+)/) || [])[1] || ((MEDIA.sunday || [])[0] || {}).videoId;
    var cur = $('.player iframe'); if (cur) { var m = cur.src.match(/embed\/([^?]+)/); if (m) vid = m[1]; }
    $('#grPick').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; $('#grPick').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); }); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var t = f.t.value.trim(); if (!t) return;
      postGrace(vid, $('#grPick .on').dataset.v, t, f.querySelector('.btn'));
    };
    document.querySelectorAll('[data-gamen]').forEach(function (b) { b.onclick = function () { react(b.dataset.gamen); route(); }; });
    document.querySelectorAll('[data-gdel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('이 나눔을 지울까요? 되돌릴 수 없어요.')) return;
        if (b.dataset.local) { privSet(GKEY, graces().filter(function (x) { return x.id !== b.dataset.gdel; })); route(); return; }
        var p = S.posts.filter(function (x) { return x.id === b.dataset.gdel; })[0]; if (!p) return;
        if (CLOUD) { put(YG.removePost(p), '지웠어요'); return; }
        S.posts = S.posts.filter(function (x) { return x !== p; }); save(); route();
      };
    });
  }
  function bindSermons() {
    var sn = $('#sNote'); if (sn) { var tmr; sn.oninput = function () { clearTimeout(tmr); tmr = setTimeout(function () { S.notes = S.notes || {}; if (sn.value.trim()) S.notes[sn.dataset.vid] = sn.value; else delete S.notes[sn.dataset.vid]; save(); var m = $('#sNoteMsg'); if (m) m.textContent = '저장했어요 ✓'; }, 500); }; }
    var sd = $('[data-sdone]'); if (sd) sd.onclick = function () { S.sermonDone = S.sermonDone || {}; var v = sd.dataset.sdone; if (S.sermonDone[v]) delete S.sermonDone[v]; else S.sermonDone[v] = dayKey(new Date()); save(); route(); if (S.sermonDone[v]) toast('이번 주 말씀을 들었어요 ▶️'); };   // 신앙 루틴 「이번 주 말씀」
    var b = $('[data-search]'), input = $('#sq');
    // 목록에서 누르면 맨 위 영상이 보이게 올리고 바로 재생 (나연 2026-12-18: 「아래 영상 클릭하면 재생이 안 돼」)
    document.querySelectorAll('#vlist a.vrow').forEach(function (a) {
      a.onclick = function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        PLAY = /[?&]v=/.test(a.getAttribute('href')); TAB_TOP = true;
        if (a.hash === location.hash) { e.preventDefault(); route(); }
      };
    });
    bindGrace();
    if (!b) return;
    b.onclick = function () { input.hidden = !input.hidden; if (!input.hidden) input.focus(); };
    input.oninput = function () {
      var v = input.value.trim().toLowerCase();
      document.querySelectorAll('#vlist .vrow').forEach(function (r) { r.hidden = v && r.dataset.s.indexOf(v) < 0; });
      var vm = $('#vmore'); if (vm && v) vm.open = true;
    };
  }

  // ---------- 소식 ----------
  function news(q) {
    var tab = ['jubo', 'mission', 'family'].concat(BOARD ? ['board'] : []).indexOf(q.tab) >= 0 ? q.tab : 'gong';   // 광고 칸은 주보와 겹쳐 뺌, 공지가 맨 앞 (나연 2026-12-26). 사진 칸은 빼고 선교 소식을 넣음 (나연 2026-11-25)
    renderTop({ title: '교회 소식', bell: true });
    // 게시판은 맨 끝, 파란색으로 다른 성격임을 보여 줌 (나연 2026-12-18)
    var html = '<div class="chips c5">' + [['gong', '공지'], ['jubo', '주보'], ['family', '교우 동정'], ['mission', '선교 소식'], ['board', '게시판']].map(function (t) { return '<a class="chip' + (t[0] === 'board' ? ' bd-chip' : t[0] === 'gong' ? ' nt-chip' : '') + (t[0] === tab ? ' on' : '') + '" href="#/news?tab=' + t[0] + '">' + t[1] + (t[0] === 'gong' && noticeUnread() ? '<i class="nt-dot"></i>' : '') + '</a>'; }).join('') + '</div>';
    var b = BULLETINS[0];
    if (tab === 'gong') {
      html += '<div class="nt-zone">' + noticeBody() + '</div>';
    } else if (tab === 'board') {
      html += '<div class="bd-zone">' + boardBody() + '</div>';
    } else if (tab === 'jubo') {
      html += b ? juboText(b) : '<p class="empty">아직 올라온 주보가 없어요.</p>';
    } else {
      html += tab === 'family' ? familyBody() : missionBody();   // 선교 소식 · 교우 동정
    }
    if (!S.alerts.notice) html += '<button class="card green" data-toggle-alert="notice" style="display:flex;justify-content:space-between;align-items:center;width:100%"><b style="color:var(--green-d)">🔔 새 소식 알림 받기</b><span class="tg"></span></button>';
    return html;
  }
  // ---------- 게시판 (나연 2026-12-17 시안): 목장 확인표·십계명처럼 오래 두고 찾아보는 것 ----------
  // 2026-12-18: 서버 묶음 'board'(schema.sql). 교인 모두 보고, 목사님·관리자만 올림. 예시 글은 시안에서만
  var BOARD = true;
  function boardSeed() {
    if (CLOUD) { S.board = S.board || []; return; }
    if (S.board) return;
    var now = Date.now(), day = 864e5;
    S.board = [
      { id: 'b1', pin: true, title: '목장 확인표', text: '목장 | 목자 | 모임\n' + DEMO_GROUPS.map(function (g) { return g.name.replace('목장', '') + ' | ' + g.leader + ' | ' + g.meet; }).join('\n') + '\n\n내 목장이 다르게 적혀 있으면 교역자께 말씀해 주세요.', img: '', ts: now - day },
      { id: 'b2', pin: true, title: '십계명', text: '1. 나 외에 다른 신을 두지 말라\n2. 우상을 만들지 말라\n3. 하나님의 이름을 망령되게 부르지 말라\n4. 안식일을 기억하여 거룩히 지키라\n5. 네 부모를 공경하라\n6. 살인하지 말라\n7. 간음하지 말라\n8. 도둑질하지 말라\n9. 거짓 증거하지 말라\n10. 네 이웃의 것을 탐내지 말라', img: '', ts: now - 20 * day },
      { id: 'b3', pin: false, title: '교회 차량 시간표 (예시)', text: '출발 | 장소\n오전 10:10 | 역 2번 출구 앞\n오전 10:20 | 아파트 정문 앞\n오전 10:30 | 교회 도착', img: '', ts: now - 9 * day },
    ];
  }
  function boardList() { boardSeed(); return S.board.slice().sort(function (a, b) { return (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.ts - a.ts; }); }
  function boardNew(x) { return Date.now() - x.ts < 7 * 864e5; }
  function boardIcon(x) { return x.img ? '<img src="' + esc(x.img) + '" alt="">' : /\S \| \S/.test(x.text) ? '📋' : '📜'; }
  function boardText(s) {   // 「가 | 나 | 다」 처럼 적은 줄은 표로 (첫 줄 = 제목 줄), 나머지는 글 그대로
    var out = '', rows = [];
    function flush() {
      if (!rows.length) return;
      out += '<div class="bd-wrap"><table class="bd-table">' + rows.map(function (r, i) { var c = i ? 'td' : 'th'; return '<tr>' + r.map(function (x) { return '<' + c + '>' + esc(x) + '</' + c + '>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; rows = [];
    }
    String(s || '').split('\n').forEach(function (l) {
      if (/\S \| \S/.test(l)) { rows.push(l.split('|').map(function (x) { return x.trim(); })); return; }
      flush(); if (l.trim()) out += '<p>' + inl(l) + '</p>';
    });
    flush(); return out;
  }
  function boardRow(x) {
    var line = String(x.text || '').split('\n')[0], sub = /\S \| \S/.test(line) ? '표로 보기' : line || '사진 보기';
    return '<a class="card bd-item" href="#/board/' + esc(x.id) + '"><span class="bd-ic">' + boardIcon(x) + '</span><span class="bd-tx"><b>' + esc(x.title) + (boardNew(x) ? ' <i>새 글</i>' : '') + '</b><small>' + esc(sub) + ' · ' + md(dayKey(new Date(x.ts))) + '</small></span><span class="bd-go">›</span></a>';
  }
  function boardBody() {
    var l = boardList(), pin = l.filter(function (x) { return x.pin; }), etc = l.filter(function (x) { return !x.pin; });
    return (S.admin && ['admin', 'pastor'].indexOf(S.adminRole || 'admin') >= 0 ? '<a class="btn ghost" href="#/admin/board">✏️ 게시판에 올리기</a>' : '') +
      (pin.length ? '<div class="sec-title"><b>📌 늘 보는 자료</b></div>' + pin.map(boardRow).join('') : '') +
      (etc.length ? '<div class="sec-title"><b>그 밖의 게시물</b></div>' + etc.map(boardRow).join('') : '') +
      (l.length ? '' : '<p class="empty">아직 올라온 게시물이 없어요.</p>');
  }
  function boardDetail(id) {
    var x = boardList().filter(function (y) { return y.id === id; })[0];
    renderTop({ back: '게시판', white: true });
    if (!BOARD || !x) return '<p class="empty">게시물을 찾을 수 없어요.</p>';
    return '<div class="card bd-zone"><div class="label">' + (x.pin ? '📌 늘 보는 자료 · ' : '') + md(dayKey(new Date(x.ts))) + '</div><div class="h1" style="margin:4px 0 12px">' + esc(x.title) + '</div>' +
      (x.img ? '<a href="' + esc(x.img) + '" data-zoom="' + esc(x.img) + '"><img class="bd-img" src="' + esc(x.img) + '" alt="' + esc(x.title) + '"></a><p class="sub" style="text-align:center">🔍 누르면 크게 보여요</p>' : '') +
      '<div class="bd-body">' + boardText(x.text) + '</div></div>';
  }
  function homeBoard() {   // 홈: 새 게시물이 있을 때만 한 줄, 읽으면 사라짐
    if (!BOARD) return '';
    var x = boardList().filter(function (y) { return boardNew(y) && !(S.boardRead || {})[y.id]; })[0];
    return x ? '<a class="card bd-home" href="#/board/' + esc(x.id) + '"><span>📌</span><b>' + esc(x.title) + '</b><small>게시판 새 글</small><span class="bd-go">›</span></a>' : '';
  }
  var bdShot = '';
  function adminBoard() {
    adminTop(1); bdShot = '';
    return '<form class="card" id="bdForm" style="display:flex;flex-direction:column;gap:12px"><b>게시판에 올리기</b>' +
        '<label class="field"><span>제목</span><input name="title" maxlength="30" required placeholder="예: 목장 확인표"></label>' +
        '<label class="ph-photo"><input type="file" accept="image/*" id="bdFile" hidden><span id="bdPrev">📷 사진 올리기 (선택)</span></label>' +
        '<label class="field"><span>내용 (사진만 올려도 돼요)</span><textarea name="text" rows="6" maxlength="3000" placeholder="글을 그대로 적어 주세요.&#10;&#10;표로 보이게 하려면 이렇게 적어요.&#10;목장 | 목자 | 모임&#10;소망 | 홍길동 | 금요일 저녁 7:30"></textarea></label>' +
        '<label class="check"><input type="checkbox" name="pin" checked>📌 「늘 보는 자료」로 맨 위에 두기</label>' +
        '<div class="note">전화번호나 주소 같은 개인정보는 올리지 않아요. 등록 교인은 모두 볼 수 있어요.</div><button class="btn">올리기</button></form>' +
      '<div class="sec-title"><b>올린 게시물 ' + boardList().length + '</b></div>' + boardList().map(function (x) {
        return '<div class="card"><b>' + (x.pin ? '📌 ' : '') + esc(x.title) + '</b><div class="row" style="margin-top:8px"><button class="btn small ghost" data-bdpin="' + esc(x.id) + '">' + (x.pin ? '고정 풀기' : '📌 고정') + '</button><button class="btn small ghost" data-bddel="' + esc(x.id) + '">지우기</button></div></div>';
      }).join('');
  }
  function bindBoard() {
    var f = $('#bdForm'); if (!f) return;
    $('#bdFile').onchange = function () { var x = this.files[0]; if (x) shrinkPhoto(x, function (u) { if (!u) return toast('이 사진은 열 수 없어요.'); bdShot = u; $('#bdPrev').innerHTML = '<img src="' + u + '" alt="" style="max-height:140px;border-radius:10px">'; }, true); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var d = { id: 'b' + Date.now(), title: f.title.value.trim(), text: f.text.value.trim(), img: bdShot, pin: f.pin.checked, ts: Date.now() };
      if (!d.title) return toast('제목을 적어 주세요.');
      if (!d.text && !d.img) return toast('사진이나 내용을 넣어 주세요.');
      if (CLOUD) {
        var go = f.querySelector('.btn'); go.disabled = true;
        YG.addBoard({ title: d.title, text: d.text, img: d.img, pin: d.pin }).then(function () { toast('게시판에 올렸어요 📌'); location.hash = '#/news?tab=board'; }, function (er) { console.warn(er); go.disabled = false; toast('올리지 못했어요. 인터넷 연결을 확인해 주세요.'); });
        return;
      }
      S.board.push(d); save(); toast('게시판에 올렸어요 📌'); location.hash = '#/news?tab=board';
    };
    var find = function (id) { return S.board.filter(function (x) { return x.id === id; })[0]; };
    document.querySelectorAll('[data-bdpin]').forEach(function (b) { b.onclick = function () { var x = find(b.dataset.bdpin); if (!x) return; if (CLOUD) { put(YG.pinBoard(x, !x.pin)); return; } x.pin = !x.pin; save(); route(); }; });
    document.querySelectorAll('[data-bddel]').forEach(function (b) { b.onclick = function () { if (!confirm('이 게시물을 지울까요? 되돌릴 수 없어요.')) return; if (CLOUD) { var dx = find(b.dataset.bddel); if (dx) put(YG.delBoard(dx), '지웠어요'); return; } S.board = S.board.filter(function (x) { return x.id !== b.dataset.bddel; }); save(); route(); }; });
  }
  function newsDetail(i) {
    var n = bulletinNews()[i];
    renderTop({ back: '소식', white: true });
    if (!n) return '<p class="empty">소식을 찾을 수 없어요.</p>';
    return '<div class="card"><div class="label">' + (BULLETINS[0] ? md(BULLETINS[0].date) + ' 광고' : '광고') + '</div><div class="h1" style="margin:4px 0 12px">' + inl(n.t) + '</div><ul class="news-body">' + lines(n.b).map(function (l) { return '<li>' + inl(l) + '</li>'; }).join('') + '</ul>' +
      // 광고 포스터 (주보 만들기에서 넣은 것). 누르면 원본 크기로 (나연 2026-11-26)
      (n.poster ? '<a class="news-poster" href="' + esc(DATA_ROOT + n.poster) + '" data-zoom="' + esc(DATA_ROOT + n.poster) + '"><img src="' + esc(DATA_ROOT + n.poster) + '" alt="' + esc(String(n.t).replace(/\*\*/g, '')) + ' 포스터"><small>🔍 눌러서 크게 보기</small></a>' : '') + '</div>';
  }

  // ---------- 나눔 ----------
  function gate() {
    if (CLOUD) return cloudGate();
    renderTop({ brand: true });
    if (S.me && !S.me.approved) {
      return '<div class="card green" style="text-align:center;padding:26px 18px"><div style="font-size:2.2rem">⏳</div><div class="h2" style="color:var(--green-d)">승인을 기다리고 있어요</div><p class="sub" style="color:#55705f;margin-top:4px">' + esc(S.me.name) + '님, ' + APPROVER + '가 등록 교인인지 확인하면 알림으로 알려 드릴게요.</p></div>' +
        '<div class="note"><b>시안 안내</b> 실제로는 ' + APPROVER + '가 승인해요. 지금은 아래 버튼으로 바로 승인해 볼 수 있어요.</div>' +
        '<button class="btn" data-approve>시안: 바로 승인하기</button><button class="btn ghost" data-logout>처음부터 다시</button>';
    }
    return '<div class="card green" style="text-align:center;padding:20px"><img src="logo-mark.svg" alt="" style="height:46px;margin:0 auto 8px"><div class="slogan">' + SENTENCE + '</div><div class="h2" style="color:var(--green-d)">등록 교인만 쓰는 예그린교회 앱이에요</div><div class="sub" style="color:#55705f">가입하면 ' + APPROVER + '가 확인한 뒤 열려요</div></div>' +
      '<div id="loginBtns" style="display:flex;flex-direction:column;gap:10px"><button class="btn" data-login>휴대폰 번호로 시작하기</button><p class="sub" style="text-align:center">휴대폰 번호와 숫자 4자리 비밀번호로 가입해요</p></div>' +
      '<form id="joinForm" class="card" style="display:none;flex-direction:column;gap:12px">' +
        '<div class="h2">처음 한 번만 입력해요</div>' +
        '<label class="field"><span>이름</span><input name="name" maxlength="12" required placeholder="예: 홍길동"></label>' +
        '<label class="field"><span>휴대폰 번호</span><input name="phone" inputmode="tel" maxlength="13" placeholder="010-0000-0000"></label>' +
        '<label class="field"><span>비밀번호 정하기 (숫자 4자리)</span><input name="pin" type="password" inputmode="numeric" maxlength="4" placeholder="시안에서는 아무 숫자나 괜찮아요"></label>' +
        '<label class="check"><input type="checkbox" required>개인정보 수집·이용 동의 (필수)</label>' +
        '<label class="check"><input type="checkbox" required>민감정보(신앙) 처리 동의 (필수)</label>' +
        '<button class="btn">승인 요청하기</button></form>';
  }
  // ----- 서버 모드 가입·로그인: 휴대폰 번호 + 숫자 4자리(2026-11-29부터, 예전 6자리 계정도 로그인됨), 간사님 승인 뒤 열림 -----
  var gateMode = 'login';
  function cloudGate() {
    renderTop({ brand: true });
    if (S.cloudError) return '<div class="card" style="text-align:center;padding:26px 18px"><div style="font-size:2rem">📡</div><div class="h2">' + esc(S.cloudError) + '</div></div><button class="btn" data-reload>다시 열기</button>';
    if (!S.cloudReady) return '<div class="card" style="text-align:center;padding:40px 18px"><img src="logo-mark.svg" alt="" style="height:46px;margin:0 auto 10px"><p class="sub">불러오는 중…</p></div>';
    var me = S.me;
    if (me && (me.status === 'pending' || me.missing)) {
      return '<div class="card green" style="text-align:center;padding:26px 18px"><div style="font-size:2.2rem">⏳</div><div class="h2" style="color:var(--green-d)">승인을 기다리고 있어요</div><p class="sub" style="color:#55705f;margin-top:4px">' + esc(me.name || '') + (me.name ? '님, ' : '') + APPROVER + '가 등록 교인인지 확인하면 바로 열려요. 이 화면을 닫아 두셔도 돼요.</p></div>' +
        '<button class="btn ghost" data-logout>다른 번호로 로그인</button>';
    }
    if (me && (me.status === 'denied' || me.status === 'removed')) {
      return '<div class="card" style="text-align:center;padding:26px 18px"><div style="font-size:2rem">🙏</div><div class="h2">예그린교회 등록 교인만 쓰는 앱이에요</div><p class="sub" style="margin-top:6px">궁금한 점은 교회(032-561-0623)로 연락해 주세요.</p></div><button class="btn ghost" data-logout>처음으로</button>';
    }
    var join = gateMode === 'join';
    var phone = '<label class="field"><span>휴대폰 번호</span><input name="phone" type="tel" inputmode="numeric" autocomplete="tel" maxlength="13" required placeholder="010-0000-0000"></label>';
    var pin = '<label class="field"><span>' + (join ? '비밀번호 정하기 (숫자 4자리)' : '비밀번호 (숫자 4자리)') + '</span><input name="pin" type="password" inputmode="numeric" pattern="' + (join ? '[0-9]{4}' : '[0-9]{4}|[0-9]{6}') + '" maxlength="' + (join ? 4 : 6) + '" autocomplete="' + (join ? 'new-password' : 'current-password') + '" required></label>';
    return '<div class="card green" style="text-align:center;padding:20px"><img src="logo-mark.svg" alt="" style="height:46px;margin:0 auto 8px"><div class="slogan">' + SENTENCE + '</div><div class="h2" style="color:var(--green-d)">등록 교인만 쓰는 예그린교회 앱이에요</div><div class="sub" style="color:#55705f">처음이면 가입하고, ' + APPROVER + '가 확인하면 열려요</div></div>' +
      '<div class="seg"><a href="#" data-gm="login"' + (join ? '' : ' class="on"') + '>로그인</a><a href="#" data-gm="join"' + (join ? ' class="on"' : '') + '>처음이에요 (가입)</a></div>' +
      '<form id="authForm" class="card" style="display:flex;flex-direction:column;gap:12px" novalidate>' +
        (join ? '<label class="field"><span>이름</span><input name="name" maxlength="12" required autocomplete="name" placeholder="예: 홍길동"></label>' : '') +
        phone + pin +
        (join ? '<label class="field"><span>비밀번호 한 번 더</span><input name="pin2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" required></label>' +
          '<details class="sub"><summary style="cursor:pointer">개인정보는 이렇게 써요</summary><p style="margin-top:6px">이름·휴대폰 번호·목장은 교인 확인과 앱 이용에만 써요. 나눔에 쓴 기도제목 같은 신앙 정보는 고른 범위(목사님께만·우리 목장·교회 전체)에만 보여요. 「나만 보기」 기도와 감사 기도는 서버에 올라가지 않아요. 교회를 떠나면 정보를 지워요.</p></details>' +
          '<label class="check"><input type="checkbox" name="a1" required>개인정보 수집·이용 동의 (필수)</label>' +
          '<label class="check"><input type="checkbox" name="a2" required>민감정보(신앙) 처리 동의 (필수)</label>' : '') +
        '<p class="sub" id="authMsg" style="color:var(--red);min-height:1em"></p>' +
        '<button class="btn" id="authBtn">' + (join ? '가입하고 승인 요청하기' : '로그인') + '</button>' +
        (join ? '' : '<p class="sub" style="text-align:center">비밀번호를 잊으셨으면 ' + APPROVER + '께 말씀해 주세요.</p>') +
      '</form>';
  }
  function bindCloudGate() {
    document.querySelectorAll('[data-gm]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); gateMode = a.dataset.gm; route(); }; });
    var f = $('#authForm');
    if (!f) return;
    f.onsubmit = function (e) {
      e.preventDefault();
      var msg = $('#authMsg'), btn = $('#authBtn'), join = gateMode === 'join';
      var phone = f.phone.value.replace(/\D/g, ''), pin = f.pin.value.trim();
      function say(t) { msg.textContent = t; }
      if (join && !f.name.value.trim()) return say('이름을 적어 주세요.');
      if (!/^01\d{8,9}$/.test(phone)) return say('휴대폰 번호를 확인해 주세요. (예: 010-1234-5678)');
      if (join ? !/^\d{4}$/.test(pin) : !/^(\d{4}|\d{6})$/.test(pin)) return say('비밀번호는 숫자 4자리예요.');
      if (join && pin !== f.pin2.value.trim()) return say('비밀번호 두 칸이 서로 달라요.');
      if (join && /^(\d)\1{3}$|^1234$|^4321$/.test(pin) && f.dataset.easy !== pin) { f.dataset.easy = pin; return say('쉬운 비밀번호예요(같은 숫자·연속 숫자). 그래도 쓰시려면 가입 버튼을 한 번 더 눌러 주세요.'); }
      if (join && (!f.a1.checked || !f.a2.checked)) return say('필수 동의에 체크해 주세요.');
      btn.disabled = true; say('');
      var p = join ? YG.join({ name: f.name.value.trim(), phone: phone, pin: pin })   /* 목장은 가입 때 묻지 않고 교회가 정해 줌 (나연 2026-11-25) */ : YG.login(phone, pin);
      p.then(function () { if (join) toast('가입 신청을 보냈어요 🙏'); }, function (err) { btn.disabled = false; say(YG.authMessage(err)); });
    };
  }

  function bindGate() {
    if (CLOUD) return bindCloudGate();
    document.querySelectorAll('[data-login]').forEach(function (b) {
      b.onclick = function () { $('#loginBtns').style.display = 'none'; $('#joinForm').style.display = 'flex'; $('#joinForm input').focus(); };
    });
    var f = $('#joinForm');
    if (f) f.onsubmit = function (e) {
      e.preventDefault();
      S.me = { name: f.name.value.trim(), group: '', approved: false };
      save(); route();
    };
    var a = $('[data-approve]');
    if (a) a.onclick = function () {
      S.me.approved = true; save();
      location.hash = '#/';
      receive({ kind: 'notice', title: '예그린교회 앱이 열렸어요', body: S.me.name + '님, 승인되었어요. 환영합니다!', url: '#/' });
      route();
    };
  }

  function canSee(p) {
    if (p.scope === 'group' && p.group === null && !CLOUD) return true;   // 시안 예시 목장 글은 목장을 안 골라도 보이게
    if (p.scope === 'group') return !!S.me.group &&(p.group === null || p.group === S.me.group);
    if (p.scope === 'pastor') return !!p.mine || (CLOUD ? S.me.role === 'pastor' : !!S.admin && S.adminRole === 'pastor');   // 시안에서도 목사님 역할이면 보임
    if (p.scope === 'sg') return isStaffMe() || (S.me.sgs || []).indexOf(p.group) >= 0;   // 소모임 글
    if (p.scope === 'qt') return !CLOUD || !!S.me.qt || S.me.role === 'admin' || S.me.role === 'pastor';   // 큐티 모임 (목장과 따로)
    return true;
  }
  // ---------- 이야기 나눔 사진 (2027-01-01, 신창하 목자님 요청): 목록엔 3장, 누르면 모두 보기, 또 누르면 크게 ----------
  function picAt(p, i, small, tag, more) {   // data-pic 을 적어 두면 화면에 보일 때 받아 옴
    var n = YG.picName(p, i, small);
    return tag === 'img' ? '<img alt="사진 ' + i + '" data-pic="' + esc(n) + '">' : '<i class="pc" data-pic="' + esc(n) + '">' + (more || '') + '</i>';
  }
  function collage(p) {
    if (!CLOUD || !p.album || !p.pics) return '';
    var n = Math.min(3, p.pics), h = '';
    for (var i = 1; i <= n; i++) h += picAt(p, i, 1, '', i === 3 && p.pics > 3 ? '<b>+' + (p.pics - 3) + '</b>' : '');
    return '<div class="pcol pcol' + n + '" role="button" aria-label="사진 ' + p.pics + '장 보기" data-album="' + esc(p.id) + '" data-n="' + p.pics + '">' + h + '</div>';
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-album]'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    location.hash = '#/album/' + a.dataset.album + (a.dataset.n === '1' ? '?i=1' : '');
  }, true);
  function picShow(el) {
    var n = el.dataset.pic; if (el.dataset.on === n) return; el.dataset.on = n;
    function set(u) { el.classList.remove('bad'); if (el.tagName === 'IMG') el.src = u; else el.style.backgroundImage = 'url(' + u + ')'; }
    var u = YG.picHas(n); if (u) return set(u);
    YG.pic(n).then(set, function () { el.classList.add('bad'); el.dataset.on = ''; });
  }
  if (CLOUD && window.IntersectionObserver) {
    var picIO = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { picIO.unobserve(x.target); picShow(x.target); } }); }, { rootMargin: '250px' });
    new MutationObserver(function () {
      document.querySelectorAll('[data-pic]:not([data-see])').forEach(function (el) { el.dataset.see = 1; if (YG.picHas(el.dataset.pic)) picShow(el); else picIO.observe(el); });
    }).observe($('#view'), { childList: true, subtree: true });
  }
  var PV = { id: '', i: 1 };   // 크게 보는 사진 (새 글이 들어와 화면을 다시 그려도 보던 자리 그대로)
  function albumPage(id, q) {
    var p = S.posts.filter(function (x) { return x.id === id; })[0];
    renderTop({ back: '나눔', white: true, right: p && p.pics ? '<b style="font-size:.95rem">사진 ' + p.pics + '장</b>' : '' });
    if (!p || !p.album || p.hidden || !canSee(p)) return '<p class="empty">사진을 찾을 수 없어요.</p>';
    var g = '', big = '', st = '', i, v = Math.min(p.pics, parseInt(q.i, 10) || 0);
    for (i = 1; i <= p.pics; i++) g += '<a class="pc" href="#/album/' + esc(id) + '?i=' + i + '" aria-label="사진 ' + i + ' 크게 보기" data-pic="' + esc(YG.picName(p, i, 1)) + '"></a>';
    if (v > 0) {
      if (PV.id !== id || !PV.on) PV = { id: id, i: v, on: 1 };
      for (i = 1; i <= p.pics; i++) { big += '<div>' + picAt(p, i, 0, 'img') + '</div>'; st += '<button type="button" class="pc" data-pv="' + i + '" aria-label="사진 ' + i + '" data-pic="' + esc(YG.picName(p, i, 1)) + '"></button>'; }
    } else PV.on = 0;
    return '<div><b>' + esc(p.author) + '</b> <span class="sub">' + esc(p.at) + '</span>' + (p.text ? '<p style="margin:4px 0 0;white-space:pre-wrap;overflow-wrap:anywhere">' + esc(p.text) + '</p>' : '') + '</div><div class="pgrid">' + g + '</div>' +
      '<a class="btn ghost" href="#/post/' + esc(id) + '">💬 댓글 ' + p.comments.length + ' · 글 보기</a>' +
      (v > 0 ? '<div class="pview"><div class="pv-top"><button type="button" data-pvx>✕ 닫기</button><span><b id="pvN"></b> / ' + p.pics + '</span></div><div class="pv-s" id="pvS">' + big + '</div>' +
        (p.pics > 1 ? '<button type="button" class="pv-a" style="left:8px" data-pvm="-1" aria-label="이전 사진">‹</button><button type="button" class="pv-a" style="right:8px" data-pvm="1" aria-label="다음 사진">›</button><div class="pv-t" id="pvT">' + st + '</div>' : '') + '</div>' : '');
  }
  function bindAlbum() {
    var s = $('#pvS'); if (!s) return;
    var tm;
    function mark() {
      $('#pvN').textContent = PV.i;
      document.querySelectorAll('[data-pv]').forEach(function (b) { var on = +b.dataset.pv === PV.i; b.classList.toggle('on', on); if (on) { var t = $('#pvT'); t.scrollLeft = b.offsetLeft - t.clientWidth / 2 + 28; } });
    }
    function to(i, soft) { PV.i = Math.max(1, Math.min(s.children.length, i)); s.scrollTo({ left: (PV.i - 1) * s.clientWidth, behavior: soft ? 'smooth' : 'auto' }); mark(); }
    to(PV.i);
    s.onscroll = function () { clearTimeout(tm); tm = setTimeout(function () { var i = Math.round(s.scrollLeft / s.clientWidth) + 1; if (i !== PV.i) { PV.i = i; mark(); } }, 80); };
    document.querySelectorAll('[data-pvm]').forEach(function (b) { b.onclick = function () { to(PV.i + Number(b.dataset.pvm), true); }; });
    document.querySelectorAll('[data-pv]').forEach(function (b) { b.onclick = function () { to(+b.dataset.pv); }; });
    $('[data-pvx]').onclick = function () { if (history.length > 1) history.back(); else location.hash = '#/album/' + PV.id; };
  }
  // 올리기 전에 줄이기: 크게 볼 사진 120KB, 목록에 보일 작은 사진 25KB 안쪽 (무료 용량 아껴 쓰기)
  function shrinkPic(file, cb) {
    var u = URL.createObjectURL(file), im = new Image();
    function make(max, lim, q, next) {
      var s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s));
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(function (b) { var k = b && b.size > lim; if (!k) return next(b); if (q > .45) make(max, lim, q - .1, next); else if (max > 300) make(Math.round(max * .8), lim, .6, next); else next(b); }, 'image/jpeg', q);
    }
    im.onload = function () { make(1280, 120000, .74, function (b) { make(420, 25000, .66, function (t) { URL.revokeObjectURL(u); cb(b && t ? { big: b, small: t, url: URL.createObjectURL(t) } : null); }); }); };
    im.onerror = function () { URL.revokeObjectURL(u); cb(null); };
    im.src = u;
  }
  function postCard(p, clamp) {
    if (p.hidden) return '<div class="card sub">신고되어 운영자 확인을 기다리는 글이에요.</div>';
    return '<a class="card post' + (clamp ? ' clamp' : '') + (p.notice ? ' green pin' : '') + '" href="#/post/' + esc(p.id) + '">' +
      (p.notice ? '<span class="tag" style="background:#fff">📌 공지</span> <b>' + esc(p.text.split('.')[0]) + '</b><p class="sub" style="color:#55705f;margin-top:4px">' + esc(p.text) + '</p>' :
      '<div class="who"><div><b>' + esc(p.author) + ' <span class="tag">' + (p.head && headOf(p.head) ? headOf(p.head)[2] + ' ' + esc(headOf(p.head)[1]) : p.scope === 'sg' && p.cat === 'group' ? (function (g) { var K = sgKind(g && g.kind); return K[1] + ' ' + (K[0] === 'etc' ? '소모임' : K[2]); })(sgOf(p.group)) : CATS[p.cat]) + '</span>' + (p.scope === 'pastor' ? ' <span class="tag lock">🔒 목사님께만</span>' : '') + (p.diary ? ' <span class="tag gold">감사 기도</span>' : '') + (p.answered ? ' <span class="tag gold">🙌 응답됐어요</span>' : '') + '</b><div class="sub">' + esc(p.at) + '</div></div></div>' +
      (p.text || !p.album ? '<p class="text">' + esc(p.text) + '</p>' : '<div style="height:10px"></div>') + collage(p) + (p.img ? '<img class="post-img" src="' + esc(p.img) + '" alt="" loading="lazy">' : '') +
      '<span class="rx' + (p.reacted ? ' on' : '') + '" data-react="' + esc(p.id) + '">' + (p.cat === 'pray' ? (p.head ? '🙏 함께 기도했어요' : '🙏 기도했어요') : '🙌 아멘') + ' ' + p.count + '</span> <span class="rx">💬 ' + p.comments.length + '</span>') + '</a>';
  }
  function segs(on) {
    return '<div class="seg">' + [['church', '교회 나눔'], ['group', '목장방'], ['prayer', '기도'], ['bible', '성경']]   /* 기도 공간 → 기도, 성경과 자리 바꿈 (나연 2026-12-05) */.map(function (s) { return '<a href="#/talk/' + s[0] + '"' + (s[0] === on ? ' class="on"' : '') + '>' + s[1] + '</a>'; }).join('') + '</div>';
  }
  function talk(sub, q) {
    if (!S.me || !S.me.approved) return gate();
    sub = sub || 'church';
    renderTop({ title: '나눔', right: '<a class="icon-btn" href="#/write?k=' + (sub === 'prayer' ? 'pray' : sub === 'bible' ? (q && q.s === 'pil' ? 'qt' : 'word') : 'group') + '&to=' + (sub === 'group' ? 'group' : 'all') + '" aria-label="글쓰기">' + svg('pen', 2) + '</a>', bell: true });
    if (sub === 'diary') { sub = 'prayer'; q = { p: 'vow', c: 'thanks' }; }   // 감사 챌린지 탭은 기도 공간 「감사 기도」로 합침 (2026-11-25)
    if (sub === 'prayer') return segs(sub) + prayerRoom(q);
    if (sub === 'bible') return segs(sub) + bibleRoom(q);
    if (sub === 'group') { setTimeout(gpRemind, 0); return segs(sub) + groupRoom(q); }
    var f = q.cat === 'pray' || q.cat === 'grace' ? 'all' : q.cat || 'all';   // 설교 은혜는 나눔에서 뺌, 말씀 페이지에만 (나연 2026-12-05)
      // 기도제목 칩은 뺌: 기도는 기도 공간에서 (전체 목록에는 계속 나옴, 나연 2026-11-26)
    var list = S.posts.filter(function (p) { return p.scope !== 'group' && p.scope !== 'qt' && p.scope !== 'sg' && p.cat !== 'grace' && p.cat !== 'qa' && canSee(p) && (f === 'all' || p.cat === f || p.notice); });
    list.sort(function (a, b) { return (b.notice ? 1 : 0) - (a.notice ? 1 : 0); });
    var ser = (MEDIA.sunday || [])[0];
    var graceTop = false && ser ? '<a class="card grace" href="#/sermons?v=' + ser.videoId + '&g=1"><div class="label" style="color:#cfe3d6">이번 주 설교 · ' + md(ser.date) + '</div><b>' + esc(ser.title) + '</b><div style="font-size:.88rem;opacity:.85;margin-top:4px">이 설교로 받은 은혜와 이번 주 적용을 나눠 주세요 ✎</div></a>' : '';
    return segs(sub) + '<div class="chips">' + [['all', '전체'], ['word', '말씀 묵상']].map(function (c) { return '<a class="chip' + (c[0] === f ? ' on' : '') + '" href="#/talk/church?cat=' + c[0] + '">' + c[1] + '</a>'; }).join('') + '</div>' +
      graceTop + (list.map(function (p) { return postCard(p, true); }).join('') || '<p class="empty">아직 글이 없어요.</p>');
  }
  // ---------- 목장 기도제목 (나연 2026-11-25) ----------
  // 목자가 목장 모임 때 식구들 기도제목을 올림(글 또는 사진) → 목사님이 모든 목장의 중보기도 제목을 봄
  // 한 주 = 월~주일, 주일 날짜가 그 주의 이름. 주일이 지났는데 안 올렸으면 목자에게 알림
  // 글은 cat 'gpray' · scope 'group' · week · items[{n 이름, t 기도제목}] · img(선택)
  function gpWeek(d) {   // d가 속한 주의 주일 날짜
    d = new Date(d || new Date()); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + (7 - d.getDay()) % 7);
    return dayKey(d);
  }
  function gpPrevWeek() { var d = new Date(); d.setDate(d.getDate() - 7); return gpWeek(d); }
  function gpRange(wk) { var e = new Date(wk + 'T00:00:00'), s = new Date(e); s.setDate(s.getDate() - 6); return (s.getMonth() + 1) + '/' + s.getDate() + ' ~ ' + (e.getMonth() + 1) + '/' + e.getDate(); }
  function gpOf(group, wk) { return S.posts.filter(function (p) { return p.cat === 'gpray' && p.head !== 'mine' && p.group === group && p.week === wk && !p.hidden; })[0] || null; }
  // 목원이 스스로 남긴 한 줄: head 'mine' (목사님 의견 2026-12-21). 한 사람에 하나, 새로 쓴 것이 먼저
  function gpMineAll(group, wk) {
    var seen = {};
    return S.posts.filter(function (p) { return p.cat === 'gpray' && p.head === 'mine' && p.group === group && p.week === wk && !p.hidden && (p.items || [])[0]; })
      .filter(function (p) { var k = p.uid || p.author; if (seen[k]) return false; seen[k] = 1; return true; });
  }
  function gpMineMe(group, wk) { return gpMineAll(group, wk).filter(function (p) { return p.mine; })[0] || null; }
  function gpLast(group, wk) { return S.posts.filter(function (p) { return p.cat === 'gpray' && p.head !== 'mine' && p.group === group && p.week < wk && !p.hidden; }).sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); })[0] || null; }
  function gpPast(group, skip) {   // 지난 기도제목: 주마다 접어 둠 (목장방·목사님 화면 함께 씀, 나연 2026-12-22)
    var by = {}; S.posts.forEach(function (p) { if (p.cat === 'gpray' && p.group === group && !p.hidden && p.week && skip.indexOf(p.week) < 0) (by[p.week] = by[p.week] || []).push(p); });
    var wks = Object.keys(by).sort().reverse(); if (!wks.length) return '';
    return '<details class="gp-past"><summary>📖 지난 기도제목 보기 · ' + wks.length + '주</summary>' + wks.map(function (w) {
      var p = gpOf(group, w), last = p || by[w][0];
      return '<details class="gp-week gp-wk"><summary>' + gpDay(last) + '에 나눈 기도제목</summary>' + gpList(p, gpMineAll(group, w)) + '</details>'; }).join('') + '</details>';
  }
  function gpFresh(group) { return S.posts.some(function (p) { return p.cat === 'gpray' && p.head !== 'mine' && p.group === group && !p.hidden && (p.week === gpWeek() || p.ts > Date.now() - 7 * 864e5); }); }   // 최근 7일 안에 목자님이 올렸는지
  function gpDay(p) { var d = new Date(p.ts || p.week + 'T00:00:00'); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
  function gpRx(p) { return '<button type="button" class="rx gp-rx' + (p.reacted ? ' on' : '') + '" data-react="' + esc(p.id) + '" aria-label="기도했어요">🙏 ' + (p.reacted ? '기도했어요' : '기도하기') + (p.count ? ' · ' + p.count + '명' : '') + '</button>'; }
  function amLeaderOf(group) {
    if (!S.me || !S.me.approved) return false;
    if (!CLOUD) return true;   // 시안: 누구나 써 볼 수 있게 (실제로는 목자만)
    return S.me.group === group && ['leader', 'admin', 'pastor'].indexOf(S.me.role) >= 0;
  }
  function gpSeed() {   // 시안: 몇 목장은 이미 올린 모습
    if (CLOUD || S.gpSeed) return;
    S.gpSeed = 1;
    var wk = gpPrevWeek();
    [['소망목장', '박한결', [['서지안', '이직 준비 중, 길을 열어 주세요'], ['임도윤', '아버지 건강 회복'], ['강나래', '아이들 학교 적응']]],
     ['사랑목장', '이다정', [['홍새벽', '새벽기도 꾸준히 나가도록'], ['배온유', '가정의 평안'], ['노하은', '수술 후 회복']]],
     ['청년목장', '강하준', [['류민준', '취업 면접'], ['마서진', '신앙 공동체에 잘 정착하도록']]]].forEach(function (g, i) {
      S.posts.push({ id: 'gp' + i, cat: 'gpray', scope: 'group', group: g[0], week: wk, author: g[1], lead: g[1], items: g[2].map(function (x) { return { n: x[0], t: x[1] }; }), text: '', at: '지난주', count: 0, reacted: false, comments: [] });
    });
    save();
  }
  function gpList(p, own) {   // p: 목자님이 올린 것(없을 수 있음), own: 목원이 스스로 남긴 줄
    own = (own || []).slice(); p = p || { items: [] };
    var li = function (n, t, mine) { return '<li><b>' + esc(n) + (p.lead && n === p.lead ? '<em class="gp-lead">목자</em>' : '') + '</b><span>' + esc(t) + (mine ? gpRx(mine) : '') + '</span></li>'; };
    var rows = (p.items || []).filter(function (x) { return x.t; }).map(function (x) {
      var o = own.filter(function (y) { return y.author === x.n; })[0];   // 본인이 쓴 것이 있으면 그것으로
      if (o) { own.splice(own.indexOf(o), 1); return li(x.n, o.items[0].t, o); }
      return li(x.n, x.t);
    }).concat(own.map(function (o) { return li(o.author, o.items[0].t, o); }));
    return (p.img ? '<img class="qt-img pr-img" src="' + esc(p.img) + '" alt="목장 기도제목 사진" data-qtview="1">' : '') +
      (rows.length ? '<ol class="gp-list">' + rows.join('') + '</ol>' : '') +
      (p.common ? '<div class="gp-common"><b>🏡 목장 함께</b> ' + esc(p.common) + '</div>' : '') +
      (p.id ? '<div class="gp-rxrow"><span>우리 목장 기도제목으로</span>' + gpRx(p) + '</div>' : '');
  }
  // 목장방 카드
  function gpCard(group, names, q, leader) {
    gpSeed();
    var wk = gpWeek(), prev = gpPrevWeek(), lead = amLeaderOf(group);
    var cur = gpOf(group, wk), last = gpOf(group, prev);
    var target = wk;   // 언제 쓰든 이번 주 것으로 (예전 알림의 gpw 도, 나연 2026-12-22)
    var editing = q && (q.gp === 'edit' || q.gpw);
    var mine = gpOf(group, target);
    var form = function () {
      var old = {}, self = {}; (mine && mine.items || []).forEach(function (x) { old[x.n] = x.t; });
      gpMineAll(group, target).forEach(function (p) { if (!p.mine) self[p.author] = p.items[0].t; });
      return '<form id="gpForm" data-lead="' + esc(leader || '') + '" data-week="' + target + '" style="display:flex;flex-direction:column;gap:8px;margin-top:8px">' +
        '<div class="sub" style="font-size:.8rem">' + gpRange(target) + ' 주 · 목원마다 한 줄씩 적어 주세요 (빈칸은 빼고 저장돼요)</div>' +
        names.map(function (n, i) { return self[n] ? '<div class="gp-row"><span>' + esc(n) + '</span><div class="gp-self">' + esc(self[n]) + '<small>본인이 적었어요</small></div></div>' : '<label class="gp-row"><span>' + esc(n) + (leader && n === leader ? '<em class="gp-lead">목자</em>' : '') + '</span><input name="m' + i + '" data-n="' + esc(n) + '" maxlength="150" value="' + esc(old[n] || '') + '" placeholder="기도제목"></label>'; }).join('') +
        '<label class="gp-row"><span>🏡 함께</span><input name="common" maxlength="200" value="' + esc(mine && mine.common || '') + '" placeholder="목장 공동 기도제목 (선택)"></label>' +
        '<label class="ph-photo"><input type="file" accept="image/*" id="gpFile" hidden><span id="gpPrev">📷 손으로 쓴 기도제목 사진으로 올리기 (선택)</span></label>' +
        '<button class="btn">🙏 기도제목 저장하기</button>' +
        (!CLOUD ? '<p class="sub" style="font-size:.74rem;margin:0">(시안) 실제 앱에서는 목자님만 이 칸이 보여요.</p>' : '') + '</form>';
    };
    // 이번 주 것이 아직 없으면 가장 최근 것을 펼쳐 둠 (나연 2026-12-22)
    var recent = cur ? null : S.posts.filter(function (p) { return p.cat === 'gpray' && p.head !== 'mine' && p.group === group && p.week < wk && !p.hidden; }).sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); })[0] || null;
    var rd = recent && new Date(recent.ts || recent.week + 'T00:00:00');
    var recentHtml = recent ? '<div class="gp-done">🙏 ' + (rd.getMonth() + 1) + '월 ' + rd.getDate() + '일에 나눈 기도제목이에요</div>' + gpList(recent, gpMineAll(group, recent.week)) : '';
    var own = gpMineAll(group, wk), me = gpMineMe(group, wk), meName = S.me.name;
    // 내 기도제목 한 줄: 목원이 스스로 (목자님은 위 칸에서 함께)
    var given = me ? me.items[0].t : ((cur && cur.items || []).filter(function (x) { return x.n === meName; })[0] || {}).t || '';
    var myForm = lead ? '' : '<form id="gpMine" class="gp-mine"><b>✏️ 내 기도제목 ' + (me ? '고치기' : '남기기') + '</b><textarea name="t" rows="2" maxlength="150" placeholder="이번 주 함께 기도해 주었으면 하는 것을 적어 주세요">' + esc(given) + '</textarea>' +
      '<div class="row" style="gap:6px"><button class="btn small">' + (me ? '고쳐서 저장' : '올리기') + '</button>' + (me ? '<button type="button" class="btn small ghost" data-gpdel="' + esc(me.id) + '" style="flex:0 0 auto">지우기</button>' : '') + '</div>' +
      '<small>우리 목장 식구와 목사님·관리자가 볼 수 있어요.</small></form>';
    var body;
    if (cur && !editing) {
      body = '<div class="gp-done">✓ ' + esc(cur.lead || cur.author || '목자') + ' 목자님이 올렸어요</div>' + gpList(cur, own) +
        (lead ? '<a class="btn small ghost" href="#/talk/group?gp=edit" style="margin-top:8px">고쳐 쓰기</a>' : '');
    } else if (recent && !editing) {
      body = (own.length ? '<div class="sub" style="font-weight:700">이번 주 새로 올라온 기도제목</div>' + gpList(null, own) + '<div style="height:12px"></div>' : '') + recentHtml +
        (lead ? '<a class="btn" href="#/talk/group?gp=edit" style="margin-top:12px">✏️ 이번 주 기도제목 새로 쓰기</a>' : '');
    } else if (lead) {
      body = (cur ? '' : '<p class="sub" style="margin:0">목장 모임 때 이 칸을 열고 목원들 기도제목을 적어 주세요. 목원들이 목장방에서 함께 보며 서로를 위해 기도해요.</p>') + form() + (!cur && own.length ? '<div class="sub" style="font-weight:700;margin-top:12px">목원들이 적은 기도제목</div>' + gpList(null, own) : '');
    } else {
body = own.length ? gpList(null, own) : '<p class="sub" style="margin:0">아직 올라온 기도제목이 없어요. 먼저 한 줄 남겨 보세요. 서로를 위해 함께 기도해요.</p>';
    }
    var remind = '';
    var past = gpPast(group, [wk].concat(recent && !editing ? [recent.week] : []));
    return remind + '<div class="card gp-card"><div class="sec-title" style="margin:0 0 6px"><b>🙏 ' + (recent && !editing ? '우리' : '이번 주') + ' 목장 기도제목</b><span class="sub">' + (recent && !editing ? '' : gpRange(target)) + '</span></div>' + body + (editing ? '' : myForm) +
      past + '</div>';
  }
  function bindGp() {
    var mf = $('#gpMine');
    if (mf) mf.onsubmit = function (e) {
      e.preventDefault();
      var t = mf.t.value.trim(), group = S.me.group, wk = gpWeek(), old = gpMineMe(group, wk);
      if (!t) { toast('기도제목을 적어 주세요'); return; }
      if (old && old.items[0].t === t) { toast('이미 올라가 있어요 🙏'); return; }
      var doc = { cat: 'gpray', head: 'mine', scope: 'group', week: wk, lead: '', items: [{ n: S.me.name, t: t }], common: '', img: '', text: S.me.name + ': ' + t };
      if (CLOUD) {   // 새것을 먼저 올리고 예전 것을 지움(중간에 끊겨도 안 사라지게)
        mf.querySelector('.btn').disabled = true;
        put(YG.addPost(doc).then(function () { return old ? YG.removePost(old) : null; }), '내 기도제목을 올렸어요 🙏').then(function () { var b = $('#gpMine .btn'); if (b) b.disabled = false; }); return;
      }
      if (old) S.posts = S.posts.filter(function (x) { return x !== old; });
      Object.assign(doc, { id: 'p' + Date.now(), group: group, author: S.me.name, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
      S.posts.unshift(doc); save(); toast('내 기도제목을 올렸어요 🙏'); route();
    };
    var gd = document.querySelector('[data-gpdel]');
    if (gd) gd.onclick = function () {
      var p = S.posts.filter(function (x) { return x.id === gd.dataset.gpdel; })[0]; if (!p || !confirm('내 기도제목을 지울까요?')) return;
      if (CLOUD) { put(YG.removePost(p), '지웠어요'); return; }
      S.posts = S.posts.filter(function (x) { return x !== p; }); save(); route();
    };
    var f = $('#gpForm'); if (!f) return;
    var shot = null;
    $('#gpFile').onchange = function () {
      var file = this.files && this.files[0]; if (!file) return;
      $('#gpPrev').textContent = '사진을 줄이는 중…';
      shrinkPhoto(file, function (url) { if (!url) { $('#gpPrev').textContent = '사진을 읽지 못했어요.'; return; } shot = url; $('#gpPrev').innerHTML = '<img src="' + url + '" alt="고른 사진"><small>' + Math.round(url.length * 0.75 / 1024) + 'KB로 줄였어요</small>'; });
    };
    f.onsubmit = function (e) {
      e.preventDefault();
      var items = [].slice.call(f.querySelectorAll('input[data-n]')).map(function (i) { return { n: i.dataset.n, t: i.value.trim() }; }).filter(function (x) { return x.t; });
      var common = f.common.value.trim(), wk = f.dataset.week, group = S.me.group;
      if (!items.length && !common && !shot) { toast('기도제목을 한 줄 이상 적거나 사진을 올려 주세요.'); return; }
      var old = gpOf(group, wk);
      var text = items.map(function (x) { return x.n + ': ' + x.t; }).concat(common ? ['함께: ' + common] : []).join('\n').slice(0, 3000) || '목장 기도제목 사진';
      var doc = { cat: 'gpray', scope: 'group', week: wk, lead: f.dataset.lead || '', items: items, common: common, img: shot || (old && old.img) || '', text: text };
      var back = function () { if (location.hash === '#/talk/group') route(); else location.hash = '#/talk/group'; };
      var done = function () { toast('목장 기도제목을 저장했어요 🙏'); back(); };
      if (CLOUD) {
        f.querySelector('.btn').disabled = true;
        var job = YG.addPost(doc).then(function () { return old && old.mine ? YG.removePost(old) : null; });
        put(job, '목장 기도제목을 저장했어요 🙏'); back(); return;
      }
      if (old) S.posts = S.posts.filter(function (x) { return x !== old; });
      doc.id = 'p' + Date.now(); doc.group = group; doc.author = S.me.name; doc.at = '방금'; doc.mine = true; doc.count = 0; doc.reacted = false; doc.comments = [];
      S.posts.unshift(doc); save(); done();
    };
  }
  // 주일이 지났는데 지난주 기도제목이 없으면 목자에게 알림 (한 주에 한 번)
  function gpRemind() {
    if (!S.me || !S.me.approved || !S.me.group || !CLOUD) return;   // 시안에서는 알림이 계속 쌓이지 않게 끔
    if (['leader', 'admin', 'pastor'].indexOf(S.me.role) < 0) return;
    var prev = gpPrevWeek(); S.gpRemind = S.gpRemind || {};
    if (gpFresh(S.me.group) || S.gpRemind[prev] || new Date().getDay() !== 0) return;
    S.gpRemind[prev] = 1; save();
    receive({ kind: 'group', title: '목장 기도제목을 올려 주세요 🙏', body: '이번 주 ' + S.me.group + ' 기도제목을 나눠 주세요. 눌러서 바로 올릴 수 있어요.', url: '#/talk/group?gp=edit' });
  }
  // 목사님·관리자: 목장별 현황
  // 눌러 펼치지 않고 바로 읽히게: 날짜 고르기 → 올린 목장만 크게 → 안 올린 목장은 한 칸에 (나연 2026-12-22)
  function gpWkOf(p) { return p.ts ? gpWeek(new Date(p.ts)) : p.week; }   // 실제로 올린 날의 주
  function gpGroups() { return CLOUD ? (S.groups || []).map(function (g) { return { n: g.name, l: g.leader || '' }; }) : DEMO_GROUPS.map(function (g) { return { n: g.name, l: g.leader || '' }; }); }
  function gpMiss() {   // 목자가 있는 목장 가운데 이번 주에 아직 안 올린 곳
    var wk = gpWeek();
    return gpGroups().filter(function (g) { return g.l && !S.posts.some(function (p) { return p.cat === 'gpray' && p.head !== 'mine' && p.group === g.n && !p.hidden && (p.week === wk || gpWkOf(p) === wk); }); });
  }
  function adminGpray() {
    gpSeed();
    var all = S.posts.filter(function (p) { return p.cat === 'gpray' && !p.hidden; }).sort(function (x, y) { return (y.ts || 0) - (x.ts || 0); });
    var wks = all.map(gpWkOf).filter(function (w, i, l) { return l.indexOf(w) === i; }).sort().reverse();
    var q = parse().q, pick = wks.indexOf(q.w) >= 0 ? q.w : '';
    var lab = function (w) { var d = new Date(w + 'T00:00:00'); return (d.getMonth() + 1) + '/' + d.getDate(); };
    var cards = gpGroups().map(function (g) {
      var mine = all.filter(function (p) { return p.group === g.n; }); if (!mine.length) return null;
      var w = pick || gpWkOf(mine[0]), inW = mine.filter(function (p) { return gpWkOf(p) === w; }); if (!inW.length) return null;
      var main = inW.filter(function (p) { return p.head !== 'mine'; })[0] || (pick ? null : mine.filter(function (p) { return p.head !== 'mine'; })[0]) || null, seen = {};
      var own = inW.filter(function (p) { if (p.head !== 'mine' || !(p.items || [])[0]) return false; var k = p.uid || p.author; if (seen[k]) return false; seen[k] = 1; return true; });
      return { g: g, p: main, own: own, ts: inW[0].ts || 0, day: gpDay(main || inW[0]) };
    }).filter(Boolean).sort(function (x, y) { return y.ts - x.ts; });
    var miss = gpMiss();
    return '<div class="gpa-top"><div class="h1">🙏 목장 기도제목</div>' +
      (wks.length ? '<div class="chips gpa-wk"><a class="chip' + (pick ? '' : ' on') + '" href="#/admin/gpray">최근</a>' + wks.map(function (w) { return '<a class="chip' + (pick === w ? ' on' : '') + '" href="#/admin/gpray?w=' + w + '">' + lab(w) + ' 주일</a>'; }).join('') + '</div>' : '') + '</div>' +
      (cards.length ? cards.map(function (c) { 
        var who = {}; (c.p && c.p.items || []).forEach(function (x) { if (x.t) who[x.n] = 1; }); c.own.forEach(function (x) { who[x.author] = 1; }); var n = Object.keys(who).length;
        return '<details class="card gpa" name="gpa"><summary class="gpa-h"><b>' + esc(c.g.n) + '</b><span>' + c.day + (n ? ' · ' + n + '명' : '') + '</span><i aria-hidden="true"></i></summary>' + gpList(c.p, c.own) + '</details>'; }).join('') : '<div class="card"><p class="sub" style="text-align:center;margin:0">아직 올라온 기도제목이 없어요.</p></div>') +
      (pick ? '' : miss.length ? '<details class="card gpa-miss"><summary>이번 주 아직 안 올린 목장 <b>' + miss.length + '곳</b></summary><p>' + miss.map(function (g) { return esc(g.n); }).join(' · ') + '</p><button class="btn" data-gpnudge="' + gpWeek() + '">⏰ 목자님들께 알림 보내기</button></details>' : '<p class="sub" style="text-align:center">이번 주 모든 목장이 올렸어요 🙌</p>');
  }
  function bindGpAdmin() {
    document.querySelectorAll('[data-gpnudge]').forEach(function (b) {
      b.onclick = function () {
        var wk = b.dataset.gpnudge;
        var miss = gpMiss().map(function (g) { return g.n; });
        var msg = { kind: 'group', title: '목장 기도제목을 올려 주세요 🙏', body: '목자님, ' + gpRange(wk) + ' 목장 기도제목이 아직 없어요. 목원들이 함께 기도할 수 있게 눌러서 적어 주세요.', url: '#/talk/group?gp=edit' };
        if (CLOUD) { put(Promise.all(miss.map(function (n) { return YG.notice(msg, 'leader:' + n); })), miss.length + '개 목장 목자님께만 알림을 보냈어요'); return; }   // 목자님만 받음
        toast(miss.length + '개 목장 목자님께 알림을 보냈어요 (시안)');
      };
    });
  }
  function groupRoom(q) { return sgChips(q) + (q.sg != null ? (q.sg ? sgRoom(q.sg) : sgList()) : groupRoom0(q)); }   // 소모임 (2026-11-27)
  function groupRoom0(q) {
    if (!S.me.group && CLOUD) {
      return '<div class="card" style="text-align:center;padding:26px 18px"><div style="font-size:2rem">🏠</div><div class="h2">아직 목장이 정해지지 않았어요</div><p class="sub" style="margin-top:6px">' + APPROVER + '가 목장을 정해 드리면 이곳에서 목장 식구들과 나눌 수 있어요.</p></div>' + serveTable('');   // 목장 없어도 교회 섬김 일정은 보이게
    }
    if (CLOUD) return cloudGroupRoom(q);
    if (!S.me.group) {
      return '<div class="card" style="display:flex;flex-direction:column;gap:12px"><div class="h2">목장을 골라 들어가 보세요</div><p class="sub">실제로는 교회가 목장을 정해 드려요. 시안에서는 예시 목장 10곳 중 하나를 눌러 둘러볼 수 있어요.</p>' +
        '<div class="gpick">' + DEMO_GROUPS.map(function (g) { return '<button class="gpick-b" data-pickg="' + esc(g.name) + '"><b>🏡 ' + esc(g.name) + '</b><span>목자 ' + esc(g.leader) + ' · ' + (g.members.length + 1) + '명</span><small>' + esc(g.meet) + '</small></button>'; }).join('') + '</div></div>' + serveTable('');
    }
    var dg = demoGroup(S.me.group) || { leader: '예시 목자', meet: S.meeting.text, members: ['예시 식구 1', '예시 식구 2', '예시 식구 3'] };
    var m = S.meeting, going = m.going, meetText = m.custom ? m.text : '이번 주 ' + dg.meet;
    var posts = S.posts.filter(function (p) { return p.scope === 'group' && p.cat !== 'gpray' && p.cat !== 'qa' && canSee(p); });   // 목장 기도제목은 위 카드에서만
    var members = [dg.leader + ' (목자)', S.me.name].concat(dg.members);
    return '<div class="card group-card"><div class="sub" style="color:#cfe3d6">우리 목장 · 예시</div><div class="big">' + esc(S.me.group) + '</div><div style="font-size:.9rem;opacity:.85">목자 ' + esc(dg.leader) + ' · 식구 ' + members.length + '명 · 우리 목장 사람만 볼 수 있어요</div>' +
        '<button class="gpick-leave" data-leaveg>다른 목장 둘러보기 ›</button></div>' + serveCard(S.me.group) + serveTable(S.me.group) +
      mokQaCard(S.me.group, [dg.leader].concat(S.me.name && S.me.name !== dg.leader ? [S.me.name] : [], dg.members)) +   // 이번 주 나눔 질문 (2026-12-12)
      gpCard(S.me.group, [dg.leader].concat(S.me.name && S.me.name !== dg.leader ? [S.me.name] : [], dg.members), q, dg.leader) +   // 목자님 줄도 맨 앞에
      '<div class="card meet"><div style="font-size:.8rem;font-weight:800;color:#a07d2c">📌 목장 모임 · 목자가 올려요</div><b style="font-size:1.05rem">' + esc(meetText) + '</b>' +
        '<div class="row" style="margin-top:10px"><button class="btn small' + (going === true ? '' : ' ghost') + '" data-rsvp="yes">참석' + (going === true ? ' ✓' : '') + '</button><button class="btn small' + (going === false ? '' : ' ghost') + '" data-rsvp="no">불참' + (going === false ? ' ✓' : '') + '</button></div>' +
        '<div class="sub" style="margin-top:6px">참석 ' + (3 + (going === true ? 1 : 0)) + ' · 불참 ' + (1 + (going === false ? 1 : 0)) + '</div></div>' +
      (posts.map(function (p) { return postCard(p, true); }).join('') || '<p class="empty">목장에 첫 나눔을 남겨 보세요.</p>') +
      '<details class="card"><summary style="font-weight:700;cursor:pointer">👥 목장 식구 ' + members.length + '명 보기</summary><div class="members">' + members.map(function (n) { return '<span>' + esc(n) + '</span>'; }).join('') + '</div></details>';
  }
  // ---------- 주보 섬김 안내 → 우리 목장 섬김 일정 (나연 2026-12-10) ----------
  // 주보 한 장에 4주치(안내·청소·식사/설거지)가 있음. 칸 안 목장 이름이 내 목장과 같으면 그날 할 일로 봄.
  var SERVE_ROWS = [['g', '안내'], ['c', '청소'], ['m', '식사·설거지']];
  function gKey(s) { return String(s || '').replace(/\s+/g, '').replace(/목장$/, ''); }
  function serveDuties(group) {
    var key = gKey(group), today = dayKey(new Date()), covered = {}, out = [];
    if (!key) return out;
    BULLETINS.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (b) {   // 새 주보가 우선
      var dates = {};
      (b.serve || []).forEach(function (s, i) {
        var d = new Date(b.date + 'T00:00:00'); d.setDate(d.getDate() + 7 * i); var k = dayKey(d);
        dates[k] = 1;
        if (k < today || covered[k]) return;
        var jobs = SERVE_ROWS.filter(function (r) { return String(s[r[0]] || '').split(/\n|,|·/).some(function (x) { return gKey(x) === key; }); }).map(function (r) { return r[1]; });
        if (jobs.length) out.push({ day: k, jobs: jobs });
      });
      Object.keys(dates).forEach(function (k) { covered[k] = 1; });
    });
    return out.sort(function (a, b) { return a.day < b.day ? -1 : 1; });
  }
  function daysTo(k) { return Math.round((new Date(k + 'T00:00:00') - new Date(dayKey(new Date()) + 'T00:00:00')) / 864e5); }
  // 교회 섬김 일정표: 다가오는 주일마다 청소·식사/설거지 목장 (모든 교인, 내 목장은 굵게) (나연 2026-12-10)
  function serveTable(group) {
    var today = dayKey(new Date()), covered = {}, weeks = [], mine = gKey(group);
    BULLETINS.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (b) {
      var dates = {};
      (b.serve || []).forEach(function (s, i) {
        var d = new Date(b.date + 'T00:00:00'); d.setDate(d.getDate() + 7 * i); var k = dayKey(d);
        dates[k] = 1; if (k < today || covered[k]) return;
        weeks.push({ day: k, s: s });
      });
      Object.keys(dates).forEach(function (k) { covered[k] = 1; });
    });
    if (!weeks.length) return '';
    weeks.sort(function (a, b) { return a.day < b.day ? -1 : 1; });
    var cell = function (v) { return String(v || '').split(/\n|,|·/).map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== '섬김이'; })
      .map(function (n) { var t = esc(n.replace(/목장$/, '')); return mine && gKey(n) === mine ? '<strong>' + t + '</strong>' : t; }).join('<br>') || '-'; };
    return '<details class="card serve-card"' + (group ? '' : ' open') + '><summary style="cursor:pointer;font-weight:800">📅 교회 섬김 일정 <span class="sub" style="font-weight:400">· 주보 섬김 안내</span></summary>' +
      '<table class="serve-t"><tr><th>주일</th><th>청소</th><th>식사·설거지</th></tr>' +
      weeks.map(function (w) { var n = daysTo(w.day); return '<tr' + (n <= 6 ? ' class="now"' : '') + '><th>' + md(w.day).replace('월 ', '/').replace('일', '') + (n <= 6 ? '<small>이번 주</small>' : '') + '</th><td>' + cell(w.s.c) + '</td><td>' + cell(w.s.m) + '</td></tr>'; }).join('') +
      '</table>' + (mine ? '<p class="sub" style="font-size:.74rem;margin-top:6px">굵은 글씨가 우리 목장이에요.</p>' : '') + '</details>';
  }
  // 섬김 알림을 누르면 열리는 화면 (나연 2026-12-26): 언제·무엇을·누구와. 내용은 주보 섬김 안내에서
  function servePage(day) {
    renderTop({ back: '뒤로', title: '우리 목장 섬김' });
    var g = S.me.group, mine = gKey(g), s = null;
    if (/^\d{4}-\d\d-\d\d$/.test(day || '')) BULLETINS.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).some(function (b) {
      return (b.serve || []).some(function (x, i) { var t = new Date(b.date + 'T00:00:00'); t.setDate(t.getDate() + 7 * i); if (dayKey(t) === day) { s = x; return true; } });
    });
    var rows = !s ? [] : SERVE_ROWS.map(function (r) { return [r[1], String(s[r[0]] || '').split(/\n|,|·/).map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== '섬김이'; })]; }).filter(function (r) { return r[1].length; });
    var jobs = rows.filter(function (r) { return mine && r[1].some(function (x) { return gKey(x) === mine; }); }).map(function (r) { return r[0]; });
    var foot = '<a class="btn" href="#/talk/group">🏠 우리 목장방 가기</a>' + serveTable(g);
    if (!rows.length) return '<div class="card"><div class="h2">이 날의 섬김 안내를 찾을 수 없어요</div><p class="sub" style="margin-top:6px">주보 섬김 안내가 바뀌었을 수 있어요.</p></div>' + foot;
    var n = daysTo(day), when = n < 0 ? '지난 섬김' : n === 0 ? '오늘' : n === 1 ? '내일' : n <= 6 ? '이번 주일' : 'D-' + n;
    var next = serveDuties(g).filter(function (x) { return x.day > day; })[0];
    return '<div class="card sv-top"><div class="sv-day">' + esc(md(day)) + ' 주일 <em>' + when + '</em></div>' +
        (jobs.length ? '<div class="sv-job">' + jobs.map(function (j) { return '<span>' + ({ '안내': '🙋', '청소': '🧹' }[j] || '🍽') + ' ' + esc(j) + '</span>'; }).join('') + '</div><p>' + esc(g) + '이 섬겨요.' + (n >= 0 ? ' 함께 준비해요!' : ' 수고하셨어요!') + '</p>'
          : '<p>주보가 바뀌어서 이 날은 우리 목장 섬김이 없어요.</p>') + '</div>' +
      '<div class="card"><div class="h2">이 날 함께 섬기는 목장</div>' + rows.map(function (r) {
        return '<div class="sv-row"><b>' + esc(r[0]) + '</b><span>' + r[1].map(function (x) { return mine && gKey(x) === mine ? '<strong>' + esc(x) + ' (우리)</strong>' : esc(x); }).join(' · ') + '</span></div>'; }).join('') + '</div>' +
      (next ? '<div class="card sv-next"><span>다음 우리 목장 섬김</span><b>' + esc(md(next.day)) + ' · ' + esc(next.jobs.join(' · ')) + '</b></div>' : '') + foot;
  }
  function serveCard(group) {
    var L = serveDuties(group); if (!L.length) return '';
    return '<div class="card serve-card"><div style="font-size:.8rem;font-weight:800;color:#a07d2c">🍽 우리 목장 섬김 · 주보 섬김 안내</div>' +
      L.map(function (x) {
        var n = daysTo(x.day), when = n === 0 ? '오늘' : n <= 6 ? '이번 주일' : 'D-' + n;
        return '<div class="row" style="justify-content:space-between;margin-top:8px;gap:8px"><b>' + esc(md(x.day)) + ' 주일 · ' + esc(x.jobs.join(' · ')) + '</b><span class="tag' + (n <= 6 ? ' gold' : '') + '" style="flex:0 0 auto">' + when + '</span></div>';
      }).join('') + '</div>';
  }
  // 섬김 주간이 되면 한 번 알림 (이 휴대폰에 한 번만)
  function serveRemind() {
    if (!S.me || !S.me.approved || !S.me.group || (CLOUD && !S.cloudReady)) return;
    var x = serveDuties(S.me.group).filter(function (d) { return daysTo(d.day) <= 6; })[0];
    S.serveRemind = S.serveRemind || {};
    if (!x || S.serveRemind[x.day]) return;
    S.serveRemind[x.day] = 1; save();
    receive({ kind: 'group', title: (daysTo(x.day) === 0 ? '오늘' : '이번 주일') + ' 우리 목장 섬김이 있어요 🍽', body: md(x.day) + ' ' + S.me.group + ' ' + x.jobs.join(' · ') + ' 섬김이에요. 함께 준비해요!', url: '#/talk/group' });
  }
  // 서버 모드 목장방: 실제 식구·모임 공지·참석
  function cloudGroupRoom(q) {
    var m = S.meeting || {}, going = m.going;
    var posts = S.posts.filter(function (p) { return p.scope === 'group' && p.cat !== 'gpray' && p.cat !== 'qa' && canSee(p); });   // 목장 기도제목은 위 카드에서만
    var members = S.groupMembers || [];
    var leaderName = (members.filter(function (x) { return x.role === 'leader'; })[0] || {}).name || ((S.groups || []).filter(function (g) { return g.name === S.me.group; })[0] || {}).leader || '';
    var amLeader = S.me.role !== 'member';
    return '<div class="card group-card"><div class="sub" style="color:#cfe3d6">우리 목장</div><div class="big">' + esc(S.me.group) + '</div><div style="font-size:.9rem;opacity:.85">' + (leaderName ? '목자 ' + esc(leaderName) + ' · ' : '') + '식구 ' + members.length + '명 · 우리 목장 사람만 볼 수 있어요</div></div>' + serveCard(S.me.group) + serveTable(S.me.group) +
      mokQaCard(S.me.group, members.map(function (x) { return x.name; })) +
      gpCard(S.me.group, (function (ns) { return leaderName && ns.indexOf(leaderName) >= 0 ? [leaderName].concat(ns.filter(function (n) { return n !== leaderName; })) : ns; })(members.map(function (x) { return x.name; })), q, leaderName) +
      '<div class="card meet"><div style="font-size:.8rem;font-weight:800;color:#a07d2c">📌 목장 모임 · 목자가 올려요</div>' +
        (m.text ? '<b style="font-size:1.05rem">' + esc(m.text) + '</b>' +
          '<div class="row" style="margin-top:10px"><button class="btn small' + (going === true ? '' : ' ghost') + '" data-rsvp="yes">참석' + (going === true ? ' ✓' : '') + '</button><button class="btn small' + (going === false ? '' : ' ghost') + '" data-rsvp="no">불참' + (going === false ? ' ✓' : '') + '</button></div>' +
          '<div class="sub" style="margin-top:6px">참석 ' + (m.yes || 0) + ' · 불참 ' + (m.no || 0) + '</div>'
          : '<p class="sub">아직 올라온 모임 공지가 없어요.</p>') +
        (amLeader ? '<form id="meetForm" class="row" style="margin-top:10px"><input name="t" maxlength="60" placeholder="예: 금요일 저녁 7:30 · 목장 모임" value="' + esc(m.text || '') + '"><button class="btn small" style="flex:0 0 auto">올리기</button></form>' : '') + '</div>' +
      (posts.map(function (p) { return postCard(p, true); }).join('') || '<p class="empty">목장에 첫 나눔을 남겨 보세요.</p>') +
      '<details class="card"><summary style="font-weight:700;cursor:pointer">👥 목장 식구 ' + members.length + '명 보기</summary><div class="members">' + members.map(function (n) { return '<span>' + esc(n.name) + '</span>'; }).join('') + '</div></details>';
  }
  // ================= 소모임 (나연 2026-11-27) =================
  // 목장과 따로 여러 개에 들 수 있는 모임: 새신자반 · 목자학교 · 여선교회 등. 교회(관리자)가 만들고 식구를 넣음.
  // 소모임방: 소개 · 교육 영상(보고 나서 질문에 답하기) · 소모임 나눔. 답변은 쓴 사람 · 담당자 · 목사님/관리자만 봐요.
  var SG_KINDS = [['newcomer', '🌱', '새신자'], ['school', '📚', '양육·훈련'], ['committee', '📋', '위원회'], ['dept', '🏛', '부서'], ['sunday', '🧒', '주일학교'], ['mission', '🙌', '선교회'], ['qt', '📖', '큐티'], ['prayer', '🙏', '중보기도'], ['etc', '👥', '기타 모임']];
  function sgKind(k) { return SG_KINDS.filter(function (x) { return x[0] === k; })[0] || SG_KINDS[SG_KINDS.length - 1]; }
  function sgSeed() {   // 시안 예시 (실제 서버에서는 관리자가 만든 것만)
    if (CLOUD) { S.sgroups = S.sgroups || []; S.lessons = S.lessons || []; S.answers = S.answers || []; return; }
    if (S.sgSeed !== 3) {
      var vid = ((MEDIA.sunday || [])[0] || {}).videoId || '', vid2 = ((MEDIA.sunday || [])[1] || {}).videoId || vid, vid3 = ((MEDIA.sunday || [])[2] || {}).videoId || vid;
      S.sgroups = [
        { id: '새신자반', name: '새신자반', kind: 'newcomer', leader: '김은혜', desc: '처음 오신 분과 함께 4주 동안 신앙의 기초를 배워요. 영상을 보고 질문에 답해 주세요.', names: ['김은혜', '박하늘', '서지안', '홍새벽'] },
        { id: '목자학교', name: '목자학교', kind: 'school', leader: '정바울', desc: '목자로 섬길 분들을 위한 훈련 모임이에요.', names: ['정바울', '이다정', '최선한'] },
        { id: '기획위원회', name: '기획위원회', kind: 'committee', leader: '박한결', desc: '교회 행사와 사역을 함께 계획해요.', names: ['박한결', '이다정', '김은혜'] },
        { id: '재정부', name: '재정부', kind: 'dept', leader: '최선한', desc: '헌금과 교회 살림을 맡아요. 재정부 식구만 볼 수 있어요.', names: ['최선한', '안요셉'] },
        { id: '주일학교', name: '주일학교', kind: 'sunday', leader: '이다정', desc: '유치부·아동부·청소년부 선생님 모임이에요.', names: ['이다정', '고은찬', '길도현'] },
        { id: '1여선교회', name: '1여선교회', kind: 'mission', leader: '윤미소', desc: '20~59년생 여선교회 모임이에요.', names: ['윤미소', '한지혜', '우채원'] },
      ];
      S.lessons = [
        { id: 'l1', sg: '새신자반', no: 1, title: '하나님은 어떤 분이신가요?', url: vid ? 'https://youtu.be/' + vid : '', note: '예시: 실제로는 담당자가 교육 영상 링크를 올려요.', qs: ['영상에서 마음에 남은 한 문장은 무엇인가요?', '내가 생각했던 하나님과 다른 점이 있었나요?', '이번 주에 하나님께 드리고 싶은 기도 한 줄을 적어 주세요.'] },
        { id: 'l2', sg: '새신자반', no: 2, title: '예수님은 누구신가요?', url: vid2 ? 'https://youtu.be/' + vid2 : '', note: '', qs: ['예수님에 대해 새롭게 알게 된 것은 무엇인가요?', '궁금한 점이 있다면 적어 주세요.'] },
        { id: 'l3', sg: '새신자반', no: 3, title: '교회는 어떤 곳인가요?', url: vid3 ? 'https://youtu.be/' + vid3 : '', note: '', qs: ['예그린교회에서 함께하고 싶은 모임이 있나요?'] },
      ];
      S.answers = [{ id: 'l1_demo', sg: '새신자반', lesson: 'l1', uid: 'demo', name: '박하늘', watched: true, a: ['하나님은 나를 먼저 찾아오시는 분이라는 말이 남았어요.', '멀리 계신 분인 줄 알았어요.', '이번 주도 함께해 주세요.'], at: '어제', reply: '하늘 성도님, 나눠 주셔서 고마워요. 다음 주에 같이 이야기해요 🙂', replyBy: '김은혜' }];
      S.sgSeed = 3; save();
    }
    if (S.me && S.me.sgsV !== 3) { S.me.sgs = ['새신자반', '주일학교', '기획위원회']; S.me.sgsV = 3; save(); }   // 시안: 예시로 세 모임 식구
  }
  // 중보기도방 (2026-12-19): 관리자가 넣어 주는 소모임과 달리 성도가 스스로 들어가고 나오는 「열린 방」
  var IR_SEED = [['환우기도방', '아픈 성도님과 가족을 위해 함께 기도해요. 이름과 병명은 본인이나 가족의 허락을 받고 올려 주세요.', ['박하늘', '서지안', '홍새벽', '이다정']],
    ['선교기도방', '선교사님과 선교지를 위해 함께 기도해요.', ['윤미소', '한지혜']], ['나라기도방', '우리나라와 민족, 다음 세대가 살아갈 나라를 위해 기도해요.', ['정바울', '최선한', '안요셉']],
    ['다음세대기도방', '교회학교 아이들과 청소년·청년, 우리 자녀를 위해 기도해요.', ['이다정', '고은찬', '길도현', '우채원', '김은혜']]];
  function irSeed() {
    if (CLOUD || S.irSeed === 1) return;
    S.sgroups = S.sgroups || [];
    IR_SEED.forEach(function (x) { if (!sgOf(x[0])) S.sgroups.push({ id: x[0], name: x[0], kind: 'prayer', open: true, desc: x[1], leader: '', names: x[2].slice() }); });
    S.posts.unshift({ id: 'ir_demo1', cat: 'group', scope: 'sg', group: '환우기도방', author: '박하늘', text: '(예시) 저희 어머니가 다음 주 화요일에 무릎 수술을 받으세요. 수술이 잘 되고 회복이 빠르도록 기도 부탁드려요. 어머니께 허락 받고 올려요 🙏', at: '어제', count: 4, reacted: false, comments: [] },
      { id: 'ir_demo2', cat: 'group', scope: 'sg', group: '선교기도방', author: '윤미소', text: '(예시) 필리핀 선교지 성탄 행사가 안전하게 열리도록 기도해 주세요.', at: '2일 전', count: 2, reacted: false, comments: [] });
    S.irSeed = 1; save();
  }
  var IR_ORDER = ['환우기도방', '선교기도방', '나라기도방', '다음세대기도방'];   // 목사님 말씀 순서, 새로 만든 방은 뒤에
  function openRooms() { sgSeed(); irSeed(); var o = function (g) { var i = IR_ORDER.indexOf(g.name); return i < 0 ? 99 : i; }; return (S.sgroups || []).filter(function (g) { return g.open; }).sort(function (a, b) { return o(a) - o(b); }); }
  function inRoom(g) { return !!g && (S.me.sgs || []).indexOf(g.name) >= 0; }
  function joinRoom(name, on) {
    var g = sgOf(name); if (!g) return;
    var msg = on ? name + '에 들어왔어요. 함께 기도해요 🙏' : name + '에서 나왔어요';
    if (CLOUD) { put(YG.sgJoin(name, on), msg); return; }
    S.me.sgs = (S.me.sgs || []).filter(function (n) { return n !== name; }); if (on) S.me.sgs.push(name);
    g.names = (g.names || []).filter(function (n) { return n !== S.me.name; }); if (on) g.names.push(S.me.name);
    save(); toast(msg); route();
  }
  // 기도 탭 맨 위: 중보기도방 목록 (들어간 방은 「들어가기 ›」, 아니면 「함께 기도할게요」)
  function irList() {
    var L = openRooms(); if (!L.length) return '';
    return '<div class="card ir-box"><p class="sub" style="margin:0 0 8px;font-size:.88rem">마음 가는 방에 들어가 기도제목을 함께 보고 기도해요. 언제든 나올 수 있어요.</p>' +
      L.map(function (g) {
        var on = inRoom(g), n = (g.names || []).length;
        var np = S.posts.filter(function (p) { return p.scope === 'sg' && p.group === g.name && canSee(p); }).length;
        return '<div class="ir-row' + (on ? ' on' : '') + '"><a class="ir-tx" href="#/talk/prayer?ir=' + encodeURIComponent(g.name) + '"><b>' + esc(g.name) + '</b><small>함께 기도하는 분 ' + n + '명' + (on && np ? ' · 기도제목 ' + np + '개' : '') + '</small></a>' +
          (on ? '<a class="btn small" href="#/talk/prayer?ir=' + encodeURIComponent(g.name) + '">들어가기 ›</a>' : '<button class="btn small ghost" type="button" data-irjoin="' + esc(g.name) + '">＋ 함께 기도할게요</button>') + '</div>';
      }).join('') + '</div>';
  }
  function irRoom(name) {
    var g = sgOf(name);
    if (!g || !g.open) return '<p class="empty">기도방을 찾을 수 없어요.</p>';
    var on = inRoom(g);
    if (!on && !isStaffMe()) return '<div class="card" style="text-align:center"><b>' + esc(g.name) + '</b><p class="sub">' + esc(g.desc || '') + '</p><button class="btn" data-irjoin="' + esc(g.name) + '">＋ 함께 기도할게요</button></div>';
    var posts = S.posts.filter(function (p) { return p.scope === 'sg' && p.group === g.name && canSee(p); });
    return '<a class="btn small ghost" href="#/talk/prayer?s=ir" style="align-self:flex-start">‹ 중보기도방 목록</a>' +
      '<div class="card group-card sg-card"><div class="sub" style="color:#cfe3d6">🤲 중보기도방</div><div class="big">' + esc(g.name) + '</div>' +
        '<div style="font-size:.9rem;opacity:.85">함께 기도하는 분 ' + (g.names || []).length + '명 · 이 방에 들어온 분만 볼 수 있어요</div>' +
        (g.desc ? '<p style="margin-top:8px;font-size:.92rem;opacity:.95">' + esc(g.desc) + '</p>' : '') + '</div>' +
      '<div class="sec-title"><b>🙏 기도제목</b><a href="#/write?to=sg&sg=' + encodeURIComponent(g.name) + '">기도제목 올리기 ✎</a></div>' +
      (posts.map(function (p) { return postCard(p, true); }).join('') || '<p class="empty">아직 올라온 기도제목이 없어요. 첫 기도제목을 올려 보세요.</p>') +
      (on ? '<button class="btn small ghost" type="button" data-irleave="' + esc(g.name) + '" style="align-self:center;margin-top:6px">이 방에서 나오기</button>' : '<p class="sub" style="text-align:center">목사님·관리자에게는 모든 기도방이 보여요.</p>');
  }
  function mySgs() {   // 내가 들어갈 수 있는 소모임 (목사님·관리자는 전부)
    sgSeed();
    return (S.sgroups || []).filter(function (g) { return !g.open && (isStaffMe() || (S.me.sgs || []).indexOf(g.name) >= 0); });
  }
  function sgOf(name) { return (S.sgroups || []).filter(function (g) { return g.name === name; })[0] || null; }
  function sgLeadMe(g) { return !!g && (isStaffMe() || (CLOUD ? g.leaderUid === S.me.uid : g.leader === S.me.name)); }
  function lessonsOf(name) { return (S.lessons || []).filter(function (l) { return l.sg === name; }).sort(function (a, b) { return (a.no || 0) - (b.no || 0); }); }
  function myAnswer(lid) { var me = CLOUD ? S.me.uid : 'me'; return (S.answers || []).filter(function (a) { return a.lesson === lid && a.uid === me; })[0] || null; }
  function ytId(u) { var m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : ''; }
  // 목장방 맨 위: 「우리 목장」 · 「소모임」 칩 두 개만 (나연 2026-11-27)
  function sgChips(q) {
    var list = mySgs(); if (!list.length) return '';
    var inSg = q.sg != null;
    return '<div class="chips sg-chips"><a class="chip' + (inSg ? '' : ' on') + '" href="#/talk/group">🏡 ' + esc(S.me.group || '우리 목장') + '</a>' +
      '<a class="chip' + (inSg ? ' on' : '') + '" href="#/talk/group?sg=">👥 소모임 ' + list.length + '</a></div>';
  }
  // 소모임 목록: 내가 속한 모임 카드 (목사님·관리자는 전부)
  function sgList() {
    var list = mySgs();
    if (!list.length) return '<p class="empty">아직 들어간 소모임이 없어요. 교회가 소모임에 넣어 드리면 여기에 보여요.</p>';
    return list.map(function (g) {
      var K = sgKind(g.kind), ls = lessonsOf(g.name), done = ls.filter(function (l) { var a = myAnswer(l.id); return a && a.a && a.a.some(Boolean); }).length;
      var np = S.posts.filter(function (p) { return p.scope === 'sg' && p.group === g.name && canSee(p); }).length;
      var st = ls.length ? '📺 교육 영상 ' + ls.length + '강 · 답변 ' + done + '/' + ls.length : np ? '💬 나눔 ' + np + '개' : '';
      return '<a class="card sg-item" href="#/talk/group?sg=' + encodeURIComponent(g.name) + '"><span class="sg-ic">' + K[1] + '</span><span class="sg-tx"><b>' + esc(g.name) + '</b><small>' + K[2] + (g.leader ? ' · 담당 ' + esc(g.leader) : '') + ' · 식구 ' + (g.names || []).length + '명</small>' +
        (st ? '<em>' + st + '</em>' : '') + '</span><span class="hj-go">›</span></a>';
    }).join('') + (isStaffMe() ? '<p class="sub" style="text-align:center">목사님·관리자에게는 모든 소모임이 보여요. 만들기와 식구 넣기는 관리자 화면 › 소모임에서 해요.</p>' : '');
  }
  function sgRoom(name) {
    var g = sgOf(name);
    if (!g || mySgs().indexOf(g) < 0) return '<p class="empty">이 소모임에 들어갈 수 없어요.</p>';
    var K = sgKind(g.kind), lead = sgLeadMe(g), ls = lessonsOf(g.name);
    var done = ls.filter(function (l) { var a = myAnswer(l.id); return a && a.a && a.a.some(Boolean); }).length;
    var posts = S.posts.filter(function (p) { return p.scope === 'sg' && p.group === g.name && canSee(p); });
    var names = g.names || [];
    return '<div class="card group-card sg-card"><div class="sub" style="color:#cfe3d6">' + K[1] + ' ' + K[2] + ' 소모임</div><div class="big">' + esc(g.name) + '</div>' +
        '<div style="font-size:.9rem;opacity:.85">' + (g.leader ? '담당 ' + esc(g.leader) + ' · ' : '') + '식구 ' + names.length + '명 · 소모임 식구만 볼 수 있어요</div>' +
        (g.desc ? '<p style="margin-top:8px;font-size:.92rem;opacity:.95">' + esc(g.desc) + '</p>' : '') + '</div>' +
      (ls.length || lead ? '<div class="card"><div class="sec-title" style="margin:0 0 6px"><b>📺 교육 영상</b><span class="sub">' + (ls.length ? '답변 ' + done + '/' + ls.length : '') + '</span></div>' +
        (ls.length ? '<div class="sg-prog"><i style="width:' + Math.round(done / ls.length * 100) + '%"></i></div>' : '') +
        (ls.map(function (l) {
          var a = myAnswer(l.id), st = a && a.a && a.a.some(Boolean) ? (a.reply ? '💬 답글 왔어요' : '✓ 답변했어요') : a && a.watched ? '✏️ 답변하기' : '▶ 보기';
          var n = lead ? (S.answers || []).filter(function (x) { return x.lesson === l.id && x.a && x.a.some(Boolean); }).length : 0;
          return '<a class="ls-row' + (a && a.a && a.a.some(Boolean) ? ' done' : '') + '" href="#/lesson/' + encodeURIComponent(l.id) + '"><span class="ls-no">' + (l.no || '') + '강</span><span class="ls-t"><b>' + esc(l.title) + '</b><small>질문 ' + (l.qs || []).filter(Boolean).length + '개' + (lead ? ' · 답변 ' + n + '명' : '') + '</small></span><span class="ls-st">' + st + '</span></a>';
        }).join('') || '<p class="sub">아직 올린 영상이 없어요.</p>') +
        (lead ? '<a class="btn small ghost" style="margin-top:10px" href="#/lesson/new?sg=' + encodeURIComponent(g.name) + '">＋ 교육 영상 올리기</a>' : '') + '</div>' : '') +
      '<div class="sec-title"><b>💬 ' + esc(g.name) + ' 나눔</b><a href="#/write?to=sg&sg=' + encodeURIComponent(g.name) + '">글쓰기 ✎</a></div>' +
      (posts.map(function (p) { return postCard(p, true); }).join('') || '<p class="empty">소모임에 첫 나눔을 남겨 보세요.</p>') +
      (names.length ? '<details class="card"><summary style="font-weight:700;cursor:pointer">👥 식구 ' + names.length + '명 보기</summary><div class="members">' + names.map(function (n) { return '<span>' + esc(n) + (n === g.leader ? ' (담당)' : '') + '</span>'; }).join('') + '</div></details>' : '');
  }
  // 교육 영상 한 편: 영상 → 「다 봤어요」 → 질문에 답하기 · 담당자는 모든 답변 보고 답글
  function lesson(id, q) {
    sgSeed();
    if (id === 'new') return lessonForm(q.sg, null);
    var l = (S.lessons || []).filter(function (x) { return x.id === id; })[0], g = l && sgOf(l.sg);
    renderTop({ back: g ? g.name : '목장방', white: true });
    if (!l || !g || mySgs().indexOf(g) < 0) return '<p class="empty">영상을 찾을 수 없어요.</p>';
    if (q.edit && sgLeadMe(g)) return lessonForm(g.name, l);
    var a = myAnswer(l.id) || {}, watched = !!a.watched, yt = ytId(l.url), lead = sgLeadMe(g), qs = (l.qs || []).filter(Boolean);
    var html = '<div class="card ls-card"><div class="label">' + esc(g.name) + ' · ' + (l.no || '') + '강</div><div class="h1" style="margin:2px 0 10px">' + esc(l.title) + '</div>' +
        (yt ? '<div class="ls-video"><iframe src="https://www.youtube.com/embed/' + yt + '?rel=0" title="' + esc(l.title) + '" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>' +
            '<a class="sub" href="https://youtu.be/' + yt + '" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px">유튜브에서 열기 ›</a>'
          : l.url ? '<a class="btn ghost" href="' + esc(l.url) + '" target="_blank" rel="noopener">▶ 영상 보러 가기</a>' : '<p class="sub">영상 링크가 아직 없어요.</p>') +
        (l.note ? '<p class="sub" style="margin-top:8px">' + esc(l.note) + '</p>' : '') +
        '<button class="btn' + (watched ? '' : ' ghost') + '" style="margin-top:12px" data-lswatch="' + esc(l.id) + '">' + (watched ? '✓ 영상 다 봤어요' : '영상 다 봤어요') + '</button></div>';
    html += '<form class="card" id="lsForm" data-ls="' + esc(l.id) + '" style="display:flex;flex-direction:column;gap:12px"><b>✏️ 질문에 답해 주세요</b>' +
      (watched ? '' : '<p class="sub">영상을 다 본 뒤 「영상 다 봤어요」를 누르면 답을 보낼 수 있어요.</p>') +
      qs.map(function (t, i) { return '<label class="field"><span>' + (i + 1) + '. ' + esc(t) + '</span><textarea name="a' + i + '" rows="3" maxlength="600"' + (watched ? '' : ' disabled') + '>' + esc((a.a || [])[i] || '') + '</textarea></label>'; }).join('') +
      '<p class="sub" style="font-size:.78rem">🔒 답변은 나와 담당자' + (g.leader ? '(' + esc(g.leader) + ')' : '') + ', 목사님만 볼 수 있어요.</p>' +
      '<button class="btn"' + (watched ? '' : ' disabled') + '>' + (a.a && a.a.some(Boolean) ? '답변 고치기' : '답변 보내기') + '</button></form>';
    if (a.reply) html += '<div class="card green"><b style="color:var(--green-d)">💬 ' + esc(a.replyBy || '담당자') + '님의 답글</b><p style="margin-top:6px">' + esc(a.reply) + '</p></div>';
    if (lead) {
      var all = (S.answers || []).filter(function (x) { return x.lesson === l.id; });
      html += '<div class="sec-title"><b>📋 답변 모아 보기 ' + all.filter(function (x) { return x.a && x.a.some(Boolean); }).length + '명</b><a href="#/lesson/' + encodeURIComponent(l.id) + '?edit=1">영상 고치기</a></div>' +
        (all.map(function (x) {
          return '<div class="card ans-card"><div class="sec-title" style="margin:0 0 6px"><b>' + esc(x.name || '') + '</b><span class="sub">' + (x.watched ? '영상 봄' : '영상 안 봄') + (x.at ? ' · ' + esc(x.at) : '') + '</span></div>' +
            qs.map(function (t, i) { return '<div class="ans-q">' + (i + 1) + '. ' + esc(t) + '</div><p class="ans-a">' + (x.a && x.a[i] ? esc(x.a[i]) : '<span class="sub">(아직 안 씀)</span>') + '</p>'; }).join('') +
            '<form class="row ans-reply" data-areply="' + esc(x.id) + '"><input name="r" maxlength="300" placeholder="답글 남기기" value="' + esc(x.reply || '') + '"><button class="btn small" style="flex:0 0 auto">' + (x.reply ? '고치기' : '보내기') + '</button></form></div>';
        }).join('') || '<p class="empty">아직 답변이 없어요.</p>');
    }
    return html;
  }
  function lessonForm(sgName, l) {
    var g = sgOf(sgName);
    renderTop({ back: g ? g.name : '목장방', white: true });
    if (!g || !sgLeadMe(g)) return '<p class="empty">담당자만 영상을 올릴 수 있어요.</p>';
    var no = l ? l.no : lessonsOf(g.name).length + 1, qs = l ? l.qs || [] : [];
    return '<form class="card" id="lsNew" data-sg="' + esc(g.name) + '"' + (l ? ' data-id="' + esc(l.id) + '"' : '') + ' style="display:flex;flex-direction:column;gap:10px"><b>' + (l ? '교육 영상 고치기' : '📺 ' + esc(g.name) + ' 교육 영상 올리기') + '</b>' +
      '<div class="row"><label class="field" style="flex:0 0 80px"><span>몇 강</span><input name="no" type="number" min="1" max="99" value="' + no + '"></label><label class="field"><span>제목</span><input name="title" required maxlength="40" value="' + esc(l ? l.title : '') + '" placeholder="예: 하나님은 어떤 분이신가요?"></label></div>' +
      '<label class="field"><span>영상 링크 (유튜브 「공유」 → 링크 복사 · 「일부 공개」 영상도 돼요)</span><input name="url" type="url" value="' + esc(l ? l.url : '') + '" placeholder="https://youtu.be/..."></label>' +
      '<label class="field"><span>짧은 안내 (선택)</span><input name="note" maxlength="100" value="' + esc(l ? l.note || '' : '') + '"></label>' +
      [0, 1, 2, 3, 4].map(function (i) { return '<label class="field"><span>질문 ' + (i + 1) + (i ? ' (선택)' : '') + '</span><input name="q' + i + '" maxlength="100"' + (i ? '' : ' required') + ' value="' + esc(qs[i] || '') + '"></label>'; }).join('') +
      (l ? '' : '<label class="check"><input type="checkbox" name="push" checked>소모임 식구에게 알림 보내기</label>') +
      '<button class="btn">' + (l ? '고치기' : '올리기') + '</button>' + (l ? '<button type="button" class="btn ghost" data-lsdel="' + esc(l.id) + '">이 영상 지우기</button>' : '') + '</form>';
  }
  function bindLesson() {
    var w = $('[data-lswatch]');
    if (w) w.onclick = function () {
      var id = w.dataset.lswatch, l = (S.lessons || []).filter(function (x) { return x.id === id; })[0], a = myAnswer(id), on = !(a && a.watched);
      if (CLOUD) { put(YG.saveAnswer(l, { watched: on }), on ? '다 봤어요 ✓ 이제 질문에 답해 주세요' : ''); return; }
      if (!a) { a = { id: id + '_me', sg: l.sg, lesson: id, uid: 'me', name: S.me.name, a: [] }; S.answers.push(a); }
      a.watched = on; save(); route(); if (on) toast('다 봤어요 ✓ 이제 질문에 답해 주세요');
    };
    var f = $('#lsForm');
    if (f) f.onsubmit = function (e) {
      e.preventDefault();
      var id = f.dataset.ls, l = (S.lessons || []).filter(function (x) { return x.id === id; })[0];
      var ans = [].map.call(f.querySelectorAll('textarea'), function (t) { return t.value.trim(); });
      if (!ans.some(Boolean)) { toast('한 가지라도 적어 주세요.'); return; }
      if (CLOUD) { f.querySelector('.btn').disabled = true; put(YG.saveAnswer(l, { a: ans, watched: true }), '답변을 보냈어요. 담당자가 읽어요 🙏'); return; }
      var a = myAnswer(id); if (!a) { a = { id: id + '_me', sg: l.sg, lesson: id, uid: 'me', name: S.me.name }; S.answers.push(a); }
      a.a = ans; a.watched = true; a.at = '방금'; save(); toast('답변을 보냈어요. 담당자가 읽어요 🙏'); route();
    };
    document.querySelectorAll('[data-areply]').forEach(function (rf) {
      rf.onsubmit = function (e) {
        e.preventDefault();
        var t = rf.r.value.trim(), x = (S.answers || []).filter(function (y) { return y.id === rf.dataset.areply; })[0]; if (!x) return;
        if (CLOUD) { put(YG.replyAnswer(x, t), '답글을 남겼어요'); return; }
        x.reply = t; x.replyBy = S.me.name; save(); toast('답글을 남겼어요'); route();
      };
    });
    var nf = $('#lsNew');
    if (nf) nf.onsubmit = function (e) {
      e.preventDefault();
      var sg = nf.dataset.sg, l = { sg: sg, no: Number(nf.no.value) || 1, title: nf.title.value.trim(), url: nf.url.value.trim(), note: nf.note.value.trim(),
        qs: [0, 1, 2, 3, 4].map(function (i) { return nf['q' + i].value.trim(); }).filter(Boolean) };
      var push = nf.push && nf.push.checked, back = '#/talk/group?sg=' + encodeURIComponent(sg);
      if (CLOUD) {
        var job = nf.dataset.id ? YG.updLesson(nf.dataset.id, l) : YG.addLesson(l);
        if (push) job = job.then(function () { return YG.notice({ kind: 'group', title: sg + ' 교육 영상이 올라왔어요', body: l.no + '강 · ' + l.title, url: back }, 'sg:' + sg); });
        put(job.then(function () { location.hash = back; }), nf.dataset.id ? '고쳤어요' : '영상을 올렸어요');
        return;
      }
      if (nf.dataset.id) { var o = S.lessons.filter(function (x) { return x.id === nf.dataset.id; })[0]; Object.assign(o, l); }
      else { l.id = 'l' + Date.now(); S.lessons.push(l); }
      save(); toast(nf.dataset.id ? '고쳤어요' : '영상을 올렸어요' + (push ? ' · 식구들에게 알림을 보냈어요' : '')); location.hash = back;
    };
    var d = $('[data-lsdel]');
    if (d) d.onclick = function () {
      if (!confirm('이 교육 영상을 지울까요? 받은 답변은 남아 있어요.')) return;
      var l = (S.lessons || []).filter(function (x) { return x.id === d.dataset.lsdel; })[0], back = '#/talk/group?sg=' + encodeURIComponent(l.sg);
      if (CLOUD) { put(YG.delLesson(l).then(function () { location.hash = back; }), '지웠어요'); return; }
      S.lessons = S.lessons.filter(function (x) { return x !== l; }); save(); location.hash = back;
    };
  }
  // 관리자: 소모임 만들기 · 담당자 · 식구 넣기
  function adminSgroups() {
    adminTop(1); sgSeed();
    var people = (S.people || []).slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; });
    return (S.sgroups || []).map(function (g, gi) {
      var K = sgKind(g.kind), names = g.names || [];
      return '<details class="card sg-adm"><summary><b>' + K[1] + ' ' + esc(g.name) + '</b><span class="sub"> · ' + K[2] + ' · 식구 ' + names.length + '명' + (g.leader ? ' · 담당 ' + esc(g.leader) : '') + '</span></summary>' +
        '<label class="check" style="margin-top:10px"><input type="checkbox" data-sgopen="' + gi + '"' + (g.open ? ' checked' : '') + '>열린 방 (성도가 스스로 들어오고 나가요 · 중보기도방)</label>' +
        '<label class="field" style="margin-top:10px"><span>소개</span><input data-sgdesc="' + gi + '" maxlength="80" value="' + esc(g.desc || '') + '"></label>' +
        '<label class="field"><span>담당자 (교육 영상을 올리고 답변을 봐요)</span><select data-sglead="' + gi + '"><option value="">정하지 않음</option>' + people.map(function (p) { return '<option value="' + esc(p.id || p.name) + '"' + (p.name === g.leader ? ' selected' : '') + '>' + esc(p.name) + (p.group ? ' · ' + esc(p.group) : '') + '</option>'; }).join('') + '</select></label>' +
        '<div class="sub" style="font-weight:700;margin:8px 0 4px">식구 고르기</div><div class="sg-pick">' + people.map(function (p) { var on = names.indexOf(p.name) >= 0; return '<label class="' + (on ? 'on' : '') + '"><input type="checkbox" data-sgmem="' + gi + '" value="' + esc(p.id || p.name) + '"' + (on ? ' checked' : '') + '>' + esc(p.name) + '</label>'; }).join('') + '</div>' +
        '<button class="btn small ghost" style="margin-top:10px" data-sgdel="' + gi + '">이 소모임 지우기</button></details>';
    }).join('') +
      '<form class="card" id="sgForm" style="display:flex;flex-direction:column;gap:10px"><b>＋ 새 소모임 만들기</b>' +
        '<label class="field"><span>이름</span><input name="n" required maxlength="20" placeholder="예: 새신자반, 목자학교, 2여선교회"></label>' +
        '<label class="field"><span>종류</span><select name="k">' + SG_KINDS.map(function (k) { return '<option value="' + k[0] + '">' + k[1] + ' ' + k[2] + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>소개 (선택)</span><input name="d" maxlength="80"></label><label class="check"><input type="checkbox" name="o">열린 방 (성도가 스스로 들어오고 나가요 · 중보기도방)</label><button class="btn">만들기</button></form>' +
      '<p class="sub">한 사람이 여러 소모임에 들 수 있어요. 소모임 식구는 나눔 › 목장방 맨 위 칩에서 들어가요.</p>';
  }
  function bindSgAdmin() {
    var f = $('#sgForm');
    if (f) f.onsubmit = function (e) {
      e.preventDefault();
      var n = f.n.value.trim(); if (!n) return;
      if (sgOf(n)) { toast('이미 있는 이름이에요'); return; }
      var g = { id: n, name: n, kind: f.k.value, open: f.o.checked, desc: f.d.value.trim(), leader: '', names: [] };
      if (CLOUD) { put(YG.addSgroup(g), n + '을 만들었어요'); return; }
      S.sgroups.push(g); save(); toast(n + '을 만들었어요'); route();
    };
    function personOf(v) { return (S.people || []).filter(function (p) { return (p.id || p.name) === v; })[0]; }
    document.querySelectorAll('[data-sgopen]').forEach(function (c) { c.onchange = function () { var g = S.sgroups[c.dataset.sgopen]; if (CLOUD) { put(YG.updSgroup(g, { open: c.checked }), c.checked ? '열린 방으로 바꿨어요' : '닫힌 방으로 바꿨어요'); return; } g.open = c.checked; save(); toast('바꿨어요'); }; });
    document.querySelectorAll('[data-sgdesc]').forEach(function (i) { i.onchange = function () { var g = S.sgroups[i.dataset.sgdesc]; if (CLOUD) { put(YG.updSgroup(g, { desc: i.value.trim() }), '소개를 바꿨어요'); return; } g.desc = i.value.trim(); save(); toast('소개를 바꿨어요'); }; });
    document.querySelectorAll('[data-sglead]').forEach(function (s) {
      s.onchange = function () {
        var g = S.sgroups[s.dataset.sglead], p = personOf(s.value);
        if (CLOUD) { put(YG.updSgroup(g, { leader: p ? p.name : '', leaderUid: p ? p.id : '' }), '담당자를 정했어요'); return; }
        g.leader = p ? p.name : ''; save(); toast('담당자를 정했어요'); route();
      };
    });
    document.querySelectorAll('[data-sgmem]').forEach(function (c) {
      c.onchange = function () {
        var g = S.sgroups[c.dataset.sgmem], p = personOf(c.value); if (!p) return;
        if (CLOUD) { put(YG.setSgMember(g, p, c.checked), p.name + (c.checked ? '님을 넣었어요' : '님을 뺐어요')); return; }
        g.names = (g.names || []).filter(function (n) { return n !== p.name; }); if (c.checked) g.names.push(p.name);
        if (p.name === S.me.name) { S.me.sgs = (S.me.sgs || []).filter(function (n) { return n !== g.name; }); if (c.checked) S.me.sgs.push(g.name); }
        c.parentNode.classList.toggle('on', c.checked); save();
      };
    });
    document.querySelectorAll('[data-sgdel]').forEach(function (b) {
      b.onclick = function () {
        var g = S.sgroups[b.dataset.sgdel];
        if (!confirm('「' + g.name + '」 소모임을 지울까요? 교육 영상과 답변은 남지만 더 이상 들어갈 수 없어요.')) return;
        if (CLOUD) { put(YG.delSgroup(g), '지웠어요'); return; }
        S.sgroups = S.sgroups.filter(function (x) { return x !== g; }); save(); route();
      };
    });
  }
  function bindTalk() {
    document.querySelectorAll('[data-irjoin]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); joinRoom(b.dataset.irjoin, true); }; });
    document.querySelectorAll('[data-irleave]').forEach(function (b) { b.onclick = function () { if (confirm('「' + b.dataset.irleave + '」에서 나올까요? 언제든 다시 들어올 수 있어요.')) joinRoom(b.dataset.irleave, false); }; });
    var tp = document.getElementById('tdPlayer');   // 성경통독 영상: 누르면 그 자리에서 재생
    if (tp) {
      var play = function (id) { tp.outerHTML = '<div class="player" id="tdPlayer"><iframe src="https://www.youtube.com/embed/' + id + '?rel=0&playsinline=1&autoplay=1" title="성경통독" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>'; tp = document.getElementById('tdPlayer'); };
      tp.onclick = function () { play(tp.dataset.rv); };
      document.querySelectorAll('.td-more [data-rv]').forEach(function (b) { b.onclick = function () {
        document.querySelectorAll('.td-more [data-rv]').forEach(function (x) { x.classList.toggle('on', x === b); });
        document.getElementById('tdT').textContent = b.dataset.rvt; document.getElementById('tdS').textContent = b.dataset.rvs;
        play(b.dataset.rv); b.closest('details').open = false; window.scrollTo({ top: document.getElementById('tdPlayer').getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' });
      }; });
    }
    document.querySelectorAll('[data-react]').forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); react(b.dataset.react); route(); };
    });
    document.querySelectorAll('[data-rsvp]').forEach(function (b) {
      b.onclick = function () {
        var g = b.dataset.rsvp === 'yes', next = S.meeting.going === g ? null : g;
        if (CLOUD) { put(YG.rsvp(next)); return; }
        S.meeting.going = next; save(); route();
      };
    });
    var mf = $('#meetForm');
    if (mf) mf.onsubmit = function (e) {
      e.preventDefault();
      var t = mf.t.value.trim(); if (!t) return;
      put(YG.setMeeting(t).then(function () { return YG.notice({ kind: 'group', title: '목장 모임 안내', body: t, url: '#/talk/group' }, S.me.group); }), '모임 공지를 올리고 목장 식구에게 알렸어요');
    };
    var gf = $('#groupForm');
    if (gf) gf.onsubmit = function (e) { e.preventDefault(); S.me.group = gf.g.value.trim(); save(); route(); };
    document.querySelectorAll('[data-pickg]').forEach(function (b) { b.onclick = function () { S.me.group = b.dataset.pickg; S.meeting = { text: '', going: null }; save(); route(); window.scrollTo(0, 0); }; });
    var lg = $('[data-leaveg]'); if (lg) lg.onclick = function () { S.me.group = ''; save(); route(); window.scrollTo(0, 0); };
    bindGp(); bindQa();
    bindPrayer();
    bindBible();
  }
  function react(id) {
    var p = S.posts.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    if (CLOUD) { put(YG.react(p)); }
    p.reacted = !p.reacted; p.count += p.reacted ? 1 : -1; save();   // 화면은 바로 바꾸고, 서버 답이 오면 다시 맞춤
  }

  // 글쓰기
  // 글쓰기 (나연 2026-12-05): 나눔 오른쪽 위 연필 → 블로그 글처럼 한 화면에서
  //   ① 어떤 글인가요(기도·말씀 묵상·필사·이야기) → ② 글 내용 → ③ 공개 범위. 저장 곳은 각 방과 같음
  var WKINDS = [
    ['pray', '🙏', '기도', '회개 · 중보 · 감사 · 자유 기도'],
    ['word', '📖', '말씀 묵상', '마음에 남은 구절과 오늘의 적용'],
    ['qt', '✍️', '필사', '큐티 책 사진이나 직접 타이핑'],
    ['group', '💬', '이야기 나눔', '목장 · 교회 식구와 나누는 이야기'],
  ];
  var GSCOPES = [['pastor', '🔒 목사님께만', '담임목사님만 보실 수 있어요.'], ['group', '🏡 우리 목장', '우리 목장 식구만 볼 수 있어요.'], ['all', '⛪ 교회 전체', '등록 교인 모두 볼 수 있어요.']];
  function wScopes(k) { return k === 'pray' ? PSCOPES : k === 'word' ? WSCOPES : k === 'qt' ? QSCOPES : GSCOPES; }
  function write(q) {
    if (!S.me || !S.me.approved) { location.hash = '#/talk'; return ''; }
    var sgTo = q.to === 'sg' && q.sg ? q.sg : '';
    var k = sgTo ? 'group' : ({ pray: 'pray', word: 'word', qt: 'qt', group: 'group' })[q.k || q.cat] || 'group';
    renderTop({ back: '취소', white: true, right: '<button class="pill-btn" id="postBtn" disabled>올리기</button>' });
    return '<div class="wr" data-k="' + k + '" data-to="' + esc(q.to || '') + '" data-sg="' + esc(sgTo) + '">' +
      '<div class="wr-step"><i>1</i>어떤 글인가요?</div>' +
      '<div class="wr-kinds" id="wrKind">' + WKINDS.filter(function (x) { return !sgTo || x[0] === 'group'; }).map(function (x) {
        return '<button type="button" class="wr-k' + (x[0] === k ? ' on' : '') + '" data-v="' + x[0] + '"><span>' + x[1] + '</span><b>' + x[2] + '</b><small>' + x[3] + '</small></button>'; }).join('') + '</div>' +
      '<div class="wr-step"><i>2</i>글 내용</div>' +
      '<div class="card wr-body"><div id="wrExtra"></div>' +
        '<textarea id="wText" rows="10" maxlength="3000"></textarea><div class="counter"><span id="wCount">0</span> / 3000</div>' +
        '<label class="ph-photo" id="wrPhotoL"><input type="file" accept="image/*" id="wrFile" hidden><span id="wrPrev">📷 사진 함께 올리기 (선택)</span></label><div id="wrPics" hidden></div></div>' +
      '<div class="card pic-ask" id="wrAsk" hidden>🙂 다른 분이나 아이들 얼굴이 나왔다면, 올려도 괜찮은지 먼저 여쭤봐 주세요.</div>' +
      '<div class="wr-step"><i>3</i>누구에게 보일까요?</div>' +
      '<div class="card wr-scope"><div class="chips" id="scopePick" style="margin:0;flex-wrap:wrap;overflow:visible"></div><div class="ph-help" id="wrScopeHelp" style="margin-top:8px"></div></div>' +
      (/환우/.test(sgTo) ? '<label class="check card" style="margin:0 0 10px"><input type="checkbox" id="wrOk">아픈 분(또는 가족)께 기도 부탁을 올려도 된다는 허락을 받았어요 (필수)</label>' : '') +
      '<button class="btn" id="postBtn2" disabled style="width:100%">올리기</button>' +
      '<div class="card green sub" style="color:#55705f;margin-top:12px">💡 다른 사람의 이름이나 사정은 허락을 받고 적어 주세요.</div></div>';
  }
  function bindWrite() {
    var t = $('#wText'), box = $('.wr'); if (!t || !box) return;
    var shot = null, sgTo = box.dataset.sg, to0 = box.dataset.to;
    // 사진 여러 장 (이야기 나눔·소모임)
    var multi = CLOUD && YG.canPics && YG.canPics(), pics = [], sent = {}, album = '', prep = 0, prepAll = 0, allOpen = false, sending = false;
    function picOn() { return multi && kind() === 'group' && ($('#scopePick .on') || { dataset: {} }).dataset.v !== 'pastor'; }
    function drawPics() {
      var w = $('#wrPics'); if (!w) return;
      w.hidden = !picOn(); $('#wrAsk').hidden = w.hidden || !pics.length;
      var mx = YG.picMax(), show = allOpen || pics.length <= 7 ? pics.length : 6;
      w.innerHTML = '<div class="pk-h"><span>📷 사진 (선택)</span><span>' + (prep ? '준비하는 중 ' + (prepAll - prep) + ' / ' + prepAll : pics.length + ' / ' + mx + '장') + '</span></div><div class="pk-g">' +
        pics.slice(0, show).map(function (x, i) { return '<i class="pc" style="background-image:url(' + x.url + ')"><button type="button" data-pkx="' + i + '" aria-label="사진 ' + (i + 1) + ' 빼기"' + (sending ? ' hidden' : '') + '>✕</button></i>'; }).join('') +
        (show < pics.length ? '<button type="button" class="pk-m" id="pkAll">+' + (pics.length - show) + '</button>' : '') +
        (pics.length < mx && !prep && !sending ? '<label class="pk-a"><input type="file" accept="image/*" multiple id="pkF" hidden><b>＋</b>' + (pics.length ? '더 넣기' : '사진 고르기') + '</label>' : '') + '</div><div class="sub" style="margin-top:8px">앨범에서 여러 장을 한 번에 고를 수 있어요.</div>';
      var f = $('#pkF'); if (f) f.onchange = function () { addPics([].slice.call(f.files || [])); };
      var a = $('#pkAll'); if (a) a.onclick = function () { allOpen = true; drawPics(); };
      w.querySelectorAll('[data-pkx]').forEach(function (b) { b.onclick = function () { pics.splice(+b.dataset.pkx, 1); fresh(); drawPics(); ready(); }; });
    }
    function fresh() { album = ''; sent = {}; }   // 사진이 바뀌면 처음부터 새 앨범으로
    function addPics(l) {
      var left = YG.picMax() - pics.length, bad = 0;
      if (l.length > left) { toast('사진은 ' + YG.picMax() + '장까지예요. 앞에서부터 ' + left + '장만 넣을게요.'); l = l.slice(0, left); }
      if (!l.length) return;
      fresh(); prep = prepAll = l.length; drawPics(); ready();
      (function next() {
        var f = l.shift(); if (!f || !box.isConnected) { prep = 0; if (box.isConnected) { drawPics(); ready(); } if (bad) toast('열 수 없는 사진 ' + bad + '장은 뺐어요.'); return; }
        shrinkPic(f, function (x) { if (x) pics.push(x); else bad++; prep--; drawPics(); next(); });
      })();
    }
    function kind() { return $('#wrKind .on').dataset.v; }
    function ready() { var ok = !prep && !sending && (!!t.value.trim() || ((kind() === 'qt' || sgTo) && !!shot) || (picOn() && pics.length > 0)); $('#postBtn').disabled = $('#postBtn2').disabled = !ok; }
    function applyKind(k) {
      var r = todayReading && todayReading(), p = r && parseRange(r.text), ref = p ? p.name + ' ' + p.from + (p.to > p.from ? '-' + p.to : '') + '장' : '';
      $('#wrExtra').innerHTML = k === 'pray' ? '<div class="sub wr-lb">어떤 기도인가요?</div><div class="chips" id="wrHead" style="margin:0 0 10px;flex-wrap:wrap;overflow:visible">' + HSHOW.map(headOf).map(function (h, i) { return '<button type="button" class="chip' + (i === 0 ? ' on' : '') + '" data-v="' + h[0] + '">' + h[2] + ' ' + esc(h[1]) + '</button>'; }).join('') + '</div>'
        : k === 'word' ? '<div class="sub wr-lb">마음에 남은 구절</div><input id="wrVerse" maxlength="40" placeholder="예: 요한복음 8:32" value="' + esc(ref) + '" style="margin-bottom:10px">'
        : '';
      var ph = { pray: headOf('sorry')[3], word: '이 말씀으로 오늘 무엇을 붙잡을까요?', qt: '말씀 필사, 묵상, 적용, 기도를 자유롭게 적어 보세요. (사진만 올려도 돼요)', group: '교회 식구들과 나누고 싶은 이야기를 적어 보세요.' }[k];
      t.placeholder = ph;
      $('#wrPhotoL').hidden = !(k === 'pray' || k === 'qt' || (sgTo && !multi));   // 소모임(큐티방 등)도 사진 (나연 2026-12-08)
      var mx = k === 'qt' ? 3000 : 1000; t.maxLength = mx; $('#wCount').parentNode.lastChild.textContent = ' / ' + mx;   // 서버 글자 수 한도와 맞춤
      var sc = sgTo ? [['sg', '👥 ' + sgTo, sgTo + ' 식구만 볼 수 있어요.']] : wScopes(k);
      var def = sgTo ? 'sg' : k === 'group' ? (S.me && S.me.group ? 'group' : 'all') :   // 3차 미팅: 목장 이야기가 실수로 교회 전체에 가지 않게 기본은 우리 목장
 k === 'qt' ? 'qt' : 'me';
      if (!sc.some(function (s) { return s[0] === def; })) def = sc[0][0];
      $('#scopePick').innerHTML = sc.map(function (s) { return '<button type="button" class="chip' + (s[0] === def ? ' on' : '') + '" data-v="' + s[0] + '" data-h="' + esc(s[2]) + '">' + s[1] + '</button>'; }).join('');
      $('#wrScopeHelp').textContent = sc.filter(function (s) { return s[0] === def; })[0][2];
      var hp = $('#wrHead'); if (hp) hp.onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; hp.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); }); t.placeholder = headOf(b.dataset.v)[3]; };
      drawPics(); ready();
    }
    $('#wrKind').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; $('#wrKind').querySelectorAll('.wr-k').forEach(function (c) { c.classList.toggle('on', c === b); }); applyKind(b.dataset.v); };
    $('#scopePick').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; $('#scopePick').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); }); $('#wrScopeHelp').textContent = b.dataset.h + (multi && pics.length && kind() === 'group' && b.dataset.v === 'pastor' ? ' 사진은 함께 보낼 수 없어요.' : ''); drawPics(); ready(); };
    $('#wrFile').onchange = function () {
      var file = this.files && this.files[0]; if (!file) return;
      $('#wrPrev').textContent = '사진을 줄이는 중…';
      shrinkPhoto(file, function (url) {
        if (!url) { $('#wrPrev').textContent = '사진을 읽지 못했어요. 다시 골라 주세요.'; return; }
        shot = url; $('#wrPrev').innerHTML = '<img src="' + url + '" alt="고른 사진" style="max-width:100%;border-radius:10px"><small>다시 누르면 바꿀 수 있어요</small>'; ready();
      });
    };
    t.oninput = function () { $('#wCount').textContent = t.value.length; ready(); };
    function done(msg, url) { toast(msg); if (location.hash === url) route(); else location.replace(url); }
    function send() {
      var k = kind(), scope = $('#scopePick .on').dataset.v, v = t.value.trim(), day = dayKey(new Date()), img = (k === 'pray' || k === 'qt' || sgTo) ? (shot || '') : '';
      var wp = k === 'group' && picOn() && pics.length > 0;
      if (sending || prep || (!v && !((k === 'qt' || sgTo) && shot) && !wp)) return;
      if ($('#wrOk') && !$('#wrOk').checked) { toast('허락을 받았는지 체크해 주세요.'); return; }
      if (scope === 'group' && !S.me.group) { toast(CLOUD ? '아직 목장이 정해지지 않았어요.' : '목장방에서 목장을 먼저 정해 주세요.'); return; }
      var lock = function () { $('#postBtn').disabled = $('#postBtn2').disabled = true; };
      var fail = function (e) { console.warn(e); $('#postBtn').disabled = $('#postBtn2').disabled = false; toast('올리지 못했어요. 인터넷 연결을 확인해 주세요.'); };
      var shared = scope === 'pastor' ? '목사님께만 보냈어요 🙏' : scope === 'group' ? '목장 식구들과 나눴어요 🏡' : scope === 'qt' ? '큐티 모임과 나눴어요 📖' : scope === 'sg' ? sgTo + '에 올렸어요' : '교회와 나눴어요 ⛪';
      if (k === 'pray') {
        var head = $('#wrHead .on').dataset.v, url = '#/talk/prayer?t=' + scope;
        if (head === 'thanks') { S.thanksDays = S.thanksDays || {}; S.thanksDays[day] = 1; save(); }
        if (scope === 'me') { var pl = prayers(); pl.unshift({ id: 'q' + Date.now(), head: head, text: v, at: md(day), day: day, vow: null, img: img }); savePrayers(pl); return done('나만 보는 기도로 저장했어요 🔒', url); }
        if (CLOUD) { lock(); return YG.addPost({ cat: 'pray', head: head, scope: scope, text: v, vow: null, img: img }).then(function () { done(shared, url); }, fail); }
        S.posts.unshift({ id: 'p' + Date.now(), cat: 'pray', head: head, img: img, scope: scope, group: scope === 'group' ? S.me.group : undefined, author: S.me.name, text: v, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
        save(); return done(shared, url);
      }
      if (k === 'word') {
        var verse = ($('#wrVerse') || {}).value || '', wurl = '#/talk/bible';
        if (scope === 'me') { var wl = words(); wl.unshift({ id: 'm' + Date.now(), verse: verse.trim(), text: v, at: md(day) }); saveWords(wl); return done('나만 보는 묵상으로 저장했어요 🔒', wurl); }
        if (CLOUD) { lock(); return YG.addPost({ cat: 'word', verse: verse.trim(), scope: scope, text: v }).then(function () { done(shared, wurl); }, fail); }
        S.posts.unshift({ id: 'p' + Date.now(), cat: 'word', verse: verse.trim(), scope: scope, group: scope === 'group' ? S.me.group : undefined, author: S.me.name, text: v, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
        save(); return done(shared, wurl);
      }
      if (k === 'qt') {
        var qurl = '#/talk/bible?s=pil';
        if (scope === 'me') { var ql = qts(); ql.unshift({ id: 'k' + Date.now(), img: img, text: v, day: day }); if (!saveQts(ql)) { toast('휴대폰 저장 공간이 부족해요. 오래된 「나만 보기」 필사를 지워 주세요.'); return; } return done('오늘 필사를 저장했어요 ✍️', qurl); }
        if (scope === 'qt' && CLOUD && !S.me.qt) { toast('큐티 모임 식구로 등록되면 나눌 수 있어요. 관리자에게 말씀해 주세요.'); return; }
        if (CLOUD) { lock(); return YG.addPost({ cat: 'qt', scope: scope, text: v || '오늘의 필사', img: img, qday: day }).then(function () { done(shared, qurl); }, fail); }
        S.posts.unshift({ id: 'p' + Date.now(), cat: 'qt', scope: scope, author: S.me.name, text: v, img: img, qday: day, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
        save(); return done(shared, qurl);
      }
      var gurl = scope === 'group' ? '#/talk/group' : scope === 'sg' ? ((sgOf(sgTo) || {}).open ? '#/talk/prayer?ir=' : '#/talk/group?sg=') + encodeURIComponent(sgTo) : '#/talk/church';
      if (wp) {   // 사진을 먼저 모두 올리고, 다 되면 글을 올림
        var abc = 'abcdefghijklmnopqrstuvwxyz0123456789', b2 = $('#postBtn2'), n0 = pics.length;
        if (!album) { album = [].map.call(crypto.getRandomValues(new Uint8Array(20)), function (x) { return abc[x % 36]; }).join(''); sent = {}; }
        sending = true; lock(); drawPics(); t.readOnly = true;
        var end = function () { sending = false; t.readOnly = false; if (box.isConnected) { drawPics(); ready(); } };
        return YG.sendPics(album, pics, sent, function (n) { b2.textContent = '사진 올리는 중 ' + n + ' / ' + n0; }).then(function () {
          return YG.addPost({ cat: 'group', scope: scope, sg: scope === 'sg' ? sgTo : '', text: v, img: '', album: album, pics: n0 });
        }).then(function () { end(); YG.cleanPics(); if (box.isConnected) done(shared, gurl); else toast(shared); }, function (e) {
          console.warn(e); end(); b2.textContent = '남은 사진 이어서 올리기';
          toast(e && e.code === 'pic-full' ? '사진 보관함이 가득 찼어요. 관리자에게 알려 주세요.' : '사진을 다 올리지 못했어요. 인터넷을 확인하고 다시 눌러 주세요. 남은 사진만 올라가요.');
        });
      }
      if (CLOUD) { lock(); return YG.addPost({ cat: 'group', scope: scope, sg: scope === 'sg' ? sgTo : '', text: v, img: img }).then(function () { done(shared, gurl); }, fail); }
      S.posts.unshift({ id: 'p' + Date.now(), cat: 'group', scope: scope, group: scope === 'group' ? S.me.group : scope === 'sg' ? sgTo : undefined, author: S.me.name, text: v, img: img, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
      save(); done(shared, gurl);
    }
    $('#postBtn').onclick = $('#postBtn2').onclick = send;
    applyKind(box.dataset.k);
  }

  // 글 상세
  function post(id) {
    var p = S.posts.filter(function (x) { return x.id === id; })[0];
    renderTop({ back: '나눔', white: true, right: p && !p.notice ? '<button class="icon-btn" data-menu aria-label="더보기">' + svg('dots', 2.4) + '</button>' : '' });
    if (!p || !S.me || !S.me.approved || !canSee(p)) return '<p class="empty">글을 찾을 수 없어요.</p>';
    $('#app').classList.add('no-tabs');
    return '<div class="card post">' + (p.notice ? '<span class="tag">📌 공지</span>' :
        '<div class="who"><div><b>' + esc(p.author) + (p.scope === 'sg' ? '' : ' <span class="tag">' + (CATS[p.cat] || '') + '</span>') + ' <span class="tag gold">' + esc(p.scope === 'sg' && p.group ? p.group : SCOPES[p.scope] || '') + '</span></b><div class="sub">' + esc(p.at) + '</div></div></div>') +
        (p.img ? '<img class="qt-img" src="' + esc(p.img) + '" alt="올린 사진" style="width:100%;border-radius:12px;margin:8px 0">' : '') +   // 사진 글 (2026-12-09)
        collage(p) + (p.text ? '<p class="text" style="font-size:1.06rem">' + esc(p.text) + '</p>' : '') +
        (p.notice || (p.scope === 'pastor' && p.mine) ? '' : '<button class="rx' + (p.reacted ? ' on' : '') + '" data-react="' + esc(p.id) + '" style="font-size:.95rem;padding:7px 15px">' + (p.cat === 'pray' ? '🙏 기도했어요' : '🙌 아멘') + ' ' + p.count + '</button>') + '</div>' +
      '<div class="card"><div class="sub" style="font-weight:800">댓글 ' + p.comments.length + '</div>' +
        (p.comments.map(function (c) { return '<div class="comment"><div><b style="font-size:.9rem">' + esc(c.author) + '</b><div>' + esc(c.text) + '</div></div></div>'; }).join('') || '<p class="sub" style="padding:10px 0">첫 댓글을 남겨 보세요.</p>') + '</div>' +
      '<div style="height:70px"></div>' +
      '<form class="comment-bar" id="cForm"><input maxlength="300" placeholder="따뜻한 한마디를 남겨 주세요" aria-label="댓글"><button>등록</button></form>';
  }
  function bindPost(id) {
    var p = S.posts.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    var r = $('[data-react]');
    if (r) r.onclick = function () { react(id); route(); };
    var f = $('#cForm');
    if (f) f.onsubmit = function (e) {
      e.preventDefault();
      var v = f.querySelector('input').value.trim(); if (!v) return;
      if (CLOUD) { f.querySelector('button').disabled = true; put(YG.comment(p, v)); return; }
      p.comments.push({ author: S.me.name, text: v }); save(); route();
    };
    var m = $('[data-menu]');
    if (m) m.onclick = function () {
      var dim = document.createElement('div'); dim.className = 'dim'; dim.style.background = 'transparent';
      var pop = document.createElement('div'); pop.className = 'menu-pop';
      var canDel = p.mine || (CLOUD && (S.me.role === 'admin' || S.me.role === 'pastor'));
      pop.innerHTML = (canDel ? '<button class="danger" data-del>삭제하기</button>' : '') + (!p.mine && p.scope !== 'pastor' ? '<button class="danger" data-report>신고하기</button>' : '');
      function close() { dim.remove(); pop.remove(); }
      dim.onclick = close;
      pop.onclick = function (e) {
        var del = e.target.dataset.del !== undefined, rep = e.target.dataset.report !== undefined;
        if (del && !confirm('이 글을 지울까요? 되돌릴 수 없어요.')) return;
        if (CLOUD) {
          if (del) put(YG.removePost(p), '글을 지웠어요.');
          if (rep) put(YG.report(p), '신고했어요. 운영자가 확인할 때까지 숨겨져요.');
          close(); history.back(); return;
        }
        if (del) { S.posts = S.posts.filter(function (x) { return x !== p; }); toast('글을 지웠어요.'); }
        if (rep) { p.hidden = true; toast('신고했어요. 운영자가 확인할 때까지 숨겨져요.'); }
        save(); close(); history.back();
      };
      document.body.append(dim, pop);
    };
  }

  // 기도 공간 (2026-11-25 개편, 나연 아이디어): 말머리 7개 + 열람 범위 4가지
  // 「나만」은 예전처럼 이 휴대폰 안에만 저장(서버로 보내지 않음). 목사님만·목장만·전체는 나눔 글(cat 'pray' + head)로 서버에.
  // 이름 다듬기(2026-11-25): 모두 하나님께 건네는 말투로, 「기타」는 「자유롭게 기도해요」
  // 말머리 다듬기 2차(2026-11-25): 짧은 이름 + 고르면 바뀌는 안내 문구 [키, 이름, 그림, 안내]
  var HEADS = [
    ['joy', '주님을 기쁘시게', '😊', '오늘 주님을 기쁘시게 해 드린 일, 해 드리고 싶은 일을 적어 보세요.'],
    ['hard', '마음이 힘들어요', '😢', '힘든 마음을 있는 그대로 털어놓아도 괜찮아요.'],
    ['help', '도와주세요', '🙏', '주님의 도우심이 필요한 일을 구체적으로 적어 보세요.'],
    ['vow', '나의 기도 챌린지', '🏁', '챌린지 동안 붙잡을 기도 제목을 적어 보세요. 위에서 종류·기간·시간을 정해요.'],
    ['morning', '하루를 시작하며', '🌅', '오늘 하루를 주님께 맡겨요. 오늘 할 일과 만날 사람을 올려 드려 보세요.'],
    ['review', '하루를 돌아보며', '🌙', '하나님, 오늘 저 어땠나요? 하루를 돌아보며 적어 보세요.'],
    ['thanks', '감사 기도', '🌾', '오늘 감사한 일을 하나님께 올려 드려요. 쓰면 달력에 감사 도장이 찍혀요.'],
    ['inter', '중보 기도', '🤝', '누구를 위해, 무엇을 기도할지 적어 보세요.'],
    ['sorry', '회개 기도', '💧', '주님 앞에 내려놓고 싶은 것을 적어 보세요.'],
    ['etc', '자유 기도', '✏️', '하나님께 드리고 싶은 기도를 자유롭게 적어 보세요.'],
  ];
  var PSCOPES = [
    ['me', '🔒 나만 보기', '이 휴대폰 안에만 저장돼요. 목사님도 운영자도 볼 수 없어요.'],
    ['pastor', '🙏 목사님께만', '담임목사님만 보실 수 있어요.'],
    ['group', '🏡 우리 목장', '우리 목장 식구만 볼 수 있어요.'],
    ['all', '⛪ 교회 전체', '등록 교인 모두 볼 수 있어요.'],
  ];
  // 오늘의 기도 말머리는 4개만 보여 줌 (나연 2026-12-05). 예전 말머리 글은 그대로 보이게 HEADS는 남김
  var HSHOW = ['sorry', 'inter', 'thanks', 'etc'];
  function headOf(k) { return HEADS.filter(function (h) { return h[0] === k; })[0] || null; }
  function pscopeOf(k) { return PSCOPES.filter(function (s) { return s[0] === k; })[0] || PSCOPES[0]; }
  var PKEY = 'yegreen-prayer-v1';
  function prayers() { return privGet(PKEY); }
  function savePrayers(list) { privSet(PKEY, list); }
  function prayerSeed() {   // 시안: 다른 성도의 예시 기도 (함께 기도하기를 눌러 볼 수 있게)
    if (CLOUD || S.prayerSeed) return;
    S.prayerSeed = 1;
    S.posts.push(
      { id: 'h1', cat: 'pray', head: 'help', scope: 'group', group: null, author: '오평화', text: '다음 주 이사를 해요. 좋은 이웃을 만나고 아이들이 새 학교에 잘 적응하도록 도와주세요.', at: '오늘', count: 4, reacted: false, comments: [] },
      { id: 'h2', cat: 'pray', head: 'inter', scope: 'all', author: '서빛나', text: '투병 중인 친구 ○○를 위해 기도해요. 치료가 잘 되고 마음에 평안이 있기를.', at: '어제', count: 11, reacted: false, comments: [] },
      { id: 'h3', cat: 'pray', head: 'thanks', scope: 'all', author: '임찬양', text: '취업 소식 기다리던 것, 오늘 합격했어요! 함께 기도해 주신 분들 감사해요.', at: '2일 전', count: 15, reacted: false, comments: [], answered: 1 });
    save();
  }
  function prayerSeed2() {   // 시안: 열람 범위마다 예시 하나씩 (나연 요청 2026-11-25)
    if (CLOUD || S.prayerSeed2) return;
    S.prayerSeed2 = 1;
    S.posts.push(
      { id: 'h4', cat: 'pray', head: 'hard', scope: 'pastor', author: S.me.name, mine: true, text: '목사님, 요즘 회사 일로 마음이 많이 지쳐 있어요. 주일에 잠깐 이야기 나눌 수 있을까요?', at: '오늘', count: 0, reacted: false, comments: [] },
      { id: 'h5', cat: 'pray', head: 'inter', scope: 'group', group: null, author: '조은별', text: '이번 주 목장 모임에 처음 오시는 새가족이 편안하게 마음 열 수 있도록 함께 기도해 주세요.', at: '오늘', count: 2, reacted: false, comments: [] },
      { id: 'h6', cat: 'pray', head: 'joy', scope: 'all', author: '배새힘', text: '성탄절 새생명축제에 초대할 이웃 한 사람을 주님께서 보여 주세요. 주님 기뻐하실 선물을 드리고 싶어요.', at: '오늘', count: 7, reacted: false, comments: [] });
    var l = prayers();
    if (!l.some(function (x) { return x.id === 'qex'; })) { l.push({ id: 'qex', head: 'review', text: '하나님, 오늘 아이에게 짜증을 많이 냈어요. 내일은 한 번 더 참고 안아 주는 부모가 되게 해 주세요.', at: md(dayKey(new Date())), day: '' }); savePrayers(l); }
    save();
  }
  function prayerSeed3() {   // 시안: 진행 막대가 채워진 챌린지 예시 2개 (나연 요청 2026-11-25)
    if (CLOUD || S.prayerSeed3) return;
    S.prayerSeed3 = 1;
    function ago(n) { var d = new Date(); d.setDate(d.getDate() - n); return dayKey(d); }
    var l = prayers();
    l.push({ id: 'qv1', head: 'vow', text: '가족 구원을 위한 40일 작정 기도', at: md(ago(12)), day: ago(12), vow: { kind: 'vow', name: '', days: 40, mins: 30, start: ago(12) } },
      { id: 'qv2', head: 'vow', text: '21일 동안 날마다 감사 세 가지 찾기', at: md(ago(16)), day: ago(16), vow: { kind: 'thanks', name: '', days: 21, mins: 0, start: ago(16) } });
    savePrayers(l);
    S.vowDone = S.vowDone || {};
    var a = {}, b = {};
    for (var i = 1; i <= 12; i++) if (i !== 4 && i !== 9) a[ago(i)] = 1;   // 12일 중 10일
    for (var j = 1; j <= 16; j++) if (j !== 7) b[ago(j)] = 1;             // 16일 중 15일
    S.vowDone.qv1 = a; S.vowDone.qv2 = b;
    save();
  }
  function prayerSeed4() {   // 시안: 다른 성도가 목사님께만 보낸 힘든 기도 (목사님 한 줄 ❗ 예시, 나연 2026-11-26)
    if (CLOUD || S.prayerSeed5) return;
    S.prayerSeed5 = 1;
    if (!S.posts.some(function (x) { return x.id === 'h8'; })) S.posts.push({ id: 'h8', cat: 'pray', head: 'thanks', scope: 'pastor', author: '서빛나', mine: false, text: '목사님, 기도해 주신 덕분에 아버지 수술이 잘 끝났어요. 정말 감사합니다.', at: '어제', count: 0, reacted: false, comments: [] });
    if (S.posts.some(function (x) { return x.id === 'h7'; })) { save(); return; }
    S.posts.push({ id: 'h7', cat: 'pray', head: 'hard', scope: 'pastor', author: '강온유', mine: false, text: '목사님, 요즘 가정 일로 마음이 많이 무거워요. 주일에 잠깐 기도 받을 수 있을까요?', at: '오늘', count: 0, reacted: false, comments: [] });
    save();
  }  // 화면에 그릴 한 줄: 「나만」(이 휴대폰) 기도와 서버(나눔) 기도를 같은 모양으로
  function pFromLocal(x) { return { id: x.id, local: true, head: x.head || '', text: x.text, at: x.at, done: !!x.done, doneAt: x.done || '', scope: 'me', mine: true, count: 0, vow: x.vow || null, img: x.img || '' }; }
  function pFromPost(p) { return { id: p.id, post: p, head: p.head || '', text: p.text, at: p.at, done: !!p.answered, scope: p.scope, mine: !!p.mine, author: p.author, count: p.count || 0, reacted: !!p.reacted, vow: p.vow && p.vow.days ? p.vow : null, img: p.img || '' }; }
  // ---------- 작정 기도 (나연 요청 2026-11-25) ----------
  // 기간(일)·하루 시간(분)·시작일은 기도와 함께 저장, 날마다 체크한 기록(S.vowDone)은 이 휴대폰에 (성경읽기 기록과 같은 방식)
  function vowInfo(x) {
    var v = x.vow, start = new Date(v.start + 'T00:00:00'), end = new Date(start); end.setDate(end.getDate() + v.days - 1);
    var today = dayKey(new Date()), D = (S.vowDone || {})[x.id] || {}, n = 0, cells = '';
    for (var i = 0; i < v.days; i++) {
      var d = new Date(start); d.setDate(d.getDate() + i); var k = dayKey(d), on = !!D[k]; if (on) n++;
      cells += '<i class="' + (on ? 'on' : '') + (k === today ? ' t' : '') + (k > today ? ' f' : '') + '" title="' + (i + 1) + '일째"></i>';
    }
    var day = Math.floor((new Date(today + 'T00:00:00') - start) / 864e5) + 1;
    return { n: n, day: day, end: dayKey(end), active: day >= 1 && day <= v.days, over: day > v.days, todayOn: !!D[today], cells: cells };
  }
  function vowTime(m) { return m >= 60 ? (m % 60 ? Math.floor(m / 60) + '시간 ' + (m % 60) + '분' : (m / 60) + '시간') : m + '분'; }
  // 나의 기도 챌린지 종류 (2026-11-25, 나연 아이디어): [키, 이름, 그림, 기본 일수, 기본 분(0=시간 안 정함)]
  var CTYPES = [['vow', '작정 기도', '🔥', 40, 30], ['thanks', '감사 기도', '🌾', 21, 0], ['morning', '아침 기도', '🌅', 7, 10], ['word', '말씀 기도', '📖', 30, 20], ['custom', '직접 만들기', '✏️', 7, 10]];
  function ctypeOf(k) { return CTYPES.filter(function (c) { return c[0] === k; })[0] || CTYPES[0]; }
  function vowName(v) { var c = ctypeOf(v.kind); return c[2] + ' ' + (v.kind === 'custom' && v.name ? v.name : c[1]); }
  function vowTrack(x, small) {
    if (!x.vow) return '';
    var v = x.vow, f = vowInfo(x), mins = +v.mins || 0;
    var line = esc(vowName(v)) + ' ' + (+v.days || 0) + '일' + (mins ? ' · 하루 ' + vowTime(mins) : '') + ' · ' + md(v.start) + ' ~ ' + md(f.end);
    var did = mins ? '오늘 ' + vowTime(mins) + ' 기도했어요' : '오늘 드렸어요';
    if (!x.mine) return '<div class="vow-line">' + line + (f.active ? ' · ' + f.day + '일째' : '') + '</div>';
    var pct = Math.round(f.n / v.days * 100);
    return '<div class="vow' + (small ? ' sm' : '') + '"><div class="vow-line">' + line + '</div>' +
      '<div class="vow-bar"><span style="width:' + pct + '%"></span></div>' +
      '<div class="vow-st"><b>' + f.n + '</b> / ' + v.days + '일 드렸어요' + (f.active ? ' · 오늘 ' + f.day + '일째' : f.over ? ' · 챌린지 기간이 끝났어요' + (f.n >= v.days ? ' 🎉 완주!' : '') : ' · ' + md(v.start) + '에 시작해요') + '</div>' +
      (small ? '' : '<div class="vow-dots">' + f.cells + '</div>') +
      (f.active ? '<div class="row" style="flex-wrap:wrap;gap:6px">' +
        '<button class="btn small" data-ptgo="' + x.id + '">▶ 기도 시작하기' + (todayMin(x.id) ? ' · 오늘 ' + todayMin(x.id) + '분' : '') + '</button>' +
        '<button class="btn small ghost" data-vowck="' + x.id + '" style="flex:0 0 auto">' + (f.todayOn ? '✓ 오늘 체크됨' : '체크만 하기') + '</button></div>' : '') + '</div>';
  }
  function todayMin(id) { return ((S.vowMin || {})[id] || {})[dayKey(new Date())] || 0; }

  // ---------- 기도 타이머 + 배경 찬송 (나연 요청 2026-11-25) ----------
  // 배경 음악은 녹음 파일을 쓰지 않음. 저작권이 끝난(공공 저작물) 옛 찬송가 선율을 앱이 직접 연주 → 연주·녹음 저작권 걱정 없음
  // 배경 음악은 화면에서 뺌 (나연 2026-11-25: 성도님 연주 녹음을 받으면 다시). 아래 오르골 코드는 종소리(chime)와 나중을 위해 남겨 둠
  var AU = null;
  function audio() {
    try { if (!AU) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AU = new C(); } if (AU.state === 'suspended') AU.resume(); return AU; } catch (e) { return null; }
  }
  function nfreq(n) {
    var m = n.match(/^([A-G])(#|b)?(\d)$/); if (!m) return 0;
    var i = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, (12 * (+m[3] + 1) + i - 69) / 12);
  }
  function bell(ctx, out, f, t, len, vol) {   // 부드러운 피아노·오르골 소리
    [[1, 1], [2, .3], [3, .08]].forEach(function (h) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * h[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * h[1], t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.05);
    });
  }
  function chime() {   // 기도 시간이 다 되면: 맑은 종소리 세 번 + 진동
    var ctx = audio(); if (!ctx) return;
    var g = ctx.createGain(); g.gain.value = 0.5; g.connect(ctx.destination);
    [0, 1.2, 2.4].forEach(function (d) { var t = ctx.currentTime + d; bell(ctx, g, nfreq('E5'), t, 3, .35); bell(ctx, g, nfreq('G5'), t + .15, 3, .25); bell(ctx, g, nfreq('C6'), t + .3, 3.5, .25); });
    try { navigator.vibrate && navigator.vibrate([300, 200, 300, 200, 300]); } catch (e) {}
  }
  function myVows() {
    return prayers().map(pFromLocal).concat(S.posts.filter(function (p) { return p.mine && p.cat === 'pray'; }).map(pFromPost)).filter(function (x) { return x.vow; });
  }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  var PT_TICK = null;
  function ptClose() { clearInterval(PT_TICK); PT_TICK = null; var el = document.getElementById('pt'); if (el) el.remove(); document.body.style.overflow = ''; }
  function ptFinish(early) {   // 기도 끝: 기도한 시간 기록 + 오늘 체크
    var r = S.ptRun; if (!r) return;
    var k = dayKey(new Date(r.start)), min = Math.max(1, Math.round((Date.now() - r.start) / 60000));
    if (r.goal && !early) min = r.goal;
    S.vowMin = S.vowMin || {}; S.vowMin[r.id] = S.vowMin[r.id] || {}; S.vowMin[r.id][k] = (S.vowMin[r.id][k] || 0) + min;
    S.vowDone = S.vowDone || {}; S.vowDone[r.id] = S.vowDone[r.id] || {}; S.vowDone[r.id][k] = 1;
    S.ptRun = null; save();
    var x = myVows().filter(function (v) { return v.id === r.id; })[0], f = x && vowInfo(x);
    clearInterval(PT_TICK); PT_TICK = null;
    if (!early) chime();
    var el = document.getElementById('pt');
    if (el) el.querySelector('.pt-in').innerHTML = '<div class="pt-done"><div style="font-size:3rem">🙏</div><b>' + (early ? '오늘 ' + min + '분 기도했어요' : '오늘 ' + vowTime(min) + ' 기도를 마쳤어요') + '</b>' +
      (f ? '<p>' + esc(vowName(x.vow)) + ' · ' + f.n + ' / ' + (+x.vow.days || 0) + '일째 체크됐어요</p>' : '') +
      '<p class="pt-v">「쉬지 말고 기도하라」<br><small>데살로니가전서 5:17</small></p>' +
      '<button class="btn" data-ptclose>닫기</button></div>';
    if (el) el.querySelector('[data-ptclose]').onclick = function () { ptClose(); route(); };
  }
  function ptOpen() {
    var pill = document.getElementById('ptPill'); if (pill) pill.remove(); clearInterval(PILL_TICK); PILL_TICK = null;
    var r = S.ptRun; if (!r) return;
    var x = myVows().filter(function (v) { return v.id === r.id; })[0];
    if (!x) { S.ptRun = null; save(); return; }
    var el = document.getElementById('pt');
    if (!el) { el = document.createElement('div'); el.id = 'pt'; document.body.appendChild(el); }
    document.body.style.overflow = 'hidden';
    var R = 92, C = 2 * Math.PI * R;
    el.innerHTML = '<div class="pt-in"><button class="pt-down" data-ptdown aria-label="기도 화면 내려놓기">⌄ 내려놓기</button><div class="pt-top">' + esc(vowName(x.vow)) + ' · ' + vowInfo(x).day + '일째</div>' +
      '<p class="pt-text">' + esc(x.text) + '</p>' +
      '<div class="pt-ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="' + R + '" class="bg"/><circle cx="100" cy="100" r="' + R + '" class="fg" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '" id="ptArc"/></svg>' +
        '<div class="pt-time"><b id="ptTime">' + (r.goal ? mmss(r.goal * 60) : '0:00') + '</b><span id="ptSub">' + (r.goal ? '남은 시간' : '기도한 시간') + '</span></div></div>' +
      '<div class="pt-meta">' + (r.goal ? '목표 ' + vowTime(r.goal) + ' · ' : '') + new Date(r.start).toTimeString().slice(0, 5) + '에 시작</div>' +
      // 배경 음악은 뺌 (나연 2026-11-25: 성도님께 연주 녹음을 부탁할 예정, 녹음이 오면 다시 넣기)
      '<button class="btn pt-end" data-ptend>■ 기도 끝</button></div>';
    el.querySelector('[data-ptdown]').onclick = function () { ptHide(); };   // 기도는 계속, 화면만 아래 작은 띠로
    el.querySelector('[data-ptend]').onclick = function () {
      // 확인 창(confirm)은 일부 브라우저에서 막혀 반응이 없었음 → 시간이 남았으면 한 번 더 누르게 (2026-11-25)
      var btn = this, left = r.goal ? r.goal * 60 - (Date.now() - r.start) / 1000 : 0;
      if (r.goal && left > 30 && !btn.dataset.armed) {
        btn.dataset.armed = '1'; btn.textContent = '아직 ' + mmss(left) + ' 남았어요 · 한 번 더 누르면 마쳐요'; btn.classList.add('armed');
        setTimeout(function () { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = '■ 기도 끝'; btn.classList.remove('armed'); } }, 4000);
        return;
      }
      ptFinish(true);
    };
    function tick() {
      if (!S.ptRun) return;
      var gone = (Date.now() - r.start) / 1000;
      if (r.goal) {
        var left = r.goal * 60 - gone;
        $('#ptTime').textContent = mmss(left);
        $('#ptArc').setAttribute('stroke-dashoffset', String(C * Math.max(0, left) / (r.goal * 60)));
        if (left <= 0) ptFinish(false);
      } else {
        $('#ptTime').textContent = mmss(gone);
        $('#ptArc').setAttribute('stroke-dashoffset', String(C * (1 - (gone % 60) / 60)));
      }
    }
    clearInterval(PT_TICK); PT_TICK = setInterval(tick, 1000); tick();
  }
  window.addEventListener('hashchange', function () {
    if (!S.ptRun && document.getElementById('pt')) ptClose();   // 다 끝난 기도 화면은 다른 곳으로 가면 닫힘
    else if (S.ptRun && document.getElementById('pt')) ptHide();   // 기도 중에 다른 곳으로 가면 작은 띠로
    setTimeout(ptPill, 0);
  });
  // 기도 중인데 큰 화면을 내려놓았을 때: 아래에 「🙏 기도 중 12:30 · 돌아가기」 띠 (2026-11-25: 목장방이 기도 화면에 가려지던 문제)
  function ptHide() { clearInterval(PT_TICK); PT_TICK = null; var el = document.getElementById('pt'); if (el) el.remove(); document.body.style.overflow = ''; ptPill(); }
  var PILL_TICK = null;
  function ptPill() {
    var old = document.getElementById('ptPill');
    if (!S.ptRun || document.getElementById('pt')) { if (old) old.remove(); clearInterval(PILL_TICK); PILL_TICK = null; return; }
    if (!old) { old = document.createElement('button'); old.id = 'ptPill'; old.onclick = function () { old.remove(); clearInterval(PILL_TICK); PILL_TICK = null; ptOpen(); }; document.body.appendChild(old); }
    var draw = function () {
      var r = S.ptRun; if (!r) { old.remove(); clearInterval(PILL_TICK); PILL_TICK = null; return; }
      var gone = (Date.now() - r.start) / 1000, left = r.goal ? r.goal * 60 - gone : 0;
      if (r.goal && left <= 0) { old.remove(); clearInterval(PILL_TICK); PILL_TICK = null; ptOpen(); return; }   // 시간이 다 되면 큰 화면으로 (종소리)
      old.textContent = '🙏 기도 중 ' + (r.goal ? mmss(left) + ' 남음' : mmss(gone)) + ' · 돌아가기 ›';
    };
    draw(); clearInterval(PILL_TICK); PILL_TICK = setInterval(draw, 1000);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && S.ptRun && document.getElementById('pt')) { /* 화면이 다시 켜지면 바로 시간 맞춤 */ ptOpen(); } });
  // 감사 도장: 감사 기도를 쓴 날 (예전 감사일기 S.diary도 이어서 셈)
  function thanksDays() {
    var R = {};
    Object.keys(S.diary || {}).forEach(function (k) { R[k] = 1; });
    Object.keys(S.thanksDays || {}).forEach(function (k) { R[k] = 1; });
    prayers().forEach(function (x) { if (x.head === 'thanks' && x.day) R[x.day] = 1; });
    S.posts.forEach(function (p) { if (p.mine && p.cat === 'pray' && p.head === 'thanks' && p.ts) R[dayKey(new Date(p.ts))] = 1; });
    return R;
  }
  function monthGrid(R, mark) {   // 이번 달 도장 달력 (성경읽기·감사 기도 함께 씀)
    var now = new Date(), today = dayKey(now), y = now.getFullYear(), m = now.getMonth(), last = new Date(y, m + 1, 0).getDate(), first = new Date(y, m, 1).getDay(), n = 0, cells = '';
    for (var i = 0; i < first; i++) cells += '<span></span>';
    for (var dd = 1; dd <= last; dd++) {
      var k = dayKey(new Date(y, m, dd)), on = !!R[k]; if (on) n++;
      cells += '<span class="rd-c' + (on ? ' on' : '') + (k === today ? ' today' : '') + (k > today ? ' fut' : '') + '">' + (on ? mark : dd) + '</span>';
    }
    var d = new Date(), st = 0;
    if (!R[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (R[dayKey(d)]) { st++; d.setDate(d.getDate() - 1); }
    return { month: n, streak: st, html: '<div class="rd-month">' + ['일', '월', '화', '수', '목', '금', '토'].map(function (w) { return '<i>' + w + '</i>'; }).join('') + cells + '</div>' };
  }
  function prayerRoom(q) {
    q = q || {};
    var irOn = q.s === 'ir' || q.ir != null, irN = openRooms().filter(inRoom).length;
    var pseg = '<div class="seg qt-seg"><a href="#/talk/prayer"' + (irOn ? '' : ' class="on"') + '>🙏 기도</a><a href="#/talk/prayer?s=ir"' + (irOn ? ' class="on"' : '') + '>🤲 중보기도방' + (irN ? ' <small>' + irN + '</small>' : '') + '</a></div>';
    if (q.ir != null) return pseg + irRoom(q.ir);
    if (irOn) return pseg + irList();
    return pseg + prayerMain(q);
  }
  function prayerMain(q) {
    prayerSeed(); prayerSeed2(); prayerSeed3(); prayerSeed4();
    var isPastor = CLOUD ? S.me.role === 'pastor' : S.adminRole === 'pastor' && S.admin;
    var server = S.posts.filter(function (p) { return p.cat === 'pray' && p.head && !p.hidden && canSee(p); });
    // 아래 목록은 열람 범위 탭으로 (나연 요청 2026-11-25): 나만 · 목사님께 · 우리 목장 · 교회 전체
    var byScope = {
      me: prayers().map(pFromLocal),
      pastor: server.filter(function (p) { return p.scope === 'pastor'; }).map(pFromPost)
        .sort(function (a, b) { return (b.head === 'hard' && !b.mine ? 1 : 0) - (a.head === 'hard' && !a.mine ? 1 : 0); }),
      group: server.filter(function (p) { return p.scope === 'group'; }).map(pFromPost),
      all: server.filter(function (p) { return p.scope === 'all'; }).map(pFromPost),
    };
    var old = { mine: 'me', with: 'all' };
    var tab = byScope[q.t] ? q.t : old[q.t] || 'all';
    var hf = q.h && headOf(q.h) ? q.h : '';
    var pick = headOf(q.p) || headOf(hf) || headOf('sorry');
    if (pick[0] !== 'vow' && HSHOW.indexOf(pick[0]) < 0) pick = headOf('sorry');   // ?p=vow&c=thanks 로 들어오면 감사 기도 챌린지가 골라진 채로
    var ck = ctypeOf(q.c || 'vow');
    var list = byScope[tab].filter(function (x) { return !hf || x.head === hf; });
    var open = list.filter(function (x) { return !x.done; }), done = list.filter(function (x) { return x.done; });
    var hard = isPastor ? byScope.pastor.filter(function (x) { return !x.mine && x.head === 'hard' && !x.done; }).length : 0;
    function link(t, h) { return '#/talk/prayer?t=' + t + (h ? '&h=' + h : ''); }
    function item(x) {
      var h = headOf(x.head), sc = pscopeOf(x.scope);
      var acts = '';
      if (!x.mine && x.scope !== 'pastor') acts += '<button class="btn small' + (x.reacted ? '' : ' ghost') + '" data-pwith="' + x.id + '">🙏 함께 기도했어요 ' + x.count + '</button>';
      if (x.mine && !x.done) acts += '<button class="btn small ghost" data-pdone="' + x.id + '"' + (x.local ? ' data-local="1"' : '') + '>🙌 응답됐어요</button>';
      if (x.mine) acts += '<button class="btn small ghost" data-pdel="' + x.id + '"' + (x.local ? ' data-local="1"' : '') + ' style="flex:0 0 auto">지우기</button>';
      return '<div class="card pray-item' + (x.done ? ' done' : '') + (x.head === 'hard' && tab === 'pastor' && isPastor && !x.mine ? ' hard' : '') + '">' +
        '<div class="ph-top">' + (h ? '<span class="ph-head">' + h[2] + ' ' + esc(h[1]) + '</span>' : '') + '<span class="ph-scope">' + sc[1] + '</span></div>' +
        (x.mine ? '' : '<div class="sub" style="font-size:.8rem;margin-top:4px">' + esc(x.author || '') + '</div>') +
        '<p class="text" style="margin:6px 0 8px">' + esc(x.text) + '</p>' + (x.img ? '<img class="qt-img pr-img" src="' + esc(x.img) + '" alt="기도 사진" data-qtview="1">' : '') + (x.done ? '' : vowTrack(x)) +
        '<div class="sub" style="font-size:.76rem;margin-bottom:8px">' + esc(x.at) + (x.done ? ' · 🙌 응답됐어요' + (x.doneAt ? ' (' + esc(x.doneAt) + ')' : '') : '') +
          (x.mine && !x.local && x.scope !== 'pastor' && x.count ? ' · 🙏 ' + x.count + '명이 함께 기도했어요' : '') + '</div>' +
        (acts ? '<div class="row" style="flex-wrap:wrap">' + acts + '</div>' : '') + pastorThread(x) + '</div>';
    }
    var form = '<form class="card" id="prayForm" style="display:flex;flex-direction:column;gap:10px"><b>오늘의 기도</b>' +
        '<details class="ph-dd" id="phDD"><summary><span>어떤 기도인가요?</span><b id="phCur">' + pick[2] + ' ' + esc(pick[0] === 'vow' ? '나의 기도 챌린지' : pick[1]) + '</b></summary><div class="ph-pick" id="phPick">' + HSHOW.map(headOf).map(function (h) { return '<button type="button" class="ph-b' + (h[0] === pick[0] ? ' on' : '') + (h[0] === 'etc' ? ' wide' : '') + '" data-v="' + h[0] + '">' + h[2] + ' ' + esc(h[1]) + '</button>'; }).join('') +
'</div></details>' +
        '<div id="vowBox" class="vow-set"' + (pick[0] === 'vow' ? '' : ' hidden') + '><b>🏁 나의 기도 챌린지 만들기</b>' +
          '<div class="sub" style="font-weight:700">어떤 챌린지인가요?</div><div class="chips" id="vkPick" style="margin:0;flex-wrap:wrap;overflow:visible">' +
            CTYPES.map(function (c) { return '<button type="button" class="chip' + (c[0] === ck[0] ? ' on' : '') + '" data-v="' + c[0] + '" data-d="' + c[3] + '" data-m="' + c[4] + '">' + c[2] + ' ' + c[1] + '</button>'; }).join('') + '</div>' +
          '<input name="vn" maxlength="20" placeholder="챌린지 이름 (예: 가족 구원 기도)"' + (ck[0] === 'custom' ? '' : ' hidden') + '>' +
          '<div class="sub" style="font-weight:700">언제부터 언제까지 할까요?</div>' +   // 시작일·종료일 직접 고르기 (나연 2026-12-21)
          '<div class="vow-dates"><label><span>시작일</span><input name="vs" type="date" value="' + dayKey(new Date()) + '"></label><i>~</i><label><span>종료일</span><input name="ve" type="date"></label></div>' +
          '<div class="sub">기간을 누르면 종료일이 저절로 맞춰져요.</div><div class="chips" id="vdPick" style="margin:0;flex-wrap:wrap;overflow:visible">' +
            [3, 7, 21, 40, 100].map(function (d) { return '<button type="button" class="chip" data-v="' + d + '">' + d + '일</button>'; }).join('') +
            '<label class="vow-in"><input name="vd" type="number" min="1" max="365" value="' + ck[3] + '">일</label></div>' +
          '<div class="sub" style="font-weight:700">하루에 얼마나 드릴까요?</div><div class="chips" id="vmPick" style="margin:0;flex-wrap:wrap;overflow:visible">' +
            [0, 10, 20, 30, 60].map(function (m) { return '<button type="button" class="chip" data-v="' + m + '">' + (m ? vowTime(m) : '정하지 않음') + '</button>'; }).join('') +
            '<label class="vow-in"><input name="vm" type="number" min="0" max="600" value="' + ck[4] + '">분</label></div>' +
          '<div class="ph-help" id="vowHelp"></div></div>' +
        '<details class="ph-dd" id="psDD"><summary><span>누구와 나눌까요?</span><b id="psCur">' + PSCOPES[0][1] + '</b></summary><div class="chips" id="psPick" style="margin:0;flex-wrap:wrap;overflow:visible">' + PSCOPES.map(function (s, i) { return '<button type="button" class="chip' + (i === 0 ? ' on' : '') + '" data-v="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
        '</details><div class="ph-help" id="psHelp" style="margin-top:-4px">' + PSCOPES[0][2] + '</div>' +
        '<textarea name="t" rows="4" maxlength="1000" required placeholder="' + pick[3] + '"></textarea>' +
        '<label class="ph-photo"><input type="file" accept="image/*" id="prFile" hidden><span id="prPrev">📷 사진 함께 올리기 (선택)</span></label>' +
        '<button class="btn">기도 드리기</button>' +
        // 챌린지 만들기는 「기도 드리기」 아래로 따로 (나연 2026-12-05)
        '<div class="ph-or">꾸준히 이어 가고 싶다면</div>' + '<button type="button" class="ph-b ph-ch wide' + (pick[0] === 'vow' ? ' on' : '') + '" data-v="vow">🏁 나의 기도 챌린지 만들기<small>작정 · 감사 · 아침 · 말씀 기도를 며칠 동안 이어 가요</small></button>' + '</form>';
    var TABN = { me: '🔒 나만', pastor: '🙏 목사님께', group: '🏡 목장', all: '⛪ 교회' };
    if (q.t === 'note') return prayerNote();
    if (q.t === 'ch') return challengePage();
    function challengePage() {   // 나의 기도 챌린지 현황
      var all = myVows(), on = all.filter(function (x) { return !x.done && !vowInfo(x).over; }), off = all.filter(function (x) { return x.done || vowInfo(x).over; });
      var soon = on.filter(function (x) { return !vowInfo(x).active; }).length;
      function card(x) { return '<div class="card vow-item-card"><p class="vow-title">' + esc(x.text) + '</p>' + vowTrack(x) + '</div>'; }
      return '<a class="btn small ghost" href="#/talk/prayer" style="align-self:flex-start">‹ 기도로</a>' +
        '<div class="card note-cover" style="background:linear-gradient(150deg,#b5542a,#e9883f)"><div style="font-size:1.6rem">🏁</div><b>나의 기도 챌린지</b><p>' + (on.length - soon) + '개 진행 중' + (soon ? ' · 곧 시작 ' + soon + '개' : '') + (off.length ? ' · 마친 챌린지 ' + off.length + '개' : '') + '</p></div>' +
        (on.length ? on.map(card).join('') : '<p class="empty">진행 중인 챌린지가 없어요.</p>') +
        '<a class="btn ghost" href="#/talk/prayer?p=vow">＋ 새 챌린지 만들기</a>' +
        (off.length ? '<div class="sec-title"><b>🎉 마친 챌린지 ' + off.length + '</b></div>' + off.map(card).join('') : '');
    }
    // 기도 노트 (나연 요청 2026-11-25): 기도할 때 펼쳐 보는 화면. 모든 범위의 기도를 한 번에, 응답된 기도는 따로
    function prayerNote() {
      var ans = q.a === '1', n = 0, total = 0, tot = { open: 0, done: 0 };
      ['me', 'pastor', 'group', 'all'].forEach(function (k) { byScope[k].forEach(function (x) { tot[x.done ? 'done' : 'open']++; }); });
      var secs = ['me', 'pastor', 'group', 'all'].map(function (k) {
        var xs = byScope[k].filter(function (x) { return !!x.done === ans; });
        if (!xs.length) return '';
        total += xs.length;
        return '<div class="note-sec"><div class="note-h">' + TABN[k] + ' <small>' + xs.length + '</small></div>' + xs.map(function (x) {
          var h = headOf(x.head), act = '';
          if (!ans && x.mine) act = '<button class="note-b" data-pdone="' + x.id + '"' + (x.local ? ' data-local="1"' : '') + '>🙌 응답됐어요</button>';
          if (!ans && !x.mine && x.scope !== 'pastor') act = '<button class="note-b' + (x.reacted ? ' on' : '') + '" data-pwith="' + x.id + '">🙏 ' + (x.reacted ? '함께 기도했어요 ✓' : '함께 기도했어요') + '</button>';
          return '<div class="note-it' + (x.head === 'hard' && k === 'pastor' && isPastor && !x.mine ? ' hard' : '') + '"><span class="note-n">' + (++n) + '</span><div class="note-body">' +
            '<div class="note-meta">' + (h ? h[2] + ' ' + esc(h[1]) : '') + ' · ' + (x.mine ? '나' : esc(x.author || '')) + ' · ' + esc(x.at) + (ans ? ' · 🙌 ' + esc(x.doneAt || '응답됐어요') : '') + '</div>' +
            '<p>' + esc(x.text) + '</p>' + (x.img ? '<img class="qt-img pr-img" src="' + esc(x.img) + '" alt="기도 사진" data-qtview="1">' : '') + (ans ? '' : vowTrack(x, true)) + act + '</div></div>';
        }).join('') + '</div>';
      }).join('');
      return '<a class="btn small ghost" href="#/talk/prayer" style="align-self:flex-start">‹ 기도로</a>' +
        '<div class="card note-cover"><div style="font-size:1.6rem">📒</div><b>나의 기도 노트</b><p>기도할 때 펼쳐 보세요. 한 제목씩 천천히 기도해요.</p></div>' +
        '<div class="seg" style="grid-template-columns:1fr 1fr"><a href="#/talk/prayer?t=note"' + (ans ? '' : ' class="on"') + '>🙏 기도할 제목 ' + tot.open + '</a><a href="#/talk/prayer?t=note&a=1"' + (ans ? ' class="on"' : '') + '>🙌 응답된 기도 ' + tot.done + '</a></div>' +
        (secs ? '<div class="card note-paper">' + secs + '</div>' : '<p class="empty">' + (ans ? '아직 응답된 기도가 없어요. 응답되면 여기에 모여요.' : '기도할 제목이 없어요. 기도에서 오늘의 기도를 적어 보세요.') + '</p>') +
        (ans && total ? '<p class="sub" style="text-align:center;font-size:.82rem">하나님이 응답하신 기도 ' + total + '개, 감사해요 🙌</p>' : '');
    }
    var tabs = '<div class="sec-title" style="margin:6px 0 6px"><b>기도 모아 보기</b><a class="btn small" href="#/talk/prayer?t=note" style="flex:0 0 auto">📒 기도 노트</a></div>' +
      '<div class="seg ph-tabs">' + ['me', 'pastor', 'group', 'all'].map(function (k) {
        return '<a href="' + link(k, hf) + '"' + (k === tab ? ' class="on"' : '') + '>' + TABN[k] + ' <small>' + byScope[k].filter(function (x) { return !x.done; }).length +(k === 'pastor' && hard ? ' ❗' : '') + '</small></a>';
      }).join('') + '</div>' + '<div class="ph-help" style="margin-top:6px">' + (tab === 'pastor' && !isPastor ? '내가 목사님께만 보낸 기도예요. 목사님만 보실 수 있어요.' : pscopeOf(tab)[2]) + '</div>';
    // 말머리 거르기도 드롭다운으로 (나연 2026-12-05)
    var chips = '<label class="ph-filter">말머리 <select id="phFilter">' + [['', '모든 기도']].concat(HSHOW.concat(['vow']).map(headOf).map(function (h) { return [h[0], h[2] + ' ' + h[1]]; }))
      .map(function (c) { return '<option value="' + link(tab, c[0]) + '"' + (c[0] === (hf || '') ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select></label>';
    var empty = { me: '나만 보는 기도가 아직 없어요.', pastor: isPastor ? '목사님께 온 기도가 없어요.' : '목사님께 보낸 기도가 아직 없어요.', group: '목장에 올라온 기도가 아직 없어요.', all: '교회에 올라온 기도가 아직 없어요.' }[tab];
    // 진행 중인 내 작정 기도: 성경읽기처럼 맨 위에서 날마다 체크
    var vows = [].concat(byScope.me, byScope.pastor, byScope.group, byScope.all).filter(function (x) { return x.mine && x.vow && !x.done && !vowInfo(x).over; });
    // 맨 위에는 한 줄 띠만 (나연 2026-11-25: 너무 크게 나옴) → 누르면 「나의 기도 챌린지」 현황 화면
    var vowToday = vows.filter(function (x) { var f = vowInfo(x); return f.active && f.todayOn; }).length, vowAct = vows.filter(function (x) { return vowInfo(x).active; }).length;
    var vowCard = vows.length ? '<a class="card vow-band" href="#/talk/prayer?t=ch"><span class="vb-ic">🏁</span><span class="vb-tx"><b>나의 기도 챌린지</b><small>' + vows.length + '개 진행 중 · 오늘 ' + vowToday + '/' + vowAct + ' 체크</small></span>' + (vowToday < vowAct ? '<i class="vb-dot"></i>' : '') + '<span class="vb-go">현황 보기 ›</span></a>' : '';
    // 위의 챌린지 띠는 빼고(나연 2026-12-06: 두 개라 헷갈림) → 「만들기」 버튼 아래 작은 현황 링크로
    if (vows.length) form = form.replace('</form>', '<a class="ph-chlink" href="#/talk/prayer?t=ch">🏁 ' + (vowAct ? '진행 중 ' + vowAct + '개 · 오늘 ' + vowToday + '/' + vowAct + ' 체크' : '곧 시작 ' + vows.length + '개') + ' · 현황 보기 ›</a></form>');
    return form + tabs +
      (tab === 'pastor' && hard ?'<div class="card ph-alert">❗ 「' + HEADS[1][1] + '」 기도가 <b>' + hard + '개</b> 있어요. 먼저 연락해 보세요.</div>' : '') + chips +
      (open.length ? '<div class="sec-title"><b>기도하고 있어요 ' + open.length + '</b></div>' + open.map(item).join('') : '') +
      (open.length ? '' : '<p class="empty">' + empty + '</p>') +
      (done.length ? '<a class="card" href="#/talk/prayer?t=note&a=1" style="display:block;text-align:center;font-weight:700;color:var(--green-d)">🙌 응답된 기도 ' + done.length + '개는 기도 노트에서 볼 수 있어요 ›</a>' : '') +
      '<p class="sub" style="text-align:center;font-size:.78rem">「나만」으로 적은 기도는 휴대폰을 바꾸거나 앱 데이터를 지우면 함께 지워져요.</p>';
  }
  // ---------- 목사님께 온 기도에 목사님 답글 (고용진 목사님 의견 2026-12-12) ----------
  // pastorNotes의 comments를 씀(서버 yg_can: 목사님은 수정 가능, 보낸 분은 comments만). 목사님·보낸 분만 봄
  function pastorThread(x) {
    if (x.scope !== 'pastor' || !x.post || x.local) return '';
    var p = x.post, cm = p.comments || [], pastorMe = CLOUD ? S.me.role === 'pastor' : !!S.admin && S.adminRole === 'pastor';
    if (!pastorMe && !x.mine) return '';
    var isP = function (c) { return CLOUD ? c.uid && c.uid !== p.uid : !!c.pastor; };
    var th = cm.map(function (c) {
      var pc = isP(c);
      return '<div class="pr-cm' + (pc ? ' pc' : '') + '"><b>' + (pc ? '💌 ' + (pastorMe ? '내 답글' : '목사님 답글') : (x.mine ? '나' : esc(c.author || ''))) + '</b><p>' + esc(c.text) + '</p></div>';
    }).join('');
    var can = pastorMe && !x.mine || x.mine && cm.some(isP);
    var ph = pastorMe && !x.mine ? (cm.some(isP) ? '답글 더 남기기' : '💌 답글 남기기') : '목사님께 한마디 남기기';
    return (th ? '<div class="pr-thread">' + th + '</div>' : '') +
      (can ? '<form class="pr-reply" data-preply="' + esc(p.id) + '"><input name="r" maxlength="300" placeholder="' + ph + '"><button class="btn small">보내기</button></form>' : '');
  }  function bindPrayer() {
    document.querySelectorAll('[data-preply]').forEach(function (rf) {
      rf.onsubmit = function (e) {
        e.preventDefault();
        var v = rf.r.value.trim(), p = S.posts.filter(function (y) { return y.id === rf.dataset.preply; })[0]; if (!v || !p) return;
        var pastorMe = CLOUD ? S.me.role === 'pastor' : !!S.admin && S.adminRole === 'pastor';
        var msg = pastorMe && !p.mine ? '답글을 보냈어요 💌 보낸 분만 볼 수 있어요' : '목사님께 남겼어요 🙏';
        if (CLOUD) { rf.querySelector('button').disabled = true; put(YG.comment(p, v), msg); return; }
        p.comments = p.comments || []; p.comments.push({ author: S.me.name, text: v, pastor: pastorMe && !p.mine }); save(); toast(msg); route();
      };
    });    var f = $('#prayForm'), prShot = null;   // 기도 사진 (선택, 약 100KB로 줄여서)
    if (f) $('#prFile').onchange = function () {
      var file = this.files && this.files[0]; if (!file) return;
      $('#prPrev').textContent = '사진을 줄이는 중…';
      shrinkPhoto(file, function (url) {
        if (!url) { $('#prPrev').textContent = '사진을 읽지 못했어요. 다시 골라 주세요.'; return; }
        prShot = url; $('#prPrev').innerHTML = '<img src="' + url + '" alt="고른 사진"><small>' + Math.round(url.length * 0.75 / 1024) + 'KB로 줄였어요 · 다시 누르면 바꿀 수 있어요</small>';
      });
    };
    function autoThanks() {   // 진행 중인 감사 기도 챌린지가 있으면 감사 기도를 쓴 날 저절로 체크
      var k = dayKey(new Date()), hit = false;
      prayers().map(pFromLocal).concat(S.posts.filter(function (p) { return p.mine && p.cat === 'pray'; }).map(pFromPost)).forEach(function (x) {
        if (!x.vow || x.vow.kind !== 'thanks' || x.done || !vowInfo(x).active) return;
        S.vowDone = S.vowDone || {}; var D = S.vowDone[x.id] = S.vowDone[x.id] || {};
        if (!D[k]) { D[k] = 1; hit = true; }
      });
      if (hit) save();
      return hit;
    }
    function goTab(s) {   // 기도를 드리면 그 열람 범위 탭으로
      var h = '#/talk/prayer?t=' + s;
      if (location.hash === h) route(); else location.hash = h;
    }
    function postById(id) { return S.posts.filter(function (x) { return x.id === id; })[0]; }
    if (f) {
      $('#prayForm').querySelectorAll('.ph-b').forEach(function (x) { x.addEventListener('click', function () { if (x.dataset.v === 'vow') setTimeout(function () { var vb = $('#vowBox'); if (vb) window.scrollTo({ top: vb.getBoundingClientRect().top + scrollY - 80, behavior: 'smooth' }); }, 50); }); });
      $('#prayForm').onclick = function (e) { var b = e.target.closest('.ph-b[data-v]'); if (!b) return; $('#prayForm').querySelectorAll('.ph-b').forEach(function (c) { c.classList.toggle('on', c === b); }); f.t.placeholder = headOf(b.dataset.v)[3]; $('#vowBox').hidden = b.dataset.v !== 'vow'; var hh = headOf(b.dataset.v); $('#phCur').textContent = hh[2] + ' ' + (hh[0] === 'vow' ? '나의 기도 챌린지' : hh[1]); $('#phDD').open = false; };
      var pf = $('#phFilter'); if (pf) pf.onchange = function () { location.hash = pf.value; };
      // 기도 챌린지: 종류 → 기본 기간·시간, 칩 ↔ 숫자 칸
      $('#vkPick').onclick = function (e) {
        var b = e.target.closest('.chip'); if (!b) return;
        $('#vkPick').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
        f.vd.value = b.dataset.d; f.vm.value = b.dataset.m; f.vn.hidden = b.dataset.v !== 'custom'; vowEnd(); vowHelp();
      };
      // 시작일 + 기간 ↔ 종료일을 서로 맞춤
      function vowDay(k, n) { var d = new Date(k + 'T00:00:00'); d.setDate(d.getDate() + n); return dayKey(d); }
      function vowStart() { return /^\d{4}-\d{2}-\d{2}$/.test(f.vs.value) ? f.vs.value : dayKey(new Date()); }
      function vowDays() { return Math.max(1, Math.min(365, parseInt(f.vd.value, 10) || 1)); }
      function vowEnd() { f.ve.value = vowDay(vowStart(), vowDays() - 1); }
      function vowYmd(k) { return (k.slice(0, 4) !== dayKey(new Date()).slice(0, 4) ? k.slice(0, 4) + '년 ' : '') + md(k); }
      function vowHelp() {
        var d = vowDays(), m = Math.max(0, Math.min(600, parseInt(f.vm.value, 10) || 0));
        var st = vowStart(), end = vowDay(st, d - 1), today = dayKey(new Date());
        f.ve.min = st; f.ve.max = vowDay(st, 364);
        var kind = $('#vkPick .on').dataset.v;
        $('#vowHelp').textContent = end < today ? '종료일이 이미 지났어요. 오늘이나 그 뒤로 골라 주세요.' : (st === today ? '오늘(' + md(st) + ')' : vowYmd(st)) + '부터 ' + vowYmd(end) + '까지 ' + d + '일 동안' + (m ? ', 하루 ' + vowTime(m) + '씩' : '') + ' 드려요. ' +
          (st > today ? '시작하는 날부터 체크할 수 있어요. ' : st < today ? '지나간 날은 체크할 수 없고, 오늘부터 체크해요. ' : '') + '날마다 체크하면 진행 막대가 채워져요.' +
          (kind === 'thanks' ? ' 기간 중에 「감사 기도」를 쓰면 그날은 저절로 체크돼요.' : '');
        $('#vdPick').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', +c.dataset.v === d); });
        $('#vmPick').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', +c.dataset.v === m); });
      }
      $('#vdPick').onclick = function (e) { var b = e.target.closest('.chip'); if (!b) return; f.vd.value = b.dataset.v; vowEnd(); vowHelp(); };
      $('#vmPick').onclick = function (e) { var b = e.target.closest('.chip'); if (!b) return; f.vm.value = b.dataset.v; vowHelp(); };
      f.vd.oninput = function () { vowEnd(); vowHelp(); };
      f.vm.oninput = vowHelp;
      f.vs.onchange = function () { if (!f.vs.value) f.vs.value = dayKey(new Date()); vowEnd(); vowHelp(); };
      f.ve.onchange = function () {
        var st = vowStart(), n = f.ve.value ? Math.round((new Date(f.ve.value + 'T00:00:00') - new Date(st + 'T00:00:00')) / 864e5) + 1 : 0;
        if (n < 1) { toast('종료일은 시작일과 같거나 뒤여야 해요'); vowEnd(); }
        else if (n > 365) { toast('챌린지는 365일까지 할 수 있어요'); f.vd.value = 365; vowEnd(); }
        else f.vd.value = n;
        vowHelp();
      };
      vowEnd(); vowHelp();
      $('#psPick').onclick = function (e) {
        var b = e.target.closest('[data-v]'); if (!b) return;
        $('#psPick').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
        $('#psCur').textContent = pscopeOf(b.dataset.v)[1]; $('#psDD').open = false;
        var hard = $('#prayForm .ph-b.on').dataset.v === 'hard';
        $('#psHelp').textContent = pscopeOf(b.dataset.v)[2] + (b.dataset.v === 'pastor' && hard ? ' 목사님이 힘든 기도를 먼저 챙겨 보세요.' : '');
      };
      f.onsubmit = function (e) {
        e.preventDefault();
        var v = f.t.value.trim(); if (!v) return;
        var head = $('#prayForm .ph-b.on').dataset.v, scope = $('#psPick .on').dataset.v;
        if (scope === 'group' && !S.me.group) { toast(CLOUD ? '아직 목장이 정해지지 않았어요.' : '목장방에서 목장을 먼저 골라 주세요.'); return; }
        if (head === 'thanks') { S.thanksDays = S.thanksDays || {}; S.thanksDays[dayKey(new Date())] = 1; save(); }
        var vk = $('#vkPick .on').dataset.v;
        var vow = head === 'vow' ? { kind: vk, name: vk === 'custom' ? f.vn.value.trim().slice(0, 20) : '', days: vowDays(), mins: Math.max(0, Math.min(600, parseInt(f.vm.value, 10) || 0)), start: vowStart() } : null;
        if (vow && vowDay(vow.start, vow.days - 1) < dayKey(new Date())) { toast('종료일이 이미 지났어요. 날짜를 다시 골라 주세요.'); return; }
        var vowMade = vow ? '🏁 ' + vowName(vow) + ' ' + vow.days + '일 챌린지' + (vow.start > dayKey(new Date()) ? '를 만들었어요. ' + md(vow.start) + '에 시작해요' : '를 시작했어요') : '';
        var thx = head === 'thanks' && autoThanks();
        if (scope === 'me') {
          var list = prayers(); list.unshift({ id: 'q' + Date.now(), head: head, text: v, at: md(dayKey(new Date())), day: dayKey(new Date()), vow: vow, img: prShot || '' });
          savePrayers(list); toast(thx ? '감사 기도 챌린지 오늘 체크 ✓ 🌾' : vow ? vowMade : '나만 보는 기도로 저장했어요 🔒'); goTab('me'); return;
        }
        var done = scope === 'pastor' ? '목사님께만 보냈어요 🙏' : scope === 'group' ? '목장 식구들과 나눴어요 🏡' : '교회와 나눴어요 ⛪';
        if (thx) done = '감사 기도 챌린지 오늘 체크 ✓ ' + done.replace(/ \S+$/, '');
        if (vow) done = vowMade;
        if (CLOUD) { f.querySelector('.btn').disabled = true; put(YG.addPost({ cat: 'pray', head: head, scope: scope, text: v, vow: vow, img: prShot || '' }), done); f.reset(); goTab(scope); return; }
        S.posts.unshift({ id: 'p' + Date.now(), cat: 'pray', head: head, vow: vow || undefined, img: prShot || '', scope: scope, group: scope === 'group' ? S.me.group : undefined, author: S.me.name, text: v, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
        save(); toast(done); goTab(scope);
      };
    }
    document.querySelectorAll('[data-pwith]').forEach(function (b) { b.onclick = function () { react(b.dataset.pwith); route(); }; });
    document.querySelectorAll('.pr-img').forEach(function (im) { im.onclick = function () { var v = document.createElement('div'); v.className = 'qt-full'; v.innerHTML = '<img src="' + im.src + '" alt="기도 사진 크게 보기"><span>눌러서 닫기</span>'; v.onclick = function () { v.remove(); }; document.body.appendChild(v); }; });
    document.querySelectorAll('[data-ptgo]').forEach(function (b) {
      b.onclick = function () {
        var x = myVows().filter(function (v) { return v.id === b.dataset.ptgo; })[0]; if (!x) return;
        S.ptRun = { id: x.id, start: Date.now(), goal: +x.vow.mins || 0 }; save();
        audio();   // 누른 순간에 소리를 깨워 둬야 끝날 때 종소리가 휴대폰에서도 나옴
        ptOpen();
      };
    });
    if (S.ptRun && !document.getElementById('pt')) { if (/^#\/talk\/prayer/.test(location.hash) && !document.getElementById('ptPill')) ptOpen(); else ptPill(); }   // 기도 중: 기도 공간에서만 큰 화면, 다른 곳은 작은 띠
    document.querySelectorAll('[data-vowck]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.vowck, k = dayKey(new Date());
        S.vowDone = S.vowDone || {}; var D = S.vowDone[id] = S.vowDone[id] || {};
        if (D[k]) delete D[k]; else D[k] = 1;
        save(); route();
        if (D[k]) toast('오늘 체크했어요 🏁 ' + Object.keys(D).length + '일째');
      };
    });
    document.querySelectorAll('[data-pdone]').forEach(function (b) {
      b.onclick = function () {
        if (b.dataset.local) { var list = prayers(); list.forEach(function (x) { if (x.id === b.dataset.pdone) x.done = md(dayKey(new Date())); }); savePrayers(list); toast('응답된 기도로 옮겼어요 🙌'); route(); return; }
        var p = postById(b.dataset.pdone); if (!p) return;
        if (CLOUD) { put(YG.answer(p), '응답됐어요 🙌 함께 기도한 분들도 볼 수 있어요'); return; }
        p.answered = Date.now(); save(); toast('응답됐어요 🙌'); route();
      };
    });
    document.querySelectorAll('[data-pdel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('이 기도를 지울까요? 되돌릴 수 없어요.')) return;
        if (b.dataset.local) { savePrayers(prayers().filter(function (x) { return x.id !== b.dataset.pdel; })); route(); return; }
        var p = postById(b.dataset.pdel); if (!p) return;
        if (CLOUD) { put(YG.removePost(p), '지웠어요'); return; }
        S.posts = S.posts.filter(function (x) { return x !== p; }); save(); route();
      };
    });
  }

  // ---------- 성경읽기 (나눔 탭, 2026-11-25) ----------
  // 읽은 날 기록(S.readDone)은 홈 카드와 같이 씀. 묵상 「나만 보기」는 이 휴대폰에만, 목장·교회는 cat 'word' 글로 올림
  var WKEY = 'yegreen-word-v1';
  var WSCOPES = [['me', '🔒 나만 보기', '이 휴대폰에만 저장돼요. 목사님도 운영자도 볼 수 없어요.'], ['group', '🏡 우리 목장', '우리 목장 식구만 봐요.'], ['all', '⛪ 교회 전체', '등록 교인 모두가 볼 수 있어요.']];
  function words() { return privGet(WKEY); }
  function saveWords(l) { privSet(WKEY, l); }
  function wscopeOf(k) { return WSCOPES.filter(function (s) { return s[0] === k; })[0] || WSCOPES[0]; }
  function readWeek() {   // 이번 주 진도표: 이번 주 주보 → 없으면 가장 최근 주보
    var today = new Date(dayKey(new Date()) + 'T00:00:00'), cur = null, last = null;
    readPlans().forEach(function (b) {
      if (!b.reading || !b.reading.length) return;
      var idx = Math.floor((today - new Date(b.date + 'T00:00:00')) / 864e5);
      if (idx >= 0 && idx < 7) cur = b;
      if (!last || b.date > last.date) last = b;
    });
    var b = cur || last; if (!b) return null;
    var start = new Date(b.date + 'T00:00:00');
    return { current: !!cur, date: b.date, days: b.reading.slice(0, 7).map(function (t, i) {
      var d = new Date(start); d.setDate(d.getDate() + i);
      return { key: dayKey(d), d: d, text: t, p: parseRange(t) };
    }) };
  }
  function toggleRead(k) {
    S.readDone = S.readDone || {};
    if (S.readDone[k]) delete S.readDone[k]; else S.readDone[k] = true;
    if (CLOUD) { put(YG.read(k, !!S.readDone[k])); S.reads = S.reads || {}; S.reads[k] = Math.max(0, (S.reads[k] || 0) + (S.readDone[k] ? 1 : -1)); }
    save(); route();
    return !!S.readDone[k];
  }
  function wordSeed() {   // 시안: 다른 성도의 예시 묵상
    if (CLOUD || S.wordSeed) return;
    S.wordSeed = 1;
    S.posts.push(
      { id: 'w1', cat: 'word', verse: '요한복음 8:32', scope: 'all', author: '신다온', text: '진리를 알지니 진리가 너희를 자유롭게 하리라. 오늘은 미루던 사과를 먼저 하기로 했어요.', at: '오늘', count: 6, reacted: false, comments: [] },
      { id: 'w2', cat: 'word', verse: '요한복음 6장', scope: 'group', group: null, author: '문예찬', text: '오병이어. 작은 것이라도 주님 손에 드리면 넉넉해진다는 걸 다시 배웠어요.', at: '어제', count: 3, reacted: false, comments: [] });
    save();
  }
  // ---------- 큐티 (나연 2026-11-25): 큐티인 책에 쓰고 사진 찍어 올리는 방식 ----------
  // 교재 본문·해설은 저작권이 있어 넣지 않음. 사진은 올리기 전에 긴 쪽 1200px·약 100KB로 줄임
  // 「나만 보기」는 이 휴대폰에(yegreen-qt-v1), 목장·교회는 cat 'qt' 글(img 칸)로 서버에
  var QKEY = 'yegreen-qt-v1';
  var QSCOPES = [['me', '🔒 나만 보기', '이 휴대폰에만 저장돼요. 아무도 볼 수 없어요.'], ['qt', '📖 큐티 모임', '큐티 모임 식구만 봐요. (목장과 따로예요)'], ['all', '⛪ 교회 전체', '등록 교인 모두가 볼 수 있어요.']];
  function qscopeOf(k) { return QSCOPES.filter(function (s) { return s[0] === k; })[0] || QSCOPES[0]; }
  function qts() { return privGet(QKEY); }
  function saveQts(l) { return privSet(QKEY, l); }
  function shrinkPhoto(file, cb, big) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var max = big ? 1600 : 1200, lim = big ? 320000 : 140000, w = im.width, h = im.height, s = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        var q = 0.62, url = c.toDataURL('image/jpeg', q);
        while (url.length > lim && q > 0.3) { q -= 0.08; url = c.toDataURL('image/jpeg', q); }   // 약 100KB 안쪽
        cb(url);
      };
      im.onerror = function () { cb(null); };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  function qtDays() {
    var R = {};
    qts().forEach(function (x) { R[x.day] = 1; });
    S.posts.forEach(function (p) { if (p.mine && p.cat === 'qt') R[p.qday || (p.ts ? dayKey(new Date(p.ts)) : dayKey(new Date()))] = 1; });
    return R;
  }
  function qtSeed() {   // 시안: 다른 성도의 예시 큐티 사진 (그림으로 만든 공책 모양)
    if (CLOUD || S.qtSeed) return;
    S.qtSeed = 1;
    function fake(lines, color) {
      var c = document.createElement('canvas'); c.width = 600; c.height = 800; var g = c.getContext('2d');
      g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, 600, 800); g.strokeStyle = '#d9cfbc';
      for (var y = 120; y < 780; y += 44) { g.beginPath(); g.moveTo(40, y); g.lineTo(560, y); g.stroke(); }
      g.fillStyle = color; g.font = 'bold 30px sans-serif'; g.fillText('QT · 큐티인', 40, 80);
      g.fillStyle = '#3b3b3b'; g.font = '24px sans-serif'; lines.forEach(function (t, i) { g.fillText(t, 48, 112 + 44 * (i + 1)); });
      return c.toDataURL('image/jpeg', 0.6);
    }
    S.posts.push(
      { id: 'qt1', cat: 'qt', scope: 'qt', author: '홍지혜', text: '오늘 말씀 앞에서 내 고집을 내려놓아요.', img: fake(['본문 요약 …', '마음에 남은 말씀 …', '오늘 적용: 먼저 사과하기', '기도: 주님 겸손하게 해 주세요'], '#2f6b4f'), at: '오늘', count: 5, reacted: false, comments: [] },
      { id: 'qt2', cat: 'qt', scope: 'all', author: '안해솔', text: '', img: fake(['오늘 본문을 읽고 …', '나에게 하시는 말씀 …', '적용: 출근길에 감사 3가지'], '#b5542a'), at: '오늘', count: 3, reacted: false, comments: [] });
    save();
  }
  function qtRoom() {
    qtSeed();
    var now = new Date(), today = dayKey(now), R = qtDays(), done = !!R[today];
    var g = monthGrid(R, '✍️');
    var top = '<div class="card qt-top"><div class="sec-title" style="margin:0 0 6px"><b>✍️ 오늘의 필사</b><span class="sub">' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + WEEK[now.getDay()] + '</span></div>' +
      '<p class="sub" style="margin:0 0 10px">' + (done ? '✓ 오늘 필사를 올렸어요. 더 올릴 수도 있어요.' : '큐티인 책에 쓴 쪽을 사진으로 찍거나, 직접 타이핑·붙여넣기로 올려요.') + '</p>' +
      '<form id="qtForm" style="display:flex;flex-direction:column;gap:10px">' +
        '<label class="qt-pick" id="qtPickL"><input type="file" accept="image/*" id="qtFile" hidden><span id="qtPrev">📷 사진 올리기<small>사진 찍기 · 앨범에서 고르기 (선택)</small></span></label>' +
        '<textarea name="t" rows="5" maxlength="3000" placeholder="✍️ 직접 쓰기 · 붙여넣기 (선택)&#10;말씀 필사, 묵상, 적용, 기도를 자유롭게 적어 보세요."></textarea>' +
        '<div class="counter" style="margin-top:-6px"><span id="qtCount">0</span> / 3000</div>' +
        '<div class="chips" id="qsPick" style="margin:0;flex-wrap:wrap;overflow:visible">' + QSCOPES.map(function (s, i) { return '<button type="button" class="chip' + (i === 1 ? ' on' : '') + '" data-v="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
        '<div class="ph-help" id="qsHelp">' + QSCOPES[1][2] + '</div><button class="btn" id="qtBtn" disabled>필사 올리기</button></form></div>';
    var rec = '<div class="card"><div class="sec-title" style="margin:0 0 8px"><b>🌱 나의 필사 기록</b><span class="sub">' + (now.getMonth() + 1) + '월</span></div>' +
      '<div class="rd-stats"><div><b>' + g.streak + '</b><span>일 연속 필사</span></div><div><b>' + g.month + '</b><span>이번 달 필사한 날</span></div></div>' + g.html + '</div>';
    var list = qts().map(function (x) { return { id: x.id, local: true, mine: true, img: x.img, text: x.text, at: md(x.day), scope: 'me', count: 0 }; })
      .concat(S.posts.filter(function (p) { return p.cat === 'qt' && !p.hidden && canSee(p); }).map(function (p) { return { id: p.id, mine: !!p.mine, img: p.img, text: p.text, at: p.at, scope: p.scope, author: p.author, count: p.count || 0, reacted: !!p.reacted }; }));
    var feed = list.map(function (x) {
      return '<div class="card qt-item"><div class="ph-top"><b style="font-size:.9rem">' + (x.mine ? '나' : esc(x.author || '')) + '</b><span class="sub" style="font-size:.76rem">' + esc(x.at) + '</span><span class="ph-scope">' + qscopeOf(x.scope)[1] + '</span></div>' +
        (x.img ? '<img class="qt-img" src="' + esc(x.img) + '" alt="필사 사진" data-qtview="' + x.id + '">' : '') +
        (x.text ? '<p class="text qt-text" style="margin:8px 0">' + esc(x.text) + '</p>' : '') +
        '<div class="row">' + (!x.mine ? '<button class="btn small' + (x.reacted ? '' : ' ghost') + '" data-wamen="' + x.id + '">🙌 아멘 ' + x.count + '</button>' : (x.count ? '<span class="sub" style="font-size:.8rem">🙌 ' + x.count + '명이 아멘했어요</span>' : '')) +
        (x.mine ? '<button class="btn small ghost" data-qtdel="' + x.id + '"' + (x.local ? ' data-local="1"' : '') + ' style="flex:0 0 auto">지우기</button>' : '') + '</div></div>';
    }).join('');
    return top + rec + '<div class="sec-title"><b>💬 함께 나눈 필사 ' + list.length + '</b></div>' + (feed || '<p class="empty">아직 올라온 필사가 없어요.</p>');
  }
  function bindQt() {
    var f = $('#qtForm'); if (!f) return;
    var shot = null;
    $('#qtFile').onchange = function () {
      var file = this.files && this.files[0]; if (!file) return;
      $('#qtPrev').textContent = '사진을 줄이는 중…';
      shrinkPhoto(file, function (url) {
        if (!url) { $('#qtPrev').textContent = '사진을 읽지 못했어요. 다시 골라 주세요.'; return; }
        shot = url; $('#qtPrev').innerHTML = '<img src="' + url + '" alt="고른 사진"><small>' + Math.round(url.length * 0.75 / 1024) + 'KB로 줄였어요 · 다시 누르면 바꿀 수 있어요</small>';
        $('#qtBtn').disabled = false;
      });
    };
    f.t.oninput = function () { $('#qtCount').textContent = f.t.value.length; $('#qtBtn').disabled = !shot && !f.t.value.trim(); };
    $('#qsPick').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; $('#qsPick').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); }); $('#qsHelp').textContent = qscopeOf(b.dataset.v)[2]; };
    f.onsubmit = function (e) {
      e.preventDefault(); if (!shot && !f.t.value.trim()) return;
      var scope = $('#qsPick .on').dataset.v, t = f.t.value.trim(), k = dayKey(new Date());
      if (scope === 'me') {
        var l = qts(); l.unshift({ id: 'k' + Date.now(), img: shot || '', text: t, day: k });
        if (!saveQts(l)) { toast('휴대폰 저장 공간이 부족해요. 오래된 「나만 보기」 필사를 지워 주세요.'); return; }
        toast('오늘 필사를 저장했어요 ✍️'); route(); return;
      }
      if (scope === 'qt' && CLOUD && !S.me.qt) { toast('큐티 모임 식구로 등록되면 나눌 수 있어요. 관리자에게 말씀해 주세요.'); return; }
      var msg = scope === 'qt' ? '큐티 모임과 필사를 나눴어요 📖' : '교회와 필사를 나눴어요 ⛪';
      if (CLOUD) { $('#qtBtn').disabled = true; put(YG.addPost({ cat: 'qt', scope: scope, text: t || '오늘의 필사', img: shot || '', qday: k }), msg); return; }
      S.posts.unshift({ id: 'p' + Date.now(), cat: 'qt', scope: scope, author: S.me.name, text: t, img: shot || '', qday: k, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
      if (!save()) {}
      toast(msg); route();
    };
    document.querySelectorAll('[data-qtdel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('이 필사를 지울까요? 되돌릴 수 없어요.')) return;
        if (b.dataset.local) { saveQts(qts().filter(function (x) { return x.id !== b.dataset.qtdel; })); route(); return; }
        var p = S.posts.filter(function (x) { return x.id === b.dataset.qtdel; })[0]; if (!p) return;
        if (CLOUD) { put(YG.removePost(p), '지웠어요'); return; }
        S.posts = S.posts.filter(function (x) { return x !== p; }); save(); route();
      };
    });
    document.querySelectorAll('[data-qtview]').forEach(function (im) {
      im.onclick = function () {
        var v = document.createElement('div'); v.className = 'qt-full'; v.innerHTML = '<img src="' + im.src + '" alt="필사 사진 크게 보기"><span>눌러서 닫기</span>';
        v.onclick = function () { v.remove(); }; document.body.appendChild(v);
      };
    });
  }
  // 성경통독 영상: 말씀 탭에서 옮겨 와 「오늘 읽을 말씀」 바로 아래 (나연 2026-12-05, 같은 진도라서)
  function tongdokCard(vid) {
    var rv = MEDIA.reading || []; if (!rv.length) return '';
    var cur = (vid && rv.filter(function (x) { return x.videoId === vid; })[0]) || rv[0];
    function row(i) { return '<button type="button" class="vrow' + (i.videoId === cur.videoId ? ' on' : '') + '" data-rv="' + esc(i.videoId) + '" data-rvt="' + esc(i.title) + '" data-rvs="' + esc([md(i.date), i.passage].filter(Boolean).join(' · ')) + '"><div class="thumb" style="background-image:url(' + thumb(i.videoId) + ')"></div><div><b>' + esc(i.title) + '</b><div class="sub">' + [md(i.date), i.passage].filter(Boolean).map(esc).join(' · ') + '</div></div></button>'; }
    return '<details class="card jdd bfold td-card"><summary><h3>▶️ 성경통독 영상<small class="sub">' + esc(cur.title) + '</small></h3></summary><div class="jdd-b">' +
      '<button type="button" class="player td-lazy" id="tdPlayer" data-rv="' + esc(cur.videoId) + '" style="background-image:url(' + thumb(cur.videoId) + ')"><span class="td-play">▶</span></button>' +
      '<b class="td-t" id="tdT">' + esc(cur.title) + '</b><div class="sub" id="tdS" style="font-size:.8rem">' + [md(cur.date), cur.passage].filter(Boolean).map(esc).join(' · ') + '</div>' +
      (rv.length > 1 ? '<details class="vmore td-more"><summary>지난 통독 영상 ' + (rv.length - 1) + '편</summary><div class="vlist">' + rv.slice(0, 30).map(row).join('') + '</div></details>' : '') + '</div></details>';
  }
  function bibleRoom(q) {   // 성경 탭: 성경읽기(기본) → 필사 (나연 2026-11-25)
    q = q || {};
    var sub = q.s === 'pil' ? 'pil' : 'read';
    return '<div class="seg qt-seg"><a href="#/talk/bible?s=read"' + (sub === 'read' ? ' class="on"' : '') + '>📖 성경읽기</a><a href="#/talk/bible?s=pil"' + (sub === 'pil' ? ' class="on"' : '') + '>✍️ 필사</a></div>' +
      (sub === 'pil' ? qtRoom() : readRoom());
  }
  function bfold(title, meta, inner, cls) {   // 성경 탭 접는 칸 (주보 드롭다운과 같은 모양)
    return '<details class="card jdd bfold' + (cls ? ' ' + cls : '') + '"><summary><h3>' + title + (meta ? '<small class="sub">' + meta + '</small>' : '') + '</h3></summary><div class="jdd-b">' + inner + '</div></details>';
  }
  function readRoom() {
    wordSeed();
    var now = new Date(), today = dayKey(now), R = S.readDone || {};
    // 시안: 예시 진도로 「밀린 곳 3일」 상황을 보여 주기 (지난주 하루 + 이번 주 어제·그제)
    if (!CLOUD && !S.readSeed) {
      S.readSeed = 1; S.readDone = S.readDone || {};
      var ms = []; readPlans().forEach(function (b) { var st = new Date(b.date + 'T00:00:00'); b.reading.slice(0, 7).forEach(function (tx, i) { var d = new Date(st); d.setDate(d.getDate() + i); var k = dayKey(d), f0 = new Date(); f0.setDate(f0.getDate() - 13); if (tx && k < today && k >= dayKey(f0)) ms.push({ key: k }); }); }); ms.sort(function (a, b) { return a.key < b.key ? -1 : 1; });
      ms.forEach(function (x, i) { if (ms.length - i > 2 && i !== Math.floor((ms.length - 2) / 2)) S.readDone[x.key] = 1; });
      save(); R = S.readDone;
    }
    var r = todayReading(), p = r && parseRange(r.text), done = !!R[today];
    // 놓친 날 (나연 2026-11-26): 맨 위는 늘 오늘 진도. 밀린 곳은 아래 한 줄 + 두 가지 길
    //   「오늘 진도부터 함께」(readMode 'today') · 「밀린 곳부터 차례로」('catch')
    var missed = missedDays(), mode = S.readMode || '', catchUp = false, todayR = r;
    if (r && mode === 'catch' && missed.length) { r = { text: missed[0].text, from: md(dayKey(missed[0].d)) + ' ' + dayName(missed[0].d) + ' 몫 · 밀린 곳 차례로 읽기' }; p = missed[0].p; catchUp = missed[0].key; }
    if (!r) { var w0 = readWeek(), nx = w0 && w0.days.filter(function (x) { return !R[x.key] && x.key <= today; })[0];
      if (nx) { r = { text: nx.text, from: md(w0.date) + ' 주보 진도 · ' + dayName(nx.d) + ' 몫 (밀린 곳 이어 읽기)' }; p = nx.p; catchUp = nx.key; } }
    var strip = '';
    if (todayR && missed.length) {
      var mlist = '<details class="miss-list"><summary>밀린 곳 보기</summary>' + missed.map(function (x) {
        return '<div class="ml-row"><span>' + (x.d.getMonth() + 1) + '/' + x.d.getDate() + ' ' + dayName(x.d) + '</span>' + (x.p && BIBLE_LINKS ? '<a href="' + bibleUrl(x.p.code, x.p.from) + '" target="_blank" rel="noopener">' + rangeLabel(x.p, x.text) + '</a>' : '<b>' + esc(x.text) + '</b>') +
          '<button class="rd-ck" data-readday="' + x.key + '" aria-label="읽었어요"></button></div>'; }).join('') + '</details>';
      strip = '<div class="miss-strip"><div class="ms-h">📌 밀린 곳 <b>' + missed.length + '일</b>' + (catchUp ? ' · 오늘 진도는 ' + rangeLabel(parseRange(todayR.text), todayR.text) : '') + '</div>' +
        (mode ? '<p class="sub">' + (catchUp ? '밀린 곳부터 차례로 읽고 있어요.' : '오늘 진도부터 함께 읽어요. 밀린 곳은 주말에 몰아 읽어도 괜찮아요.') + '</p>' : '<p class="sub">괜찮아요! 어떻게 읽을지 골라 보세요.</p>') +
        '<div class="row">' + (mode !== 'today' ? '<button class="btn small' + (mode ? ' ghost' : '') + '" data-rmode="today">오늘 진도부터 함께</button>' : '') +
        (mode !== 'catch' ? '<button class="btn small ghost" data-rmode="catch">밀린 곳부터 차례로</button>' : '') + '</div>' + mlist + '</div>';
    }
    // 1) 오늘
    var chips = '';
    if (p && BIBLE_LINKS) for (var c = p.from; c <= p.to && c - p.from < 10; c++) chips += '<a class="chip" href="' + bibleUrl(p.code, c) + '" target="_blank" rel="noopener">' + c + '장</a>';
    var video = r && (r.video || ((MEDIA.reading || []).filter(function (x) { return x.date === today; })[0] || {}).videoId);
    var top = '<div class="card"><div class="sec-title" style="margin:0 0 6px"><b>' + (catchUp ? '📖 이어서 읽을 말씀' : '📖 오늘 읽을 말씀') + '</b><span class="sub">' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + WEEK[now.getDay()] + '</span></div>' +
      (r ? '<div class="h1" style="font-size:1.35rem;color:var(--green-d)">' + (p ? esc(p.name) + ' ' + p.from + (p.to > p.from ? '-' + p.to : '') + '장' : esc(fullBooks(r.text))) + '</div><div class="sub" style="margin-bottom:10px">' + r.from + '</div>' +
        (chips ? '<div class="chips" style="margin-bottom:10px">' + chips + '</div>' : '') + strip
        : '<p class="sub" style="margin:2px 0 10px">이번 주 읽기 진도가 아직 없고, 최근 진도도 다 읽으셨어요 👏 오늘 스스로 읽은 말씀이 있다면 아래 버튼으로 기록해 두세요.</p>') +
      '<div class="row">' +
        (catchUp ? '<button class="btn small" data-readday="' + catchUp + '">이 부분 읽었어요</button>' : '<button class="btn small' + (done ? '' : ' ghost') + '" data-readday="' + today + '">' + (done ? '오늘 읽었어요 ✓' : '오늘 읽었어요') + '</button>') + '</div>' +
      '<div class="together"><b>' + readCount(done) + '명</b><span>오늘 함께 읽었어요<small>이름 없이 숫자만 보여요' + (CLOUD ? '' : ' · 시안 숫자') + '</small></span></div>' + '<div class="rd-bars rd-mini">' + readBars(34) + '</div>'   /* 접지 않고 작게 (나연 2026-12-10) */ +
      (p && BIBLE_LINKS ? '<p class="sub" style="margin-top:8px;font-size:.78rem">장을 누르면 개역개정 성경이 열려요.</p>' : '') + '</div>';
    // 2) 나의 읽기 기록: 연속 · 이번 달 도장
    var y = now.getFullYear(), m = now.getMonth(), last = new Date(y, m + 1, 0).getDate(), first = new Date(y, m, 1).getDay(), monthN = 0, cells = '';
    for (var i = 0; i < first; i++) cells += '<span></span>';
    for (var dd = 1; dd <= last; dd++) {
      var k = dayKey(new Date(y, m, dd)), on = !!R[k]; if (on) monthN++;
      cells += '<span class="rd-c' + (on ? ' on' : '') + (k === today ? ' today' : '') + (k > today ? ' fut' : '') + '">' + (on ? '✓' : dd) + '</span>';
    }
    // 「일 연속」 대신 「이번 주 ○/7일」: 하루 놓쳐도 0이 되지 않게 (나연 2026-11-26)
    var wk1 = readWeek(), wkN = wk1 ? wk1.days.filter(function (x) { return R[x.key]; }).length : 0;
    var mine = bfold('🌱 나의 읽기 기록', (wk1 && !wk1.current ? '최근 진도' : '이번 주') + ' ' + wkN + '/' + (wk1 ? wk1.days.length : 7) + '일 · ' + (m + 1) + '월 ' + monthN + '일 읽음',
      '<div class="rd-stats"><div><b>' + wkN + '<small>/' + (wk1 ? wk1.days.length : 7) + '</small></b><span>' + (wk1 && !wk1.current ? '최근 진도' : '이번 주') + ' 읽은 날</span></div><div><b>' + monthN + '</b><span>이번 달 읽은 날</span></div></div>' +
      '<div class="rd-month">' + ['일', '월', '화', '수', '목', '금', '토'].map(function (w) { return '<i>' + w + '</i>'; }).join('') + cells + '</div>' +
      '<p class="sub" style="margin-top:8px;font-size:.76rem">읽은 날에 ✓ 도장이 찍혀요. 기록은 나만 볼 수 있어요.</p>');
    // 3) 이번 주 진도표
    var wk = readWeek(), table = '';
    if (wk) table = bfold('🗓 ' + (wk.current ? '이번 주 읽기표' : '최근 읽기표'), md(wk.date) + ' 주보 · ' + wk.days.filter(function (x) { return R[x.key]; }).length + '/' + wk.days.length + '일 읽음', '' +
      (wk.current ? '' : '<p class="sub" style="font-size:.8rem;margin-bottom:6px">이번 주 주보 진도가 아직 없어서 가장 최근 진도를 보여 드려요. 밀린 곳을 읽고 체크해 보세요.</p>') +
      wk.days.map(function (x) {
        var on = !!R[x.key], fut = x.key > today;
        var label = x.p ? esc(x.p.name) + ' ' + x.p.from + (x.p.to > x.p.from ? '-' + x.p.to : '') + '장' : esc(fullBooks(x.text));
        return '<div class="rd-day' + (x.key === today ? ' today' : '') + (on ? ' done' : '') + '"><span class="rd-d">' + WEEK[x.d.getDay()] + '<small>' + (x.d.getMonth() + 1) + '/' + x.d.getDate() + '</small></span>' +
          (x.p && BIBLE_LINKS ? '<a class="rd-t" href="' + bibleUrl(x.p.code, x.p.from) + '" target="_blank" rel="noopener">' + label + '</a>' : '<span class="rd-t">' + label + '</span>') +
          '<button class="rd-ck' + (on ? ' on' : '') + '" data-readday="' + x.key + '"' + (fut ? ' disabled' : '') + ' aria-label="' + (on ? '읽음 취소' : '읽었어요') + '">' + (on ? '✓' : '') + '</button></div>';
      }).join(''));
    // 4) 한 줄 묵상
    var ref = p ? p.name + ' ' + p.from + (p.to > p.from ? '-' + p.to : '') + '장' : '';
    var form = '<details class="card jdd bfold"' + (S.wordOpen ? ' open' : '') + ' id="wordDD"><summary><h3>✍️ 오늘의 묵상 한 줄<small class="sub">마음에 남은 구절과 붙잡을 한 가지</small></h3></summary><div class="jdd-b"><form id="wordForm" style="display:flex;flex-direction:column;gap:10px">' +
      '<input name="v" maxlength="40" placeholder="마음에 남은 구절 (예: 요한복음 8:32)" value="' + esc(ref) + '">' +
      '<textarea name="t" rows="3" maxlength="500" required placeholder="이 말씀으로 오늘 무엇을 붙잡을까요?"></textarea>' +
      '<div class="sub" style="font-weight:700">누구와 나눌까요?</div><div class="chips" id="wsPick" style="margin:0;flex-wrap:wrap;overflow:visible">' + WSCOPES.map(function (s, i) { return '<button type="button" class="chip' + (i === 0 ? ' on' : '') + '" data-v="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' +
      '<div class="ph-help" id="wsHelp">' + WSCOPES[0][2] + '</div>' +
      '<button class="btn">묵상 남기기</button></form></div></details>';
    // 5) 묵상 모음: 내 것(나만+올린 것) + 목장·교회 묵상
    var server = S.posts.filter(function (x) { return x.cat === 'word' && !x.hidden && canSee(x); });
    var list = words().map(function (x) { return { id: x.id, local: true, mine: true, verse: x.verse, text: x.text, at: x.at, scope: 'me', count: 0 }; })
      .concat(server.map(function (x) { return { id: x.id, mine: !!x.mine, verse: x.verse, text: x.text, at: x.at, scope: x.scope, author: x.author, count: x.count || 0, reacted: !!x.reacted }; }));
    var feedOne = function (x) {
      var acts = (!x.mine ? '<button class="btn small' + (x.reacted ? '' : ' ghost') + '" data-wamen="' + x.id + '">🙌 아멘 ' + x.count + '</button>' : '') +
        (x.mine ? '<button class="btn small ghost" data-wdel="' + x.id + '"' + (x.local ? ' data-local="1"' : '') + ' style="flex:0 0 auto">지우기</button>' : '');
      return '<div class="card pray-item"><div class="ph-top">' + (x.verse ? '<span class="ph-head">📖 ' + esc(x.verse) + '</span>' : '') + '<span class="ph-scope">' + wscopeOf(x.scope)[1] + '</span></div>' +
        '<div class="sub" style="font-size:.8rem;margin-top:4px">' + (x.mine ? '나' : esc(x.author || '')) + ' · ' + esc(x.at) + (x.mine && !x.local && x.count ? ' · 🙌 ' + x.count + '명이 아멘했어요' : '') + '</div>' +
        '<p class="text" style="margin:6px 0 8px">' + esc(x.text) + '</p>' + (acts ? '<div class="row">' + acts + '</div>' : '') + '</div>';
    };
    var feed = list.slice(0, 3).map(feedOne).join('') + (list.length > 3 ? '<details class="ev-more feed-more"><summary>묵상 ' + (list.length - 3) + '개 더 보기</summary>' + list.slice(3).map(feedOne).join('') + '</details>' : '');
    return top + tongdokCard(video) + mine + table + form +
      '<div class="sec-title"><b>💬 함께 나누는 묵상 ' + list.length + '</b></div>' + (feed || '<p class="empty">아직 남긴 묵상이 없어요.</p>');
  }
  function bindBible() {
    bindQt();
    document.querySelectorAll('[data-readday]').forEach(function (b) {
      b.onclick = function () { if (toggleRead(b.dataset.readday)) toast(b.dataset.readday === dayKey(new Date()) ? '오늘 성경읽기를 마쳤어요 📖' : '읽은 날로 체크했어요 ✓'); };
    });
    var f = $('#wordForm');
    if (f) {
      $('#wsPick').onclick = function (e) {
        var b = e.target.closest('[data-v]'); if (!b) return;
        $('#wsPick').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); });
        $('#wsHelp').textContent = wscopeOf(b.dataset.v)[2];
      };
      f.onsubmit = function (e) {
        e.preventDefault();
        var t = f.t.value.trim(), v = f.v.value.trim(); if (!t) return;
        var scope = $('#wsPick .on').dataset.v;
        if (scope === 'me') { var l = words(); l.unshift({ id: 'm' + Date.now(), verse: v, text: t, at: md(dayKey(new Date())) }); saveWords(l); toast('나만 보는 묵상으로 저장했어요 🔒'); route(); return; }
        if (scope === 'group' && !S.me.group) { toast(CLOUD ? '아직 목장이 정해지지 않았어요.' : '목장방에서 목장을 먼저 골라 주세요.'); return; }
        var msg = scope === 'group' ? '목장 식구들과 나눴어요 🏡' : '교회와 나눴어요 ⛪';
        if (CLOUD) { f.querySelector('.btn').disabled = true; put(YG.addPost({ cat: 'word', verse: v, scope: scope, text: t }), msg); f.reset(); return; }
        S.posts.unshift({ id: 'p' + Date.now(), cat: 'word', verse: v, scope: scope, group: scope === 'group' ? S.me.group : undefined, author: S.me.name, text: t, at: '방금', mine: true, count: 0, reacted: false, comments: [] });
        save(); toast(msg); route();
      };
    }
    document.querySelectorAll('[data-wamen]').forEach(function (b) { b.onclick = function () { react(b.dataset.wamen); route(); }; });
    document.querySelectorAll('[data-wdel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('이 묵상을 지울까요? 되돌릴 수 없어요.')) return;
        if (b.dataset.local) { saveWords(words().filter(function (x) { return x.id !== b.dataset.wdel; })); route(); return; }
        var p = S.posts.filter(function (x) { return x.id === b.dataset.wdel; })[0]; if (!p) return;
        if (CLOUD) { put(YG.removePost(p), '지웠어요'); return; }
        S.posts = S.posts.filter(function (x) { return x !== p; }); save(); route();
      };
    });
  }

  // 감사일기
  function streak() {
    var d = new Date(), n = 0;
    if (!S.diary[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (S.diary[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- 더보기 ----------
  function more() {
    renderTop({ title: '더보기', bell: true });
    return (S.me ? '<div class="card" style="display:flex;align-items:center;gap:12px">' + av(S.me.name, 50) + '<div style="flex:1"><b style="font-size:1.1rem">' + esc(S.me.name) + '</b><div class="sub">' + esc(S.me.group || '목장 없음') + ' · ' + (S.me.approved ? (S.admin ? ROLES[S.adminRole || 'admin'] : '성도') : '승인 대기') + '</div></div><button class="btn small ghost" data-logout>로그아웃</button></div>' :
        '') +
      '<div class="card list" style="padding:2px 16px">' +
        '<a href="#/about"><span class="ico">⛪</span>교회 소개</a>' +
        '<a href="#/worship"><span class="ico">🕊</span>예배·모임 안내</a>' +
        '<a href="#/visit"><span class="ico">📍</span>오시는 길 · 헌금 안내</a>' +
        '<button type="button" data-helper><span class="ico">💬</span>예그린 도우미 · 궁금한 점 물어보기</button></div>' +
      '<div class="card list" style="padding:2px 16px">' +
        '<a href="#/notices"><span class="ico">📣</span>지난 공지 모아보기</a>' +
        '<a href="#/alerts"><span class="ico">🔔</span>알림함 · 알림 설정</a>' +
        (CLOUD ? '<a href="#/pin"><span class="ico">🔑</span>비밀번호 바꾸기</a>' : '') +
        '<button data-big><span class="ico">🔠</span>큰 글씨로 보기<span class="tg right' + (S.big ? ' on' : '') + '"></span></button>' +
        (CLOUD ? '' : '<button data-admin><span class="ico" style="background:var(--yellow)">🛠</span>운영자 메뉴 보기 (시안)<span class="tg right' + (S.admin ? ' on' : '') + '"></span></button>') +
        (S.admin ? '<a href="#/admin"><span class="ico" style="background:var(--yellow)">🛠</span>관리자 화면' + (adminTodo() ? ' <span class="badge-inline">' + adminTodo() + '</span>' : '') + '</a>' : '') + '</div>' +
      (CLOUD ? '<div class="card flat"><b>🔒 내 정보는 이렇게 보호돼요</b><p class="sub" style="margin-top:4px">「목사님께만」 글은 담임목사님만, 목장 글은 우리 목장만 봐요. 「나만 보기」 글과 성경읽기 기록은 이 휴대폰에만 있고, 내 번호로 로그인했을 때만 보여요.</p></div>' +
          '<p class="sub" style="text-align:center">예그린교회 앱 · 1.0' + (YG.mock ? ' (연습 서버)' : '') + '</p>'
        : '<div class="note"><b>시안 안내</b> 지금은 이 휴대폰에만 저장되고 다른 성도에게 보이지 않아요. 예시 글·이름은 실제 성도가 아니에요.</div>' +
          '<button class="btn ghost" data-reset>시안 처음 상태로 되돌리기</button>' +
          '<p class="sub" style="text-align:center">예그린교회 앱 · 시안 0.1</p>');
  }
  function bindMore() {
    var b = $('[data-big]');
    if (b) b.onclick = function () { S.big = !S.big; save(); applyBig(); route(); };
    var a = $('[data-admin]');
    if (a) a.onclick = function () { S.admin = !S.admin; save(); route(); };
    var r = $('[data-reset]');
    if (r) r.onclick = function () { if (confirm('시안에 적은 글과 기도를 모두 지우고 처음으로 돌아갈까요?')) { S = sample(); S.firstRun = false; save(); applyBig(); location.hash = '#/'; route(); } };
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-logout]')) {
      if (S.me && S.me.approved) logoutSheet(); else doLogout(false);
      return;
    }
    var t = e.target.closest('[data-toggle-alert]');
    if (t) { S.alerts[t.dataset.toggleAlert] = true; save(); toast('새 소식 알림을 켰어요.'); route(); }
    var zm = e.target.closest('[data-zoom]');   // 포스터 크게 보기 (앱 안에서, 누르면 닫힘)
    if (zm) { e.preventDefault(); var ov = document.createElement('div'); ov.className = 'zoom-ov'; ov.innerHTML = '<img src="' + esc(zm.dataset.zoom) + '" alt=""><button type="button" aria-label="닫기">✕</button>'; ov.onclick = function () { ov.remove(); }; document.body.appendChild(ov); return; }
    var jp = e.target.closest('[data-jump]');   // 주보 바로가기 칩
    if (jp) { e.preventDefault(); var el = document.getElementById(jp.dataset.jump); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    var rm = e.target.closest('[data-rmode]');   // 성경읽기: 오늘 진도부터 / 밀린 곳부터
    if (rm) { S.readMode = rm.dataset.rmode; save(); route(); toast(S.readMode === 'catch' ? '밀린 곳부터 차례로 읽어요 📖' : '오늘 진도부터 함께 읽어요 📖'); return; }
    var mp = e.target.closest('[data-mpray]');   // 선교지 🙏 기도할게요 (그날 하루 표시)
    if (mp) {
      var k = dayKey(new Date()) + '|' + mp.dataset.mpray; S.mPray = S.mPray || {};
      if (S.mPray[k]) delete S.mPray[k]; else { S.mPray[k] = 1; toast(mp.dataset.mpray + '을 위해 기도해 주셔서 고마워요 🙏'); }
      save(); mp.classList.toggle('on', !!S.mPray[k]); mp.textContent = S.mPray[k] ? '🙏 기도했어요' : '🙏 기도할게요';
    }
  });
  // ---------- 로그아웃: 「나만 보기」 글을 남길지 지울지 고르기 (2026-12-17) ----------
  function openSheet(html, on) {
    var dim = document.createElement('div'); dim.className = 'dim';
    var sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
    function close() { dim.remove(); sh.remove(); }
    function fill(h) { sh.innerHTML = '<div class="grab"></div>' + h; }
    fill(html); dim.onclick = close;
    sh.onclick = function (e) { var b = e.target.closest('[data-do]'); if (b) on(b.dataset.do, close, fill, b); };
    document.body.append(dim, sh);
    return { el: sh, close: close };
  }
  function doLogout(wipe) {
    var who = ACCT, had = privCounts().length;
    var bye = function () { toast(wipe ? '글을 지우고 로그아웃했어요.' : had ? '로그아웃했어요. 「나만 보기」 글은 이 휴대폰에 그대로 있어요 🔒' : '로그아웃했어요.'); };
    if (!CLOUD) { if (wipe) { dropAccount(''); S = sample(); S.firstRun = false; } S.me = null; S.admin = false; save(); location.hash = '#/'; route(); bye(); return Promise.resolve(true); }
    return YG.logout().then(function (r) {
      if (r && r.error) throw r.error;
      pushDone = false; pushInfo = '';                             // 다음에 로그인한 분으로 알림을 새로 등록
      if (wipe && who) dropAccount(who);                           // 로그아웃이 된 뒤에만 지움
      location.hash = '#/'; bye(); return true;
    }).catch(function (e) { pushDone = false; console.warn(e); toast('로그아웃하지 못했어요. 인터넷 연결을 확인해 주세요.'); return false; });
  }
  function logoutSheet() {
    var c = privCounts(), n = c.reduce(function (a, x) { return a + x[1]; }, 0);
    var first = '<div class="h1">로그아웃할까요?</div>' + (n ?
      '<div class="card green lo-sum"><b>🔒 이 휴대폰에 「나만 보기」 글이 ' + n + '개 있어요</b><div class="sub">' + c.map(function (x) { return x[0] + ' ' + x[1]; }).join(' · ') + '</div></div>' +
      '<button class="lo-opt on" data-do="keep"><b>글은 남겨 두고 로그아웃</b><span>내 번호로 다시 로그인하면 그대로 보여요. 다른 분이 로그인하면 보이지 않아요.</span></button>' +
      '<button class="lo-opt" data-do="ask"><b>글도 지우고 로그아웃</b><span>다른 분의 휴대폰을 빌려 썼거나, 이 휴대폰을 더 쓰지 않을 때 골라 주세요.</span></button>' +
      '<button class="btn ghost" data-do="no">취소</button>' :
      '<p class="sub">다시 쓰려면 휴대폰 번호와 비밀번호로 로그인하면 돼요.</p><div class="row"><button class="btn ghost" data-do="no">취소</button><button class="btn" data-do="keep">로그아웃</button></div>');
    openSheet(first, function (act, close, fill, b) {
      if (act === 'no') return close();
      if (act === 'back') return fill(first);
      if (act === 'ask') return fill('<div class="h1">정말 지울까요?</div><p class="lo-warn">「나만 보기」 글 <b>' + n + '개</b>와 성경읽기·신앙 기록 체크가 이 휴대폰에서 사라져요. <b>지운 글은 되살릴 수 없어요.</b></p>' +
        '<p class="sub">목장이나 교회에 나눈 글, 목사님께 보낸 기도는 지워지지 않아요.</p>' +
        '<div class="row"><button class="btn ghost" data-do="back">돌아가기</button><button class="btn lo-del" data-do="wipe">지우고 로그아웃</button></div>');
      b.disabled = true;
      doLogout(act === 'wipe').then(function (ok) { if (ok) close(); else b.disabled = false; });
    });
  }
  // 예전에 계정 구분 없이 저장된 글이 있는 휴대폰에 새로 로그인했을 때 한 번만
  function askOldSheet() {
    if (!ASKOLD || document.querySelector('.sheet')) return;
    ASKOLD = false;
    openSheet('<div class="h1">이 휴대폰에 「나만 보기」 글이 있어요</div><p class="sub" style="font-size:1rem">전에 이 휴대폰에서 쓴 글 ' + oldCount() + '개예요. ' + esc(S.me.name) + '님이 쓰신 글인가요?</p>' +
      '<div class="row"><button class="btn ghost" data-do="no">아니에요</button><button class="btn" data-do="yes">네, 내 글이에요</button></div><p class="sub" style="text-align:center">「아니에요」를 눌러도 글은 지워지지 않고, 내용도 보이지 않아요.</p>',
      function (act, close) {
        if (act === 'yes') { moveOld(); toast('내 글로 옮겼어요 🔒'); } else { S.oldNo = 1; save(); }
        close(); route();
      });
  }
  function mPrayBtn(c) {
    var on = !!(S.mPray || {})[dayKey(new Date()) + '|' + c];
    return '<button type="button" class="rx' + (on ? ' on' : '') + '" data-mpray="' + esc(c) + '">' + (on ? '🙏 기도했어요' : '🙏 기도할게요') + '</button>';
  }
  function applyBig() { document.documentElement.classList.toggle('big', !!S.big); }

  function about() {
    renderTop({ back: '더보기', white: true });
    return '<div class="card" style="text-align:center;padding:24px"><img src="logo-mark.svg" alt="" style="height:70px;margin:0 auto 8px"><div class="h1" style="color:var(--blue)">예그린교회</div><div style="color:var(--leaf);font-weight:700">예수님을 그리워하는 교회</div><p class="sub" style="margin-top:8px">기독교대한감리회 · 담임목사 고용진<br>2017년 8월 인천방주교회에서 분립 개척</p></div>' +
      '<div class="card"><div class="h2" style="margin-bottom:8px">우리 교회는</div><table class="wt">' +
        [['예수님을 그리워하는 교회', '눈물'], ['좁은 문을 통과하는 교회', '회개, 거듭남'], ['좁은 길을 걸어가는 교회', '사랑, 섬김'], ['선교하는 교회', '예배, 열방'], ['다음 세대를 준비하는 교회', '진로코칭']].map(function (r) { return '<tr><td>' + r[0] + '</td><td style="font-weight:600;color:var(--green)">' + r[1] + '</td></tr>'; }).join('') + '</table></div>' +
      '<div class="card"><div class="h2" style="margin-bottom:8px">비전 · WORLD</div><table class="wt">' +
        [['W', '예배하는 교회'], ['O', '기도하는 목장 교회'], ['R', '구제·봉사하는 교회'], ['L', '선교·전도하는 교회'], ['D', '제자 삼는 교회']].map(function (r) { return '<tr><td><b style="color:var(--gold);font-size:1.2rem;margin-right:10px">' + r[0] + '</b>' + r[1] + '</td><td></td></tr>'; }).join('') + '</table></div>' +
      '<div class="card"><div class="h2" style="margin-bottom:8px">섬기는 사람들</div><table class="wt"><tr><td>고용진 목사</td><td>담임목사</td></tr></table></div>' +
      '<div class="card"><div class="h2" style="margin-bottom:6px">함께하는 선교</div><p class="sub" style="font-size:.95rem">인도 · 필리핀 · 파푸아뉴기니 · 일본 · 북한(한국성결교회 협력) · 오픈도어선교회</p></div>';
  }
  function mission() { renderTop({ back: '뒤로', white: true }); return missionBody(); }
  function missionBody() {   // 소식 › 선교 소식 칩에서도 씀
    // 소식이 없는 나라는 한 카드에 한 줄씩 (같은 안내 문장이 여섯 번 반복되던 것 정리, 나연 2026-11-26)
    function newsOf(m) { return (S.missionNews || []).filter(function (n) { return n.country === m[0]; }); }
    var quiet = MISSIONS.filter(function (m) { return !newsOf(m).length; });
    return '<div class="card green"><div class="h2" style="color:var(--green-d)">함께하는 선교</div><p class="sub" style="color:#55705f;margin-top:4px">선교지에서 소식이 오면 교회가 이곳에 올리고, 기도제목을 함께 나눠요. 등록 교인만 볼 수 있고, 안전을 위해 선교사님 이름은 쓰지 않아요.</p></div>' +
      (quiet.length ? '<div class="card ms-list">' + quiet.map(function (m) {
        return '<div class="ms-row"><b>' + flagOf(m[0]) + ' ' + esc(m[0]) + '</b><span class="sub">' + esc(m[1]) + '</span>' + mPrayBtn(m[0]) + '</div>';
      }).join('') + '</div>' : '') +
      MISSIONS.filter(function (m) { return newsOf(m).length; }).map(function (m) {
        return '<div class="card"><div class="sec-title" style="margin:0 0 6px"><b>' + flagOf(m[0]) + ' ' + esc(m[0]) + '</b><span class="sub">' + esc(m[1]) + '</span></div>' +
          (function () {
            var ns = (S.missionNews || []).filter(function (n) { return n.country === m[0]; });
            return ns.length ? ns.map(function (n) { return '<div class="mnews"><div class="sub" style="font-size:.75rem">' + esc(n.at) + (n.kind === 'pray' ? ' · 🙏 기도제목' : ' · 📮 소식') + '</div><p>' + esc(n.text) + '</p></div>'; }).join('')
              : '<p class="sub">선교지에서 소식이 오면 교회가 이곳에 올리고, 기도제목을 함께 나눠요.</p>';
          })() +
          mPrayBtn(m[0]) + '</div>';
      }).join('');
  }
  function worship() {
    renderTop({ back: '뒤로', white: true });
    function table(rows) { return '<table class="wt">' + rows.map(function (r) { return '<tr><td>' + r[0] + (r[2] ? '<div class="sub">' + r[2] + '</div>' : '') + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</table>'; }
    // 주보(교회 안내·예배·모임)에서 그대로 가져옴: 간사님이 주보만 고치면 여기도 바뀜 (나연 2026-11-26)
    var b = BULLETINS[0], F = b && b.fixed || {}, W = b && b.worship || {};
    function hm(t) { var m = String(t).match(/^(\d{1,2}):(\d{2})$/); if (!m) return esc(t); var h = +m[1]; return (h < 12 ? '오전 ' : '오후 ') + (h > 12 ? h - 12 : h) + ':' + m[2]; }
    function rowsOf(text, pre) { return String(text || '').split('\n').map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); }).filter(function (c) { return c[0]; })
      .map(function (c) { var name = c[0].replace(/\(([^)]*)\)/, ''), when = (c[0].match(/\(([^)]*)\)/) || [])[1];
        var wk = ((b && b.weekday) || []).filter(function (w) { return w.n && name.indexOf(w.n) === 0; })[0];
        var sub = [when, c[2]].filter(Boolean).map(esc).join(' · ') + (wk && wk.c ? '<br>' + esc(wk.c.split('\n')[0]) : '');
        return [(pre || '') + esc(name) + (pre && !/예배/.test(name) ? ' 예배' : ''), hm(c[1] || ''), sub]; }); }
    if (F.times1 || F.times3) {
      var meet = (W.aftTitle ? [[esc(W.aftTitle), esc(W.aftTime || '')]] : []).concat(lines(b.meetings).map(function (l) {
        var m = l.match(/^\[([^\]]+)\]\s*(.*)$/), rest = m ? m[2] : l, note = (rest.match(/\(([^)]*)\)\s*$/) || [])[1];
        return [esc(m ? m[1] : l), esc(rest.replace(/\s*\([^)]*\)\s*$/, '')), note ? esc(note) : '']; }));
      return '<div class="card"><div class="h2">예배 시간</div>' + table(rowsOf(F.times1, '주일 ').concat(rowsOf(F.times3))) + '</div>' +
        (F.times2 ? '<div class="card"><div class="h2">주일학교</div>' + table(rowsOf(F.times2)) + '</div>' : '') +
        (meet.length ? '<div class="card"><div class="h2">모임</div>' + table(meet) + '</div>' : '') +
        '<p class="sub" style="text-align:center">' + md(b.date) + ' 주보 기준</p>';
    }
    return '<div class="card"><div class="h2">예배 시간</div>' + table([['주일 1부 예배', '오전 8:50', '본당'], ['주일 2부 예배', '오전 10:50', '본당'], ['수요예배', '오후 7:30', '본당'], ['금요성령집회', '오후 8:30', '본당'], ['새벽예배', '오전 5:30', '화~금 · 본당']]) + '</div>' +
      '<div class="card"><div class="h2">주일학교</div>' + table([['유치부', '11:00', '교육관 4층'], ['아동부', '11:00', '소예배실'], ['청소년부', '13:20', '교육관 4층'], ['청년부', '13:20', '교육관 4층']]) + '</div>' +
      '<div class="card"><div class="h2">모임</div>' + table([['전도모임', '토 오전 11:00'], ['성전 청소', '토 오전 10:00'], ['에벤에셀 중창단', '주일 오후 2:30'], ['북한을 위한 기도회', '수 오전 10:30', '격주'], ['기도하는 목장 모임', '주일 오후 1:00']]) + '</div>';
  }
  function visit() {
    renderTop({ back: '뒤로', white: true });
    var q = encodeURIComponent('인천 서구 연희동 683-4');
    return '<div class="map"><iframe title="예그린교회 지도" loading="lazy" src="https://maps.google.com/maps?q=' + q + '&z=16&output=embed"></iframe></div>' +
      '<div class="card info"><div class="h2">예그린교회</div><dl><dt>주소</dt><dd>인천 서구 연희동 683-4 3층</dd><dt>전철</dt><dd>인천 2호선 아시아드경기장역 3번 출구, 걸어서 3분</dd><dt>주차</dt><dd>건물 뒤 주차장 (빌라 주차는 삼가 주세요)</dd><dt>전화</dt><dd><a href="tel:032-561-0623" style="color:var(--green);font-weight:700">032-561-0623</a></dd></dl>' +
        '<div class="row" style="margin-top:14px"><a class="btn small" href="https://map.naver.com/p/search/' + q + '" target="_blank" rel="noopener">네이버 지도</a><a class="btn small ghost" href="https://map.kakao.com/?q=' + q + '" target="_blank" rel="noopener">카카오맵</a></div></div>' +
      '<div class="card"><div class="h2">헌금 안내</div><p style="margin-top:6px">예배 때 헌금함에 자유롭게 드립니다.</p><p class="sub">온라인 헌금 계좌는 교회에서 정하면 넣을게요.</p></div>';
  }

  // 새가족 등록
  function newcomer() {
    renderTop({ back: '뒤로', white: true });
    if (S.newcomer) {
      return '<div class="card green" style="text-align:center;padding:30px 20px"><div style="font-size:2.4rem">🙌</div><div class="h1" style="color:var(--green-d)">' + esc(S.newcomer.name) + '님, 환영합니다!</div><p class="sub" style="color:#55705f;margin-top:6px">새가족 담당자가 곧 연락드릴게요.</p></div>' +
        '<div class="steps"><div class="on"><i>1</i>영상 보기</div><div class="on"><i>2</i>등록카드</div><div><i>3</i>담당자 연락</div><div><i>4</i>새가족 과정</div></div>' +
        '<button class="btn ghost" data-nc-reset>시안: 다시 해 보기</button>';
    }
    return '<div class="thumb" style="background:linear-gradient(150deg,#1f4a37,#4c8a69);display:flex;align-items:flex-end;padding:14px 16px;color:#fff"><img src="logo-mark.svg" alt="" style="position:absolute;right:16px;top:14px;height:50px;filter:brightness(1.6)"><span class="play"></span><div><div style="font-size:.8rem;opacity:.85">담임목사 환영 인사 · 촬영 예정</div><b style="font-size:1.1rem">예그린교회에 오신 것을 환영합니다</b></div></div>' +
      '<div class="steps"><div class="on"><i>1</i>영상 보기</div><div class="on"><i>2</i>등록카드</div><div><i>3</i>담당자 연락</div><div><i>4</i>새가족 과정</div></div>' +
      '<form class="card" id="ncForm" style="display:flex;flex-direction:column;gap:12px">' +
        '<label class="field"><span>이름</span><input name="name" maxlength="20" required></label>' +
        '<label class="field"><span>연락처</span><input name="phone" type="tel" maxlength="20" required placeholder="010-0000-0000"></label>' +
        '<label class="field"><span>처음 오신 날 · 소개한 분 (선택)</span><input name="memo" maxlength="40" placeholder="예) 11월 8일, 김은혜"></label>' +
        '<label class="check"><input type="checkbox" required>개인정보 수집·이용 동의 (필수)</label>' +
        '<button class="btn">등록카드 보내기</button><p class="sub">시안에서는 이 휴대폰에만 저장되고 어디로도 보내지지 않아요.</p></form>';
  }
  function bindNewcomer() {
    var f = $('#ncForm');
    if (f) f.onsubmit = function (e) {
      e.preventDefault();
      if (CLOUD) put(YG.newcomer({ name: f.name.value.trim(), phone: f.phone.value.trim(), memo: f.memo.value.trim() }));
      S.newcomer = { name: f.name.value.trim() }; save(); route(); window.scrollTo(0, 0);
    };
    var r = $('[data-nc-reset]');
    if (r) r.onclick = function () { S.newcomer = null; save(); route(); };
  }

  // 비밀번호(숫자 4자리) 바꾸기: 지금 비밀번호 확인 → 새 비밀번호 두 번 (2026-11-29)
  function pinPage() {
    renderTop({ back: '더보기', white: true });
    if (!CLOUD) return '<p class="empty">시안에서는 비밀번호가 없어요. 실제 앱에서 바꿀 수 있어요.</p>';
    var box = function (n, t, ac) { return '<label class="field"><span>' + t + '</span><input name="' + n + '" type="password" inputmode="numeric" maxlength="' + (n === 'old' ? 6 : 4) + '" pattern="' + (n === 'old' ? '[0-9]{4}|[0-9]{6}' : '[0-9]{4}') + '" autocomplete="' + ac + '" required></label>'; };
    return '<form class="card" id="pinForm" style="display:flex;flex-direction:column;gap:12px"><b>🔑 비밀번호 바꾸기</b>' +
      box('old', '지금 비밀번호', 'current-password') + box('n1', '새 비밀번호 (숫자 4자리)', 'new-password') + box('n2', '새 비밀번호 한 번 더', 'new-password') +
      '<p class="sub" id="pinMsg" style="color:var(--red,#c0392b);min-height:1em"></p><button class="btn">바꾸기</button>' +
      '<p class="sub" style="font-size:.8rem">휴대폰을 바꾸거나 다시 로그인할 때 이 비밀번호를 써요. 잊으셨으면 ' + esc(APPROVER || '교역자') + '께 말씀해 주세요.</p></form>';
  }
  function bindPin() {
    var f = $('#pinForm'); if (!f) return;
    f.onsubmit = function (e) {
      e.preventDefault();
      var msg = $('#pinMsg'), o = f.old.value.trim(), a = f.n1.value.trim(), b = f.n2.value.trim();
      function say(x) { msg.textContent = x; }
      if (!/^(\d{4}|\d{6})$/.test(o)) return say('지금 비밀번호를 확인해 주세요.');
      if (!/^\d{4}$/.test(a)) return say('새 비밀번호는 숫자 4자리예요.');
      if (a !== b) return say('새 비밀번호 두 칸이 서로 달라요.');
      if (/^(\d)\1{3}$|^1234$|^4321$/.test(a) && f.dataset.easy !== a) { f.dataset.easy = a; return say('쉬운 비밀번호예요(같은 숫자·연속 숫자). 그래도 쓰시려면 「바꾸기」를 한 번 더 눌러 주세요.'); }   // 막지 않고 한 번 더 누르기 (나연 2026-11-29)
      if (a === o) return say('지금 비밀번호와 다른 숫자로 정해 주세요.');
      var btn = f.querySelector('.btn'); btn.disabled = true; say('');
      YG.changePin(o, a).then(function () { toast('비밀번호를 바꿨어요 🔑'); location.hash = '#/more'; },
        function (er) { btn.disabled = false; say(/invalid|credential|login|pin-wrong/i.test(String(er && (er.code || er.message))) ? '지금 비밀번호가 맞지 않아요.' + (er.left > 0 && er.left <= 3 ? ' (' + er.left + '번 더 틀리면 잠시 막혀요)' : '') : YG.authMessage(er)); });
    };
  }
  // ---------- 내 알람 (나연 2026-12-18 시안): 정한 시각에 나에게만. 서버 준비 전이라 실제 앱에는 안 보임 ----------
  var ALARM = !CLOUD;
  var AL_KINDS = [['pray', '🙏', '기도', '#/talk/prayer'], ['qt', '📖', '큐티', '#/talk/bible?t=qt'], ['read', '📚', '성경읽기', '#/talk/bible'], ['thanks', '💛', '감사 기도', '#/talk/prayer?p=vow&c=thanks'], ['etc', '⏰', '직접 쓰기', '#/']];
  var AL_DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function alKind(k) { return AL_KINDS.filter(function (x) { return x[0] === k; })[0] || AL_KINDS[4]; }
  function alTime(s) { var h = +s.slice(0, 2), m = s.slice(3); return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + m; }
  function alDays(d) { var k = d.slice().sort().join(''); return k === '0123456' ? '매일' : k === '12345' ? '평일' : k === '06' ? '주말' : d.slice().sort().map(function (x) { return AL_DAYS[x]; }).join(' · '); }
  function alarmBox() {
    if (!ALARM || !S.me || !S.me.approved) return '';
    var l = (S.alarms || []).slice().sort(function (a, b) { return a.time < b.time ? -1 : 1; });
    return '<div class="sec-title"><b>⏰ 내 알람</b><span class="sub">나에게만 와요</span></div>' +
      (l.length ? '<div class="card list" style="padding:2px 16px">' + l.map(function (a) {
        return '<div class="alm-row' + (a.on ? '' : ' off') + '"><button type="button" class="alm-main" data-aledit="' + esc(a.id) + '"><b>' + alTime(a.time) + '</b><span>' + alKind(a.kind)[1] + ' ' + esc(a.title) + ' · ' + alDays(a.days) + '</span></button><button type="button" data-alon="' + esc(a.id) + '" aria-label="켜고 끄기"><span class="tg' + (a.on ? ' on' : '') + '"></span></button></div>';
      }).join('') + '</div>' : '<p class="sub" style="margin:0 4px">기도나 큐티할 시간을 정해 두면 휴대폰이 알려 드려요.</p>') +
      (l.length < 10 ? '<button type="button" class="btn ghost" data-aledit="">＋ 알람 만들기</button>' : '');
  }
  function alarmSheet(id) {
    var a = (S.alarms || []).filter(function (x) { return x.id === id; })[0], k = a ? a.kind : 'pray', d = a ? a.days : [0, 1, 2, 3, 4, 5, 6];
    var box = openSheet('<form id="alForm" class="alm-form"><b class="h2">' + (a ? '알람 고치기' : '알람 만들기') + '</b>' +
      '<div class="chips alm-k">' + AL_KINDS.map(function (x) { return '<button type="button" class="chip' + (x[0] === k ? ' on' : '') + '" data-k="' + x[0] + '">' + x[1] + ' ' + x[2] + '</button>'; }).join('') + '</div>' +
      '<label class="field" id="alName"' + (k === 'etc' ? '' : ' hidden') + '><span>알람 이름</span><input name="title" maxlength="20" placeholder="예: 가족 기도" value="' + (a && k === 'etc' ? esc(a.title) : '') + '"></label>' +
      '<label class="field"><span>시간</span><input type="time" name="time" required value="' + (a ? a.time : '07:00') + '"></label>' +
      '<div class="field"><span>요일</span><div class="alm-d">' + AL_DAYS.map(function (x, i) { return '<button type="button" class="' + (d.indexOf(i) >= 0 ? 'on' : '') + '" data-d="' + i + '">' + x + '</button>'; }).join('') + '</div></div>' +
      '<div class="note">🔒 알람은 나만 볼 수 있어요. 휴대폰 화면에는 알람 이름이 보여요.</div>' +
      '<button class="btn">' + (a ? '저장하기' : '알람 만들기') + '</button>' + (a ? '<button type="button" class="btn ghost" data-aldel>지우기</button>' : '') + '</form>', function () {}), f = box.el.querySelector('#alForm'), close = box.close;
      f.querySelector('.alm-k').onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; k = b.dataset.k; this.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); }); f.querySelector('#alName').hidden = k !== 'etc'; };
      f.querySelector('.alm-d').onclick = function (e) { var b = e.target.closest('[data-d]'); if (b) b.classList.toggle('on'); };
      f.onsubmit = function (e) {
        e.preventDefault();
        var ds = [].map.call(f.querySelectorAll('.alm-d .on'), function (b) { return +b.dataset.d; }), ti = k === 'etc' ? f.querySelector('[name=title]').value.trim() : alKind(k)[2], tm = f.querySelector('[name=time]').value;
        if (!ti) return toast('알람 이름을 적어 주세요.');
        if (!ds.length) return toast('요일을 하나 이상 골라 주세요.');
        var n = { id: a ? a.id : 'al' + Date.now(), kind: k, title: ti, time: tm.slice(0, 5), days: ds, on: true };
        S.alarms = (S.alarms || []).filter(function (x) { return x.id !== n.id; }).concat(n); save(); close(); route(); toast(alTime(n.time) + '에 알려 드릴게요 ⏰');
      };
      var x = f.querySelector('[data-aldel]'); if (x) x.onclick = function () { S.alarms = S.alarms.filter(function (y) { return y.id !== a.id; }); save(); close(); route(); toast('알람을 지웠어요'); };
  }
  // 알림을 「차단」했을 때 다시 켜는 길 (휴대폰이 다시 묻지 않으므로 설정에서 켜야 함)
  function deniedCard() {
    var steps = isIOS() ? ['아이폰 <b>설정</b> 앱을 열어요', '<b>알림</b>을 눌러요', '목록에서 <b>예그린</b>을 찾아 눌러요', '<b>알림 허용</b>을 켜요']
      : isStandalone() ? ['홈 화면의 <b>예그린 아이콘을 길게</b> 눌러요', '<b>앱 정보</b>(ⓘ)를 눌러요', '<b>알림</b>을 눌러요', '<b>알림 허용</b>을 켜요']
      : ['주소창 왼쪽 <b>자물쇠·조절 표시</b>를 눌러요', '<b>권한</b> 또는 <b>사이트 설정</b>을 눌러요', '<b>알림</b>을 눌러 <b>허용</b>으로 바꿔요'];
    return '<div class="card" style="background:#fbf6ea"><b>🔕 휴대폰 알림이 차단되어 있어요</b><div class="sub" style="margin:4px 0 8px">알림 창에서 「차단」을 누르셨나 봐요. 괜찮아요, 아래처럼 하면 다시 켤 수 있어요.</div>' +
      '<ol style="margin:0;padding-left:22px;line-height:1.75">' + steps.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>' +
      '<div class="sub" style="margin-top:8px">다 켠 뒤 예그린 앱을 닫았다가 다시 열어 주세요. 그동안 소식은 아래 알림함에 모여요.</div></div>';
  }
  // 알림함·설정
  function alerts() {
    renderTop({ back: '뒤로', white: true });
    var perm = 'Notification' in window ? Notification.permission : 'unsupported';
    var iosTab = isIOS() && !isStandalone();
    var html = (iosTab ? '<div class="card" style="background:#fbf6ea"><b>📱 아이폰은 홈 화면에 추가해야 알림이 와요</b><div class="sub" style="margin-top:4px">사파리 아래 ⋯ → 공유(□↑) → 아래로 내려 「홈 화면에 추가」 → 홈 화면의 예그린 아이콘으로 열고, 여기서 「휴대폰 알림 켜기」를 눌러 주세요.</div></div>'
        : perm === 'denied' ? deniedCard()
        : perm !== 'granted' ? '<button class="card green" data-perm style="text-align:left;width:100%"><b style="color:var(--green-d)">📱 휴대폰 알림 켜기</b><div class="sub" style="color:#55705f">앱을 닫아 두어도 알림이 오게 해요.</div></button>'
        : '<div class="card" style="font-size:.85rem;color:#55705f">📱 이 휴대폰은 알림이 켜져 있어요. 앱을 닫아 두어도 교회 알림이 와요.<div style="margin-top:6px;font-size:.76rem;color:#8a8478">' + esc(pushInfo || '확인 중') + ' · 0101a <button type="button" data-repush style="font:inherit;color:var(--green-d);background:none;border:0;text-decoration:underline;padding:0">다시 등록</button></div></div>') +
      alarmBox() +
      '<div class="sec-title"><b>알림함</b>' + (unread() ? '<a href="#" data-readall>모두 읽음</a>' : '') + '</div>' +
      (S.notifs.map(function (n) {
        return '<a class="card" href="' + esc(noticeUrl(n)) + '" data-nid="' + n.id + '" style="display:flex;gap:10px;padding:13px 15px">' + (n.read ? '<span style="width:8px"></span>' : '<span style="width:8px;height:8px;border-radius:50%;background:var(--red);margin-top:7px;flex:none"></span>') +
          '<div><b style="' + (n.read ? 'font-weight:600;color:#666' : '') + '">' + esc(n.title) + '</b><div class="sub">' + esc(n.body) + '</div><div class="sub" style="font-size:.75rem">' + esc(n.at) + '</div></div></a>';
      }).join('') || '<p class="empty">받은 알림이 없어요.</p>') +
      '<div class="sec-title"><b>받을 알림</b></div><div class="card list" style="padding:2px 16px">' +
        ALERT_KINDS.map(function (k) { return '<button data-al="' + k[0] + '">' + k[1] + '<span class="tg right' + (S.alerts[k[0]] ? ' on' : '') + '"></span></button>'; }).join('') +
        (ALARM ? '' : '<button data-al="diary">감사 기도 · 밤 9시<span class="tg right' + (S.alerts.diary ? ' on' : '') + '"></span></button>') +
        '<button data-al="missed">성경읽기 밀린 말씀 · 토요일 저녁<span class="tg right' + (S.alerts.missed !== false ? ' on' : '') + '"></span></button>' +
        '<button data-al="quiet">밤 10시~아침 7시 조용히<span class="tg right' + (S.alerts.quiet ? ' on' : '') + '"></span></button></div>';
    return html;
  }
  function bindAlerts() {
    document.querySelectorAll('[data-aledit]').forEach(function (b) { b.onclick = function () { alarmSheet(b.dataset.aledit); }; });
    document.querySelectorAll('[data-alon]').forEach(function (b) { b.onclick = function () { var a = S.alarms.filter(function (x) { return x.id === b.dataset.alon; })[0]; a.on = !a.on; save(); route(); }; });
    document.querySelectorAll('[data-al]').forEach(function (b) {
      b.onclick = function () { var k = b.dataset.al; S.alerts[k] = !(k === 'missed' ? S.alerts[k] !== false : S.alerts[k]); /* 밀린 말씀 안내는 처음에 켜져 있음 */ save(); b.querySelector('.tg').classList.toggle('on', S.alerts[k]); };
    });
    document.querySelectorAll('[data-nid]').forEach(function (a) {
      a.addEventListener('click', function () { S.notifRead = S.notifRead || {}; S.notifs.forEach(function (n) { if (n.id === a.dataset.nid) { n.read = true; S.notifRead[n.id] = true; } }); save(); });
    });
    var ra = $('[data-readall]');
    if (ra) ra.onclick = function (e) { e.preventDefault(); S.notifRead = S.notifRead || {}; S.notifs.forEach(function (n) { n.read = true; S.notifRead[n.id] = true; }); save(); route(); };
    var p = $('[data-perm]');
    if (p) p.onclick = askPermission;
    var rp = $('[data-repush]');
    if (rp) rp.onclick = function () { pushInfo = '등록하는 중…'; pushSubscribe(true); setTimeout(function () { if (/^#\/alerts/.test(location.hash)) route(); }, 2500); };
  }

  // ================= 관리자 화면 (시안, 2026-11-18) =================
  // 권한(안) — 2차 미팅에서 목사님과 정함. 표의 값만 바꾸면 메뉴가 바뀜
  var ROLES = { pastor: '담임목사', admin: '관리자', leader: '목자' };
  var SG_READY = true;   // 실제 서버에 소모임 규칙 넣음 (나연 2026-12-08, 큐티방)
  var ADMIN_MENUS = [
    ['members', '👤', '가입 승인', '가입 신청을 확인하고 목장을 정해요', ['pastor', 'admin']],
    ['send', '📣', '알림 보내기', '공지·긴급 알림, 목장 알림', ['pastor', 'admin', 'leader']],
    ['jubo', '📰', '주보·광고', '주보 프로그램에서 온 주보를 앱에 공개', ['pastor', 'admin']],
    ['mission', '🌏', '선교 소식', '나라별 소식·기도제목 올리기', ['pastor', 'admin']],
    ['board', '📌', '게시판', '목장 확인표·십계명처럼 늘 보는 자료 올리기', ['pastor', 'admin']],
    ['family', '🤝', '교우 동정', '결혼·출산·소천·입원 소식 올리기', ['pastor', 'admin']],
    ['groups', '🏠', '목장 관리', '목장 만들기, 목자 정하기, 식구 배정', ['pastor', 'admin']],
    ['sgroups', '👥', '소모임', '새신자반·목자학교·위원회·부서·주일학교 만들기, 담당자·식구 정하기', SG_READY || !CLOUD ? ['pastor', 'admin'] : []],   // 실제 서버는 소모임 규칙을 넣은 뒤에 SG_READY = true
    ['reports', '🚩', '나눔 관리', '신고된 글 확인 · 숨기기 · 지우기', ['pastor', 'admin']],
    ['gpray', '🙏', '목장 기도제목', '목장별로 올라온 중보기도 제목 · 안 올린 목장 알림', ['pastor', 'admin']],
    ['live', '📺', '예배 생방송', '홈의 생방송 버튼 켜기 · 끄기', ['pastor', 'admin']],
    ['reading', '📖', '성경읽기 현황', '이번 주 함께 읽은 사람 수', ['pastor', 'admin', 'leader']],
    ['people', '👥', '교인 · 권한', '교인 목록, 비밀번호 다시 정하기, 권한(목사님)', ['pastor', 'admin']],   // 간사님도 (나연 2026-12-19)
  ];
  function adminSeed() {
    if (CLOUD) {
      ['pending', 'groups', 'people', 'challenges', 'missionNews', 'posts', 'sent'].forEach(function (k) { S[k] = S[k] || []; });
      return;
    }
    if (!S.pending) S.pending = [
      { id: 'a1', name: '예시 신청자 1', group: '', at: '11월 17일', memo: '11월 첫 주부터 출석 · 김○○ 집사 소개' },
      { id: 'a2', name: '예시 신청자 2', group: '소망목장', at: '11월 16일', memo: '청년부' },
    ];
    if (!S.groups || S.groupSeedV !== 2) {   // 예시 목장 10개 (2026-11-25, 예전 4개 시안에서 바꿈)
      S.groups = DEMO_GROUPS.map(function (g) { return { name: g.name, leader: g.leader, count: g.members.length + 1 }; });
      S.people = [{ name: '고용진', role: 'pastor', group: '' }, { name: '교역자', role: 'admin', group: '' }]
        .concat(DEMO_GROUPS.map(function (g) { return { name: g.leader, role: 'leader', group: g.name }; }))
        .concat(DEMO_GROUPS.map(function (g) { return { name: g.members[0], role: 'member', group: g.name }; }));
      S.groupSeedV = 2;
    }
    if (!S.missionNews) S.missionNews = [];
    if (!S.adminRole) S.adminRole = 'admin';
    if (S.juboOpen == null) S.juboOpen = true;
  }
  function adminTodo() { adminSeed(); return S.pending.length + S.posts.filter(function (p) { return p.hidden; }).length; }
  function can(menu) { var m = ADMIN_MENUS.filter(function (x) { return x[0] === menu; })[0]; return m && m[4].indexOf(S.adminRole) >= 0; }
  function adminTop(title) { renderTop({ back: title ? '관리' : '더보기', white: true }); }
  function opt(list, v) { return list.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }

  function adminHome() {
    adminTop();
    var counts = { members: S.pending.length, reports: S.posts.filter(function (p) { return p.hidden; }).length };
    return '<div class="card admin-head"><div class="sub" style="color:#cfe3d6">예그린교회 앱 관리</div><div class="h1" style="color:#fff">관리자 화면</div>' +
        (CLOUD ? '<div class="sub" style="color:#cfe3d6;margin-top:6px">' + esc(S.me.name) + ' · ' + ROLES[S.adminRole] + '</div></div>' :
        '<div class="sub" style="color:#cfe3d6;margin:8px 0 6px">시안: 어떤 역할로 볼까요?</div><div class="chips" id="rolePick">' +
        Object.keys(ROLES).map(function (k) { return '<button class="chip' + (S.adminRole === k ? ' on' : '') + '" data-role="' + k + '">' + ROLES[k] + '</button>'; }).join('') + '</div></div>') +
      '<div class="card list" style="padding:2px 16px">' + ADMIN_MENUS.filter(function (m) { return m[4].length; }).map(function (m) {   // 아무도 못 쓰는 메뉴(준비 중)는 아예 안 보임
        var ok = m[4].indexOf(S.adminRole) >= 0, n = counts[m[0]];
        return ok ? '<a href="#/admin/' + m[0] + '"><span class="ico">' + m[1] + '</span><span style="flex:1"><b style="display:block">' + m[2] + (n ? ' <span class="badge-inline">' + n + '</span>' : '') + '</b><span class="sub" style="font-weight:500;font-size:.8rem">' + m[3] + '</span></span></a>'
          : '<div class="it locked"><span class="ico">🔒</span><span style="flex:1"><b style="display:block">' + m[2] + '</b><span class="sub" style="font-weight:500;font-size:.8rem">' + ROLES[S.adminRole] + '은(는) 쓸 수 없어요</span></span></div>';
      }).join('') + '</div>' +
      (CLOUD ? '' : '<div class="note"><b>권한은 아직 안(案)이에요.</b> 누가 어떤 메뉴를 쓸지는 2차 미팅에서 목사님과 정해요. 위에서 역할을 바꾸면 그 사람에게 보이는 메뉴가 달라져요.</div>') +
      '<a class="btn ghost" href="admin.html" target="_blank" rel="noopener">💻 PC용 관리자 화면 열기</a>' +
      '<a class="btn ghost" href="admin.html#/videomake" target="_blank" rel="noopener">🎞 설교 영상 만들기 (PC에서)</a>' +
      '<div class="card flat"><b>🔒 관리자도 볼 수 없는 것</b><p class="sub" style="margin-top:4px">「나만 보기」 기도와 감사 기도는 휴대폰 안에만 있어서 관리자 화면에 나오지 않아요.</p></div>';
  }

  function adminMembers() {
    adminTop(1);
    var groups = [''].concat(S.groups.map(function (g) { return g.name; }));
    return '<div class="sec-title"><b>가입 신청 ' + S.pending.length + '</b></div>' +
      (S.pending.length ? '<p class="sub" style="margin:0 0 10px;color:#7a5b1e;background:#fbf6ea;border-radius:10px;padding:8px 10px">👶 만 14세 미만 어린이·학생은 부모님께 허락을 받은 뒤 승인해 주세요. 허락을 못 받으면 「교인 아님」으로 빼 주세요.</p>' : '') +
      (S.pending.length > 1 ? '<button class="btn" data-okall style="margin-bottom:12px">✅ ' + S.pending.length + '명 모두 승인</button><p class="sub" style="margin:-4px 0 12px">모르는 이름이 있으면 먼저 「교인 아님」으로 빼고 눌러 주세요. 누르면 이름을 한 번 더 보여 드려요.</p>' : '') +
      (S.pending.map(function (a) {
        return '<div class="card"><div class="who">' + av(a.name) + '<div><b>' + esc(a.name) + '</b><div class="sub">' + esc(a.at) + ' 신청' + (a.phone ? ' · 📞 ' + esc(a.phone) : '') + (a.memo ? ' · ' + esc(a.memo) : '') + '</div></div></div>' +
          '<label class="field" style="margin:10px 0"><span>목장 배정</span><select data-pg="' + a.id + '">' + groups.map(function (g) { return '<option value="' + esc(g) + '"' + (g === a.group ? ' selected' : '') + '>' + (g || '나중에 정하기') + '</option>'; }).join('') + '</select>' + (a.hinted === 'name' ? '<small style="display:block;margin-top:4px;color:#b26b00">📋 이름으로 찾은 목장이에요 · 같은 분인지 확인해 주세요</small>' : a.hinted ? '<small style="display:block;margin-top:4px;color:var(--green-d)">📋 교회 명단에 있는 목장이에요' + (a.lead ? ' · <b>👑 목자</b><br>승인하면 목자 권한이 자동으로 생겨요' : '') + '</small>' : '') + '</label>' +
          '<div class="row"><button class="btn small ghost" data-deny="' + a.id + '">교인 아님</button><button class="btn small" data-ok="' + a.id + '">승인</button></div></div>';
      }).join('') || '<p class="empty">기다리는 가입 신청이 없어요.</p>') +
      '<p class="sub">승인하면 신청한 분에게 "앱이 열렸어요" 알림이 가요. 교인이 아니면 정중한 안내 알림이 가요.</p>' + (S.pending.length ? '<div class="note">📞 번호가 이상해 보이면 그분께 여쭤보세요. 틀렸으면 「교인 아님」을 누르고, 맞는 번호로 다시 가입해 달라고 해 주세요.</div>' : '');
  }

  function adminJubo() {
    adminTop(1);
    var b = BULLETINS[0];
    return '<div class="card">' + (b ? '<div class="h2">' + md(b.date) + ' 주보</div><div class="sub">' + [b.title, b.verseRef].filter(Boolean).map(esc).join(' · ') + '</div>' +
        '<div class="jubo" style="margin:10px 0">' + b.images.map(function (src) { return '<img src="' + esc(DATA_ROOT + src) + '" alt="" loading="lazy">'; }).join('') + '</div>' +
        '<div class="list"><button data-jubo>앱에 공개<span class="tg right' + (S.juboOpen ? ' on' : '') + '"></span></button></div>'
        : '<p class="empty">아직 받은 주보가 없어요.</p>') + '</div>' +
      '<div class="card flat"><b>주보는 어떻게 들어오나요?</b><ol class="steps-ol"><li>주보 만들기 프로그램에서 주보 작성</li><li>「홈페이지로 보내기」를 누르면 앱으로도 들어옴</li><li>여기서 확인하고 공개 → 성도에게 "이번 주 주보" 알림</li></ol></div>' +
      '<button class="btn" data-jubo-push>이번 주 주보 알림 보내기</button>';
  }

  function adminMission() {
    adminTop(1);
    return '<form class="card" id="mnForm" style="display:flex;flex-direction:column;gap:10px"><b>선교지 소식 올리기</b>' +
        '<label class="field"><span>나라</span><select name="country">' + opt(MISSIONS.map(function (m) { return m[0]; })) + '</select></label>' +
        '<div class="chips" id="mnKind"><button type="button" class="chip on" data-v="news">📮 소식</button><button type="button" class="chip" data-v="pray">🙏 기도제목</button></div>' +
        '<textarea name="text" rows="4" maxlength="500" required placeholder="선교사님께 받은 소식이나 기도제목을 적어 주세요."></textarea>' +
        '<div class="note">⚠ 안전을 위해 선교사님 이름, 사진, 사는 도시는 적지 마세요.</div>' +
        '<button class="btn">올리기</button></form>' +
      (S.missionNews.length ? '<div class="sec-title"><b>올린 소식</b></div>' + S.missionNews.map(function (n, i) {
        return '<div class="card"><div class="sub">' + esc(n.country) + ' · ' + esc(n.at) + (n.kind === 'pray' ? ' · 🙏 기도제목' : ' · 📮 소식') + '</div><p style="margin:4px 0 8px">' + esc(n.text) + '</p><button class="btn small ghost" data-mdel="' + i + '">지우기</button></div>';
      }).join('') : '');
  }

  // ---------- 교우 동정 (나연 2026-11-26): 결혼·출산·소천·입원 같은 교인 소식. 관리자·목사님이 올리고 등록 교인만 봄 ----------
  var FKINDS = [['wed', '💍', '결혼'], ['baby', '👶', '출산'], ['rip', '🕯️', '소천'], ['sick', '🏥', '입원·수술'], ['move', '🏠', '이사·개업'], ['etc', '📌', '알림']];
  function fkindOf(k) { return FKINDS.filter(function (x) { return x[0] === k; })[0] || FKINDS[5]; }
  function familySeed() {
    if (CLOUD || S.familySeed) return;
    S.familySeed = 1;
    function d(n) { var x = new Date(); x.setDate(x.getDate() + n); return dayKey(x); }
    S.family = [
      { id: 'f1', kind: 'wed', text: '이준호 형제 · 박은혜 자매 결혼', date: d(9), place: '오후 1시 · 예그린교회 본당', ts: Date.now() - 1 },
      { id: 'f2', kind: 'rip', text: '최믿음 성도 조모님 소천', date: d(-1), place: '발인 ' + md(d(1)) + ' · 인천 서구 장례식장', pray: true, ts: Date.now() - 2 },
      { id: 'f3', kind: 'baby', text: '정하늘 · 한소망 가정 둘째 출산 (아들)', date: d(-3), place: '산모와 아기 모두 건강해요', ts: Date.now() - 3 },
      { id: 'f4', kind: 'sick', text: '윤기쁨 성도 무릎 수술', date: d(2), place: '빠른 회복을 위해 기도해 주세요', pray: true, ts: Date.now() - 4 },
    ];
    save();
  }
  function familyList() { familySeed(); return (S.family || []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }); }
  function familyRow(f) {
    var k = fkindOf(f.kind);
    return '<div class="fam-it fam-' + esc(f.kind) + '"><span class="fam-ic">' + k[1] + '</span><span class="fam-tx"><b>' + esc(f.text) + '</b><small>' + esc(k[2]) + (f.date ? ' · ' + md(f.date) + ' (' + WEEK[new Date(f.date + 'T00:00:00').getDay()] + ')' : '') + (f.place ? ' · ' + esc(f.place) : '') + '</small>' +
      (f.pray ? '<em>🙏 함께 기도해 주세요</em>' : '') + '</span></div>';
  }
  function homeFamily() {   // 홈: 최근 교우 동정 3개
    if (!S.me || !S.me.approved) return '';
    var until = new Date(); until.setDate(until.getDate() - 21);
    var list = familyList().filter(function (f) { return !f.date || f.date >= dayKey(until); }).slice(0, 3);
    // 소식이 없어도 칸은 늘 보이게 (베타 동안 없어진 줄 알지 않게, 나연 2026-11-29)
    return '<div class="card home-family"><div class="sec-title" style="margin:0 0 4px"><b>🤝 교우 동정</b><a href="#/news?tab=family">전체</a></div>' +
      (list.length ? list.map(familyRow).join('') : '<p class="sub" style="margin:4px 0 2px">최근 3주 동안 올라온 소식이 없어요.' + (isStaffMe() ? ' <a href="#/admin/family" style="color:var(--green);font-weight:700">올리기 ›</a>' : '') + '</p>') + '</div>';
  }
  function familyBody() {   // 소식 › 교우 동정
    var list = familyList();
    return '<div class="card green"><div class="h2" style="color:var(--green-d)">교우 동정</div><p class="sub" style="color:#55705f;margin-top:4px">기쁜 일은 함께 축하하고, 슬픈 일과 아픈 일은 함께 기도해요. 등록 교인만 볼 수 있어요.</p></div>' +
      (list.length ? '<div class="card">' + list.map(familyRow).join('') + '</div>' : '<p class="empty">아직 올라온 교우 동정이 없어요.</p>');
  }
  function adminFamily() {   // 운영자: 교우 동정 올리기
    adminTop(1);
    var list = familyList();
    return '<form class="card" id="famForm" style="display:flex;flex-direction:column;gap:10px"><b>교우 동정 올리기</b>' +
        '<div class="chips" id="famKind" style="margin:0;flex-wrap:wrap;overflow:visible">' + FKINDS.map(function (k, i) { return '<button type="button" class="chip' + (i === 0 ? ' on' : '') + '" data-v="' + k[0] + '">' + k[1] + ' ' + k[2] + '</button>'; }).join('') + '</div>' +
        '<label class="field"><span>내용</span><input name="text" maxlength="60" required placeholder="예: 이준호 형제 · 박은혜 자매 결혼"></label>' +
        '<label class="field"><span>날짜</span><input name="date" type="date"></label>' +
        '<label class="field"><span>장소·안내 (선택)</span><input name="place" maxlength="60" placeholder="예: 오후 1시 · 예그린교회 본당 / 발인 12월 1일"></label>' +
        '<label class="check"><input type="checkbox" name="pray">🙏 「함께 기도해 주세요」 붙이기</label>' +
        '<div class="note">⚠ 본인이나 가족이 알려도 된다고 한 소식만 올려 주세요. 병명 같은 자세한 내용은 적지 않아요.</div>' +
        '<button class="btn">올리기</button></form>' +
      (list.length ? '<div class="sec-title"><b>올린 교우 동정 ' + list.length + '</b></div>' + list.map(function (f) { return '<div class="card">' + familyRow(f) + '<button class="btn small ghost" data-famdel="' + esc(f.id) + '" style="margin-top:6px">지우기</button></div>'; }).join('') : '');
  }
  function bindFamily() {
    var f = $('#famForm');
    if (f) {
      $('#famKind').onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; $('#famKind').querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); }); };
      f.onsubmit = function (e) {
        e.preventDefault();
        var doc = { kind: $('#famKind .on').dataset.v, text: f.text.value.trim(), date: f.date.value || '', place: f.place.value.trim(), pray: f.pray.checked };
        if (!doc.text) return;
        if (CLOUD) { put(YG.addFamily(doc), '교우 동정을 올렸어요'); f.reset(); return; }
        doc.id = 'f' + Date.now(); doc.ts = Date.now(); S.family = [doc].concat(S.family || []); save(); toast('교우 동정을 올렸어요'); route();
      };
    }
    document.querySelectorAll('[data-famdel]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('이 교우 동정을 지울까요?')) return;
        var x = (S.family || []).filter(function (y) { return y.id === b.dataset.famdel; })[0]; if (!x) return;
        if (CLOUD) { put(YG.delFamily(x), '지웠어요'); return; }
        S.family = S.family.filter(function (y) { return y !== x; }); save(); route();
      };
    });
  }
  function adminGroups() {
    adminTop(1);
    var leaders = [''].concat(S.people.filter(function (x) { return x.role === 'leader'; }).map(function (x) { return x.name; }));
    return '<div class="sec-title"><b>목장 ' + S.groups.length + '개</b></div>' + S.groups.map(function (g, i) {
        return '<div class="card"><div class="sec-title" style="margin:0 0 8px"><b>🏠 ' + esc(g.name) + '</b><span class="sub">식구 ' + g.count + '명</span></div>' +
          '<label class="field"><span>목자</span><select data-leader="' + i + '">' + leaders.map(function (l) { return '<option value="' + esc(l) + '"' + (l === g.leader ? ' selected' : '') + '>' + (l || '아직 없음') + '</option>'; }).join('') + '</select></label></div>';
      }).join('') +
      '<form class="card row" id="gForm" style="align-items:center"><input name="g" required maxlength="12" placeholder="새 목장 이름"><button class="btn small" style="flex:0 0 auto">만들기</button></form>' +
      '<p class="sub">목자로 정한 분은 목장방에서 모임 공지를 올리고 목장 식구에게 알림을 보낼 수 있어요(안).</p>';
  }

  function adminReports() {
    adminTop(1);
    var hidden = S.posts.filter(function (p) { return p.hidden; });
    return '<div class="sec-title"><b>신고된 글 ' + hidden.length + '</b></div>' +
      (hidden.map(function (p) {
        return '<div class="card"><div class="sub">' + esc(p.author) + ' · ' + CATS[p.cat] + ' · ' + esc(p.at) + '</div><p style="margin:6px 0 10px">' + esc(p.text) + (p.pics ? ' 📷 사진 ' + p.pics + '장' : '') + '</p>' +
          '<div class="row"><button class="btn small ghost" data-restore="' + p.id + '">문제없음 · 다시 보이기</button><button class="btn small" style="background:var(--red)" data-remove="' + p.id + '">지우기</button></div></div>';
      }).join('') || '<div class="card" style="text-align:center"><div style="font-size:1.8rem">🕊</div><b>신고된 글이 없어요</b><p class="sub">성도가 글에서 「신고하기」를 누르면 그 글은 숨겨지고 여기에 모여요.</p></div>') +
      '<div class="card flat"><b>나눔 원칙(안)</b><ul class="steps-ol"><li>다른 사람 이름·사정은 허락받고 쓰기</li><li>신고된 글은 관리자가 볼 때까지 숨김</li><li>「목사님께만」 글은 담임목사님만 봄</li></ul></div>';
  }

  function adminReading() {
    adminTop(1);
    var days = [], max = 0;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var k = dayKey(d);
      var n = seedCount(k) + (!CLOUD && S.readDone && S.readDone[k] ? 1 : 0);
      days.push([WEEK[d.getDay()], n, i === 0]); if (n > max) max = n;
    }
    var avg = Math.round(days.reduce(function (a, x) { return a + x[1]; }, 0) / 7);
    max = max || 1;
    return '<div class="card"><div class="sec-title" style="margin:0 0 10px"><b>이번 주 함께 읽은 사람</b><span class="sub">하루 평균 ' + avg + '명</span></div>' +
        '<div class="bars">' + days.map(function (x) { return '<div><span>' + x[1] + '</span><i style="height:' + Math.round(x[1] / max * 100) + '%"' + (x[2] ? ' class="t"' : '') + '></i><small>' + (x[2] ? '오늘' : x[0]) + '</small></div>'; }).join('') + '</div>' +
        (CLOUD ? '' : '<p class="sub" style="margin-top:8px">시안 숫자예요. 서버를 연결하면 실제 수가 나와요.</p>') + '</div>' +
      '<div class="card flat"><b>이름은 보이지 않아요</b><p class="sub" style="margin-top:4px">관리자 화면에도 숫자만 보여요. 누가 읽었는지 보여 줄지는 2차 미팅에서 정해요.</p></div>';
  }

  function adminPeople() {
    adminTop(1);
    var roleName = { pastor: '담임목사', admin: '관리자', leader: '목자', member: '성도' };
    return '<input id="pq" placeholder="이름으로 찾기">' +
      '<div class="card list" style="padding:2px 16px">' + S.people.map(function (x, i) {
        return '<div class="it" data-pname="' + esc(x.name) + '" style="flex-wrap:wrap;row-gap:8px">' + av(x.name, 34) + '<span style="flex:1 1 55%"><b style="display:block">' + esc(x.name) + '</b><span class="sub" style="font-weight:500;font-size:.8rem">' + esc(x.group || '목장 없음') + (x.phone ? ' · 📞 ' + esc(x.phone) : '') + '</span></span>' +
          '<select data-prole="' + i + '" style="width:auto"' + (x.role === 'pastor' || S.adminRole !== 'pastor' ? ' disabled' : '') + '>' + Object.keys(roleName).map(function (k) { return '<option value="' + k + '"' + (k === x.role ? ' selected' : '') + '>' + roleName[k] + '</option>'; }).join('') + '</select>' +
          (CLOUD ? '<select data-pgroup="' + i + '" style="width:auto"><option value="">목장 없음</option>' + S.groups.map(function (g) { return '<option' + (g.name === x.group ? ' selected' : '') + '>' + esc(g.name) + '</option>'; }).join('') + '</select>' +
            (isStaffMe() && (S.adminRole === 'pastor' || x.role === 'member' || x.role === 'leader' || x.id === YG.myUid()) ? '<button class="btn small ghost" style="flex:0 0 auto" data-pname2="' + i + '" title="이름 바꾸기">✏️ 이름</button>' : '') +
            (isStaffMe() && (S.adminRole === 'pastor' || x.role === 'member' || x.role === 'leader') ? '<button class="btn small ghost" style="flex:0 0 auto" data-ppin="' + i + '" title="비밀번호 다시 정하기">🔑</button>' : '') +
            (x.role !== 'pastor' && (S.adminRole === 'pastor' || x.role === 'member' || x.role === 'leader') ? '<button class="btn small ghost" style="flex:0 0 auto" data-pout="' + i + '">빼기</button>' : '') : '') + '</div>';
      }).join('') + '</div>' +
      (CLOUD ? '<p class="sub">' + (isStaffMe() ? '✏️은 잘못 적은 이름을 고쳐요. 🔑은 비밀번호를 잊었거나 여러 번 틀려 막힌 분의 비밀번호를 새로 정해 드려요(막힌 것도 풀려요). 📞는 가입할 때 쓴 번호예요. 번호를 잘못 쓰신 분은 이 번호로 로그인하시면 돼요. ' + (S.adminRole !== 'pastor' ? '권한 바꾸기는 목사님만 할 수 있어요. ' : '') : '') + '「빼기」는 교회를 떠난 분을 앱에서 빼요. 그분은 더 이상 앱에 들어올 수 없어요.</p>' : '<p class="sub">연락처·생일 같은 개인정보를 관리자 화면에 둘지는 2차 미팅에서 정해요. 지금은 이름과 목장만 보여요.</p>');
  }

  function adminRoute(sub) {
    if (!S.admin) { location.hash = '#/more'; return ''; }
    adminSeed();
    if (sub && sub !== 'send' && !can(sub)) { location.hash = '#/admin'; return ''; }
    switch (sub) {
      case 'send': return adminSend();
      case 'members': return adminMembers();
      case 'jubo': return adminJubo();
      case 'mission': return adminMission();
      case 'family': return adminFamily();
      case 'board': return adminBoard();
      case 'groups': return adminGroups();
      case 'sgroups': return adminSgroups();
      case 'reports': return adminReports();
      case 'reading': return adminReading();
      case 'gpray': return adminGpray();
      case 'live': return adminLive();
      case 'people': return adminPeople();
      default: return adminHome();
    }
  }
  // 가입 신청 모두 승인 (나연 2026-12-19): 이름을 한 번 보여 주고 확인받은 뒤, 카드마다 고른 목장 그대로 승인
  function okAllList() {
    return S.pending.map(function (a) { var s = document.querySelector('[data-pg="' + a.id + '"]'); return { a: a, g: s ? s.value : '' }; });
  }
  function okAllAsk(list) {
    return confirm('아래 ' + list.length + '명을 모두 승인할까요?\n\n' + list.map(function (x) { return '· ' + x.a.name + (x.g ? ' (' + x.g + ')' : ''); }).join('\n') + '\n\n모르는 분이 있으면 「취소」를 누르고 「교인 아님」으로 먼저 빼 주세요.');
  }
  // 서버 모드 관리자 버튼들: 모두 서버에 쓰고, 화면은 서버 변화로 다시 그려짐
  function bindAdminCloud() {
    var on = function (sel, fn) { document.querySelectorAll(sel).forEach(function (b) { b.onclick = function (e) { fn(b, e); }; }); };
    on('[data-okall]', function (b) {
      var list = okAllList(); if (!list.length || !okAllAsk(list)) return;
      b.disabled = true; b.textContent = '승인하는 중…';
      put(Promise.all(list.map(function (x) { return YG.approve(x.a.id, x.g); })), list.length + '명을 승인했어요').then(function () { b.disabled = false; });
    });
    on('[data-ok]', function (b) {
      var a = S.pending.filter(function (x) { return x.id === b.dataset.ok; })[0], g = document.querySelector('[data-pg="' + a.id + '"]').value;
      b.disabled = true; put(YG.approve(a.id, g), a.name + '님을 승인했어요' + (g ? ' · ' + g : ''));
    });
    on('[data-deny]', function (b) { if (!confirm('등록 교인이 아니라고 안내할까요?')) return; put(YG.deny(b.dataset.deny), '안내했어요'); });
    on('[data-jubo]', function () { put(YG.setJubo(!S.juboOpen)); });
    on('[data-jubo-push]', function () {
      var b = BULLETINS[0];
      if (!confirm('전체 교인에게 주보 알림을 보낼까요?')) return;
      put(YG.notice({ kind: 'notice', title: '이번 주 주보가 올라왔어요', body: b ? md(b.date) + ' 주보 · ' + (b.title || '') : '이번 주 주보를 확인해 보세요', url: '#/news?tab=jubo' }, 'all'), '주보 알림을 보냈어요');
    });
    var mk = $('#mnKind');
    if (mk) mk.onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; mk.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); }); };
    var mf = $('#mnForm');
    if (mf) mf.onsubmit = function (e) {
      e.preventDefault();
      put(YG.addMission({ country: mf.country.value, kind: mk.querySelector('.on').dataset.v, text: mf.text.value.trim(), at: md(dayKey(new Date())) }), mf.country.value + ' 소식을 올렸어요');
    };
    on('[data-mdel]', function (b) { if (!confirm('이 소식을 지울까요?')) return; put(YG.delMission(S.missionNews[Number(b.dataset.mdel)])); });
    document.querySelectorAll('[data-leader]').forEach(function (s) {
      s.onchange = function () {
        var g = S.groups[s.dataset.leader], person = S.people.filter(function (p) { return p.name === s.value; })[0];
        put(YG.setLeader(g.name, s.value), '목자를 정했어요');
        if (person && person.group !== g.name) put(YG.setGroup(person.id, g.name));
      };
    });
    var gf = $('#gForm');
    if (gf) gf.onsubmit = function (e) {
      e.preventDefault(); var n = gf.g.value.trim();
      if (/[\/.]/.test(n)) { toast('목장 이름에 / . 는 쓸 수 없어요'); return; }
      if (S.groups.some(function (g) { return g.name === n; })) { toast('이미 있는 목장이에요'); return; }
      put(YG.addGroup(n), n + '을 만들었어요');
    };
    var postOf = function (id) { return S.posts.filter(function (p) { return p.id === id; })[0]; };
    on('[data-restore]', function (b) { put(YG.restore(postOf(b.dataset.restore)), '다시 보이게 했어요'); });
    on('[data-remove]', function (b) { if (!confirm('이 글을 지울까요? 되돌릴 수 없어요.')) return; put(YG.removePost(postOf(b.dataset.remove)), '글을 지웠어요'); });
    document.querySelectorAll('[data-prole]').forEach(function (s) { s.onchange = function () { put(YG.setRole(S.people[s.dataset.prole].id, s.value), '권한을 바꿨어요'); }; });
    document.querySelectorAll('[data-pgroup]').forEach(function (s) { s.onchange = function () { put(YG.setGroup(S.people[s.dataset.pgroup].id, s.value), '목장을 바꿨어요'); }; });
    on('[data-pname2]', function (b) {   // 이름 바꾸기 (2026-12-21)
      var x = S.people[b.dataset.pname2], n = prompt(x.name + '님의 이름을 바르게 적어 주세요.', x.name);
      if (n == null) return;
      n = n.trim().replace(/\s+/g, ' ');
      if (!n || n.length > 20 || /[<>]/.test(n)) { toast('이름을 1~20자로 적어 주세요'); return; }
      if (n === x.name) return;
      if (S.people.some(function (p) { return p.id !== x.id && p.name === n; }) && !confirm('「' + n + '」님이 이미 있어요. 같은 이름으로 바꿀까요?')) return;
      put(YG.rename(x.id, n), x.name + '님을 ' + n + '님으로 바꿨어요');
    });
    on('[data-ppin]', function (b) {   // 비밀번호 다시 정해 주기 + 잠금 풀기 (2026-12-18)
      var x = S.people[b.dataset.ppin];
      var n = prompt(x.name + '님의 새 비밀번호(숫자 4자리)를 적어 주세요.\n정한 숫자는 본인께 직접 알려 드리고, 로그인한 뒤 「비밀번호 바꾸기」로 바꾸시라고 말씀해 주세요.');
      if (n == null) return;
      n = n.replace(/\D/g, '');
      if (!/^\d{4}$/.test(n)) { toast('숫자 4자리로 적어 주세요'); return; }
      YG.resetPin(x.id, n).then(function () { toast(x.name + '님 비밀번호를 새로 정했어요 🔑'); }, function (e) { toast(YG.authMessage(e)); });
    });
    on('[data-pout]', function (b) {
      var x = S.people[b.dataset.pout];
      if (!confirm(x.name + '님을 앱에서 뺄까요? 다시 들어오려면 새로 승인해야 해요.')) return;
      put(YG.removeMember(x.id), x.name + '님을 앱에서 뺐어요');
    });
    var pq = $('#pq');
    if (pq) pq.oninput = function () { var v = pq.value.trim(); document.querySelectorAll('[data-pname]').forEach(function (r) { r.hidden = v && r.dataset.pname.indexOf(v) < 0; }); };
    var f = $('#sendForm');
    if (f) {
      var sync = function () { $('#tc').textContent = f.title.value.length; $('#bc').textContent = f.body.value.length; $('#pvt').textContent = f.title.value || '제목'; $('#pvb').textContent = f.body.value || '내용'; };
      f.oninput = sync;
      $('#tpl').onclick = function (e) { var b = e.target.closest('[data-i]'); if (!b) return; var t = TEMPLATES[b.dataset.i]; f.kind.value = t[1]; f.title.value = t[2]; f.body.value = t[3]; f.url.value = t[4]; sync(); };
      f.onsubmit = function (e) {
        e.preventDefault();
        var to = f.to.value, label = to === 'all' ? '전체 교인' : to;
        if (!confirm(label + '에게 보낼까요?')) return;
        f.querySelector('.btn').disabled = true;
        put(YG.notice({ kind: f.kind.value, title: f.title.value.trim(), body: f.body.value.trim(), url: f.url.value }, to), label + '에게 보냈어요');
      };
    }
  }
  function bindAdminAll() {
    bindAdminLive();
    bindSgAdmin();
    bindGpAdmin();
    bindFamily();
    bindBoard();
    if (CLOUD) return bindAdminCloud();
    bindAdmin();
    var on = function (sel, fn) { document.querySelectorAll(sel).forEach(function (b) { b.onclick = function (e) { fn(b, e); }; }); };
    on('[data-role]', function (b) { S.adminRole = b.dataset.role; save(); route(); });
    on('[data-okall]', function () {
      var list = okAllList(); if (!list.length || !okAllAsk(list)) return;
      list.forEach(function (x) { S.people.push({ name: x.a.name, role: 'member', group: x.g }); S.groups.forEach(function (y) { if (y.name === x.g) y.count++; }); });
      S.pending = []; save(); toast(list.length + '명을 승인했어요'); route();
    });
    on('[data-ok]', function (b) {
      var a = S.pending.filter(function (x) { return x.id === b.dataset.ok; })[0], g = document.querySelector('[data-pg="' + a.id + '"]').value;
      S.pending = S.pending.filter(function (x) { return x !== a; });
      S.people.push({ name: a.name, role: 'member', group: g });
      S.groups.forEach(function (x) { if (x.name === g) x.count++; });
      save(); toast(a.name + '님을 승인했어요' + (g ? ' · ' + g : '')); route();
    });
    on('[data-deny]', function (b) {
      if (!confirm('등록 교인이 아니라고 안내할까요?')) return;
      S.pending = S.pending.filter(function (x) { return x.id !== b.dataset.deny; }); save(); toast('안내 알림을 보냈어요 (시안)'); route();
    });
    on('[data-jubo]', function () { S.juboOpen = !S.juboOpen; save(); route(); });
    on('[data-jubo-push]', function () {
      var b = BULLETINS[0];
      receive({ kind: 'notice', title: '이번 주 주보가 올라왔어요', body: b ? md(b.date) + ' 주보 · ' + (b.title || '') : '이번 주 주보를 확인해 보세요', url: '#/news?tab=jubo' });
    });
    var mk = $('#mnKind');
    if (mk) mk.onclick = function (e) { var b = e.target.closest('[data-v]'); if (!b) return; mk.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c === b); }); };
    var mf = $('#mnForm');
    if (mf) mf.onsubmit = function (e) {
      e.preventDefault();
      S.missionNews.unshift({ country: mf.country.value, kind: mk.querySelector('.on').dataset.v, text: mf.text.value.trim(), at: md(dayKey(new Date())) });
      save(); toast(mf.country.value + ' 소식을 올렸어요'); route();
    };
    on('[data-mdel]', function (b) { S.missionNews.splice(Number(b.dataset.mdel), 1); save(); route(); });
    document.querySelectorAll('[data-leader]').forEach(function (s) { s.onchange = function () { S.groups[s.dataset.leader].leader = s.value; save(); toast('목자를 정했어요'); }; });
    var gf = $('#gForm');
    if (gf) gf.onsubmit = function (e) { e.preventDefault(); S.groups.push({ name: gf.g.value.trim(), leader: '', count: 0 }); save(); route(); };
    on('[data-restore]', function (b) { S.posts.forEach(function (p) { if (p.id === b.dataset.restore) p.hidden = false; }); save(); toast('다시 보이게 했어요'); route(); });
    on('[data-remove]', function (b) { if (!confirm('이 글을 지울까요? 되돌릴 수 없어요.')) return; S.posts = S.posts.filter(function (p) { return p.id !== b.dataset.remove; }); save(); route(); });
    document.querySelectorAll('[data-prole]').forEach(function (s) { s.onchange = function () { S.people[s.dataset.prole].role = s.value; save(); toast('권한을 바꿨어요'); }; });
    var pq = $('#pq');
    if (pq) pq.oninput = function () { var v = pq.value.trim(); document.querySelectorAll('[data-pname]').forEach(function (r) { r.hidden = v && r.dataset.pname.indexOf(v) < 0; }); };
  }

  // 운영자: 알림 보내기
  var TEMPLATES = [
    ['공지', 'notice', '교회 공지', '새 공지가 올라왔어요. 확인해 주세요.', '#/news'],
    ['교우 동정', 'notice', '교우 동정 소식', '성도님들의 기쁜 일과 아픈 일을 함께 나눠요. 기도로 함께해 주세요.', '#/news?tab=family'],   // 추수감사 대신 (나연 2026-12-05)
    ['새 설교', 'sermon', '이번 주 말씀이 올라왔어요', '지난 주일 설교를 다시 들어 보세요.', '#/sermons'],
    ['예배 변경', 'notice', '예배 시간 변경 안내', '변경된 시간을 확인해 주세요.', '#/worship'],
    ['목장 모임', 'group', '이번 주 목장 모임', '금요일 저녁 7:30에 만나요.', '#/talk/group'],
  ];
  function adminSend() {
    renderTop({ back: '관리', white: true });
    return (CLOUD ? '<div class="note">보낸 알림은 받는 사람의 앱 알림함에 바로 들어가요.</div>' : '<div class="note">실제 앱에서는 알림을 켠 성도 전체에게 가요. 시안에서는 이 휴대폰으로만 와요.</div>') +
      '<div class="chips" id="tpl">' + TEMPLATES.map(function (t, i) { return '<button class="chip" data-i="' + i + '">' + t[0] + '</button>'; }).join('') + '</div>' +
      '<form id="sendForm" style="display:flex;flex-direction:column;gap:12px">' +
        '<label class="field"><span>제목 <b id="tc">0</b>/30</span><input name="title" maxlength="30" required></label>' +
        '<label class="field"><span>내용 <b id="bc">0</b>/500</span><textarea name="body" rows="7" maxlength="500" required></textarea></label>' +
        '<div class="row"><label class="field"><span>종류</span><select name="kind">' + ALERT_KINDS.map(function (k) { return '<option value="' + k[0] + '">' + k[1].split(' ·')[0] + '</option>'; }).join('') + '</select></label>' +
        '<label class="field"><span>받는 사람</span><select name="to">' + (CLOUD ? (S.adminRole === 'leader' ? '<option value="' + esc(S.me.group) + '">우리 목장</option>' : '<option value="all">전체</option>' + S.groups.map(function (g) { return '<option value="' + esc(g.name) + '">' + esc(g.name) + '</option>'; }).join(''))
          : (S.adminRole === 'leader' ? '<option>우리 목장</option>' : '<option>전체</option><option>목장별</option><option>부서별</option>')) + '</select></label></div>' +
        '<label class="field"><span>누르면 열 화면</span><select name="url"><option value="#/news">교회 소식</option><option value="#/sermons">말씀</option><option value="#/worship">예배·모임 안내</option><option value="#/talk">나눔</option><option value="#/talk/group">목장방</option><option value="#/news?tab=family">교우 동정</option></select></label>' +
        '<div class="push-preview"><div style="color:#fff;font-size:.78rem;font-weight:700;margin-bottom:8px;opacity:.85">휴대폰에 이렇게 보여요</div><div class="push"><img src="icon-192.png" alt=""><div style="flex:1"><div class="app"><span>예그린교회</span><span>지금</span></div><b id="pvt">제목</b><p id="pvb">내용</p></div></div></div>' +
        '<button class="btn">보내기</button></form>' +
      (S.sent.length ? '<div class="sec-title"><b>보낸 기록</b></div>' + S.sent.map(function (s) { return '<div class="card"><b>' + esc(s.title) + '</b><div class="sub">' + esc(s.body) + '</div><div class="sub" style="font-size:.75rem">' + esc(s.at) + ' · ' + esc(s.to) + '</div></div>'; }).join('') : '');
  }
  function bindAdmin() {
    var f = $('#sendForm');
    if (!f) return;
    function sync() { $('#tc').textContent = f.title.value.length; $('#bc').textContent = f.body.value.length; $('#pvt').textContent = f.title.value || '제목'; $('#pvb').textContent = f.body.value || '내용'; }
    f.oninput = sync;
    $('#tpl').onclick = function (e) {
      var b = e.target.closest('[data-i]'); if (!b) return;
      var t = TEMPLATES[b.dataset.i];
      f.kind.value = t[1]; f.title.value = t[2]; f.body.value = t[3]; f.url.value = t[4]; sync();
    };
    f.onsubmit = function (e) {
      e.preventDefault();
      if (!confirm('정말 보낼까요?')) return;
      var msg = { kind: f.kind.value, title: f.title.value.trim(), body: f.body.value.trim(), url: f.url.value };
      S.sent.unshift({ title: msg.title, body: msg.body, to: f.to.value, at: md(dayKey(new Date())) + ' ' + nowLabel() });
      save();
      var got = receive(msg);
      if (!got) toast('보냈어요. 이 휴대폰은 「' + ALERT_KINDS.filter(function (k) { return k[0] === msg.kind; })[0][1] + '」 알림을 꺼 둬서 받지 않았어요.');
      route();
    };
  }

  // 첫 실행 안내
  function firstRun() {
    if (!S.firstRun || document.querySelector('.sheet')) return;
    var dim = document.createElement('div'); dim.className = 'dim';
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="grab"></div>' +
      '<div style="display:flex;gap:14px;align-items:center"><img src="icon-192.png" alt="" style="width:58px;height:58px;border-radius:14px;box-shadow:0 1px 4px rgba(0,0,0,.15)"><div><div class="h1">예그린교회 앱에 오신 것을 환영해요</div><div class="sub">' + SENTENCE + '</div></div></div>' +
      '<div class="card green" style="display:flex;gap:12px;align-items:center"><span style="font-size:1.6rem">🔔</span><div><b>교회 소식 알림을 받을까요?</b><div class="sub" style="color:#55705f">예배 변경, 행사, 새 설교를 알려 드려요. 언제든 끌 수 있어요.</div></div></div>' +
      '<div class="row"><button class="btn ghost" data-close>나중에</button><button class="btn" data-yes>알림 받기</button></div>' +
      '<div style="text-align:center;font-size:.9rem;color:var(--green-d);margin:-2px 0 4px">「알림 받기」를 누른 뒤 뜨는 창에서<br>꼭 <b style="background:#e7f3ea;padding:1px 6px;border-radius:6px">「허용」</b>을 눌러 주세요 👆</div>' +
      '<button class="sub" data-bigtext style="text-decoration:underline">글씨가 작게 보이세요? <b style="color:var(--green)">큰 글씨로 보기</b></button>';
    function close() { S.firstRun = false; save(); dim.remove(); sh.remove(); }
    dim.onclick = close;
    sh.onclick = function (e) {
      if (e.target.closest('[data-close]')) close();
      if (e.target.closest('[data-yes]')) { close(); if ('Notification' in window && window.isSecureContext) askPermission(); else toast('알림을 켰어요. 소식이 오면 알림함에 모아 드려요.'); }
      if (e.target.closest('[data-bigtext]')) { S.big = !S.big; save(); applyBig(); toast(S.big ? '큰 글씨로 바꿨어요.' : '보통 글씨로 바꿨어요.'); }
    };
    document.body.append(dim, sh);
  }

  // ---------- 화면 전환 ----------
  function parse() {
    var h = location.hash.replace(/^#\/?/, ''), qi = h.indexOf('?'), q = {};
    if (qi >= 0) { h.slice(qi + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, qi); }
    return { parts: h.split('/').filter(Boolean), q: q };
  }
  var lastPath = null;
  // ---------- 교인 찾기 (목사님 의견 2026-12-21) ----------
  // 이름 두 글자 이상 → 서버(yg_find)가 맞는 분만 돌려줌. 전화번호는 목사님·관리자에게만
  var FIND = { q: '', rows: null, n: 0 };
  function findList() {
    if (FIND.q.replace(/\s/g, '').length < 2) return '<p class="empty">이름을 두 글자 이상 적어 주세요.</p>';
    if (!FIND.rows) return '<p class="empty">찾는 중…</p>';
    if (FIND.rows === 'err') return '<p class="empty">찾지 못했어요. 잠시 뒤에 다시 해 주세요.</p>';
    if (!FIND.rows.length) return '<p class="empty">「' + esc(FIND.q) + '」님을 찾지 못했어요.<br>아직 앱에 가입하지 않으셨을 수 있어요.</p>';
    var R = { pastor: '담임목사', admin: '관리자', leader: '목자' };
    return '<div class="card list fd-list">' + FIND.rows.map(function (x) {
      var ph = String(x.phone || '').replace(/\D/g, '');
      return '<div class="it">' + av(x.name, 40) + '<span class="fd-tx"><b>' + esc(x.name) + (R[x.role] ? '<em class="gp-lead">' + R[x.role] + '</em>' : '') + '</b><small>' + esc(x.group || (x.role === 'pastor' ? '예그린교회' : '목장 없음')) + '</small></span>' +
        (ph ? '<a class="btn small ghost fd-tel" href="tel:' + ph + '">📞 ' + esc(ph.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3')) + '</a>' : '') + '</div>';
    }).join('') + '</div>' + (FIND.rows.length >= 20 ? '<p class="sub">20명까지 보여요. 이름을 더 적어 주세요.</p>' : '');
  }
  // ---------- 예배 생방송 (목사님 의견 2026-12-22): 예배 시간이면 홈 맨 위에 버튼, 누르면 앱 안에서 교회 채널 생방송 ----------
  // 시간은 유튜브 방송 기록(2026-11-22 ~ 12-22)으로 정함. [요일들(0=주일), 예배 시작, 끝(분), 이름, 안내]. 한국 시간 기준
  var LV_CH = 'UCcIk9qVxhHSqUNX4VDgwkHQ', LV_PRE = 15;
  var LV = [
    [[2, 3, 4, 5], 330, 365, '새벽예배', '오전 5:30'],
    [[0], 530, 605, '주일 1부 예배', '오전 8:50'],
    [[0], 650, 740, '주일 2부 예배', '오전 10:50'],
    [[3], 1170, 1270, '수요예배', '저녁 7:30'],
    [[5], 1230, 1375, '금요성령집회', '저녁 8:30'],
  ];
  function lvKst() { return new Date(Date.now() + 9 * 36e5); }   // getUTC* 로 읽으면 한국 시각
  function lvDay() { return lvKst().toISOString().slice(0, 10); }
  function lvYt() {   // 서버가 2분마다 본 유튜브 상태. 못 읽었거나 오래됐으면 null → 정해진 시간표로
    var y = S.liveYt; if (!y || !y.ok || Date.now() - y.at > 2.5 * 36e5) return null;
    return { vid: y.vid && Date.now() - y.since < 8 * 36e5 ? y.vid : '', title: y.title, embed: y.embed !== false };
  }
  function lvSched(before, after) {   // 지금 시간의 예배
    var d = lvKst(), m = d.getUTCHours() * 60 + d.getUTCMinutes(), w = d.getUTCDay();
    var x = LV.filter(function (v) { return v[0].indexOf(w) >= 0 && m >= v[1] - before && m < (after == null ? v[2] : v[1] + after); })[0];
    return x ? { st: m >= x[1] ? 'on' : 'soon', name: x[3], time: x[4] } : null;
  }
  function lvNow() {   // 지금 띄울 것: { st: 'soon'|'on', name, time, vid } 또는 null
    var c = S.live || {}, y = lvYt(), x;
    if (c.on > Date.now()) return { st: 'on', name: '예배', time: '', vid: y && y.vid || '' };   // 관리자가 직접 켬
    if (c.off === lvDay()) return null;   // 관리자가 오늘은 끔
    if (!y) return lvSched(LV_PRE);
    if (y.vid) { x = lvSched(30) || { name: '예배', time: '' }; return { st: 'on', name: x.name, time: x.time, vid: y.vid, title: y.title, embed: y.embed }; }   // 유튜브가 방송 중
    x = lvSched(LV_PRE, 10); if (x) x.st = 'soon'; return x;   // 아직 방송 전: 시작 10분 뒤까지만 「곧 시작해요」
  }
  function homeLive() {
    var v = lvNow(); if (!v) return '';
    return '<a class="lv ' + v.st + '" href="#/live"><span class="lv-ic"><i></i></span><span class="lv-tx"><small>' + (v.st === 'on' ? '지금 예배 중' : v.time + ' 시작') + '</small><b>' + (v.st === 'on' ? v.name + ' 생방송 보기' : v.name + ', 곧 시작해요') + '</b></span><span class="lv-go">›</span></a>';
  }
  function livePage() {
    var v = lvNow(); renderTop({ back: '홈', title: '예배 생방송' });
    return '<div class="player lv-pl" id="lvBox"></div>' +
      '<div><div class="label" id="lvLab">' + (v ? (v.st === 'on' ? '지금 예배 중' : '예배 준비 중') : '예배 생방송') + '</div><div class="h1">' + (v ? v.name : '지금은 예배 시간이 아니에요') + '</div>' + (v && v.title ? '<div class="sub">' + esc(v.title) + '</div>' : v && v.time ? '<div class="sub">' + v.time + ' · 본당</div>' : '') + '</div>' +
      '<div class="lv-btns"><a class="btn" href="#/news?tab=jubo">📰 주보 보기</a><button type="button" class="btn ghost" id="lvRe">🔄 화면이 안 나오면 다시 불러오기</button></div>' +
      '<div class="card lv-tip"><b>크게 보고 싶으시면</b><p>영상 오른쪽 아래 네모(⛶)를 누르고 휴대폰을 옆으로 눕혀 주세요.</p></div>' +
      (v ? '' : '<div class="card"><b>생방송 하는 예배</b>' + LV.map(function (x) { return '<div class="lv-row"><span>' + x[3] + '</span><span>' + (x[0].length > 1 ? '화~금 ' : WEEK[x[0][0]] + ' ') + x[4] + '</span></div>'; }).join('') + '</div>') +
      '<a class="sub" style="text-align:center;display:block" href="https://www.youtube.com/channel/' + LV_CH + '/live" target="_blank" rel="noopener">그래도 안 나오면 유튜브에서 열기 ›</a>';
  }
  var LV_RE = 0;
  function lvLoad() {   // 교회 채널에서 지금 하는 생방송을 자동으로 찾아 틂
    clearTimeout(LV_RE);
    var box = $('#lvBox'); if (!box) return;
    var v = lvNow(), id = v && v.vid;
    if (id && v.embed === false) { box.innerHTML = '<div class="lv-wait"><b>유튜브에서만 볼 수 있어요</b><a class="btn small" href="https://www.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener" style="width:auto">유튜브에서 보기</a></div>'; return; }
    box.innerHTML = '<iframe id="lvFrame" src="https://www.youtube.com/embed/' + (id ? encodeURIComponent(id) + '?' : 'live_stream?channel=' + LV_CH + '&') + 'autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '" title="예배 생방송" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowfullscreen></iframe>';
    var f = $('#lvFrame'); f.onload = function () { if (f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'lv' }), 'https://www.youtube.com'); };
  }
  function lvWait() {   // 아직 방송이 안 켜졌으면 안내하고 20초마다 다시 찾음
    var box = $('#lvBox'), v = lvNow(); if (!box) return;
    box.innerHTML = '<div class="lv-wait"><b>' + (v ? '방송을 기다리고 있어요' : '지금은 생방송이 없어요') + '</b><span>' + (v ? '시작되면 저절로 나와요. 이 화면을 그대로 두세요.' : '예배 시간에 다시 들어와 주세요.') + '</span></div>';
    clearTimeout(LV_RE); if (v) LV_RE = setTimeout(lvLoad, 20000);
  }
  function bindLive() { if (lvNow()) lvLoad(); else lvWait(); $('#lvRe').onclick = lvLoad; }
  window.addEventListener('message', function (e) {
    var f = $('#lvFrame'); if (!f || e.origin !== 'https://www.youtube.com' || e.source !== f.contentWindow) return;
    var d = null; try { d = JSON.parse(e.data); } catch (x) { return; }
    if (d && d.event === 'onError') lvWait();
  });
  var LV_LAST = '';
  setInterval(function () {   // 예배 시간이 되거나 끝나면 홈 버튼을 바꿈 (보고 있는 생방송은 건드리지 않음)
    if (!S.me || !S.me.approved) return;
    var v = lvNow(), k = v ? v.st + v.name + (v.vid || '') : ''; if (k === LV_LAST) return; LV_LAST = k;
    var p = parse().parts[0] || 'home', old = $('#view .lv');
    if (p === 'home') { if (old) old.remove(); if (v) $('#view').insertAdjacentHTML('afterbegin', homeLive()); }
    else if (p === 'live' && v && !$('#lvFrame')) route();
  }, 15000);
  function adminLive() {
    renderTop({ back: '관리', white: true });
    var c = S.live || {}, on = c.on > Date.now(), off = !on && c.off === lvDay(), v = lvNow();
    return '<div class="card"><div class="h2">📺 예배 생방송 버튼</div><p style="margin:6px 0 12px"><b>지금: ' + (on ? '직접 켜 두었어요 (' + new Date(c.on + 9 * 36e5).toISOString().slice(11, 16) + '까지)' : off ? '오늘은 꺼 두었어요' : v ? '「' + v.name + '」 버튼이 떠 있어요' : lvYt() ? '유튜브 방송이 시작되면 저절로 떠요' : '예배 시간이 되면 저절로 떠요') + '</b></p>' +
      (on ? '<button class="btn ghost" data-live="auto">직접 켠 버튼 끄기</button>'
        : (off ? '<button class="btn" data-live="auto">오늘 버튼 다시 켜기</button>' : '<button class="btn ghost" data-live="off">오늘은 방송이 없어요 (오늘 버튼 끄기)</button>') +
          '<button class="btn" style="margin-top:10px" data-live="on">지금 바로 버튼 켜기 (3시간)</button>') +
      '<p class="sub" style="margin-top:10px">' + (lvYt() ? '유튜브 방송을 켜면 몇 분 안에 버튼이 저절로 뜨고, 끝나면 저절로 사라져요. 성탄예배 같은 날도 누르실 필요가 없어요. 방송은 「공개」로 해 주세요.' : '성탄예배처럼 평소와 다른 시간에 방송할 때 「지금 바로 버튼 켜기」를 눌러 주세요. 방송은 평소처럼 유튜브에서 「공개」로 하시면 돼요.') + '</p></div>' +
      '<div class="card"><div class="h2">저절로 뜨는 시간</div>' + LV.map(function (x) { return '<div class="lv-row"><span>' + x[3] + '</span><span>' + (x[0].length > 1 ? '화~금 ' : WEEK[x[0][0]] + ' ') + x[4] + '</span></div>'; }).join('') + '<p class="sub" style="margin-top:8px">시작 ' + LV_PRE + '분 전부터 「곧 시작해요」가 떠요.</p></div>';
  }
  function bindAdminLive() {
    document.querySelectorAll('[data-live]').forEach(function (b) { b.onclick = function () {
      var k = b.dataset.live, v = { off: k === 'off' ? lvDay() : '', on: k === 'on' ? Date.now() + 3 * 36e5 : 0 }, msg = k === 'off' ? '오늘은 버튼을 껐어요' : k === 'on' ? '생방송 버튼을 켰어요' : '평소대로 바꿨어요';
      b.disabled = true;
      if (CLOUD) put(YG.setLive(v), msg); else { S.live = v; save(); toast(msg); route(); }
    }; });
  }
  function findPage() {
    renderTop({ back: '교인 찾기' });
    var staff = S.me && ['admin', 'pastor'].indexOf(S.me.role) >= 0;
    return '<input id="fdQ" class="fd-q" type="search" maxlength="20" autocomplete="off" placeholder="이름을 적어 주세요 (두 글자 이상)" value="' + esc(FIND.q) + '"><div id="fdR">' + findList() + '</div>' +
      '<p class="sub" style="font-size:.8rem">🔒 앱에 가입한 우리 교회 식구만 나와요. ' + (staff ? '전화번호는 목사님·관리자에게만 보여요.' : '전화번호는 보이지 않아요.') + '</p>';
  }
  function bindFind() {
    var el = $('#fdQ'), tm = 0; if (!el) return;
    if (!FIND.q) el.focus();
    el.oninput = function () {
      FIND.q = el.value.trim(); FIND.rows = null; clearTimeout(tm); var my = ++FIND.n;
      $('#fdR').innerHTML = findList();
      if (FIND.q.replace(/\s/g, '').length < 2) return;
      tm = setTimeout(function () {
        var show = function (rows) { if (my !== FIND.n) return; FIND.rows = rows; var b = $('#fdR'); if (b) b.innerHTML = findList(); };
        if (CLOUD) { YG.find(FIND.q).then(show, function () { show('err'); }); return; }
        var all = []; DEMO_GROUPS.forEach(function (g) { all.push({ name: g.leader, group: g.name, role: 'leader' }); g.members.forEach(function (n) { all.push({ name: n, group: g.name, role: 'member' }); }); });
        show(all.filter(function (x) { return x.name.replace(/\s/g, '').indexOf(FIND.q.replace(/\s/g, '')) >= 0; }).slice(0, 20));
      }, 300);
    };
  }

  function route() {
    var r = parse(), p = r.parts, html = '', tab = 0, after = null;
    $('#app').classList.remove('no-tabs');
    var member = S.me && S.me.approved;
    switch (member ? (p[0] || 'home') : 'gate') {
      case 'gate': html = gate(); tab = -1; after = bindGate; break;
      case 'home': html = home(); tab = 0; after = bindHome; break;
      case 'sermons': html = sermons(r.q); tab = 1; after = bindSermons; break;
      case 'news': tab = 2; html = p[1] != null ? newsDetail(Number(p[1])) : news(r.q); break;
      case 'notices': tab = 2; html = noticePage(p[1]); break;   // 공지 글 · 지난 공지 (2026-12-26)
      case 'serve': tab = 3; html = servePage(p[1]); break;   // 섬김 알림 화면 (2026-12-26)
      case 'board': tab = 2; html = boardDetail(p[1]); if (BOARD) { S.boardRead = S.boardRead || {}; S.boardRead[p[1]] = 1; save(); } break;
      case 'talk': tab = 3; html = talk(p[1], r.q); after = function () { bindGate(); bindTalk(); }; break;
      case 'write': tab = -1; html = write(r.q); after = bindWrite; break;
      case 'lesson': tab = 3; html = lesson(decodeURIComponent(p[1] || ''), r.q); after = bindLesson; break;   // 소모임 교육 영상
      case 'album': tab = -1; html = albumPage(p[1], r.q); after = bindAlbum; break;   // 글 사진 모두 보기 (2027-01-01)
      case 'post': tab = -1; html = post(p[1]); after = function () { bindPost(p[1]); }; break;
      case 'more': tab = 4; html = more(); after = bindMore; break;
      case 'about': tab = 4; html = about(); break;
      case 'worship': tab = 4; html = worship(); break;
      case 'mission': tab = 4; html = mission(); break;
      case 'visit': tab = 4; html = visit(); break;
      case 'newcomer': tab = 4; html = newcomer(); after = bindNewcomer; break;
      case 'pin': tab = -1; html = pinPage(); after = bindPin; break;   // 비밀번호 바꾸기 (2026-11-29)
      case 'live': tab = 1; html = livePage(); after = bindLive; break;   // 예배 생방송 (2026-12-22)
      case 'find': tab = -1; html = findPage(); after = bindFind; break;   // 교인 찾기 (2026-12-21)
      case 'alerts': tab = -1; html = alerts(); after = bindAlerts; break;
      case 'routine': tab = 0; html = routinePage(); break;   // 나의 신앙 기록 (2026-12-05)
      case 'admin': tab = 4; html = adminRoute(p[1]); after = bindAdminAll; break;
      default: location.hash = '#/'; return;
    }
    $('#view').innerHTML = html;
    if (!(CLOUD && !S.cloudReady) && window.hideSplash) window.hideSplash();   // 자료가 다 오면 로고 화면 닫기
    renderTabs(tab);
    if (member) setTimeout(function () { if (!CLOUD) serveRemind(); pushSubscribe(); }, 1500);   // 섬김 주간 알림은 시안만(실제는 서버가 토요일에 목장으로 보냄), 휴대폰 알림 구독 (2026-12-10)
    if (tab < 0) $('#app').classList.add('no-tabs');
    if (after) after();
    var path = p.join('/');
    if (path !== lastPath || TAB_TOP) window.scrollTo(0, 0);
    TAB_TOP = false;
    lastPath = path;
    if (member && S.firstRun) firstRun();
    else if (member && ASKOLD) askOldSheet();
  }
  window.addEventListener('hashchange', route);
  // 아래 탭(홈·말씀·소식·나눔·더보기)을 누르면 언제나 화면 맨 위부터 (나연 2026-12-05)
  var TAB_TOP = false;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('#tabs a'); if (!a) return;
    TAB_TOP = true;
    var h = a.getAttribute('href');
    if (h === location.hash || (h === '#/' && !location.hash)) { e.preventDefault(); TAB_TOP = false; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });

  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-reload]')) location.reload(); });

  // ---------- 새 버전 띠 (나연 2026-12-17): 앱을 켜 둔 채로도 새 버전이 나오면 알려 주고, 누르면 바꿈 ----------
  var MYVER = (document.querySelector('script[src*="app.js?v="]') || { src: '' }).src.split('v=')[1] || '', verAt = 0;
  function checkVersion() {
    if (!MYVER || document.hidden || $('.upd') || Date.now() - verAt < 5 * 60000) return;
    verAt = Date.now();
    fetch('index.html', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
      var m = h.match(/app\.js\?v=([\w.-]+)/);
      if (m && m[1] !== MYVER) showUpdate();
    }).catch(function () {});   // 인터넷이 없으면 다음에 다시
  }
  function showUpdate() {
    if ($('.upd')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'upd';
    b.innerHTML = '<span>✨ 새 버전이 나왔어요</span><b>눌러서 바꾸기</b>';
    b.onclick = function () {
      var writing = [].some.call(document.querySelectorAll('#view textarea'), function (x) { return x.id !== 'sNote' && x.value.trim() && x.value !== x.defaultValue; });
      if (writing) { toast('쓰던 글을 먼저 올린 뒤 눌러 주세요. 바꾸면 쓰던 글이 사라져요.'); return; }
      b.disabled = true; b.innerHTML = '<span>바꾸는 중이에요…</span>';
      var go = function () { location.reload(); };
      fetch(location.pathname, { cache: 'reload' }).then(go, go);   // 휴대폰에 남은 옛 첫 화면을 새것으로 바꾼 뒤 다시 열기
    };
    document.body.append(b);
  }
  setTimeout(checkVersion, 8000); setInterval(checkVersion, 10 * 60000);
  document.addEventListener('visibilitychange', checkVersion);

  applyBig();
  if (CLOUD) {
    // 서버에서 새 내용이 오면 다시 그림. 글을 쓰는 중이면 입력이 날아가지 않게 손을 뗄 때까지 기다림
    var waiting = false;
    var typing = function () { var a = document.activeElement; return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $('#view').contains(a) && (a.value || '').length > 0; };
    var redraw = function () {
      if (parse().parts[0] === 'live' && $('#lvFrame')) return;   // 생방송을 보는 중에는 다시 그리지 않음(영상이 끊김)
      if (parse().parts[0] === 'write' && $('.wr')) return;   // 글쓰기 중에는 다시 그리지 않음: 앨범을 열었다 오면 쓰던 글과 고른 사진이 사라졌음 (2027-01-01)
      if (typing()) { if (!waiting) { waiting = true; document.addEventListener('focusout', function f() { document.removeEventListener('focusout', f); waiting = false; setTimeout(redraw, 0); }); } return; }
      route();
    };
    YG.onApproved = function (m) { location.hash = '#/'; setTimeout(function () { showPush({ title: '예그린교회 앱이 열렸어요', body: m.name + '님, 승인되었어요. 환영합니다!', url: '#/' }); }, 300); };
    YG.onError = function (where) { if (where === 'member') toast('서버와 연결이 끊겼어요. 잠시 뒤 다시 열어 주세요.'); };
    YG.onUser = useAccount;
    YG.start(S, redraw, function (n) { showPush({ title: n.title, body: n.body, url: noticeUrl({ id: n.id, kind: n.kind, url: YG.appUrl(n.url) }) }); });
  }
  route();
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js');
})();
