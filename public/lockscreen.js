(function () {
  const L10N=window.PortalI18n;
  const KEYPAD = [
    { d: '1', sub: '' },
    { d: '2', sub: 'ABC' },
    { d: '3', sub: 'DEF' },
    { d: '4', sub: 'GHI' },
    { d: '5', sub: 'JKL' },
    { d: '6', sub: 'MNO' },
    { d: '7', sub: 'PQRS' },
    { d: '8', sub: 'TUV' },
    { d: '9', sub: 'WXYZ' },
    { d: '', sub: '' },
    { d: '0', sub: '' },
    { d: 'BS', sub: L10N.t('删除') }
  ];

  let clockTimer = null;
  let locked = false;
  let guardInstalled = false;
  let activeKeyDown = null;

  // index.html ships with <html class="auth-pending"> plus an inline <head>
  // rule that hides every body child except #iosLockScreen. Because that rule
  // is render-blocking, no portal UI can paint before the session is
  // confirmed. Only these two helpers are allowed to lift the gate.
  function hidePortal() {
    document.documentElement.classList.add('auth-pending');
  }

  function revealPortal() {
    document.documentElement.classList.remove('auth-pending');
  }

  // Never trust a cached/restored document: always ask the server for the
  // current session state. A failed check must fail closed, never unlock.
  async function readAuthStatus() {
    const res = await fetch(`/api/auth/status?_=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('auth status unavailable');
    return res.json();
  }

  function reloadDocument() {
    location.reload();
  }

  function revalidateSession() {
    // Hide synchronously first: the async status check must never leave an
    // unlocked (or bfcache-restored) DOM visible while we wait for the server.
    hidePortal();
    readAuthStatus().then((status) => {
      if (status.configured && status.authenticated) revealPortal();
      else reloadDocument();
    }).catch(reloadDocument);
  }

  function onHistoryNavigation() {
    if (locked) {
      // Back/forward while locked: force a fresh document so
      // ensureUnlocked() re-checks the server session instead of
      // revealing a stale (or bfcache-restored) unlocked DOM.
      hidePortal();
      reloadDocument();
      return;
    }
    revalidateSession();
  }

  function onPageShow(e) {
    if (!e || !e.persisted) return;
    // bfcache restore does not re-run scripts; re-validate before showing
    // any restored portal content.
    if (locked) {
      hidePortal();
      reloadDocument();
      return;
    }
    revalidateSession();
  }

  let watchTimer = null;

  // A portal already open on another device must also react when someone
  // locks elsewhere: poll the session and re-check immediately on focus.
  function installAuthWatch() {
    if (watchTimer) return;
    const check = () => {
      if (locked) return; // lock screen already shown
      readAuthStatus().then((status) => {
        if (status.configured && !status.authenticated) {
          hidePortal();
          reloadDocument();
        }
      }).catch(() => {
        // Ignore transient network errors to avoid an offline reload loop;
        // the server-side gate still blocks every protected API meanwhile.
      });
    };
    watchTimer = setInterval(check, 10000);
    window.addEventListener('visibilitychange', () => {
      if (!document.hidden) check();
    });
    window.addEventListener('focus', check);
  }

  function installHistoryGuard() {
    if (guardInstalled) return;
    guardInstalled = true;
    try { history.replaceState({ portalLockGuard: true }, '', location.href); } catch {}
    window.addEventListener('popstate', onHistoryNavigation);
    window.addEventListener('pageshow', onPageShow);
    installAuthWatch();
  }

  function showLockScreen(status, onUnlocked) {
    locked = true;
    hidePortal();
    installHistoryGuard();
    const existing = document.getElementById('iosLockScreen');
    if (existing) existing.remove();

    const isSetup = !status.configured;
    const pinLength = status.length || 6;
    let entered = '';
    let firstSetupPin = '';
    let busy = false;

    const screen = document.createElement('div');
    screen.id = 'iosLockScreen';
    screen.className = 'ios-lock-screen';
    screen.innerHTML = `
      <div class="ios-lock-bg"></div>
      <div class="ios-lock-content">
        <div class="ios-lock-clock">
          <div class="ios-lock-date" id="iosLockDate"></div>
          <div class="ios-lock-time" id="iosLockTime"></div>
        </div>
        <div class="ios-lock-prompt" id="iosLockPrompt">
          ${isSetup ? L10N.t('首次使用 · 请设置 6 位锁屏密码') : L10N.t('输入密码')}
        </div>
        <div class="ios-lock-dots" id="iosLockDots">
          ${Array.from({ length: pinLength }).map(() => '<span class="ios-lock-dot"></span>').join('')}
        </div>
        <div class="ios-lock-error" id="iosLockError"></div>
        <div class="ios-keypad" id="iosKeypad">
          ${KEYPAD.map((k) => {
            if (!k.d) return '<div class="ios-key-spacer"></div>';
            if (k.d === 'BS') {
              return L10N.tpl`<button type="button" class="ios-key-action" data-key="BS">删除</button>`;
            }
            return `
              <button type="button" class="ios-key" data-key="${k.d}">
                <span class="ios-key-num">${k.d}</span>
                ${k.sub ? `<span class="ios-key-sub">${k.sub}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    document.body.appendChild(screen);

    // Load Bing wallpaper subtly behind frosted lock screen
    fetch('/api/bing').then((r) => r.json()).then((d) => {
      if (d.images && d.images[0]?.url) {
        const bg = screen.querySelector('.ios-lock-bg');
        if (bg) bg.style.backgroundImage = `url("${d.images[0].url}")`;
      }
    }).catch(() => {});

    const updateClock = () => {
      const now = new Date();
      const t = screen.querySelector('#iosLockTime');
      const d = screen.querySelector('#iosLockDate');
      if (t) t.textContent = now.toLocaleTimeString(L10N.locale(), { hour12: false, hour: '2-digit', minute: '2-digit' });
      if (d) d.textContent = now.toLocaleDateString(L10N.locale(), { month: 'long', day: 'numeric', weekday: 'long' });
    };
    updateClock();
    clearInterval(clockTimer);
    clockTimer = setInterval(updateClock, 1000);

    const dotsBox = screen.querySelector('#iosLockDots');
    const promptEl = screen.querySelector('#iosLockPrompt');
    const errEl = screen.querySelector('#iosLockError');

    function renderDots() {
      const dots = dotsBox.querySelectorAll('.ios-lock-dot');
      dots.forEach((dot, i) => dot.classList.toggle('filled', i < entered.length));
    }

    function shakeError(msg) {
      errEl.textContent = msg || '';
      dotsBox.classList.remove('shake');
      dotsBox.offsetHeight;
      dotsBox.classList.add('shake');
      entered = '';
      renderDots();
    }

    async function submitPin() {
      if (busy) return;
      if (isSetup && !firstSetupPin) {
        firstSetupPin = entered;
        entered = '';
        renderDots();
        errEl.textContent = '';
        promptEl.textContent = L10N.t('请再次输入以确认密码');
        return;
      }
      if (isSetup && firstSetupPin) {
        if (entered !== firstSetupPin) {
          firstSetupPin = '';
          promptEl.textContent = L10N.t('首次使用 · 请设置 6 位锁屏密码');
          shakeError(L10N.t('两次输入的密码不一致，请重新设置'));
          return;
        }
      }

      busy = true;
      try {
        const endpoint = isSetup ? '/api/auth/setup' : '/api/auth/verify';
        const res = await fetch(endpoint, {
          method: 'POST',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pin: entered })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          busy = false;
          shakeError(data.error || L10N.t('密码错误'));
          return;
        }
        clearInterval(clockTimer);
        window.removeEventListener('keydown', onKeyDown);
        activeKeyDown = null;
        locked = false;
        revealPortal();
        screen.classList.add('unlocking');
        setTimeout(() => {
          screen.remove();
          if (onUnlocked) onUnlocked();
        }, 320);
      } catch {
        busy = false;
        shakeError(L10N.t('网络错误，请重试'));
      }
    }

    function pressKey(k) {
      if (busy) return;
      errEl.textContent = '';
      if (k === 'BS') {
        entered = entered.slice(0, -1);
        renderDots();
        return;
      }
      if (/^\d$/.test(k) && entered.length < pinLength) {
        entered += k;
        renderDots();
        if (entered.length === pinLength) {
          setTimeout(submitPin, 120);
        }
      }
    }

    screen.querySelectorAll('[data-key]').forEach((btn) => {
      btn.addEventListener('click', () => pressKey(btn.dataset.key));
    });

    function onKeyDown(e) {
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        pressKey(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        pressKey('BS');
      }
    }
    if (activeKeyDown) window.removeEventListener('keydown', activeKeyDown);
    activeKeyDown = onKeyDown;
    window.addEventListener('keydown', onKeyDown);
  }

  async function ensureUnlocked(onUnlocked) {
    installHistoryGuard();
    try {
      const status = await readAuthStatus();
      if (status.configured && status.authenticated) {
        locked = false;
        revealPortal();
        onUnlocked();
      } else {
        showLockScreen(status, onUnlocked);
      }
    } catch {
      // Fail closed: a network/server error must never render the portal.
      showLockScreen({ configured: true, length: 6 }, onUnlocked);
    }
  }

  async function lockNow() {
    hidePortal();
    try {
      await fetch('/api/auth/logout', { method: 'POST', cache: 'no-store' });
    } catch {
      // Even if logout failed, never leave the unlocked DOM on screen.
    } finally {
      reloadDocument();
    }
  }

  window.PortalAuth = {
    ensureUnlocked,
    lockNow
  };
})();
