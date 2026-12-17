// 앱 여는 화면(가운데 로고) 닫기 (2026-12-17: 보안 설정 때문에 index.html 안 코드를 파일로 옮김)
window.__t0 = Date.now();
window.hideSplash = function () {
  var e = document.getElementById('splash'); if (!e || e.dataset.gone) return; e.dataset.gone = 1;
  setTimeout(function () { e.classList.add('out'); setTimeout(function () { e.remove(); }, 550); }, Math.max(0, 1700 - (Date.now() - window.__t0)));
};
setTimeout(function () { window.hideSplash(); }, 8000);
