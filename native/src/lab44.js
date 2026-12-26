// Independent mathematical measurement bench.
export function idealReading(voltage,resistance,closed){
 const u=Math.min(5,Math.max(0,Number(voltage)||0));
 const r=Math.min(20,Math.max(1,Number(resistance)||1));
 const i=closed?u/r:0;
 return {u:closed?u:0,r,i,p:closed?u*i:0};
}

if(typeof document!=='undefined'){
 const q=(r,s)=>r.querySelector(s);
 const qa=(r,s)=>[...r.querySelectorAll(s)];
 const n=(v,d=2)=>Number(v).toFixed(d);
 function round(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);
 }
 function fillRound(ctx,x,y,w,h,r,fill,stroke){
  round(ctx,x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}
 }
 function gradient(ctx,x0,y0,x1,y1,stops){
  const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const [at,c] of stops)g.addColorStop(at,c);return g;
 }
 function circle(ctx,x,y,r,fill,stroke,line=1){
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
 }
 function text(ctx,t,x,y,size=12,color='#c0d0d2'){
  ctx.font=size+'px ui-monospace, Consolas, monospace';ctx.fillStyle=color;ctx.fillText(t,x,y)
 }
 function mountMeter(host){
  host.classList.add('lab44');
  host.innerHTML=`
  <div class="lab44-title"><div><p>ВІРТУАЛЬНА ЛАБОРАТОРІЯ</p><h1>Стенд електричних величин</h1><span>Ідеальна навчальна модель опору та вимірювання</span></div><div class="lab44-chip"><i></i> Offline</div></div>
  <div class="lab44-grid lab44-meter-grid">
   <aside class="lab44-panel lab44-tools"><h2>Навчальне джерело</h2><div class="lab44-supply"><span>U</span><output data-u-display>3.0</output><small>V</small></div>
    <label>Напруга <output data-u-text>3.0 В</output><input data-u type="range" min="0" max="5" step=".5" value="3" aria-label="Напруга в ідеальній моделі"></label>
    <label>Опір <output data-r-text>2 кОм</output><input data-r type="range" min="1" max="20" step="1" value="2" aria-label="Опір в ідеальній моделі"></label>
    <button class="lab44-primary" type="button" data-power aria-pressed="false">Увімкнути модель</button>
    <p class="lab44-muted">Віртуальні значення не є параметрами реального обладнання.</p>
   </aside>
   <section class="lab44-panel lab44-board"><div class="lab44-panel-head"><div><h2>Навчальна схема</h2><small>Джерело · умовний перемикач · ідеальний опір</small></div><span class="lab44-chip" data-circuit-status>РОЗІМКНЕНО</span></div>
    <canvas data-circuit width="900" height="460" aria-label="Ідеалізована модель електричного кола"></canvas>
    <div class="lab44-metrics"><div><small>Струм</small><strong data-current>0.00 мА</strong></div><div><small>Потужність</small><strong data-power-display>0.00 мВт</strong></div><div><small>Опір</small><strong data-resistance>2 кОм</strong></div></div>
   </section>
   <aside class="lab44-panel lab44-inspector"><h2>Віртуальний мультиметр</h2><div class="lab44-meter"><div class="lab44-meter-screen"><small data-mode-text>V</small><output data-meter>0.00</output><span data-unit>В</span></div><div class="lab44-meter-modes"><button data-mode="u" class="on" aria-pressed="true">V</button><button data-mode="i" aria-pressed="false">I</button><button data-mode="r" aria-pressed="false">Ω</button></div><div class="lab44-meter-ports"><i></i><i></i></div></div>
    <button class="lab44-primary" data-record>Записати вимір</button>
    <div class="lab44-journal-head"><h3>Журнал</h3><button data-clear class="lab44-quiet">Очистити</button></div><div data-log class="lab44-journal"><small>Немає записів.</small></div>
   </aside>
  </div><p class="lab44-note">Синтетична математична модель U–I–R; не монтажна схема та не інструкція з підключення реального обладнання. Інші збережені навчальні прилади доступні в межах цього розділу.</p>`;
  const u=q(host,'[data-u]'),r=q(host,'[data-r]'),canvas=q(host,'[data-circuit]');let closed=false,mode='u',entries=[];
  function draw(a){
   const c=canvas.getContext('2d');if(!c)return;const W=900,H=460;
   c.clearRect(0,0,W,H);c.fillStyle=gradient(c,0,0,W,H,[[0,'#22323a'],[1,'#101c24']]);c.fillRect(0,0,W,H);
   c.strokeStyle='#a6c5cf13';c.lineWidth=.6;
   for(let x=0;x<W;x+=25){c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()}
   for(let y=0;y<H;y+=25){c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
   fillRound(c,64,54,772,336,15,'#0d1a24','#445f72');
   const wire=closed?'#93eacc':'#82959f';
   c.strokeStyle=wire;c.lineWidth=4;c.lineJoin='round';c.lineCap='round';
   c.beginPath();c.moveTo(215,230);c.lineTo(215,124);c.lineTo(384,124);c.moveTo(484,124);c.lineTo(692,124);c.lineTo(692,210);c.moveTo(692,290);c.lineTo(692,334);c.lineTo(215,334);c.lineTo(215,270);c.stroke();
   fillRound(c,160,230,110,40,8,'#28343c','#91acb3');text(c,'ДЖЕРЕЛО',176,255,12,'#c8dce2');text(c,n(a.u,1)+' В',171,205,17,'#e5f9ed');
   circle(c,384,124,7,'#e9c687');circle(c,484,124,7,'#e9c687');
   c.strokeStyle=wire;c.lineWidth=5;c.beginPath();c.moveTo(384,124);c.lineTo(closed?484:459,closed?124:86);c.stroke();
   fillRound(c,692-23,210,46,80,5,'#c4ad79','#ead6a0');text(c,'R',684,253,18,'#222');text(c,a.r+' кОм',728,253,16,'#e5f9ed');
   text(c,closed?'ІДЕАЛЬНА МОДЕЛЬ ЗАМКНЕНА':'МОДЕЛЬ РОЗІМКНЕНА',295,55,16,closed?'#8fe5ba':'#f1bb8a');
   text(c,'I = U/R   •   P = U×I',343,422,15,'#b9cbd6');
  }
  function values(){return idealReading(u.value,r.value,closed)}
  function show(){
   const a=values(),unit=mode==='u'?'В':mode==='i'?'мА':'кОм',v=mode==='u'?a.u:mode==='i'?a.i:a.r;
   q(host,'[data-u-display]').textContent=n(Number(u.value),1);
   q(host,'[data-u-text]').textContent=n(Number(u.value),1)+' В';q(host,'[data-r-text]').textContent=r.value+' кОм';
   q(host,'[data-current]').textContent=n(a.i)+' мА';q(host,'[data-power-display]').textContent=n(a.p)+' мВт';q(host,'[data-resistance]').textContent=a.r+' кОм';
   q(host,'[data-meter]').textContent=n(v);q(host,'[data-unit]').textContent=unit;q(host,'[data-mode-text]').textContent=mode==='u'?'V':mode==='i'?'I':'Ω';
   q(host,'[data-power]').textContent=closed?'Вимкнути модель':'Увімкнути модель';q(host,'[data-power]').setAttribute('aria-pressed',String(closed));
   q(host,'[data-circuit-status]').textContent=closed?'ЗАМКНЕНО':'РОЗІМКНЕНО';
   draw(a);
  }
  function journal(){
   const el=q(host,'[data-log]');el.replaceChildren();
   if(!entries.length){const small=document.createElement('small');small.textContent='Немає записів.';el.append(small);return}
   entries.forEach((entry,i)=>{const row=document.createElement('div');row.textContent=(entries.length-i)+'. '+entry;el.append(row)})
  }
  [u,r].forEach(e=>e.addEventListener('input',show));
  q(host,'[data-power]').addEventListener('click',()=>{closed=!closed;show()});
  qa(host,'[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;qa(host,'[data-mode]').forEach(btn=>{btn.classList.toggle('on',btn===b);btn.setAttribute('aria-pressed',String(btn===b))});show()}));
  q(host,'[data-record]').addEventListener('click',()=>{entries.unshift(q(host,'[data-mode-text]').textContent+' = '+q(host,'[data-meter]').textContent+' '+q(host,'[data-unit]').textContent);entries=entries.slice(0,12);journal()});
  q(host,'[data-clear]').addEventListener('click',()=>{entries=[];journal()});
  show();
 }
 let pending=false;
 function mount(){
  pending=false;
  const root=document.querySelector('app-root');if(!root)return;
  for(const [sel,fn] of [['[data-lab44-meter]',mountMeter]]){
   const host=root.querySelector(sel);if(host&&!host.dataset.mounted){host.dataset.mounted='1';fn(host)}
  }
 }
 const root=document.querySelector('app-root');
 if(root){new MutationObserver(()=>{if(!pending){pending=true;requestAnimationFrame(mount)}}).observe(root,{childList:true,subtree:true});mount()}
}
