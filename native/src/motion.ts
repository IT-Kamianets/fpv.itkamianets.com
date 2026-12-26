// Animate actual route and tab activations. Form fields, simulator controls,
// links, downloads and other activation-sensitive actions stay synchronous.
const changes=[
 '.workspace-tabs button','.course-nav button','.el-sample-nav button','.hub39','.leaf39','.all39','.picked40','.rail39 button:not(.brand39,.lit39)','.dock39 button',
 '.head40 button','.route40 button','.tab-body','.course-module','.course-lesson-list button',
 '.hub-modules button','.hub-lesson','.hub-resume button','.reader-close','.article-tabs button',
 '.avdesk>header button','.aventries button','.p38nav button','.p38grid aside>button',
 '.el-tabs button','.tc-tabs button','.pc-tabs button','.workbench-tabs button','.lesson-subtabs button',
 '.account-tabs button','.inspector-tabs button','.pane-tabs button','.command-result'
].join(',');
export function installMotion(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const root=document.documentElement;
 let replay=false,active:any,serial=0;
 function from(e:MouseEvent){
 if(replay||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||reduced.matches||document.querySelector('.quiet40'))return;
 const b=(e.target as Element)?.closest?.(changes) as HTMLButtonElement;
 if(!b||b.disabled||b.form||!b.closest('app-root'))return;
 const rect=b.getBoundingClientRect();root.style.setProperty('--from41',Math.round(rect.left+rect.width/2)+'px '+Math.round(rect.top+rect.height/2)+'px');
 const doc=document as any;
 const n=++serial;
 if(typeof doc.startViewTransition!=='function'){
  const cover=document.createElement('div');cover.className='veil41';document.body.append(cover);
  cover.animate([{opacity:.85},{opacity:0}],{duration:440,easing:'ease-out'}).finished.then(()=>cover.remove(),()=>cover.remove());return
 }
 e.stopImmediatePropagation();e.preventDefault();
 active?.skipTransition?.();
 let fired=false;
 const apply=()=>{if(fired||!b.isConnected||n!==serial)return;fired=true;replay=true;try{b.click()}finally{replay=false}};
 try{
 active=doc.startViewTransition(async()=>{apply();await Promise.resolve()});
 active.ready.catch(()=>{});active.finished.then(()=>{if(n===serial)active=null},apply);
 }catch{apply()}
 }
 document.addEventListener('click',from,true);
}
