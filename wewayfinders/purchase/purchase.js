/* 購買流程各頁的互動：購買頁、付款結果、訂單與發票。
 * 價格、訂單、身分都由 shared/store.js 提供，這裡只負責畫面。 */
(() => {
'use strict';
const W = window.Wayfinders;
const $ = (s, ctx = document) => ctx.querySelector(s), $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = n => 'NT$' + n.toLocaleString('en-US');
const params = new URLSearchParams(location.search);
const session = W.getSession();
const show = (node, on) => { node.hidden = !on; };
const BUYER = { church: '教會', personal: '個人' };
const gatewayUrl = payment => 'newebpay-demo.html?no=' + encodeURIComponent(payment.id);
const icon = d => `<svg aria-hidden="true" class="ico" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" viewBox="0 0 24 24">${d}</svg>`;
const CONTACT = '聯絡我們：<span class="tbd">〔待確認：聯絡方式〕</span>';

/* ---------- 頁首 ---------- */
const actions = $('.header-actions');
if (session.status === 'visitor') {
  $('[data-home]').href = '../site/index.html';
  $('[data-home]').setAttribute('aria-label', '復活號首頁');
  actions.innerHTML = `<a href="../site/index.html">回首頁</a><a href="${esc(W.signInUrl())}">註冊或登入</a>`;
} else {
  actions.innerHTML = '<a href="content/index.html#activities">回到教材</a>';
  actions.append(W.createAccountMenu());
}

/* 付款成功後要去的地方：回到來源章節，沒有來源就到教案內容 */
function startLink(from) {
  const s = W.getSource(from);
  if (!s) return { href: 'content/index.html#activities', text: '開始看教案' };
  if (s.id.startsWith('download')) return { href: s.page, text: '前往檔案下載' };
  if (s.id.startsWith('planning')) return { href: s.page, text: '開始看籌備指南' };
  return { href: s.page, text: '開始看' + (s.name.match(/《.+》/) || [s.name])[0] };
}
function invoiceText(o) {
  if (o.invoice === 'company') return `統編 ${esc(o.taxId)}，抬頭「${esc(o.invoiceTitle)}」`;
  if (o.invoice === 'carrier') return `手機條碼載具 ${esc(o.carrier)}`;
  return '捐贈';
}
const row = (dt, dd, cls = '') => `<div${cls && ` class="${cls}"`}><dt>${dt}</dt><dd>${dd}</dd></div>`;

/* ---------- 購買頁 ---------- */
function purchasePage() {
  const source = W.getSource(params.get('from')), from = source ? source.id : '';
  const form = $('#form'), button = $('#pay'), notice = $('#price-notice');
  let shown = null;                                       // 畫面上目前顯示的金額

  if (source) {
    const point = W.getReturnPoint(), same = point && point.from === from;
    const box = $('#source');
    box.innerHTML = `你剛才想看：${source.num ? source.num + ' ' : ''}${esc(source.name)}<a href="${esc(same ? point.path : source.page)}">返回剛才的位置</a>`;
    if (same) $('a', box).addEventListener('click', W.requestRestore);
    show(box, true);
  }
  else if (session.status !== 'visitor') {                // 從頂部按鈕進來：頁首的「回到教材」回到剛才的位置
    const point = W.getReturnPoint(), back = $('.header-actions > a');
    if (point && !point.from) { back.href = point.path; back.addEventListener('click', W.requestRestore); }
  }
  const confirming = W.listOrders().find(o => o.status === 'confirming');
  if (session.status === 'paid') {
    const go = startLink(from), a = $('#owned-go');
    a.href = go.href; a.textContent = go.text;
    return show($('#owned'), true);
  }
  if (confirming) {
    $('#confirming-go').href = 'result.html?order=' + confirming.id;
    return show($('#confirming'), true);
  }
  show($('#buy'), true);
  $('#login-notice a').href = W.signInUrl();

  /* 價格 */
  function renderPrice() {
    const { onSale, current, next } = W.getPricing();
    shown = current.amount;
    $$('[data-stage]').forEach(n => { n.textContent = current.name; });
    $$('[data-amount]').forEach(n => { n.textContent = money(current.amount); });
    $('[data-stage-total]').textContent = `合計（${current.name}）`;
    const day = s => s.from.slice(5).split('-').map(Number).join('/');
    $('[data-next]').textContent = (onSale ? '' : `${day(current)} 開賣。`) + (next ? `${day(next)} 起為 ${money(next.amount)}。` : '');
    show($('[data-next]'), !onSale || !!next);
    button.disabled = !onSale;
    button.textContent = onSale ? `前往付款 ${money(current.amount)}` : `${current.from.split('-').map(Number).join('/')} 開賣`;
    show($('#presale-notice'), !onSale);
    show($('#login-notice'), onSale && session.status === 'visitor');
  }
  function tellNewPrice(oldAmount) {
    const { current } = W.getPricing();
    notice.innerHTML = `<strong>價格已經改變。</strong>原本是 ${money(oldAmount)}，現在是${current.name} ${money(current.amount)}。確認後再按「前往付款」，會用新的金額建立訂單。`;
    show(notice, true);
  }
  renderPrice();
  const open = W.getOpenOrder();
  if (open && W.getPricing().onSale && open.amount !== shown) tellNewPrice(open.amount);

  /* 表單：草稿 */
  const draft = W.getDraft() || {};
  const f = form.elements;
  const TEXT = ['name', 'email', 'church', 'taxId', 'invoiceTitle', 'carrier'];
  let invoiceChosen = !!draft.invoiceChosen;
  TEXT.forEach(k => { f[k].value = draft[k] ?? ''; });
  if (!draft.email) f.email.value = session.email;
  if (!draft.name) f.name.value = session.name;
  if (draft.buyerType) f.buyerType.value = draft.buyerType;
  if (draft.invoice) f.invoice.value = draft.invoice;
  f.agree.checked = !!draft.agree && draft.agreedAmount === shown;   // 金額改變時要重新勾選
  function readForm() {
    const d = { buyerType: f.buyerType.value, invoice: f.invoice.value, agree: f.agree.checked, agreedAmount: shown, invoiceChosen, from };
    TEXT.forEach(k => { d[k] = f[k].value.normalize('NFKC').trim(); });
    d.taxId = d.taxId.replace(/[\s-]/g, '');
    d.carrier = d.carrier.toUpperCase();
    return d;
  }
  function syncFields() {
    const d = readForm();
    show($('[data-for=church]'), d.buyerType === 'church');
    $$('[data-invoice]').forEach(n => show(n, n.dataset.invoice === d.invoice));
    $('[data-buyer]').textContent = BUYER[d.buyerType];
  }
  function setError(key, text) {
    const p = $(`#${key}-error`), input = f[key];
    if (!p) return;
    p.textContent = text || '';
    show(p, !!text);
    text ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
  }
  syncFields();
  form.addEventListener('input', e => {
    if (e.target.name === 'invoice') invoiceChosen = true;
    /* 個人多半用載具；使用者自己選過發票就不再更動 */
    if (e.target.name === 'buyerType' && !invoiceChosen) f.invoice.value = e.target.value === 'personal' ? 'carrier' : 'company';
    syncFields();
    W.saveDraft(readForm());
    if (e.target.getAttribute('aria-invalid') && !W.validatePurchase(readForm())[e.target.name]) setError(e.target.name);
  });
  form.addEventListener('focusout', e => {                // 離開欄位時，只檢查已經填了內容的格式
    if (['email', 'taxId', 'carrier'].includes(e.target.name) && e.target.value) setError(e.target.name, W.validatePurchase(readForm())[e.target.name]);
  });

  /* 前往付款 */
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (button.disabled) return;
    const data = readForm(), errors = W.validatePurchase(data);
    [...TEXT, 'agree'].forEach(k => setError(k, errors[k]));
    const first = [...TEXT, 'agree'].filter(k => errors[k]).map(k => f[k]).sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1)[0];
    if (first) return first.focus();
    W.saveDraft(data);
    button.disabled = true;                               // 避免連按兩次重複送出
    button.textContent = '正在前往付款頁…';
    const result = W.createOrder(data, shown);
    if (result.payment) location.href = gatewayUrl(result.payment);
    else if (result.error === 'not-member') location.href = W.signInUrl();
    else if (result.error === 'price-changed') {
      const old = shown;
      renderPrice(); tellNewPrice(old);
      f.agree.checked = false; W.saveDraft(readForm());
      notice.focus();
    } else location.reload();                             // 已購買、確認中或還沒開賣：重新整理就會顯示正確畫面
  });
}

