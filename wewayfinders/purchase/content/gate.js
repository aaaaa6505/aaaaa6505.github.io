/* 購買流程：依身分處理教材頁與影片專區。
 * 必須在 app.js、videos.js 之前執行，鎖定內容會直接從 DOM 移除。
 * 付費會員只多一個帳號選單，教案內容不變。 */
(() => {
'use strict';
const W = window.Wayfinders, root = document.documentElement;
const session = W.getSession();
if (session.status === 'visitor') return;                 // requireMember() 已經導向註冊頁

const $ = (s, ctx = document) => ctx.querySelector(s), $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = d => `<svg aria-hidden="true" class="ico" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" viewBox="0 0 24 24">${d}</svg>`;
const LOCK = icon('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
const FREE_TAG = '<span class="free-tag">免費試看</span>';
const NEW_TAB = '<span class="visually-hidden">（另開新分頁）</span>';
const BUY_TEXT = '購買方案，解鎖全部教案';
const isFree = session.status === 'free';
const isVideoPage = document.body.classList.contains('video-shell');
const nameOf = id => W.getSource(id).name;
const lockedLabel = name => `${name}，購買後解鎖`;

/* 把元素換成連結，保留 class 和內容 */
function toLink(node, href, label) {
  const a = document.createElement('a');
  a.className = node.className;
  a.href = href;
  if (label) a.setAttribute('aria-label', label);
  a.append(...node.childNodes);
  node.replaceWith(a);
  return a;
}
function lockLink(a, id, label) {
  a.href = W.buildPurchaseUrl(id);
  a.setAttribute('aria-label', label || lockedLabel(nameOf(id)));
  a.removeAttribute('target'); a.removeAttribute('rel');
  a.classList.add('is-locked');
}

/* ---------- 頁首 ---------- */
const buyButton = cls => el(`<a class="buy-button ${cls}" href="${W.buildPurchaseUrl()}">${BUY_TEXT}</a>`);

if (isVideoPage) {
  if (isFree) {                                           // v3 的影片專區沒有頁首，只替免費會員加一條
    const header = el(`<header class="site-header buy-video-header"><div class="header-row">
      <a aria-label="返回復活號總覽" class="easter-brand" href="index.html#overview"><img alt="復活號 EASTER" src="assets/resurrection-easter-logo.png"></a>
      <div class="header-actions"></div></div></header>`);
    $('.header-row', header).append(buyButton('buy-inline'));
    $('.header-actions', header).append(W.createAccountMenu());
    header.append(el('<div class="buy-bar"></div>'));
    $('.buy-bar', header).append(buyButton(''));
    $('.skip').after(header);
  }
} else {
  const header = $('.site-header');
  $('.header-actions', header).append(W.createAccountMenu());
  if (isFree) {
    $('.header-row', header).append(buyButton('buy-inline'));
    const bar = el('<div class="buy-bar"></div>');
    bar.append(buyButton(''));
    header.append(bar);
  }
}

/* ---------- 教材頁：免費會員 ---------- */
const lockedAnchors = {};                                 // 已移除的段落 id → 所屬活動卡片，給 app.js 找位置

function gateActivities() {
  $$('.activity').forEach(card => {
    const id = card.id;
    const title = $('.activity-title', card);
    if (W.canView(id)) {
      title.after(el(FREE_TAG));
      const next = 'act-' + (Number(id.slice(4)) + 1);
      if (W.getSource(next) && !W.canView(next)) $('.activity-body', card).append(nextCard(next));
      return;
    }
    const body = $('.activity-body', card);
    $$('[id]', body).forEach(n => { lockedAnchors[n.id] = id; });
    body.remove();
    card.classList.add('is-locked');
    $('.activity-status', card).innerHTML = `${LOCK}解鎖`;
    toLink($('.activity-toggle', card), W.buildPurchaseUrl(id), lockedLabel(nameOf(id)));
    $$('.summary-chip', card).forEach(chip => {
      const target = chip.dataset.target, source = W.getSource(target);
      if (source && source.video && W.canView(target)) {  // 04 裡的免費動畫：直接開播放頁
        const a = toLink(chip, 'videos.html#' + source.video);
        a.target = '_blank'; a.rel = 'noopener';
        a.append(el(FREE_TAG), el(NEW_TAB));
        return;
      }
      const label = source ? lockedLabel(source.name) : lockedLabel(`${nameOf(id)}：${chip.textContent.trim()}`);
      toLink(chip, W.buildPurchaseUrl(source ? target : id), label);
    });
  });
  $('.collapse-all-tools')?.remove();                     // 只有一個活動能展開
}
function nextCard(id) {
  const s = W.getSource(id);
  return el(`<aside aria-label="接下來" class="next-card">
    <p class="next-card-label">接下來</p>
    <h3>${s.num} ${esc(s.name)}</h3>
    <p>購買方案後，可以繼續看 02–06 的完整教案、全部動畫和籌備指南。</p>
    <a class="buy-button" href="${W.buildPurchaseUrl(id)}">${BUY_TEXT}</a></aside>`);
}

function gateDirectories() {                              // 左側活動目錄、完整目錄
  $$('.activity-sidebar-list a, .dialog-links ol a').forEach(a => {
    const id = a.getAttribute('href').slice(1), source = W.getSource(id);
    if (!source) return;
    a.dataset.spy = id;                                   // app.js 目錄高亮用
    if (W.canView(id)) {
      a.append(el(FREE_TAG));
      if (source.video) { a.href = 'videos.html#' + source.video; a.target = '_blank'; a.rel = 'noopener'; a.append(el(NEW_TAB)); }
      return;
    }
    lockLink(a, id);
    a.append(el(LOCK));
  });
}

function gatePlanning() {
  if (W.canView('planning')) return;
  const page = $('#planning');
  $('.view-title', page).after(el(`<div class="lock-note">${LOCK}<div>
    <p>購買方案後，可以看到每個階段的檢核清單和人力配置表。</p>
    <a class="buy-button" href="${W.buildPurchaseUrl('planning')}">${BUY_TEXT}</a></div></div>`));
  $$('.planning-unit', page).forEach(unit => {
    const parts = $$('.lesson-callout', unit);
    const heading = $(':scope > h3', unit);
    const rows = parts.length
      ? parts.map((p, i) => [`${unit.id}-${i + 1}`, $('.content-heading', p).textContent.trim()])
      : [[unit.id, heading.textContent.trim()]];
    unit.replaceChildren(...(parts.length ? [heading] : []), ...rows.map(([id, text]) => el(
      `<h3 class="locked-row"><a aria-label="${esc(lockedLabel(text))}" href="${W.buildPurchaseUrl(id)}"><span>${esc(text)}</span><span class="locked-row-tag">${LOCK}解鎖</span></a></h3>`)));
  });
}

function gateDownloads() {
  $$('#downloads tbody tr').forEach((tr, i) => {
    const id = 'download-' + (i + 1);
    if (W.canView(id)) return;
    const cell = $('td[data-label="項目"]', tr), text = cell.textContent.trim();
    const a = el(`<a class="locked-file"><span>${esc(text)}</span>${LOCK}</a>`);
    lockLink(a, id, lockedLabel(text));
    cell.replaceChildren(a);
  });
}

/* ---------- 影片專區：免費會員 ---------- */
function gateVideos() {
  const box = $('[data-coverflow]'), watch = $('.cf-watch', box), lesson = $('.cf-lesson', box);
  const NEXT = { 'video-1': 'adventure-event-2', 'video-2': 'adventure-event-4', 'video-3': 'adventure-event-6', 'video-4': 'act-5' };
  const unlock = el(`<a class="cf-watch cf-unlock" hidden>${LOCK}<span>解鎖</span></a>`);
  const next = el('<a class="cf-next-step" hidden></a>');
  const tag = el(FREE_TAG);
  watch.after(unlock); lesson.after(next); $('.cf-meta', box).append(tag);
  box.addEventListener('video:change', e => {             // videos.js 切換動畫時送出
    const id = 'video-' + e.detail.no, open = W.canView(id);
    watch.hidden = !open; unlock.hidden = open; tag.hidden = !open; next.hidden = !open;
    lesson.hidden = true;                                 // 教案段落在 04，免費會員看不到
    if (open) {
      next.href = W.buildPurchaseUrl(NEXT[id]);
      next.setAttribute('aria-label', lockedLabel(`下一步：${nameOf(NEXT[id])}`));
      next.innerHTML = `${LOCK}<span>下一步：解鎖${esc(nameOf(NEXT[id]))}</span>`;
    } else {
      unlock.href = W.buildPurchaseUrl(id);
      unlock.setAttribute('aria-label', lockedLabel(nameOf(id)));
    }
  });
}

if (isFree) {
  if (isVideoPage) gateVideos();
  else { gateActivities(); gateDirectories(); gatePlanning(); gateDownloads(); }
}
window.WayfindersGate = { lockedAnchors };
root.classList.remove('is-gating');

/* ---------- 記住離開時的位置；從購買頁返回時還原 ---------- */
const isBuyLink = a => a && new URL(a.href).pathname === new URL(W.toHref('index.html'), location.href).pathname;
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (isBuyLink(a)) W.saveReturnPoint($$('.activity-toggle[aria-expanded=true]').map(b => b.closest('.activity').id), new URL(a.href).searchParams.get('from') || '');
});
addEventListener('load', () => {
  const p = W.takeRestorePoint();
  if (!p) return;
  (p.open || []).forEach(id => { const b = $(`#${CSS.escape(id)} .activity-toggle[aria-expanded=false]`); if (b) b.click(); });
  requestAnimationFrame(() => requestAnimationFrame(() => scrollTo({ top: p.y, behavior: 'instant' })));
});
/* 上一頁快取或其他分頁改變身分時，重新載入，避免看到舊的權限 */
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
addEventListener('storage', () => {
  const now = W.getSession();
  if (now.status !== session.status || now.email !== session.email || now.buyerType !== session.buyerType) location.reload();
});
})();
