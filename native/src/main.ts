import {aurora} from './aurora';
import {StudioRaster} from './software';
import {nodes40,sections40,captions40,glyph40} from './orbit';
import {sidebarInactive,trapDialogTab} from './ui-accessibility';
import 'zone.js';import '@angular/compiler';
import {Component,AfterViewInit,OnInit,OnDestroy,ElementRef,ViewChild,Input,Output,EventEmitter,ChangeDetectorRef,inject,NgZone} from '@angular/core';
import {volume} from './volume';
import {CommonModule} from '@angular/common';
import {bootstrapApplication} from '@angular/platform-browser';
import {renderConfig,canRender,RenderQuality} from './performance';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';


import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const PARTS=[
 {id:'frame',name:'Рама',en:'FRAME',desc:'Механічна основа моделі. Утримує компоненти й захищає їх від випадкових механічних пошкоджень.'},
 {id:'motors',name:'Двигуни',en:'MOTORS',desc:'Перетворюють електричну енергію на обертання. У навчальній моделі їх показано як чотири окремі модулі.'},
 {id:'props',name:'Пропелери',en:'PROPELLERS',desc:'Обертання лопатей створює потік повітря. Зона пропелерів потребує особливої уваги до безпеки.'},
 {id:'board',name:'Політний контролер',en:'FC',desc:'Електронний модуль, що обробляє дані датчиків і команди керування.'},
 {id:'camera',name:'Камера',en:'CAMERA',desc:'Камера забезпечує вид від першої особи для спортивного пілотування.'},
 {id:'esc',name:'ESC',en:'ESC',desc:'Модуль керування обертанням електродвигунів. У моделі показано його загальне місце в електронній системі.'},
 {id:'vtx',name:'Відеомодуль',en:'VTX',desc:'Передає відеозображення для перегляду під час спортивного FPV.'},
 {id:'rx',name:'Приймач',en:'RX',desc:'Приймає команди від пульта у спортивній моделі.'},
 {id:'antenna',name:'Антена',en:'ANTENNA',desc:'Елемент радіосистеми, що приймає або передає електромагнітні сигнали.'},
 {id:'battery',name:'Акумулятор',en:'BATTERY',desc:'Зберігає електричну енергію для живлення електроніки. Пошкоджені акумулятори не слід використовувати.'}
];
@Component({selector:'drone-view',standalone:true,imports:[CommonModule],template:`
<div class="scene" #host [class.advanced-scene]="advanced">
 <div class="photo-render" *ngIf="photoMode"><img [src]="'./assets/renders/'+(photoDetail&&selected?selected:explode?'exploded':'all')+'.webp'" [alt]="photoDetail&&selected?selectedName:explode?'Фоторендер розібраної моделі':'Фоторендер зібраної моделі'"></div>
 <div class="viewport-tools" *ngIf="controls">
  <div class="tool-group"><button title="Інтерактивна 3D-модель" [class.active]="!photoMode" (click)="photoMode=false">3D</button><button *ngIf="allowPhoto" title="Фотореалістичний рендер" [class.active]="photoMode" (click)="photoMode=true;photoDetail=false">Фото</button><button title="Скинути камеру" (click)="reset()">↺</button><button title="Обертати автоматично" (click)="photoMode=false;spin=!spin" [class.active]="spin">⟳</button></div>
  <div class="tool-group part-actions"><button (click)="setExplode(100)" [class.active]="spread===100">Розібрати</button><button (click)="setExplode(0)" [class.active]="spread===0">Зібрати</button></div>
  <div class="tool-group"><button *ngIf="!photoMode" title="Анімація лопатей" (click)="toggle41()" [class.active]="blades41">Лопаті</button><button title="На весь екран" (click)="full()">⛶</button></div>
 </div>
 <div class="axis-gizmo"><span class="axis-y">Y</span><span class="axis-z">Z</span><span class="axis-x">X</span><span>⬡</span></div>
 <div class="explorer-view-badge" *ngIf="advanced">{{photoMode?'Фоторендер':unsupported?'AURORA · CPU 3D':'AURORA · WEBGL'}}</div>
 <div #partLabel class="explorer-part-label" [class.label-enabled]="advanced&&labels&&!photoMode&&!!selected&&!hiddenParts.includes(selected)"><i></i><span>{{selectedName}}</span></div>
 <div class="view-settings" *ngIf="controls&&!photoMode"><button (click)="preset('perspective')" [class.active]="view==='perspective'">3D</button><button (click)="preset('top')" [class.active]="view==='top'">Зверху</button><button (click)="preset('front')" [class.active]="view==='front'">Спереду</button><button *ngIf="advanced" (click)="preset('side')" [class.active]="view==='side'">Збоку</button><button title="Ізолювати вибраний компонент" [class.active]="isolate" (click)="isolate=!isolate">Ізоляція</button></div>
 <div class="lab-zoom" *ngIf="advanced&&!photoMode"><button title="Збільшити масштаб" aria-label="Збільшити масштаб" (click)="zoom(.82)">+</button><button title="Зменшити масштаб" aria-label="Зменшити масштаб" (click)="zoom(1.22)">−</button><button title="Підпис вибраної деталі" [class.active]="labels" (click)="labels=!labels" aria-label="Підпис деталі">Aa</button></div>
 <div class="photo-switch" *ngIf="advanced&&photoMode&&selected"><button [class.active]="!photoDetail" (click)="photoDetail=false">Вся модель</button><button [class.active]="photoDetail" (click)="photoDetail=true">Деталь крупним планом</button></div>
 <div class="scene-help">{{photoMode?'Фоторендер навчальної моделі':'Перетягни для обертання · Колесо для масштабу'}}</div>
 <div class="explode-slider" *ngIf="advanced"><div><label for="lab-spread">Ступінь розбирання</label><strong>{{spread}}%</strong></div><input id="lab-spread" type="range" min="0" max="100" step="1" [value]="spread" (input)="setExplode(+$any($event.target).value)" aria-label="Ступінь розбирання"><div class="slider-labels"><span>Зібрано</span><span>Рознесено</span></div></div>
</div>`})
class DroneView implements OnInit,AfterViewInit,OnDestroy {
 @ViewChild('host') host!:ElementRef; @ViewChild('partLabel') partLabel!:ElementRef; @Input() quality:RenderQuality='auto';@Input() landing=false; @Input() allowSpin=true;
 key40(e:KeyboardEvent){
 if(e.key==='+'||e.key==='-'){e.preventDefault();this.zoom(e.key==='+'?.85:1.15);return}
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();this.spin=false;const center=this.orbit.target;
 const sphere=new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(center));
 sphere.theta+=e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0;
 sphere.phi+=e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0;
 this.camera.position.setFromSpherical(sphere.makeSafe()).add(center);this.orbit.update()
 }
 @Input() advanced=false; @Input() allowPhoto=true; @Input() hiddenParts:string[]=[]; @Input() controls=false; @Input() selected=''; @Input() initialExplode=false; @Output() thumbs=new EventEmitter<Record<string,string>>(); @Output() part=new EventEmitter<string>(); explode=false;spread=0;spin=true;unsupported=false;photoMode=false;photoDetail=false;labels=true;get selectedName(){return PARTS.find(p=>p.id===this.selected)?.name||''};view="perspective";isolate=false;private destroyed=false;private renderFps=60;private intersection?:IntersectionObserver;private visible=true;
 private renderer?:THREE.WebGLRenderer;private canvas!:HTMLCanvasElement;private context?:CanvasRenderingContext2D;private scene!:THREE.Scene;private camera!:THREE.PerspectiveCamera;private orbit!:OrbitControls;private raf=0;private observer!:ResizeObserver;private root=new THREE.Group();private groups=new Map<string,{g:THREE.Group,p:THREE.Vector3,d:THREE.Vector3}>();private meshes:THREE.Mesh[]=[];private start={x:0,y:0};private ray=new THREE.Raycaster();
 private cd=inject(ChangeDetectorRef);private zone=inject(NgZone);
 private raster41=new StudioRaster();blades41=false;
 private reduce41=matchMedia('(prefers-reduced-motion: reduce)');
 ngOnChanges(changes:any){if(changes.allowSpin&&!changes.allowSpin.firstChange){if(!this.allowSpin){this.spin=false;this.blades41=false}else if(this.landing){this.spin=true;this.blades41=true}}}
 toggle41(){this.blades41=!this.blades41;this.photoMode=false}
 
 ngOnInit(){this.setExplode(this.initialExplode?100:0);this.blades41=this.landing&&this.allowSpin;this.spin=this.allowSpin&&!this.controls;}
 ngAfterViewInit(){const el=this.host.nativeElement;
 const compact=this.quality==='eco'||(this.quality==='auto'&&(innerWidth<760||matchMedia('(pointer: coarse)').matches));
 try{this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});this.renderer.setPixelRatio(renderConfig(this.quality,devicePixelRatio,innerWidth,matchMedia('(prefers-reduced-motion: reduce)').matches).dpr);this.renderer.setClearColor(0x000000,0);this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.15;this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.canvas=this.renderer.domElement;}catch{this.unsupported=true;this.canvas=document.createElement('canvas');this.context=this.canvas.getContext('2d')!;this.photoMode=false;}el.prepend(this.canvas);this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(37,1,.1,100);this.camera.position.set(...(this.landing?[5.7,4.75,9.35]:this.advanced?[7.4,5.7,9.0]:[6.7,4.9,8.1]) as [number,number,number]);this.orbit=this.zone.runOutsideAngular(()=>new OrbitControls(this.camera,this.canvas));this.orbit.enableDamping=true;this.orbit.target.set(0,this.advanced?.95:.63,0);this.orbit.minDistance=5;this.orbit.maxDistance=17;this.scene.add(new THREE.HemisphereLight(0xe6f3ff,0x26303b,2.3));const l=new THREE.DirectionalLight(0xffffff,3.5);l.position.set(3,7,5);this.scene.add(l);const rim=new THREE.DirectionalLight(0x7ddcff,3);rim.position.set(-5,3,-4);this.scene.add(rim);if(this.landing){const edge=new THREE.DirectionalLight(0xffa347,3.5);edge.position.set(5,2,-4);this.scene.add(edge);this.orbit.enablePan=false;this.orbit.addEventListener("start",()=>{if(this.spin)this.zone.run(()=>this.spin=false)})}this.scene.add(this.root);if(this.renderer&&!compact){try{const env=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(this.renderer);this.scene.environment=pmrem.fromScene(env,.06).texture;this.scene.environmentIntensity=1.1;env.dispose();pmrem.dispose()}catch{}}
 const grid=new THREE.GridHelper(14,28,0x375468,0x1d303d);grid.position.y=-.55;grid.material.transparent=true;grid.material.opacity=.58;if(!this.landing)this.scene.add(grid);
 const ring=new THREE.Mesh(new THREE.RingGeometry(3.75,3.78,100),new THREE.MeshBasicMaterial({color:0x86d7a0,side:THREE.DoubleSide,transparent:true,opacity:.28}));ring.rotation.x=-Math.PI/2;ring.position.y=-.53;if(!this.landing)this.scene.add(ring);
 const rotors=aurora(this.root,this.groups,this.meshes,compact&&!!this.renderer);this.generateThumbs();
 this.canvas.setAttribute('aria-label','AERVYX Aurora · обертова 3D-модель');this.canvas.addEventListener('pointerdown',this.down,true);this.canvas.addEventListener('pointerup',this.up);this.canvas.addEventListener('pointercancel',this.scheduleResume42);
 this.observer=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;const cfg=renderConfig(this.quality,devicePixelRatio,innerWidth,matchMedia('(prefers-reduced-motion: reduce)').matches);this.renderFps=cfg.fps;if(this.renderer){this.renderer.setPixelRatio(compact?1:cfg.dpr);this.renderer.setSize(w,h)}else {const scale=Math.min(1.05,720/Math.max(1,w),540/Math.max(1,h));this.canvas.width=Math.round(w*scale);this.canvas.height=Math.round(h*scale);}this.camera.aspect=w/Math.max(h,1);this.camera.fov=this.landing?Math.max(33,Math.atan(.452/Math.max(.35,this.camera.aspect))*360/Math.PI):this.camera.aspect<.85?58:this.camera.aspect<1.1?49:37;this.camera.updateProjectionMatrix();});this.observer.observe(el);
 if(typeof IntersectionObserver!=='undefined'){this.intersection=new IntersectionObserver(e=>{this.visible=e[0]?.isIntersecting??true});this.intersection.observe(el)}
 let previousStyle="",previousSpread=-1;
 let last=-1000,still40="",velocity=0,phase=0,idleTime47=0,idleMix47=0,shown48=this.spread,from48=this.spread,target48=this.spread,started48=0;const loop=(now=performance.now())=>{this.raf=requestAnimationFrame(loop);const fps=this.renderer?this.renderFps:Math.min(36,this.renderFps);if(!canRender(last,now,fps,document.hidden,this.photoMode,this.visible))return;const dt=Math.min(.2,(now-last)*.001);last=now;
 this.orbit.autoRotate=this.spin&&this.allowSpin;this.orbit.autoRotateSpeed=this.landing?.95:.65;this.orbit.update(dt);
 const running=this.blades41&&this.spread===0&&shown48<.01&&this.allowSpin;
 velocity+=((running?1:0)-velocity)*(1-Math.exp(-5*dt));
 if(velocity<.002&&!running)velocity=0;
 phase=(phase+dt*velocity*2.4)%(Math.PI*2);
 for(const r of rotors)r.rotation.y=phase*r.userData.sign;
 // Presentation-only idle pose. It does not model flight or motor dynamics.
 const idle47=this.landing&&this.spin&&this.spread===0&&this.allowSpin;
 idleMix47=!this.allowSpin?0:idleMix47+((idle47?1:0)-idleMix47)*(1-Math.exp(-6*dt));
 if(!idle47&&idleMix47<.003)idleMix47=0;
 idleTime47+=dt;
 this.root.position.y=.17*idleMix47*Math.sin(idleTime47*1.55);
 this.root.rotation.z=.018*idleMix47*Math.sin(idleTime47*1.18);
 let moving=velocity>0||idleMix47>0;
// Animate the pre-existing visual separation with a fixed-duration ease.
if(target48!==this.spread){from48=shown48;target48=this.spread;started48=now}
const t48=this.allowSpin?Math.min(1,Math.max(0,(now-started48)/900)):1;
shown48=from48+(target48-from48)*(1-Math.pow(1-t48,3));
if(t48===1)shown48=target48;
if(shown48!==target48)moving=true;
if(previousSpread!==shown48){
 previousSpread=shown48;
 for(const {g,p,d} of this.groups.values())g.position.copy(p).addScaledVector(d,shown48/100);
}
const style=this.selected+'|'+this.isolate+'|'+this.hiddenParts.join(',');

if(this.landing&&!moving&&!this.spin){
 const sig=[style,this.spread,this.canvas.width,this.canvas.height,this.meshes.length,...this.camera.position.toArray().map(v=>v.toFixed(5))].join('/');
 if(!moving&&!this.spin&&sig===still40)return;
 still40=sig;
}else still40='';
if(style!==previousStyle){
 previousStyle=style;
for(const m of this.meshes){m.visible=!this.hiddenParts.includes(m.userData['part'])&&(!this.isolate||!this.selected||m.userData['part']===this.selected);const mats=Array.isArray(m.material)?m.material:[m.material];for(const raw of mats){const mat=raw as THREE.MeshStandardMaterial;if(mat.emissive){const accent=this.selected&&m.userData['part']===this.selected;mat.emissive.set(accent?0xff992a:m.userData.glow?m.userData.color:0x000000);mat.emissiveIntensity=accent?.25:m.userData.glow?1.2:0;}}}
}
if(!this.photoMode){if(this.renderer)this.renderer.render(this.scene,this.camera);else this.drawFallback();if(this.advanced)this.updateLabel();}};this.zone.runOutsideAngular(loop);this.cd.detectChanges();}
 private drawFallback(){if(!this.context)return;this.scene.updateMatrixWorld(true);this.camera.updateMatrixWorld(true);this.raster41.draw(this.context,this.camera,this.meshes,this.selected)}
 private generateThumbs(){if(!this.controls)return;const result:Record<string,string>={};for(const id of ['all',...PARTS.map(p=>p.id)])result[id]='./assets/renders/'+id+'.webp';setTimeout(()=>this.thumbs.emit(result),0)}
 setExplode(value:number){this.spread=Math.max(0,Math.min(100,value));this.explode=this.spread>0;this.photoDetail=false;this.photoMode=false}
 zoom(factor:number){if(!this.orbit)return;this.photoMode=false;this.spin=false;const delta=this.camera.position.clone().sub(this.orbit.target);delta.setLength(THREE.MathUtils.clamp(delta.length()*factor,this.orbit.minDistance,this.orbit.maxDistance));this.camera.position.copy(this.orbit.target).add(delta);this.orbit.update()}
 private updateLabel(){const el=this.partLabel?.nativeElement as HTMLElement;if(!el)return;const item=this.groups.get(this.selected);if(!item||!this.labels||this.hiddenParts.includes(this.selected)){el.style.visibility='hidden';return}
 const local=new THREE.Vector3(0,.15,0);if(this.selected==='motors'||this.selected==='props')local.set(1.9,.3,1.9);
 // Use the actual mesh bounds for geometry loaded from the detailed asset, rather than assuming dimensions.
 const g=item.g;const mesh=g.children.find(x=>x instanceof THREE.Mesh) as THREE.Mesh|undefined;let world:THREE.Vector3;
 if(mesh&&mesh.geometry&&this.selected!=='motors'&&this.selected!=='props'){if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();world=mesh.geometry.boundingBox!.getCenter(new THREE.Vector3()).applyMatrix4(mesh.matrixWorld)}else world=g.localToWorld(local);
 const v=world.project(this.camera);el.style.visibility=v.z>1||Math.abs(v.x)>.94||Math.abs(v.y)>.82?'hidden':'visible';el.style.left=((v.x+1)*50)+'%';el.style.top=((1-v.y)*50)+'%'}
 preset(v:string){this.view=v;this.photoMode=false;this.spin=false;const center=new THREE.Vector3(0,.85,0);this.orbit.target.copy(center);if(v==='top')this.camera.position.set(0,11,.001);else if(v==='front')this.camera.position.set(0,2.5,10.5);else if(v==='side')this.camera.position.set(10.5,2.5,0);else this.camera.position.set(6.7,5.5,8.3);this.orbit.update()}
  full(){const el=this.host.nativeElement;if(document.fullscreenElement)document.exitFullscreen?.();else el.requestFullscreen?.()}
 private resume42=false;private resumeTimer42=0;
 toggleSpin42(){window.clearTimeout(this.resumeTimer42);this.resume42=false;this.spin=!this.spin&&this.allowSpin;}
 private scheduleResume42=()=>{window.clearTimeout(this.resumeTimer42);if(!this.resume42)return;this.resumeTimer42=window.setTimeout(()=>{this.zone.run(()=>{this.spin=!this.destroyed&&this.allowSpin;this.resume42=false;this.cd.markForCheck()})},2800)};
 private down=(e:PointerEvent)=>{window.clearTimeout(this.resumeTimer42);this.resume42=this.landing&&(this.spin||this.resume42);this.start={x:e.clientX,y:e.clientY};this.spin=false;};private up=(e:PointerEvent)=>{this.scheduleResume42();if(Math.hypot(e.clientX-this.start.x,e.clientY-this.start.y)>5)return;const r=this.canvas.getBoundingClientRect();this.scene.updateMatrixWorld(true);this.camera.updateMatrixWorld(true);this.ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);const hit=this.ray.intersectObjects(this.meshes.filter(m=>m.visible))[0];if(hit)this.zone.run(()=>this.part.emit(hit.object.userData['part']));else if(this.landing)this.zone.run(()=>this.part.emit(''));};
 reset(){this.camera?.position.set(5.7,4.75,9.35);this.orbit?.target.set(0,.63,0);this.blades41=this.landing&&this.allowSpin;this.orbit?.update();this.setExplode(0);this.isolate=false;this.spin=this.landing&&this.allowSpin;this.view='perspective';this.photoMode=false;}
 ngOnDestroy(){this.destroyed=true;window.clearTimeout(this.resumeTimer42);this.canvas?.removeEventListener('pointercancel',this.scheduleResume42);cancelAnimationFrame(this.raf);this.observer?.disconnect();this.intersection?.disconnect();this.canvas?.removeEventListener('pointerdown',this.down,true);this.canvas?.removeEventListener('pointerup',this.up);this.orbit?.dispose();this.scene?.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});this.scene?.environment?.dispose();this.renderer?.dispose();}
}
import {LESSONS,MODULES,SOURCES} from './curriculum';
import {ElectronicsLab,ELECTRONICS_TASKS} from './electronics-lab';
import {ARCHIVED_TASKS,ARCHIVED_XP} from './archived-progress';
import {AcademyExperiment} from './academy-experiment';
import {UavAwareness} from './uav-awareness';
import {TrainingCenter,TRAINING_XP,GAME_IDS,LEVEL_IDS,validSession,TrainingLayout} from './training-center';
import {ProgressionCenter} from './progression-center';
import {TREE_FOLDERS,TREE_PAGE_COPY} from './knowledge-map';
import {cleanProgress,dailyBonus,levelInfo,AVATARS} from './progression-model';
import type {ProgressData} from './progression-model';
import type {TrainingSession} from './training-center';
const NAV=[{id:'home',icon:'⌂',name:'Головна',sub:''},{id:'academy',icon:'◈',name:'Академія',sub:''},{id:'assistant',icon:'✦',name:'AERVYX AI',sub:''},{id:'lab',icon:'⬡',name:'3D Explorer',sub:''},{id:'builder',icon:'◇',name:'Builder',sub:''},{id:'electronics-lab',icon:'∿',name:'Electronics Lab',sub:''},{id:'workshop',icon:'⚒',name:'Майстерня',sub:''},{id:'sandbox',icon:'♧',name:'Експерименти',sub:''},{id:'training',icon:'◎',name:'Тренажери',sub:''},{id:'garage',icon:'▣',name:'Мій гараж',sub:''},{id:'projects',icon:'▱',name:'Проєкти',sub:''},{id:'notes',icon:'▤',name:'Нотатки',sub:''},{id:'study-studio',icon:'✎',name:'Студія матеріалів',sub:''},{id:'knowledge',icon:'▥',name:'База знань',sub:''},{id:'profile',icon:'◉',name:'Профіль',sub:''},{id:'account',icon:'◎',name:'Обліковий запис',sub:''},{id:'settings',icon:'⚙',name:'Налаштування',sub:''}];
import {StudyStudio} from './study-studio';
import {AervyxAccount} from './account';
import type {StudyMaterial} from './study-materials';
import {readWorkspaces,addWorkspace,switchWorkspace,mergeLearningProgress,Workspace,WORKSPACE_KEY} from './local-workspaces';
import {writeActiveState,assertActiveWorkspace} from './workspace-guard';
import {parseSyncPayload,combineCompletions,syncError,normalizeCompletions} from './cloud-progress';
import {RELEASE_VERSION,RELEASE_SUMMARY,checkRelease} from './release-info';
import {readState as read,makeBackup,parseBackup,restoreBackup,MAX_BACKUP} from './local-state';
import {Practice} from './practice';
import type {Backup} from './local-state';
@Component({selector:'app-root',standalone:true,imports:[CommonModule,DroneView,ElectronicsLab,AcademyExperiment,UavAwareness,TrainingCenter,ProgressionCenter,StudyStudio,AervyxAccount],templateUrl:'./app.html'})
class App implements OnDestroy{
 instrument39='bench';animate40=read('motion48',true);glyph40=glyph40;tabs40=false;branches39=nodes40;hot40=-1;picked40='';sections40=sections40;captions40=captions40;
 focusedGame43='';legacyElectronics44=false;
 get focusTitle43(){if(this.page==='academy')return this.formulaAtlas?'Довідник формул':this.hubModule?.title||'Академія';if(this.page==='training'&&this.focusedGame43)return ({reaction:'Реакція',memory:'Пам’ять',focus:'Увага',logic:'Логіка',schulte:'Таблиця Шульте'} as Record<string,string>)[this.focusedGame43]||captions40[this.page];return captions40[this.page]||'AERVYX'}
 get topicPercent43(){const n=this.moduleLessons(this.hubFilter).length;return n?Math.round(100*this.moduleDone(this.hubFilter)/n):0}
 get section40(){return sections40.find(x=>x.pages.includes(this.page))||sections40[0]}
 visit40(id:string){if(id==='academy')this.openCatalog();else this.go(id)}
 fold39=-1;view39=0;
 art39="none";
 get rank39(){return levelInfo(this.xp)}
 get small39(){return matchMedia('(max-width: 960px), (max-aspect-ratio: 6/5)').matches}
 branch39(b:any){this.nav39(b.action)}
 nav39(id:string){
 if(id==='meter'||id==='scope'){this.go('electronics-lab');this.instrument39=id;return}
 this.view39=0;
 if(/^\d+$/.test(id))return this.openLesson(+id);
 if(id.startsWith('@')){this.openCatalog();this.selectHub(id.slice(1));return}
 if(id.startsWith('#')){this.go('lab');this.choose(id.slice(1));return}
 if(id.startsWith('!')){this.panel('practice');this.p.open(+id[1]);this.p.view=this.p.d.step;return}
 if(id.startsWith('~')){this.go('training');this.setGame(id.slice(1));this.focusedGame43=id.slice(1);return}
 if(id==='catalog')return this.openCatalog();
 if(['course','exam'].includes(id))return this.panel(id);
 this.go(id)
 }
 p=new Practice();
 volume=volume; desk=''; searchText=''; section=''; courseIndex=0; favOnly=false;
 savedBook:{last:number,done:number[],fav:number[],notes:Record<number,string>,results:Record<string,number>}=this.recoverBook();
 recoverBook(){try{const x=read('study37',null);if(x&&volume[x.last]&&Array.isArray(x.done)&&Array.isArray(x.fav)&&x.notes&&x.results)return x}catch{}return {last:0,done:[],fav:[],notes:{},results:{}}}
 bookMessage=''; rememberBook(){try{writeActiveState('aervyx2:study37',JSON.stringify(this.savedBook));this.bookMessage='Збережено на пристрої'}catch{this.bookMessage='Немає доступу до сховища. Експортуйте конспект.'}}
 panel(tab:string){this.pick=-1;this.desk=tab;this.courseIndex=this.savedBook.last;setTimeout(()=>document.getElementById('avclose')?.focus())}
 private topics49=volume.map((v,i)=>({v,i,text:[v.title,...v.lines.filter(x=>x[0]!=='img').map(x=>x[1])].join(' ').toLocaleLowerCase('uk').replace(/[’‘ʼ]/g,"'")}));
 get matches49(){
 const q=this.hubQuery.trim().toLocaleLowerCase('uk').replace(/[’‘ʼ]/g,"'");
 return q&&this.hubFilter==='all'?this.topics49.filter(x=>x.text.includes(q)):[]
 }
 readTopic49(i:number){this.section='';this.favOnly=false;this.searchText='';this.panel('course');this.turn(i)}
 get shownBook(){const q=this.searchText.trim().toLowerCase();return this.volume.map((v,i)=>({v,i})).filter(({v,i})=>(!this.section||this.section===v.block)&&(!this.favOnly||this.savedBook.fav.includes(i))&&(!q||[v.title,...v.lines.filter(x=>x[0]!=='img').map(x=>x[1])].join(' ').toLowerCase().includes(q)))}
 turn(i:number){if(!volume[i])return;this.courseIndex=i;this.savedBook.last=i;this.rememberBook();document.getElementById('avread')?.scrollTo(0,0);this.desk='course';setTimeout(()=>document.getElementById('avread')?.scrollTo(0,0))}
 flag(k:'done'|'fav'){let s=new Set(this.savedBook[k]);if(s.has(this.courseIndex))s.delete(this.courseIndex);else s.add(this.courseIndex);this.savedBook[k]=[...s];this.rememberBook()}
 dl(url:string,name:string){const a=document.createElement('a');a.download=name;a.href=url;a.click()}
 get bookPdf(){return (window as any).__files?.['academy.pdf']||'./assets/academy.pdf'}
 downloadStudy(){const s=this.volume.map((v,i)=>((this.savedBook.done.includes(i)||this.savedBook.notes[i])?'## '+(i+1)+'. '+v.title+'\n'+(this.savedBook.done.includes(i)?'Прочитано':'У процесі')+'\n'+(this.savedBook.notes[i]||''):'')).filter(Boolean);let u=URL.createObjectURL(new Blob(['# AERVYX — мій зошит\n\n'+s.join('\n\n')+'\n\n## Тест за блоками\n'+Object.entries(this.savedBook.results).map(([id,x])=>id+' — '+(x?'правильно':'повторити')).join('\n')],{type:'text/plain;charset=utf-8'}));this.dl(u,'Aervyx-notes.md');setTimeout(()=>URL.revokeObjectURL(u),5000)}
 plans=[['Free','0 грн','Дерево, теорія, базові моделі, 5 проєктів, лабораторії, тести та сертифікат.'],['Student','29 грн / міс.','PRO після підтвердження статусу, навчальні групи, конспекти та звіти Word і PDF.'],['PRO','49 грн / міс.','HD-моделі, повний верстак, усі ігри, аналітика, офлайн-пакети. 3 міс. — 129 грн, 6 — 229 грн, рік — 399 грн.'],['Lifetime','999 грн','Довічний PRO протягом роботи сервісу. Для перших 100 покупців.'],['Instructor','99 грн / міс.','Групи, журнал, призначення робіт і перевірка відповідей.'],['Academy','За домовленістю','Адміністрування закладу, окремі групи та звітність.']]
 tests:[string,string[],number,string][]=[
 ['Що описує FPV?',['Кількість роторів','Вид від першої особи','Масу'],1,'FPV описує перспективу спостерігача.'],
 ['Диск повернувся на 90° за 2 с. Яка середня кутова швидкість?',['45°/с','180°/с','90°/с'],0,'Кут ділимо на час.'],
 ['Як зміниться кінетична енергія при подвоєнні швидкості?',['Удвічі','Без змін','Учетверо'],2,'E = mv²/2.'],
 ['Струм за 5 В та 1 кОм?',['5 А','5 мА','0,5 мА'],1,'5 / 1000 = 0,005 А.'],
 ['Одиниця енергії?',['Вт·год','Вт','А·год'],0,'Потужність, помножена на час, дає енергію.'],
 ['Скільки кодів має 10-бітний АЦП?',['10','100','1024'],2,'2 у степені 10 дорівнює 1024.'],
 ['Частота для періоду 0,01 с?',['10 Гц','100 Гц','1 Гц'],1,'f = 1/T.'],
 ['Медіана значень 2, 3, 10?',['3','5','10'],0,'Центральне значення впорядкованого ряду.'],
 ['Яка оптична сила збиральної лінзи з f = 0,05 м?',['5 дптр','0,05 дптр','20 дптр'],2,'D = 1/f.']]
 pick=-1; get exam(){return this.tests[+volume[this.courseIndex].block]}
 mark(i:number){if(this.pick!==-1)return;this.pick=i;this.savedBook.results[volume[this.courseIndex].block]=+(i===this.exam[2]);this.rememberBook()}
 nextExam(){let n=volume.findIndex(x=>+x.block===(+volume[this.courseIndex].block+1)%9);this.courseIndex=n;this.pick=-1}

