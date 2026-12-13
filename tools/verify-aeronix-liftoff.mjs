import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const root='src/app/aeronix-hub/';
const files=['aeronix-hub.component.ts','aeronix-hub.component.html','aeronix-liftoff-practice.component.ts','aeronix-liftoff-practice.component.html','aeronix-liftoff-practice.component.scss','aeronix-liftoff-practice.data.ts'];
for(const file of files) assert.ok(existsSync(root+file),'Missing: '+file);
const data=await import('../'+root+'aeronix-liftoff-practice.data.ts');
const {PRACTICE_TASKS,STAGES,readPractice}=data;
assert.equal(PRACTICE_TASKS.length,12);
const ids=PRACTICE_TASKS.map(x=>x.id);
assert.equal(new Set(ids).size,ids.length);
for(const t of PRACTICE_TASKS){
 assert.ok(STAGES.some(s=>s.id===t.stage));assert.ok(t.steps.length>=3);assert.ok(t.check&&t.goal&&t.place);
}
assert.deepEqual(readPractice(null),{done:[],notes:{}});
assert.deepEqual(readPractice('not json'),{done:[],notes:{}});
assert.deepEqual(readPractice(JSON.stringify({done:['menu','random','menu'],notes:{menu:'note',unknown:'other'}})),{done:['menu'],notes:{menu:'note'}});
assert.deepEqual(readPractice(null,'[0,1,2,3,4,5,100]'),{done:['modes','menu','hud','rules'],notes:{}});
assert.equal(readPractice(JSON.stringify({notes:{menu:'x'.repeat(900)}})).notes.menu.length,800);
assert.ok(readFileSync(root+'aeronix-hub.component.ts','utf8').includes('AeronixLiftoffPracticeComponent'));
assert.ok(readFileSync(root+'aeronix-hub.component.html','utf8').includes('<app-aeronix-liftoff-practice />'));
console.log('OK: 12 tasks, 3 stages, persisted progress, notes and migration. Next: npm run build');
