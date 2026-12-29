// Install once on first deployment. Locked movement uses relative reports.
// A drag instead uses absolute coordinates for the lifetime of its buttons.
export function playPointer({canvas,stick,joystick,game,input,player,playing,locked,capture,pending,sound,doc=document}){
 const pointer=new Map()
 const dragging=m=>m?.type==='drag'||m?.type==='dragAim'
 let owns=doc.pointerLockElement===canvas,mouseAim=false
 function canOrbit(){
  return playing()&&!game.lab.isEditing()&&!input.fire&&!input.tap&&!input.heavy&&!input.aim&&game.canFreeLook()
 }
 function setFreeLook(on){
  if(!!input.freeLook===on||on&&!canOrbit())return
  input.freeLook=on
  game.clearLook()
  // The left button may be the only way to move an unlocked camera.
  // A look gesture must never become a click when Alt is released.
  if(on)for(const m of pointer.values())if(dragging(m))m.fired=true
 }
 function reset(){
  pointer.clear();game.clearLook()
  input.freeLook=mouseAim=false
  joystick.x=joystick.y=0;stick.firstChild.style.transform=''
 }
 // The DOM owner can change before the event is dispatched. Accept the first
 // locked report immediately, and never flush it again on notification.
 function lockChanged(){
  const now=doc.pointerLockElement===canvas
  if(owns===now)return owns
  owns=now
  game.clearLook()
  for(const [id,m] of pointer)if(dragging(m))pointer.delete(id)
  input.aim=input.fire=input.tap=input.heavy=mouseAim=false
  if(!owns)input.freeLook=false
  return owns
 }
 function inTransition(){return locked()!==lockChanged()||doc.pointerLockElement&&!owns}
 function checkLock(){
  lockChanged()
  if(input.freeLook&&!canOrbit())setFreeLook(false)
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
  setFreeLook(false)
  const p=player()
  if(!p.tool&&p.gun==='knife')input.heavy=true
  else input.aim=mouseAim=true
 }
 function fire(){
  setFreeLook(false)
  input.fire=input.tap=true
 }
 doc.addEventListener('pointerdown',e=>{
  if(!available(e))return
  const b=e.target.closest?.('button'),id=e.pointerId
  if(b&&b.dataset.do!=='attack')return
  sound.unlock()
  if(e.pointerType==='touch'||b||stick.contains(e.target)){
   // A touch drag must not synthesize a second mouse attack on hybrids.
   if(e.pointerType==='touch')e.preventDefault?.()
   const type=b?'fire':stick.contains(e.target)?'stick':'look'
   pointer.set(id,{type,x:e.clientX,y:e.clientY})
   if(type==='fire')fire()
   if(type==='stick')steer(e)
   e.target.setPointerCapture?.(id)
   return
  }
  if(e.button!==0&&e.button!==2)return
  if(inTransition())return
  if(e.button===2)aim()
  if(locked()){
   if(e.button===0)fire()
   return
  }
  if(doc.pointerLockElement)return
  const m={type:e.button===0?'drag':'dragAim',x:e.clientX,y:e.clientY,moved:0,fired:!!input.freeLook}
  pointer.set(id,m)
  try{canvas.setPointerCapture(id)}catch{}
  if(e.button===2)return
  if(!input.aim)capture()
  else{fire();m.fired=true}
  setTimeout(()=>{
   if(pointer.get(id)===m&&canFireDrag(m)){
    fire();m.fired=true
   }
  },145)
 })
 // Pointer events only report the first button. Keep chorded ADS + fire.
 doc.addEventListener('mousedown',e=>{
  if(!available(e)||e.sourceCapabilities?.firesTouchEvents||e.target.closest?.('button')||inTransition())return
  if(e.button===2)aim()
  if(e.button===0&&(locked()||input.aim)){
   fire()
   for(const m of pointer.values())if(dragging(m))m.fired=true
  }
 })
 doc.addEventListener('mouseup',e=>{
  if(e.sourceCapabilities?.firesTouchEvents)return
  if(e.button===0)input.fire=false
  if(e.button===2)input.aim=mouseAim=false
 })
 function active(){return playing()&&lockChanged()}
 doc.addEventListener('mousemove',e=>{
  if(!e.sourceCapabilities?.firesTouchEvents&&active())game.mouseLook(e)
 })
 doc.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&active()){
   game.pointerEvidence(e)
   return
  }
  const m=pointer.get(e.pointerId)
  if(!m||!playing())return
  if(m.type==='stick'){steer(e);return}
  if(dragging(m)){
   if(locked()||doc.pointerLockElement||!(e.buttons&3)){cancel(e);return}
   if(!(e.buttons&2))input.aim=mouseAim=false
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
  if(e.button===2)input.aim=mouseAim=false
  if(m?.type==='fire')input.fire=false
  pointer.delete(e.pointerId)
 }
 function cancel(e){
  const m=pointer.get(e.pointerId)
  if(!m&&e.type==='lostpointercapture')return
  if(dragging(m)||e.pointerType==='mouse')input.fire=input.tap=input.aim=input.heavy=mouseAim=false
  if(m?.type==='fire')input.tap=false
  if(dragging(m)||m?.type==='look'||e.pointerType==='mouse')game.clearLook()
  endPointer(e)
 }
 doc.addEventListener('pointerup',endPointer)
 doc.addEventListener('pointercancel',cancel)
 doc.addEventListener('lostpointercapture',cancel)
 return {reset,lockChanged,checkLock,setFreeLook,aiming:()=>mouseAim}
}
