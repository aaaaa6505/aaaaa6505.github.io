/* 復活號購買流程 Mockup：身分、權限、來源、日期的唯一資料模組。
 * - 頁面只呼叫 window.Wayfinders 的函式，不直接碰 localStorage；之後接後端時只換這個檔案。
 * - 這裡的權限只是示意。content/ 是公開示範版，鎖定的教案已換成示意文字；
 *   正式版的完整教案、PDF 和影片，必須由伺服器確認權限後才送出，不能放進公開的 HTML。 */
(() => {
'use strict';

/* ===== 設定：要改試看內容，只改 FREE_CONTENT =====
 * 可填 act-1～act-6、video-1～video-4、planning、download-1～download-9。 */
const FREE_CONTENT = ['act-1', 'video-1'];

/* 每個來源代碼（購買頁的 ?from=）的名稱和返回位置。
 * - page：回到教材的哪裡　- video：這個段落就是哪一部動畫 */
const SOURCES = {
  'act-1': { num: '01', name: '早鳥遊戲《能源球預備》', page: 'content/index.html#act-1' },
  'act-2': { num: '02', name: '默契建立《太空船守則》', page: 'content/index.html#act-2' },
  'act-3': { num: '03', name: '暖身遊戲《無重力練習》', page: 'content/index.html#act-3' },
  'act-4': { num: '04', name: '沉浸式闖關《伊斯特號：繞月之旅》', page: 'content/index.html#act-4' },
  'act-5': { num: '05', name: '復活節信息', page: 'content/index.html#act-5' },
  'act-6': { num: '06', name: '分班手作《伊斯特號立體紙模型》', page: 'content/index.html#act-6' },
  'adventure-event-1': { name: '動畫 1《太空船出發》', page: 'content/index.html#adventure-event-1', video: 'video-1' },
  'adventure-event-2': { name: '闖關 1《找出座標》', page: 'content/index.html#adventure-event-2' },
  'adventure-event-3': { name: '動畫 2《能量危機》', page: 'content/index.html#adventure-event-3', video: 'video-2' },
  'adventure-event-4': { name: '闖關 2《能量補充》', page: 'content/index.html#adventure-event-4' },
  'adventure-event-5': { name: '動畫 3《風暴來襲》', page: 'content/index.html#adventure-event-5', video: 'video-3' },
  'adventure-event-6': { name: '闖關 3《驅散烏星雲．點亮月球》', page: 'content/index.html#adventure-event-6' },
  'adventure-event-7': { name: '動畫 4《你很重要》', page: 'content/index.html#adventure-event-7', video: 'video-4' },
  'video-1': { name: '動畫 1《太空船出發》', page: 'content/videos.html#video-1' },
  'video-2': { name: '動畫 2《能量危機》', page: 'content/videos.html#video-2' },
  'video-3': { name: '動畫 3《風暴來襲》', page: 'content/videos.html#video-3' },
  'video-4': { name: '動畫 4《你很重要》', page: 'content/videos.html#video-4' },
  'planning': { name: '籌備指南', page: 'content/index.html#planning' },
  'planning-1-1': { name: '籌備指南「活動前 1–2 個月｜決定活動方向及時間」', page: 'content/index.html#planning-1' },
  'planning-1-2': { name: '籌備指南「活動前 2–3 週｜確認人力與流程」', page: 'content/index.html#planning-1' },
  'planning-1-3': { name: '籌備指南「活動前 1 週｜行前會議與活動提醒」', page: 'content/index.html#planning-1' },
  'planning-1-4': { name: '籌備指南「活動前 1 天｜最後檢查」', page: 'content/index.html#planning-1' },
  'planning-2-1': { name: '籌備指南「確保學生被照顧 & 活動流程進行」', page: 'content/index.html#planning-2' },
  'planning-2-2': { name: '籌備指南「可擴充的手作遊戲」', page: 'content/index.html#planning-2' },
  'planning-3-1': { name: '籌備指南「跟進追蹤 & 與家長維持關係」', page: 'content/index.html#planning-3' },
  'planning-4': { name: '籌備指南「主要任務人力配置表」', page: 'content/index.html#planning-4' },
  'download-1': { name: '檔案下載「主要任務人力配置表」', page: 'content/index.html#downloads' },
  'download-2': { name: '檔案下載「太空寶貝邀請卡底圖」', page: 'content/index.html#downloads' },
  'download-3': { name: '檔案下載「加速隧道」標示', page: 'content/index.html#downloads' },
  'download-4': { name: '檔案下載「太空船守則」', page: 'content/index.html#downloads' },
  'download-5': { name: '檔案下載「主動力引擎」標示', page: 'content/index.html#downloads' },
  'download-6': { name: '檔案下載「找出座標」題目', page: 'content/index.html#downloads' },
  'download-7': { name: '檔案下載「鼓勵話語」拼圖', page: 'content/index.html#downloads' },
  'download-8': { name: '檔案下載「耶穌名牌」', page: 'content/index.html#downloads' },
  'download-9': { name: '檔案下載「復活節信息內容」', page: 'content/index.html#downloads' },
};

/* ===== 儲存 ===== */
const KEY = 'wayfinders-purchase:';
const ROOT = new URL('../', document.currentScript.src);            // purchase/ 的網址
/* 示範環境：可以用驗收頁、測試工具列和模擬日期。包含從資料夾直接打開檔案、本機伺服器，以及下面列出的示範網址。
 * 正式網址不要加進來。 */
const DEMO_HOSTS = ['localhost', '127.0.0.1', '[::1]', 'aaaaa6505.github.io'];
const isDemo = location.protocol === 'file:' || DEMO_HOSTS.includes(location.hostname);
function read(name) { try { return JSON.parse(localStorage.getItem(KEY + name)); } catch (e) { return null; } }
function write(name, value) {
  try { value === null ? localStorage.removeItem(KEY + name) : localStorage.setItem(KEY + name, JSON.stringify(value)); }
  catch (e) { /* 無痕模式或空間不足：維持訪客狀態 */ }
}

/* ===== 網址 ===== */
// 目前頁面回到 purchase/ 根目錄要幾層 ../
function toHref(path) {
  const inside = location.pathname.startsWith(ROOT.pathname) ? location.pathname.slice(ROOT.pathname.length) : '';
  return '../'.repeat(inside.split('/').length - 1) + path;
}
/* 只接受 purchase/ 內的路徑，其他值（外部網站、javascript:、../ 跳出去）一律用 fallback。回傳相對於 purchase/ 的路徑。 */
function safeNext(value, fallback = 'content/index.html#act-1') {
  if (typeof value !== 'string' || !value || /[\\\u0000-\u001f]|%2f|%5c/i.test(value)) return fallback;
  let url;
  try { url = new URL(value, ROOT); } catch (e) { return fallback; }
  if (url.protocol !== ROOT.protocol || url.host !== ROOT.host || url.username || url.password || !url.pathname.startsWith(ROOT.pathname)) return fallback;
  return url.pathname.slice(ROOT.pathname.length) + url.search + url.hash;
}
const herePath = () => safeNext(location.pathname + location.search + location.hash);
function getSource(id) { return Object.hasOwn(SOURCES, id || '') ? { id, ...SOURCES[id] } : null; }
function buildPurchaseUrl(id) { return toHref('index.html') + (getSource(id) ? '?from=' + id : ''); }

/* ===== 身分 ===== */
/* 測試身分。confirming／failed／timeout 是免費會員，另外附一筆該狀態的訂單 */
const MOCK_USERS = {
  free: { email: 'free@example.com' },
  confirming: { email: 'free@example.com', order: { status: 'confirming' } },
  failed: { email: 'free@example.com', order: { status: 'failed', failReason: 'declined' } },
  timeout: { email: 'free@example.com', order: { status: 'failed', failReason: 'timeout' } },
  church: { email: 'church@example.com', buyerType: 'church', order: { status: 'paid' } },
  personal: { email: 'personal@example.com', buyerType: 'personal', order: { status: 'paid' } },
};
function sessionUser() { return read('session') || { email: '' }; }
/* status：visitor／free／paid；buyerType：church／personal（只有付費會員有） */
function getSession() {
  receiveNotifications();
  const { email } = sessionUser();
  if (!email) return { status: 'visitor', email: '', name: '', buyerType: null };
  const user = (read('accounts') || {})[email] || {};
  return { status: user.buyerType ? 'paid' : 'free', email, name: user.name || '', buyerType: user.buyerType || null };
}
/* 切換測試身分：該測試帳號會回到初始狀態（訂單、同工、草稿都清掉），每次測試都從乾淨的狀態開始 */
function setMockIdentity(type) {
  const user = MOCK_USERS[type], email = user ? user.email : MOCK_USERS.free.email;
  const users = read('accounts') || {};
  users[email] = { buyerType: user && user.buyerType || null, coworkers: [] };
  write('accounts', users);
  write('orders', allOrders().filter(o => o.account !== email));
  write('draft', null); write('return-point', null);
  write('session', user ? { email } : null);
  if (user && user.order) {
    const church = user.buyerType !== 'personal';
    const order = addPayment(newOrder(email, { name: '示範會員', email, buyerType: church ? 'church' : 'personal', church: church ? '示範教會' : '', from: '',
      ...(church ? { invoice: 'company', taxId: '12345678', invoiceTitle: '示範教會' } : { invoice: 'carrier', carrier: '/ABC1234' }) }, getPricing().current));
    Object.assign(order, user.order, user.order.status === 'paid' ? { paidAt: nowTime(), last4: '1111' } : {});
    order.payments[0].status = user.order.status;
    write('orders', [...allOrders(), order]);
  }
}
/* 暫用登入頁用：登入示範帳號，不清除資料 */
function signInDemo() { write('session', { email: MOCK_USERS.free.email }); }
function signOut() { write('session', null); write('return-point', null); write('draft', null); }

/* ===== 權限 ===== */
function canView(id) {
  const status = getSession().status;
  if (status === 'paid') return true;
  if (status !== 'free') return false;
  if (id.startsWith('planning')) return FREE_CONTENT.includes('planning');
  const video = SOURCES[id] && SOURCES[id].video;
  return FREE_CONTENT.includes(video || id);
}
/* 需要登入的頁面放在 <head>：訪客導向註冊頁，完成後回到這一頁 */
function requireLogin() {
  if (getSession().status !== 'visitor') return true;
  document.documentElement.classList.add('is-gating');
  location.replace(signInUrl());
  return false;
}
function signInUrl() { return toHref('signin.html') + '?next=' + encodeURIComponent(herePath()); }
/* 放在教材頁 <head>：訪客導向註冊頁；免費會員在 gate.js 處理完之前先不顯示內容。 */
function requireMember() {
  const status = getSession().status;
  if (!requireLogin()) return false;
  if (status === 'free') document.documentElement.classList.add('is-free', 'is-gating');
  return true;
}

/* ===== 返回原本位置 ===== */
/* from：從哪個來源離開（沒有來源是空字串），購買頁用來確認返回位置是不是同一次點擊 */
function saveReturnPoint(openIds = [], from = '') { write('return-point', { path: herePath(), y: Math.round(scrollY), open: openIds, from, restore: false }); }
function getReturnPoint() { const p = read('return-point'); return p && p.path ? { ...p, path: safeNext(p.path) } : null; }
/* 購買頁的「返回」連結呼叫：標記下次載入教材時要還原捲動位置。 */
function requestRestore() { const p = getReturnPoint(); if (p) write('return-point', { ...p, restore: true }); }
function takeRestorePoint() {
  const p = getReturnPoint();
  if (!p || !p.restore) return null;
  write('return-point', { ...p, restore: false });
  return p.path === herePath() ? p : null;
}

/* ===== 日期（台灣時間） ===== */
/* 開賣前先假設今天是開賣日，示範時才能走完購買流程。只在示範環境有效；真的到了這一天之後就用實際日期。
 * 要看開賣前的畫面，在測試工具列或網址指定日期，例如 ?date=2026-12-31。 */
const DEMO_TODAY = '2027-01-01';
function getMockDate() { return isDemo ? read('demo-date') : null; }
function setMockDate(date) { write('demo-date', /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? date : null); }
/* 回傳台灣日期 YYYY-MM-DD */
function getToday() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return getMockDate() || (isDemo && today < DEMO_TODAY ? DEMO_TODAY : today);
}
function resetAll() {
  try { Object.keys(localStorage).filter(k => k.startsWith(KEY)).forEach(k => localStorage.removeItem(k)); } catch (e) { /* 略 */ }
}

/* ===== 價格 =====
 * 價格和日期只寫在這裡，要和首頁 #pricing 一致。from 當天 00:00（台灣時間）起適用。
 * 正式版由伺服器決定價格，這裡只負責顯示。 */
const PRODUCT = '復活號 2027 完整教材';
const PRICE_STAGES = [
  { id: 'super-early', name: '早早鳥', from: '2027-01-01', amount: 2199 },
  { id: 'early', name: '早鳥', from: '2027-02-01', amount: 2475 },
  { id: 'regular', name: '原價', from: '2027-03-01', amount: 2750 },
];
/* 回傳目前階段。開賣前 onSale 是 false，current 是第一個階段。 */
function getPricing(date = getToday()) {
  let i = -1;
  PRICE_STAGES.forEach((s, n) => { if (date >= s.from) i = n; });
  return { onSale: i >= 0, current: PRICE_STAGES[Math.max(i, 0)], next: PRICE_STAGES[Math.max(i, 0) + 1] || null };
}

/* ===== 購買頁草稿：回購買頁時不用重填 ===== */
function saveDraft(data) { write('draft', data); }
function getDraft() { return read('draft'); }
function clearDraft() { write('draft', null); }

/* ===== 欄位檢查：回傳 { 欄位: 錯誤說明 }，沒有錯就是空物件 ===== */
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v || '');
function validateInvoice(d) {
  const e = {};
  if (d.invoice === 'company') {
    if (!/^\d{8}$/.test(d.taxId || '')) e.taxId = '請輸入 8 位數字的統一編號';
    if (!d.invoiceTitle) e.invoiceTitle = '請填寫發票抬頭';
  } else if (d.invoice === 'carrier') {
    if (!/^\/[0-9A-Z.+-]{7}$/.test(d.carrier || '')) e.carrier = '請輸入「/」加 7 碼，例如 /ABC1234';
  } else if (d.invoice !== 'donate') e.invoice = '請選擇發票類型';
  return e;
}
function validatePurchase(d) {
  const e = {};
  if (!['church', 'personal'].includes(d.buyerType)) e.buyerType = '請選擇購買身分';
  if (!d.name) e.name = '請填寫姓名';
  if (!isEmail(d.email)) e.email = '請填寫正確的 Email，例如 name@example.com';
  if (d.buyerType === 'church' && !d.church) e.church = '請填寫教會名稱';
  Object.assign(e, validateInvoice(d));
  if (!d.agree) e.agree = '請先勾選同意，才能前往付款';
  return e;
}

