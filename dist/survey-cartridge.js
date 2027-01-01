import {sprite} from './item-sprite.js'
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
export const cartridgeIcon=sprite(cartridge)
