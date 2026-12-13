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
                 '<img alt=""><div class="cap"></div>' +
                 '<div class="hint">滚轮缩放　按住拖动　Esc 关闭<span class="z"></span></div>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.cap'),
      lbZ = lb.querySelector('.hint .z');

  /* 缩放：滚轮以光标所在的点为中心放大，放大后按住可拖动 */
  var zS = 1, zX = 0, zY = 0, zDrag = false, zMoved = false, zPX = 0, zPY = 0;
  function zClamp() {
    /* 只拦住把图整个拖出画面：两边各至少留 80px 可见。
       不能按「图比视窗大出多少」来算——低倍数时图比视窗窄，那样会把位移归零，光标定位就失准了。 */
    var w = lbImg.offsetWidth * zS, h = lbImg.offsetHeight * zS;
    var mx = (w + innerWidth) / 2 - 80, my = (h + innerHeight) / 2 - 80;
    zX = Math.min(mx, Math.max(-mx, zX));
    zY = Math.min(my, Math.max(-my, zY));
  }
  function zApply() {
    lbImg.style.transform = 'translate(' + zX + 'px,' + zY + 'px) scale(' + zS + ')';
    lbImg.style.cursor = zS > 1 ? (zDrag ? 'grabbing' : 'grab') : 'zoom-out';
    lbZ.textContent = zS > 1 ? '　' + Math.round(zS * 100) + '%' : '';
    if (zS > 1) lb.setAttribute('data-zoom', ''); else lb.removeAttribute('data-zoom');
  }
  function zReset() { zS = 1; zX = 0; zY = 0; zDrag = false; zMoved = false; zApply(); }

  lb.addEventListener('wheel', function (e) {
    if (!lb.hasAttribute('data-open')) return;
    e.preventDefault();
    var r = lbImg.getBoundingClientRect();
    var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    var prev = zS;
    zS = Math.min(8, Math.max(1, zS * Math.exp(-e.deltaY * 0.0018)));
    if (zS === prev) return;
    if (zS === 1) { zX = 0; zY = 0; zMoved = false; }   /* 回到 1 倍，点击恢复为关闭 */
    else { var k = zS / prev; zX -= dx * (k - 1); zY -= dy * (k - 1); zClamp(); }
    zApply();
  }, { passive: false });

  lbImg.addEventListener('pointerdown', function (e) {
    if (zS <= 1) return;
    zDrag = true; zMoved = false;
    zPX = e.clientX - zX; zPY = e.clientY - zY;
    if (lbImg.setPointerCapture) { try { lbImg.setPointerCapture(e.pointerId); } catch (err) {} }
    zApply(); e.preventDefault();
  });
  lbImg.addEventListener('pointermove', function (e) {
    if (!zDrag) return;
    zX = e.clientX - zPX; zY = e.clientY - zPY; zMoved = true; zClamp(); zApply();
  });
  ['pointerup', 'pointercancel'].forEach(function (t) {
    lbImg.addEventListener(t, function () { if (zDrag) { zDrag = false; zApply(); } });
  });

  function openLB(src, cap) {
    lbImg.setAttribute('src', src);
    lbCap.textContent = cap || '';
    lb.setAttribute('data-open', '');
    zReset();
    document.documentElement.style.overflow = 'hidden';
  }
  function closeLB() {
    lb.removeAttribute('data-open');
    lbImg.removeAttribute('src');
    zReset();
    document.documentElement.style.overflow = '';
  }
  lb.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.x')) { closeLB(); return; }  /* 关闭按钮始终有效 */
    if (zMoved) { zMoved = false; return; }          /* 刚拖动过，不当作点击 */
    if (zS > 1 && e.target === lbImg) return;        /* 放大状态下点图不关闭 */
    closeLB();
  });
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
