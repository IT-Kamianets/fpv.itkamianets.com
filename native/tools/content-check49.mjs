import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const read=p=>readFile(p,'utf8');
const dir=await mkdtemp(join(tmpdir(),'aervyx-content-'));
let LESSONS,MODULES,volume,REVIEW49;
try {
 for(const f of ['curriculum','lesson-depth','lesson-extension','academic-expansion','uav-awareness','math-foundations','volume','lesson-review49']){
  let src=await read('src/'+f+'.ts');
  // Extract only the pure curriculum exports from Angular's awareness component.
  if(f==='uav-awareness')src=src.slice(src.indexOf('const q=(question'));
  if(f==='curriculum')src=src.replace('import {EXTENSION,Extension}','import {EXTENSION}');
  src=src.replace(/from '(\.\/[^']+)'/g,"from '$1.ts'");
  await writeFile(join(dir,f+'.ts'),src);
 }
 ({LESSONS,MODULES}=await import(pathToFileURL(join(dir,'curriculum.ts'))));
 ({volume}=await import(pathToFileURL(join(dir,'volume.ts'))));
 ({REVIEW49}=await import(pathToFileURL(join(dir,'lesson-review49.ts'))));
} finally {await rm(dir,{recursive:true,force:true})}
const normalize=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
test('58 stable lessons, 65 textbook topics, 8 modules and verified totals',()=>{
 assert.equal(LESSONS.length,58);assert.equal(volume.length,65);assert.equal(MODULES.length,8);
 assert.equal(LESSONS.reduce((n,l)=>n+l.sections.length,0),417);
 assert.equal(LESSONS.reduce((n,l)=>n+l.quiz.length,0),258);
 assert.equal(LESSONS.reduce((n,l)=>n+l.time,0),1387);
 assert.equal(new Set(LESSONS.map(l=>normalize(l.title))).size,58);
 assert.equal(new Set(volume.map(l=>normalize(l.title))).size,65);
 for(const l of LESSONS)assert.ok(MODULES.some(m=>m.id===l.category));
});
test('every lesson gets its own section and question, preserving title and index',()=>{
 assert.equal(REVIEW49.length,LESSONS.length);
 for(const [i,r] of REVIEW49.entries()){
  assert.equal(LESSONS[i].title,r.title);assert.deepEqual(LESSONS[i].sections.at(-1),r.section);assert.deepEqual(LESSONS[i].quiz.at(-1),r.quiz);
  assert.ok(r.section.body.length>120);
 }
});
test('all question keys valid, questions and paragraphs nonduplicated',()=>{
 const questions=new Set(),paras=new Set();
 for(const l of LESSONS){
  for(const s of l.sections){assert.ok(s.heading&&s.body);const p=normalize(s.body);assert.ok(!paras.has(p),s.heading);paras.add(p)}
  for(const q of l.quiz){assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<q.answers.length);assert.ok(q.explanation);assert.equal(new Set(q.answers).size,q.answers.length);const key=normalize(q.question);assert.ok(!questions.has(key),q.question);questions.add(key)}
 }
 assert.equal(questions.size,258);assert.equal(paras.size,417);
});
test('ready-to-use bundle contains the exact enrichment and application wiring',async()=>{
 const s=await read('web/main.js');
 const {transformSync}=await import('esbuild');
 const encoded=transformSync('var source='+JSON.stringify(REVIEW49),{charset:'utf8',minify:true,target:'es2022'}).code.trim().slice(11,-1);
 assert.ok(encoded.length>5000&&s.includes(encoded));
 assert.match(s,/\.push\(\.\.\.\w+,\.\.\.\w+,\.\.\.\w+\);\w+\.forEach/);
 assert.match(s,/(\w+)\.sections\.push\((\w+)\.section\),\1\.quiz\.push\(\2\.quiz\)/);

});
test('PDF is identical between source and ready web; all 65 titles preserved',async()=>{
 const [src,web]=await Promise.all([readFile('src/assets/academy.pdf'),readFile('web/assets/academy.pdf')]);assert.deepEqual(src,web);
 assert.equal(volume.length,65);
});

test('RC49 standalone and web both carry the supplied 68-page book',async()=>{
 const {createHash}=await import('node:crypto');
 const pdf=await readFile('src/assets/academy.pdf');
 assert.equal(createHash('sha256').update(pdf).digest('hex'),'e95f946551b29685699d89672f9b08abb63a93aa2b5679c566276dfc0ebdc8c6');
 const html=await read('AERVYX-RC49.html');
 assert.ok(html.includes(pdf.toString('base64'))&&html.includes('readTopic49(hit.i)'));
});
test('Academy finds book text and opens original indexes without losing notes',async()=>{
 const src=await read('src/main.ts');
 const {transformSync}=await import('esbuild');
 const methods=src.slice(src.indexOf(' private topics49='),src.indexOf(' get shownBook()'));
 const code=transformSync('class SearchTest{'+methods+'}',{loader:'ts',target:'es2022'}).code;
 const View=Function('volume',code+';return SearchTest')(volume);
 const view=new View();
 view.hubFilter='all';view.hubQuery='ПАЯННЯ';
 assert.deepEqual(view.matches49.map(x=>x.i),[27,33]);
 view.hubQuery='фізика з\'єднання';
 assert.equal(view.matches49[0].i,27);
 view.panel=t=>view.desk=t;view.turn=i=>view.index=i;
 view.savedBook={notes:{27:'test'}};
 view.readTopic49(view.matches49[0].i);
 assert.equal(view.desk,'course');assert.equal(view.savedBook.notes[view.index],'test');
 view.hubQuery='';assert.equal(view.matches49.length,0);
 for(const {title} of volume){view.hubQuery=title;assert.ok(view.matches49.some(x=>x.v.title===title))}
});
