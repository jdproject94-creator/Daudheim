// The lab's study ID follows the recording. A pack serial only identifies
// the physical item in the inventory grid and the player's footlocker.
export const cartridge='surveyCartridge'
export const mimirLabs=['spire','rim-7','rim-10']
export const isCartridge=id=>id===cartridge||typeof id==='string'&&id.startsWith(cartridge+'~')
export const hasStudy=list=>list?.some(([id])=>id===cartridge)
export const cartridgeRow=study=>[cartridge,1,null,{study}]
export function validStudy(data){
 return ['id','site','label'].every(k=>typeof data?.[k]==='string'&&data[k].length>0)&&
  mimirLabs.includes(data.lab)&&!/[<>]/.test(data.label)&&
  mimirLabs.includes(data.lab)&&!/[<>]/.test(data.label)&&
  Number.isInteger(data.steps)&&data.steps>=1&&data.steps<=3
}
export const surveyPay=data=>validStudy(data)&&!data.paid?40*data.steps:0
export function studyLine(data){
 if(!validStudy(data))return 'Unreadable cartridge'
 const label=data.label.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 return label+' · '+data.steps+'/3 readings'+(data.paid?' · Reward paid':'')
}

// Rubber seal, recessed contact strip and a pull tab usable in gloves.
export const cartridgeIcon='<svg viewBox="0 0 100 100" aria-hidden="true">'+
 '<g transform="rotate(-17 50 50)"><path fill="#313835" stroke="#171d1c" stroke-width="4" d="M24 17h48l7 8v54H21V20z"/>'+
 '<path fill="#6c766f" d="M27 21h42l6 7v40H26z"/><path fill="#202827" d="M34 20h30v10H34z"/>'+
 '<path stroke="#d6b373" stroke-width="3" d="M38 20v8m6-8v8m6-8v8m6-8v8m5-8v8"/>'+
 '<path fill="#c6c6ae" d="M31 35h38v26H31z"/><path fill="none" stroke="#39423f" stroke-width="3" d="M35 54V41l6 6 6-6v13m5-12h13m-13 5h9m-9 6h12"/>'+
 '<path fill="#ce6c32" stroke="#382a20" stroke-width="3" fill-rule="evenodd" d="M17 71h66v16H17zM29 77v5h42v-5z"/></g></svg>'
