// 설교 목록·주보 받기 (2026-12-17 보안): 홈페이지 파일을 프로그램으로 실행하지 않고 「자료」로만 읽음.
// 주소는 <meta name="yg-site">. 매주 바뀌므로 휴대폰에 옛것이 남지 않게 10분마다 새로 받음.
(function () {
  var root = (document.querySelector('meta[name="yg-site"]') || {}).content || '../site/', t = Math.floor(Date.now() / 6e5);
  function read(path, name) {
    try {
      var x = new XMLHttpRequest(); x.open('GET', root + path + '?t=' + t, false); x.send();
      if (x.status !== 200) return null;
      var s = x.responseText, i = s.indexOf('window.' + name + ' ='); if (i < 0) return null;
      return JSON.parse(s.slice(i).replace(/^window\.\w+\s*=\s*/, '').replace(/;\s*$/, ''));
    } catch (e) { console.warn('[자료]', path, e); return null; }
  }
  var DAY = /^\d{4}-\d{2}-\d{2}$/, VID = /^[\w-]{6,20}$/;
  var m = read('media.js', 'MEDIA'), b = read('bulletin/bulletins.js', 'BULLETINS'), lists = {};
  var L = m && m.lists && typeof m.lists === 'object' ? m.lists : {};
  Object.keys(L).forEach(function (k) {
    if (/^\w+$/.test(k) && Array.isArray(L[k])) lists[k] = L[k].filter(function (v) { return v && VID.test(v.videoId) && DAY.test(v.date); });
  });
  window.MEDIA = { lists: lists };
  window.BULLETINS = Array.isArray(b) ? b.filter(function (x) { return x && DAY.test(x.date); }) : [];
})();
