export type RenderQuality='auto'|'eco'|'high';
export function renderConfig(mode:RenderQuality,dpr:number,width:number,reducedMotion:boolean){
 const eco=mode==='eco'||(mode==='auto'&&(width<760||reducedMotion));
 return {dpr:Math.min(Math.max(Number.isFinite(dpr)?dpr:1,1),eco?1:2),fps:mode==='eco'||(mode==='auto'&&reducedMotion)?30:60,autoSpin:!reducedMotion&&!eco};
}
export function canRender(last:number,now:number,fps:number,hidden:boolean,photo:boolean,visible:boolean){return !hidden&&!photo&&visible&&now-last>=1000/fps-1}
