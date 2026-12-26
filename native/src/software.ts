import * as T from 'three';
// Depth-buffered CPU renderer for webviews without WebGL. Geometry and transforms
// are identical to the hardware pipeline. No image-based rotation.
export class StudioRaster{
 private img?:ImageData;private depth=new Float32Array(0);
 draw(ctx:CanvasRenderingContext2D,camera:T.PerspectiveCamera,meshes:T.Mesh[],selected:string){
 const w=ctx.canvas.width,h=ctx.canvas.height;if(!w||!h)return;
 if(!this.img||this.img.width!==w||this.img.height!==h){this.img=ctx.createImageData(w,h);this.depth=new Float32Array(w*h)}
 const pixels=this.img.data,zbuf=this.depth;pixels.fill(0);zbuf.fill(0);
 const fx=camera.projectionMatrix.elements[0]*w*.5,fy=camera.projectionMatrix.elements[5]*h*.5;
 const mv=new T.Matrix4();
 for(const mesh of meshes){
 if(!mesh.visible)continue;
 const p=mesh.geometry.attributes.position.array,a=mv.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements;
 const c=mesh.userData.color,hi=mesh.userData.part===selected,lit=mesh.userData.glow;
 const cr=c>>16,cg=(c>>8)&255,cb=c&255;
 for(let t=0;t<p.length;t+=9){
 const x=p[t],y=p[t+1],z=p[t+2],u=p[t+3],v=p[t+4],k=p[t+5],i=p[t+6],j=p[t+7],l=p[t+8];
 const x0=a[0]*x+a[4]*y+a[8]*z+a[12],y0=a[1]*x+a[5]*y+a[9]*z+a[13],z0=a[2]*x+a[6]*y+a[10]*z+a[14],
 x1=a[0]*u+a[4]*v+a[8]*k+a[12],y1=a[1]*u+a[5]*v+a[9]*k+a[13],z1=a[2]*u+a[6]*v+a[10]*k+a[14],
 x2=a[0]*i+a[4]*j+a[8]*l+a[12],y2=a[1]*i+a[5]*j+a[9]*l+a[13],z2=a[2]*i+a[6]*j+a[10]*l+a[14];
 if(Math.max(z0,z1,z2)>-.08)continue;
 const q=-1/z0,r=-1/z1,s=-1/z2,X=w*.5+x0*q*fx,Y=h*.5-y0*q*fy,B=w*.5+x1*r*fx,C=h*.5-y1*r*fy,D=w*.5+x2*s*fx,E=h*.5-y2*s*fy;
 const area=(B-X)*(E-Y)-(C-Y)*(D-X);if(Math.abs(area)<.02)continue;
 let nx=(y1-y0)*(z2-z0)-(z1-z0)*(y2-y0),ny=(z1-z0)*(x2-x0)-(x1-x0)*(z2-z0),nz=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
 const inv=(area>0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz);nx*=inv;ny*=inv;nz*=inv;
 const key=Math.max(0,-nx*.52+ny*.72+nz*.46),edge=Math.max(0,nx*.65+ny*.65-nz*.39);
 const spec=Math.pow(Math.max(0,-.32*nx+.51*ny+.798*nz),26);
 const rim=Math.pow(1-Math.min(1,Math.abs(nz)),3);
 const bright=lit?1.24:.44+key*.94+edge*.73;
 const cool=spec*89+rim*39,hot=65*Math.pow(edge,4)+(hi?83:0);
 const R=cr*bright+cool+hot,G=cg*bright+cool*1.08+hot*.51,H=cb*bright+cool*1.22+hot*.16;
 const xa=Math.max(0,Math.floor(Math.min(X,B,D))),xb=Math.min(w-1,Math.ceil(Math.max(X,B,D))),ya=Math.max(0,Math.floor(Math.min(Y,C,E))),yb=Math.min(h-1,Math.ceil(Math.max(Y,C,E)));
 const ax=(E-Y)/area,ay=(X-D)/area,bx=(Y-C)/area,by=(B-X)/area;
 for(let yy=ya;yy<=yb;yy++){
 let f=(xa+.5-X)*ax+(yy+.5-Y)*ay,g=(xa+.5-X)*bx+(yy+.5-Y)*by;
 for(let xx=xa,id=yy*w+xx;xx<=xb;xx++,id++,f+=ax,g+=bx){
 if(f<0||g<0||f+g>1)continue;const dep=q+f*(r-q)+g*(s-q);if(dep<=zbuf[id])continue;
 zbuf[id]=dep;const n=id*4;pixels[n]=R;pixels[n+1]=G;pixels[n+2]=H;pixels[n+3]=255;
 }}
 }
 }
 ctx.putImageData(this.img,0,0)
 }
}
