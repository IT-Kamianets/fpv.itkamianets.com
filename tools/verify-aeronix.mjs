// Run in the Angular project root after copying the update: node tools/verify-aeronix.mjs
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const errors = [];
const required = [
 'src/index.html', 'src/app/app.routes.ts',
 'src/app/academy-content/academy-content.service.ts',
 'src/app/academy-content/academy-content.models.ts',
 'src/app/academy-photos.ts','src/app/feature/company/company.data.ts',
 'src/app/aeronix-hub/aeronix-hub.component.ts','src/app/aeronix-hub/aeronix-hub.component.html',
 'src/assets/aeronix/brand.png','src/assets/aeronix/favicon.ico','src/data/academy/courses.json'
];
for(const name of required) if(!existsSync(resolve(name))) errors.push('Missing: '+name);
let lessons=0;
try{
 const index=JSON.parse(readFileSync('src/data/academy/courses.json','utf8'));
 if(!Array.isArray(index)) throw Error('Courses index must be an array');
 for(const course of index){
  const json=JSON.parse(readFileSync(resolve('src/data/academy',course.file),'utf8'));
  if(course.id!==json.id||course.lessonCount!==json.lessons.length) errors.push('Invalid course index: '+course.id);
  lessons+=json.lessons.length;
 }
}catch(e){errors.push(String(e));}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log('OK: files found; '+lessons+' lessons. Next: npm run build (full Angular check).');
