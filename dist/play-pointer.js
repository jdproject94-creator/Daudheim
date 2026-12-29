// Install once on first deployment. Only mousemove owns locked movement.
// A drag instead uses absolute coordinates for the lifetime of its buttons.
export function playPointer({canvas,stick,joystick,coarse,game,input,player,playing,locked,capture,pending,sound,doc=document}){
 const pointer=new Map()
 const dragging=m=>m?.type==='drag'||m?.type==='dragAim'
 function reset(){
  pointer.clear();game.clearLook()
  joystick.x=joystick.y=0;stick.firstChild.style.transform=''
 }
 function lockChanged(){
  game.clearLook()
  for(const [id,m] of pointer)if(dragging(m))pointer.delete(id)
  input.aim=input.fire=input.tap=input.heavy=false
 }
 // The DOM owner can change before the lock transition event is dispatched.
 function inTransition(){return locked()!==(doc.pointerLockElement===canvas)}
 function checkLock(){
  if(inTransition())lockChanged()
 }
 function canFireDrag(m){
  return !m.fired&&m.moved<8&&playing()&&!pending()&&!doc.pointerLockElement
 }
 function steer(e){
  const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,f=Math.max(32,Math.hypot(x,y))
  joystick.x=x/f;joystick.y=y/f;stick.firstChild.style.transform='translate('+32*x/f+'px,'+32*y/f+'px)'
 }
 function available(e){
  const p=player()
  return playing()&&!p.fall&&!p.opening&&!p.scene&&!p.swap&&!e.target.closest?.('[data-instrument]')&&
   (!game.lab.isEditing()||e.target===canvas)
 }
 function aim(){
  const p=player()
  if(!p.tool&&p.gun==='knife')input.heavy=true
  else input.aim=true
 }
 doc.addEventListener('pointerdown',e=>{
  if(!available(e))return
  const b=e.target.closest?.('button'),id=e.pointerId
  if(b&&b.dataset.do!=='attack')return
  sound.unlock()
  if(e.pointerType==='touch'||b||stick.contains(e.target)){
   const type=b?'fire':stick.contains(e.target)?'stick':'look'
   pointer.set(id,{type,x:e.clientX,y:e.clientY})
   if(type==='fire')input.fire=input.tap=true
   if(type==='stick')steer(e)
   e.target.setPointerCapture?.(id)
   return
  }
  if(e.button!==0&&e.button!==2)return
  if(inTransition())return
  if(e.button===2)aim()
  if(locked()){
   if(e.button===0)input.fire=input.tap=true
   return
  }
  if(doc.pointerLockElement)return
  const m={type:e.button===0?'drag':'dragAim',x:e.clientX,y:e.clientY,moved:0}
  pointer.set(id,m)
  try{canvas.setPointerCapture(id)}catch{}
  if(e.button===2)return
  if(!input.aim)capture()
  else{input.fire=input.tap=true;m.fired=true}
  setTimeout(()=>{
   if(pointer.get(id)===m&&canFireDrag(m)){
    input.fire=input.tap=true;m.fired=true
   }
  },145)
 })
 // Pointer events only report the first button. Keep chorded ADS + fire.
 doc.addEventListener('mousedown',e=>{
  if(!available(e)||coarse.matches||e.target.closest?.('button')||inTransition())return
  if(e.button===2)aim()
  if(e.button===0&&(locked()||input.aim)){
   input.fire=input.tap=true
   for(const m of pointer.values())if(dragging(m))m.fired=true
  }
 })
 doc.addEventListener('mouseup',e=>{
  if(e.button===0)input.fire=false
  if(e.button===2)input.aim=false
 })
 function active(){return playing()&&locked()&&doc.pointerLockElement===canvas}
 doc.addEventListener('mousemove',e=>{
  if(active())game.mouseLook(e)
 })
 doc.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&active()){
   if(e.getCoalescedEvents)game.pointerEvidence(e)
   return
  }
  const m=pointer.get(e.pointerId)
  if(!m||!playing())return
  if(m.type==='stick'){steer(e);return}
  if(dragging(m)){
   if(locked()||doc.pointerLockElement||!(e.buttons&3)){cancel(e);return}
   if(!(e.buttons&2))input.aim=false
   if(!(e.buttons&1))input.fire=false
  }else if(m.type!=='look')return
  const dx=e.clientX-m.x,dy=e.clientY-m.y
  m.moved=(m.moved||0)+Math.abs(dx)+Math.abs(dy)
  const f=m.type==='drag'?1.8:2.3
  game.look(dx*f,dy*f);m.x=e.clientX;m.y=e.clientY
 })
 function endPointer(e){
  const m=pointer.get(e.pointerId)
  if(m?.type==='stick'){joystick.x=joystick.y=0;stick.firstChild.style.transform=''}
  if(m?.type==='drag'&&e.type==='pointerup'&&canFireDrag(m))input.tap=true
  if(e.button===0&&(e.pointerType!=='touch'||m?.type==='fire'))input.fire=false
  if(e.button===2)input.aim=false
  if(m?.type==='fire')input.fire=false
  pointer.delete(e.pointerId)
 }
 function cancel(e){
  const m=pointer.get(e.pointerId)
  if(!m&&e.type==='lostpointercapture')return
  if(dragging(m)||e.pointerType==='mouse')input.fire=input.tap=input.aim=input.heavy=false
  if(m?.type==='fire')input.tap=false
  if(dragging(m)||m?.type==='look'||e.pointerType==='mouse')game.clearLook()
  endPointer(e)
 }
 doc.addEventListener('pointerup',endPointer)
 doc.addEventListener('pointercancel',cancel)
 doc.addEventListener('lostpointercapture',cancel)
 return {reset,lockChanged,checkLock}
}
