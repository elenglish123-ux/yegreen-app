// 예그린교회 PC 관리자 화면 (시안, 2026-11-18)
// 앱(app.js)과 같은 저장 공간(yegreen-app-v1)을 써서, 여기서 바꾸면 같은 기기의 앱에도 바로 보임.
// 서버를 붙이면 load/save만 서버로 바꾸면 됨.
(function () {
  var KEY = 'yegreen-app-v1';
  var DATA_ROOT = 'https://elenglish123-ux.github.io/yegreen-site/';
  var BULLETINS = window.BULLETINS || [];
  var MEDIA = (window.MEDIA && window.MEDIA.lists) || {};
  var ROLES = { pastor: '담임목사', admin: '관리자' };   // 목자는 컴퓨터 관리자에서 뺌 (나연 2026-12-06)
  var ROLE_ALL = { pastor: '담임목사', admin: '관리자', leader: '목자', member: '성도' };
  var CATS = { grace: '설교 은혜', thanks: '감사', pray: '기도제목', group: '목장 이야기' };
  var MISSIONS = ['인도', '필리핀', '파푸아뉴기니', '일본', '북한', '오픈도어선교회'];
  var COLORS = ['#7ab648', '#2b86c5', '#c9a45c', '#d9776a', '#8a6fc4', '#3f9e8f'];
  // 메뉴와 권한(안) — 앱의 ADMIN_MENUS와 같은 표
  var MENUS = [
    ['', '🏠', '한눈에 보기', ['pastor', 'admin', 'leader'], '운영'],
    ['members', '👤', '가입 승인', ['pastor', 'admin'], '교인'],
    ['people', '👥', '교인 · 권한', ['pastor', 'admin'], '교인'],   // 간사님도 (나연 2026-12-19)
    ['groups', '🏡', '목장 관리', ['pastor', 'admin'], '교인'],
    ['send', '📣', '알림 보내기', ['pastor', 'admin', 'leader'], '소식'],
    ['jubo', '📰', '주보 · 광고', ['pastor', 'admin'], '소식'],
    ['mission', '🌏', '선교 소식', ['pastor', 'admin'], '소식'],
    ['videomake', '🎞', '설교 영상 만들기', ['pastor', 'admin'], '소식'],
    ['reports', '🚩', '나눔 관리', ['pastor', 'admin'], '나눔'],
    ['reading', '📖', '성경읽기 현황', ['pastor', 'admin', 'leader'], '나눔'],
  ];

  var S;
  // ---------- 서버 모드 (2026-11-25) ----------
  // server-config.js 에 주소가 있거나 ?mock=1 이면 앱과 같은 서버(cloud.js)를 쓴다. 휴대폰 번호 + 숫자 4자리(예전 계정은 6자리)로 로그인,
  // 담임목사·관리자·목자만 들어올 수 있고, 메뉴는 서버에 저장된 실제 역할을 따른다. 아니면 예전 시안(이 기기 저장)으로 돈다.
  var CLOUD = !!(window.YG && window.YG.on);
  function cloudInit() {
    S = { posts: [], notifs: [], sent: [], pending: [], groups: [], people: [], missionNews: [], reads: {}, juboOpen: true, adminRole: 'member', cloudReady: false };
    YG.onError = function (where) { if (/members|notices|posts/.test(where)) toast('서버에서 자료를 받지 못했어요 (' + where + ')'); };
    YG.start(S, function () { route(); }, null);
  }
  // 서버에 쓰고, 끝나면 알림 · 실패하면 이유
  function put(job, ok) {
    return Promise.resolve(job).then(function () { if (ok) toast(ok); }, function (e) { console.warn(e); toast(/permission-denied|too-big|bad-/.test(String(e && e.message)) ? '저장하지 못했어요. 권한이나 적은 내용을 확인해 주세요.' : '저장하지 못했어요. 인터넷 연결을 확인해 주세요.'); });
  }
  function load() {
    if (CLOUD) return;
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (!S) S = { posts: [], notifs: [], diary: {}, sent: [], alerts: {}, firstRun: true };
    if (!S.posts) S.posts = [];
    if (!S.notifs) S.notifs = [];
    if (!S.sent) S.sent = [];
    if (!S.pending) S.pending = [
      { id: 'a1', name: '예시 신청자 1', group: '', at: '11월 17일', memo: '11월 첫 주부터 출석 · 김○○ 집사 소개' },
      { id: 'a2', name: '예시 신청자 2', group: '소망목장', at: '11월 16일', memo: '청년부' },
    ];
    if (!S.groups || S.groupSeedV !== 2) {   // 예시 목장 10개 (앱 app.js DEMO_GROUPS와 같은 이름·목자)
      var DG = [['기쁨목장', '김은혜', 8, '박하늘'], ['소망목장', '박한결', 7, '서지안'], ['사랑목장', '이다정', 9, '홍새벽'], ['은혜목장', '최선한', 6, '안요셉'], ['믿음목장', '정바울', 8, '고은찬'],
        ['감사목장', '윤미소', 7, '우채원'], ['평강목장', '한지혜', 10, '길도현'], ['온유목장', '오정민', 5, '채온새'], ['빛과소금목장', '서빛나', 6, '감주원'], ['청년목장', '강하준', 12, '류민준']];
      S.groups = DG.map(function (g) { return { name: g[0], leader: g[1], count: g[2] }; });
      S.people = [{ name: '고용진', role: 'pastor', group: '' }, { name: '교역자', role: 'admin', group: '' }]
        .concat(DG.map(function (g) { return { name: g[1], role: 'leader', group: g[0] }; }))
        .concat(DG.map(function (g) { return { name: g[3], role: 'member', group: g[0] }; }));
      S.groupSeedV = 2;
    }
    if (!S.missionNews) S.missionNews = [];
    if (!S.adminRole) S.adminRole = 'admin';
    if (S.juboOpen == null) S.juboOpen = true;
  }

  function save() { if (CLOUD) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  if (CLOUD) S = { posts: [], notifs: [], sent: [], pending: [], groups: [], people: [], missionNews: [], reads: {}, juboOpen: true, adminRole: 'member' };
  else load();
  // 앱을 다른 탭에서 쓰면 바로 다시 읽기 (시안 모드)
  window.addEventListener('storage', function (e) { if (!CLOUD && e.key === KEY) { load(); route(); } });

  // ---------- 도구 ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s) { return document.querySelector(s); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function md(s) { var p = s.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일'; }
  var WEEK = '일월화수목금토';
  function av(name) { var h = 0; for (var i = 0; i < name.length; i++) h += name.charCodeAt(i); return '<span class="av" style="background:' + COLORS[h % COLORS.length] + '">' + esc(name.replace(/^예시\s*/, '').charAt(0)) + '</span>'; }
  function toast(t) { var o = $('.toast'); if (o) o.remove(); var d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(function () { d.remove(); }, 2600); }
  function readCount(k) { return CLOUD ? (S.reads && S.reads[k] || 0) : seedCount(k) + (S.readDone && S.readDone[k] ? 1 : 0); }
  function seedCount(k) { var n = Math.floor(new Date(k + 'T00:00:00') / 864e5); return 24 + (n * 7919) % 13 - (new Date(k + 'T00:00:00').getDay() === 0 ? 6 : 0); }
  function now() { var d = new Date(); return md(dayKey(d)) + ' ' + (d.getHours() < 12 ? '오전 ' : '오후 ') + ((d.getHours() + 11) % 12 + 1) + ':' + pad(d.getMinutes()); }
  function hidden() { return S.posts.filter(function (p) { return p.hidden; }); }
  function can(k) { var m = MENUS.filter(function (x) { return x[0] === k; })[0]; return m && m[3].indexOf(S.adminRole) >= 0; }
  // 같은 기기의 앱 알림함에 넣기 (실제로는 서버가 성도 휴대폰으로 보냄)
  function deliver(msg, to) {
    if (CLOUD) return YG.notice(msg, to || 'all');   // 서버 모드: 알림함 문서로 (성도 앱이 받아 보여 줌)
    S.notifs.unshift({ id: 'n' + Date.now(), kind: msg.kind, title: msg.title, body: msg.body, url: msg.url, at: '방금', read: false });
  }

  // ---------- 화면 ----------
  // 📱 앱 사용 현황 (나연 2026-12-19): 숫자만. 누가 열었는지는 서버도 화면도 보여 주지 않음
  var usageAt = 0;
  // 👀 공지 확인 (2026-12-31): 목사님·간사님만. 이름은 눌러야 보임
  var ckAt = 0, ckList = null, ckOpen = {};
  document.addEventListener('toggle', function (e) { var id = e.target.dataset && e.target.dataset.ck; if (id) ckOpen[id] = e.target.open; }, true);
  function noticeCard() {
    if (!CLOUD || !YG.noticeStats || !S.me || (S.me.role !== 'pastor' && S.me.role !== 'admin')) return '';
    if (Date.now() - ckAt > 60000) { ckAt = Date.now(); YG.noticeStats(function (l) { if (l) ckList = l; var c = document.getElementById('ckCard'); if (c) c.outerHTML = noticeCard(); }); }
    return '<div class="card" id="ckCard" style="margin-top:16px"><h2>👀 공지 확인<span style="margin-left:auto;font-size:13px;font-weight:400;color:var(--muted)">🔒 목사님·간사님만</span></h2>' +
      (!ckList ? '<p style="color:var(--muted)">불러오는 중…</p>' : !ckList.length ? '<p class="empty">다음에 보내는 공지부터 몇 분이 확인했는지 나와요.</p>' : ckList.map(function (x) {
        var t = new Date(x.ts), lf = x.left || [];
        return '<div style="border-top:1px solid #ece7dc;padding:12px 0"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span style="color:var(--muted)">' + (t.getMonth() + 1) + '월 ' + t.getDate() + '일</span><b style="flex:1;min-width:160px">' + esc(x.title) + '</b><b>' + x.seen + '명 / ' + x.total + '명 확인</b><i style="display:block;width:160px;height:10px;border-radius:5px;background:#dcebe2;overflow:hidden"><i style="display:block;height:100%;background:var(--green,#2f6b4f);width:' + (x.total ? Math.round(x.seen / x.total * 100) : 0) + '%"></i></i></div>' +
          (lf.length ? '<details data-ck="' + esc(x.id) + '"' + (ckOpen[x.id] ? ' open' : '') + ' style="margin-top:8px"><summary style="cursor:pointer;color:var(--green,#2f6b4f);font-weight:700">아직 확인 안 된 분 ' + lf.length + '명 보기</summary>' + YG.leftByGroup(lf).map(function (g) { return '<p style="margin:8px 0 0"><b>' + esc(g.g) + '</b> <span style="color:var(--muted)">' + g.n.length + '명</span> · ' + g.n.map(esc).join(', ') + '</p>'; }).join('') + '</details>' : '') + '</div>';
      }).join('') + '<p style="color:var(--muted);font-size:13px;margin:10px 0 0">알림이나 단톡방에서 이미 보신 분도 있어요. 못 본 것과 다를 수 있으니 참고만 해 주세요. 기록은 한 달 뒤에 지워져요.</p>') + '</div>';
  }
  function usageCard() {
    if (!CLOUD || !YG.usage) return '';
    if (Date.now() - usageAt > 60000) { usageAt = Date.now(); if (YG.picUsage) YG.picUsage(function (x) { S.picUse = x; if (!location.hash.replace(/^#\/?/, '')) route(); }); YG.usage(function (u) { S.usage = u || S.usage; if (!location.hash.replace(/^#\/?/, '')) route(); }); }
    var u = S.usage;
    if (!u || u.members == null) return '<div class="card" style="margin-top:16px"><h2>📱 앱 사용 현황</h2><p style="color:var(--muted)">불러오는 중…</p></div>';
    var pct = function (n) { return u.members ? Math.round(n / u.members * 100) + '%' : '—'; };
    var days = u.days || [], max = Math.max.apply(null, days.map(function (d) { return d.n; }).concat([1])), W = ['일', '월', '화', '수', '목', '금', '토'];
    var bars = days.map(function (d, i) {
      var dt = new Date(d.d + 'T00:00:00'), last = i === days.length - 1;
      return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px"><b style="font-size:13px">' + d.n + '</b><i style="display:block;width:70%;max-width:34px;height:' + Math.max(4, Math.round(d.n / max * 70)) + 'px;border-radius:6px 6px 2px 2px;background:' + (last ? 'var(--green,#2f6b4f)' : '#cfe3d6') + '"></i><span style="font-size:12px;color:var(--muted)">' + (last ? '오늘' : (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + W[dt.getDay()]) + '</span></div>';
    }).join('');
    return '<div class="card" style="margin-top:16px"><h2>📱 앱 사용 현황<span style="margin-left:auto;font-size:13px;font-weight:400;color:var(--muted)">1분마다 새로 세요</span></h2>' +
      '<div class="grid g4">' +
        '<div class="stat"><div class="k">가입한 교인</div><div class="v">' + u.members + '명</div><div class="s">승인 기다리는 분 ' + u.pending + '명</div></div>' +
        '<div class="stat"><div class="k">휴대폰 알림 켠 교인</div><div class="v">' + u.push + '명</div><div class="s">가입 교인의 ' + pct(u.push) + '</div></div>' +
        '<div class="stat"><div class="k">최근 7일 앱을 연 교인</div><div class="v">' + u.week + '명</div><div class="s">가입 교인의 ' + pct(u.week) + '</div></div>' +
        '<div class="stat"><div class="k">최근 7일 새 나눔 글</div><div class="v">' + u.posts7 + '개</div><div class="s">은혜·기도·목장 글 모두</div></div>' +
      '</div>' +
      '<div style="margin-top:14px;font-size:14px;font-weight:600">날짜별 앱을 연 교인 수</div><div style="display:flex;align-items:flex-end;gap:6px;height:118px;margin-top:6px">' + bars + '</div>' +
      (S.picUse ? '<p style="margin:12px 0 0;font-size:14px"><b>📷 나눔 사진 보관함</b> ' + S.picUse.n + '장 · ' + S.picUse.mb + 'MB / 1,000MB' + (S.picUse.mb >= 700 ? ' <b style="color:#c0392b">⚠️ 얼마 남지 않았어요</b>' : '') + '</p>' : '') +
      '<p style="color:var(--muted);font-size:13px;margin:10px 0 0">🔒 앱을 연 날짜는 숫자를 세는 데만 쓰고, 누가 열었는지는 보여 주지 않아요. 기록은 60일 뒤에 지워져요. 「앱을 연 교인」은 이 기능이 올라간 날부터 세기 시작해요.</p></div>';
  }
  function dashboard() {
    var b = BULLETINS[0], t = dayKey(new Date());
    var feed = [].concat(
      S.pending.map(function (a) { return ['👤', a.name + '님이 가입을 신청했어요', a.at]; }),
      hidden().map(function (p) { return ['🚩', '신고된 글: ' + p.text.slice(0, 26) + '…', p.at]; }),
      S.sent.slice(0, 3).map(function (s) { return ['📣', '알림 보냄: ' + s.title, s.at]; }),
      S.missionNews.slice(0, 2).map(function (n) { return ['🌏', n.country + ' 소식을 올렸어요', n.at]; })
    );
    return '<div class="grid g4">' +
        '<a class="card stat' + (S.pending.length ? ' alert' : '') + '" href="#/members"><div class="k">가입 승인 대기</div><div class="v">' + S.pending.length + '</div><div class="s">눌러서 승인하기</div></a>' +
        '<a class="card stat' + (hidden().length ? ' alert' : '') + '" href="#/reports"><div class="k">신고된 글</div><div class="v">' + hidden().length + '</div><div class="s">확인 후 숨김 풀기·지우기</div></a>' +
        '<a class="card stat" href="#/reading"><div class="k">오늘 성경읽기</div><div class="v">' + readCount(t) + '명</div><div class="s">' + (CLOUD ? '「다 읽었어요」 누른 수' : '시안 숫자') + '</div></a>' +
        '<a class="card stat" href="#/people"><div class="k">등록 교인</div><div class="v">' + S.people.length + '</div><div class="s">목장 ' + S.groups.length + '개</div></a>' +
      '</div>' +
      usageCard() +
      '<div class="grid g2" style="margin-top:16px">' +
        '<div class="card"><h2>📋 할 일 · 최근 활동</h2><div class="feed">' + (feed.map(function (f) { return '<div><span>' + f[0] + '</span><span>' + esc(f[1]) + '</span><small>' + esc(f[2]) + '</small></div>'; }).join('') || '<p class="empty">새 소식이 없어요.</p>') + '</div></div>' +
        '<div class="grid">' +
          '<div class="card"><h2>📰 이번 주 주보<a class="more" href="#/jubo">관리</a></h2>' + (b ? '<b>' + md(b.date) + ' · ' + esc(b.title || '') + '</b><div style="color:var(--muted);font-size:14px">' + (S.juboOpen ? '앱에 공개 중' : '공개 안 함') + '</div>' : '<p style="color:var(--muted)">받은 주보가 없어요.</p>') + '</div>' +
          '<div class="card lock"><b>🔒 관리자도 볼 수 없는 것</b><p>「나만 보기」 기도와 감사 기도는 성도 휴대폰 안에만 있어요.</p></div>' +
        '</div>' +
      '</div>';
  }

  function members() {
    var groups = [''].concat(S.groups.map(function (g) { return g.name; }));
    return '<div class="card"><h2>가입 신청 ' + S.pending.length + '건' + (S.pending.length > 1 ? '<button class="btn sm" data-okall style="margin-left:auto">✅ ' + S.pending.length + '명 모두 승인</button>' : '') + '</h2>' + (S.pending.length > 1 ? '<p style="color:var(--muted);font-size:13.5px;margin:0 0 8px">모르는 이름이 있으면 먼저 「교인 아님」으로 빼고 눌러 주세요. 누르면 이름을 한 번 더 보여 드려요.</p>' : '') + (S.pending.length ? '<table><tr><th>이름</th><th>신청일</th><th>' + (CLOUD ? '가입 번호' : '') + '</th><th>메모</th><th>목장 배정</th><th></th></tr>' + S.pending.map(function (a) {
        return '<tr><td>' + av(a.name) + '<b>' + esc(a.name) + '</b></td><td>' + esc(a.at) + '</td><td>' + esc(a.phone || '') + '</td><td style="color:var(--muted)">' + esc(a.memo) + '</td>' +
          '<td><select class="inline" data-pg="' + a.id + '">' + groups.map(function (g) { return '<option value="' + esc(g) + '"' + (g === a.group ? ' selected' : '') + '>' + (g || '나중에 정하기') + '</option>'; }).join('') + '</select>' + (a.hinted === 'name' ? '<div style="font-size:12px;color:#b26b00">📋 이름으로 찾은 목장 · 확인해 주세요</div>' : a.hinted ? '<div style="font-size:12px;color:var(--green-d,#2f6b4f)">📋 교회 명단의 목장' + (a.lead ? ' · <b>👑 목자</b> (승인하면 목자 권한이 자동으로 생겨요)' : '') + '</div>' : '') + '</td>' +
          '<td><div class="actions"><button class="btn ghost sm" data-deny="' + a.id + '">교인 아님</button><button class="btn sm" data-ok="' + a.id + '">승인</button></div></td></tr>';
      }).join('') + '</table>' : '<p class="empty">기다리는 가입 신청이 없어요.</p>') + '</div>' +
      (S.pending.length ? '<p style="color:#7a5b1e;background:#fbf6ea;border-radius:10px;padding:8px 12px;font-size:13.5px;margin-top:10px">👶 만 14세 미만 어린이·학생은 부모님께 허락을 받은 뒤 승인해 주세요. 허락을 못 받으면 「교인 아님」으로 빼 주세요.</p>' : '') +
      '<p style="color:var(--muted);font-size:13.5px;margin-top:10px">승인하면 신청한 분 휴대폰에 「앱이 열렸어요」 알림이 가요. 승인 담당: 교역자(목사님 결정).</p>';
  }

  function people() {
    return '<div class="card"><h2>교인 ' + S.people.length + '명<span style="margin-left:auto;width:220px"><input id="pq" placeholder="이름으로 찾기"></span></h2><table><tr><th>이름</th><th>' + (CLOUD ? '가입 번호' : '') + '</th><th>목장</th><th>큐티 모임</th><th>권한</th><th></th></tr>' +
      S.people.map(function (x, i) {
        return '<tr data-pname="' + esc(x.name) + '"><td>' + av(x.name) + '<b>' + esc(x.name) + '</b></td><td style="color:var(--muted)">' + esc(x.phone || '') + '</td><td>' + esc(x.group || '—') + '</td><td><label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" data-pqt="' + i + '"' + (x.qt ? ' checked' : '') + '>📖</label></td><td><select class="inline" data-prole="' + i + '"' + (x.role === 'pastor' || S.adminRole !== 'pastor' ? ' disabled' : '') + '>' +
          Object.keys(ROLE_ALL).map(function (k) { return '<option value="' + k + '"' + (k === x.role ? ' selected' : '') + '>' + ROLE_ALL[k] + '</option>'; }).join('') + '</select></td><td>' + (CLOUD && (S.adminRole === 'pastor' || x.role === 'member' || x.role === 'leader' || x.id === YG.myUid()) ? '<button class="btn ghost sm" data-pname2="' + i + '" title="이름 바꾸기">✏️ 이름</button> ' : '') + (CLOUD && (S.adminRole === 'pastor' || x.role === 'member' || x.role === 'leader') ? '<button class="btn ghost sm" data-ppin="' + i + '" title="비밀번호 다시 정하기">🔑 비밀번호</button>' : '') + '</td></tr>';
      }).join('') + '</table></div>' + (CLOUD ? '<p style="color:var(--muted);font-size:13.5px;margin-top:10px">✏️ 이름: 잘못 적은 이름을 고쳐요. 목자 표시와 기도방 명단도 함께 바뀌고, 이미 쓴 글의 이름은 그대로예요.<br>🔑 비밀번호: 잊었거나 여러 번 틀려 막힌 분의 비밀번호를 새로 정해 드려요(막힌 것도 풀려요). 가입 번호는 그분이 가입할 때 쓴 번호예요. 번호를 잘못 쓰신 분은 이 번호로 로그인하시면 돼요.' + (S.adminRole !== 'pastor' ? ' 권한 바꾸기와 목사님·관리자 비밀번호는 목사님만 할 수 있어요.' : '') + '</p>' : '') +
      (CLOUD ? '' : '<p style="color:var(--muted);font-size:13.5px;margin-top:10px">연락처·생일 같은 개인정보를 둘지는 2차 미팅에서 정해요. 지금은 이름·목장·권한만 보여요.</p>');
  }

  function groups() {
    var leaders = [''].concat(S.people.filter(function (x) { return x.role === 'leader'; }).map(function (x) { return x.name; }));
    return '<div class="grid g2"><div class="card"><h2>목장 ' + S.groups.length + '개</h2><table><tr><th>목장</th><th>목자</th><th>식구</th></tr>' +
        S.groups.map(function (g, i) {
          return '<tr><td><b>🏡 ' + esc(g.name) + '</b></td><td><select class="inline" data-leader="' + i + '">' + leaders.map(function (l) { return '<option value="' + esc(l) + '"' + (l === g.leader ? ' selected' : '') + '>' + (l || '아직 없음') + '</option>'; }).join('') + '</select></td><td>' + g.count + '명</td></tr>';
        }).join('') + '</table></div>' +
      '<div class="card"><h2>새 목장 만들기</h2><form class="form" id="gForm"><label class="f">목장 이름<input name="g" required maxlength="12" placeholder="예: 은혜목장"></label><button class="btn">만들기</button></form>' +
        '<p style="color:var(--muted);font-size:13.5px;margin-top:12px">목자는 목장방에 모임 공지를 올리고, 우리 목장 식구에게만 알림을 보낼 수 있어요(안).</p></div></div>';
  }

  var TEMPLATES = [
    ['공지', 'notice', '교회 공지', '새 공지가 올라왔어요. 확인해 주세요.', '#/news'],
    ['교우 동정', 'notice', '교우 동정 소식', '성도님들의 기쁜 일과 아픈 일을 함께 나눠요. 기도로 함께해 주세요.', '#/news?tab=family'],   // 추수감사 대신 (나연 2026-12-05)
    ['새 설교', 'sermon', '이번 주 말씀이 올라왔어요', '지난 주일 설교를 다시 들어 보세요.', '#/sermons'],
    ['예배 변경', 'notice', '예배 시간 변경 안내', '변경된 시간을 확인해 주세요.', '#/worship'],
    ['긴급', 'notice', '[긴급] 교회 안내', '내용을 확인해 주세요.', '#/news'],
  ];
  function send() {
    var leader = S.adminRole === 'leader';
    return '<div class="grid g2"><div class="card"><h2>알림 보내기</h2>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px" id="tpl">' + TEMPLATES.map(function (t, i) { return '<button class="btn ghost sm" data-i="' + i + '">' + t[0] + '</button>'; }).join('') + '</div>' +
        '<form class="form" id="sendForm">' +
          '<label class="f">제목 (30자)<input name="title" maxlength="30" required></label>' +
          '<label class="f">내용 (500자)<textarea name="body" rows="8" maxlength="500" required></textarea></label>' +
          '<div class="row"><label class="f">받는 사람<select name="to">' + (leader ? '<option>우리 목장</option>' : '<option>전체 교인</option>' + S.groups.map(function (g) { return '<option>' + esc(g.name) + '</option>'; }).join('')) + '</select></label>' +
          '<label class="f">누르면 열 화면<select name="url"><option value="#/news">교회 소식</option><option value="#/sermons">말씀</option><option value="#/worship">예배 안내</option><option value="#/talk">나눔</option><option value="#/news?tab=family">교우 동정</option><option value="#/news?tab=mission">선교 소식</option></select></label>' +
          '<label class="f">보낼 때<select name="when"><option value="now">지금 바로</option><option value="later">예약 (시안)</option></select></label></div>' +
          '<button class="btn" style="justify-self:start">보내기</button></form></div>' +
      '<div class="grid" style="align-content:start"><div class="card"><h2>휴대폰에 이렇게 보여요</h2><div class="phone"><div class="push"><img src="icon-192.png" alt=""><div><b id="pt">제목</b><p id="pb" style="display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden">내용</p></div></div></div></div>' +
        '<div class="card"><h2>보낸 기록</h2>' + (S.sent.length ? '<table>' + S.sent.slice(0, 8).map(function (s) { return '<tr><td><b>' + esc(s.title) + '</b><div style="color:var(--muted);font-size:13px">' + esc(s.body) + '</div></td><td style="white-space:nowrap;color:var(--muted);font-size:13px">' + esc(s.to) + '<br>' + esc(s.at) + '</td></tr>'; }).join('') + '</table>' : '<p class="empty">아직 보낸 알림이 없어요.</p>') + '</div></div></div>' + noticeCard() +
      (leader ? '' : '<p class="note" style="margin-top:14px">긴급 알림을 목사님만 보낼지, 교역자도 보낼지는 2차 미팅에서 정해요.</p>');
  }

  function jubo() {
    var b = BULLETINS[0];
    return '<div class="grid g2"><div class="card"><h2>' + (b ? md(b.date) + ' 주보' : '주보') + '</h2>' + (b ? '<div style="color:var(--muted);margin:-6px 0 12px">' + [b.title, b.verseRef].filter(Boolean).map(esc).join(' · ') + '</div><div class="jubo">' + b.images.map(function (src) { return '<a href="' + esc(DATA_ROOT + src) + '" target="_blank" rel="noopener"><img src="' + esc(DATA_ROOT + src) + '" alt=""></a>'; }).join('') + '</div>' : '<p class="empty">아직 받은 주보가 없어요.</p>') + '</div>' +
      '<div class="grid" style="align-content:start"><div class="card"><h2>공개</h2><p style="margin-bottom:12px">앱에 공개: <b>' + (S.juboOpen ? '공개 중' : '공개 안 함') + '</b></p><div style="display:flex;gap:8px"><button class="btn ghost sm" data-jubo>' + (S.juboOpen ? '공개 멈추기' : '공개하기') + '</button><button class="btn sm" data-jubo-push>성도에게 알림 보내기</button></div></div>' +
        '<div class="card"><h2>주보는 어떻게 들어오나요?</h2><ol style="margin-left:18px;color:var(--muted);font-size:14px"><li>주보 만들기 프로그램에서 작성</li><li>「홈페이지로 보내기」를 누르면 앱으로 들어옴</li><li>여기서 확인하고 공개·알림</li></ol><a class="btn ghost sm" style="margin-top:12px" href="https://elenglish123-ux.github.io/yegreen-site/jubo/" target="_blank" rel="noopener">주보 만들기 열기</a></div>' +
        (BULLETINS.length > 1 ? '<div class="card"><h2>지난 주보</h2>' + BULLETINS.slice(1, 6).map(function (x) { return '<div style="padding:4px 0">' + md(x.date) + ' · ' + esc(x.title || '') + '</div>'; }).join('') + '</div>' : '') + '</div></div>';
  }

  function mission() {
    return '<div class="grid g2"><div class="card"><h2>선교지 소식 올리기</h2><form class="form" id="mnForm">' +
        '<div class="row"><label class="f">나라<select name="country">' + MISSIONS.map(function (m) { return '<option>' + m + '</option>'; }).join('') + '</select></label><label class="f">종류<select name="kind"><option value="news">📮 소식</option><option value="pray">🙏 기도제목</option></select></label></div>' +
        '<label class="f">내용<textarea name="text" rows="5" maxlength="500" required placeholder="선교사님께 받은 소식이나 기도제목"></textarea></label>' +
        '<p class="note">⚠ 안전을 위해 선교사님 이름, 사진, 사는 도시는 적지 마세요. 앱(등록 교인)에만 보여요.</p>' +
        '<button class="btn" style="justify-self:start">올리기</button></form></div>' +
      '<div class="card"><h2>올린 소식 ' + S.missionNews.length + '</h2>' + (S.missionNews.length ? '<table>' + S.missionNews.map(function (n, i) { return '<tr><td><span class="tag' + (n.kind === 'pray' ? ' gold' : '') + '">' + esc(n.country) + '</span><div style="margin-top:4px">' + esc(n.text) + '</div><div style="color:var(--muted);font-size:12.5px">' + esc(n.at) + '</div></td><td style="width:70px"><button class="btn ghost sm" data-mdel="' + i + '">지우기</button></td></tr>'; }).join('') + '</table>' : '<p class="empty">아직 올린 소식이 없어요.</p>') + '</div></div>';
  }

  function reports() {
    var hs = hidden();
    return '<div class="card"><h2>신고된 글 ' + hs.length + '</h2>' + (hs.length ? '<table><tr><th>쓴 사람</th><th>종류</th><th>내용</th><th></th></tr>' + hs.map(function (p) {
        return '<tr><td>' + av(p.author) + esc(p.author) + '</td><td><span class="tag">' + (CATS[p.cat] || '') + '</span></td><td>' + esc(p.text) + (p.pics ? ' 📷 사진 ' + p.pics + '장' : '') + '</td><td><div class="actions"><button class="btn ghost sm" data-restore="' + p.id + '">다시 보이기</button><button class="btn red sm" data-remove="' + p.id + '">지우기</button></div></td></tr>';
      }).join('') + '</table>' : '<p class="empty">🕊 신고된 글이 없어요. 성도가 「신고하기」를 누르면 글이 숨겨지고 여기에 모여요.</p>') + '</div>' +
      '<div class="card" style="margin-top:16px"><h2>나눔 원칙(안)</h2><ul style="margin-left:18px;color:var(--muted);font-size:14px"><li>다른 사람 이름·사정은 허락받고 쓰기</li><li>신고된 글은 관리자가 볼 때까지 숨김</li><li>「목사님께만」 글은 담임목사님만 봄 — 관리자 화면에도 나오지 않음</li></ul></div>';
  }

  function reading() {
    var days = [], max = 0;
    for (var i = 13; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var k = dayKey(d), n = readCount(k);
      days.push([(d.getMonth() + 1) + '/' + d.getDate() + ' ' + WEEK[d.getDay()], n, i === 0]); if (n > max) max = n;
    }
    var week = days.slice(7), avg = Math.round(week.reduce(function (a, x) { return a + x[1]; }, 0) / 7);
    var r = (MEDIA.reading || [])[0];
    return '<div class="grid g4" style="grid-template-columns:repeat(3,1fr)"><div class="card stat"><div class="k">오늘</div><div class="v">' + days[13][1] + '명</div></div><div class="card stat"><div class="k">이번 주 하루 평균</div><div class="v">' + avg + '명</div></div><div class="card stat"><div class="k">최근 통독 영상</div><div class="v" style="font-size:18px;margin-top:10px">' + (r ? esc(r.passage || r.title) : '—') + '</div></div></div>' +
      '<div class="card" style="margin-top:16px"><h2>최근 2주 함께 읽은 사람</h2><div class="bars">' + days.map(function (x) { return '<div><span>' + x[1] + '</span><i style="height:' + Math.round(x[1] / max * 100) + '%"' + (x[2] ? ' class="t"' : '') + '></i><small>' + x[0] + '</small></div>'; }).join('') + '</div>' +
        '<p style="color:var(--muted);font-size:13px;margin-top:10px">' + (CLOUD ? '앱에서 「다 읽었어요」를 누른 사람 수예요.' : '시안 숫자예요. 서버를 연결하면 실제 수가 나와요.') + ' 관리자 화면에도 이름은 보이지 않고 숫자만 보여요.</p></div>';
  }


  // ================= 설교 영상 만들기 (시안, 2026-11-18) =================
  // 실제로는 교회 PC 프로그램이 받아쓰기(설교 구간 찾기)·자르기·썸네일·유튜브 업로드를 하고, 이 화면은 확인·버튼 역할.
  var VM = null;
  function hms(sec) { sec = Math.max(0, Math.round(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), x = sec % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(x); }
  function toSec(t) { var a = String(t).trim().split(':').map(Number); if (a.some(isNaN)) return null; return a.reduce(function (s, v) { return s * 60 + v; }, 0); }
  function shortRef(p) { // "시편 150:1-6" → "시150:1-6"
    var m = String(p || '').match(/^(\S+)\s*(.*)$/); if (!m) return p || '';
    var map = { '시편': '시', '누가복음': '눅', '에스라': '스', '사도행전': '행', '요한복음': '요', '마태복음': '마', '마가복음': '막', '로마서': '롬', '창세기': '창', '이사야': '사' };
    return (map[m[1]] || m[1]) + m[2];
  }
  function vmInit() {
    var s0 = (MEDIA.sunday || [])[0] || { title: '설교 제목', passage: '시편 1:1-6', preacher: '고용진 목사', date: dayKey(new Date()), videoId: '' };
    VM = {
      step: 1, src: s0.videoId ? 'https://www.youtube.com/watch?v=' + s0.videoId : '', file: null, fileUrl: null, total: 4320,
      parts: [['예배 전 찬양', 0, 900], ['대표기도 · 성경봉독', 900, 1530], ['찬양대', 1530, 1930], ['설교', 1930, 3940], ['봉헌 · 광고', 3940, 4200], ['축도', 4200, 4320]],
      start: 1930, end: 3940, title: s0.title.replace(/,(?=\S)/g, ', '), passage: s0.passage, preacher: s0.preacher || '고용진 목사', date: s0.date,
      theme: 'blue', series: '', photo: null, when: 'now', at: '', list: '주일설교', vis: 'public',
    };
    vmText();
  }
  function vmText() {
    var d = VM.date.replace(/-/g, '.');
    VM.ytTitle = d + ' "' + VM.title + '" (' + shortRef(VM.passage) + ') ' + VM.preacher + ' | 예그린교회 주일설교';
    VM.desc = '📖 ' + VM.passage + '\n🎤 ' + VM.preacher + ' · 예그린교회 주일2부예배 설교\n\n' +
      '✨ 말씀 요약 (AI 초안 · 시안 예시)\n' +
      '1. 하나님께 드리는 찬양은 상황이 아니라 하나님이 어떤 분이신지에서 시작됩니다.\n' +
      '2. 감사는 받은 은혜를 기억하는 훈련입니다.\n' +
      '3. 이번 주, 호흡이 있는 동안 하루 한 번 감사를 고백해 보세요.\n\n' +
      '⏱ 목차\n0:00 설교 시작\n' + hms((VM.end - VM.start) * .35) + ' 본문 나눔\n' + hms((VM.end - VM.start) * .8) + ' 적용과 기도\n\n' +
      '⛪ 예그린교회 (기독교대한감리회)\n주일예배 1부 8:50 · 2부 10:50 | 인천 서구 연희동 683-4 3층\n홈페이지 https://elenglish123-ux.github.io/yegreen-site/\n\n#예그린교회 #주일설교 #' + VM.preacher.replace(/\s/g, '') + ' #' + VM.passage.split(' ')[0];
  }
  // 기존 예그린 설교 썸네일(유튜브) 4가지 스타일을 본뜸. 목사님 사진은 시안이라 기존 썸네일에서 잘라 씀(thumbs/).
  var TSTYLES = {
    blue: { name: '파란 시리즈', bg: '#416893', photo: 'thumbs/p_blue.jpg', align: 'left', color: '#fff', ref: '#fff', brand: 'right', series: true },
    light: { name: '밝은 회색', bg: '#e9e7e4', photo: 'thumbs/p_light.jpg', align: 'center', color: '#27337a', ref: '#27337a', brand: 'spread' },
    beige: { name: '베이지', bg: '#989787', photo: 'thumbs/p_beige.jpg', align: 'center', color: '#fff', ref: '#fff', brand: 'spread' },
    torn: { name: '찢어진 종이', bg: '#5d86b5', photo: 'thumbs/p_torn.jpg', align: 'left', color: '#fff', ref: '#fff', brand: 'right', torn: true },
  };
  function thumbHtml(big, key) {
    var t = TSTYLES[key || VM.theme];
    var title = esc(VM.title).replace(/, /g, ',<br>');
    var ref = esc(VM.passage) + ' | ' + esc(VM.preacher);
    return '<div class="vthumb st-' + (key || VM.theme) + (big ? ' big' : '') + '" style="background:' + t.bg + '">' +
      (t.torn ? '<div class="vt-torn"></div>' : '') +
      '<div class="vt-photo" style="background-image:url(' + (VM.photo || t.photo) + ')"></div>' +
      (t.brand === 'spread' ? '<div class="vt-brand spread" style="color:' + t.color + '">Y E G R I N &nbsp; C H U R C H</div>' : '<div class="vt-brand">YEGRIN 💧 CHURCH</div>') +
      (t.series && VM.series ? '<div class="vt-series">' + esc(VM.series) + '</div>' : '') +
      '<div class="vt-text ' + t.align + '"><div class="vt-title" style="color:' + t.color + '">' + title + '</div>' +
      '<div class="vt-ref" style="color:' + t.ref + '">' + ref + '</div></div></div>';
  }
  function videomake() {
    if (!VM) vmInit();
    var steps = ['영상 넣기', '설교 구간', '썸네일', '제목 · 더보기', '올리기'];
    var modeTabs = '<div class="vmode"><button data-vmode="sermon" class="' + (VM.mode !== 'shorts' ? 'on' : '') + '">🎬 설교 영상</button><button data-vmode="shorts" class="' + (VM.mode === 'shorts' ? 'on' : '') + '">📱 쇼츠</button></div>';
    if (VM.mode === 'shorts') return modeTabs + shortsView();
    var head = modeTabs + '<div class="vsteps">' + steps.map(function (n, i) { return '<button data-vstep="' + (i + 1) + '" class="' + (VM.step === i + 1 ? 'on' : VM.step > i + 1 ? 'done' : '') + '"><b>' + (VM.step > i + 1 ? '✓' : i + 1) + '</b>' + n + '</button>'; }).join('') + '</div>' +
      '<p class="note" style="margin-bottom:14px">시안이에요. 화면 흐름만 보여 드리고 실제로 자르거나 올리지는 않아요. 실제로는 교회 PC 프로그램이 이 화면의 버튼대로 처리해요.</p>';
    var body = '', len = VM.end - VM.start;
    if (VM.step === 1) {
      body = '<div class="grid g2e"><div class="card"><h2>① 예배 영상 넣기</h2>' +
        '<label class="f">유튜브에 올라간 예배 영상 주소<input id="vmSrc" value="' + esc(VM.src) + '" placeholder="https://www.youtube.com/watch?v=..."></label>' +
        '<p style="text-align:center;color:var(--muted);margin:10px 0">또는</p>' +
        '<label class="vdrop"><input type="file" id="vmFile" accept="video/*" hidden><b>🎬 영상 파일 고르기</b><span>' + (VM.file ? esc(VM.file) : '촬영한 예배 영상 (mp4)') + '</span></label>' +
        '<div style="margin-top:14px"><button class="btn" data-vnext>설교 구간 찾기 →</button></div></div>' +
        '<div class="card"><h2>이렇게 만들어져요</h2><ol class="vflow"><li><b>설교 구간 자동 찾기</b>음성을 글로 바꿔 「설교」 시작과 끝을 찾아요</li><li><b>설교만 자르기</b>찬양·광고를 빼고 설교만 새 영상으로</li><li><b>썸네일</b>교회 썸네일 틀에 제목·본문이 자동으로</li><li><b>제목 · 더보기</b>주보의 설교 제목·본문 + AI 요약·목차</li><li><b>유튜브에 올리기</b>교회 채널, 바로 공개 또는 예약 → 홈페이지·앱에 자동</li></ol></div></div>';
    } else if (VM.step === 2) {
      var bar = VM.parts.map(function (pt) { var w = (pt[2] - pt[1]) / VM.total * 100; return '<div class="vseg' + (pt[0] === '설교' ? ' sermon' : '') + '" style="width:' + w + '%" title="' + esc(pt[0]) + '"><span>' + esc(pt[0]) + '</span></div>'; }).join('');
      body = '<div class="card"><h2>② 설교 구간 <span class="tag">자동으로 찾았어요 · 시안 예시</span></h2>' +
        '<div class="vtl">' + bar + '<i class="vcut" style="left:' + (VM.start / VM.total * 100) + '%;width:' + (len / VM.total * 100) + '%"></i></div>' +
        '<div class="vtl-scale"><span>0:00</span><span>' + hms(VM.total / 2) + '</span><span>' + hms(VM.total) + '</span></div>' +
        (VM.fileUrl ? '<video id="vmVideo" src="' + VM.fileUrl + '" controls style="width:100%;max-height:300px;border-radius:12px;margin-top:12px;background:#000"></video>' : '') +
        '<div class="row" style="margin-top:14px"><label class="f">설교 시작<input id="vmStart" value="' + hms(VM.start) + '"></label><label class="f">설교 끝<input id="vmEnd" value="' + hms(VM.end) + '"></label><label class="f">길이<input disabled value="' + hms(len) + '"></label></div>' +
        '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn ghost sm" data-vpeek="start">▶ 시작 부분 보기</button><button class="btn ghost sm" data-vpeek="end">▶ 끝 부분 보기</button><span style="flex:1"></span><button class="btn ghost sm" data-vprev>← 이전</button><button class="btn sm" data-vnext>이 구간으로 자르기 →</button></div>' +
        '<p style="color:var(--muted);font-size:13px;margin-top:10px">찾는 방법: 「설교 말씀 전하겠습니다」·「기도하겠습니다」 같은 말과 목사님 목소리가 이어지는 구간을 찾아요. 틀리면 시간을 고쳐 주세요.</p></div>';
    } else if (VM.step === 3) {
      body = '<div class="card" style="margin-bottom:16px"><h2>③ 썸네일 고르기 <span class="tag">기존 예그린 썸네일 스타일</span></h2><div class="vpick">' +
          Object.keys(TSTYLES).map(function (k) { return '<button data-vtheme="' + k + '" class="' + (VM.theme === k ? 'on' : '') + '">' + thumbHtml(false, k) + '<b>' + (VM.theme === k ? '✓ ' : '') + TSTYLES[k].name + '</b></button>'; }).join('') + '</div></div>' +
        '<div class="grid g2"><div class="card"><h2>고른 썸네일</h2>' + thumbHtml(true) + '</div>' +
        '<div class="card"><h2>바꾸기</h2><div class="form">' +
          '<label class="f">설교 제목<input id="vmTitle" value="' + esc(VM.title) + '"></label>' +
          '<div class="row"><label class="f">본문<input id="vmPass" value="' + esc(VM.passage) + '"></label><label class="f">설교자<input id="vmPre" value="' + esc(VM.preacher) + '"></label></div>' +
          '<label class="f">시리즈 이름 (파란 시리즈 스타일에 보여요 · 선택)<input id="vmSeries" value="' + esc(VM.series || '') + '" placeholder="예: 10주 시리즈 주일 설교"></label>' +
          '<label class="vdrop" style="padding:12px"><input type="file" id="vmPhoto" accept="image/*" hidden><b>🙂 목사님 사진 바꾸기</b><span>시안은 기존 썸네일 사진 · 실제는 배경 없는 PNG 한 장</span></label>' +
          '<p style="color:var(--muted);font-size:13px">제목·본문은 주보와 유튜브 목록에서 자동으로 가져왔어요.</p>' +
          '<div style="display:flex;gap:8px"><button class="btn ghost sm" data-vprev>← 이전</button><button class="btn sm" data-vnext>다음 →</button></div></div></div></div>';
    } else if (VM.step === 4) {
      body = '<div class="grid g2"><div class="card"><h2>④ 제목 · 더보기(설명)</h2><div class="form">' +
          '<label class="f">유튜브 제목 <span style="font-weight:500">(' + VM.ytTitle.length + '/100자)</span><input id="vmYt" maxlength="100" value="' + esc(VM.ytTitle) + '"></label>' +
          '<label class="f">더보기 설명<textarea id="vmDesc" rows="16">' + esc(VM.desc) + '</textarea></label>' +
          '<div style="display:flex;gap:8px"><button class="btn ghost sm" data-vprev>← 이전</button><button class="btn ghost sm" data-vai>✨ AI로 요약 다시 쓰기</button><span style="flex:1"></span><button class="btn sm" data-vnext>다음 →</button></div></div></div>' +
        '<div class="card"><h2>유튜브에서 이렇게 보여요</h2><div class="ytprev">' + thumbHtml(false) + '<b>' + esc(VM.ytTitle) + '</b><small>예그린교회 · 조회수 0회 · 방금</small><pre>' + esc(VM.desc.split('\n').slice(0, 6).join('\n')) + '\n…더보기</pre></div></div></div>';
    } else if (VM.step === 5) {
      body = '<div class="grid g2"><div class="card"><h2>⑤ 유튜브에 올리기</h2><div class="form">' +
          '<div class="ytconn"><span>▶</span><div><b>예그린교회 유튜브 채널</b><small>@yegrin · 처음 한 번 목사님·교역자가 업로드 권한을 허락해요</small></div><span class="tag gray">시안 · 연결 안 됨</span></div>' +
          '<div class="row"><label class="f">공개<select id="vmVis"><option value="public">공개</option><option value="unlisted">링크가 있는 사람만</option><option value="private">비공개</option></select></label><label class="f">재생목록<select id="vmList"><option>주일설교</option><option>새벽예배</option><option>특별집회</option></select></label></div>' +
          '<label class="f">올릴 때<select id="vmWhen"><option value="now">지금 바로</option><option value="later">예약</option></select></label>' +
          '<label class="f" id="vmAtWrap" style="display:none">예약 시간<input type="datetime-local" id="vmAt"></label>' +
          '<label style="font-size:14px"><input type="checkbox" checked style="width:auto"> 올라가면 앱 성도에게 「새 설교」 알림 보내기</label>' +
          '<div style="display:flex;gap:8px"><button class="btn ghost sm" data-vprev>← 이전</button><button class="btn" data-vgo>🚀 유튜브에 올리기</button></div>' +
          '<div id="vmProg"></div></div></div>' +
        '<div class="card"><h2>올릴 영상</h2>' + thumbHtml(false) + '<p style="margin-top:10px"><b>' + esc(VM.ytTitle) + '</b></p><p style="color:var(--muted);font-size:13.5px">설교 ' + hms(len) + ' · ' + hms(VM.start) + '~' + hms(VM.end) + ' 구간</p></div></div>';
    }
    var jobs = (S.videoJobs || []);
    var hist = jobs.length ? '<div class="card" style="margin-top:16px"><h2>만든 영상</h2><table>' + jobs.map(function (j) { return '<tr><td><b>' + esc(j.title) + '</b><div style="color:var(--muted);font-size:13px">' + esc(j.at) + ' · ' + esc(j.len) + '</div></td><td><span class="tag gold">시안 (안 올라감)</span></td></tr>'; }).join('') + '</table></div>' : '';
    return head + body + hist;
  }
  // ---------- 쇼츠 만들기 ----------
  // 설교에서 30~59초 구간 3개를 골라 세로(9:16) 영상 + 큰 자막으로. 실제로는 받아쓰기에서 AI가 마음에 남는 문장을 찾음.
  function shInit() {
    VM.shorts = [
      { on: true, start: VM.start + 312, len: 48, quote: '찬양은 상황이 아니라\n하나님이 어떤 분이신지에서\n시작됩니다', title: '찬양은 어디서 시작될까요?' },
      { on: true, start: VM.start + 1105, len: 42, quote: '감사는 받은 은혜를\n기억하는 훈련입니다', title: '감사는 훈련입니다' },
      { on: false, start: VM.start + 1760, len: 55, quote: '호흡이 있는 동안\n오늘 한 번\n하나님을 찬양하세요', title: '호흡이 있는 동안 찬양하라' },
    ];
    VM.shDays = '다음 날부터 하루 1개 · 저녁 7시';
  }
  function shortCard(c, i, big) {
    return '<div class="vshort' + (big ? ' big' : '') + '"><div class="vs-photo" style="background-image:url(' + (VM.photo || 'thumbs/p_blue.jpg') + ')"></div>' +
      '<div class="vs-top">예그린교회 · 주일설교</div>' +
      '<div class="vs-quote">' + esc(c.quote).replace(/\n/g, '<br>') + '</div>' +
      '<div class="vs-bottom"><b>' + esc(VM.title) + '</b><span>' + esc(VM.passage) + ' · ' + esc(VM.preacher) + '</span></div>' +
      '<div class="vs-len">' + c.len + '초</div></div>';
  }
  function shortsView() {
    if (!VM.shorts) shInit();
    var pick = VM.shorts.filter(function (c) { return c.on; }).length;
    var cards = VM.shorts.map(function (c, i) {
      return '<div class="card vshcard' + (c.on ? ' on' : '') + '">' + shortCard(c, i) +
        '<label class="vsh-check"><input type="checkbox" data-shon="' + i + '"' + (c.on ? ' checked' : '') + '> 이 쇼츠 만들기</label>' +
        '<div class="form" style="gap:8px;margin-top:8px">' +
          '<div class="row"><label class="f">시작<input data-shstart="' + i + '" value="' + hms(c.start) + '"></label><label class="f">길이(초)<input type="number" min="15" max="59" data-shlen="' + i + '" value="' + c.len + '"></label></div>' +
          '<label class="f">큰 자막 (줄바꿈 그대로)<textarea rows="3" data-shquote="' + i + '">' + esc(c.quote) + '</textarea></label>' +
          '<label class="f">쇼츠 제목<input data-shtitle="' + i + '" value="' + esc(c.title) + '"></label>' +
          '<div class="sh-yt">' + esc(c.title + ' | ' + VM.passage + ' | ' + VM.preacher + ' #shorts #예그린교회') + '</div>' +
        '</div></div>';
    }).join('');
    return '<p class="note" style="margin-bottom:14px">시안이에요. 설교 「' + esc(VM.title) + '」에서 마음에 남는 구간 3개를 골라 둔 <b>예시</b>예요. 실제로는 받아쓰기를 보고 AI가 골라 주고, 사람이 확인해요.</p>' +
      '<div class="vshgrid">' + cards + '</div>' +
      '<div class="card" style="margin-top:16px"><h2>📅 올리기</h2><div class="row" style="align-items:end">' +
        '<label class="f">올리는 때<select id="shWhen"><option>다음 날부터 하루 1개 · 저녁 7시</option><option>한 번에 모두 지금</option><option>월·수·금 저녁 7시</option></select></label>' +
        '<label class="f">함께 올릴 곳<select><option>유튜브 쇼츠</option><option>유튜브 쇼츠 + 인스타 릴스 (나중에)</option></select></label>' +
        '<button class="btn" data-shgo style="flex:0 0 auto">🚀 쇼츠 ' + pick + '개 올리기</button></div>' +
        '<div id="shProg"></div>' +
        '<p style="color:var(--muted);font-size:13px;margin-top:10px">쇼츠 설명란에는 「전체 설교 보기」 링크가 자동으로 들어가서, 쇼츠를 본 분이 설교 전체로 넘어갈 수 있어요.</p></div>';
  }
  function bindShorts() {
    var on = function (sel, fn) { document.querySelectorAll(sel).forEach(function (b) { b.onclick = function (e) { fn(b, e); }; }); };
    document.querySelectorAll('[data-shon]').forEach(function (c) { c.onchange = function () { VM.shorts[c.dataset.shon].on = c.checked; route(); }; });
    function upd(attr, key, conv) { document.querySelectorAll('[data-' + attr + ']').forEach(function (el) { el.onchange = function () { var v = conv ? conv(el.value) : el.value; if (v == null) return; VM.shorts[el.dataset[attr]][key] = v; route(); }; }); }
    upd('shstart', 'start', toSec);
    upd('shlen', 'len', function (v) { v = Number(v); return v >= 15 && v <= 59 ? v : null; });
    upd('shquote', 'quote');
    upd('shtitle', 'title');
    on('[data-shgo]', function (b) {
      var list = VM.shorts.filter(function (c) { return c.on; });
      if (!list.length) { toast('만들 쇼츠를 골라 주세요'); return; }
      if (!confirm('시안이라 실제로 올라가지는 않아요. 과정을 보여 드릴까요?')) return;
      b.disabled = true;
      var when = $('#shWhen').value, box = $('#shProg'), i = 0;
      (function tick() {
        box.innerHTML = '<div class="vprog"><i style="width:' + Math.round(i / list.length * 100) + '%"></i></div><p style="color:var(--muted);font-size:13.5px">' +
          (i < list.length ? (i + 1) + '/' + list.length + ' 「' + esc(list[i].title) + '」 세로로 자르고 자막 넣는 중…' : '✅ 끝! 실제라면 「' + esc(when) + '」로 예약돼요.') + '</p>';
        if (i++ < list.length) setTimeout(tick, 800);
        else { S.videoJobs = S.videoJobs || []; list.forEach(function (c) { S.videoJobs.unshift({ title: '[쇼츠] ' + c.title, at: now(), len: c.len + '초' }); }); save(); }
      })();
    });
  }

  function bindVmake() {
    document.querySelectorAll('[data-vmode]').forEach(function (b) { b.onclick = function () { VM.mode = b.dataset.vmode; route(); }; });
    if (VM && VM.mode === 'shorts') { bindShorts(); return; }
    if (!$('.vsteps')) return;
    var on = function (sel, fn) { document.querySelectorAll(sel).forEach(function (b) { b.onclick = function (e) { fn(b, e); }; }); };
    function grab() {
      var x;
      if ($('#vmSrc')) VM.src = $('#vmSrc').value.trim();
      if ($('#vmStart')) { x = toSec($('#vmStart').value); if (x != null) VM.start = x; x = toSec($('#vmEnd').value); if (x != null) VM.end = x; if (VM.end <= VM.start) VM.end = VM.start + 60; }
      if ($('#vmSeries')) VM.series = $('#vmSeries').value.trim();
      if ($('#vmTitle')) { VM.title = $('#vmTitle').value.trim() || VM.title; VM.passage = $('#vmPass').value.trim(); VM.preacher = $('#vmPre').value.trim(); vmText(); }
      if ($('#vmYt')) { VM.ytTitle = $('#vmYt').value; VM.desc = $('#vmDesc').value; }
    }
    on('[data-vstep]', function (b) { grab(); VM.step = Number(b.dataset.vstep); route(); });
    on('[data-vnext]', function () { grab(); if (VM.step === 1 && !VM.src && !VM.file) { toast('영상 주소나 파일을 넣어 주세요'); return; } VM.step++; route(); window.scrollTo(0, 0); });
    on('[data-vprev]', function () { grab(); VM.step--; route(); });
    var f = $('#vmFile');
    if (f) f.onchange = function () { var fl = f.files[0]; if (!fl) return; VM.file = fl.name; VM.fileUrl = URL.createObjectURL(fl); route(); toast('영상을 넣었어요 (이 PC 안에서만 미리보기)'); };
    var vv = $('#vmVideo');
    if (vv) vv.onloadedmetadata = function () { if (vv.duration && Math.abs(vv.duration - VM.total) > 5) { var k = vv.duration / VM.total; VM.total = vv.duration; VM.parts.forEach(function (pt) { pt[1] *= k; pt[2] *= k; }); VM.start *= k; VM.end *= k; route(); } };
    on('[data-vpeek]', function (b) { grab(); var t = b.dataset.vpeek === 'start' ? VM.start : Math.max(0, VM.end - 20); var v = $('#vmVideo'); if (v) { v.currentTime = t; v.play(); } else toast(hms(t) + ' 부분을 보여 드려요 (영상 파일을 넣으면 여기서 바로 재생돼요)'); });
    ['#vmStart', '#vmEnd', '#vmTitle', '#vmPass', '#vmPre', '#vmSeries'].forEach(function (id) { var el = $(id); if (el) el.onchange = function () { grab(); route(); }; });
    on('[data-vtheme]', function (b) { grab(); VM.theme = b.dataset.vtheme; route(); });
    var ph = $('#vmPhoto');
    if (ph) ph.onchange = function () { var fl = ph.files[0]; if (!fl) return; var r = new FileReader(); r.onload = function () { VM.photo = r.result; route(); }; r.readAsDataURL(fl); };
    on('[data-vai]', function () { grab(); VM.desc = VM.desc.replace(/✨ 말씀 요약[\s\S]*?\n\n/, '✨ 말씀 요약 (AI 초안 · 시안 예시)\n1. 찬양은 하나님이 하신 일을 기억하는 데서 시작됩니다.\n2. 성소에서도, 삶의 자리에서도 하나님을 찬양할 수 있습니다.\n3. 이번 주 감사 한 가지를 적고 가족과 나눠 보세요.\n\n'); route(); toast('요약을 다시 썼어요 (시안 예시 문장)'); });
    var w = $('#vmWhen');
    if (w) w.onchange = function () { $('#vmAtWrap').style.display = w.value === 'later' ? '' : 'none'; };
    on('[data-vgo]', function (b) {
      if (!confirm('시안이라 실제로 올라가지는 않아요. 올리는 과정을 보여 드릴까요?')) return;
      b.disabled = true;
      var steps = ['설교 구간 자르는 중', '썸네일 만드는 중', '유튜브에 올리는 중', '재생목록에 넣는 중'], i = 0, box = $('#vmProg');
      (function tick() {
        box.innerHTML = '<div class="vprog"><i style="width:' + Math.round(i / steps.length * 100) + '%"></i></div><p style="color:var(--muted);font-size:13.5px">' + (i < steps.length ? steps[i] + '…' : '✅ 끝! 실제라면 지금 유튜브·홈페이지·앱에 올라가요.') + '</p>';
        if (i++ < steps.length) setTimeout(tick, 700);
        else { S.videoJobs = S.videoJobs || []; S.videoJobs.unshift({ title: VM.ytTitle, at: now(), len: hms(VM.end - VM.start) }); save(); }
      })();
    });
  }

  var VIEWS = { '': dashboard, members: members, people: people, groups: groups, send: send, jubo: jubo, mission: mission, reports: reports, reading: reading, videomake: videomake };

  // ---------- 화면 전환 ----------
  // 서버 모드에서 메뉴 없이 한 화면만 보여 줄 때 (불러오는 중 · 로그인 · 권한 없음)
  function shell(title, html) {
    $('#nav').innerHTML = '';
    $('#rolePick').innerHTML = S.me && !S.me.missing ? esc(S.me.name || '') + ' <button data-logout>로그아웃</button>' : '';
    $('#title').textContent = title; document.title = title + ' — 예그린교회 관리자';
    $('#view').innerHTML = html;
    var lo = $('[data-logout]'); if (lo) lo.onclick = function () { YG.logout(); };
    var lf = $('#loginForm');
    if (lf) lf.onsubmit = function (e) {
      e.preventDefault();
      var b = lf.querySelector('button'); b.disabled = true; b.textContent = '들어가는 중…';
      YG.login(lf.phone.value, lf.pin.value).catch(function (er) { toast(YG.authMessage(er)); b.disabled = false; b.textContent = '로그인'; });
    };
  }
  function cloudGate() {
    if (S.cloudError) { shell('서버 연결 안 됨', '<div class="card"><p>' + esc(S.cloudError) + '</p></div>'); return true; }
    if (!S.cloudReady) { shell('불러오는 중', '<div class="card"><p class="empty">서버에서 교회 자료를 불러오는 중이에요…</p></div>'); return true; }
    if (!S.me) {
      shell('관리자 로그인', '<div class="card" style="max-width:420px"><h2>예그린교회 관리자</h2><p style="color:var(--muted);font-size:14px;margin:-4px 0 14px">앱에 가입한 휴대폰 번호와 숫자 4자리 비밀번호로 들어와요. 담임목사님 · 관리자만 열려요.</p>' +
        '<form class="form" id="loginForm"><label class="f">휴대폰 번호<input name="phone" type="tel" inputmode="numeric" autocomplete="username" required placeholder="010-0000-0000"></label>' +
        '<label class="f">비밀번호 (숫자 4자리)<input name="pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{4}|\\d{6}" autocomplete="current-password" required></label><button class="btn" style="justify-self:start">로그인</button></form>' +
        '<p style="color:var(--muted);font-size:13px;margin-top:12px">아직 가입 전이면 휴대폰에서 예그린 앱으로 먼저 가입해 주세요.</p></div>');
      return true;
    }
    if (S.me.missing || !S.me.approved || ['pastor', 'admin'].indexOf(S.me.role) < 0) {
      shell('권한이 없어요', '<div class="card" style="max-width:480px"><p>' + (S.me.missing ? '교인 정보가 없어요.' : !S.me.approved ? '아직 가입 승인 전이에요. 교역자 승인 뒤에 다시 들어와 주세요.' : '컴퓨터 관리자 화면은 담임목사님 · 관리자만 볼 수 있어요. 목자님은 휴대폰 앱의 목장방과 더보기에서 관리해 주세요.') + '</p><p style="margin-top:12px"><button class="btn ghost sm" data-logout>다른 번호로 로그인</button></p></div>');
      return true;
    }
    return false;
  }

  function route() {
    if (CLOUD && cloudGate()) return;
    var k = location.hash.replace(/^#\/?/, '');
    if (!VIEWS[k]) k = '';
    if (!can(k)) { location.hash = '#/'; k = ''; }
    var counts = { members: S.pending.length, reports: hidden().length };
    var grp = '';
    $('#nav').innerHTML = MENUS.map(function (m) {
      var head = m[4] !== grp ? '<div class="grp">' + (grp = m[4]) + '</div>' : '';
      var ok = m[3].indexOf(S.adminRole) >= 0;
      return head + '<a href="#/' + m[0] + '" class="' + (m[0] === k ? 'on' : '') + (ok ? '' : ' locked') + '">' + m[1] + ' ' + m[2] + (ok ? '' : ' 🔒') + (counts[m[0]] && ok ? '<span class="n">' + counts[m[0]] + '</span>' : '') + '</a>';
    }).join('');
    $('#rolePick').innerHTML = CLOUD ? esc(S.me.name) + ' · ' + (ROLE_ALL[S.me.role] || '') + ' <button data-logout>로그아웃</button>'
      : '시안 역할' + Object.keys(ROLES).map(function (r) { return '<button data-role="' + r + '" class="' + (S.adminRole === r ? 'on' : '') + '">' + ROLES[r] + '</button>'; }).join('');
    var m = MENUS.filter(function (x) { return x[0] === k; })[0];
    $('#title').textContent = m[2];
    document.title = m[2] + ' — 예그린교회 관리자';
    $('#view').innerHTML = VIEWS[k]();
    bind();
    if (k === 'videomake') bindVmake();
  }

  function bind() {
    var on = function (sel, fn) { document.querySelectorAll(sel).forEach(function (b) { b.onclick = function (e) { fn(b, e); }; }); };
    on('[data-role]', function (b) { S.adminRole = b.dataset.role; save(); route(); });
    on('[data-logout]', function () { if (CLOUD) YG.logout(); });
    if (CLOUD) return bindCloud(on);
    on('[data-okall]', function () {
      var list = okAllList(); if (!list.length || !okAllAsk(list)) return;
      list.forEach(function (x) { S.people.push({ name: x.a.name, role: 'member', group: x.g }); S.groups.forEach(function (y) { if (y.name === x.g) y.count++; }); });
      S.pending = []; save(); toast(list.length + '명을 승인했어요'); route();
    });
    on('[data-ok]', function (b) {
      var a = S.pending.filter(function (x) { return x.id === b.dataset.ok; })[0], g = $('[data-pg="' + a.id + '"]').value;
      S.pending = S.pending.filter(function (x) { return x !== a; });
      S.people.push({ name: a.name, role: 'member', group: g });
      S.groups.forEach(function (x) { if (x.name === g) x.count++; });
      save(); toast(a.name + '님을 승인했어요' + (g ? ' · ' + g : '')); route();
    });
    on('[data-deny]', function (b) { if (!confirm('등록 교인이 아니라고 안내할까요?')) return; S.pending = S.pending.filter(function (x) { return x.id !== b.dataset.deny; }); save(); toast('안내 알림을 보냈어요 (시안)'); route(); });
    document.querySelectorAll('[data-prole]').forEach(function (s) { s.onchange = function () { S.people[s.dataset.prole].role = s.value; save(); toast('권한을 바꿨어요'); }; });
    document.querySelectorAll('[data-pqt]').forEach(function (c) { c.onchange = function () { S.people[c.dataset.pqt].qt = c.checked; save(); toast(c.checked ? '큐티 모임에 넣었어요 📖' : '큐티 모임에서 뺐어요'); }; });
    var pq = $('#pq'); if (pq) pq.oninput = function () { var v = pq.value.trim(); document.querySelectorAll('[data-pname]').forEach(function (r) { r.hidden = v && r.dataset.pname.indexOf(v) < 0; }); };
    document.querySelectorAll('[data-leader]').forEach(function (s) { s.onchange = function () { S.groups[s.dataset.leader].leader = s.value; save(); toast('목자를 정했어요'); }; });
    var gf = $('#gForm'); if (gf) gf.onsubmit = function (e) { e.preventDefault(); S.groups.push({ name: gf.g.value.trim(), leader: '', count: 0 }); save(); route(); };
    var sf = $('#sendForm');
    if (sf) {
      var sync = function () { $('#pt').textContent = sf.title.value || '제목'; $('#pb').textContent = sf.body.value || '내용'; };
      sf.oninput = sync;
      on('#tpl [data-i]', function (b) { var t = TEMPLATES[b.dataset.i]; sf.title.value = t[2]; sf.body.value = t[3]; sf.url.value = t[4]; sf.dataset.kind = t[1]; sync(); });
      sf.onsubmit = function (e) {
        e.preventDefault();
        if (!confirm('「' + sf.to.value + '」에게 보낼까요?')) return;
        var msg = { kind: sf.dataset.kind || 'notice', title: sf.title.value.trim(), body: sf.body.value.trim(), url: sf.url.value };
        S.sent.unshift({ title: msg.title, body: msg.body, to: sf.to.value + (sf.when.value === 'later' ? ' · 예약' : ''), at: now() });
        if (sf.when.value === 'now') deliver(msg);
        save(); toast(sf.when.value === 'now' ? '보냈어요. 이 기기의 앱 알림함에서 볼 수 있어요.' : '예약했어요 (시안)'); route();
      };
    }
    on('[data-jubo]', function () { S.juboOpen = !S.juboOpen; save(); route(); });
    on('[data-jubo-push]', function () {
      var b = BULLETINS[0];
      var msg = { kind: 'notice', title: '이번 주 주보가 올라왔어요', body: b ? md(b.date) + ' 주보 · ' + (b.title || '') : '이번 주 주보를 확인해 보세요', url: '#/news?tab=jubo' };
      deliver(msg); S.sent.unshift({ title: msg.title, body: msg.body, to: '전체 교인', at: now() }); save(); toast('주보 알림을 보냈어요'); route();
    });
    var mf = $('#mnForm'); if (mf) mf.onsubmit = function (e) { e.preventDefault(); S.missionNews.unshift({ country: mf.country.value, kind: mf.kind.value, text: mf.text.value.trim(), at: md(dayKey(new Date())) }); save(); toast(mf.country.value + ' 소식을 올렸어요'); route(); };
    on('[data-mdel]', function (b) { if (!confirm('이 소식을 지울까요?')) return; S.missionNews.splice(Number(b.dataset.mdel), 1); save(); route(); });
    on('[data-restore]', function (b) { S.posts.forEach(function (p) { if (p.id === b.dataset.restore) p.hidden = false; }); save(); toast('다시 보이게 했어요'); route(); });
    on('[data-remove]', function (b) { if (!confirm('이 글을 지울까요? 되돌릴 수 없어요.')) return; S.posts = S.posts.filter(function (p) { return p.id !== b.dataset.remove; }); save(); route(); });
  }

  // ---------- 서버 모드 버튼들: 같은 화면, 저장만 서버(cloud.js)로 ----------
  // 가입 신청 모두 승인 (나연 2026-12-19): 이름을 한 번 보여 주고 확인받은 뒤, 줄마다 고른 목장 그대로 승인
  function okAllList() {
    return S.pending.map(function (a) { var s = $('[data-pg="' + a.id + '"]'); return { a: a, g: s ? s.value : '' }; });
  }
  function okAllAsk(list) {
    return confirm('아래 ' + list.length + '명을 모두 승인할까요?\n\n' + list.map(function (x) { return '· ' + x.a.name + (x.g ? ' (' + x.g + ')' : ''); }).join('\n') + '\n\n모르는 분이 있으면 「취소」를 누르고 「교인 아님」으로 먼저 빼 주세요.');
  }
  function bindCloud(on) {
    function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
    on('[data-okall]', function (b) {
      var list = okAllList(); if (!list.length || !okAllAsk(list)) return;
      b.disabled = true; b.textContent = '승인하는 중…';
      put(Promise.all(list.map(function (x) { return YG.approve(x.a.id, x.g); })), list.length + '명을 승인했어요').then(function () { b.disabled = false; });
    });
    on('[data-ok]', function (b) {
      var a = byId(S.pending, b.dataset.ok), g = $('[data-pg="' + a.id + '"]').value;
      b.disabled = true; put(YG.approve(a.id, g), a.name + '님을 승인했어요' + (g ? ' · ' + g : ''));
    });
    on('[data-deny]', function (b) { if (!confirm('등록 교인이 아니라고 안내할까요?')) return; put(YG.deny(b.dataset.deny), '가입을 거절했어요'); });
    on('[data-pname2]', function (b) {   // 이름 바꾸기 (2026-12-21)
      var x = S.people[b.dataset.pname2], n = prompt(x.name + '님의 이름을 바르게 적어 주세요.', x.name);
      if (n == null) return;
      n = n.trim().replace(/\s+/g, ' ');
      if (!n || n.length > 20 || /[<>]/.test(n)) { toast('이름을 1~20자로 적어 주세요'); return; }
      if (n === x.name) return;
      if (S.people.some(function (p) { return p.id !== x.id && p.name === n; }) && !confirm('「' + n + '」님이 이미 있어요. 같은 이름으로 바꿀까요?')) return;
      put(YG.rename(x.id, n), x.name + '님을 ' + n + '님으로 바꿨어요');
    });
    on('[data-ppin]', function (b) {   // 비밀번호 다시 정해 주기 + 잠금 풀기 (2026-12-19, 앱과 같음)
      var x = S.people[b.dataset.ppin];
      var n = prompt(x.name + '님의 새 비밀번호(숫자 4자리)를 적어 주세요.\n정한 숫자는 본인께 직접 알려 드리고, 로그인한 뒤 「비밀번호 바꾸기」로 바꾸시라고 말씀해 주세요.');
      if (n == null) return;
      n = n.replace(/\D/g, '');
      if (!/^\d{4}$/.test(n)) { toast('숫자 4자리로 적어 주세요'); return; }
      YG.resetPin(x.id, n).then(function () { toast(x.name + '님 비밀번호를 새로 정했어요 🔑'); }, function (e) { toast(YG.authMessage(e)); });
    });
    document.querySelectorAll('[data-prole]').forEach(function (s) { s.onchange = function () { var p = S.people[s.dataset.prole]; put(YG.setRole(p.id, s.value), p.name + '님 권한을 바꿨어요'); }; });
    document.querySelectorAll('[data-pqt]').forEach(function (c) { c.onchange = function () { var p = S.people[c.dataset.pqt]; put(YG.setQt(p.id, c.checked), p.name + (c.checked ? '님을 큐티 모임에 넣었어요 📖' : '님을 큐티 모임에서 뺐어요')); }; });
    var pq = $('#pq'); if (pq) pq.oninput = function () { var v = pq.value.trim(); document.querySelectorAll('[data-pname]').forEach(function (r) { r.hidden = v && r.dataset.pname.indexOf(v) < 0; }); };
    document.querySelectorAll('[data-leader]').forEach(function (s) { s.onchange = function () { put(YG.setLeader(S.groups[s.dataset.leader].name, s.value), '목자를 정했어요'); }; });
    var gf = $('#gForm'); if (gf) gf.onsubmit = function (e) { e.preventDefault(); var n = gf.g.value.trim(); if (S.groups.some(function (g) { return g.name === n; })) { toast('이미 있는 목장이에요'); return; } put(YG.addGroup(n), n + '을 만들었어요'); gf.reset(); };
    var sf = $('#sendForm');
    if (sf) {
      var sync = function () { $('#pt').textContent = sf.title.value || '제목'; $('#pb').textContent = sf.body.value || '내용'; };
      sf.oninput = sync;
      on('#tpl [data-i]', function (b) { var t = TEMPLATES[b.dataset.i]; sf.title.value = t[2]; sf.body.value = t[3]; sf.url.value = t[4]; sf.dataset.kind = t[1]; sync(); });
      sf.onsubmit = function (e) {
        e.preventDefault();
        if (sf.when.value === 'later') { toast('예약 보내기는 아직 준비 중이에요. 「지금 바로」로 보내 주세요.'); return; }
        var to = S.adminRole === 'leader' ? (S.me.group || '') : sf.to.value === '전체 교인' ? 'all' : sf.to.value;
        if (!to) { toast('목장이 정해지지 않아 보낼 곳이 없어요'); return; }
        if (!confirm('「' + (to === 'all' ? '전체 교인' : to) + '」에게 보낼까요?')) return;
        put(YG.notice({ kind: sf.dataset.kind || 'notice', title: sf.title.value.trim(), body: sf.body.value.trim(), url: sf.url.value }, to), '보냈어요. 성도 앱 알림함에 들어가요.');
        sf.reset(); sync();
      };
    }
    on('[data-jubo]', function () { put(YG.setJubo(!S.juboOpen), S.juboOpen ? '주보 공개를 멈췄어요' : '주보를 공개했어요'); });
    on('[data-jubo-push]', function () {
      var b = BULLETINS[0];
      put(YG.notice({ kind: 'notice', title: '이번 주 주보가 올라왔어요', body: b ? md(b.date) + ' 주보 · ' + (b.title || '') : '이번 주 주보를 확인해 보세요', url: '#/news?tab=jubo' }, 'all'), '주보 알림을 보냈어요');
    });
    var mf = $('#mnForm'); if (mf) mf.onsubmit = function (e) { e.preventDefault(); put(YG.addMission({ country: mf.country.value, kind: mf.kind.value, text: mf.text.value.trim(), at: md(dayKey(new Date())) }), mf.country.value + ' 소식을 올렸어요'); mf.reset(); };
    on('[data-mdel]', function (b) { if (!confirm('이 소식을 지울까요?')) return; put(YG.delMission(S.missionNews[Number(b.dataset.mdel)]), '지웠어요'); });
    on('[data-restore]', function (b) { put(YG.restore(byId(S.posts, b.dataset.restore)), '다시 보이게 했어요'); });
    on('[data-remove]', function (b) { if (!confirm('이 글을 지울까요? 되돌릴 수 없어요.')) return; put(YG.removePost(byId(S.posts, b.dataset.remove)), '지웠어요'); });
  }

  window.addEventListener('hashchange', route);
  if (CLOUD) cloudInit();
  route();
})();