/* ===== 訂單 =====
 * 訂單狀態：pending 待付款／confirming 確認中／paid 已付款／failed 付款失敗。
 * failReason：declined 刷卡失敗／timeout 逾時／replaced 價格改變，已改用新訂單。
 * 一筆訂單可以付款多次，每次有自己的付款編號（payments），因為藍新不接受重複的編號。
 * 只有 paid 會解鎖教材。正式版由伺服器收到並驗證藍新的 NotifyURL 後才改成 paid。 */
const NOTIFY_DELAY = 6000;                               // 「通知較慢」要等幾毫秒
const allOrders = () => read('orders') || [];
const saveOrder = o => write('orders', allOrders().map(x => x.id === o.id ? o : x));
const lastPayment = o => o.payments[o.payments.length - 1];
const nowTime = () => getToday().replaceAll('-', '/').replace(/\/0/g, '/') + ' ' +
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit' }).format(new Date());

function newOrder(account, data, stage) {
  const seq = (read('order-seq') || 0) + 1;
  write('order-seq', seq);
  const id = `RS${getToday().replaceAll('-', '')}_${String(seq).padStart(4, '0')}`;
  return { id, account, status: 'pending', product: PRODUCT, amount: stage.amount, stage: stage.name, createdAt: nowTime(), payments: [], ...data };
}
function addPayment(order) {
  const n = order.payments.length + 1;
  order.payments.push({ id: n === 1 ? order.id : `${order.id}_${n}`, status: 'pending' });
  order.status = 'pending';
  order.failReason = null;
  return order;
}
/* 建立訂單並產生付款編號。expectedAmount 是使用者畫面上看到的金額。
 * 回傳 { order, payment } 或 { error }：not-member／already-paid／confirming／not-on-sale／price-changed */
