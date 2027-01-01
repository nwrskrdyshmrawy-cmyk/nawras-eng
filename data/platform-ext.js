/**
 * =========================================================================
 * ملف الإضافات والربط المستقل — منصة المهندس نورس فواز كرديش معراوي
 * المسار: data/platform-ext.js
 * =========================================================================
 * الوظائف الدائمة (بدون أي تعديل على index.html):
 * 1) تسجيل الأدوات الهندسية المستقبلية تلقائياً داخل window.TOOLS.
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

  /* =========================================================================
     0) الإعدادات والمتغيرات الداخلية
     ========================================================================= */
  const EXTRA_TOOLS = [
    // تُضاف هنا أي أدوات هندسية جديدة مستقبلاً داخل مجلد tools/
  ];

  const ANNOUNCE_DISMISSED_KEY = 'nk_live_announce_dismissed';
  let currentAnnouncementText = '';
  let isSessionBlocked = false;

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* =========================================================================
     1) تسجيل الأدوات الهندسية الإضافية تلقائياً
     ========================================================================= */
  function registerExtraTools() {
    try {
      if (!Array.isArray(window.TOOLS) || !EXTRA_TOOLS.length) return;
      EXTRA_TOOLS.forEach(function (tool) {
        if (!tool || !tool.id) return;
        const exists = window.TOOLS.some(function (t) {
          return t && t.id === tool.id;
        });
        if (!exists) {
          window.TOOLS.push(tool);
        }
      });
    } catch (e) {}
  }

  /* =========================================================================
     2) ربط قوائم تشغيل اليوتيوب من تطبيق الأدمن وعرضها في القسم 1
     ========================================================================= */
  window._nkRemoteYtCourses = window._nkRemoteYtCourses || [];

  function hookLecturesSync() {
    try {
      if (typeof window.mergeRemoteLectures === 'function' && !window.mergeRemoteLectures._nkWrapped) {
        const originalMerge = window.mergeRemoteLectures;
        const wrapped = function (lectures) {
          const list = Array.isArray(lectures) ? lectures : [];
          const ytCourses = list.filter(function (l) {
            return l && l.type === 'كورس يوتيوب';
          });
          const regularLectures = list.filter(function (l) {
            return !l || l.type !== 'كورس يوتيوب';
          });
          syncRemoteYouTubeCourses(ytCourses);
          return originalMerge.call(this, regularLectures);
        };
        wrapped._nkWrapped = true;
        window.mergeRemoteLectures = wrapped;
      }
    } catch (e) {}
  }

  function syncRemoteYouTubeCourses(courses) {
    window._nkRemoteYtCourses = Array.isArray(courses) ? courses : [];
    renderRemoteYouTubeCards();
  }

  /**
   * تحديث نصوص البطاقة المستنسخة بذكاء سواء كانت البطاقة <a> أو <div>
   */
  function applyCardContentSmart(card, title, desc, badge, url) {
    // 1) تحديث الرابط
    if (card.tagName === 'A') {
      card.setAttribute('href', url);
      card.setAttribute('target', '_blank');
      card.setAttribute('rel', 'noopener');
    } else {
      const linkEl = card.querySelector('a[href]');
      if (linkEl) {
        linkEl.setAttribute('href', url);
        linkEl.setAttribute('target', '_blank');
        linkEl.setAttribute('rel', 'noopener');
      }
    }

    // 2) جمع العناصر النصية الورقية داخل البطاقة (مع السماح بالعناصر داخل البطاقة حتى لو كانت <a>)
    const leafNodes = Array.from(card.querySelectorAll('h1, h2, h3, h4, h5, p, span, div, strong')).filter(function (el) {
      if (el.children.length > 0) return false;
      const actionParent = el.closest('a, button');
      if (actionParent && actionParent !== card) return false;
      const t = (el.textContent || '').trim();
      if (!t || t.length < 2) return false;
      // تجاهل الأيقونات والرموز التعبيرية فقط (يجب أن يحتوي على حرف عربي/إنكليزي أو رقم)
      if (!/[A-Za-z\u0600-\u06FF0-9]/.test(t)) return false;
      if (/مشاهدة|قائمة التشغيل على يوتيوب|فتح|شاهد الآن/i.test(t)) return false;
      return true;
    });

    // 3) البحث عن الوسم (Badge) مثل "12 فيديو" أو "قائمة تشغيل"
    let badgeEl = leafNodes.find(function (el) {
      const t = (el.textContent || '').trim();
      return /فيديو|فيديوهات|درس|دروس|قائمة|كورس|ساعة|محاضرة/i.test(t) && t.length <= 24;
    });
    if (badgeEl) {
      badgeEl.textContent = badge;
    }

    // 4) استبعاد الوسم وتحديد العنوان والوصف بدقة
    const textCandidates = leafNodes.filter(function (el) {
      return el !== badgeEl;
    });

    let titleEl = card.querySelector('h3, h4, .title, .card-title, .yt-title, strong');
    if (!titleEl || titleEl === badgeEl) {
      titleEl = textCandidates[0] || null;
    }
    if (titleEl) {
      titleEl.textContent = title;
    }

    let descEl = card.querySelector('p, .desc, .subtitle, .yt-desc');
    if (!descEl || descEl === titleEl || descEl === badgeEl) {
      descEl = textCandidates.find(function (el) {
        return el !== titleEl;
      }) || null;
    }
    if (descEl) {
      descEl.textContent = desc;
    }
  }

  function renderRemoteYouTubeCards() {
    try {
      const courses = window._nkRemoteYtCourses || [];
      if (!courses.length) return;

      const headings = Array.from(document.querySelectorAll('h2, h3, h4, div')).filter(function (el) {
        if (el.children.length > 2) return false;
        const txt = (el.textContent || '').trim();
        return txt.includes('كورسات البرامج الهندسية') || txt.includes('مواد كلية الهندسة المدنية');
      });

      if (!headings.length) return;

      headings.forEach(function (head) {
        const txt = (head.textContent || '').trim();
        const groupKey = txt.includes('كورسات البرامج الهندسية')
          ? 'يوتيوب — برامج وتصميم'
          : 'يوتيوب — مواد الكلية';
        const grid = head.nextElementSibling;
        if (!grid) return;

        const groupCourses = courses.filter(function (c) {
          return c && c.subject === groupKey;
        });
        if (!groupCourses.length) return;

        groupCourses.forEach(function (item) {
          if (!item || !item.url) return;
          const cleanUrl = String(item.url).trim();
          const escapedUrl = (typeof CSS !== 'undefined' && CSS.escape)
            ? CSS.escape(cleanUrl)
            : cleanUrl.replace(/"/g, '\\"');
          if (grid.querySelector('[data-nk-yt-url="' + escapedUrl + '"]')) return;

          const parts = String(item.title || '').split(' | ');
          const title = (parts[0] || item.title || '').trim();
          const desc = (parts[1] || 'شروحات وتطبيقات عملية متكاملة.').trim();
          const badge = (parts[2] || 'قائمة تشغيل').trim();

          // منع تكرار بطاقة بنفس العنوان في نفس القسم
          const alreadyHasTitle = Array.from(grid.children).some(function (ch) {
            return ch.getAttribute('data-nk-yt-title') === title;
          });
          if (alreadyHasTitle) return;

          const template = grid.firstElementChild;
          let card;

          if (template && !template.hasAttribute('data-nk-yt-url')) {
            card = template.cloneNode(true);
            card.setAttribute('data-nk-yt-url', cleanUrl);
            card.setAttribute('data-nk-yt-title', title);
            applyCardContentSmart(card, title, desc, badge, cleanUrl);
          } else {
            card = document.createElement('div');
            card.setAttribute('data-nk-yt-url', cleanUrl);
            card.setAttribute('data-nk-yt-title', title);
            card.style.cssText =
              'background:var(--surface,#111b2a);border:1px solid var(--border,rgba(148,163,184,0.2));' +
              'border-radius:16px;padding:18px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;';
            card.innerHTML =
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">' +
              '<h4 style="margin:0;font-size:15px;font-weight:900;">' + escapeHtml(title) + '</h4>' +
              '<span style="background:#fee2e2;color:#dc2626;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;">' + escapeHtml(badge) + '</span>' +
              '</div>' +
              '<p style="margin:0;font-size:12.5px;opacity:0.8;">' + escapeHtml(desc) + '</p>' +
              '<a href="' + escapeHtml(cleanUrl) + '" target="_blank" rel="noopener" style="display:block;text-align:center;padding:9px 14px;border-radius:999px;background:rgba(220,38,38,0.12);color:#ef4444;font-weight:800;font-size:12.5px;text-decoration:none;">مشاهدة قائمة التشغيل على يوتيوب ↗</a>';
          }

          grid.appendChild(card);
        });
      });
    } catch (e) {}
  }

  /* =========================================================================
     3) تنظيف العبارات الإدارية والتقنية تلقائياً في كامل التطبيق
     ========================================================================= */
  const TEXT_SANITIZE_RULES = [
    {
      match: /مكان مخصص لرابط قناة التلغرام|يتفعّل تلقائياً فور إضافة الرابط في شيت المحاضرات/i,
      replace: 'سيتم إضافة رابط قناة التلغرام الخاصة بهذه المادة قريباً.'
    },
    {
      match: /لا توجد ملفات إضافية مرفوعة حالياً.*شيت المحاضرات|يمكنك إضافة أي ملف PDF أو رابط من شيت المحاضرات/i,
      replace: 'سيتم رفع ملفات ونوط هذه المادة قريباً.'
    },
    {
      match: /شيت المحاضرات السحابي|شيت المحاضرات|من شيت المحاضرات|في شيت المحاضرات/i,
      replace: 'سيتم تحديث المحتوى وإضافته قريباً.'
    },
    {
      match: /مكان مخصص لرابط|يتفعّل تلقائياً فور إضافة الرابط/i,
      replace: 'سيتم تفعيل هذا الرابط قريباً.'
    }
  ];

  function sanitizeUserFacingTexts() {
    try {
      if (!document.body) return;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent) continue;
        const tag = parent.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'INPUT') continue;

        const val = (node.nodeValue || '').trim();
        if (!val || val.length < 10) continue;

        for (let i = 0; i < TEXT_SANITIZE_RULES.length; i++) {
          if (TEXT_SANITIZE_RULES[i].match.test(val)) {
            node.nodeValue = TEXT_SANITIZE_RULES[i].replace;
            break;
          }
        }
      }
    } catch (e) {}
  }

  function startUiObserver() {
    if (window._nkUiObserver || !document.body) return;
    let timer = null;
    window._nkUiObserver = new MutationObserver(function () {
      sanitizeUserFacingTexts();
      clearTimeout(timer);
      timer = setTimeout(function () {
        hookLecturesSync();
        renderRemoteYouTubeCards();
      }, 120);
    });
    window._nkUiObserver.observe(document.body, { childList: true, subtree: true });
  }

  /* =========================================================================
     4) نظام الإشعارات الفورية + الفحص الفوري للحظر وتسجيل الخروج
     ========================================================================= */
  function findAppsScriptUrl() {
    const candidates = [
      window.ADMIN_API_URL,
      window.SCRIPT_URL,
      window.APPS_SCRIPT_URL,
      window.API_URL,
      window.BACKEND_URL
    ];
    for (let i = 0; i < candidates.length; i++) {
      if (typeof candidates[i] === 'string' && candidates[i].indexOf('script.google.com/macros/s/') >= 0) {
        return candidates[i].trim();
      }
    }
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const v = localStorage.getItem(localStorage.key(i)) || '';
        if (v.indexOf('https://script.google.com/macros/s/') === 0) {
          return v.trim();
        }
      }
    } catch (e) {}

    try {
      const scripts = document.querySelectorAll('script');
      for (let i = 0; i < scripts.length; i++) {
        const txt = scripts[i].textContent || '';
        const m = txt.match(/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/);
        if (m && m[0]) return m[0];
      }
    } catch (e) {}

    return '';
  }

  function getLocalDeviceSession() {
    const info = { deviceId: '', code: '', phone: '' };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const v = (localStorage.getItem(k) || '').trim();
        if (!v) continue;

        if (!info.deviceId && /device|dev_?id|fingerprint|fp/i.test(k) && v.length >= 4 && v.length <= 120) {
          info.deviceId = v;
        }
        if (!info.code && /code|activation|pass/i.test(k) && !/admin/i.test(k) && v.length >= 3 && v.length <= 64) {
          info.code = v;
        }
        if (!info.phone && /phone|mobile|whatsapp|wa/i.test(k) && v.length >= 6 && v.length <= 32) {
          info.phone = v;
        }

        if (v.charAt(0) === '{' && v.charAt(v.length - 1) === '}') {
          try {
            const obj = JSON.parse(v);
            if (obj && typeof obj === 'object') {
              if (!info.deviceId && obj.deviceId) info.deviceId = String(obj.deviceId);
              if (!info.code && obj.code) info.code = String(obj.code);
              if (!info.phone && obj.phone) info.phone = String(obj.phone);
            }
          } catch (e2) {}
        }
      }
    } catch (e) {}
    return info;
  }

  /**
   * مسح جلسة الدخول فقط مع الحفاظ الكامل على المشاريع المحفوظة والألوان
   */
  function clearLoginSessionOnly(resetDeviceForRelogin) {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        if (/project|saved|calc|work|theme|color|dark|brand/i.test(k)) {
          continue;
        }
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

  function enforceInstantKickOrBan(type, customMsg) {
    if (isSessionBlocked) return;
    isSessionBlocked = true;

    const isBan = (type === 'BAN');
    const session = getLocalDeviceSession();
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
    } catch (err) {}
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
