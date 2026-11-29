/* 天路尋航｜復活號 v3.0 輕量互動。無外部依賴、完全離線可操作。 */
(() => {
  'use strict';
  const root=document.documentElement;
  const site=document.getElementById('page-site');
  const fontSlider=document.getElementById('font-size-range');
  const fontOutput=document.getElementById('font-size-value');
  const reset=document.getElementById('font-size-reset');
  const lineSelect=document.getElementById('line-spacing-select');
  const warmCheck=document.getElementById('warm-paper');
  const backTop=document.querySelector('.back-to-top');
  const modules=[...document.querySelectorAll('.lesson-section')];
  const sourceKey='wayfinders-resurrection-2027-v3';
  const storage=(key,val) => { try { if(val===undefined)return localStorage.getItem(sourceKey+key);localStorage.setItem(sourceKey+key,String(val)); } catch(e){return null;} };
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const pxDefault=18;
  function updateFont(value){
    const n=clamp(Number.isFinite(+value)?Math.round(+value):pxDefault,16,24);
    root.style.setProperty('--reading-size',`${n}px`);
    fontSlider.value=n;
    fontOutput.textContent=`${n}px`;
    document.querySelectorAll('[data-font-step]').forEach(b=>{
      const d=+b.dataset.fontStep;b.disabled=(d<0&&n===16)||(d>0&&n===24);
    });
    storage(':font',n);
  }
  if(fontSlider){
    fontSlider.addEventListener('input',()=>updateFont(fontSlider.value));
    document.querySelectorAll('[data-font-step]').forEach(b=>b.addEventListener('click',()=>updateFont(+fontSlider.value+(+b.dataset.fontStep))));
    reset.addEventListener('click',()=>updateFont(pxDefault));
    updateFont(storage(':font')||pxDefault);
  }
  if(lineSelect){
    const cached=storage(':line');lineSelect.value=['1.6','1.8','2'].includes(cached)?cached:'1.8';
    root.style.setProperty('--reading-height',lineSelect.value);
    lineSelect.addEventListener('change',()=>{root.style.setProperty('--reading-height',lineSelect.value);storage(':line',lineSelect.value)});
  }
  if(warmCheck){
    warmCheck.checked=storage(':warm')==='true';
    site.classList.toggle('reader-warm',warmCheck.checked);
    warmCheck.addEventListener('change',()=>{site.classList.toggle('reader-warm',warmCheck.checked);storage(':warm',warmCheck.checked)});
  }
  // 章節內容預設全開；收合僅為教師自主閱讀輔助。
  function setModule(module,open){
    const btn=module.querySelector('.module-toggle');const body=module.querySelector('.module-body');
    if(!btn||!body)return;
    body.hidden=!open;btn.setAttribute('aria-expanded',String(open));
    btn.innerHTML=open?'收合 <span aria-hidden="true">⌃</span>':'展開 <span aria-hidden="true">⌃</span>';
  }
  modules.forEach(m=>{const btn=m.querySelector('.module-toggle');btn?.addEventListener('click',()=>setModule(m,btn.getAttribute('aria-expanded')!=='true'));});
  // 桌機/抽屜兩層目錄的展開/收合。
  document.querySelectorAll('.toc-toggle').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const item=document.getElementById(btn.getAttribute('aria-controls'));
      if(!item)return;
      const next=btn.getAttribute('aria-expanded')!=='true';
      btn.setAttribute('aria-expanded',String(next));item.hidden=!next;
    });
  });
  const overlay=document.getElementById('outline-panel');
  const openBtn=document.getElementById('outline-toggle');
  const closeBtn=document.getElementById('outline-close');
  let focusReturn=null;
  function setDrawer(open){
    if(!overlay)return;
    overlay.hidden=!open;
    openBtn.setAttribute('aria-expanded',String(open));
    document.body.style.overflow=open?'hidden':'';
    if(open){focusReturn=document.activeElement;closeBtn.focus();}
    else focusReturn?.focus?.();
  }
  openBtn?.addEventListener('click',()=>setDrawer(true));
  closeBtn?.addEventListener('click',()=>setDrawer(false));
  overlay?.querySelector('[data-close-outline]')?.addEventListener('click',()=>setDrawer(false));
  overlay?.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();setDrawer(false)}
    if(e.key==='Tab'){
      const focusable=[...overlay.querySelectorAll('a[href],button:not([disabled])')].filter(el=>el.getClientRects().length>0);
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  });
  // Clicking any internal anchor expands its containing chapter, then navigates immediately.
  document.querySelectorAll('a[href^="#"]').forEach(anchor=>{
    anchor.addEventListener('click',event=>{
      const id=anchor.getAttribute('href').slice(1);
      const target=document.getElementById(id);if(!target)return;
      event.preventDefault();
      const module=target.closest('.lesson-section');if(module)setModule(module,true);
      if(!overlay.hidden)setDrawer(false);
      // close compact menu when selecting an item
      const mobileIndex=document.querySelector('.mobile-full-index');if(mobileIndex?.open)mobileIndex.open=false;
      history.replaceState(null,'','#'+id);
      target.scrollIntoView({behavior:'instant',block:'start'});
      // Keep the focusable heading context without adding tab stop to normal navigation.
    });
  });
  if(location.hash){const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target){const module=target.closest('.lesson-section');if(module)setModule(module,true);}}
  // Status highlighting for long single-page teaching flow.
  const navLinks=[...document.querySelectorAll('.sidebar-outline a,.drawer-outline a,.mobile-outline a,.mobile-shortcuts a')];
  function updateActive(){
    const pos=window.innerWidth<=1100?190:148;
    let active=modules[0];
    for(const m of modules)if(m.getBoundingClientRect().top<=pos)active=m;
    const activeId=active?.id;
    const subHeads=[...document.querySelectorAll('.submodule')].filter(el=>el.closest('.lesson-section')===active);
    let currentSub=null;
    for(const el of subHeads)if(el.getBoundingClientRect().top<=pos+35)currentSub=el.id;
    navLinks.forEach(a=>{
      let linkId=(a.getAttribute('href')||'').slice(1);
      const on=linkId===activeId||(linkId===currentSub);
      a.classList.toggle('is-current',on);
      if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    });
    backTop?.classList.toggle('is-visible',window.scrollY>650);
  }
  let ticking=false;
  window.addEventListener('scroll',()=>{
    if(ticking)return;ticking=true;requestAnimationFrame(()=>{updateActive();ticking=false});
  },{passive:true});
  window.addEventListener('resize',updateActive);
  updateActive();
  backTop?.addEventListener('click',()=>{window.scrollTo({top:0,behavior:'instant'});history.replaceState(null,'',location.pathname+location.search)});
  // Event checklist is local to this browser; no network data is submitted.
  document.querySelectorAll('[data-task-id]').forEach(input=>{
    const key=':task:'+input.dataset.taskId;
    input.checked=storage(key)==='true';
    input.closest('.task-row')?.classList.toggle('is-done',input.checked);
    input.addEventListener('change',()=>{storage(key,input.checked);input.closest('.task-row')?.classList.toggle('is-done',input.checked)});
  });
})();