/* ---------- 付款結果 ---------- */
function resultPage() {
  const box = $('#result');
  let order = W.getOrder(params.get('order')), last = '';

  function view(o) {
    if (!o) return { title: '找不到這筆訂單', text: '這筆訂單不在目前登入的帳號裡。', actions: '<a class="btn" href="account.html#orders">查看訂單與發票</a>' };
    const go = startLink(o.from), again = `<button class="btn" data-retry type="button">重新付款</button>`;
    const edit = `<a href="${W.buildPurchaseUrl(o.from)}">修改購買資料</a>`;
    if (o.status === 'paid') return {
      cls: 'is-paid', icon: icon('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), title: '付款完成，全部教案已解鎖', text: '',
      rows: row('訂單編號', esc(o.id)) + row('付款時間', esc(o.paidAt)) + row('金額', money(o.amount)) + row('信用卡末四碼', esc(o.last4)) + row('發票', invoiceText(o)) + row('發票寄送', esc(o.email)),
      actions: `<a class="btn" href="${go.href}">${esc(go.text)}</a><a href="account.html#orders">查看訂單與發票</a>` };
    if (o.status === 'confirming') return {
      cls: 'is-confirming', icon: '<span class="spinner"></span>', title: '正在確認付款結果',
      text: '通常幾秒內完成，請不要重複付款。可以先離開，之後到<a href="account.html#orders">「訂單與發票」</a>查看。',
      rows: row('訂單編號', esc(o.id)) + row('金額', money(o.amount)) };
    if (o.failReason === 'replaced') return {
      title: '這筆訂單沒有付款', text: '價格改變後，已經改用新的訂單。', rows: row('訂單編號', esc(o.id)) + row('金額', money(o.amount)),
      actions: '<a class="btn" href="account.html#orders">查看訂單與發票</a>' };
    if (o.status === 'pending') return {
      title: '這筆訂單還沒付款', text: '已填的資料都還在，可以繼續付款。', rows: row('訂單編號', esc(o.id)) + row('金額', money(o.amount)),
      actions: `<button class="btn" data-retry type="button">前往付款 ${money(o.amount)}</button>${edit}` };
    const timeout = o.failReason === 'timeout';
    return {
      cls: 'is-failed', icon: icon('<path d="M12 6.5v7M12 17.5v.01"/>'), title: timeout ? '付款時間已過' : '付款沒有完成',
      text: timeout ? '教材尚未解鎖。已填的資料都還在，可以重新付款。' : '教材尚未解鎖，可以換一張卡再試。如果銀行顯示已扣款，請聯絡我們。',
      rows: row('訂單編號', esc(o.id)) + row('金額', money(o.amount)), actions: again + edit, contact: true };
  }
  function render() {
    const v = view(order);
    document.title = `${v.title}｜復活號`;
    box.innerHTML = `<div class="result-head ${v.cls || ''}">${v.icon ? `<span class="result-icon">${v.icon}</span>` : ''}<div><h1>${v.title}</h1>${v.text ? `<p>${v.text}</p>` : ''}</div></div>
      <p class="notice is-price" id="new-price" tabindex="-1" hidden></p>
      ${v.actions ? `<div class="actions">${v.actions}</div>` : ''}${v.contact ? `<p class="contact">${CONTACT}</p>` : ''}
      ${v.rows ? `<dl class="panel rows in-result">${v.rows}</dl>` : ''}`;
    const retry = $('[data-retry]', box);
    if (retry) retry.addEventListener('click', () => pay(retry, order.amount));
    const church = order && order.status === 'paid' && order.buyerType === 'church';
    if (church) coworkerBox($('#invite'), true);
    show($('#invite'), church);
  }
  function pay(button, amount) {
    if (button.disabled) return;
    button.disabled = true;
    const result = W.retryPayment(order.id, amount);
    if (result.payment) { button.textContent = '正在前往付款頁…'; location.href = gatewayUrl(result.payment); return; }
    if (result.error !== 'price-changed') return location.reload();
    /* 跨過漲價日：先告知新金額，按下確認才建立新訂單 */
    const { current } = W.getPricing(), note = $('#new-price');
    note.innerHTML = `<strong>價格已經改變。</strong>原本是 ${money(order.amount)}，現在是${current.name} ${money(current.amount)}。確認後會用新的金額建立訂單。`;
    show(note, true);
    const confirm = button.cloneNode();
    confirm.disabled = false;
    confirm.removeAttribute('data-retry');
    confirm.dataset.confirm = '';
    confirm.textContent = `用新價格付款 ${money(current.amount)}`;
    confirm.addEventListener('click', () => pay(confirm, current.amount));
    button.replaceWith(confirm);
    note.focus();
  }
  function refresh() {                                    // 只有訂單狀態改變才重畫
    order = W.getOrder(params.get('order'));
    const key = order ? order.status + order.failReason : 'none';
    if (key === last) return;
    last = key;
    render();
  }
  refresh();
  setInterval(() => { if (order && order.status === 'confirming') refresh(); }, 1000);
  addEventListener('storage', refresh);
}

/* ---------- 同工：結果頁的「邀請同工」和帳號頁的「管理同工」共用 ---------- */
function coworkerBox(box, optional) {
  box.innerHTML = `${optional ? '<h2>邀請同工</h2>' : ''}<p>教會身分不限同工帳號數量。${optional ? '也可以略過，之後在「管理同工」邀請。' : ''}</p>
    <form class="invite-form" novalidate style="margin-top:14px"><div class="invite-row"><div class="field"><label for="coworker">同工的 Email</label><input id="coworker" type="email" inputmode="email" autocomplete="off" aria-describedby="coworker-error"></div>
    <button class="btn btn-plain" type="submit">加入清單</button></div><p class="error" id="coworker-error" hidden></p></form>
    <p class="visually-hidden" role="status"></p><ul class="people" aria-label="同工清單"></ul><p class="hint" style="margin-top:10px;font-size:14px;color:var(--muted)">示範版只會加入清單，不會寄出邀請信。</p>`;
  const input = $('#coworker', box), error = $('#coworker-error', box), list = $('.people', box), status = $('[role=status]', box);
  const setError = text => {
    error.textContent = text || ''; show(error, !!text);
    text ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
  };
  function render() {
    const people = W.listCoworkers();
    list.innerHTML = people.map(e => `<li><span>${esc(e)}</span><button class="link-button" type="button" data-email="${esc(e)}" aria-label="移除 ${esc(e)}">移除</button></li>`).join('');
    show(list, people.length);
  }
  $('form', box).addEventListener('submit', e => {
    e.preventDefault();
    const r = W.inviteCoworker(input.value);
    setError(r.error);
    if (!r.error) { status.textContent = `已加入 ${r.email}`; input.value = ''; render(); }
    input.focus();
  });
  list.addEventListener('click', e => {
    const b = e.target.closest('[data-email]');
    if (!b) return;
    W.removeCoworker(b.dataset.email);
    status.textContent = `已移除 ${b.dataset.email}`;
    render(); input.focus();
  });
  render();
}

/* ---------- 訂單與發票 ---------- */
function accountPage() {
  const STATUS = { pending: '待付款', confirming: '確認中', paid: '已付款', failed: '付款失敗' };
  const box = $('#order-list');
  function render() {
    const orders = W.listOrders();
    box.innerHTML = orders.map(o => `<article class="panel"><div class="order-top"><h3>${esc(o.id)}</h3><span class="status is-${o.status}">${STATUS[o.status]}</span></div>
      <dl class="rows">${row('日期', esc(o.createdAt))}${row('教材', esc(o.product))}${row('購買身分', BUYER[o.buyerType] + (o.buyerType === 'church' ? `，${esc(o.church)}` : ''))}${row('金額', money(o.amount))}
      ${row('付款方式', '信用卡一次付清' + (o.last4 ? `，末四碼 ${esc(o.last4)}` : ''))}${row('發票資料', invoiceText(o))}${row('發票開立', '<span class="tbd">〔待確認：發票開立方式〕</span>')}</dl>
      ${o.status === 'paid' ? '' : `<a class="order-link" href="result.html?order=${o.id}">${o.status === 'confirming' ? '查看付款結果' : o.failReason === 'replaced' ? '查看原因' : '查看並重新付款'}</a>`}</article>`).join('')
      || `<div class="panel"><p>目前沒有訂單。</p><a class="order-link" href="${W.buildPurchaseUrl()}">查看購買方案</a></div>`;
  }
  render();
  if (session.buyerType === 'church') { coworkerBox($('#coworker-box')); show($('#coworkers'), true); }
  setInterval(() => { if ($('.status.is-confirming', box) && !W.listOrders().some(o => o.status === 'confirming')) location.reload(); }, 1000);
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

({ purchase: purchasePage, result: resultPage, account: accountPage })[document.body.dataset.page]?.();

/* 按上一頁回來時重新載入，顯示最新的訂單狀態 */
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
})();
