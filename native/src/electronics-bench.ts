import {Component,Input,Output,EventEmitter,AfterViewInit,OnChanges,OnDestroy,ViewChild,ElementRef,NgZone,ChangeDetectorRef,inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

export const BENCH_PARTS=[
 {id:'resistor',name:'Резистор',symbol:'R',desc:'Резистор має електричний опір. У найпростішій математичній моделі він пов’язує струм і напругу.',question:'Яку величину передусім характеризує резистор?',choices:['Опір','Частоту','Температуру'],correct:0},
 {id:'capacitor',name:'Конденсатор',symbol:'C',desc:'Конденсатор накопичує електричний заряд та енергію електричного поля.',question:'Що характеризує ємність конденсатора?',choices:['Колір корпусу','Здатність накопичувати заряд','Швидкість звуку'],correct:1},
 {id:'led',name:'Світлодіод',symbol:'LED',desc:'Світлодіод є напівпровідниковим приладом, що може випромінювати світло.',question:'Яку енергію можна спостерігати під час світіння?',choices:['Звукову','Механічну','Світлову'],correct:2},
 {id:'inductor',name:'Котушка індуктивності',symbol:'L',desc:'Котушка пов’язана з явищем електромагнітної індукції та магнітним полем.',question:'З яким полем пов’язана індуктивність?',choices:['Магнітним','Акустичним','Гравітаційним'],correct:0}
];
@Component({selector:'electronics-bench',standalone:true,imports:[CommonModule],template:`
 <div class="eb-scene" #host><div class="eb-badge">{{fallback?'Спрощена 3D-сцена':'3D-сцена'}} · навчальні форми</div><div class="eb-tools"><button (click)="view('iso')" title="Об'ємний вигляд">3D</button><button (click)="view('top')" title="Вигляд зверху">Зверху</button><button (click)="zoom(.8)" aria-label="Збільшити масштаб">+</button><button (click)="zoom(1.25)" aria-label="Зменшити масштаб">−</button><button (click)="view('iso')" aria-label="Скинути вигляд">↺</button></div><div class="eb-help">Перетягни, щоб обертати · Колесо або +/− для масштабу</div></div>
`})
export class ElectronicsBench implements AfterViewInit,OnChanges,OnDestroy{
 @Input() selected='resistor';@Output() picked=new EventEmitter<string>();@ViewChild('host') host!:ElementRef<HTMLElement>;
 private renderer?:THREE.WebGLRenderer;private canvas?:HTMLCanvasElement;private scene?:THREE.Scene;private camera?:THREE.PerspectiveCamera;private orbit?:OrbitControls;private resize?:ResizeObserver;private models:THREE.Mesh[]=[];private start={x:0,y:0};private raf=0;fallback=false;private zone=inject(NgZone);private cd=inject(ChangeDetectorRef);
 ngAfterViewInit(){const host=this.host.nativeElement;this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(40,1,.1,50);this.camera.position.set(7.7,8,10.5);
 try{this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.setClearColor(0x000000,0);this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.canvas=this.renderer.domElement;const pmrem=new THREE.PMREMGenerator(this.renderer);const env=new RoomEnvironment();this.scene.environment=pmrem.fromScene(env,.06).texture;pmrem.dispose();env.dispose()}catch{this.fallback=true;this.canvas=document.createElement('canvas')}
 host.prepend(this.canvas);this.orbit=new OrbitControls(this.camera,this.canvas);this.orbit.target.set(0,.15,0);this.orbit.minDistance=6;this.orbit.maxDistance=23;this.orbit.enableDamping=false;this.orbit.addEventListener('change',()=>this.draw());
 this.scene.add(new THREE.HemisphereLight(0xf4fffc,0x30444c,2.4));const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(-3,8,5);this.scene.add(light);const fill=new THREE.DirectionalLight(0x9ddbd5,1.5);fill.position.set(6,4,-4);this.scene.add(fill);
 const mesh=(g:THREE.Group,geo:THREE.BufferGeometry,color:number,x:number,y:number,z:number,id:string,metal=.3,rough=.4)=>{const o=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough}));o.position.set(x,y,z);g.add(o);o.userData['component']=id;this.models.push(o);return o};
 const group=(x:number,z:number)=>{const g=new THREE.Group();g.position.set(x,0,z);this.scene!.add(g);return g};
 const tray=(g:THREE.Group)=>mesh(g,new THREE.BoxGeometry(2.72,.12,2.18),0x304a49,0,-.06,0,'',.1,.75);
 let g=group(-1.85,-1.5);tray(g);const barrel=mesh(g,new THREE.CylinderGeometry(.36,.36,1.35,32),0xb8a78c,0,.44,0,'resistor',.05,.5);barrel.rotation.z=Math.PI/2;
 for(const [x,col] of [[-.33,0x536c75],[.35,0x728177]]){const band=mesh(g,new THREE.CylinderGeometry(.369,.369,.12,32),col,x,.44,0,'resistor',.12,.44);band.rotation.z=Math.PI/2}
 for(const x of [-.9,.9]){const pin=mesh(g,new THREE.CylinderGeometry(.055,.055,.5,16),0xa7b7b9,x,.44,0,'resistor',.85,.2);pin.rotation.z=Math.PI/2}
 g=group(1.85,-1.5);tray(g);mesh(g,new THREE.CylinderGeometry(.55,.55,1.33,40),0x1e464b,0,.69,0,'capacitor',.1,.42);mesh(g,new THREE.CylinderGeometry(.54,.54,.055,40),0xaab6bd,0,1.36,0,'capacitor',.8,.28);mesh(g,new THREE.CylinderGeometry(.57,.57,.1,40),0x263236,0,.08,0,'capacitor',.15,.55);
 g=group(-1.85,1.5);tray(g);mesh(g,new THREE.CylinderGeometry(.46,.46,.6,32),0xb43f39,0,.38,0,'led',.13,.25);const dome=mesh(g,new THREE.SphereGeometry(.46,32,16,0,2*Math.PI,0,Math.PI/2),0xe96258,0,.68,0,'led',.22,.23);mesh(g,new THREE.CylinderGeometry(.5,.5,.1,32),0x843333,0,.11,0,'led',.15,.35);
 g=group(1.85,1.5);tray(g);const ring=mesh(g,new THREE.TorusGeometry(.58,.24,16,48),0xad652f,0,.39,0,'inductor',.82,.3);ring.rotation.x=Math.PI/2;const core=mesh(g,new THREE.TorusGeometry(.61,.18,16,48),0x535c61,0,.38,0,'inductor',.35,.55);core.rotation.x=Math.PI/2;
 const grid=new THREE.GridHelper(12,24,0x405e60,0x294044);grid.position.y=-.16;this.scene.add(grid);
 this.canvas.addEventListener('pointerdown',this.down);this.canvas.addEventListener('pointerup',this.up);
 this.resize=new ResizeObserver(()=>this.zone.runOutsideAngular(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;this.camera!.aspect=w/h;this.camera!.fov=w/h<.85?56:w/h<1.1?48:40;this.camera!.updateProjectionMatrix();if(this.renderer)this.renderer.setSize(w,h);else{this.canvas!.width=w;this.canvas!.height=h}this.draw()}));this.resize.observe(host);
 this.orbit.update();this.draw();this.cd.detectChanges();
 }
 ngOnChanges(){this.draw()}
 view(mode:string){if(!this.camera||!this.orbit)return;this.orbit.target.set(0,.15,0);if(mode==='top')this.camera.position.set(0,14,.001);else this.camera.position.set(7.7,8,10.5);this.orbit.update();this.draw()}
 zoom(f:number){if(!this.camera||!this.orbit)return;const v=this.camera.position.clone().sub(this.orbit.target);v.setLength(THREE.MathUtils.clamp(v.length()*f,6,23));this.camera.position.copy(this.orbit.target).add(v);this.orbit.update();this.draw()}
 private down=(e:PointerEvent)=>{this.start={x:e.clientX,y:e.clientY}}
 private up=(e:PointerEvent)=>{if(!this.canvas||!this.scene||!this.camera||Math.hypot(e.clientX-this.start.x,e.clientY-this.start.y)>6)return;const r=this.canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.camera);const hit=ray.intersectObjects(this.models.filter(m=>m.userData['component']))[0];if(hit)this.zone.run(()=>this.picked.emit(hit.object.userData['component']))}
 private draw(){if(!this.scene||!this.camera||!this.canvas)return;for(const m of this.models){const mat=m.material as THREE.MeshStandardMaterial;mat.emissive.set(m.userData['component']===this.selected?0x245e48:0x000000);mat.emissiveIntensity=.35}
 if(this.renderer){this.renderer.render(this.scene,this.camera);return}
 const ctx=this.canvas.getContext('2d');if(!ctx)return;const w=this.canvas.width,h=this.canvas.height;if(!w||!h)return;ctx.clearRect(0,0,w,h);this.scene.updateMatrixWorld(true);this.camera.updateMatrixWorld(true);
 const project=(v:THREE.Vector3)=>{const q=v.clone().project(this.camera!);return {x:(q.x*.5+.5)*w,y:(.5-q.y*.5)*h,z:q.z}};
 ctx.strokeStyle='#36525577';ctx.lineWidth=1;for(let i=-6;i<=6;i++){for(const line of [[new THREE.Vector3(i,-.16,-6),new THREE.Vector3(i,-.16,6)],[new THREE.Vector3(-6,-.16,i),new THREE.Vector3(6,-.16,i)]]){const a=project(line[0]),b=project(line[1]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}}
 const faces:any[]=[];const sun=new THREE.Vector3(-.5,1,.5).normalize();for(const m of this.models){const geometry=m.geometry,pos=geometry.attributes['position'],idx=geometry.index,mat=m.material as THREE.MeshStandardMaterial,col=mat.color.clone().convertLinearToSRGB(),selected=m.userData['component']===this.selected;const world=Array.from({length:pos.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld));const screen=world.map(project);
 for(let i=0;i<(idx?idx.count:pos.count);i+=3){const ids=[idx?idx.getX(i):i,idx?idx.getX(i+1):i+1,idx?idx.getX(i+2):i+2],a=world[ids[0]],b=world[ids[1]],c=world[ids[2]];const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(n.dot(this.camera.position.clone().sub(a))<=0)continue;const shade=.48+.52*Math.max(0,n.dot(sun)),points=ids.map(id=>screen[id]);const rgb=[col.r,col.g,col.b].map((v,i)=>Math.min(255,Math.round(v*shade*255+(selected?i===1?60:10:0))));faces.push({points,z:points.reduce((a,p)=>a+p.z,0)/3,color:'rgb('+rgb.join(',')+')'})}}
 faces.sort((a,b)=>b.z-a.z);for(const f of faces){ctx.beginPath();ctx.moveTo(f.points[0].x,f.points[0].y);ctx.lineTo(f.points[1].x,f.points[1].y);ctx.lineTo(f.points[2].x,f.points[2].y);ctx.closePath();ctx.fillStyle=f.color;ctx.strokeStyle=f.color;ctx.lineWidth=.5;ctx.fill();ctx.stroke()}
 }
 ngOnDestroy(){this.resize?.disconnect();this.orbit?.dispose();if(this.canvas){this.canvas.removeEventListener('pointerdown',this.down);this.canvas.removeEventListener('pointerup',this.up)}this.models.forEach(m=>{m.geometry.dispose();(m.material as THREE.Material).dispose()});this.scene?.environment?.dispose();this.renderer?.dispose()}
}
