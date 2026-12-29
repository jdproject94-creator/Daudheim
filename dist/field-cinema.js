// The normal game never imports either Theatre entry. An authoring build on
// loopback can freeze the opening and drive all poses from one Studio cursor.
export function localStudio(location){
 return !!location&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&
  new URLSearchParams(location.search).get('studio')==='1'
}
export const studioMode=localStudio(globalThis.location)
const inactive={editing:()=>false,cursor:()=>0,view(){}}
export function fieldCinema({cam}){
 if(!studioMode)return inactive
 let pending=false,active=true,editor,timeline
 function panel(){
  const row=document.createElement('div')
  row.dataset.instrument='camera'
  row.addEventListener('click',event=>event.stopPropagation())
  row.style.cssText='position:fixed;top:54px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;gap:8px;align-items:center;background:#181c1ef5;color:#edebdf;font:14px system-ui;padding:7px 10px;border:1px solid #51575b;pointer-events:auto'
  const label=document.createElement('span')
  label.textContent='Opening camera editor…'
  row.append(label)
  const add=(text,click)=>{
   const b=document.createElement('button')
   b.type='button';b.textContent=text
   b.style.cssText='font:inherit;color:inherit;padding:5px 10px;background:#343b3e;border:1px solid #778084;cursor:pointer'
   b.onclick=click;row.append(b)
   return b
  }
  const save=add('Export JSON',()=>{
   const data=JSON.stringify(editor.export(timeline.project.address.projectId),null,2)
   const link=document.createElement('a')
   const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
   link.href=url;link.download='Daudheim-Homecoming.json';link.click()
   setTimeout(()=>URL.revokeObjectURL(url),1000)
  })
  save.disabled=true
  const skip=document.getElementById('skip')
  function resume(){
   active=false;timeline?.sequence.pause();editor?.hide();row.remove()
   skip?.removeEventListener('click',resume)
  }
  skip?.addEventListener('click',resume)
  add('Resume game',resume)
  document.body.append(row)
  return {label,save}
 }
 async function load(){
  const {label,save}=panel()
  try {
   // The editor entry only exists after a local Studio build.
   const studio=await import('./lib/studio.js')
   if(!active)return
   editor=studio.initialize()
   const camera=studio.createTimeline(cam)
   await camera.project.ready
   if(!active){editor.hide();return}
   timeline=camera
   editor.show(camera.lens)
   label.textContent='The Eighth Horn  /  Camera'
   save.disabled=false
  }catch(e){
   label.textContent='Studio unavailable. Run npm run studio locally.'
   editor?.hide()
   console.warn('Homecoming editor',e)
  }
 }
 return {
  editing(){if(active&&!pending){pending=true;void load()}return active},
  cursor(){return timeline?.position()??0},
  view(){if(active&&timeline)timeline.apply()}
 }
}
