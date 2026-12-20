// Legacy backup field sanitization only; no voice functionality.
export type Engine='recorded'|'browser';
export type VoiceConfig={engine:Engine;rate:number;pitch:number;voiceURI:string;auto:boolean;accents:boolean;lexicon:string};
function clamp(n:any,lo:number,hi:number,def:number){return Number.isFinite(Number(n))?Math.max(lo,Math.min(hi,Number(n))):def}
export function cleanVoice(value:any):VoiceConfig{return {engine:value?.engine==='browser'?'browser':'recorded',rate:clamp(value?.rate,.75,1.25,1),pitch:clamp(value?.pitch,.8,1.2,1),voiceURI:typeof value?.voiceURI==='string'?value.voiceURI.slice(0,300):'',auto:value?.auto===true,accents:value?.accents!==false,lexicon:typeof value?.lexicon==='string'?value.lexicon.slice(0,4000):''}}
