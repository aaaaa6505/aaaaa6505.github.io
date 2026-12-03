/* 復活號 網站共用互動（首頁與建置中頁面共用） */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktopNav = window.matchMedia('(min-width: 1024px)');
  var header = document.querySelector('.site-header');

  /* ---------- 頁首：捲動陰影、回到頂端 ---------- */
  var toTop = document.querySelector('.to-top');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (toTop) toTop.classList.toggle('is-visible', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      var main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
    });
  }

  /* ---------- 漢堡選單 ---------- */
  var menuToggle = document.querySelector('.menu-toggle');
  function setMenu(open) {
    if (!header || !menuToggle) return;
    header.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
    if (!open) closeAllSubs();
  }
  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
  }

  /* ---------- 下拉子選單（桌機 hover＋鍵盤；手機展開／收合） ---------- */
  var subItems = Array.prototype.slice.call(document.querySelectorAll('.nav-item.has-sub'));
  function setSub(item, open) {
    item.classList.toggle('is-open', open);
    var btn = item.querySelector('.sub-toggle');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function closeAllSubs(except) {
    subItems.forEach(function (item) { if (item !== except) setSub(item, false); });
  }
  subItems.forEach(function (item) {
    var btn = item.querySelector('.sub-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = !item.classList.contains('is-open');
      if (desktopNav.matches) closeAllSubs(item);
      setSub(item, open);
    });
    // 桌機：焦點離開這一組時收合
    item.addEventListener('focusout', function (e) {
      if (desktopNav.matches && !item.contains(e.relatedTarget)) setSub(item, false);
    });
    // 桌機：滑鼠移出時同步收合（避免 hover 與鍵盤狀態打架）
    item.addEventListener('mouseleave', function () {
      if (desktopNav.matches && !item.contains(document.activeElement)) setSub(item, false);
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openItem = subItems.filter(function (i) { return i.classList.contains('is-open'); })[0];
    if (openItem) {
      setSub(openItem, false);
      var b = openItem.querySelector('.sub-toggle');
      if (b) b.focus();
    } else if (header && header.classList.contains('menu-open')) {
      setMenu(false);
      menuToggle.focus();
    }
  });
  document.addEventListener('click', function (e) {
    if (header && !header.contains(e.target)) {
      closeAllSubs();
      if (header.classList.contains('menu-open')) setMenu(false);
    }
  });
  // 點選單內的錨點後收合手機選單
  if (header) {
    header.querySelectorAll('.site-nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        if (!desktopNav.matches && a.getAttribute('href') !== '#') setMenu(false);
        else closeAllSubs();
      });
    });
  }
  desktopNav.addEventListener('change', function () { setMenu(false); });

  /* ---------- 「即將開放」提示 ---------- */
  var toast = document.querySelector('.toast');
  var toastTimer;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    requestAnimationFrame(function () { toast.classList.add('is-visible'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
      setTimeout(function () { toast.textContent = ''; }, 300);
    }, 2400);
  }
  document.querySelectorAll('[data-soon]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      showToast(el.getAttribute('data-soon') || '即將開放，敬請期待');
    });
  });

  /* ---------- 避免中文段落最後一行只剩一兩個字 ----------
     text-wrap: pretty 對中文效果有限：把每段最後 4 個字（含標點）綁在一起，最後一行至少會有 3 個字 */
  document.querySelectorAll('main p, main li, main dd, main td, main summary').forEach(function (el) {
    if (el.querySelector('p, li, ul, ol')) return; // 只處理最內層的文字區塊
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), node, last = null;
    while ((node = walker.nextNode())) { if (node.data.trim()) last = node; }
    if (!last || last.parentNode.classList && last.parentNode.classList.contains('nobr')) return;
    var text = last.data.replace(/\s+$/, '');
    if (text.length < 6 || !/[㐀-鿿]/.test(text.slice(-4))) return;
    if (/flex|grid/.test(getComputedStyle(last.parentNode).display)) return; // flex 容器內多一個 span 會變成獨立項目、產生間距
    var tail = document.createElement('span');
    tail.className = 'nobr';
    tail.textContent = text.slice(-4);
    last.data = text.slice(0, -4);
    last.parentNode.insertBefore(tail, last.nextSibling);
  });

  /* ---------- 版權年份 ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- 價格方案：依今天日期自動標示階段（2027/1/1 上線當天早早鳥即開賣） ---------- */
  function parseDate(s) {
    if (!s) return null;
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  var cards = document.querySelectorAll('.price-card');
  if (cards.length) {
    var today = new Date();
    var now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    cards.forEach(function (card) {
      var start = parseDate(card.getAttribute('data-start'));
      var end = parseDate(card.getAttribute('data-end'));
      var badge = card.querySelector('.status-badge');
      var state, label;
      if (start && now < start) { state = 'is-upcoming'; label = card.getAttribute('data-soon-label') || '即將開始'; }
      else if (end && now >= end) { state = 'is-ended'; label = '已結束'; }
      else { state = 'is-current'; label = '目前價格'; }
      card.classList.remove('is-upcoming', 'is-ended', 'is-current');
      card.classList.add(state);
      if (badge) badge.textContent = label;
    });
  }

  /* ---------- 捲動進場（只播一次） ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (reveals.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
    document.documentElement.classList.add('js-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 開場太空船：依 Hero 大小算出拱形貝茲曲線，飛一次 ---------- */
  var hero = document.querySelector('.hero');
  var ship = hero && hero.querySelector('.ship');
  var trail = hero && hero.querySelector('.ship-trail');
  var NOSE_DEG = -40; // 原圖機頭朝向（右上約 40°）

  function bezier(p0, p1, p2, p3, t) {
    var u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
    };
  }
  function tangent(p0, p1, p2, p3, t) {
    var u = 1 - t;
    return {
      x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
      y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y)
    };
  }

  // 第一屏 KV：太空船飛完後才出現
  var kv = hero && hero.querySelector('.hero-media--kv');
  function showKV() { if (kv) kv.classList.add('is-in'); }
  // 第一屏背景小圖示：太空船飛完後才依序淡入
  function showHeroIcons() { if (hero) hero.classList.add('icons-in'); }

  function launchShip() {
    if (!hero || !ship || reduceMotion.matches || !ship.animate) { showKV(); showHeroIcons(); return; }
    if ((window.scrollY || 0) > hero.offsetHeight * 0.6) { showKV(); showHeroIcons(); return; } // 載入時不在 Hero 就不播
    var w = hero.clientWidth, h = hero.clientHeight;
    var size = ship.getBoundingClientRect().width || 140;
    var p0 = { x: -0.10 * w, y: 0.92 * h };
    var p1 = { x: 0.18 * w, y: -0.16 * h };
    var p2 = { x: 0.74 * w, y: -0.16 * h };
    var p3 = { x: 1.10 * w + size, y: 0.46 * h };

    // 弧線最高點不能太靠近 Hero 上緣，否則會被固定的選單切到：找出最高點，不夠低就把兩個控制點往下移
    var minTop = size * 0.6 + 32; // 太空船中心距 Hero 上緣的最小距離
    for (var k = 0; k < 4; k++) {
      var peak = Infinity;
      for (var j = 0; j <= 40; j++) peak = Math.min(peak, bezier(p0, p1, p2, p3, j / 40).y - size * 0.4 + size / 2);
      if (peak >= minTop) break;
      var shift = (minTop - peak) / 0.75; // 控制點在 t=0.5 附近的權重約 0.75
      p1.y += shift; p2.y += shift;
    }

    var frames = [], N = 48;
    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var p = bezier(p0, p1, p2, p3, t);
      var d = tangent(p0, p1, p2, p3, t);
      var ang = Math.atan2(d.y, d.x) * 180 / Math.PI - NOSE_DEG;
      frames.push({
        offset: t,
        transform: 'translate(' + (p.x - size / 2).toFixed(1) + 'px,' + (p.y - size * 0.4).toFixed(1) + 'px) rotate(' + ang.toFixed(1) + 'deg)',
        opacity: t === 0 ? 0 : (t > 0.97 ? 0 : 1)
      });
    }
    var duration = Math.min(3000, Math.max(2200, w * 1.9));
    var flight = ship.animate(frames, { duration: duration, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards', delay: 350 });
    // 火箭飛到約 75% 時開始淡入 KV；動畫結束時再保險呼叫一次
    setTimeout(showKV, 350 + duration * 0.75);
    function onLanded() { showKV(); showHeroIcons(); }
    if (flight.finished) flight.finished.then(onLanded, onLanded);
    else flight.onfinish = onLanded;

    if (trail) {
      trail.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      var path = trail.querySelector('path');
      path.setAttribute('d', 'M' + p0.x + ' ' + p0.y + 'C' + p1.x + ' ' + p1.y + ' ' + p2.x + ' ' + p2.y + ' ' + p3.x + ' ' + p3.y);
      path.animate(
        [{ opacity: 0 }, { opacity: 0.9, offset: 0.35 }, { opacity: 0.9, offset: 0.6 }, { opacity: 0 }],
        { duration: duration + 1800, delay: 350, easing: 'ease-in-out', fill: 'forwards' }
      );
    }
  }
  if (ship) {
    if (ship.complete) launchShip();
    else {
      ship.addEventListener('load', launchShip, { once: true });
      ship.addEventListener('error', function () { showKV(); showHeroIcons(); }, { once: true });
    }
  } else {
    showKV();
    showHeroIcons();
  }
})();
