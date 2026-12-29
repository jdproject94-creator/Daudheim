// Called from a user gesture, sometimes before gameplay has loaded.
export function mouseCapture(canvas,allowed,doc=document){
 let serial=0,kind='free',busy=false
 function cancel(){serial++;kind='free';busy=false}
 function changed(){
  if(doc.pointerLockElement!==canvas)cancel()
  else busy=false
 }
 function capture(){
  if(busy||!allowed()||doc.pointerLockElement||!canvas.requestPointerLock)return
  const ticket=++serial
  function request(raw){
   busy=true
   kind=raw?'raw':'standard'
   function fail(err){
    if(serial!==ticket||doc.pointerLockElement)return
    if(raw&&allowed()&&(err?.name==='NotSupportedError'||err?.name==='TypeError'))request(false)
    else cancel()
   }
   try{
    const result=raw?canvas.requestPointerLock({unadjustedMovement:true}):canvas.requestPointerLock()
    if(result?.catch)result.catch(fail)
    else kind='legacy'
   }catch(err){fail(err)}
  }
  request(true)
 }
 // The promise is authoritative when available. Its error event can arrive
 // after a successful retry has already started.
 doc.addEventListener('pointerlockerror',()=>{if(kind==='legacy'&&!doc.pointerLockElement)cancel()})
 return {capture,changed,cancel,pending:()=>busy,source:()=>doc.pointerLockElement===canvas?kind:'free'}
}
