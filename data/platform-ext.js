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

  // تفعيل فوري عند تحميل الملف
  registerExtraTools();
  hookLecturesSync();
  sanitizeUserFacingTexts();
  startUiObserver();

  // ضمان إضافي عند اكتمال تحميل الصفحة
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      registerExtraTools();
      hookLecturesSync();
      sanitizeUserFacingTexts();
      startUiObserver();
    });
  }
})();
