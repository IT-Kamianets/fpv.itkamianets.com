// Small independent helpers for keyboard-accessible dialogs and navigation.
export function sidebarInactive(reader:boolean,palette:boolean,treeMode:boolean,narrow:boolean,open:boolean){
 return reader||palette||((treeMode||narrow)&&!open);
}
export function wrapFocusIndex(count:number,current:number,backward:boolean){
 if(count<=0)return -1;
 if(current<0||current>=count)return backward?count-1:0;
 return (current+(backward?-1:1)+count)%count;
}
export function trapDialogTab(event:KeyboardEvent,root:HTMLElement|null){
 if(event.key!=='Tab'||!root)return;
 const items=Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex]'))
 .filter(el=>el.tabIndex>=0&&!el.closest('[inert],[hidden]')&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden');
 const current=items.indexOf(document.activeElement as HTMLElement);
 if(items.length===0){event.preventDefault();root.focus();return}
 if(current===-1||(!event.shiftKey&&current===items.length-1)||(event.shiftKey&&current===0)){
  event.preventDefault();items[wrapFocusIndex(items.length,current,event.shiftKey)]?.focus();
 }
}
