import spectorLib from 'spectorjs'
let inspector
export function capture(canvas) {
 inspector??=new spectorLib.Spector()
 return new Promise((resolve,reject)=>{
  let done=false
  const complete=(err,data)=>{
   if(done)return
   done=true; clearTimeout(timeout)
   inspector.onCapture.remove(onCapture)
   inspector.onError.remove(onError)
   if(err){reject(err);return}
   try{
    const ui=inspector.getResultUI()
    ui.addCapture(data);ui.display()
    resolve()
   }catch(e){reject(e)}
  }
  const onCapture=inspector.onCapture.add(data=>complete(null,data))
  const onError=inspector.onError.add(e=>complete(e))
  const timeout=setTimeout(()=>complete(Error('Resume the game before capturing a frame')),20000)
  try{inspector.captureContext(canvas.getContext('webgl2'),0,true)}catch(e){complete(e)}
 })
}
