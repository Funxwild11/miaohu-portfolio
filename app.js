(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 目录覆盖层 ---------- */
  var burger = document.querySelector('.burger');
  var menu = document.querySelector('.menu');
  if (burger && menu) {
    var setOpen = function (v) {
      menu.hidden = !v;
      burger.classList.toggle('x', v);
      burger.setAttribute('aria-expanded', v ? 'true' : 'false');
      document.documentElement.style.overflow = v ? 'hidden' : '';
    };
    setOpen(false);
    burger.addEventListener('click', function () { setOpen(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target === menu) setOpen(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setOpen(false); });
  }

  /* ---------- 顶栏状态：首图上透明，滚过之后变实 ---------- */
  var nav = document.querySelector('.nav');
  var shot = document.querySelector('.hero-shot');
  var shotImg = shot && shot.querySelector('img');
  if (nav) {
    var ticking = false;
    var apply = function () {
      var y = window.pageYOffset;
      if (shot) nav.classList.toggle('over', y < shot.offsetHeight - 64);
      nav.classList.toggle('solid', y > 12);
      if (shotImg && !reduce) {
        var h = shot.offsetHeight;
        shotImg.style.transform = y < h
          ? 'translate3d(0,' + (y * 0.16).toFixed(1) + 'px,0) scale(1.1)'
          : 'translate3d(0,' + (h * 0.16).toFixed(1) + 'px,0) scale(1.1)';
      }
      ticking = false;
    };
    if (shotImg && !reduce) shotImg.style.transform = 'scale(1.1)';
    apply();
    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(apply); }
    }, { passive: true });
    addEventListener('resize', apply, { passive: true });
  }

  /* ---------- 页内灯箱 ----------
     作品页嵌在 sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock"
     的 iframe 里，没有 allow-popups，target="_blank" 一律无效，所以放大改在页内完成。 */
  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.innerHTML = '<button class="x" type="button" aria-label="关闭">×</button>' +
                 '<img alt=""><div class="cap"></div>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.cap');

  function openLB(src, cap) {
    lbImg.setAttribute('src', src);
    lbCap.textContent = cap || '';
    lb.setAttribute('data-open', '');
    document.documentElement.style.overflow = 'hidden';
  }
  function closeLB() {
    lb.removeAttribute('data-open');
    lbImg.removeAttribute('src');
    document.documentElement.style.overflow = '';
  }
  lb.addEventListener('click', closeLB);
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLB(); });

  function capOf(el) {
    var fc = el.closest('figure') && el.closest('figure').querySelector('figcaption span');
    return fc ? fc.textContent : '';
  }

  /* 提示条 */
  var toast = document.createElement('div');
  toast.className = 'copied';
  document.body.appendChild(toast);
  var tTimer;
  function say(msg) {
    toast.textContent = msg;
    toast.setAttribute('data-on', '');
    clearTimeout(tTimer);
    tTimer = setTimeout(function () { toast.removeAttribute('data-on'); }, 1800);
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var a = e.target.closest('figcaption a');
    if (a && /\.(jpg|png)$/i.test(a.getAttribute('href') || '')) {
      e.preventDefault();
      openLB(a.getAttribute('href'), capOf(a));
      return;
    }
    var img = e.target.closest('figure img');
    if (img) { e.preventDefault(); openLB(img.getAttribute('src'), capOf(img)); return; }

    /* 邮箱：沙箱里 mailto 也会被拦，改成点击复制 */
    var m = e.target.closest('a[href^="mailto:"]');
    if (m) {
      var addr = m.getAttribute('href').replace(/^mailto:/, '');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        e.preventDefault();
        navigator.clipboard.writeText(addr).then(
          function () { say('邮箱已复制：' + addr); },
          function () { say(addr); }
        );
      }
    }
  });

  /* ---------- 滚动入场 ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var sel = 'section.step, .brief-row, figure, .mq-i, .card, .statement, .about, .cv > li, .hero > *';
    var els = [].slice.call(document.querySelectorAll(sel));
    els.forEach(function (el) { el.classList.add('rv'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.04 });
    els.forEach(function (el) { io.observe(el); });
    // 首屏内容立即显示，不等滚动
    requestAnimationFrame(function () {
      els.forEach(function (el) {
        if (el.getBoundingClientRect().top < innerHeight * 0.9) el.classList.add('in');
      });
    });
  }
})();
