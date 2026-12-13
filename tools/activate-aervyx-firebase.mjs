import {readFileSync,writeFileSync} from 'node:fs';
const file='src/assets/aervyx-firebase.json',data=JSON.parse(readFileSync(file,'utf8'));
if(process.argv[2]==='--local'){data.mode='local';writeFileSync(file,JSON.stringify(data,null,2)+'\n');console.log('Local mode restored.');process.exit(0);}
if(process.argv[2]!=='--confirmed-migration')throw Error('After deploying rules, migration and two-account tests, run --confirmed-migration.');
for(const name of ['apiKey','authDomain','projectId','appId'])if(typeof data.firebase?.[name]!=='string'||!data.firebase[name].trim())throw Error('Missing Firebase public config: '+name);
if(!data.firebase.authDomain.endsWith('.firebaseapp.com')||data.firebase.authDomain!==data.firebase.projectId+'.firebaseapp.com')throw Error('Use your default Firebase authDomain.');
data.mode='firebase';writeFileSync(file,JSON.stringify(data,null,2)+'\n');console.log('Firebase selected. Rebuild and test locally before publishing.');
