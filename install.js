/* 설치 도우미 (2026-12-20 앱에 넣음, 시안 2026-12-17): 브라우저로 들어온 분께만 휴대폰에 맞는 설치 방법을 크게 보여 준다.
   홈 화면 아이콘으로 연 경우(standalone)에는 아무것도 하지 않는다. 서버·개인정보는 쓰지 않는다.
   시험: ?as=android | android-menu | samsung | ios | kakao-android | kakao-ios */
(function () {
  var URL_APP = 'elenglish123-ux.github.io/yegreen-app/', ua = navigator.userAgent;
  var standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  var menu = false, as = (location.search.match(/[?&]as=([a-z-]+)/) || [])[1], saved = null, box = null;
  if (standalone && !as) return;
  // 시험 중 (2026-12-20): 시험용 큐알(?t=1)로 들어온 경우에만 켬. 확인 끝나면 이 줄을 뺌
  if (!/[?&]t=1/.test(location.search) && !as) return;
  try { if (!as && sessionStorage.getItem('ygi-skip')) return; } catch (e) {}
  var noChrome = /[?&]ygx=1/.test(location.search);
  var HERE = 'https://' + URL_APP + '?t=1' + (location.hash || '');
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var kakao = /KAKAOTALK/i.test(ua), inapp = kakao || /NAVER\(|Instagram|FBAN|FBAV|Line\/|DaumApps|BAND\/|GSA\/|; wv\)/i.test(ua);
  function kind() { return as || (ios ? (inapp ? (kakao ? 'kakao-ios' : 'inapp-ios') : 'ios') : /Android/.test(ua) ? (inapp ? 'kakao-android' : /SamsungBrowser/.test(ua) ? 'samsung' : menu ? 'android-menu' : 'android') : ''); }
  var SH = '<svg viewBox="0 0 24 24"><path d="M12 15V3.2M8 7l4-4 4 4M8 10.500H5.500v10h13v-10H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var DT = '<svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="12" cy="4.500" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="12" cy="19.500" r="2.200"/></g></svg>';
  var HD = '<svg viewBox="0 0 24 24"><g fill="currentColor"><circle cx="4.500" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="19.500" cy="12" r="2.200"/></g></svg>';
  function li(n, h) { return '<li><i>' + n + '</i><span>' + h + '</span></li>'; }
  var V = {
    'android': ['버튼 한 번이면 끝나요', '<button class="go" data-go>설치하기</button><p class="s">다음 창에서 「설치」를 눌러 주세요</p>'],
    'android-menu': ['이렇게 설치해 주세요', '<ol>' + li(1, '오른쪽 위 <u>' + DT + '</u> 를 눌러요') + li(2, '<b>설치 및 바로가기 만들기</b>를 눌러요<small>「홈 화면에 추가」로 보이면 그것을 눌러요</small>') + li(3, '<b>설치</b>를 눌러요') + '</ol>'],
    // 아이폰 사파리 새 화면(나연 2026-12-20 확인): ⋯ → 공유 → 아래로 내려 「홈 화면에 추가」
    'ios': ['이렇게 설치해 주세요', '<ol>' + li(1, '아래쪽 <u>' + HD + '</u> 버튼을 눌러요<small>공유 버튼 <u>' + SH + '</u> 이 바로 보이면 그것을 눌러도 돼요</small>') + li(2, '<b>공유</b> <u>' + SH + '</u> 를 눌러요') + li(3, '아래로 쭉 내려서 <b>홈 화면에 추가</b>를 눌러요') + li(4, '<b>추가</b>를 눌러요') + '</ol>'],
    'kakao-android': ['크롬에서 열어 주세요', '<a class="go" href="' + chrome() + '">크롬으로 열기</a><p class="s">카카오톡·네이버 앱 안에서는 설치할 수 없어요.<br>누르면 크롬이 열려요</p>' + copyBtn()],
    // 삼성 인터넷: 먼저 크롬으로 바로 넘김(카메라로 찍으면 삼성 인터넷이 열림, 나연 2026-12-20). 크롬이 없어 돌아오면(?ygx=1) 그 자리에서 담기
    'samsung': ['이렇게 설치해 주세요', '<ol>' + li(1, '아래쪽 <b>≡ 메뉴</b>를 눌러요') + li(2, '<b>현재 페이지 추가</b>를 눌러요<small>「홈 화면에 추가」로 보이면 그것을 눌러요</small>') + li(3, '<b>홈 화면</b> → <b>추가</b>를 눌러요') + '</ol>' + (noChrome ? '' : '<a class="cp" style="text-decoration:none" href="' + chrome() + '">크롬으로 열기</a>')],
    'kakao-ios': ['사파리에서 열어 주세요', '<a class="go" href="' + kakaoOut() + '">사파리로 열기</a><p class="s">카카오톡 안에서는 설치할 수 없어요.<br>안 열리면 오른쪽 아래 <b>⋯ → 다른 브라우저로 열기</b></p>' + copyBtn()],
    'inapp-ios': ['사파리에서 열어 주세요', '<ol>' + li(1, '화면의 공유 또는 메뉴 버튼을 눌러요') + li(2, '<b>Safari로 열기</b> 또는 <b>기본 브라우저로 열기</b>를 눌러요') + '</ol><p class="s">이 앱 안에서는 설치할 수 없어요</p>' + copyBtn()]
  };
  // 크롬이 없으면 원래 브라우저로 (S.browser_fallback_url)
  function chrome() { return 'intent://' + URL_APP + '?t=1' + (location.hash || '') + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent('https://' + URL_APP + '?t=1&ygx=1' + (location.hash || '')) + ';end'; }
  function kakaoOut() { return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(HERE); }
  function copyBtn() { return '<button class="cp" data-cp>주소 복사하기</button>'; }
  var CSS = '#ygi{position:fixed;inset:0;z-index:9999;background:#f5f3ee;color:#17362a;display:flex;flex-direction:column;justify-content:center;padding:28px 22px;text-align:center;overflow:auto;word-break:keep-all;font-family:inherit}#ygi .ap{width:104px;height:104px;border-radius:25px;margin:0 auto 14px;box-shadow:0 6px 20px rgba(31,77,58,.16);background:#fff}#ygi h1{font-size:30px;line-height:1.3;font-weight:800;margin:0;color:#1f4d3a}#ygi .s{font-size:18px;color:#55705f;margin:12px 0 0}#ygi .go{display:block;width:100%;box-sizing:border-box;border:0;border-radius:18px;background:#1f4d3a;color:#fff;font-family:inherit;font-weight:800;font-size:27px;line-height:1.1;padding:24px;margin-top:26px;text-decoration:none}#ygi ol{list-style:none;margin:24px 0 0;padding:0;text-align:left}#ygi li{display:flex;gap:14px;align-items:center;background:#fff;border-radius:18px;padding:16px;margin-top:12px;font-size:21px;line-height:1.45}#ygi li i{flex:none;width:40px;height:40px;border-radius:50%;background:#7ab648;color:#0f3325;font-style:normal;font-weight:800;font-size:22px;line-height:40px;text-align:center}#ygi u{display:inline-block;width:27px;height:27px;border:2px solid;border-radius:9px;padding:3px;vertical-align:middle;box-sizing:content-box}#ygi small{display:block;font-size:16px;color:#55705f}#ygi .cp{display:block;width:100%;box-sizing:border-box;border:2px solid #1f4d3a;border-radius:16px;background:#fff;color:#1f4d3a;font:inherit;font-weight:700;font-size:20px;padding:14px;margin-top:12px}#ygi .no{background:none;border:0;font:inherit;font-size:18px;color:#55705f;text-decoration:underline;padding:18px;margin-top:8px}';
  function draw() {
    var k = kind(), v = V[k]; if (!v) return;
    if (!box) { var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); box = document.createElement('div'); box.id = 'ygi'; document.body.appendChild(box); }
    box.innerHTML = '<img class="ap" src="' + (window.YGI_ICON || 'icon-512.png') + '" alt=""><h1>예그린교회 앱<br>' + v[0] + '</h1>' + v[1] + '<button class="no" data-no>설치하지 않고 볼게요</button>';
    box.querySelector('[data-no]').onclick = function () { box.remove(); box = null; as = 'x'; try { sessionStorage.setItem('ygi-skip', '1'); } catch (e) {} };
    var c = box.querySelector('[data-cp]');
    if (c) c.onclick = function () {
      var ok = function () { c.textContent = '복사했어요! 크롬이나 사파리 주소창에 붙여 넣어 주세요'; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(HERE).then(ok, function () { prompt('이 주소를 길게 눌러 복사해 주세요', HERE); });
      else prompt('이 주소를 길게 눌러 복사해 주세요', HERE);
    };
    var g = box.querySelector('[data-go]');
    if (g) g.onclick = function () {
      if (!saved) {   // 크롬이 아직 설치 창을 준비 못 했으면 잠깐 기다렸다가, 끝내 없으면 메뉴로 설치하는 순서
        g.textContent = '잠시만요…'; g.disabled = true;
        var n = 0, w = setInterval(function () { if (saved) { clearInterval(w); g.disabled = false; g.textContent = '설치하기'; g.onclick(); } else if (++n > 12) { clearInterval(w); menu = true; draw(); } }, 250);
        return;
      }
      saved.prompt(); saved.userChoice.then(function (r) { saved = null; if (r.outcome === 'accepted') done(); else draw(); }); };
  }
  function done() { if (box) box.innerHTML = '<img class="ap" src="' + (window.YGI_ICON || 'icon-512.png') + '" alt=""><h1>다 됐어요!</h1><p class="s" style="font-size:21px">휴대폰 첫 화면이나 앱 목록에서<br><b>예그린교회</b> 아이콘을 눌러 열어 주세요</p>'; }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); saved = e; if (box) draw(); });
  addEventListener('appinstalled', done);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', draw); else draw();
  if (!as && !/[?&]ygx=1/.test(location.search) && (kakao || (!ios && /Android/.test(ua) && (inapp || /SamsungBrowser/.test(ua))))) setTimeout(function () { location.href = ios ? kakaoOut() : chrome(); }, 600);
})();
