/* 頁首的帳號選單，教材頁和購買流程各頁共用。
 * 「訂單與發票」給付費會員，以及有訂單的免費會員（例如付款還在確認中）。 */
(() => {
'use strict';
const W = window.Wayfinders;
W.createAccountMenu = () => {
  const session = W.getSession(), isFree = session.status === 'free', church = session.buyerType === 'church';
  const status = isFree ? '免費會員' : `付費會員（${church ? '教會' : '個人'}）`;
  const t = document.createElement('template');
  t.innerHTML = `<div class="account">
    <button aria-controls="account-menu" aria-expanded="false" aria-label="帳號選單" class="account-button" title="帳號選單" type="button"><svg aria-hidden="true" class="ico" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></button>
    <div class="account-menu" hidden id="account-menu">
      <p class="account-email"></p><p class="account-status">${status}</p>
      ${!isFree || W.listOrders().length ? `<a href="${W.toHref('account.html')}#orders">訂單與發票</a>` : ''}
      ${church ? `<a href="${W.toHref('account.html')}#coworkers">管理同工</a>` : ''}
      <button class="account-signout" type="button">登出</button>
    </div></div>`;
  const box = t.content.firstElementChild;
  box.querySelector('.account-email').textContent = session.email;
  const btn = box.querySelector('.account-button'), menu = box.querySelector('.account-menu');
  const toggle = on => { menu.hidden = !on; btn.setAttribute('aria-expanded', String(on)); };
  btn.addEventListener('click', () => toggle(menu.hidden));
  document.addEventListener('click', e => { if (!box.contains(e.target)) toggle(false); });
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); btn.focus(); } });
  box.addEventListener('focusout', e => { if (e.relatedTarget && !box.contains(e.relatedTarget)) toggle(false); });
  box.querySelector('.account-signout').addEventListener('click', () => { W.signOut(); location.href = W.toHref('signin.html'); });
  return box;
};
})();
