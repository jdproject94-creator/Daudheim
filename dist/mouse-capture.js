// Called from a user gesture, sometimes before gameplay has loaded.
export function mouseCapture(canvas,allowed,doc=document){
 let serial=0,kind='free',busy=false,releasing=false,resume=false
 function cancel(){serial++;kind='free';busy=resume=false}
 // Closing the tablet can race the browser's notification of the exit
 // we requested on opening it. Wait for that exit before locking again.
 function release(){
  cancel()
  if(!releasing&&doc.pointerLockElement===canvas&&doc.exitPointerLock){
   releasing=true
   doc.exitPointerLock()
  }
 }
 function changed(){
  if(doc.pointerLockElement===canvas){busy=false;return false}
  const expected=releasing,retry=resume
  releasing=false
  cancel()
  if(retry)capture()
  return expected
 }
 function capture(){
  if(busy||!allowed()||!canvas.requestPointerLock)return
  if(releasing){resume=true;return}
  if(doc.pointerLockElement)return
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
 return {capture,changed,cancel,release,pending:()=>busy||resume,source:()=>doc.pointerLockElement===canvas?kind:'free'}
}