 private appCd=inject(ChangeDetectorRef);
 studyMaterials:StudyMaterial[]=read('studyMaterials',[]);
 quality:RenderQuality=read('renderQuality','auto');
 setQuality(q:RenderQuality){this.quality=q;this.save('renderQuality',q)}
 workspaces:Workspace|null=null;workspaceName='';workspaceStatus='';pendingWorkspace='';releaseVersion=RELEASE_VERSION;releaseSummary=RELEASE_SUMMARY;releaseStatus='';checkingRelease=false;newRelease=false;
 cloudStatus='Хмарне збереження не перевірено.';cloudBusy=false;cloudChecked=false;cloudCount=0;cloudApproved=false;
 get canCloudSync(){return false}
 async cloudRequest(send=false){
  if(!this.canCloudSync||this.cloudBusy||(send&&(!this.cloudChecked||!this.cloudApproved)))return;
  this.cloudBusy=true;this.cloudStatus=send?'Об’єднуємо завершені уроки…':'Перевіряємо доступ…';
  try{
   assertActiveWorkspace();
   const options:RequestInit={method:send?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000),redirect:'error'};
   if(send){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify({version:1,completed:normalizeCompletions(this.completed)})}
   const response=await fetch('./api/progress',options);
   if(!response.ok){this.cloudChecked=false;throw Error(syncError(response.status))}
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Сервер синхронізації недоступний. Локальні дані збережено.');
   const result=parseSyncPayload(await response.json());
   assertActiveWorkspace();
   this.cloudCount=result.completed.length;this.cloudChecked=true;
   if(send){
    const combined=combineCompletions(this.completed,result.completed);
    writeActiveState('aervyx2:completed',JSON.stringify(combined));this.completed=combined;
    this.cloudStatus='Синхронізовано '+combined.length+' завершених уроків. Повторні позначки не додають XP.';
    this.cloudApproved=false;
   }else this.cloudStatus='Серверний доступ підтверджено. У хмарі: '+this.cloudCount+' завершених уроків.';
  }catch(e){this.cloudChecked=false;this.cloudStatus=e instanceof Error&&e.message.length<180?e.message:'Синхронізація недоступна. Локальні дані збережено.'}
  finally{this.cloudBusy=false;this.appCd.detectChanges()}
 }
 get activeWorkspace(){return this.workspaces?.profiles.find(p=>p.id===this.workspaces?.active)?.label||'Основний профіль'}
 refreshWorkspaces(){try{this.workspaces=readWorkspaces(localStorage)}catch(e){this.workspaceStatus=(e as Error).message}}
 addProfile(){try{assertActiveWorkspace();this.workspaces=addWorkspace(localStorage,this.workspaceName,crypto.randomUUID());this.workspaceName='';this.workspaceStatus='Створено локальний профіль.'}catch(e){this.workspaceStatus=(e as Error).message}}
 requestProfile(id:string){this.pendingWorkspace=id;this.workspaceStatus=''}
 applyProfile(){if(!this.pendingWorkspace)return;try{assertActiveWorkspace();switchWorkspace(localStorage,this.pendingWorkspace);location.hash='settings';location.reload()}catch(e){this.workspaceStatus=(e as Error).message}}
 private onWorkspaceStorage=(event:StorageEvent)=>{if(event.key!==WORKSPACE_KEY)return;try{assertActiveWorkspace();this.refreshWorkspaces()}catch{location.reload()}};
 mergeProgress(){if(!this.pendingBackup||!this.backupConfirmed)return;try{assertActiveWorkspace();const n=mergeLearningProgress(this.pendingBackup,localStorage);if(n){location.reload()}else this.backupStatus='У файлі немає виконаних навчальних активностей.'}catch(e){this.backupStatus=(e as Error).message}}
 async checkUpdate(){this.checkingRelease=true;this.newRelease=false;try{const response=await fetch('./release.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();const r=checkRelease(await response.json());this.newRelease=r.available;this.releaseStatus=r.available?'Доступна версія '+r.version+'. '+r.summary:'Встановлена актуальна версія.'}catch{this.releaseStatus='Не вдалося перевірити версію. Перевір підключення.'}finally{this.checkingRelease=false;this.appCd.detectChanges()}}
 reloadRelease(){location.reload()}

 progressData:ProgressData=cleanProgress(read('progressData',null));
 updateProgress(p:ProgressData){this.progressData=cleanProgress(p);this.save('progressData',this.progressData)}
 get profileAvatar(){return AVATARS.find(a=>a.id===this.progressData.avatar)||AVATARS[0]}
 get progressStats(){return {lessons:this.completed.length,lessonTotal:this.lessons.length,electronics:this.electronicsDone.length,electronicsTotal:this.electronicsTotal,models:this.garage.length,sessions:this.trainingTotal,gameLevels:this.trainingAwards.length,reaction:this.reactionBest,memory:this.memoryBest,baseXp:this.baseXp,lessonXp:this.completed.length*100,electronicsXp:this.electronicsDone.length*40,archivedXp:this.archivedDone.length*ARCHIVED_XP,garageXp:this.garage.length*25,trainingXp:this.trainingAwards.length*TRAINING_XP,legacyGameXp:(this.reactionBest?50:0)+this.memoryBest*20}}

 trainingLayout:TrainingLayout=read('trainingLayout','auto');
 setTrainingLayout(value:TrainingLayout){this.trainingLayout=value;this.save('trainingLayout',value)}
 trainingHistory:TrainingSession[]=(Array.isArray(read('trainingHistory',[]))?read('trainingHistory',[]):[]).filter(validSession).slice(0,100);
 trainingAwards:string[]=Array.from(new Set<string>(Array.isArray(read('trainingAwards',[]))?read('trainingAwards',[]):[])).filter((id:string)=>GAME_IDS.some(g=>LEVEL_IDS.some(l=>id===g+':'+l)));
 trainingTotal:number=Math.max(this.trainingHistory.length,Number(read('trainingTotal',0))||0);
 recordTraining(s:TrainingSession){if(!validSession(s))return;this.trainingHistory=[s,...this.trainingHistory].slice(0,100);this.trainingTotal++;const award=s.game+':'+s.difficulty;if(!this.trainingAwards.includes(award)){this.trainingAwards=[...this.trainingAwards,award];this.save('trainingAwards',this.trainingAwards)}this.save('trainingHistory',this.trainingHistory);this.save('trainingTotal',this.trainingTotal)}
 recordReaction(n:number){if(n>0&&(!this.reactionBest||n<this.reactionBest)){this.reactionBest=n;this.save('reaction',n)}}
 recordMemory(n:number){if(n>this.memoryBest){this.memoryBest=n;this.save('memory',n)}}

 archivedDone:string[]=read('solderDone',[]).filter((id:string)=>ARCHIVED_TASKS.includes(id));
 electronicsTotal=ELECTRONICS_TASKS.length; electronicsDone:string[]=read('electronicsDone',[]).filter((id:string)=>ELECTRONICS_TASKS.includes(id));
 markElectronics(id:string){if(ELECTRONICS_TASKS.includes(id)&&!this.electronicsDone.includes(id)){this.electronicsDone=[...this.electronicsDone,id];this.save('electronicsDone',this.electronicsDone)}}
 openElectronicsTheory(title:string){const i=this.lessons.findIndex(l=>l.title===title);if(i>=0)this.openLesson(i);else this.openCatalog()}
  builderGroups=[{id:'all',name:'Усі деталі',ids:PARTS.map(p=>p.id)},{id:'mechanics',name:'Механіка',ids:['frame','motors','props']},{id:'electronics',name:'Електроніка',ids:['board','esc','battery']},{id:'media',name:'Відео та зв’язок',ids:['camera','vtx','rx','antenna']}];
 builderDraft:{name:string;parts:string[];note:string;id:number|null}=read('builderDraft',{name:'Моя навчальна модель',parts:['frame'],note:'',id:null});
 builderFilter='all';builderQuery='';builderSelected='frame';builderMessage='';builderHistory:string[][]=[];builderFuture:string[][]=[];
 get builderCatalog(){const group=this.builderGroups.find(g=>g.id===this.builderFilter)||this.builderGroups[0];const q=this.builderQuery.trim().toLocaleLowerCase('uk');return PARTS.filter(p=>group.ids.includes(p.id)&&(!q||(p.name+' '+p.en).toLocaleLowerCase('uk').includes(q)))}
 get builderHidden(){return PARTS.filter(p=>!this.builderDraft.parts.includes(p.id)).map(p=>p.id)}
 get builderPart(){return PARTS.find(p=>p.id===this.builderSelected)||PARTS[0]}
 get builderLesson(){const i=this.lessons.findIndex((l,i)=>l.part===this.builderSelected&&i!==1);return i>=0?i:1}
 get builderCount(){return this.builderDraft.parts.length}
 get builderGroupCounts(){return this.builderGroups.slice(1).map(g=>({name:g.name,count:g.ids.filter(id=>this.builderDraft.parts.includes(id)).length,total:g.ids.length}))}
 archiveView=false;
 get archivedCount(){return this.garage.filter(g=>g.archived).length}
 get visibleGarage(){return this.garage.filter(g=>!!g.archived===this.archiveView)}
 archiveModel(id:number){this.garage=this.garage.map(g=>g.id===id?{...g,archived:!g.archived}:g);this.save('garage',this.garage)}
 confirmDelete(id:number){if(confirm('Остаточно видалити модель з архіву?'))this.removeGarage(id)}
 get builderSaved(){return this.garage.filter(g=>!g.archived&&Array.isArray(g.parts))}
 persistBuilder(){this.save('builderDraft',this.builderDraft);this.builderMessage=''}
 updateBuilderName(v:string){this.builderDraft={...this.builderDraft,name:v};this.persistBuilder()}
 updateBuilderNote(v:string){this.builderDraft={...this.builderDraft,note:v};this.persistBuilder()}
 applyBuilderParts(ids:string[]){const unique=PARTS.filter(p=>ids.includes(p.id)).map(p=>p.id);if(unique.join()===this.builderDraft.parts.join())return;this.builderHistory=[...this.builderHistory.slice(-29),[...this.builderDraft.parts]];this.builderFuture=[];this.builderDraft={...this.builderDraft,parts:unique};this.persistBuilder()}
 toggleBuilderPart(id:string){this.builderSelected=id;this.applyBuilderParts(this.builderDraft.parts.includes(id)?this.builderDraft.parts.filter(x=>x!==id):[...this.builderDraft.parts,id])}
 builderPreset(id:string){this.applyBuilderParts(id==='empty'?[]:(this.builderGroups.find(g=>g.id===id)?.ids||[]))}
 builderUndo(){if(!this.builderHistory.length)return;this.builderFuture=[...this.builderFuture,[...this.builderDraft.parts]];this.builderDraft={...this.builderDraft,parts:this.builderHistory.pop()!};this.persistBuilder()}
 builderRedo(){if(!this.builderFuture.length)return;this.builderHistory=[...this.builderHistory,[...this.builderDraft.parts]];this.builderDraft={...this.builderDraft,parts:this.builderFuture.pop()!};this.persistBuilder()}
 newBuilder(){this.builderDraft={name:'Моя навчальна модель',parts:[],note:'',id:null};this.builderSelected='frame';this.builderHistory=[];this.builderFuture=[];this.persistBuilder();this.go('builder')}
 saveBuilder(copy=false){const name=this.builderDraft.name.trim();if(!name){this.builderMessage='Введи назву композиції.';return}if(!this.builderDraft.parts.length){this.builderMessage='Додай хоча б одну групу деталей.';return}const old=this.garage.find(g=>!g.archived&&g.id===this.builderDraft.id&&Array.isArray(g.parts));const id=copy||!old?Date.now():old.id;const entry={id,name:copy?name+' — копія':name,type:'Візуальна модель',date:new Date().toLocaleDateString('uk-UA'),parts:[...this.builderDraft.parts],note:this.builderDraft.note};this.garage=[...this.garage.filter(g=>g.id!==id),entry];this.save('garage',this.garage);this.builderDraft={...this.builderDraft,id,name:entry.name};this.persistBuilder();this.builderMessage='Композицію збережено в гаражі.'}
 editBuilder(g:any){this.builderDraft={name:g.name,parts:Array.isArray(g.parts)?PARTS.filter(p=>g.parts.includes(p.id)).map(p=>p.id):[],note:g.note||'',id:Array.isArray(g.parts)?g.id:null};this.builderSelected=this.builderDraft.parts[0]||'frame';this.builderHistory=[];this.builderFuture=[];this.persistBuilder();this.go('builder')}
  labHidden:string[]=[];labGuide=false;labGuideDone=false;
 get labStep(){return Math.max(0,this.parts.findIndex(p=>p.id===this.selected))}
 toggleLabPart(id:string){this.labHidden=this.labHidden.includes(id)?this.labHidden.filter(x=>x!==id):[...this.labHidden,id]}
 inspectLab(id:string){this.labHidden=this.labHidden.filter(x=>x!==id);this.choose(id)}
 startLabGuide(){this.labGuide=true;this.labGuideDone=false;this.labHidden=[];this.inspectLab(this.parts[0].id)}
 stepLab(delta:number){const next=this.labStep+delta;if(next>=this.parts.length){this.labGuideDone=true;this.labGuide=false;return}if(next>=0)this.inspectLab(this.parts[next].id)}
 get labObserve(){return ({
 frame:'Знайди, де центральна частина переходить в опорні промені.',
 motors:'Розглянь круглий корпус і центральну вісь обертання.',
 props:'Порівняй лопаті та центральну маточину.',
 board:'Знайди велику центральну мікросхему й менші елементи навколо.',
 camera:'Розглянь об’єктив і корпус. Зверни увагу на форму лінзи.',
 esc:'Розглянь групи електронних компонентів на платі.',
 vtx:'Знайди ребристу поверхню корпусу на навчальній моделі.',
 rx:'Порівняй розміри та зовнішні ознаки різних плат.',
 antenna:'Знайди корпус антени та її зовнішню форму.',
 battery:'Розглянь оболонку. Зверни увагу, як відрізняється корпус від плат.'
 } as Record<string,string>)[this.selected]||this.partDetails.observe}
  formulaAtlas=false;formulaQuery='';
  get formulaLessons(){const q=this.formulaQuery.trim().toLocaleLowerCase('uk');return this.lessons.map((l,index)=>({...l,index})).filter(l=>!!l.lab&&!!l.extension?.formula).filter(l=>{const f=l.extension!.formula!;return !q||[l.title,f.name,f.expression,f.symbols,...l.terms].join(' ').toLocaleLowerCase('uk').includes(q)})}
  openFormulaAtlas(){this.openCatalog();this.formulaAtlas=true;this.formulaQuery=''}
  openFormulaLesson(i:number){this.openLesson(i);this.academyCatalog=true;this.formulaAtlas=true}
  academyCatalog=false; treeBranch='foundations'; treeDetail='modules'; treeFolder='academy'; treeQuery='';
 treeLayout:string=read('treeLayout','map')==='directory'?'directory':'map';
 treeFolders=TREE_FOLDERS;
 get treeMode(){return this.page==='home'||(this.page==='academy'&&!this.academyCatalog)}
 get treeModule(){return this.modules.find(m=>m.id===this.treeBranch)||this.modules[0]}
 get treeFolderInfo(){return this.treeFolders.find(f=>f.id===this.treeFolder)||this.treeFolders[0]}
 get treeLeft(){return this.treeFolders.slice(0,4)}
 get treeRight(){return this.treeFolders.slice(4)}
 get treeEntries(){return this.treeFolderInfo.pages.map(id=>{const n=NAV.find(n=>n.id===id)!;return {...n,...TREE_PAGE_COPY[id],meta:this.treePageMeta(id)}})}
 treePageMeta(id:string){switch(id){case 'lab':return this.reviewed.length+'/'+this.parts.length+' переглянуто';case 'garage':return this.garage.length+' збережено';case 'electronics-lab':return this.electronicsDone.length+'/'+this.electronicsTotal+' завдань';case 'training':return this.trainingTotal+' сесій';case 'profile':return this.xp+' XP';case 'projects':return this.learningProjects.length+' проєктів';default:return ''}}
 folderMeta(id:string){switch(id){case 'book37':return this.savedBook.done.length+' / '+this.volume.length+' прочитано';case 'work37':return 'Відкрити 3D';case 'academy':return this.modules.length+' тем · '+this.lessons.length+' уроків';case 'visual':return '3 розділи · '+this.parts.length+' компонентів';case 'games':return '5 браузерних ігор';default:return this.treeFolders.find(f=>f.id===id)?.pages.length+' розділи'}}
 get treeResults(){const q=this.treeQuery.trim().toLocaleLowerCase('uk');if(!q)return [];return [
 ...this.treeFolders.map(f=>({kind:'folder',id:f.id,title:f.name,detail:f.summary,icon:f.icon})),
 ...this.modules.map(m=>({kind:'module',id:m.id,title:m.title,detail:'Тема академії · '+m.subtitle,icon:m.icon})),
 ...NAV.filter(n=>n.id!=='home'&&n.id!=='academy').map(n=>({kind:'page',id:n.id,title:n.name,detail:this.treeFolders.find(f=>f.pages.includes(n.id))?.name||'Розділ',icon:n.icon}))
 ].filter(x=>(x.title+' '+x.detail).toLocaleLowerCase('uk').includes(q))}
 openTreeResult(r:{kind:string;id:string}){this.treeQuery='';if(r.kind==='folder')this.selectTreeFolder(r.id);else if(r.kind==='module')this.selectTree(r.id);else this.go(r.id)}
 setTreeLayout(layout:string){this.treeLayout=layout==='directory'?'directory':'map';this.save('treeLayout',this.treeLayout)}
 selectTreeFolder(id:string,scroll=true){if(id==='book37'){this.panel('course');return}if(id==='work37'){this.go('builder');return}if(!this.treeFolders.some(f=>f.id===id))return;this.treeFolder=id;this.treeDetail=id==='academy'?'modules':'tools';this.treeQuery='';if(scroll)this.scrollTree()}
 selectTree(id:string){this.treeFolder='academy';this.treeBranch=id;this.treeDetail='lessons';this.treeQuery='';this.scrollTree()}
 selectTreePart(id:string){this.choose(id);this.treeFolder='visual';this.treeDetail='part';this.treeQuery='';this.scrollTree()}
 scrollTree(){setTimeout(()=>{const el=document.getElementById('tree-leaves');if(el&&(window.innerWidth<760||el.getBoundingClientRect().top>window.innerHeight-120))el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})},0)}
 scrollTreeMap(){document.getElementById('tree-map-anchor')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
 openCatalog(){this.go('academy');this.academyCatalog=true;this.hubFilter='all';this.hubQuery=''}
  workspaceTabs:string[]=read('workspaceTabs',['home','academy','lab']); palette=false; commandQuery=''; commandIndex=0; theme=read('theme','amber'); compact=read('compact',false);
 navGroups=[{title:'РОБОЧИЙ ПРОСТІР',ids:['home','academy','assistant','lab','training']},{title:'ІНСТРУМЕНТИ',ids:['builder','electronics-lab','workshop','sandbox','knowledge','garage','projects','notes','study-studio']},{title:'ОБЛІКОВИЙ ЗАПИС',ids:['account','profile','settings']}];
 get workspaceItems(){return this.workspaceTabs.map(id=>NAV.find(n=>n.id===id)).filter(Boolean) as typeof NAV}
 groupItems(ids:string[]){return ids.map(id=>NAV.find(n=>n.id===id)).filter(Boolean) as typeof NAV}
 ensureTab(p:string){if(!this.workspaceTabs.includes(p)){this.workspaceTabs=[...this.workspaceTabs,p];this.save('workspaceTabs',this.workspaceTabs)}}
 closeTab(p:string){if(p==='home')return;const i=this.workspaceTabs.indexOf(p);this.workspaceTabs=this.workspaceTabs.filter(x=>x!==p);this.save('workspaceTabs',this.workspaceTabs);if(this.page===p)this.go(this.workspaceTabs[Math.max(0,i-1)]||'home')}
 private modalOrigin:HTMLElement|null=null;
 private narrowQuery=matchMedia('(max-width: 900px)');
 narrowNav=this.narrowQuery.matches;
 get sidebarInert(){return sidebarInactive(this.reader,this.palette,this.treeMode,this.narrowNav,this.mobile)}
 private onNarrow=()=>{this.narrowNav=this.narrowQuery.matches;if(!this.narrowNav&&!this.treeMode)this.mobile=false};
 openPalette(){if(this.reader)return;this.modalOrigin=document.activeElement as HTMLElement;this.palette=true;this.commandQuery='';this.commandIndex=0;setTimeout(()=>document.getElementById('command-input')?.focus(),0)}
 closePalette(restore=true){this.palette=false;const origin=this.modalOrigin;this.modalOrigin=null;if(restore)setTimeout(()=>{if(origin?.isConnected)origin.focus();else document.querySelector<HTMLElement>('.command-trigger')?.focus()},0)}
 trackCommand(i:number,c:any){return c.kind+':'+c.id}
 queryCommands(v:string){this.commandQuery=v;this.commandIndex=0}
 get commands(){const q=this.commandQuery.trim().toLocaleLowerCase('uk');const items=[...NAV.map(n=>({kind:'page',id:n.id,title:n.name,detail:'Розділ',icon:n.icon})),...this.lessons.map((l,i)=>({kind:'lesson',id:String(i),title:l.title,detail:'Академія',icon:'▤',search:l.terms.join(' ')})),...this.parts.map(p=>({kind:'part',id:p.id,title:p.name,detail:'Компонент · 3D',icon:'⬡',search:p.en}))];return items.filter(x=>!q||(x.title+' '+x.detail+' '+('search' in x?x.search:'')).toLocaleLowerCase('uk').includes(q)).slice(0,12)}
 activateCommand(c:any){if(!c)return;this.closePalette(false);if(c.kind==='lesson')this.openLesson(+c.id);else if(c.kind==='part'){this.go('lab');this.choose(c.id)}else this.go(c.id)}
 setTheme(t:string){this.theme=t;this.save('theme',t)}
 toggleCompact(){this.compact=!this.compact;this.save('compact',this.compact)}
 learningProjects:{id:number;name:string;tasks:{label:string;done:boolean}[]}[]=read('learningProjects',[]);projectTitle='';projectTask:Record<number,string>={};
 addProject(){const name=this.projectTitle.trim();if(!name)return;this.learningProjects=[...this.learningProjects,{id:Date.now(),name,tasks:[{label:'Обрати тему для вивчення',done:false},{label:'Прочитати урок',done:false},{label:'Записати висновки',done:false}]}];this.projectTitle='';this.save('learningProjects',this.learningProjects)}
 addProjectTask(p:any){const label=(this.projectTask[p.id]||'').trim();if(!label)return;p.tasks.push({label,done:false});this.projectTask[p.id]='';this.save('learningProjects',this.learningProjects)}
 toggleTask(t:any){t.done=!t.done;this.save('learningProjects',this.learningProjects)}
 removeProjectTask(p:any,i:number){p.tasks.splice(i,1);this.save('learningProjects',this.learningProjects)}
 projectProgress(p:any){return p.tasks.length?Math.round(p.tasks.filter((t:any)=>t.done).length/p.tasks.length*100):0}
 studioTab='overview';componentNotes:Record<string,string>=read('componentNotes',{});get relatedLesson(){const i=this.lessons.findIndex((l,i)=>l.part===this.selected&&i!==1);return i>=0?i:1}saveComponentNote(v:string){this.componentNotes={...this.componentNotes,[this.selected]:v};this.save('componentNotes',this.componentNotes)}openModuleFromHome(id:string){this.openCatalog();this.selectHub(id)}get firstUnfinished(){const idx=this.lessons.findIndex((_,i)=>!this.completed.includes(i));return idx<0?0:idx}get completedMinutes(){return this.lessons.filter((_,i)=>this.completed.includes(i)).reduce((n,l)=>n+l.time,0)}get lastReviewed(){return this.parts.find(p=>p.id===this.reviewed[this.reviewed.length-1])}
 waveFrequency=3;waveAmplitude=70;waveSamples=Array.from({length:121},(_,i)=>i); waveY(i:number){return 50-42*(this.waveAmplitude/100)*Math.sin(i/120*this.waveFrequency*2*Math.PI)} get radioArtwork(){return ["units","bands","polarization","amplitude","noise","safety"][this.lesson-26]||"units"}
 expandedNav=false; courseMenu=false; readSize=read('readSize',18); hubFilter='all'; hubQuery=''; lastLesson=read('lastLesson',-1); get navMain(){return this.nav.filter(n=>['home','academy','assistant','lab','training','garage','notes','profile'].includes(n.id))}get navExtra(){return this.nav.filter(n=>!this.navMain.includes(n))}get hubLessons(){const q=this.hubQuery.trim().toLocaleLowerCase('uk');return this.lessons.map((l,index)=>({...l,index})).filter(l=>(this.hubFilter==='all'||l.category===this.hubFilter)&&(q?((l.title+' '+l.description+' '+l.terms.join(' ')+' '+l.sections.map(s=>s.heading).join(' ')).toLocaleLowerCase('uk').includes(q)):this.hubFilter==='all'||l.category===this.hubFilter))}get hubModule(){return this.modules.find(m=>m.id===this.hubFilter)}get resumeIndex(){return this.lastLesson>=0&&this.lastLesson<this.lessons.length&&!this.completed.includes(this.lastLesson)?this.lastLesson:this.firstUnfinished}setReadSize(delta:number){this.readSize=Math.max(16,Math.min(24,this.readSize+delta));this.save('readSize',this.readSize)}selectHub(id:string){this.hubFilter=id;this.hubQuery='';setTimeout(()=>document.querySelector('.hub-library')?.scrollIntoView({block:'start'}),0)}get hasPrev(){const group=this.moduleLessons(this.activeLesson.category);return group.findIndex(l=>l.index===this.lesson)>0||this.modules.findIndex(m=>m.id===this.activeLesson.category)>0}get hasNext(){let group=this.moduleLessons(this.activeLesson.category);return group.findIndex(l=>l.index===this.lesson)<group.length-1||this.modules.findIndex(m=>m.id===this.activeLesson.category)<this.modules.length-1}prevLesson(){const g=this.moduleLessons(this.activeLesson.category), i=g.findIndex(l=>l.index===this.lesson);if(i>0)this.setLesson(g[i-1].index);else{const j=this.modules.findIndex(m=>m.id===this.activeLesson.category);if(j>0){const prev=this.moduleLessons(this.modules[j-1].id);this.setLesson(prev[prev.length-1].index)}}}
 nav=NAV;parts=PARTS;lessons=LESSONS;modules=MODULES;sources=SOURCES;reader=false;showSources=false;moduleFilter='mechanics';lessonSearch='';questionIndex=0;quizCorrect:number[]=[];quizDone=false;readerTab='theory';thumbs:Record<string,string>={};notes=read('notes','');lessonPane='parts';configTab='system';inspectorTab='overview';partQuery='';reviewed:string[]=read('reviewed',[]);page='home';selected='board';lesson=1;answer=-1;feedback='';name=read('name','Пілот');completed:number[]=read('completed',[]);garage:any[]=read('garage',[]);reactionBest:number=read('reaction',0);memoryBest:number=read('memory',0);formName='';formType='Спортивний';notice='';game='reaction';reactionState='idle';reactionResult=0;private startAt=0;private timer:any;memoryState='idle';pattern:number[]=[];inputIndex=0;memoryRound=0;lit=-1;private memoryTimers:any[]=[];mobile=false;
 toggleMotion48(){this.animate40=!this.animate40;document.documentElement.dataset.motion48=this.animate40?'on':'off';this.save('motion48',this.animate40)}
 constructor(){document.documentElement.dataset.motion48=this.animate40?'on':'off';this.narrowQuery.addEventListener('change',this.onNarrow);this.refreshWorkspaces();window.addEventListener('storage',this.onWorkspaceStorage);window.addEventListener('hashchange',this.onHash);window.addEventListener('keydown',this.onKey);const p=location.hash.slice(1);if(NAV.some(n=>n.id===p))this.page=p;this.workspaceTabs=['home',...this.workspaceTabs.filter(id=>id!=='home'&&NAV.some(n=>n.id===id))];this.ensureTab(this.page);if(['academy','knowledge','workshop'].includes(this.page))this.lesson=1;}
 openExperiment(){this.readerTab='lab';requestAnimationFrame(()=>document.querySelector('.course-article')?.scrollTo(0,0))}
 jumpTheory(i:number){document.getElementById('theory-section-'+i)?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
 get activeLesson(){return this.lessons[this.lesson]||this.lessons[1]}get activeModule(){return this.modules.find(m=>m.id===this.activeLesson.category)||this.modules[0]}get activeQuestion(){return this.activeLesson.quiz[this.questionIndex]||this.activeLesson.quiz[0]}get totalMinutes(){return this.lessons.reduce((a,l)=>a+l.time,0)}get filteredLessons(){let q=this.lessonSearch.trim().toLowerCase();return this.lessons.map((l,index)=>({...l,index})).filter(l=>(q?((l.title+' '+l.description+' '+l.terms.join(' ')).toLowerCase().includes(q)):l.category===this.moduleFilter))}moduleLessons(id:string){return this.lessons.map((l,index)=>({...l,index})).filter(l=>l.category===id)}moduleDone(id:string){return this.moduleLessons(id).filter(l=>this.completed.includes(l.index)).length} selectModule(id:string){this.moduleFilter=id;this.lessonSearch='';const first=this.moduleLessons(id)[0];if(first)this.setLesson(first.index)}openReader(){this.reader=true;this.readerTab='theory';this.showSources=false;this.lessonSearch='';this.courseMenu=false;this.lastLesson=this.lesson;this.save('lastLesson',this.lesson);setTimeout(()=>document.querySelector<HTMLElement>('.reader-close')?.focus(),0)}closeReader(){this.reader=false;this.showSources=false;this.courseMenu=false;setTimeout(()=>document.querySelector<HTMLElement>('.hub-resume button, .read-theory')?.focus(),0);}openDetailFromReader(){const id=this.activeLesson.part;if(id){this.closeReader();this.go('lab');this.choose(id)}}beginQuiz(){this.questionIndex=0;this.answer=-1;this.feedback='';this.quizCorrect=[];this.quizDone=false;this.lessonPane='quiz';this.readerTab='quiz'}nextQuestion(){if(this.answer!==this.activeQuestion.correct)return;if(this.questionIndex+1<this.activeLesson.quiz.length){this.questionIndex++;this.answer=-1;this.feedback=''}else {this.quizDone=true;const already=this.completed.includes(this.lesson);if(!already){this.completed=[...this.completed,this.lesson];this.save('completed',this.completed)}this.feedback=already?'Урок повторено! XP уже отримано.':'Урок завершено! +100 XP за перше проходження.'}}nextLesson(){const group=this.moduleLessons(this.activeLesson.category);const i=group.findIndex(l=>l.index===this.lesson);if(i>=0&&i<group.length-1)this.setLesson(group[i+1].index);else {const j=this.modules.findIndex(m=>m.id===this.activeLesson.category);if(j<this.modules.length-1)this.selectModule(this.modules[j+1].id);else this.closeReader()}}get baseXp(){return this.p.xp+this.completed.length*100+this.electronicsDone.length*40+this.archivedDone.length*ARCHIVED_XP+this.garage.length*25+(this.reactionBest?50:0)+this.memoryBest*20+this.trainingAwards.length*TRAINING_XP}get xp(){return this.baseXp+dailyBonus(this.progressData)}get percent(){return Math.round(this.completed.length/this.lessons.length*100)}get part(){return PARTS.find(x=>x.id===this.selected)||PARTS[0]}get filteredParts(){let q=this.partQuery.trim().toLowerCase();return this.parts.filter(p=>!q||p.name.toLowerCase().includes(q)||p.en.toLowerCase().includes(q))}get partDetails(){return ({
 frame:{family:'Механіка',material:'Карбоновий композит',observe:'Форма рами, опорні елементи, місця кріплень',detail:'Рама забезпечує механічну цілісність і захищає електроніку від випадкових механічних пошкоджень.'},
 motors:{family:'Електромеханіка',material:'Метал, мідь',observe:'Ротор, корпус, вал і видимі обмотки',detail:'Електромагнітні сили створюють обертальний рух. У моделі можна роздивитися корпус, ротор та умовне зображення обмоток.'},
 props:{family:'Аеродинаміка',material:'Полімер',observe:'Форма лопаті, маточина, профіль',detail:'Лопаті переміщують повітря при обертанні. Це навчальна стилізація, а не виміряний аеродинамічний профіль.'},
 board:{family:'Електроніка',material:'Друкована плата',observe:'Мікросхеми, контактні майданчики, кріплення',detail:'Контролер обробляє інформацію датчиків та керує логікою моделі. Його зовнішні елементи можна вивчати у 3D, не підключаючи реальне обладнання.'},
 esc:{family:'Електроніка',material:'Друкована плата',observe:'Електронні компоненти та корпуси мікросхем',detail:'ESC є функціональним блоком керування електродвигуном. Модель демонструє загальну зовнішню будову.'},
 camera:{family:'Оптика',material:'Метал, оптичне скло',observe:'Об’єктив, корпус, кріплення',detail:'Об’єктив формує зображення, а електроніка камери перетворює його на відеосигнал.'},
 battery:{family:'Живлення',material:'Захисна оболонка',observe:'Корпус, стяжки, умовне маркування',detail:'Акумулятор є джерелом електричної енергії. Модель не відповідає конкретній ємності або напрузі.'},
 vtx:{family:'Відеосистема',material:'Метал, друкована плата',observe:'Корпус, радіатор, електроніка',detail:'Відеомодуль — частина системи, яка забезпечує перегляд зображення від першої особи.'},
 rx:{family:'Радіосистема',material:'Друкована плата',observe:'Мікросхеми, контактні майданчики',detail:'Приймач обробляє вхідні сигнали керування. Тут представлена лише його навчальна візуалізація.'},
 antenna:{family:'Радіосистема',material:'Полімер, метал',observe:'Корпус та зовнішня форма',detail:'Антена є елементом приймання або передавання радіосигналів. Геометрія умовна.'}
 } as any)[this.selected]||{family:'Компонент',material:'—',observe:'Зовнішній вигляд',detail:this.part.desc}}get current(){return this.nav.find(n=>n.id===this.page)}get level(){const l=levelInfo(this.xp);return 'Рівень '+l.number+' · '+l.title}
 storageWarning='';backupStatus='';pendingBackup:Backup|null=null;backupConfirmed=false;
 get backupFieldCount(){return this.pendingBackup?Object.keys(this.pendingBackup.data).length:0}
 get backupLessons(){return this.pendingBackup?.data['completed']?.length??'—'}
 exportBackup(){try{const backup=makeBackup(localStorage);if(!Object.keys(backup.data).length){this.backupStatus='Ще немає збережених даних.';return}const contents=JSON.stringify(backup,null,2);if(new TextEncoder().encode(contents).length>MAX_BACKUP)throw Error('Копія перевищує 4 МБ.');const url=URL.createObjectURL(new Blob([contents],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='AERVYX-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);this.backupStatus='Резервну копію сформовано.'}catch(e){this.backupStatus='Не вдалося створити копію. '+(e instanceof Error?e.message:'')}}
 async selectBackup(event:Event){const input=event.target as HTMLInputElement;const file=input.files?.[0];input.value='';this.pendingBackup=null;this.backupConfirmed=false;if(!file)return;try{if(file.size>MAX_BACKUP)throw Error('Файл завеликий (максимум 4 МБ).');this.pendingBackup=parseBackup(await file.text());this.backupStatus='Копія перевірена. Переглянь дані перед відновленням.'}catch(e){this.backupStatus=e instanceof Error?e.message:'Не вдалося прочитати файл.'}finally{this.appCd.detectChanges()}}
 cancelBackup(){this.pendingBackup=null;this.backupConfirmed=false;this.backupStatus='Відновлення скасовано.'}
 applyBackup(){if(!this.pendingBackup||!this.backupConfirmed)return;try{assertActiveWorkspace();restoreBackup(this.pendingBackup,localStorage);this.pendingBackup=null;location.reload()}catch(e){this.backupStatus=e instanceof Error?e.message:'Помилка відновлення.'}}
 save(k:string,v:any){try{writeActiveState('aervyx2:'+k,JSON.stringify(v));this.storageWarning=''}catch{this.storageWarning='Не вдалося зберегти зміни. Перевір доступне місце та дозвіл на локальні дані.'}}
 menu49=false;account49='';
 go(p:string,writeHash=true){this.menu49=false;this.legacyElectronics44=false;this.focusedGame43='';this.hot40=-1;this.tabs40=false;this.instrument39='bench';this.view39=0;if(!NAV.some(n=>n.id===p))return;this.ensureTab(p);this.clearGames();this.page=p;this.academyCatalog=false;this.formulaAtlas=false;if(p==='academy'){this.selectTreeFolder('academy',false)}if(writeHash)location.hash=p;this.mobile=false;this.palette=false;this.courseMenu=false;this.showSources=false;this.answer=-1;this.feedback='';this.questionIndex=0;this.quizCorrect=[];this.quizDone=false;this.readerTab='theory';this.lesson=['academy','knowledge','workshop'].includes(p)?1:-1;this.lessonPane='parts';this.reader=false;this.moduleFilter='mechanics';window.scrollTo(0,0);setTimeout(()=>document.querySelector('.workspace-tab.active')?.scrollIntoView({block:'nearest',inline:'nearest'}),0)}
 openLesson(i:number){if(!Number.isInteger(i)||i<0||i>=this.lessons.length)return;this.go('academy');this.setLesson(i);this.treeFolder='academy';this.treeBranch=this.activeLesson.category;this.treeDetail='lessons';this.openReader()}
 checkAnswer(i:number){if(this.quizDone)return;this.answer=i;const item=this.activeQuestion;if(i===item.correct){if(!this.quizCorrect.includes(this.questionIndex))this.quizCorrect.push(this.questionIndex);this.feedback=item.explanation}else this.feedback='Не зовсім. '+item.explanation+' Спробуй ще раз.'}
 choose(id:string){this.selected=id;if(!this.reviewed.includes(id)){this.reviewed=[...this.reviewed,id];this.save('reviewed',this.reviewed)}}
 saveNotes(v:string){this.notes=v;this.save('notes',v)}
 setLesson(i:number){if(!Number.isInteger(i)||i<0||i>=this.lessons.length)return;this.lesson=i;this.lastLesson=i;this.save('lastLesson',i);this.courseMenu=false;this.moduleFilter=this.activeLesson.category;this.answer=-1;this.feedback='';this.questionIndex=0;this.quizCorrect=[];this.quizDone=false;this.readerTab='theory';this.lessonPane=i===1?'parts':'theory';if(this.activeLesson.part)this.selected=this.activeLesson.part;document.querySelector('.course-article')?.scrollTo(0,0)}
 openPart(id:string){this.setLesson(1);this.choose(id);this.lessonPane='parts'}
 shortName(p:any){return ({frame:'Рама',motors:'Двигун',props:'Пропелер',board:'FC',esc:'ESC',vtx:'VTX',rx:'RX',camera:'Камера',antenna:'Антена',battery:'АКБ'} as any)[p.id]||p.name}
 addGarage(){const n=this.formName.trim();if(!n){this.notice='Введи назву моделі.';return}this.garage=[...this.garage,{id:Date.now(),name:n,type:this.formType,date:new Date().toLocaleDateString('uk-UA')}];this.save('garage',this.garage);this.formName='';this.notice='Модель збережено.'}
 removeGarage(id:number){this.garage=this.garage.filter(x=>x.id!==id);this.save('garage',this.garage)}
 saveName(v:string){if(v.trim()){this.name=v.trim();this.save('name',this.name);this.notice='Профіль збережено.'}}
 setGame(g:string){this.clearGames();this.game=g}
 react(){if(this.reactionState==='waiting'){clearTimeout(this.timer);this.reactionState='early';return}if(this.reactionState==='ready'){this.reactionResult=Math.round(performance.now()-this.startAt);if(!this.reactionBest||this.reactionResult<this.reactionBest){this.reactionBest=this.reactionResult;this.save('reaction',this.reactionBest)}this.reactionState='result';return}this.reactionState='waiting';this.timer=setTimeout(()=>{this.reactionState='ready';this.startAt=performance.now()},1400+Math.random()*2300)}
 startMemory(){this.stopMemory();this.memoryRound=1;this.pattern=[];this.nextRound()}
 nextRound(){this.pattern=[...this.pattern,Math.floor(Math.random()*9)];this.inputIndex=0;this.memoryState='show';this.lit=-1;this.pattern.forEach((n,i)=>{this.memoryTimers.push(setTimeout(()=>this.lit=n,i*750+350));this.memoryTimers.push(setTimeout(()=>this.lit=-1,i*750+850));});this.memoryTimers.push(setTimeout(()=>{this.memoryState='input';this.lit=-1},this.pattern.length*750+500))}
 memoryClick(i:number){if(this.memoryState!=='input')return;if(i!==this.pattern[this.inputIndex]){this.memoryState='lost';return}this.inputIndex++;this.lit=i;this.memoryTimers.push(setTimeout(()=>{this.lit=-1},180));if(this.inputIndex===this.pattern.length){if(this.memoryRound>this.memoryBest){this.memoryBest=this.memoryRound;this.save('memory',this.memoryBest)}this.memoryState='success';this.memoryRound++;this.memoryTimers.push(setTimeout(()=>this.nextRound(),800))}}
 stopMemory(){this.memoryTimers.forEach(clearTimeout);this.memoryTimers=[];this.memoryState='idle';this.lit=-1}
 clearGames(){clearTimeout(this.timer);this.reactionState='idle';this.stopMemory();this.notice=''}
 private onHash=()=>{const p=location.hash.slice(1);const target=NAV.some(n=>n.id===p)?p:'home';if(target!==this.page)this.go(target,false)};
 private onKey=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!this.reader){e.preventDefault();if(this.palette)this.closePalette();else this.openPalette();return}if(this.palette){if(e.key==='Tab'){trapDialogTab(e,document.querySelector('.palette-dialog'));return}if(e.key==='Escape'){e.preventDefault();this.closePalette()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();this.commandIndex=Math.max(0,Math.min(this.commands.length-1,this.commandIndex+(e.key==='ArrowDown'?1:-1)));setTimeout(()=>document.querySelector('.command-result.active')?.scrollIntoView({block:'nearest'}),0)}else if(e.key==='Enter'&&(e.target as HTMLElement)?.id==='command-input'){e.preventDefault();this.activateCommand(this.commands[this.commandIndex])}return}if(this.reader&&e.key==='Tab'){trapDialogTab(e,document.querySelector('.course-overlay'));return}if(e.key==='Escape'&&this.reader)this.closeReader();else if(e.key==='Escape'&&this.mobile){this.mobile=false;document.querySelector<HTMLElement>('.mobile-menu')?.focus()}};
 ngOnDestroy(){this.narrowQuery.removeEventListener('change',this.onNarrow);window.removeEventListener('storage',this.onWorkspaceStorage);window.removeEventListener('keydown',this.onKey);window.removeEventListener('hashchange',this.onHash);this.clearGames()}
}
// Navigation motion is applied after the selected route renders by rc42.js.
bootstrapApplication(App).catch(console.error);

if(location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname)&&location.pathname==='/'&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./offline.js').catch(()=>console.warn('Автономний кеш недоступний.'));
}
