import {AervyxTranslatePipe} from '../aervyx-localization/preferences.service';
import {Component,afterNextRender,computed,output,signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {profileApi} from '../aervyx-profile/profile-api';
type Draft={id:string;title:string;body:string;source:string;updated:number};
type Drafts={drafts:Draft[];id?:string};
@Component({
 selector:'app-aervyx-draft-editor',standalone:true,imports:[AervyxTranslatePipe,DatePipe],
 templateUrl:'./draft-editor.component.html',styleUrl:'./draft-editor.component.scss'
})
export class AervyxDraftEditorComponent{
 readonly submitted=output<void>();readonly drafts=signal<Draft[]>([]);readonly selected=signal<string|null>(null);
 readonly title=signal('');readonly body=signal('');readonly source=signal('');readonly confirmed=signal(false);readonly preview=signal(false);
 readonly busy=signal(false);readonly message=signal('');readonly error=signal('');
 readonly dirty=computed(()=>{const d=this.drafts().find(d=>d.id===this.selected());return d?d.title!==this.title().trim()||d.body!==this.body().trim()||d.source!==this.source().trim():!!(this.title()||this.body()||this.source());});
 readonly ready=computed(()=>this.selected()!==null&&!this.dirty()&&this.title().trim().length>=5&&this.body().trim().length>=40&&this.confirmed());
 constructor(){afterNextRender(()=>void this.load());}
 private async run(fn:()=>Promise<void>){if(this.busy())return;this.busy.set(true);this.error.set('');this.message.set('');try{await fn();}catch(e){this.error.set(e instanceof Error?e.message:'Не вдалося виконати дію.');}finally{this.busy.set(false);}}
 async load(){await this.run(async()=>{this.drafts.set((await profileApi<Drafts>('/drafts')).drafts);});}
 private canLeave(){return !this.dirty()||window.confirm('Незбережені зміни будуть втрачені. Продовжити?');}
 open(d:Draft){if(this.canLeave()){this.selected.set(d.id);this.title.set(d.title);this.body.set(d.body);this.source.set(d.source);this.confirmed.set(false);this.preview.set(false);}}
 private reset(){this.selected.set(null);this.title.set('');this.body.set('');this.source.set('');this.confirmed.set(false);this.preview.set(false);}
 create(){if(this.canLeave())this.reset();}
 save(e:Event){e.preventDefault();void this.run(async()=>{const r=await profileApi<Drafts>('/drafts/save',{id:this.selected(),title:this.title(),body:this.body(),source:this.source()});this.drafts.set(r.drafts);this.selected.set(r.id??null);this.message.set('Чернетку збережено.');});}
 submit(){if(!this.ready())return;void this.run(async()=>{const r=await profileApi<Drafts>('/drafts/submit',{id:this.selected(),confirmed:true});this.drafts.set(r.drafts);this.reset();this.message.set('Надіслано на перевірку.');this.submitted.emit();});}
 remove(){if(!this.selected()||!window.confirm('Видалити цю приватну чернетку?'))return;void this.run(async()=>{const r=await profileApi<Drafts>('/drafts/delete',{id:this.selected(),confirmed:true});this.drafts.set(r.drafts);this.reset();this.message.set('Чернетку видалено.');});}
}
