import {Component,Input,Output,EventEmitter,ViewChild,ElementRef,AfterViewInit,OnDestroy} from '@angular/core';
import {CommonModule} from '@angular/common';
import * as THREE from 'three';
export const INSPECTION_CASES=[
 {id:'round',name:'Зразок A',feature:'Округлий контур',question:'Яка форма центральної області?',choices:['Овальна','Округла','Розділена'],correct:1,hint:'Порівняй ширину і висоту видимого контуру.',explanation:'Округла область майже однакова за шириною та висотою.'},
 {id:'oval',name:'Зразок B',feature:'Витягнутий контур',question:'Яка геометрична особливість видима?',choices:['Витягнута форма','Дві області','Вкраплення'],correct:0,hint:'Подивись, чи однакові ширина та висота.',explanation:'Контур помітно витягнутий по горизонталі.'},
 {id:'pair',name:'Зразок C',feature:'Окремі області',question:'Скільки окремих металевих областей?',choices:['Одна','Три','Дві'],correct:2,hint:'Знайди темний проміжок між світлими областями.',explanation:'Видимі дві окремі області, розділені проміжком.'},
 {id:'notch',name:'Зразок D',feature:'Нерівна межа',question:'Чим відрізняється зовнішня межа?',choices:['Вона рівномірна','Є помітна виїмка','Вона невидима'],correct:1,hint:'Розглянь правий бік контуру при більшому масштабі.',explanation:'Праворуч є виїмка, що порушує округлу форму.'},
 {id:'dots',name:'Зразок E',feature:'Вкраплення',question:'Що помітно на поверхні області?',choices:['Кілька темних крапок','Дві окремі області','Лише однорідний фон'],correct:0,hint:'Зміни фокус та роздивись внутрішню область.',explanation:'На світлій поверхні помітно кілька темних крапок.'},
 {id:'offset',name:'Зразок F',feature:'Зміщення',question:'Де розташована світла область відносно зовнішнього кільця?',choices:['У центрі','Ліворуч','Зміщена праворуч'],correct:2,hint:'Увімкни сітку і порівняй центр кільця з центром області.',explanation:'Центр світлої області зміщено праворуч від центру кільця.'}
];
export const SOLDER_TASKS=INSPECTION_CASES.map(x=>'inspection-'+x.id);
export const SOLDER_XP=50;
@Component({selector:'soldering-lab',standalone:true,imports:[CommonModule],templateUrl:'./soldering-lab.html'})
export class SolderingLab implements AfterViewInit,OnDestroy{
 @Input() done:string[]=[]; @Output() completed=new EventEmitter<string>();@Output() exitLab=new EventEmitter<void>(); 
 @ViewChild('boardCanvas') board!:ElementRef<HTMLCanvasElement>;@ViewChild('scopeCanvas') scope!:ElementRef<HTMLCanvasElement>;
 cases=INSPECTION_CASES;selected=0;zoom=2;focus=76;light=78;grid=false;panX=0;panY=0;answer=-1;feedback='';hint=false;correct=false;
 yaw=-.20;pitch=.88;boardZoom=1; private observer?:ResizeObserver;private dragging?:{type:'board'|'scope';x:number;y:number;startX:number;startY:number;id:number};private scene=new THREE.Scene(); private camera=new THREE.PerspectiveCamera(38,1,.1,100);private meshes:THREE.Mesh[]=[]; private sampleGroups:THREE.Group[]=[];private disposed=false;
 get sample(){return this.cases[this.selected]}get count(){return this.cases.filter(x=>this.done.includes('inspection-'+x.id)).length}get xp(){return SOLDER_XP*this.count}
 ngAfterViewInit(){this.makeBoard();this.observer=new ResizeObserver(()=>{if(!this.disposed)this.render()});this.observer.observe(this.board.nativeElement);this.observer.observe(this.scope.nativeElement);this.render()}
 select(i:number){if(i<0||i>=this.cases.length)return;this.selected=i;this.answer=-1;this.feedback='';this.correct=false;this.hint=false;this.panX=0;this.panY=0;this.render()}
 choose(i:number){this.answer=i;this.correct=i===this.sample.correct;this.feedback=this.correct?this.sample.explanation:'Не зовсім. Зміни масштаб або фокус і порівняй видимі форми.';if(this.correct&&!this.done.includes('inspection-'+this.sample.id))this.completed.emit('inspection-'+this.sample.id)}
 setZoom(v:number){this.zoom=Math.max(1,Math.min(5,v));this.panX=0;this.panY=0;this.drawScope()}
 setFocus(v:number){this.focus=v;this.drawScope()}setLight(v:number){this.light=v;this.drawScope()}toggleGrid(){this.grid=!this.grid;this.drawScope()}
 resetScope(){this.zoom=2;this.focus=76;this.light=78;this.panX=0;this.panY=0;this.grid=false;this.drawScope()}
 view(top:boolean){this.yaw=top?0:-.20;this.pitch=top?1.565:.88;this.drawBoard()} changeBoardZoom(f:number){this.boardZoom=Math.max(.75,Math.min(1.6,this.boardZoom*f));this.drawBoard()}
 start(e:PointerEvent,type:'board'|'scope'){if(e.button!==0)return;const el=e.currentTarget as HTMLCanvasElement;el.setPointerCapture(e.pointerId);this.dragging={type,x:e.clientX,y:e.clientY,startX:type==='board'?this.yaw:this.panX,startY:type==='board'?this.pitch:this.panY,id:e.pointerId}}
 move(e:PointerEvent){const d=this.dragging;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(d.type==='board'){this.yaw=d.startX-dx*.009;this.pitch=Math.max(.16,Math.min(1.565,d.startY+dy*.008));this.drawBoard()}else {this.panX=Math.max(-180,Math.min(180,d.startX+dx));this.panY=Math.max(-180,Math.min(180,d.startY+dy));this.drawScope()}}
 end(e:PointerEvent){const d=this.dragging;if(!d||d.id!==e.pointerId)return;this.dragging=undefined;if(d.type==='board'&&e.type==='pointerup'&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5){const rect=this.board.nativeElement.getBoundingClientRect();const x=e.clientX-rect.left,y=e.clientY-rect.top;let best=-1,dist=30;for(let i=0;i<this.sampleGroups.length;i++){const q=this.sampleGroups[i].position.clone().add(new THREE.Vector3(0,.16,0)).project(this.camera);const dd=Math.hypot((q.x*.5+.5)*rect.width-x,(.5-q.y*.5)*rect.height-y);if(dd<dist){best=i;dist=dd}}if(best>=0)this.select(best)}}
 private makeBoard(){
  const mesh=(g:THREE.Group,geo:THREE.BufferGeometry,col:number,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col}));m.position.set(x,y,z);g.add(m);this.meshes.push(m);return m};
  const base=new THREE.Group();base.userData['base']=true;this.scene.add(base);mesh(base,new THREE.BoxGeometry(7.5,.17,5.1),0x24554c,0,-.09,0);
  mesh(base,new THREE.BoxGeometry(7.27,.026,4.87),0x193d38,0,.012,0);
  for(const [x,z] of [[-3.39,-2.21],[3.39,-2.21],[-3.39,2.21],[3.39,2.21]]){const ring=mesh(base,new THREE.TorusGeometry(.14,.04,9,24),0x977a49,x,.06,z);ring.rotation.x=Math.PI/2}
  for(let i=0;i<6;i++){
   const g=new THREE.Group();g.position.set((i%3-1)*2.33,0,(Math.floor(i/3)-.5)*2.35);this.scene.add(g);this.sampleGroups.push(g);
   const tray=mesh(g,new THREE.CylinderGeometry(.79,.79,.046,36),0x98783e,0,.06,0);tray.userData['sample']=i;
   const ring=mesh(g,new THREE.TorusGeometry(.85,.025,8,36),0x4c776b,0,.064,0);ring.rotation.x=Math.PI/2;ring.userData['outline']=i;
   const sphere=(x:number,z:number,sx:number,sz:number,sy=.16)=>{const m=mesh(g,new THREE.SphereGeometry(1,28,14),0xb6c6c4,x,.14,z);m.scale.set(sx,sy,sz);m.userData['silver']=true;return m};
   if(i===0)sphere(0,0,.52,.52);if(i===1)sphere(0,0,.61,.35);if(i===2){sphere(-.32,0,.29,.35);sphere(.32,0,.29,.35)}
   if(i===3){sphere(-.13,0,.43,.49);sphere(.17,-.26,.31,.28);sphere(.17,.26,.31,.28)}
   if(i===4){sphere(0,0,.51,.51);for(const [x,z] of [[-.18,-.12],[.18,-.15],[.08,.18],[-.14,.25]]){const d=mesh(g,new THREE.SphereGeometry(1,12,8),0x415854,x,.29,z);d.scale.set(.055,.009,.055)}}
   if(i===5)sphere(.22,0,.37,.37);
  }
 }
 private render(){if(!this.board||!this.scope)return;this.drawBoard();this.drawScope()}
 private dimensions(canvas:HTMLCanvasElement){const rect=canvas.getBoundingClientRect();const w=Math.max(1,Math.floor(rect.width)),h=Math.max(1,Math.floor(rect.height)),d=Math.min(window.devicePixelRatio||1,1.6);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}const ctx=canvas.getContext('2d');ctx?.setTransform(d,0,0,d,0,0);return {ctx,w,h}}
 private drawBoard(){if(!this.board)return;const {ctx,w,h}=this.dimensions(this.board.nativeElement);if(!ctx||w<2||h<2)return;ctx.clearRect(0,0,w,h);
 const aspect=w/h;this.camera.aspect=aspect;this.camera.fov=aspect<1?51:40;const r=13/this.boardZoom;this.camera.position.set(Math.sin(this.yaw)*Math.cos(this.pitch)*r,Math.sin(this.pitch)*r,Math.cos(this.yaw)*Math.cos(this.pitch)*r);this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);this.scene.updateMatrixWorld(true);
 const project=(v:THREE.Vector3)=>{const q=v.clone().project(this.camera);return {x:(q.x*.5+.5)*w,y:(.5-q.y*.5)*h,z:q.z}};
 ctx.strokeStyle='#36575355';ctx.lineWidth=1;for(let i=-7;i<=7;i++){for(const l of [[new THREE.Vector3(i,-.2,-7),new THREE.Vector3(i,-.2,7)],[new THREE.Vector3(-7,-.2,i),new THREE.Vector3(7,-.2,i)]]){let a=project(l[0]),b=project(l[1]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}}
 const faces:any[]=[];const sun=new THREE.Vector3(-.4,1,.7).normalize();for(const m of this.meshes){const geometry=m.geometry,pos=geometry.attributes['position'],idx=geometry.index,mat=m.material as THREE.MeshStandardMaterial;let color=mat.color.clone().convertLinearToSRGB();if(m.userData['outline']===this.selected)color.setRGB(.37,.99,.72);const world=Array.from({length:pos.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld));const screen=world.map(project);
 for(let i=0;i<(idx?idx.count:pos.count);i+=3){const ids=[idx?idx.getX(i):i,idx?idx.getX(i+1):i+1,idx?idx.getX(i+2):i+2],a=world[ids[0]],b=world[ids[1]],c=world[ids[2]];const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(n.dot(this.camera.position.clone().sub(a))<=0)continue;const shade=.45+.55*Math.max(0,n.dot(sun)),points=ids.map(j=>screen[j]);const metal=m.userData['silver']?Math.pow(Math.max(0,n.dot(sun)),14)*65:0;const rgb=[color.r,color.g,color.b].map(v=>Math.min(255,Math.round(v*shade*255+metal)));faces.push({points,base:m.parent?.userData['base']?0:m.userData['sample']!==undefined||m.userData['outline']!==undefined?1:2,z:points.reduce((a,p)=>a+p.z,0)/3,color:'rgb('+rgb.join(',')+')'})}}
 faces.sort((a,b)=>a.base-b.base||b.z-a.z);for(const f of faces){ctx.beginPath();ctx.moveTo(f.points[0].x,f.points[0].y);ctx.lineTo(f.points[1].x,f.points[1].y);ctx.lineTo(f.points[2].x,f.points[2].y);ctx.closePath();ctx.fillStyle=f.color;ctx.strokeStyle=f.color;ctx.lineWidth=.45;ctx.fill();ctx.stroke()}
 ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';for(let i=0;i<6;i++){const p=project(this.sampleGroups[i].position.clone().add(new THREE.Vector3(0,.36,.97)));ctx.fillStyle=i===this.selected?'#a5ffda':'#a9c5b8';ctx.fillText(String.fromCharCode(65+i),p.x,p.y)}
 }
 private shape(ctx:CanvasRenderingContext2D,kind:string,x:number,y:number,rx:number,ry:number){
  ctx.save();ctx.translate(x,y);ctx.beginPath();if(kind==='notch'){ctx.moveTo(-rx,0);ctx.bezierCurveTo(-rx,-ry,rx*.6,-ry*1.23,rx*.88,-ry*.36);ctx.lineTo(rx*.24,0);ctx.lineTo(rx*.88,ry*.36);ctx.bezierCurveTo(rx*.6,ry*1.23,-rx,ry,-rx,0)}else ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.closePath();
  const grad=ctx.createLinearGradient(-rx,-ry,rx,ry);grad.addColorStop(0,'#fbfff9');grad.addColorStop(.19,'#aebebd');grad.addColorStop(.37,'#778e8d');grad.addColorStop(.48,'#eef5ee');grad.addColorStop(.60,'#9bb0ac');grad.addColorStop(1,'#405956');ctx.shadowColor='#051512';ctx.shadowBlur=10;ctx.shadowOffsetY=6;ctx.fillStyle=grad;ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.strokeStyle='#e6eee3';ctx.lineWidth=1.8;ctx.stroke();ctx.clip();
  const shine=ctx.createRadialGradient(-rx*.25,-ry*.48,1,-rx*.25,-ry*.48,rx*1.15);shine.addColorStop(0,'#ffffffaa');shine.addColorStop(.30,'#faffff25');shine.addColorStop(1,'#0a232a22');ctx.fillStyle=shine;ctx.fillRect(-rx,-ry,rx*2,ry*2);
  for(let i=0;i<280;i++){const xx=Math.sin(i*75.123)*rx,yy=Math.cos(i*58.81)*ry;ctx.fillStyle=i%2?'#d5e7e51c':'#102c302e';ctx.fillRect(xx,yy,.5+(i%4)*.35,.8)}
  ctx.restore();
 }
 private drawScope(){if(!this.scope)return;const {ctx,w,h}=this.dimensions(this.scope.nativeElement);if(!ctx||w<2||h<2)return;ctx.clearRect(0,0,w,h);ctx.fillStyle='#08171d';ctx.fillRect(0,0,w,h);const cx=w/2,cy=h/2,R=Math.min(w,h)*.445;
 ctx.save();ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.clip();ctx.fillStyle='#253c31';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(cx+this.panX,cy+this.panY);const scale=R/145*(.63+this.zoom*.245);ctx.scale(scale,scale);ctx.filter='blur('+Math.abs(76-this.focus)*.065+'px) brightness('+(.35+this.light/100*.84)+')';
 const bg=ctx.createRadialGradient(-105,-100,0,0,0,230);bg.addColorStop(0,'#507466');bg.addColorStop(.6,'#244e43');bg.addColorStop(1,'#122e2a');ctx.fillStyle=bg;ctx.fillRect(-800,-800,1600,1600);
 for(let i=0;i<1800;i++){const a=Math.sin(i*12.9898)*43758.5453,b=Math.sin(i*78.233)*13421.123;const xx=(a-Math.floor(a)) * 760-380,yy=(b-Math.floor(b))*760-380;ctx.fillStyle=i%3?'#b8d6af14':'#061d1b28';ctx.fillRect(xx,yy,1+(i%3)*.45,1+(i%3)*.35)}
 const brass=ctx.createLinearGradient(-94,-94,87,95);brass.addColorStop(0,'#f3d39a');brass.addColorStop(.3,'#ad8a50');brass.addColorStop(.55,'#e0b96f');brass.addColorStop(1,'#665030');ctx.beginPath();ctx.arc(0,0,103,0,Math.PI*2);ctx.fillStyle='#102c25';ctx.fill();ctx.strokeStyle='#6e9680';ctx.lineWidth=1;ctx.stroke();ctx.beginPath();ctx.arc(0,0,94,0,Math.PI*2);ctx.fillStyle=brass;ctx.fill();ctx.strokeStyle='#d4b97b';ctx.stroke();ctx.beginPath();ctx.arc(0,0,83,0,Math.PI*2);ctx.strokeStyle='#8b754b';ctx.lineWidth=1.5;ctx.stroke();const id=this.sample.id;
 if(id==='round')this.shape(ctx,'round',0,0,77,77);if(id==='oval')this.shape(ctx,'oval',0,0,83,48);if(id==='pair'){this.shape(ctx,'round',-43,0,35,46);this.shape(ctx,'round',43,0,35,46)}if(id==='notch')this.shape(ctx,'notch',0,0,78,75);if(id==='dots'){this.shape(ctx,'round',0,0,77,77);for(const [x,y,r] of [[-23,-21,6],[23,-16,5],[10,20,7],[-26,29,4]]){const d=ctx.createRadialGradient(x-1,y-1,0,x,y,r);d.addColorStop(0,'#0d201c');d.addColorStop(.75,'#263c37');d.addColorStop(1,'#9aa9a2');ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=d;ctx.fill()}}if(id==='offset')this.shape(ctx,'round',25,0,58,58);
 ctx.restore();const vignette=ctx.createRadialGradient(cx,cy,R*.62,cx,cy,R);vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#06161caa');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
 if(this.grid){ctx.strokeStyle='#a8ffd277';ctx.lineWidth=.8;for(let n=-3;n<=3;n++){ctx.beginPath();ctx.moveTo(cx+n*R/4,cy-R);ctx.lineTo(cx+n*R/4,cy+R);ctx.stroke();ctx.beginPath();ctx.moveTo(cx-R,cy+n*R/4);ctx.lineTo(cx+R,cy+n*R/4);ctx.stroke()}ctx.strokeStyle='#c0ffe0';ctx.beginPath();ctx.moveTo(cx-10,cy);ctx.lineTo(cx+10,cy);ctx.moveTo(cx,cy-10);ctx.lineTo(cx,cy+10);ctx.stroke()}
 ctx.restore();ctx.beginPath();ctx.arc(cx,cy,R+1,0,Math.PI*2);ctx.strokeStyle='#69948b';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,R+7,0,Math.PI*2);ctx.strokeStyle='#253d43';ctx.lineWidth=2;ctx.stroke();
 }
 ngOnDestroy(){this.disposed=true;this.observer?.disconnect();for(const m of this.meshes){m.geometry.dispose();(m.material as THREE.Material).dispose()}}
}
