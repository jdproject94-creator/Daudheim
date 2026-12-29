// Only imported with ?benchmark=1. Measure gameplay presentation intervals,
// including simulation, GPU work and browser frame pacing. Never touch saves.
import {useOriginalBatch} from './field-culling.js'

const sequence=[false,true,true,false]
export function frameTest(switchPath,write){
 let phase=-1,start,first,frames,samples
 function stop(message){
  phase=-1
  switchPath(true)
  write(message+'\nF8  Run again')
 }
 function begin(now){
  start=now
  first=null
  frames=0
  switchPath(sequence[phase])
  write('FRAME TEST   '+(phase+1)+' / 4    '+(sequence[phase]?'After':'Before')+'\nHold the view steady    F8  Cancel')
 }
 return {
  get running(){return phase>=0},
  cancel(){if(phase>=0)stop('Test cancelled')},
  start(now){
   samples=[{frames:0,ms:0},{frames:0,ms:0}]
   phase=0
   begin(now)
  },
  frame(now,size){
   if(phase<0||now<start+750)return
   if(first===null){first=now;return}
   frames++
   const ms=now-first
   if(ms<2500)return
   const s=samples[Number(sequence[phase])]
   s.frames+=frames;s.ms+=ms
   if(++phase<sequence.length){begin(now);return}
   const [a,b]=samples.map(s=>1000*s.frames/s.ms)
   const delta=100*(b/a-1)
   stop('FRAME TEST   '+size+'\nBefore  '+a.toFixed(2)+' FPS\nAfter   '+b.toFixed(2)+' FPS    '+(delta>0?'+':'')+delta.toFixed(1)+'%')
  }
 }
}

export function renderingPaths(scene){
 const batches=[],lamps=[]
 scene.traverse(o=>{
  if(o.name==='Reed beds'||o.name.startsWith('Dornwald • town '))batches.push(o)
  if(o.isSprite&&o.parent?.name==='The Tor • Oberdorf'&&o.material.opacity!==1)
   lamps.push([o,o.material,o.material.clone()])
 })
 return fast=>{
  for(const mesh of batches)useOriginalBatch(mesh,!fast)
  for(const [lamp,shared,individual] of lamps)lamp.material=fast?shared:individual
 }
}

export function installFrameTest(){
 const panel=document.createElement('div')
 panel.style.cssText='position:fixed;z-index:4051;pointer-events:none;right:14px;bottom:14px;padding:9px 12px;border-left:2px solid #ac8952;background:#12130ff0;color:#e1d7bf;font:13px/1.55 monospace;white-space:pre'
 document.body.append(panel)
 let canvas,size,switchPath
 const write=text=>{panel.textContent=text}
 const test=frameTest(fast=>{
  switchPath(fast)
 },write)
 function dimensions(){return canvas.width+' × '+canvas.height}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)test.cancel()})
 window.addEventListener('resize',test.cancel)
 return {
  get running(){return test.running},
  attach(scene,target){
   canvas=target
   switchPath=renderingPaths(scene)
   write('F8  Compare FPS here    13 seconds')
  },
  toggle(now,ready){
   if(test.running){test.cancel();return}
   if(!ready||!canvas){write('F8  Test during normal play in Daudheim');return}
   size=dimensions()
   test.start(now)
  },
  present(now,playing){
   panel.hidden=!playing
   if(!test.running)return
   if(!playing||document.hidden||size!==dimensions()){test.cancel();return}
   test.frame(now,size)
  }
 }
}
