import {validMaterials,StudyMaterial} from './study-materials';
export type CloudMaterials={revision:number;items:StudyMaterial[]};
export const MAX_MATERIAL_BYTES=1048576;
export function parseCloudMaterials(x:unknown):CloudMaterials {
 if(!x||typeof x!=='object'||Array.isArray(x))throw Error('invalid_payload');
 const v=x as CloudMaterials;
 if(Object.keys(x).length!==2||!Number.isSafeInteger(v.revision)||v.revision<0||v.revision>=Number.MAX_SAFE_INTEGER||!validMaterials(v.items))throw Error('invalid_payload');
 // Project onto the schema: unexpected keys, including user identifiers, are rejected.
 const keys=['id','title','topic','body','question','answers','correct','explanation','updatedAt'];
 if(v.items.some(m=>Object.keys(m).length!==keys.length||keys.some(k=>!Object.hasOwn(m,k))))throw Error('invalid_payload');
 return {revision:v.revision,items:v.items};
}
export class MaterialConflict extends Error{constructor(){super('Інша вкладка змінила матеріали. Чернетку збережено у редакторі; скопіюй її перед оновленням списку.');this.name='MaterialConflict'}}
export async function requestMaterials(value?:CloudMaterials):Promise<CloudMaterials>{
 const response=await fetch('/api/materials',{method:value?'POST':'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),...(value?{headers:{'Content-Type':'application/json'},body:JSON.stringify(value)}:{})});
 if(response.status===409)throw new MaterialConflict();
 if(response.status===401)throw Error('Увійди в обліковий запис сайту.');
 if(!response.ok)throw Error('Хмарне сховище недоступне. Спробуй пізніше.');
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Сервер матеріалів недоступний.');
 return parseCloudMaterials(await response.json());
}
