import {sprites} from './sprite-index.js'

// The sheet is clipped at the image itself. A wide weapon slot must never
// expose the neighbouring cells, including while dragging between windows.
const sheetHeight=Math.ceil(Object.keys(sprites).length/8)*64
export function spriteImage(id){
 const [i]=sprites[id],x=i%8*64,y=Math.floor(i/8)*64
 return '<image x="'+(-x)+'" y="'+(-y)+'" width="512" height="'+sheetHeight+'" href="field-sprites.png" style="image-rendering:pixelated;clip-path:inset('+y+'px '+(448-x)+'px '+(sheetHeight-y-64)+'px '+x+'px) fill-box"/>'
}
export function sprite(id,label=''){
 if(!Object.hasOwn(sprites,id))return ''
 const [,top,bottom]=sprites[id]
 return '<svg class="itemSprite" aria-hidden="true" viewBox="0 '+top+' 64 '+(bottom-top)+'">'+(label?'<title>'+label+'</title>':'')+spriteImage(id)+'</svg>'
}