function createOrder(data, expectedAmount) {
  const session = getSession(), pricing = getPricing();
  if (session.status === 'visitor') return { error: 'not-member' };
  if (session.status === 'paid') return { error: 'already-paid' };
  if (listOrders().some(o => o.status === 'confirming')) return { error: 'confirming' };
  if (!pricing.onSale) return { error: 'not-on-sale' };
  if (pricing.current.amount !== expectedAmount) return { error: 'price-changed' };
  const fields = Object.fromEntries(['buyerType', 'name', 'email', 'church', 'invoice', 'taxId', 'invoiceTitle', 'carrier', 'from'].map(k => [k, data[k] || '']));
  const open = getOpenOrder();
  let order;
  if (open && open.amount === expectedAmount) order = addPayment({ ...open, ...fields });   // 同一筆訂單重新付款
  else {
    if (open) saveOrder({ ...open, status: 'failed', failReason: 'replaced' });
    order = addPayment(newOrder(session.email, fields, pricing.current));
    write('orders', [...allOrders(), order]);
  }
  saveOrder(order);
  return { order, payment: lastPayment(order) };
}
/* 用同一筆訂單的資料重新付款；價格階段改變時回傳 price-changed，由畫面先告知新金額 */
function retryPayment(orderId, expectedAmount) {
  const order = getOrder(orderId);
  return order ? createOrder(order, expectedAmount ?? order.amount) : { error: 'not-found' };
}
/* 還可以繼續付款的訂單（待付款或失敗），最多一筆 */
function getOpenOrder() { return listOrders().find(o => o.status === 'pending' || (o.status === 'failed' && o.failReason !== 'replaced')) || null; }

