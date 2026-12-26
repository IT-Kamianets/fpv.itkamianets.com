// RC42 UI enhancement. No card details, tracking or automatic payment.
export const PAYMENT_URL = 'https://www.privat24.ua/send/lcw84';
export function validPaymentLink(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && u.hostname.includes('.') && !u.username && !u.password ? u.href : '';
  } catch { return ''; }
}

// A purely visual route direction. Navigation itself remains synchronous.
export function routeMotion47(x,y,width,height,major){
  if(!major)return {x:0,y:9,duration:260};
  const w=Math.max(1,width),h=Math.max(1,height);
  return {x:Math.max(-28,Math.min(28,(x/w-.5)*64)),y:Math.max(-20,Math.min(20,(y/h-.5)*48)),duration:520};
}

export function shouldAnimate48(mode,systemReduced){return mode==='on'||(mode!=='off'&&!systemReduced)}

if (typeof document !== 'undefined') {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let dialog, priorFocus, previousRoute = '', previousDetail = '', scheduled = false, transition = null, pulse = null, origin = '50% 50%', source47 = null, flight47 = null, entry48 = null, entryTimer48 = 0;
  const $ = (sel, root = document) => root.querySelector(sel);
  const element = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  function closeSupport() {
    if (dialog?.open) dialog.close();
  }
  function openSupport() {
    priorFocus = document.activeElement;
    if (!dialog) {
      dialog = element('dialog', 'support42');
      dialog.setAttribute('aria-labelledby','support42-title');
      const head = element('div', 'support42-head');
      const title = element('h2', '', 'Підтримати AERVYX');
      title.id = 'support42-title';
      const close = element('button','support42-close','×');
      close.type = 'button';
      close.setAttribute('aria-label','Закрити');
      close.addEventListener('click',closeSupport);
      head.append(title,close);
      const intro = element('p','support42-intro','Добровільна підтримка розвитку освітньої платформи.');
      const url=validPaymentLink(PAYMENT_URL);
      const info=element('p','support42-status',url?'Суму ти обираєш у Приват24. Перед підтвердженням перевір отримувача й суму переказу.':'Оплата поки недоступна');
      dialog.append(head,intro,info);
      if(url){
        const pay=element('a','support42-action','Відкрити Приват24 ↗');
        pay.href=url;pay.target='_blank';pay.rel='noopener noreferrer';
        const copy=element('button','support42-copy','Скопіювати посилання');
        copy.type='button';
        const link=element('input','support42-url');
        link.readOnly=true;link.value=url;link.setAttribute('aria-label','Посилання Приват24');
        link.addEventListener('click',()=>link.select());
        const message=element('span','support42-message');message.setAttribute('role','status');
        copy.addEventListener('click',async()=>{
          try{await navigator.clipboard.writeText(url);message.textContent='Посилання скопійовано'}
          catch{link.focus();link.select();message.textContent='Посилання виділено. Вибери «Копіювати».'}
        });
        dialog.addEventListener('close',()=>message.textContent='');
        dialog.append(pay,copy,link,message);
      }
      dialog.addEventListener('close',()=>priorFocus?.isConnected&&priorFocus.focus());
      dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSupport()}});
      document.body.append(dialog);
    }
    if(!dialog.open){dialog.showModal();$('.support42-close',dialog)?.focus()}
  }
  function attachSupport(host){
    if(!host||$('.support42-trigger',host))return;
    const btn=element('button','support42-trigger','♡ Підтримати');
    btn.type='button';btn.setAttribute('aria-label','Підтримати AERVYX');btn.addEventListener('click',openSupport);
    host.append(btn);
  }
  // Observe completed route rendering instead of canceling/replaying clicks.
  // Game play inputs are never delayed or intercepted.
  document.addEventListener('click', e => {
    const b = e.target instanceof Element ? e.target.closest('.hub39,.leaf39,.all39,.picked40,.rail39 button,.dock39 button,.focus43-back,.hub-modules button,.hub-lesson,.tc-tabs button,.article-tabs button,.reader-close,.aventries button,.command-result,.academy-tools43 button') : null;
    if (!b) return;
    const r = b.getBoundingClientRect();
    origin = Math.round(r.x+r.width/2)+'px '+Math.round(r.y+r.height/2)+'px';
    source47={x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,tree:!!b.closest('.av39'),at:performance.now()};
    // Do not delay, cancel, or replay navigation.
    if(source47.tree&&motionOn48()){
      const flash=element('div','tap48-flash');flash.setAttribute('aria-hidden','true');
      Object.assign(flash.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
      document.body.append(flash);setTimeout(()=>flash.remove(),600);
    }
    // Capture fires before framework handlers; check actual rendered state again.
    queueMicrotask(schedule);setTimeout(schedule,60);

  }, {capture:true, passive:true});
  function motionOn48(){
    return shouldAnimate48(document.documentElement.dataset.motion48,reduced.matches);
  }
  function removeEffects47(){
    clearTimeout(entryTimer48);
    entry48?.classList.remove('route48-entry','route48-minor');entry48=null;
    transition?.cancel();transition=null;
    pulse?.remove();pulse=null;
    flight47?.remove();flight47=null;
  }
  function animateRoute(target, major, quiet) {
    if (quiet || !target) {removeEffects47();return}
    removeEffects47();
    const source=source47&&performance.now()-source47.at<1000?source47:null;
    const m=routeMotion47(source?.x??innerWidth/2,source?.y??innerHeight/2,innerWidth,innerHeight,major);
    // CSS-driven entry stays visible even where Web Animations API is absent.
    entry48=target;
    target.style.setProperty('--entry48-x',m.x+'px');
    target.style.setProperty('--entry48-y',(m.y||12)+'px');
    target.classList.remove('route48-entry','route48-minor');
    void target.offsetWidth;
    target.classList.add(major?'route48-entry':'route48-minor');
    entryTimer48=setTimeout(()=>{target.classList.remove('route48-entry','route48-minor');if(entry48===target)entry48=null},760);
    if (!major) return;
    const veil = element('div','focus43-veil route47-veil');
    veil.style.setProperty('--origin43',source?origin:'50% 50%');
    veil.setAttribute('aria-hidden','true');
    document.body.append(veil);pulse=veil;
    if(!veil.animate){veil.classList.add('route48-fade');setTimeout(()=>veil.remove(),650);source47=null;return}
    const a=veil.animate([{opacity:.72},{opacity:.22,offset:.42},{opacity:0}],{duration:480,easing:'ease-out',fill:'forwards'});
    const cleanup=()=>{veil.remove();if(pulse===veil)pulse=null};
    a.finished.then(cleanup,cleanup);
    // A lightweight, non-interactive outline follows the clicked tree node.
    // It is not a duplicate control or content overlay.
    if(source?.tree){
      const r=target.getBoundingClientRect();
      const tx=Math.max(34,Math.min(innerWidth-34,r.left+r.width/2));
      const ty=Math.max(36,Math.min(innerHeight-36,r.top+36));
      const trace=element('div','route47-trace');
      const w=Math.max(25,source.w),h=Math.max(22,source.h);
      Object.assign(trace.style,{left:(source.x-w/2)+'px',top:(source.y-h/2)+'px',width:w+'px',height:h+'px'});
      trace.setAttribute('aria-hidden','true');document.body.append(trace);flight47=trace;
      const trail=trace.animate([{opacity:.92,transform:'translate(0,0) scale(1)'},{opacity:.78,offset:.23},{opacity:0,transform:'translate('+(tx-source.x)+'px,'+(ty-source.y)+'px) scale(.22)'}],{duration:490,easing:'cubic-bezier(.3,.75,.2,1)',fill:'forwards'});
      const done=()=>{trace.remove();if(flight47===trace)flight47=null};
      trail.finished.then(done,done);
    }
    source47=null;
  }
  function refresh(){
    scheduled=false;
    const root=$('app-root');
    if(!root)return;
    const rail=$('.rail39',root), plans=$('.avstand .avplans',root);
    attachSupport(rail);attachSupport(plans?.parentElement);
    const shell=$('.app-shell.nova40',root);
    const desk=$('.avdesk',root), reader=$('.course-overlay',root), tree=$('.av39',root);
    const title=(sel, host=root)=>$(sel,host)?.textContent?.trim()||'';
    let route='', detail='', target=null;
    if(desk){
      route='desk:'+title('.focus43-current strong',desk);
      detail=title('#avread h1',desk)||title('.p38nav .lit',desk);
      target=$('.avbook,.avstand,.p38',desk)||desk;
    }else if(reader){
      route='reader';
      detail=title('.course-article h1',reader)+'|'+title('.article-tabs .active,.article-tabs [aria-pressed=true]',reader);
      target=$('.course-article',reader)||reader;
    }else if(tree){
      route='home'; target=$('.board39',tree)||tree;
      detail=$('.group39.open39',tree)?.dataset.n??'';
    }else if(shell){
      route=(shell.dataset.page||'')+':'+title('.focus43-current strong',shell);
      detail=title('.tc-tabs .active,.el-tabs .active,.pc-tabs .active,.workbench-tabs .active,.account-tabs .active',shell);
      target=$('.page-content',shell)||shell;
      if(route.startsWith('training:')&&previousRoute===route)target=$('.tc-game-layout,.tc-analytics',shell)||target;
    }
    const quiet=!motionOn48()||!!$('.quiet40',root);
    const major=route!==previousRoute;
    if(quiet)removeEffects47();
    if(previousRoute&&route&&(major||detail!==previousDetail)){
      // On mobile, only opening the chosen branch animates its leaves, not the entire tree.
      if(route==='home'&&!major){
        const twig=$('.group39.open39 .twigs39',tree);
        if(twig)animateRoute(twig,false,quiet);
      }else animateRoute(target,major,quiet);
    }
    previousRoute=route;previousDetail=detail;
  }
  function schedule(){
    if(scheduled)return;scheduled=true;requestAnimationFrame(refresh);
  }
  new MutationObserver(schedule).observe(document.querySelector('app-root')||document.body,{childList:true,subtree:true,attributes:true,characterData:true,attributeFilter:['data-page','class','aria-pressed','aria-expanded']});
  window.addEventListener('hashchange',schedule);
  reduced.addEventListener?.('change',schedule);
  schedule();
}
