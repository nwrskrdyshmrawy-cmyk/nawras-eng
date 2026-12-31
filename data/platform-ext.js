/**
 * =========================================================================
 * ملف الإضافات والربط المستقل — منصة المهندس نورس كرديش معراوي
 * المسار في المستودع: data/platform-ext.js
 * -------------------------------------------------------------------------
 * الهدف: فصل كل التحديثات والميزات الجديدة (مثل ربط قوائم اليوتيوب من الأدمن،
 * أو أي أدوات وميزات مستقبلية) في ملف خفيف مستقل حتى لا نضطر لتعديل
 * index.html الضخم مستقبلاً.
 * =========================================================================
 */

(function () {
  'use strict';

  /**
   * =========================================================================
   * 0) سجل الأدوات الهندسية الإضافية (تُضاف هنا مستقبلاً بدون تعديل index.html)
   * -------------------------------------------------------------------------
   * عند برمجة أي أداة جديدة ورفعها في مجلد tools/، نضيفها هنا كسطر واحد:
   * {
   *   id: 'quantities-calc',
   *   section: 'quick',
   *   title: 'حاسبة الكميات والمواد السريعة',
   *   subtitle: 'حساب الإسمنت والرمل والبحص والحديد بسرعة',
   *   badge: 'جديد',
   *   url: 'tools/quantities-calc.html'
   * }
   * =========================================================================
   */
  const EXTRA_TOOLS = [
    // أضف أي أداة جديدة هنا مستقبلاً
  ];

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
    } catch (err) {
      console.warn('[NK-Ext] تعذر تسجيل الأدوات الإضافية:', err);
    }
  }

  // تخزين قوائم تشغيل اليوتيوب القادمة من تطبيق الأدمن
  window._nkRemoteYtCourses = window._nkRemoteYtCourses || [];

  /**
   * 1) ربط تلقائي وذكي بدالة mergeRemoteLectures الموجودة في index.html
   *    عندما يجلب التطبيق قائمة المحاضرات من السيرفر، نلتقط قوائم اليوتيوب
   *    ونوجّهها للقسم 1، ونمرّر باقي المحاضرات للدالة الأصلية للقسم 7 بدون أي تعديل.
   */
  function hookLecturesSync() {
    if (typeof window.mergeRemoteLectures !== 'function' || window._nkLecturesHooked) {
      return;
    }

    const originalMerge = window.mergeRemoteLectures;
    window._nkLecturesHooked = true;

    window.mergeRemoteLectures = function (lecturesList) {
      try {
        if (Array.isArray(lecturesList)) {
          const ytCourses = lecturesList.filter(function (l) {
            return l && l.type === 'كورس يوتيوب';
          });
          const regularLectures = lecturesList.filter(function (l) {
            return !l || l.type !== 'كورس يوتيوب';
          });

          // تشغيل عرض بطاقات اليوتيوب في القسم 1
          syncRemoteYouTubeCourses(ytCourses);

          // تمرير المحاضرات العادية فقط للدالة الأصلية في index.html
          return originalMerge.call(this, regularLectures);
        }
      } catch (err) {
        console.warn('[NK-Ext] خطأ غير حرج أثناء فرز المحاضرات:', err);
      }

      return originalMerge.apply(this, arguments);
    };
  }

  /**
   * 2) حفظ قوائم اليوتيوب ومراقبة الواجهة لحقن البطاقات فور فتح القسم 1
   */
  function syncRemoteYouTubeCourses(courses) {
    window._nkRemoteYtCourses = Array.isArray(courses) ? courses : [];
    renderRemoteYouTubeCards();

    if (!window._nkYtObserver && document.body) {
      let timer = null;
      window._nkYtObserver = new MutationObserver(function () {
        clearTimeout(timer);
        timer = setTimeout(renderRemoteYouTubeCards, 120);
      });
      window._nkYtObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  /**
   * 3) توليد وحقن بطاقات قوائم التشغيل في القسم 1 بنفس تصميم البطاقات الأصلية 100%
   */
  function renderRemoteYouTubeCards() {
    try {
      const courses = window._nkRemoteYtCourses || [];
      if (!courses.length) return;

      // البحث عن عناوين المجموعتين داخل القسم 1 (منصة اليوتيوب)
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
          if (!item.url) return;

          // منع تكرار نفس البطاقة إذا كانت موجودة مسبقاً
          const escapedUrl = typeof CSS !== 'undefined' && CSS.escape
            ? CSS.escape(item.url)
            : item.url.replace(/"/g, '\\"');
          if (grid.querySelector('[data-nk-yt-url="' + escapedUrl + '"]')) return;

          const parts = String(item.title || '').split(' | ');
          const title = (parts[0] || item.title || '').trim();
          const desc = (parts[1] || 'شروحات وتطبيقات عملية متكاملة.').trim();
          const badge = (parts[2] || 'قائمة تشغيل').trim();

          const template = grid.firstElementChild;
          let card;

          if (template && !template.hasAttribute('data-nk-yt-url')) {
            // استنساخ بطاقة أصلية لمطابقة الألوان والخطوط والظلال 100%
            card = template.cloneNode(true);
            card.setAttribute('data-nk-yt-url', item.url);

            const isLinkCard = card.tagName === 'A';
            const linkEl = isLinkCard ? card : card.querySelector('a');
            if (linkEl) {
              linkEl.href = item.url;
            } else {
              const btnEl = card.querySelector('button');
              if (btnEl) {
                btnEl.removeAttribute('onclick');
                btnEl.onclick = function (e) {
                  e.preventDefault();
                  window.open(item.url, '_blank', 'noopener');
                };
              }
            }

            // استخراج العناصر النصية النهائية داخل البطاقة (باستثناء زر المشاهدة)
            const leaves = Array.from(card.querySelectorAll('*')).filter(function (el) {
              if (el.children.length > 0) return false;
              if (!isLinkCard && linkEl && (el === linkEl || linkEl.contains(el))) return false;
              if (el.tagName === 'BUTTON' || el.closest('button')) return false;
              const t = (el.textContent || '').trim();
              if (!t || /مشاهدة قائمة التشغيل|يوتيوب\s*↗/i.test(t)) return false;
              return true;
            });

            // 1) تحديث وسم عدد الفيديوهات / قائمة التشغيل
            const badgeEl = leaves.find(function (el) {
              return /فيديو|فيديوهات|قائمة/i.test(el.textContent || '');
            });
            if (badgeEl) badgeEl.textContent = badge;

            // العناصر النصية المتبقية (العنوان + الوصف)
            const textNodes = leaves.filter(function (el) { return el !== badgeEl; });

            // 2) تحديث العنوان مهما كان نوع الوسم (h3/h4 أو div مخصص)
            const titleEl = textNodes.find(function (el) {
              return /^(H[1-6]|STRONG|B)$/.test(el.tagName) || /title|name|head/i.test(el.className || '');
            }) || textNodes[0];
            if (titleEl) {
              titleEl.textContent = title;
            }

            // 3) تحديث الوصف مهما كان نوع الوسم (p أو div مخصص)
            const descEl = textNodes.find(function (el) {
              return el !== titleEl && (el.tagName === 'P' || /desc|sub|text|body/i.test(el.className || ''));
            }) || textNodes.find(function (el) {
              return el !== titleEl;
            });
            if (descEl) {
              descEl.textContent = desc;
            }
          } else {
            // تصميم احتياطي مطابق في حال لم تتوفر بطاقة للاستنساخ
            card = document.createElement('div');
            card.setAttribute('data-nk-yt-url', item.url);
            card.style.cssText =
              'background:var(--surface, #111b2a);border:1px solid var(--border, rgba(148,163,184,0.2));' +
              'border-radius:16px;padding:18px;display:flex;flex-direction:column;justify-content:space-between;gap:12px;';

            const safeTitle = title.replace(/</g, '&lt;');
            const safeBadge = badge.replace(/</g, '&lt;');
            const safeDesc = desc.replace(/</g, '&lt;');
            const safeUrl = item.url.replace(/"/g, '&quot;');

            card.innerHTML =
              '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">' +
              '<h4 style="margin:0;font-size:15px;font-weight:900;">' + safeTitle + '</h4>' +
              '<span style="background:#fee2e2;color:#dc2626;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;">' + safeBadge + '</span>' +
              '</div>' +
              '<p style="margin:0;font-size:12.5px;opacity:0.8;">' + safeDesc + '</p>' +
              '<a href="' + safeUrl + '" target="_blank" rel="noopener" style="display:block;text-align:center;padding:9px 14px;border-radius:999px;background:rgba(220,38,38,0.12);color:#ef4444;font-weight:800;font-size:12.5px;text-decoration:none;">مشاهدة قائمة التشغيل على يوتيوب ↗</a>';
          }

          grid.appendChild(card);
        });
      });
    } catch (err) {
      console.warn('[NK-Ext] تعذر رسم بطاقات اليوتيوب:', err);
    }
  }

  // تفعيل الربط فوراً عند تحميل الملف
  registerExtraTools();
  hookLecturesSync();

  // ضمان إضافي عند اكتمال تحميل الصفحة
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      registerExtraTools();
      hookLecturesSync();
    });
  }
})();
