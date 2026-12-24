/* 影片專區 3D Coverflow（v2 Mockup）
 * 四部動畫的資料都在 VIDEOS：要換縮圖、名稱或影片連結，只改這裡。
 * - thumb：封面圖片路徑（建議 1:1，1200×1200）。null = 用品牌佔位封面，並標示「縮圖待補」。
 * - src：正式影片網址。null = 「影片尚未提供」，不產生任何播放連結。
 * 名稱與播放時機依原始教案（教材平台全文案.html「沉浸式闖關」）。 */
const VIDEOS = [
  { no: 1, title: '太空船出發', thumb: null, src: null, tone: 'launch',
    before: '暖身遊戲《無重力練習》結束後', next: '闖關 1《找出座標》', lesson: 'index.html#adventure-event-1' },
  { no: 2, title: '能量危機', thumb: null, src: null, tone: 'energy',
    before: '闖關 1《找出座標》完成後', next: '闖關 2《能量補充》', lesson: 'index.html#adventure-event-3' },
  { no: 3, title: '風暴來襲', thumb: null, src: null, tone: 'storm',
    before: '闖關 2《能量補充》完成後', next: '闖關 3《驅散烏星雲．點亮月球》', lesson: 'index.html#adventure-event-5' },
  { no: 4, title: '你很重要', thumb: null, src: null, tone: 'moon',
    before: '闖關 3《驅散烏星雲．點亮月球》完成後', next: '五、復活節信息', lesson: 'index.html#adventure-event-7' },
];

