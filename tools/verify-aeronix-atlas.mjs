// Run from the existing Angular project folder after installing this overlay.
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=process.cwd();
const read=p=>readFileSync(resolve(root,p),'utf8');
const errors=[], warnings=[];
for(const file of [
 'src/app/aeronix-hub/aeronix-atlas.data.ts','src/app/aeronix-hub/aeronix-atlas-card.component.ts',
 'src/app/aeronix-hub/aeronix-atlas-card.component.html','src/app/aeronix-hub/aeronix-atlas-card.component.scss',
 'src/app/aeronix-hub/aeronix-hub.component.ts','src/app/app.routes.ts','src/data/academy/courses.json'
]) if(!existsSync(resolve(root,file))) errors.push('Missing '+file);
try{
 const data=read('src/app/aeronix-hub/aeronix-atlas.data.ts');
 const atlas=JSON.parse(data.split('export const ATLAS: AtlasEntry[] = ',2)[1].split(';\n\nexport const RELATED:',1)[0]);
 if(atlas.length!==12)errors.push('Expected 12 categories');
 for(const e of atlas){
  if(e.quiz.correct<0||e.quiz.correct>=e.quiz.options.length)errors.push('Invalid quiz: '+e.id);
  if(!existsSync(resolve(root,'src',e.photo)))warnings.push('Check existing photo: src/'+e.photo);
 }
 let lessons=0;
 const index=JSON.parse(read('src/data/academy/courses.json'));
 for(const item of index){
  const d=JSON.parse(read('src/data/academy/'+item.file));
  if(d.id!==item.id||d.lessons.length!==item.lessonCount)errors.push('Course mismatch: '+item.id);
  lessons+=d.lessons.length;
 }
 if(!read('src/app/app.routes.ts').includes("path: 'atlas'"))errors.push('Missing atlas route');
 if(!errors.length)console.log('OK: '+atlas.length+' component groups; '+lessons+' lessons; quiz and route data verified.');
}catch(e){errors.push(String(e));}
if(warnings.length)console.warn(warnings.join('\n'));
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log('Next: npm run build (full Angular compiler verification).');
