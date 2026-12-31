/**
 * =========================================================================
 * ملف الإضافات والربط المستقل — منصة المهندس نورس فواز كرديش معراوي
 * المسار: data/platform-ext.js
 * =========================================================================
 * الوظائف:
 * 1) تسجيل الأدوات الهندسية المستقبلية تلقائياً بدون تعديل index.html.
 * 2) ربط قوائم تشغيل اليوتيوب القادمة من تطبيق الأدمن وعرضها في القسم 1
 *    بنفس تصميم وألوان البطاقات الأصلية 100%.
 * 3) تنظيف شامل لأي عبارات إدارية أو تقنية (مثل: شيت المحاضرات، مكان مخصص...)
 *    واستبدالها بعبارات احترافية مناسبة للطلاب تلقائياً.
 * =========================================================================
 */
(function () {
  'use strict';

  /**
   * -----------------------------------------------------------------------
   * 1) سجل الأدوات الهندسية المستقبلية (أضف أي أداة جديدة هنا مستقبلاً)
   * -----------------------------------------------------------------------
   * مثال عند إضافة أداة جديدة لاحقاً:
   * {
   *   id: 'quantities-calc',
   *   section: 'quick',
   *   title: 'حاسبة الكميات والمواد السريعة',
   *   subtitle: 'حساب كميات البيتون والحديد والبلوك والزريقة بدقة.',
   *   badge: 'جديد',
   *   url: 'tools/quantities-calc.html'
   * }
   */
  const EXTRA_TOOLS = [];

  /**
   * دمج الأدوات الإضافية داخل مصفوفة TOOLS الأصلية في التطبيق إن وُجدت
   */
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

        // حفظ قوائم اليوتيوب وعرضها في القسم 1
        syncRemoteYouTubeCourses(ytCourses);

        // تمرير باقي المحاضرات للدالة الأصلية في index.html
        return originalMerge.call(this, regularLectures);
      };

      window._nkLecturesHooked = true;
    } catch (err) {
      console.warn('[NK-Ext] تعذر ربط دالة مزامنة المحاضرات:', err);
    }
  }

  /**
   * حفظ قوائم اليوتيوب ومراقبة الواجهة لحقن البطاقات فور فتح القسم 1
   */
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

  /**
   * استبدال النصوص داخل البطاقة المستنسخة بدقة مهما كان نوع الوسوم (div / h3 / p / span)
   */
  function populateClonedCard(card, title, desc, badge, url) {
    // 1) تحديث الرابط
    const linkEl = card.tagName === 'A' ? card : card.querySelector('a');
    if (linkEl) {
      linkEl.setAttribute('href', url);
      linkEl.setAttribute('target', '_blank');
      linkEl.setAttribute('rel', 'noopener');
    }

    // 2) جمع كل العناصر النصية الورقية داخل البطاقة باستثناء زر الرابط
    const leafElements = Array.from(card.querySelectorAll('*')).filter(function (el) {
      if (linkEl && (el === linkEl || linkEl.contains(el))) return false;
      if (el.tagName === 'SVG' || el.tagName === 'PATH' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') {
        return false;
      }
      // عنصر ورقي يحتوي على نص مباشر بدون أبناء عنصريين
      const hasElementChildren = el.children && el.children.length > 0;
      const text = (el.textContent || '').trim();
      return !hasElementChildren && text.length > 0;
    });

    // 3) تحديد وسم عدد الفيديوهات (Badge)
    let badgeEl = leafElements.find(function (el) {
      const txt = (el.textContent || '').trim();
      return txt.length <= 28 && /فيديو|فيديوهات|قائمة|درس|دروس/i.test(txt);
    });
    if (badgeEl) {
      badgeEl.textContent = badge;
    }

    // 4) العناصر المتبقية هي العنوان والوصف
    const contentEls = leafElements.filter(function (el) {
      return el !== badgeEl;
    });

    let titleEl = contentEls.find(function (el) {
      return /^(H1|H2|H3|H4|H5|STRONG|B)$/.test(el.tagName) || /title|heading/i.test(el.className || '');
    }) || contentEls[0];

    let descEl = contentEls.find(function (el) {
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

          // تجنب تكرار نفس البطاقة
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
   * 6) نظام الإشعارات والإعلانات الفورية (تظهر بدون تحديث وبنفس لون التطبيق)
   * -----------------------------------------------------------------------
   */
  const ANNOUNCE_DISMISSED_KEY = 'nk_dismissed_live_announce';
  let currentAnnouncementText = '';
  let cachedScriptUrl = '';

  /**
   * استخراج رابط سيرفر Google Apps Script تلقائياً من التطبيق بدون تعديل index.html
   */
  function findAppsScriptUrl() {
    if (cachedScriptUrl) return cachedScriptUrl;
    const regex = /https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/;

    // 1) البحث في طلبات الشبكة المنفّذة مسبقاً
    try {
      if (window.performance && typeof window.performance.getEntriesByType === 'function') {
        const entries = window.performance.getEntriesByType('resource') || [];
        for (let i = 0; i < entries.length; i++) {
          const match = String(entries[i].name || '').match(regex);
          if (match) {
            cachedScriptUrl = match[0];
            return cachedScriptUrl;
          }
        }
      }
    } catch (e) {}

    // 2) البحث في سكربتات الصفحة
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
   * حقن تنسيقات بطاقة الإشعار المرتبطة مباشرة بمتغيرات لون التطبيق (--brand)
   */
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

  /**
   * إظهار أو تحديث أو إخفاء الإشعار الفوري في الواجهة
   */
  function renderLiveAnnouncement(text) {
    const cleanText = String(text || '').trim();
    const existing = document.getElementById('nk-live-announce-box');

    // إذا قام الأدمن بمسح الإعلان، يُخفى فوراً
    if (!cleanText) {
      currentAnnouncementText = '';
      if (existing) existing.remove();
      return;
    }

    // لا يُعاد إظهاره إذا أغلقه المستخدم بنفس النص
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
   * فحص دوري خفيف لجلب أي إعلان جديد من السيرفر فوراً بدون تحديث الصفحة
   */
  async function checkLiveAnnouncement() {
    try {
      if (document.visibilityState === 'hidden') return;
      const url = findAppsScriptUrl();
      if (!url) return;

      const sep = url.indexOf('?') >= 0 ? '&' : '?';
      const res = await fetch(url + sep + 'nk_live=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.announcement !== 'undefined') {
        renderLiveAnnouncement(data.announcement);
      }
    } catch (err) {
      // تجاهل أخطاء الشبكة المؤقتة بهدوء
    }
  }

  function startLiveAnnouncementSync() {
    if (window._nkAnnouncePolling) return;
    window._nkAnnouncePolling = true;

    // فحص أولي بعد تحميل الصفحة بلحظات
    setTimeout(checkLiveAnnouncement, 2500);

    // فحص تلقائي كل 35 ثانية أثناء فتح التطبيق
    setInterval(checkLiveAnnouncement, 35000);

    // فحص فوري عند عودة المستخدم للتبويب
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        checkLiveAnnouncement();
      }
    });
  }

  // تفعيل فوري عند تحميل الملف
  registerExtraTools();
  hookLecturesSync();
  sanitizeUserFacingTexts();
  startUiObserver();
  startLiveAnnouncementSync();

  // ضمان إضافي عند اكتمال تحميل الصفحة
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      registerExtraTools();
      hookLecturesSync();
      sanitizeUserFacingTexts();
      startUiObserver();
      startLiveAnnouncementSync();
    });
  }
})();