function markPaid(order, payment) {
  Object.assign(payment, { status: 'paid' });
  Object.assign(order, { status: 'paid', failReason: null, paidAt: nowTime(), last4: '1111', notifyAt: null });
  const users = read('accounts') || {};
  users[order.account] = { coworkers: [], ...users[order.account], buyerType: order.buyerType };
  write('accounts', users);
  clearDraft();
}
/* 套用付款結果。result：success／slow（已回來但通知未到）／declined／timeout。
 * 已處理過的付款編號、已付款或確認中的訂單都不再改變，所以重複通知不會出錯。 */
function applyPaymentResult(paymentId, result) {
  const order = allOrders().find(o => o.payments.some(p => p.id === paymentId));
  if (!order) return null;
  const payment = order.payments.find(p => p.id === paymentId);
  if (payment.status !== 'pending' || !['pending', 'failed'].includes(order.status) || order.failReason === 'replaced') return order;
  if (result === 'success') markPaid(order, payment);
  else if (result === 'slow') { payment.status = 'confirming'; Object.assign(order, { status: 'confirming', failReason: null, notifyAt: Date.now() + NOTIFY_DELAY }); }
  else {
    payment.status = 'failed';
    if (payment === lastPayment(order)) Object.assign(order, { status: 'failed', failReason: result === 'timeout' ? 'timeout' : 'declined' });
  }
  saveOrder(order);
  return order;
}
/* 模擬藍新在背景送來的付款通知。force：測試工具列用，不等時間直接送達 */
function receiveNotifications(force = false) {
  allOrders().filter(o => o.status === 'confirming' && (force || (o.notifyAt && Date.now() >= o.notifyAt)))
    .forEach(o => { markPaid(o, o.payments.find(p => p.status === 'confirming')); saveOrder(o); });
}
/* 目前帳號的訂單，新的在前 */
function listOrders() {
  receiveNotifications();
  const { email } = sessionUser();
  return email ? allOrders().filter(o => o.account === email).reverse() : [];
}
/* 不指定編號時回傳最新一筆 */
function getOrder(id) { const list = listOrders(); return (id ? list.find(o => o.id === id) : list[0]) || null; }
/* 藍新付款示意頁用：依付款編號找訂單 */
function getPayment(paymentId) {
  const order = allOrders().find(o => o.payments.some(p => p.id === paymentId));
  return order ? { order, payment: order.payments.find(p => p.id === paymentId) } : null;
}

