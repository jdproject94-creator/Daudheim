let photo,ready
export function prepareFalk(){
 if(typeof Image!=='undefined')return ready??=new Promise(resolve=>{
  const img=new Image()
  img.onload=()=>{photo=img;resolve()}
  img.onerror=()=>resolve()
  img.src='falk1.webp?v=68'
 })
}
export function falkPrint(g,x,y,w,h){
 if(!photo)return false
 g.save()
 g.filter='grayscale(.78) sepia(.43) contrast(1.14)'
 g.drawImage(photo,x,y,w,h)
 g.restore()
 return true
}