(() => {
  const root = document.querySelector('[data-coverflow]');
  if (!root) return;
  const stage = root.querySelector('.cf-stage');
  const track = root.querySelector('.cf-track');
  const $ = s => root.querySelector(s);
  const N = VIDEOS.length;
  const pad = n => String(n).padStart(2, '0');
  const unit = v => `動畫 ${v.no}`;
  const full = v => `${unit(v)}《${v.title}》`;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // Placeholder motifs (line drawings in the site's icon style).
  const MOTIF = {
    launch: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    energy: '<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/><path d="m11 9-2.5 3h3L9 15"/>',
    storm: '<path d="M6 16.3A4.5 4.5 0 0 1 7.5 7.5a6 6 0 0 1 11.6 1.6A4 4 0 0 1 18 16.9"/><path d="m13 12-3 5h4l-3 5"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M19 3v4M17 5h4"/>',
  };
  const ICON = d => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  track.innerHTML = VIDEOS.map((v, i) => `
    <li class="cf-item" data-index="${i}">
      <button class="cf-card tone-${v.tone}" type="button" tabindex="-1" aria-label="選取${full(v)}">
        ${v.thumb ? `<img class="cf-thumb" src="${v.thumb}" alt="" draggable="false">` : `
        <span class="cf-art" aria-hidden="true">
          <span class="cf-orbit"></span><span class="cf-planet">${ICON(MOTIF[v.tone])}</span>
          <span class="cf-art-no">${pad(v.no)}</span>
          <span class="cf-art-unit">${unit(v)}</span>
          <span class="cf-art-title">${v.title}</span>
          <span class="cf-art-tag">縮圖待補</span>
        </span>`}
        <span class="cf-shade" aria-hidden="true"></span>
      </button>
    </li>`).join('');
  const items = [...track.children];

  const el = {
    count: $('.cf-count'), unit: $('.cf-unit'), title: $('.cf-title'), before: $('.cf-before'), next: $('.cf-next'),
    watch: $('.cf-watch'), lesson: $('.cf-lesson'), live: $('.cf-live'),
  };

  let pos = 0;             // continuous position; integer = a card is centred
  let active = 0;
  let W = 300;             // centre card width in px (from CSS)
  let tween = null, done = null;
  let goal = 0;            // where the current animation ends; steps chain from here

  const wrap = i => ((i % N) + N) % N;
  const offset = i => { let d = (i - pos) % N; if (d < -N / 2) d += N; if (d >= N / 2) d -= N; return d; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  const unitPx = () => W * (innerWidth <= 650 ? 0.78 : 0.95);   // centre-to-neighbour distance
  function layout() {
    const small = innerWidth <= 650;
    const step = unitPx(), far = W * 0.42, angle = small ? 34 : 40;
    items.forEach((li, i) => {
      const d = offset(i), ad = Math.abs(d), a = clamp(d, -1, 1);
      const x = ad <= 1 ? d * step : Math.sign(d) * (step + (ad - 1) * far);
      const z = -Math.min(ad, 2) * W * 0.5;
      const s = 1 - Math.min(ad, 2) * 0.12;
      const op = ad <= 1 ? 1 : clamp(1.85 - ad, 0, 1) / 0.85;
      li.style.transform = `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${(-a * angle).toFixed(2)}deg) rotateZ(${(a * 1.5).toFixed(2)}deg) scale(${s.toFixed(3)})`;
      li.style.opacity = op.toFixed(3);
      li.style.zIndex = String(100 - Math.round(ad * 10));
      li.style.setProperty('--shade', (Math.min(ad, 1) * 0.42).toFixed(3));
      li.style.setProperty('--focus', (1 - Math.min(ad, 1)).toFixed(3));   // 卡片配色：中央冰藍、兩側深藍
      li.style.pointerEvents = op < 0.2 ? 'none' : '';
      li.classList.toggle('is-center', ad < 0.5);
    });
  }

  function info() {
    const v = VIDEOS[active];
    root.dataset.tone = v.tone;
    el.count.textContent = `${pad(active + 1)} / ${pad(N)}`;
    el.unit.textContent = unit(v);
    el.title.textContent = `《${v.title}》`;
    el.before.textContent = v.before;
    el.next.textContent = v.next;
    el.lesson.href = v.lesson;
    el.lesson.setAttribute('aria-label', `查看${full(v)}的教案段落`);
    const ok = Boolean(v.src);
    el.watch.classList.toggle('is-pending', !ok);
    el.watch.setAttribute('aria-disabled', String(!ok));
    el.watch.querySelector('.cf-watch-text').textContent = ok ? '觀看影片' : '影片尚未提供';
    el.watch.setAttribute('aria-label', ok ? `觀看${full(v)}（另開新視窗）` : `${full(v)}：影片尚未提供`);
    items.forEach((li, i) => {
      const b = li.firstElementChild;
      if (i === active) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    el.live.textContent = `第 ${active + 1} 部，共 ${N} 部：${full(v)}`;
    history.replaceState(null, '', `#video-${v.no}`);
    root.dispatchEvent(new CustomEvent('video:change', { detail: v }));   // 購買流程：gate.js 依身分換成「解鎖」
  }

  function setActive(i) { const n = wrap(i); if (n !== active) { active = n; info(); } }

  // rAF tween keeps every frame on the same continuous path, so the card that wraps
  // from one side to the other is fully transparent when it jumps.
  function goTo(target, duration = 420) {
    cancelAnimationFrame(tween); clearTimeout(done);
    const from = pos, delta = target - from;
    goal = target;
    setActive(Math.round(target));
    if (reduce.matches || !delta) { pos = target; layout(); return; }
    const ms = duration * clamp(Math.abs(delta), 0.6, 1.4);
    const t0 = performance.now();
    const ease = t => 1 - Math.pow(1 - t, 3);
    const tick = now => {
      const t = Math.min(1, (now - t0) / ms);
      pos = from + delta * ease(t); layout();
      if (t < 1) tween = requestAnimationFrame(tick); else { pos = target; layout(); }
    };
    tween = requestAnimationFrame(tick);
    done = setTimeout(() => { if (goal === target) { cancelAnimationFrame(tween); pos = target; layout(); } }, ms + 120);  // frames throttled (background tab)
  }
  const step = dir => goTo(goal + dir);
  function select(i) {           // shortest way round to card i
    let d = wrap(i - goal); if (d > N / 2) d -= N;
    goTo(goal + d);
  }

  // Pointer drag (mouse + touch). touch-action: pan-y keeps vertical page scrolling native.
  let drag = null, suppress = false;
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    cancelAnimationFrame(tween); clearTimeout(done);
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p0: pos, moved: false, hist: [[e.timeStamp, e.clientX]] };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(e.clientY - drag.y0) > Math.abs(dx)) { drag = null; return; }  // vertical intent
      drag.moved = true; try { stage.setPointerCapture(e.pointerId); } catch (_) { /* pointer already gone */ } root.classList.add('is-dragging');
    }
    const u = unitPx();
    pos = drag.p0 - dx / u; layout();
    setActive(Math.round(pos));
    drag.hist.push([e.timeStamp, e.clientX]); if (drag.hist.length > 6) drag.hist.shift();
  });
  function release(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; root.classList.remove('is-dragging');
    if (!d.moved) { goTo(Math.round(pos), 260); return; }
    suppress = true; setTimeout(() => { suppress = false; }, 0);
    const [t1, x1] = d.hist[0], [t2, x2] = d.hist.at(-1);
    const v = clamp(t2 - t1 > 8 ? (x2 - x1) / (t2 - t1) : 0, -1.5, 1.5);  // px per ms
    const u = unitPx();
    const projected = pos - (v * 160) / u;
    const here = Math.round(pos);                                       // a flick adds at most one cover
    let target = clamp(Math.round(projected), here - 1, here + 1);
    if (target === Math.round(d.p0) && Math.abs(pos - d.p0) > 0.18) target += Math.sign(pos - d.p0);  // short but deliberate drag
    goTo(target, 380);
  }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('click', e => {
    const li = e.target.closest('.cf-item'); if (!li) return;
    if (suppress) { e.preventDefault(); return; }
    const i = Number(li.dataset.index);
    if (i !== active) select(i);
  });
  stage.addEventListener('dragstart', e => e.preventDefault());

  $('.cf-prev').addEventListener('click', () => step(-1));
  $('.cf-next-btn').addEventListener('click', () => step(1));
  el.watch.addEventListener('click', e => {
    const v = VIDEOS[active];
    if (!v.src) { e.preventDefault(); el.live.textContent = `${full(v)}的影片尚未提供。`; return; }
    window.open(v.src, '_blank', 'noopener');
  });

  // Arrow keys anywhere on the page (not while typing or while a dialog is open).
  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target instanceof Element ? e.target : document.body;
    if (t.closest('input,textarea,select,[contenteditable],[role=dialog]')) return;
    const dialog = document.getElementById('directory-dialog');
    if (dialog && !dialog.hidden) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (t.closest('[data-coverflow]') && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); select(e.key === 'Home' ? 0 : N - 1); }
  });

  const measure = () => { W = items[0].offsetWidth || W; layout(); };  // offsetWidth ignores transforms
  new ResizeObserver(measure).observe(stage);

  const start = (/^#video-([1-9])$/.exec(location.hash) || [])[1];
  active = -1; pos = goal = start ? wrap(Number(start) - 1) : 0;
  setActive(pos); measure();
  root.classList.add('is-ready');
})();