/* ===== 同工（只有教會）：只存清單，不會寄信 ===== */
function listCoworkers() { const { email } = sessionUser(); return ((read('accounts') || {})[email] || {}).coworkers || []; }
function saveCoworkers(list) {
  const { email } = sessionUser(), users = read('accounts') || {};
  users[email] = { ...users[email], coworkers: list };
  write('accounts', users);
}
/* 回傳 { error } 或 { email } */
function inviteCoworker(value) {
  const email = (value || '').trim().toLowerCase(), session = getSession();
  if (session.buyerType !== 'church') return { error: '只有教會身分可以邀請同工' };
  if (!isEmail(email)) return { error: '請填寫正確的 Email，例如 name@example.com' };
  if (email === session.email.toLowerCase()) return { error: '這是你自己的 Email，請填寫同工的 Email' };
  if (listCoworkers().includes(email)) return { error: '這位同工已經在清單裡' };
  saveCoworkers([...listCoworkers(), email]);
  return { email };
}
function removeCoworker(email) { saveCoworkers(listCoworkers().filter(e => e !== email)); }

/* 測試網址：只在示範環境有效，例如 ?as=free&date=2027-01-15。套用後從網址移除。
 * as 可填 visitor、free、church、personal、confirming、failed、timeout。 */
if (isDemo) {
  const q = new URLSearchParams(location.search);
  if (q.has('as') || q.has('date')) {
    if (q.has('date')) setMockDate(q.get('date'));       // 先設日期，範例訂單才會用對的價格
    if (q.has('as')) setMockIdentity(q.get('as'));
    q.delete('as'); q.delete('date');
    history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '') + location.hash);
  }
}

window.Wayfinders = {
  isDemo, KEY, FREE_CONTENT, SOURCES,
  getSession, setMockIdentity, signInDemo, signOut,
  canView, requireMember, requireLogin, signInUrl,
  toHref, safeNext, getSource, buildPurchaseUrl,
  saveReturnPoint, getReturnPoint, requestRestore, takeRestorePoint,
  getMockDate, setMockDate, getToday, resetAll,
  PRODUCT, PRICE_STAGES, getPricing,
  saveDraft, getDraft, clearDraft, validateInvoice, validatePurchase,
  createOrder, retryPayment, applyPaymentResult, receiveNotifications, getOrder, getOpenOrder, listOrders, getPayment,
  listCoworkers, inviteCoworker, removeCoworker,
};
})();
