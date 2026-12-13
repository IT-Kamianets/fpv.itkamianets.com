import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const dir=resolve('src/app/aervyx-localization');
const rows=readFileSync(resolve(dir,'translations.tsv'),'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split('\t'));
const data=Object.create(null);
for(const row of rows){
 if(row.length!==6||row.some(v=>!v.trim())||Object.hasOwn(data,row[0]))throw Error('Invalid or duplicate translation: '+row[0]);
 data[row[0]]=row.slice(1);
}
writeFileSync(resolve(dir,'translations.generated.ts'),'// Generated from translations.tsv; edit TSV and regenerate.\nexport const TRANSLATIONS: Readonly<Record<string, readonly string[]>> = '+JSON.stringify(data,null,1)+';\n','utf8');
console.log('OK: '+rows.length+' UI messages × 6 languages.');
