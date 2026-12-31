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
   * -----------------------------------------------------------------------
   * 1) سجل الأدوات الهندسية المستقبلية (أضف أي أداة جديدة هنا مستقبلاً)
   * -----------------------------------------------------------------------
   */
  const EXTRA_TOOLS = [];

  function registerExtraTools() {
    try {
      if (!EXTRA_TOOLS.length) return;
      if (Array.isArray(window.TOOLS)) {
        EXTRA_TOOLS.forEach(function (tool) {
          const exists = window.TOOLS.some(function (t) {
            return t && t.id === tool.id;
          });
          if (!exists) {
            window.TOOLS.push(tool);
          }
        });
      }
    } catch (err) {
      console.warn('[NK-Ext] تعذر تسجيل الأدوات الإضافية:', err);
    }
  }

  /**
   * -----------------------------------------------------------------------
   * 2) ربط مزامنة المحاضرات وفصل قوائم تشغيل اليوتيوب للقسم 1
   * -----------------------------------------------------------------------
   */
  window._nkRemoteYtCourses = window._nkRemoteYtCourses || [];

  function hookLecturesSync() {
    try {
      if (window._nkLecturesHooked) return;
      if (typeof window.mergeRemoteLectures !== 'function') return;

      const originalMerge = window.mergeRemoteLectures;
      window.mergeRemoteLectures = function (lectures) {
        const list = Array.isArray(lectures) ? lectures : [];
        const ytCourses = list.filter(function (item) {
          return item && String(item.type || '').trim() === 'كورس يوتيوب';
        });
        const regularLectures = list.filter(function (item) {
          return !item || String(item.type || '').trim() !== 'كورس يوتيوب';
        });

        syncRemoteYouTubeCourses(ytCourses);
        return originalMerge.call(this, regularLectures);
      };

      window._nkLecturesHooked = true;
    } catch (err) {
      console.warn('[NK-Ext] تعذر ربط دالة مزامنة المحاضرات:', err);
    }
  }

  function syncRemoteYouTubeCourses(courses) {
    window._nkRemoteYtCourses = Array.isArray(courses) ? courses : [];
    renderRemoteYouTubeCards();
    startUiObserver();
  }

  /**
   * -----------------------------------------------------------------------
   * 3) تنظيف شامل للعبارات التقنية والإدارية في كامل التطبيق
   * -----------------------------------------------------------------------
   */
  const ADMIN_TEXT_PATTERN = /(شيت المحاضرات|الشيت السحابي|مكان مخصص لرابط|يمكنك إضافة أي ملف|يتفعّل تلقائياً فور إضافة|يتفعل تلقائيا فور إضافة|Google Sheet|Apps Script|من شيت )/i;

  function sanitizeUserFacingTexts() {
    try {
      if (!document.body || typeof document.createTreeWalker !== 'function') return;

      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode: function (node) {
            const parent = node.parentElement;
            if (!parent) return NodeFilter.FILTER_REJECT;
            const tag = parent.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'INPUT') {
              return NodeFilter.FILTER_REJECT;
            }
            const val = node.nodeValue || '';
            return ADMIN_TEXT_PATTERN.test(val) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
          }
        }
      );

      const nodesToClean = [];
      let current;
      while ((current = walker.nextNode())) {
        nodesToClean.push(current);
      }

      nodesToClean.forEach(function (textNode) {
        const raw = (textNode.nodeValue || '').trim();
        let replacement = 'سيتم إضافة هذا المحتوى وتحديثه قريباً.';

        if (/تلغرام|تليجرام|telegram/i.test(raw)) {
          replacement = 'سيتم إضافة رابط قناة التلغرام الخاصة بهذه المادة قريباً.';
        } else if (/لا توجد ملفات|ملفات إضافية|ملف\s*PDF/i.test(raw)) {
          replacement = 'سيتم رفع ملفات ونوط هذه المادة قريباً.';
        }

        if (textNode.nodeValue !== replacement) {
          textNode.nodeValue = replacement;
        }
      });
    } catch (err) {
      console.warn('[NK-Ext] تعذر تنظيف النصوص:', err);
    }
  }

  /**
   * -----------------------------------------------------------------------
   * 4) توليد وحقن بطاقات قوائم التشغيل في القسم 1 بنفس تصميم البطاقات الأصلية
   * -----------------------------------------------------------------------
   */
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function populateClonedCard(card, title, desc, badge, url) {
    const linkEl = card.tagName === 'A' ? card : card.querySelector('a');
    if (linkEl) {
      linkEl.setAttribute('href', url);
      linkEl.setAttribute('target', '_blank');
      linkEl.setAttribute('rel', 'noopener');
    }

    const leafElements = Array.from(card.querySelectorAll('*')).filter(function (el) {
      if (linkEl && (el === linkEl || linkEl.contains(el))) return false;
      if (el.tagName === 'SVG' || el.tagName === 'PATH' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') {
        return false;
      }
      const hasElementChildren = el.children && el.children.length > 0;
      const text = (el.textContent || '').trim();
      return !hasElementChildren && text.length > 0;
    });

    const badgeEl = leafElements.find(function (el) {
      const txt = (el.textContent || '').trim();
      return txt.length <= 28 && /فيديو|فيديوهات|قائمة|درس|دروس/i.test(txt);
    });
    if (badgeEl) {
      badgeEl.textContent = badge;
    }

    const contentEls = leafElements.filter(function (el) {
      return el !== badgeEl;
    });

    const titleEl = contentEls.find(function (el) {
      return /^(H1|H2|H3|H4|H5|STRONG|B)$/.test(el.tagName) || /title|heading/i.test(el.className || '');
    }) || contentEls[0];

    const descEl = contentEls.find(function (el) {
      return el !== titleEl && (/^(P|SMALL)$/.test(el.tagName) || /desc|sub|meta|body/i.test(el.className || ''));
    }) || contentEls.find(function (el) {
      return el !== titleEl;
    });

    if (titleEl) titleEl.textContent = title;
    if (descEl) descEl.textContent = desc;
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
          const url = String(item.url || '').trim();
          if (!url) return;

          const alreadyExists = Array.from(grid.querySelectorAll('[data-nk-yt-url]')).some(function (el) {
            return el.getAttribute('data-nk-yt-url') === url;
          });
          if (alreadyExists) return;

          const parts = String(item.title || '').split(' | ');
          const title = (parts[0] || item.title || '').trim();
          const desc = (parts[1] || 'شروحات وتطبيقات عملية متكاملة.').trim();
          const badge = (parts[2] || 'قائمة تشغيل').trim();

          const template = Array.from(grid.children).find(function (child) {
            return !child.hasAttribute('data-nk-yt-url');
          });

          let card;
          if (template) {
            card = template.cloneNode(true);
            card.setAttribute('data-nk-yt-url', url);
            populateClonedCard(card, title, desc, badge, url);
          } else {
            card = document.createElement('div');
            card.setAttribute('data-nk-yt-url', url);
            card.style.cssText =
              'background:var(--surface,#111b2a);border:1px solid var(--border,rgba(148,163,184,0.2));' +
              'border-radius:16px;padding:18px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;';
            card.innerHTML =
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">' +
              '<h4 style="margin:0;font-size:15px;font-weight:900;">' + escapeHtml(title) + '</h4>' +
              '<span style="background:#fee2e2;color:#dc2626;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;">' + escapeHtml(badge) + '</span>' +
              '</div>' +
              '<p style="margin:0;font-size:12.5px;opacity:0.8;">' + escapeHtml(desc) + '</p>' +
              '<a href="' + escapeHtml(url) + '" target="_blank" rel="noopener" style="display:block;text-align:center;padding:9px 14px;border-radius:999px;background:rgba(220,38,38,0.12);color:#ef4444;font-weight:800;font-size:12.5px;text-decoration:none;">مشاهدة قائمة التشغيل على يوتيوب ↗</a>';
          }

          grid.appendChild(card);
        });
      });
    } catch (err) {
      console.warn('[NK-Ext] تعذر حقن بطاقات اليوتيوب:', err);
    }
  }

  /**
   * -----------------------------------------------------------------------
   * 5) مراقب موحّد وخفيف للواجهة (تنظيف النصوص + حقن بطاقات اليوتيوب)
   * -----------------------------------------------------------------------
   */
  function startUiObserver() {
    if (window._nkYtObserver || !document.body) return;
    let timer = null;
    window._nkYtObserver = new MutationObserver(function () {
      sanitizeUserFacingTexts();
      clearTimeout(timer);
      timer = setTimeout(renderRemoteYouTubeCards, 120);
    });
    window._nkYtObserver.observe(document.body, { childList: true, subtree: true });
  }

  /**
   * -----------------------------------------------------------------------
   * 6) نظام الإشعارات الفورية + الفحص الفوري للحظر وتسجيل الخروج
   * -----------------------------------------------------------------------
   */
  const ANNOUNCE_DISMISSED_KEY = 'nk_dismissed_live_announce';
  let currentAnnouncementText = '';
  let cachedScriptUrl = '';
  let cachedInitialQuery = '';
  let isSessionBlocked = false;

  function findAppsScriptUrl() {
    if (cachedScriptUrl) return cachedScriptUrl;
    const regex = /https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/;

    try {
      if (window.performance && typeof window.performance.getEntriesByType === 'function') {
        const entries = window.performance.getEntriesByType('resource') || [];
        for (let i = 0; i < entries.length; i++) {
          const fullUrl = String(entries[i].name || '');
          const match = fullUrl.match(regex);
          if (match) {
            cachedScriptUrl = match[0];
            const qIdx = fullUrl.indexOf('?');
            if (qIdx >= 0) cachedInitialQuery = fullUrl.slice(qIdx + 1);
            return cachedScriptUrl;
          }
        }
      }
    } catch (e) {}

    try {
      const scripts = document.scripts || [];
      for (let i = 0; i < scripts.length; i++) {
        const txt = scripts[i].textContent || '';
        const match = txt.match(regex);
        if (match) {
          cachedScriptUrl = match[0];
          return cachedScriptUrl;
        }
      }
    } catch (e) {}

    return '';
  }

  /**
   * قراءة بصمة الجهاز (deviceId) والكود ورقم الهاتف من كل المصادر المحتملة
   */
  function getLocalDeviceSession() {
    let deviceId = '';
    let code = '';
    let phone = '';

    // 1) محاولة الالتقاط من استعلام الاتصال الأولي لـ index.html
    try {
      if (cachedInitialQuery) {
        const sp = new URLSearchParams(cachedInitialQuery);
        deviceId = (sp.get('deviceId') || sp.get('device_id') || sp.get('devId') || '').trim();
        code = (sp.get('code') || '').trim();
        phone = (sp.get('phone') || '').trim();
      }
    } catch (e) {}

    // 2) البحث الشامل في localStorage (سلاسل نصية أو كائنات JSON)
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const v = localStorage.getItem(k) || '';
        if (!v) continue;

        if (!deviceId && /(device|dev_?id|fingerprint|fp)/i.test(k) && v.charAt(0) !== '{' && v.length >= 5 && v.length <= 140) {
          deviceId = v.trim();
        }
        if (!code && /(^|_)code$/i.test(k) && v.charAt(0) !== '{' && v.length >= 3 && v.length <= 60) {
          code = v.trim();
        }

        if (v.charAt(0) === '{') {
          try {
            const obj = JSON.parse(v);
            if (obj && typeof obj === 'object') {
              if (!deviceId) {
                const cand = obj.deviceId || obj.device_id || obj.devId || obj.device;
                if (typeof cand === 'string' && cand.trim().length >= 5) deviceId = cand.trim();
              }
              if (!code && typeof obj.code === 'string' && obj.code.trim()) {
                code = obj.code.trim();
              }
              if (!phone && typeof obj.phone === 'string' && obj.phone.trim()) {
                phone = obj.phone.trim();
              }
            }
          } catch (e) {}
        }
      }
    } catch (e) {}

    return { deviceId: deviceId, code: code, phone: phone };
  }

  /**
   * مسح جلسة الدخول فقط مع الحفاظ الكامل على المشاريع المحفوظة وبصمة الجهاز والألوان
   */
  function clearLoginSessionOnly() {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        // نحافظ على المشاريع المحفوظة، الألوان، الثيم، وبصمة الجهاز
        if (/project|saved|calc|work|theme|color|dark|brand|device|dev_?id/i.test(k)) {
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

    clearLoginSessionOnly();

    const isBan = (type === 'BAN');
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
