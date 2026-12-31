/**
 * =========================================================================
 * ملف الإضافات والربط المستقل — منصة المهندس نورس فواز كرديش معراوي
 * المسار: data/platform-ext.js
 * =========================================================================
 * الوظائف الدائمة:
 * 1) تسجيل الأدوات الهندسية المستقبلية تلقائياً بدون تعديل index.html.
 * 2) ربط قوائم تشغيل اليوتيوب القادمة من تطبيق الأدمن وعرضها في القسم 1
 *    بنفس تصميم وألوان البطاقات الأصلية 100%.
 * 3) تنظيف شامل لأي عبارات إدارية أو تقنية (مثل: شيت المحاضرات، مكان مخصص...)
 *    واستبدالها بعبارات احترافية مناسبة للطلاب تلقائياً.
 * 4) نظام الإشعارات الفورية + الفحص الفوري للحظر والطرد أثناء فتح التطبيق
 *    بدون الحاجة لتحديث الصفحة (مع الحفاظ على المشاريع المحفوظة).
 * =========================================================================
 */
(function () {
  'use strict';

  /**
   * مسح جلسة الدخول فقط مع الحفاظ الكامل على المشاريع المحفوظة والألوان
   * وعند "تسجيل الخروج" في الوضع المجاني يتم تجديد بصمة الجهاز لمنع التصادم مع الصف القديم المطرود
   */
  function clearLoginSessionOnly(resetDeviceForRelogin) {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        // نحافظ دائماً على المشاريع المحفوظة، الألوان، والثيم
        if (/project|saved|calc|work|theme|color|dark|brand/i.test(k)) {
          continue;
        }
        // عند الحظر نحافظ على بصمة الجهاز؛ وعند تسجيل الخروج المجاني نجددها ليتمكن من الدخول مجدداً
        if (/device|dev_?id|fingerprint|fp/i.test(k)) {
          if (resetDeviceForRelogin) {
            keysToRemove.push(k);
          }
          continue;
        }
        if (/auth|login|session|user|access|logged|member|student|code|reg|profile|phone/i.test(k)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach(function (k) {
        localStorage.removeItem(k);
      });
    } catch (e) {}
  }

  /**
   * التحقق هل المستخدم مسجّل دخول حالياً أم أنه على شاشة تسجيل الدخول
   */
  function isUserLoggedIn() {
    try {
      let hasSessionKey = false;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        if (/project|saved|calc|work|theme|color|dark|brand|device|dev_?id/i.test(k)) {
          continue;
        }
        if (/auth|login|session|user|access|logged|member|student|code|reg|profile|phone/i.test(k)) {
          const v = (localStorage.getItem(k) || '').trim();
          if (v && v !== 'false' && v !== '0' && v !== '{}' && v !== 'null') {
            hasSessionKey = true;
            break;
          }
        }
      }
      if (!hasSessionKey) return false;

      const gateSelectors = '#login-gate, #auth-gate, #login-screen, #auth-screen, #gate-overlay, .login-gate, .auth-overlay';
      const gates = document.querySelectorAll(gateSelectors);
      for (let i = 0; i < gates.length; i++) {
        const st = window.getComputedStyle(gates[i]);
        if (st && st.display !== 'none' && st.visibility !== 'hidden' && st.opacity !== '0') {
          return false;
        }
      }

      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * تقييم استجابة السيرفر وتطبيق الحظر أو الطرد فوراً عند الحاجة
   */
  function evaluateServerDecision(data, hasDevice) {
    if (!data || typeof data !== 'object') return false;

    const st = String(data.status || data.userStatus || '').trim();
    const reason = String(data.reason || '').toUpperCase();

    if (
      data.banned === true ||
      st === 'محظور' ||
      reason === 'BANNED' ||
      reason === 'BLOCKED' ||
      reason === 'DEVICE_BANNED'
    ) {
      enforceInstantKickOrBan('BAN', data.message);
      return true;
    }

    // لا نعرض شاشة "تسجيل الخروج" إذا كان المستخدم أصلاً خارج التطبيق وعلى شاشة الدخول
    if (!isUserLoggedIn()) {
      return false;
    }

    if (
      data.kicked === true ||
      data.forceLogout === true ||
      data.force_logout === true ||
      data.logout === true ||
      st === 'مطرود' ||
      reason === 'KICKED' ||
      reason === 'FORCE_LOGOUT' ||
      reason === 'LOGOUT' ||
      reason === 'CODE_DISABLED' ||
      reason === 'LOCKED_MODE' ||
      (hasDevice && data.allowed === false) ||
      (hasDevice && data.ok === false && /KICK|BAN|LOGOUT|LOCK|DISABLE|INVALID/i.test(reason))
    ) {
      enforceInstantKickOrBan('KICK', data.message);
      return true;
    }

    return false;
  }

  /**
   * عرض شاشة الطرد أو الحظر الفورية فور اكتشاف القرار من السيرفر
   */
  function enforceInstantKickOrBan(type, customMsg) {
    if (isSessionBlocked) return;
    isSessionBlocked = true;

    const isBan = (type === 'BAN');
    const session = getLocalDeviceSession();
    // تجديد بصمة الجهاز فقط عند تسجيل الخروج المجاني (وليس عند الحظر أو عند استخدام كود تفعيل)
    const shouldResetDevice = !isBan && !session.code;
    clearLoginSessionOnly(shouldResetDevice);

    const existing = document.getElementById('nk-live-lock-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'nk-live-lock-overlay';
    overlay.style.cssText =
      'position:fixed;inset:0;z-index:999999;direction:rtl;' +
      'background:rgba(6,12,22,0.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
      'display:flex;align-items:center;justify-content:center;padding:20px;font-family:inherit;';

    const title = isBan ? '🚫 تم إيقاف صلاحية الوصول لهذا الجهاز' : '⏏️ تم إنهاء الجلسة من قبل الإدارة';
    const desc = customMsg || (isBan
      ? 'تم حظر هذا الحساب مؤقتاً من قبل إدارة المنصة. مشاريعك المحفوظة على جهازك لم تُحذف ويمكن استعادتها فور فك الحظر.'
      : 'تم تسجيل خروجك من المنصة. مشاريعك المحفوظة على جهازك بأمان، يمكنك إعادة تسجيل الدخول الآن.');

    overlay.innerHTML =
      '<div style="width:100%;max-width:430px;background:var(--surface-solid,#111b2a);color:var(--ink,#f8fafc);' +
      'border:1px solid rgba(255,255,255,0.14);border-radius:22px;padding:26px 22px;text-align:center;' +
      'box-shadow:0 24px 60px rgba(0,0,0,0.55);">' +
      '<div style="width:64px;height:64px;margin:0 auto 14px;border-radius:18px;' +
      'background:' + (isBan ? 'rgba(220,38,38,0.18)' : 'rgba(245,158,11,0.18)') + ';' +
      'display:flex;align-items:center;justify-content:center;font-size:30px;">' + (isBan ? '🚫' : '🔐') + '</div>' +
      '<h3 style="margin:0 0 8px;font-size:18px;font-weight:900;">' + escapeHtml(title) + '</h3>' +
      '<p style="margin:0 0 20px;font-size:13.5px;line-height:1.65;opacity:0.86;">' + escapeHtml(desc) + '</p>' +
      '<button type="button" id="nk-lock-reload-btn" style="width:100%;padding:12px 16px;border:none;border-radius:12px;' +
      'background:var(--brand,#0f5c52);color:#ffffff;font-family:inherit;font-size:14px;font-weight:800;cursor:pointer;">' +
      (isBan ? 'تحديث الحالة' : 'العودة إلى شاشة الدخول') +
      '</button>' +
      '</div>';

    document.body.appendChild(overlay);
    const btn = document.getElementById('nk-lock-reload-btn');
    if (btn) {
      btn.addEventListener('click', function () {
        window.location.reload();
      });
    }
  }

  function injectAnnouncementStyles() {
    if (document.getElementById('nk-live-announce-style')) return;
    const style = document.createElement('style');
    style.id = 'nk-live-announce-style';
    style.textContent =
      '@keyframes nkAnnounceIn {' +
      '  from { opacity: 0; transform: translate(-50%, -22px) scale(0.96); }' +
      '  to { opacity: 1; transform: translate(-50%, 0) scale(1); }' +
      '}' +
      '#nk-live-announce-box {' +
      '  position: fixed; top: 14px; left: 50%; transform: translateX(-50%);' +
      '  z-index: 99999; width: min(92vw, 540px); direction: rtl;' +
      '  background: linear-gradient(135deg, var(--brand, #0f5c52) 0%, var(--brand-dark, var(--brand, #0a423b)) 100%);' +
      '  color: #ffffff; border-radius: 16px; padding: 13px 16px;' +
      '  border: 1px solid rgba(255, 255, 255, 0.24);' +
      '  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.34), 0 0 0 3px var(--brand-soft, rgba(15, 92, 82, 0.18));' +
      '  display: flex; align-items: flex-start; gap: 12px;' +
      '  font-family: inherit; animation: nkAnnounceIn 0.35s cubic-bezier(0.22, 1, 0.36, 1);' +
      '}' +
      '#nk-live-announce-box .nk-ann-icon {' +
      '  width: 36px; height: 36px; border-radius: 11px; flex-shrink: 0;' +
      '  background: rgba(255, 255, 255, 0.18); display: flex;' +
      '  align-items: center; justify-content: center; font-size: 18px;' +
      '}' +
      '#nk-live-announce-box .nk-ann-body { flex: 1; min-width: 0; }' +
      '#nk-live-announce-box .nk-ann-title {' +
      '  font-size: 12px; font-weight: 800; opacity: 0.9; margin-bottom: 2px;' +
      '}' +
      '#nk-live-announce-box .nk-ann-msg {' +
      '  font-size: 13.5px; font-weight: 700; line-height: 1.5; word-break: break-word;' +
      '}' +
      '#nk-live-announce-box .nk-ann-close {' +
      '  background: rgba(255, 255, 255, 0.18); border: none; color: #ffffff;' +
      '  width: 28px; height: 28px; border-radius: 999px; cursor: pointer;' +
      '  font-size: 14px; font-weight: 900; flex-shrink: 0;' +
      '  display: flex; align-items: center; justify-content: center;' +
      '  transition: background 0.15s ease;' +
      '}' +
      '#nk-live-announce-box .nk-ann-close:hover { background: rgba(255, 255, 255, 0.32); }';
    document.head.appendChild(style);
  }

  function renderLiveAnnouncement(text) {
    const cleanText = String(text || '').trim();
    const existing = document.getElementById('nk-live-announce-box');

    if (!cleanText) {
      currentAnnouncementText = '';
      if (existing) existing.remove();
      return;
    }

    try {
      if (sessionStorage.getItem(ANNOUNCE_DISMISSED_KEY) === cleanText) return;
    } catch (e) {}

    if (cleanText === currentAnnouncementText && existing) return;
    currentAnnouncementText = cleanText;

    injectAnnouncementStyles();
    if (existing) existing.remove();

    const box = document.createElement('div');
    box.id = 'nk-live-announce-box';
    box.setAttribute('role', 'status');
    box.innerHTML =
      '<div class="nk-ann-icon">📢</div>' +
      '<div class="nk-ann-body">' +
      '  <div class="nk-ann-title">إشعار من المهندس نورس كرديش</div>' +
      '  <div class="nk-ann-msg">' + escapeHtml(cleanText) + '</div>' +
      '</div>' +
      '<button type="button" class="nk-ann-close" aria-label="إغلاق">✕</button>';

    box.querySelector('.nk-ann-close').addEventListener('click', function () {
      try {
        sessionStorage.setItem(ANNOUNCE_DISMISSED_KEY, cleanText);
      } catch (e) {}
      box.remove();
    });

    document.body.appendChild(box);
  }

  /**
   * فحص دوري موحّد: يجلب الإعلان الفوري ويتحقق من حالة الحظر أو تسجيل الخروج الفوري
   */
  async function checkLiveServerState() {
    try {
      if (isSessionBlocked || document.visibilityState === 'hidden') return;
      const url = findAppsScriptUrl();
      if (!url) return;

      const session = getLocalDeviceSession();
      const params = ['nk_live=' + Date.now()];
      if (session.deviceId) params.push('deviceId=' + encodeURIComponent(session.deviceId));
      if (session.code) params.push('code=' + encodeURIComponent(session.code));
      if (session.phone) params.push('phone=' + encodeURIComponent(session.phone));

      // 1) فحص GET (لجلب الإعلانات + حالة الجلسة إن كانت مدعومة بـ doGet)
      const sep = url.indexOf('?') >= 0 ? '&' : '?';
      const res = await fetch(url + sep + params.join('&'), { cache: 'no-store' });
      let handledDecision = false;

      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          if (typeof data.announcement !== 'undefined') {
            renderLiveAnnouncement(data.announcement);
          }
          if (evaluateServerDecision(data, !!session.deviceId)) return;
          if (
            typeof data.allowed !== 'undefined' ||
            typeof data.banned !== 'undefined' ||
            typeof data.kicked !== 'undefined' ||
            typeof data.forceLogout !== 'undefined' ||
            typeof data.userStatus !== 'undefined'
          ) {
            handledDecision = true;
          }
        }
      }

      // 2) فحص POST احتياطي لـ check_session (في حال كان Code.gs يفحص الحظر/الطرد عبر doPost فقط)
      if (!handledDecision && session.deviceId && isUserLoggedIn()) {
        const postRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'check_session',
            deviceId: session.deviceId,
            code: session.code,
            phone: session.phone
          })
        });
        if (postRes.ok) {
          const postData = await postRes.json();
          if (postData && typeof postData === 'object') {
            if (typeof postData.announcement !== 'undefined') {
              renderLiveAnnouncement(postData.announcement);
            }
            evaluateServerDecision(postData, true);
          }
        }
      }
    } catch (err) {
      // تجاهل أخطاء الشبكة المؤقتة بهدوء
    }
  }

  function startLiveServerSync() {
    if (window._nkAnnouncePolling) return;
    window._nkAnnouncePolling = true;

    setTimeout(checkLiveServerState, 2000);
    setInterval(checkLiveServerState, 15000);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        checkLiveServerState();
      }
    });
  }

  // تفعيل فوري عند تحميل الملف
  registerExtraTools();
  hookLecturesSync();
  sanitizeUserFacingTexts();
  startUiObserver();
  startLiveServerSync();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      registerExtraTools();
      hookLecturesSync();
      sanitizeUserFacingTexts();
      startUiObserver();
      startLiveServerSync();
    });
  }
})();
