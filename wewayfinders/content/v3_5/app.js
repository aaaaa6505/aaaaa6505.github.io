/* 復活號 12/16 Mockup v3.3: 保留 v3.2 教材，導覽與活動型態局部改造。
 * 不發送網路請求，不部署正式站，沒有捏造影片或附件網址。 */
(()=>{
'use strict';
const $=(s,ctx=document)=>ctx.querySelector(s),$$=(s,ctx=document)=>[...ctx.querySelectorAll(s)];
const activities=$$('.activity'),routes=['overview','activities','planning','downloads'];
const ROUTE_KEY='resurrection-mockup-v3.3';
function store(k,v){try{if(v===undefined)return localStorage.getItem(ROUTE_KEY+k);localStorage.setItem(ROUTE_KEY+k,String(v))}catch(e){return null}}
function setActivity(a,opened){if(!a)return;const body=$('.activity-body',a),button=$('.activity-toggle',a),summary=$('.activity-summary',a);if(!body||!button||!summary)return;
  body.hidden=!opened;summary.hidden=opened;button.setAttribute('aria-expanded',String(opened));
  const status=$('.activity-status',button);if(status)status.innerHTML=opened?'收合 <span aria-hidden="true">⌄</span>':'展開 <span aria-hidden="true">⌄</span>';
}
activities.forEach(a=>{setActivity(a,false);$('.activity-toggle',a)?.addEventListener('click',()=>setActivity(a,$('.activity-toggle',a).getAttribute('aria-expanded')!=='true'));
 $$('.summary-chip',a).forEach(b=>b.addEventListener('click',()=>{setActivity(a,true);const target=document.getElementById(b.dataset.target);if(target){history.replaceState(null,'','#'+target.id);target.scrollIntoView({block:'start',behavior:'instant'});}}));
});
/* v3.5：手機的「全部展開／收合」固定在頁首下方。按下後畫面停在目前正在看的活動卡片。 */
const tools=$('.collapse-all-tools'),siteHeader=$('.site-header'),phone=matchMedia('(max-width:760px)');
const isStuck=()=>!!(tools&&siteHeader)&&phone.matches&&window.scrollY>0&&tools.getBoundingClientRect().top<=siteHeader.offsetHeight+.5;
function setAll(opened){
 const line=tools?tools.getBoundingClientRect().bottom+10:0,keep=isStuck()?(activities.filter(a=>a.getBoundingClientRect().top<=line+1).at(-1)||activities[0]):null;
 const before=keep?Math.max(keep.getBoundingClientRect().top,line):0;
 activities.forEach(a=>setActivity(a,opened));
 if(keep)window.scrollBy({top:keep.getBoundingClientRect().top-before,behavior:'instant'});
}
if(tools&&siteHeader){
 const stuck=()=>tools.classList.toggle('is-stuck',isStuck());
 const measure=()=>{document.documentElement.style.setProperty('--header-now',siteHeader.offsetHeight+'px');stuck()};
 addEventListener('scroll',stuck,{passive:true});addEventListener('resize',measure);addEventListener('load',measure);measure();
}
$('#expand-all')?.addEventListener('click',()=>setAll(true));
$('#collapse-all')?.addEventListener('click',()=>setAll(false));
// Reading size: every .font-range / .font-output on the page stays in sync (活動內容 and 籌備指南).
/* v3：閱讀字級 10–24px，預設 14px；改用新的 localStorage key，不沿用 v2 存的 18px。 */
const FONT_KEY='resurrection-v3:font',FONT_MIN=10,FONT_MAX=24,FONT_DEFAULT=14;function fontStore(v){try{if(v===undefined)return localStorage.getItem(FONT_KEY);localStorage.setItem(FONT_KEY,String(v))}catch(e){return null}}const sliders=$$('.font-range'),fontOutputs=$$('.font-output');let fontNow=FONT_DEFAULT;
function fontSize(v){const n=Math.min(FONT_MAX,Math.max(FONT_MIN,Math.round(Number(v)||FONT_DEFAULT)));fontNow=n;document.documentElement.style.setProperty('--reading-size',n+'px');sliders.forEach(s=>s.value=n);fontOutputs.forEach(o=>o.textContent=n+'px');fontStore(n)}
if(sliders.length){fontSize(fontStore()||FONT_DEFAULT);sliders.forEach(s=>s.addEventListener('input',()=>fontSize(s.value)));$$('.font-step').forEach(b=>b.addEventListener('click',()=>fontSize(fontNow+(+b.dataset.step))))}
const dialog=$('#directory-dialog'),open=$('#open-directory'),close=$('#close-directory');let previousFocus=null;
function modal(on){if(!dialog)return;dialog.hidden=!on;document.body.style.overflow=on?'hidden':'';if(on){previousFocus=document.activeElement;close?.focus()}else{previousFocus?.focus?.()}}
open?.addEventListener('click',()=>modal(true));close?.addEventListener('click',()=>modal(false));(dialog&&$('[data-close-dialog]',dialog))?.addEventListener('click',()=>modal(false));
dialog?.addEventListener('keydown',e=>{if(e.key==='Escape')modal(false);if(e.key==='Tab'){const list=$$('a[href],button:not([disabled])',dialog).filter(el=>el.getClientRects().length);if(!list.length)return;const first=list[0],last=list.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
function currentRoute(id){if(routes.includes(id))return id;if(/^act-[1-6]$/.test(id)||/^(stage-|warmup-part-|adventure-event-|craft-|easter-stage-)/.test(id))return 'activities';if(/^planning-/.test(id))return 'planning';return 'overview'}
let current='';
function route(){const hash=decodeURIComponent(location.hash.slice(1));const view=currentRoute(hash);$$('.page-view').forEach(p=>p.hidden=p.dataset.view!==view);$$('[data-route]').forEach(a=>{const hit=a.dataset.route===view;a.classList.toggle('is-current',hit);if(hit)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(view!==current){current=view;window.scrollTo({top:0,behavior:'instant'})}
 if(hash && !routes.includes(hash)){
  if(/^act-[1-6]$/.test(hash)){const a=document.getElementById(hash);if(a)setActivity(a,true)}
  if(/^(stage-|warmup-part-|adventure-event-|craft-|easter-stage-)/.test(hash)){
   const el=document.getElementById(hash);const a=el?.closest('.activity');if(a)setActivity(a,true)
  }
  const el=document.getElementById(hash);if(el)requestAnimationFrame(()=>el.scrollIntoView({block:'start',behavior:'instant'}));
 }
 if(dialog&&!dialog.hidden)modal(false);
}
if($$('.page-view').length){window.addEventListener('hashchange',route);route();}
$$('.activity-sidebar-list a, .dialog-links a').forEach(a=>a.addEventListener('click',()=>{if(dialog&&!dialog.hidden)modal(false);if(location.hash===a.getAttribute('href'))route()}));
// Reading-size panel: opened from the Aa icon (nav row on desktop, header icons on mobile).
const fontPanel=$('#font-panel'),fontToggles=$$('.font-toggle');let fontOpener=null;
function fontPanelOpen(on,opener,restore=true){if(!fontPanel)return;fontPanel.hidden=!on;fontToggles.forEach(b=>b.setAttribute('aria-expanded',String(on)));
 if(on){fontOpener=opener;$('.font-range',fontPanel)?.focus()}else if(restore){fontOpener?.focus?.()}}
fontToggles.forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();fontPanelOpen(fontPanel.hidden,b)}));
document.addEventListener('click',e=>{if(fontPanel&&!fontPanel.hidden&&!fontPanel.contains(e.target))fontPanelOpen(false,null,false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fontPanel&&!fontPanel.hidden)fontPanelOpen(false)});
$$('.font-reset').forEach(b=>b.addEventListener('click',()=>fontSize(FONT_DEFAULT)));
// Sidebar: mark the activity (and adventure event / craft) currently in view.
const sideLinks=$$('.activity-sidebar-list a');
if(sideLinks.length&&'IntersectionObserver' in window){
 const byId=new Map(sideLinks.map(a=>[a.getAttribute('href').slice(1),a]));
 const watched=[...byId.keys()].map(id=>document.getElementById(id)).filter(Boolean);
 const visible=new Set();
 const mark=()=>{const top=watched.filter(el=>visible.has(el)&&el.getClientRects().length);
  const act=top.find(el=>el.classList.contains('activity')),sub=top.find(el=>!el.classList.contains('activity'));
  sideLinks.forEach(a=>{a.classList.remove('is-current');a.removeAttribute('aria-current')});
  [act,sub].forEach(el=>{const a=el&&byId.get(el.id);if(a){a.classList.add('is-current');a.setAttribute('aria-current','location')}})};
 const io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target));mark()},{rootMargin:'-140px 0px -55% 0px'});
 watched.forEach(el=>io.observe(el));
}
// Preserve and operate the 29 original total-organizer checklists.
$$('.task-row input[type=checkbox]').forEach((input,i)=>{const k=':task-'+i;input.disabled=false;input.checked=store(k)==='true';input.closest('.task-row')?.classList.toggle('is-done',input.checked);
 input.addEventListener('change',()=>{store(k,input.checked);input.closest('.task-row')?.classList.toggle('is-done',input.checked)})});
// 回頂端浮動按鈕：捲動超過 400px 才出現；點擊後捲回頂端，焦點移到頁首第一個連結，鍵盤使用者不會停在頁尾。
const toTop=$('.back-to-top');
if(toTop){const reducedTop=matchMedia('(prefers-reduced-motion: reduce)');let shown=false;
 const sync=()=>{const on=window.scrollY>400;if(on===shown)return;shown=on;if(on){toTop.hidden=false;requestAnimationFrame(()=>toTop.classList.add('is-shown'))}else{toTop.classList.remove('is-shown');if(document.activeElement===toTop)toTop.blur();setTimeout(()=>{if(!shown)toTop.hidden=true},220)}};
 toTop.addEventListener('click',()=>{window.scrollTo({top:0,behavior:reducedTop.matches?'instant':'smooth'});($('.site-header a[href]')||$('main [tabindex="0"], main a[href], main button'))?.focus({preventScroll:true})});
 addEventListener('scroll',sync,{passive:true});sync()}
})();
