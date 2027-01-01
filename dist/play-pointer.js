// Install once on first deployment. Locked movement uses relative reports.
// A drag instead uses absolute coordinates for the lifetime of its buttons.
export function playPointer({canvas,stick,joystick,game,input,player,playing,locked,capture,pending,sound,orbitKey=()=>false,orbitMouse=()=>true,doc=document}){
 const pointer=new Map()
 const dragging=m=>m?.type==='drag'||m?.type==='dragAim'
 let orbitId=null,orbitX=null
 function beginOrbit(){
  if(!playing()||!game.iso?.active)return
  input.fire=input.tap=input.aim=input.heavy=mouseAim=false
  game.iso.setOrbiting?.(true)
 }
 function endOrbit(){
  orbitId=null;orbitX=null;game.iso?.setOrbiting?.(false)
 }
 let owns=doc.pointerLockElement===canvas,mouseAim=false
 // One browser lock can serve both field projections. In the overhead
 // view relative reports move a bounded, viewport-space cursor instead of
 // rotating the eye. Native cursor/absolute input remains the fallback.
 let ux=.5,uy=.5,virtualReady=false
 const clamp01=x=>Math.max(0,Math.min(1,x))
 function rect(){return canvas.getBoundingClientRect?.()}
 function absolute(e){
  const r=rect()
  if(r?.width>0&&r?.height>0){ux=clamp01((e.clientX-r.left)/r.width);uy=clamp01((e.clientY-r.top)/r.height)}
  game.iso?.pointer(e)
 }
 function virtual(dx=0,dy=0){
  const r=rect()
  if(!r?.width||!r?.height)return
  ux=clamp01(ux+(Number.isFinite(dx)?dx:0)/r.width)
  uy=clamp01(uy+(Number.isFinite(dy)?dy:0)/r.height)
  game.iso?.pointer({target:canvas,clientX:r.left+ux*r.width,clientY:r.top+uy*r.height})
  virtualReady=true
 }
 function syncCursor(force=false){
  if(doc.pointerLockElement!==canvas){virtualReady=false;return}
  if((force||game.iso?.active)&&(!virtualReady||force))virtual()
  if(!force&&!game.iso?.active)virtualReady=false
 }
 function reset(preserveAim=false){
  pointer.clear();game.clearLook();endOrbit();game.iso?.cancelOrbit?.()
  if(!preserveAim)mouseAim=false
  virtualReady=false
  joystick.x=joystick.y=0;stick.firstChild.style.transform=''
 }
 // The DOM owner can change before the event is dispatched. Accept the first
 // locked report immediately, and never flush it again on notification.
 function lockChanged(){
  const now=doc.pointerLockElement===canvas
  if(owns===now){if(playing())syncCursor();return owns}
  owns=now;virtualReady=false
  game.clearLook();endOrbit();game.iso?.cancelOrbit?.()
  for(const [id,m] of pointer)if(dragging(m))pointer.delete(id)
  input.aim=input.fire=input.tap=input.heavy=mouseAim=false
  return owns
 }
 function inTransition(){return locked()!==lockChanged()||doc.pointerLockElement&&!owns}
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
  if(!p.tool&&p.gun==='knife'&&p.gear?.knife!=='zweihander')input.heavy=true
  else input.aim=mouseAim=true
 }
 function fire(){
  input.fire=input.tap=true
 }
 doc.addEventListener('pointerdown',e=>{
  if(!available(e))return
  const b=e.target.closest?.('button'),id=e.pointerId
  if(b?.dataset.do==='ads'&&player().gun==='knife'&&player().gear?.knife==='zweihander'&&!player().tool){
   pointer.set(id,{type:'block'});aim()
   b.setPointerCapture?.(id)
   return
  }
  if(b&&b.dataset.do!=='attack')return
  if(game.iso?.active&&e.button===1&&orbitMouse()){
   e.preventDefault?.();orbitId=id;orbitX=e.clientX;beginOrbit()
   try{canvas.setPointerCapture(id)}catch{}
   return
  }
  if(game.iso?.active&&(orbitId!==null||orbitKey()))return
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
  if(game.iso?.active){if(owns)syncCursor();else absolute(e)}
  if(locked()||game.iso?.active){
   if(e.button===0)fire()
   return
  }
  if(doc.pointerLockElement)return
  const m={type:e.button===0?'drag':'dragAim',x:e.clientX,y:e.clientY,moved:0,fired:false}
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
  if(game.iso?.active&&e.button===1&&orbitMouse()){
   e.preventDefault?.()
   if(orbitId===null){orbitId=-1;orbitX=e.clientX;beginOrbit()}
   return
  }
  if(game.iso?.active&&(orbitId!==null||orbitKey())){e.preventDefault?.();return}
  if(e.button===2)aim()
  if(e.button===0&&(locked()||input.aim)){
   fire()
   for(const m of pointer.values())if(dragging(m))m.fired=true
  }
 })
 doc.addEventListener('mouseup',e=>{
  if(e.sourceCapabilities?.firesTouchEvents)return
  if(e.button===1&&orbitId!==null)endOrbit()
  if(e.button===0)input.fire=false
  if(e.button===2)input.aim=mouseAim=false
 })
 function active(){return playing()&&lockChanged()}
 doc.addEventListener('mousemove',e=>{
  if(e.sourceCapabilities?.firesTouchEvents||!active())return
  if(!game.iso?.active){game.mouseLook(e);return}
  if(orbitId!==null&&!(e.buttons&4))endOrbit()
  if(orbitId!==null||orbitKey()){
   beginOrbit()
   game.iso.orbit?.((Number.isFinite(e.movementX)?e.movementX:0)*.006)
   return
  }
  if(game.iso.orbiting)endOrbit()
  virtual(e.movementX,e.movementY)
 })
 doc.addEventListener('pointermove',e=>{
  if(game.iso?.active&&playing()&&e.pointerType==='mouse'){
   // Locked relative movement is handled by mousemove, never twice.
   if(doc.pointerLockElement===canvas)return
   if(orbitId!==null&&!(e.buttons&4))endOrbit()
   if(orbitId!==null||orbitKey()){
    beginOrbit()
    if(orbitX!==null)game.iso.orbit?.((e.clientX-orbitX)*.006)
    orbitX=e.clientX;return
   }
   if(game.iso.orbiting)endOrbit()
   absolute(e);return
  }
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
  if(orbitId===e.pointerId||orbitId===-1&&e.pointerType==='mouse')endOrbit()
  const m=pointer.get(e.pointerId)
  if(m?.type==='stick'){joystick.x=joystick.y=0;stick.firstChild.style.transform=''}
  if(m?.type==='drag'&&e.type==='pointerup'&&canFireDrag(m))input.tap=true
  if(e.button===0&&(e.pointerType!=='touch'||m?.type==='fire'))input.fire=false
  if(e.button===2)input.aim=mouseAim=false
  if(m?.type==='fire')input.fire=false
  if(m?.type==='block')input.aim=mouseAim=false
  pointer.delete(e.pointerId)
 }
 function cancel(e){
  const m=pointer.get(e.pointerId)
  if(!m&&e.type==='lostpointercapture'&&orbitId!==e.pointerId)return
  if(dragging(m)||e.pointerType==='mouse')input.fire=input.tap=input.aim=input.heavy=mouseAim=false
  if(m?.type==='fire')input.tap=false
  if(dragging(m)||m?.type==='look'||e.pointerType==='mouse')game.clearLook()
  endPointer(e)
 }
 canvas.addEventListener?.('pointerleave',()=>{if(doc.pointerLockElement!==canvas)game.iso?.cursorLeave?.()})
 doc.addEventListener('pointerup',endPointer)
 doc.addEventListener('pointercancel',cancel)
 doc.addEventListener('lostpointercapture',cancel)
 doc.addEventListener('auxclick',e=>{if(e.button===1&&playing()&&game.iso?.active&&orbitMouse())e.preventDefault?.()})
 return {reset,lockChanged,beginOrbit,endOrbit,syncCursor,aiming:()=>mouseAim}
}
