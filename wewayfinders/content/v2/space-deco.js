/* 太空點綴圖示（12/14）
   在 index.html 淺色頁面的留白處，放實心款／線條款的小圖示。
   - 位置、大小、旋轉、透明度用固定種子的偽隨機決定，重新整理不會跳動。
   - 用「避讓區」挑位置：先量出頁面上所有內容的範圍，圖示只放在沒有內容的地方。
   - 調整參數只改 DECO_CONFIG。 */
(() => {
  const DECO_CONFIG = {
    seedMode: 'fixed',          // 'fixed'：每次重新整理位置都一樣；'random'：每次載入都不同
    size: [40, 90],             // 圖示大小（px）
    phoneSize: [40, 56],        // 手機圖示大小（px）
    rotate: [-25, 25],          // 旋轉角度（度）
    opacity: [0.5, 0.7],        // 透明度
    color: '#E0B4CD',           // 品牌淡粉紫
    perBlock: {                 // 每個區塊的數量範圍（實際數量依區塊高度與可用空間決定）
      desktop: [2, 4],
      tablet: [1, 2]
    },
    phonePerPage: 1,            // 手機：整頁最多幾個
    breakpoints: { phone: 760, tablet: 1020 },
    minGap: 120,                // 圖示中心之間至少相距（px），實際會再加上兩者半徑
    sameIconGap: 900,           // 同一題材上下至少相距（px），約一個畫面高，同一畫面不會出現兩次
    contentPadding: { desktop: 16, tablet: 12, phone: 8 },   // 與內容至少保持的距離（px）
    edgePadding: 12,            // 與畫面左右邊緣的距離（px）
    gridStep: 16,               // 找空位時的網格間距（px），越小越精細
    float: { distance: 6, duration: [8, 12] }   // 漂浮：上下位移（px）、週期（秒）
  };

  const ICONS = [
    ['filled/filled-01-rocket.png', 'rocket'],
    ['filled/filled-02-moon-sunglasses.png', 'moon-sunglasses'],
    ['filled/filled-03-moon-grin.png', 'moon-grin'],
    ['filled/filled-04-monster.png', 'monster'],
    ['filled/filled-05-earth.png', 'earth'],
    ['filled/filled-06-meteor.png', 'meteor'],
    ['filled/filled-07-meteor-2.png', 'meteor'],
    ['filled/filled-08-galaxy.png', 'galaxy'],
    ['filled/filled-09-helmet.png', 'helmet'],
    ['outline/outline-01-rocket.png', 'rocket'],
    ['outline/outline-02-moon-sunglasses.png', 'moon-sunglasses'],
    ['outline/outline-03-moon-grin.png', 'moon-grin'],
    ['outline/outline-04-monster.png', 'monster'],
    ['outline/outline-05-earth.png', 'earth'],
    ['outline/outline-06-earth-2.png', 'earth'],
    ['outline/outline-07-meteor.png', 'meteor'],
    ['outline/outline-08-galaxy.png', 'galaxy'],
    ['outline/outline-09-helmet.png', 'helmet']
  ].map(([file, subject]) => ({ src: 'assets/' + file, subject }));

  // 避讓：這些元素的範圍（再往外留 contentPadding）不能放圖示。標題只算文字本身，短標題右邊的空白可以用。
  const BLOCK_OBSTACLES = 'p,ul,ol,dl,table,pre,blockquote,figure,img,button,input,select,textarea,label,aside,details,' +
    '.activity,.sidebar-sticky,.lesson-callout,.asset-placeholder,.responsive-table,.task-row,.task-list,.collapse-all-tools,' +
    '.external-source,.page-next,.resource-note,.view-title-row>*:not(h1),' +
    '.page-intro,.event-block,.craft-block,.stage-row,.info-line,.planning-unit>div,.planning-unit>aside';
  const TEXT_OBSTACLES = 'h1,h2,h3,h4,h5,h6';
  // 怎麼切區塊：預設是頁面的直接子元素；教案內容改用每張活動卡片，展開後長度不同，數量才會跟著調整
  // 教案內容：卡片收合時以卡片為區塊；展開後改以卡片標題＋內容裡的每個段落為區塊，展開的長卡片才會分配足夠的圖示
  const BLOCK_SELECTORS = { activities: '.view-title, #activities-list > .activity > .activity-toggle, #activities-list > .activity > .activity-body > *' };

  const main = document.querySelector('.main-shell');
  if (!main) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const layer = document.createElement('div');
  layer.className = 'space-deco';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.setProperty('--deco-float', -DECO_CONFIG.float.distance + 'px');
  document.body.prepend(layer);

  const loadSeed = Math.floor(Math.random() * 2 ** 31);
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = key => {   // mulberry32
    let a = (DECO_CONFIG.seedMode === 'random' ? hash(key) ^ loadSeed : hash(key)) >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  const lerp = (r, [a, b]) => a + (b - a) * r;

  // 上色：把黑色 PNG 畫到 canvas，再用 source-in 填上設定的顏色。
  // 不用 CSS mask，因為直接開啟本機檔案（file://）時，瀏覽器的跨來源限制會擋下 mask 圖片；canvas 只畫不讀像素，不受影響。
  const images = new Map();
  const loadImage = src => {
    if (!images.has(src)) images.set(src, new Promise((ok, fail) => { const img = new Image(); img.onload = () => ok(img); img.onerror = fail; img.src = src; }));
    return images.get(src);
  };
  const paint = el => loadImage(el.dataset.src).then(img => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.max(1, Math.round(parseFloat(el.dataset.size) * dpr));
    el.width = W; el.height = W;
    const c = el.getContext('2d');
    const k = Math.min(W / img.naturalWidth, W / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    c.drawImage(img, (W - w) / 2, (W - h) / 2, w, h);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = DECO_CONFIG.color;
    c.fillRect(0, 0, W, W);
    el.classList.add('is-in');
  }).catch(() => {});
  const lazy = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { lazy.unobserve(e.target); paint(e.target); }
  }, { rootMargin: '300px 0px' }) : null;

  function obstacles(view, top, pad) {
    const rects = [], sy = scrollY, sx = scrollX;
    const add = r => { if (r.width && r.height) rects.push({ l: r.left + sx - pad, t: r.top + sy - top - pad, r: r.right + sx + pad, b: r.bottom + sy - top + pad }); };
    view.querySelectorAll(BLOCK_OBSTACLES).forEach(el => { if (el.closest('[hidden]')) return; add(el.getBoundingClientRect()); });
    view.querySelectorAll(TEXT_OBSTACLES).forEach(el => {
      if (el.closest('[hidden]')) return;
      const range = document.createRange(); range.selectNodeContents(el);
      const list = [...range.getClientRects()];
      if (list.length) list.forEach(add); else add(el.getBoundingClientRect());
    });
    return rects;
  }

  function blocks(view, top) {
    const sy = scrollY, out = [];
    const els = BLOCK_SELECTORS[view.id] ? view.querySelectorAll(BLOCK_SELECTORS[view.id]) : view.children;
    for (const el of els) {
      if (el.hidden || el.matches('script,style')) continue;
      const r = el.getBoundingClientRect();
      if (r.height < 1) continue;
      const b = { key: el.id || el.className || el.tagName, t: r.top + sy - top, b: r.bottom + sy - top };
      const last = out[out.length - 1];
      if (last && (last.b - last.t < 220 || b.b - b.t < 120)) { last.b = b.b; last.key += '+' + b.key; } else out.push(b);
    }
    // 第一個區塊延伸到內容區頂端、最後一個延伸到底端，頁面上下的留白也能用
    if (out.length) { out[0].t = 0; out[out.length - 1].b = Infinity; }
    return out;
  }

  function layout() {
    const t0 = performance.now();
    const view = document.querySelector('.page-view:not([hidden])');
    layer.replaceChildren();
    if (!view) return;
    const vw = document.documentElement.clientWidth;
    const mr = main.getBoundingClientRect();
    const top = mr.top + scrollY, height = mr.height;
    Object.assign(layer.style, { top: top + 'px', width: vw + 'px', height: height + 'px' });

    const C = DECO_CONFIG;
    const bp = vw <= C.breakpoints.phone ? 'phone' : vw <= C.breakpoints.tablet ? 'tablet' : 'desktop';
    const sizeRange = bp === 'phone' ? C.phoneSize : C.size;
    const pad = C.contentPadding[bp];
    const obs = obstacles(view, top, pad);
    const placed = [];
    let pageLeft = bp === 'phone' ? C.phonePerPage : Infinity;

    let nearPlaced = placed;   // 只和附近已放的圖示比距離（加快長頁面的計算）
    const farEnough = (cx, cy, s, subject) => nearPlaced.every(p => {
      const d = Math.hypot(p.cx - cx, p.cy - cy);
      return d >= C.minGap + (p.s + s) / 2 && !(subject && p.subject === subject && Math.abs(p.cy - cy) < C.sameIconGap);
    });

    for (const blk of blocks(view, top)) {
      blk.b = Math.min(blk.b, height);
      if (pageLeft <= 0) break;
      const r = rng(`${view.id}|${blk.key}|${bp}`);
      const h = blk.b - blk.t;
      let n;
      if (bp === 'phone') n = 1;
      else {
        const [lo, hi] = C.perBlock[bp];
        n = h < 160 ? (r() < 0.5 ? 1 : 0) : Math.round(lo + (hi - lo) * Math.min(1, h / 1400) + (r() - 0.5) * 1.4);
        n = Math.max(h < 160 ? 0 : lo, Math.min(hi, n));
      }
      // 只看這個區塊附近的障礙物，加快網格搜尋
      const near = obs.filter(o => o.b > blk.t - 200 && o.t < blk.b + 200);
      const fitsNear = (x, y, s) => {
        const m = s * 0.12;   // 旋轉後外接框會稍微變大
        const box = { l: x - m, t: y - m, r: x + s + m, b: y + s + m };
        if (box.l < C.edgePadding || box.r > vw - C.edgePadding || box.t < pad || box.b > height) return false;   // 上緣也和頁首保持距離
        return !near.some(o => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t);
      };
      for (let k = 0; k < n && pageLeft > 0; k++) {
        const reach = Math.max(C.sameIconGap, C.minGap + sizeRange[1]) + sizeRange[1];
        nearPlaced = placed.filter(p => p.cy > blk.t - reach && p.cy < blk.b + reach);
        // 先決定尺寸，再用網格找出區塊內所有放得下的位置，從中用種子挑一個；放不下就改用最小尺寸再找一次
        const sizes = [Math.round(lerp(r(), sizeRange)), sizeRange[0]];
        let spot = null;
        for (const s of sizes) {
          const spots = [];
          for (let y = blk.t; y <= blk.b - s; y += C.gridStep) {
            for (let x = C.edgePadding + s * 0.12; x <= vw - C.edgePadding - s * 1.12; x += C.gridStep) {
              if (fitsNear(x, y, s) && farEnough(x + s / 2, y + s / 2, s, null)) spots.push({ x, y, s });
            }
          }
          if (spots.length) { spot = spots[Math.floor(r() * spots.length)]; break; }
        }
        if (!spot) break;
        const { x, y, s } = spot, cx = x + s / 2, cy = y + s / 2;
        const start = Math.floor(r() * ICONS.length);
        let icon = ICONS[start];
        for (let t = 0; t < ICONS.length; t++) {   // 同一題材附近不重複
          const cand = ICONS[(start + t) % ICONS.length];
          if (farEnough(cx, cy, s, cand.subject)) { icon = cand; break; }
        }
        placed.push({ x, y, s, cx, cy, subject: icon.subject, src: icon.src,
          rot: lerp(r(), C.rotate), op: lerp(r(), C.opacity), dur: lerp(r(), C.float.duration), delay: -r() * C.float.duration[1] });
        pageLeft--;
      }
    }

    const frag = document.createDocumentFragment();
    for (const p of placed) {
      const item = document.createElement('span');
      item.className = 'space-deco__item';
      item.style.cssText = `left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;width:${p.s}px;height:${p.s}px;--deco-rotate:${p.rot.toFixed(1)}deg`;
      const icon = document.createElement('canvas');
      icon.className = 'space-deco__icon';
      icon.dataset.src = p.src;
      icon.dataset.size = p.s;
      icon.style.cssText = `--deco-opacity:${p.op.toFixed(2)};--deco-duration:${p.dur.toFixed(1)}s;--deco-delay:${p.delay.toFixed(1)}s`;
      item.append(icon);
      frag.append(item);
      if (lazy) lazy.observe(icon); else paint(icon);
    }
    layer.append(frag);
    layer.dataset.count = placed.length;
    layer.dataset.ms = Math.round(performance.now() - t0);   // 計算耗時，方便檢查效能
  }

  let timer = 0;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(layout, 150); };
  // 換頁、改視窗寬度、改字級、展開／收合活動卡片都會改變版面，重新計算（固定種子，同一個版面結果相同）
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(main); else addEventListener('resize', schedule);
  new MutationObserver(schedule).observe(main, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  addEventListener('hashchange', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  reduced.addEventListener?.('change', schedule);
  schedule();
})();
