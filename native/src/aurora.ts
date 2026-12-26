// AERVYX / Aurora — stylised exhibition model. Units are arbitrary scene coordinates.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
type V=[number,number,number];
export function aurora(root:T.Group,groups:Map<string,any>,meshes:T.Mesh[],compact=false){
 const obsidian=0x161b22,carbon=0x292e36,satin=0x454d59,alloy=0x8995a0,black=0x080b10,bronze=0xae541c,amber=0xff9221,led=0xffb441,ice=0xd2f0ff,blue=0x17435b;
 const rotors:T.Group[]=[],part=(id:string,delta:V)=>{
 const g=new T.Group();g.name=id;g.userData.part=id;root.add(g);groups.set(id,{g,p:new T.Vector3(),d:new T.Vector3(...delta)});return g};
 const body=part('frame',[0,-.63,0]),upper=part('battery',[0,1.5,0]),lens=part('camera',[0,.12,.94]),pods=part('motors',[0,.35,0]),rot=part('props',[0,1.1,0]),deck=part('board',[0,.79,0]),base=part('esc',[0,.12,0]),fin=part('antenna',[0,.55,-.72]),tail=part('vtx',[0,0,-.64]),badge=part('rx',[-.75,.6,0]);
 const buckets=new Map<T.Group,Map<number,T.BufferGeometry[]>>();
 function add(g:T.Group,c:number,geo:T.BufferGeometry,p:V,angle:V=[0,0,0]){
 if(!buckets.has(g))buckets.set(g,new Map());const b=buckets.get(g)!;if(!b.has(c))b.set(c,[]);
 geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...angle,'YXZ')));geo.translate(...p);
 const plain=geo.index?geo.toNonIndexed():geo;plain.deleteAttribute('uv');b.get(c)!.push(plain);
 }
 const box=(g:T.Group,c:number,p:V,s:V,a:V=[0,0,0])=>add(g,c,new T.BoxGeometry(...s),p,a);
 const ring=(g:T.Group,c:number,p:V,r:number,h:number,top=r,n=16,a:V=[0,0,0])=>add(g,c,new T.CylinderGeometry(top,r,h,n),p,a);
 // Faceted loft with chamfered shoulders.
 function shell(g:T.Group,c:number,rows:number[][],mx=0){
 const verts:number[]=[];const strips=rows.map(([z,y,w,h])=>[[.72,1],[1,.44],[1,-.61],[.66,-1],[-.66,-1],[-1,-.61],[-1,.44],[-.72,1]].map(([a,b])=>[mx+w*a,y+h*b,z]));
 for(let k=1;k<strips.length;k++)for(let i=0;i<8;i++){let j=(i+1)%8,A=strips[k-1],B=strips[k];verts.push(...A[i],...B[i],...B[j],...A[i],...B[j],...A[j])}
 for(let i=1;i<7;i++){let A=strips[0],B=strips[strips.length-1];verts.push(...A[0],...A[i],...A[i+1],...B[0],...B[i+1],...B[i])}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();add(g,c,geo,[0,0,0]);
 }
 shell(body,carbon,[[-1.68,.08,.33,.08],[-.99,.06,.72,.17],[.57,.06,.79,.19],[1.28,.12,.54,.12],[1.48,.16,.41,.07]]);
 shell(body,obsidian,[[-1.49,.72,.36,.09],[-.66,.81,.76,.13],[.55,.82,.78,.14],[1.37,.79,.49,.08]]);
 shell(upper,satin,[[-1.3,1,.35,.12],[-.78,1.09,.61,.28],[.55,1.09,.57,.29],[1.15,.96,.36,.095]]);
 shell(upper,obsidian,[[-1.23,1.13,.28,.06],[-.77,1.32,.46,.105],[.5,1.34,.44,.092],[1.12,1.04,.27,.045]]);
 for(const side of [-1,1]){
  box(upper,amber,[side*.42,1.4,-.13],[.038,.038,1.21]);
  box(upper,black,[side*.58,1.09,-.08],[.054,.2,1.28]);
  for(let i=0;i<7;i++)box(upper,i===0?led:satin,[side*.613,1.09,-.55+.146*i],[.018,.146,.046],[.32,0,0]);
  box(upper,alloy,[side*.088,1.446,.18],[.048,.016,.37],[0,-side*.48,0]);
  box(body,bronze,[side*.717,.18,-.055],[.068,.065,1.88]);
  for(const z of [-.81,.76]){
   ring(body,bronze,[side*.578,.47,z],.075,.59);
   for(const y of [.24,.68])ring(body,amber,[side*.578,y,z],.093,.061);
   ring(body,alloy,[side*.615,.944,z],.059,.043,.05,8)
  }
  box(body,carbon,[side*.698,.46,-.14],[.075,.33,1.14]);
  for(let i=0;i<6;i++)box(body,black,[side*.743,.47,-.57+i*.16],[.023,.26,.075],[.42,0,0]);
  box(body,led,[side*.751,.68,-.15],[.021,.038,1.06]);
  box(body,carbon,[side*.461,.484,1.095],[.12,.625,.55],[.13,0,0]);
  box(body,amber,[side*.53,.48,1.213],[.026,.37,.062],[.16,0,0]);
 }
 for(let i=0;i<4;i++)box(upper,i===3?led:carbon,[0,1.431,-.65+i*.107],[.52,.017,.051]);
 for(const z of [-.59,.595])box(upper,black,[0,1.287,z],[1.088,.235,.08]);
 for(const s of [-1,1])for(const t of [-1,1]){
 const x=s*2.04,z=t*1.92,a=Math.atan2(x,z),pos=(k:number,y:number):V=>[x*k,y,z*k];
 box(body,obsidian,pos(.518,.068),[.408,.205,2.77],[0,a,0]);
 box(body,satin,pos(.57,.175),[.34,.044,2.21],[0,a,0]);
 box(body,black,pos(.6,.2),[.245,.021,1.96],[0,a,0]);
 box(body,amber,pos(.68,.217),[.055,.015,1.29],[0,a,0]);
 for(let i=0;i<3;i++)box(body,i===2?led:alloy,pos(.346+i*.047,.226),[.302,.024,.057],[0,a,0]);
 for(const [c,y,r,h,top] of [[carbon,.035,.385,.17,.45],[black,-.098,.27,.11,.37],[bronze,.145,.406,.049,.403],[amber,.18,.403,.032,.403],[obsidian,.312,.403,.23,.391],[satin,.45,.4,.059,.4],[black,.54,.388,.12,.365],[bronze,.61,.38,.044,.364],[amber,.645,.365,.034,.359],[carbon,.683,.31,.059,.209]])ring(c===carbon&&y<.1?body:pods,c,[x,y,z],r,h,top,24);
 for(let i=0;i<12;i++){const u=i*Math.PI/6;box(pods,i%3?bronze:alloy,[x+Math.sin(u)*.395,.318,z+Math.cos(u)*.395],[.06,.166,.025],[0,u,.2])}
 const hub=new T.Group();hub.position.set(x,.79,z);hub.userData.part='props';hub.userData.sign=s*t;rot.add(hub);rotors.push(hub);
 ring(hub,obsidian,[0,0,0],.202,.122,.177);ring(hub,alloy,[0,.085,0],.114,.075,.092,6);ring(hub,black,[0,.133,0],.056,.026);
 for(let i=0;i<3;i++){
 const theta=i*Math.PI*2/3+.23*s-.15*t;
 const sections=[[.09,.071,.00],[.28,.118,.01],[.69,.168,.022],[1.06,.164,.083],[1.25,.11,.151],[1.31,.082,.168],[1.38,.013,.203]];
 for(let j=1;j<sections.length;j++){
 const verts:number[]=[];
 const point=(k:number,d:number)=>{const [r,w,f]=sections[k];return [r,w*d*.24+.051*Math.sin(r*2.26),(f+w*d)*s*t]};
 for(const k of [-1,0])verts.push(...point(j-1,k),...point(j,k),...point(j,k+1),...point(j-1,k),...point(j,k+1),...point(j-1,k+1));
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();add(hub,j===5?amber:j===6?black:0x53606e,geo,[0,0,0],[0,theta,0]);
 }
 }
 }
 for(const [g,y] of [[deck,.57],[base,.29]] as [T.Group,number][]){box(g,0x19423e,[0,y,0],[1.09,.06,1.35]);box(g,black,[0,y+.062,0],[.51,.067,.51]);for(let i=0;i<8;i++)for(const dir of [-1,1])box(g,bronze,[dir*.481,y+.046,-.56+i*.153],[.09,.034,.082])}
 box(badge,carbon,[-.45,.46,-.65],[.38,.11,.66]);box(tail,obsidian,[0,.45,-1.15],[.72,.3,.55]);
 for(const s of [-1,1])box(tail,led,[.17*s,.51,-1.44],[.24,.062,.035]);
 ring(fin,obsidian,[0,1.22,-1.75],.042,1.82,.036,10,[-.42,0,0]);box(fin,carbon,[0,2.058,-2.12],[.3,.35,.215],[-.42,0,0]);box(fin,led,[0,2.12,-2.036],[.206,.049,.036],[-.42,0,0]);
 box(lens,black,[0,.489,1.065],[.72,.617,.47]);
 for(const [c,z,r,h,top] of [[carbon,1.32,.347,.14,.347],[amber,1.407,.347,.036,.344],[black,1.52,.331,.194,.345],[satin,1.644,.351,.055,.339],[obsidian,1.689,.29,.049,.275],[blue,1.718,.236,.033,.202],[0x080f25,1.747,.173,.03,.142]])ring(lens,c,[0,.5,z],r,h,top,32,[Math.PI/2,0,0]);
 ring(lens,ice,[-.09,.59,1.769],.034,.021,.03,10,[Math.PI/2,0,0]);
 // Batch opaque colours within each independently moving, selectable group.
 if(compact){
  for(const [g,map] of buckets){
   const opaque:T.BufferGeometry[]=[];
   const emit=(parts:T.BufferGeometry[],color:number,glow:boolean)=>{
    const geom=mergeGeometries(parts,false)!;
    const mat=new T.MeshPhongMaterial({color,vertexColors:!glow,side:T.DoubleSide,
     specular:0x393f49,shininess:38});
    const m=new T.Mesh(geom,mat);
    m.userData={part:g.userData.part,glow,color};g.add(m);meshes.push(m);
   };
   for(const [color,parts] of map){
    if(color===led||color===ice){emit(parts,color,true);continue}
    const tint=new T.Color(color);
    for(const geo of parts){
     const rgb=new Float32Array(geo.getAttribute('position').count*3);
     for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
     geo.setAttribute('color',new T.BufferAttribute(rgb,3));opaque.push(geo);
    }
   }
   if(opaque.length)emit(opaque,0xffffff,false);
  }
  return rotors;
 }
 for(const [g,map] of buckets)for(const [color,geos] of map){
 const geom=mergeGeometries(geos,false)!;const glow=color===led||color===ice;
 const mat=new T.MeshStandardMaterial({color,metalness:glow?.05:.52,roughness:color===blue?.14:.36,side:T.DoubleSide});
 const m=new T.Mesh(geom,mat);m.userData={part:g.userData.part,glow,color};g.add(m);meshes.push(m);
 }
 return rotors
}
