import {TRANSLATIONS} from './translations.generated';
export const LANGUAGES=[
 {id:'uk',name:'Українська'}, {id:'en',name:'English'}, {id:'pl',name:'Polski'},
 {id:'de',name:'Deutsch'}, {id:'fr',name:'Français'}, {id:'es',name:'Español'}
] as const;
export type Language=typeof LANGUAGES[number]['id'];
export type TextSize='normal'|'large'|'extra';
export type Preferences={language:Language;textSize:TextSize;reduceMotion:boolean};
export const DEFAULTS:Preferences={language:'uk',textSize:'normal',reduceMotion:false};
export const STORAGE_KEY='aervyx-preferences-v1';
export function isLanguage(v:unknown):v is Language{return LANGUAGES.some(l=>l.id===v);}
export function parsePreferences(raw:unknown):Preferences{
 const o=raw&&typeof raw==='object'?raw as Partial<Preferences>:{};
 return {language:isLanguage(o.language)?o.language:'uk',textSize:['normal','large','extra'].includes(o.textSize??'')?o.textSize as TextSize:'normal',reduceMotion:o.reduceMotion===true};
}
export function translate(value:string|null|undefined,language:Language):string{
 const text=value??'';
 if(language==='uk')return text;
 const key=text.replace(/AeroNIX|AERONIX/g,'AERVYX');
 const row=Object.hasOwn(TRANSLATIONS,key)?TRANSLATIONS[key]:undefined;
 return row?.[LANGUAGES.findIndex(l=>l.id===language)-1]??text;
}
