/* 測試工具列：只在示範環境出現，用來切換身分和模擬日期。正式版不要載入這個檔案。 */
(() => {
'use strict';
const W = window.Wayfinders;
if (!W || !W.isDemo) return;

const s = W.getSession();
const now = s.status === 'paid' ? s.buyerType : s.status;
const options = [['visitor', '訪客'], ['free', '免費會員'], ['church', '付費會員（教會）'], ['personal', '付費會員（個人）']];

const style = document.createElement('style');
style.textContent = `
.devbar{position:fixed;left:0;top:45%;z-index:200;display:flex;align-items:flex-start;font:14px/1.5 system-ui,'Noto Sans TC',sans-serif;color:#302739}
.devbar-tab{writing-mode:vertical-rl;border:0;border-radius:0 8px 8px 0;background:#302739;color:#fff;padding:12px 6px;font:700 13px/1 inherit;font-size:13px;letter-spacing:.1em;cursor:pointer}
.devbar-tab:focus-visible,.devbar-panel :focus-visible{outline:3px solid #44BFE4;outline-offset:2px}
.devbar-panel{width:230px;padding:14px;background:#fff;border:2px solid #302739;border-radius:0 10px 10px 0;box-shadow:0 10px 30px rgba(0,0,0,.25)}
.devbar-panel label{display:block;margin:0 0 10px;font-weight:700}
.devbar-panel select,.devbar-panel input{display:block;box-sizing:border-box;width:100%;min-height:38px;margin-top:4px;padding:4px 8px;border:1px solid #9b8fa3;border-radius:6px;background:#fff;color:inherit;font:inherit}
.devbar-panel button{min-height:38px;padding:4px 10px;border:1px solid #9b8fa3;border-radius:6px;background:#f7f8fc;color:inherit;font:inherit;cursor:pointer}
.devbar-panel p{margin:0 0 10px;font-size:12px}
@media print{.devbar{display:none}}`;
document.head.append(style);

const bar = document.createElement('aside');
bar.className = 'devbar';
bar.setAttribute('aria-label', '測試工具列');
bar.innerHTML = `
<div class="devbar-panel" id="devbar-panel" hidden>
  <p>只在示範環境出現。切換身分會清掉該測試帳號的訂單。<br><a href="${W.toHref('flow.html')}">全部測試情境</a></p>
  <label>身分<select data-as>${options.map(([v, t]) => `<option value="${v}"${v === now ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
  <label>模擬日期<input data-date type="date" value="${W.getToday()}"></label>
  ${W.listOrders().some(o => o.status === 'confirming') ? '<button type="button" data-notify>模擬收到付款通知</button>' : ''}
  <button type="button" data-today>改回預設日期</button>
  <button type="button" data-reset>全部重設</button>
</div>
<button class="devbar-tab" type="button" aria-expanded="false" aria-controls="devbar-panel">測試</button>`;
document.body.append(bar);

const panel = bar.querySelector('.devbar-panel'), tab = bar.querySelector('.devbar-tab');
tab.addEventListener('click', () => { panel.hidden = !panel.hidden; tab.setAttribute('aria-expanded', String(!panel.hidden)); });
bar.querySelector('[data-as]').addEventListener('change', e => { W.setMockIdentity(e.target.value); location.reload(); });
bar.querySelector('[data-date]').addEventListener('change', e => { W.setMockDate(e.target.value); location.reload(); });
bar.querySelector('[data-notify]')?.addEventListener('click', () => { W.receiveNotifications(true); location.reload(); });
bar.querySelector('[data-today]').addEventListener('click', () => { W.setMockDate(null); location.reload(); });
bar.querySelector('[data-reset]').addEventListener('click', () => { W.resetAll(); location.reload(); });
})();
