import { ATLAS } from './aeronix-atlas.data';
export interface GlossaryAnswer { title:string; explanation:string; section:string; }
const normalize=(value:string)=>value.toLocaleLowerCase('uk').replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const phrase=(query:string,term:string)=>(' '+query+' ').includes(' '+term+' ');
const terms: { aliases:string[]; answer:GlossaryAnswer }[] = ATLAS.flatMap(e=>[
 {aliases:[normalize(e.title),e.id],answer:{title:e.title,explanation:e.meaning,section:e.title}},
 ...e.labels.map(l=>({aliases:[normalize(l.name),...l.name.split(/\s*\/\s*|\s*·\s*|,\s*/).map(normalize)].filter(a=>a.length>1),answer:{title:l.name,explanation:l.description,section:e.title}})),
 ...e.types.map(t=>({aliases:[normalize(t.name)],answer:{title:t.name,explanation:t.description,section:e.title}}))
]);
export function glossaryAnswer(raw:string): GlossaryAnswer|null {
 const q=normalize(raw.slice(0,240));if(!q)return null;
 // This is a glossary lookup, not a generator or a technical advisor.
 // Only recognize declarative definition questions or a term on its own.
 const cleaned=q.replace(/^(що таке|що означає|що значить|поясни|що це|значення|термін|що за)\s+/,'');
 const matches=terms.flatMap(t=>t.aliases.filter(a=>a.length>1&&(cleaned===a||phrase(cleaned,a))).map(a=>({term:t.answer,alias:a})));
 if(!matches.length)return null;
 // Do not return incidental short-token matches from longer, unrelated requests.
 const exact=matches.filter(m=>cleaned===m.alias);
 if(!exact.length)return null;
 exact.sort((a,b)=>b.alias.length-a.alias.length);
 return exact[0].term;
}
