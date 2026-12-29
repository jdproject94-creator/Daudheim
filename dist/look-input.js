// One frame's locked mouse reports. A fast report by itself is ambiguous.
// Only correct a lone discontinuity between two very small, tightly spaced
// reports already received this frame. Never wait for another sample.
const quiet=6,spike=512,interval=2
function reports(){
 let x,y,count,moving,lastX,lastY,lastSize,lastTime,before,beforeTime,corruptX,corruptY,motion
 function clear(){
  x=y=count=moving=lastSize=lastX=lastY=corruptX=corruptY=0
  before=Infinity;lastTime=beforeTime=-Infinity;motion=false
 }
 clear()
 function push(dx,dy,time){
  x+=dx;y+=dy;count++
  const size=Math.max(Math.abs(dx),Math.abs(dy))
  if(size)motion=true
  if(size>quiet)moving++
  if(lastSize>=spike&&before<=quiet&&size<=quiet&&
     lastTime>beforeTime&&lastTime-beforeTime<=interval&&time>lastTime&&time-lastTime<=interval){
   corruptX=lastX;corruptY=lastY
  }
  before=lastSize;lastSize=size;beforeTime=lastTime;lastX=dx;lastY=dy;lastTime=time
 }
 return {clear,push,get x(){return x},get y(){return y},get count(){return count},get motion(){return motion},
  get spikeX(){return moving===1?corruptX:0},get spikeY(){return moving===1?corruptY:0}}
}

export function canLook(p){
 return p&&!p.fall&&!p.opening&&!p.scene&&!p.skin&&!p.swap&&p.hp>0
}
export function frameLook(trace){
 const mouse=reports(),pointer=reports(),samples=reports()
 let otherX=0,otherY=0,invalid=0
 function clear(){
  mouse.clear();pointer.clear();samples.clear();otherX=otherY=invalid=0
 }
 function reset(){clear();trace?.reset()}
 function add(dx,dy){
  if(!Number.isFinite(dx)||!Number.isFinite(dy)){invalid++;return}
  otherX+=dx;otherY+=dy
 }
 function locked(e){
  if(!Number.isFinite(e.movementX)||!Number.isFinite(e.movementY)){invalid++;return}
  mouse.push(e.movementX,e.movementY,e.timeStamp)
 }
 // A browser can send both event families or zeroes in one while locked.
 // Keep packet totals separate, even on a reversal that sums to zero.
 function evidence(e){
  const valid=Number.isFinite(e.movementX)&&Number.isFinite(e.movementY)
  if(valid)pointer.push(e.movementX,e.movementY,e.timeStamp)
  const list=e.getCoalescedEvents?.()
  if(list?.length){
   for(const s of list)if(Number.isFinite(s.movementX)&&Number.isFinite(s.movementY))samples.push(s.movementX,s.movementY,s.timeStamp)
  }else if(valid)samples.push(e.movementX,e.movementY,e.timeStamp)
 }
 function apply(p,scale,orbit=null){
  if(!canLook(p)){reset();return}
  const source=!mouse.motion&&pointer.motion?pointer:mouse
  const fine=source.count>0&&samples.count>source.count&&samples.x===source.x&&samples.y===source.y
  const data=fine?samples:source
  const dx=source.x-data.spikeX+otherX,dy=source.y-data.spikeY+otherY
  trace?.begin(p,orbit?0:dx,orbit?0:dy,scale,data.count,invalid,data.spikeX,data.spikeY)
  if(orbit){
   const yaw=orbit.yaw-dx*scale
   orbit.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))
   orbit.pitch=Math.min(1.43,Math.max(-1.43,p.pitch+orbit.pitch-dy*scale))-p.pitch
  }else if(dx||dy){
   p.yaw-=dx*scale
   p.pitch=Math.min(1.43,Math.max(-1.43,p.pitch-dy*scale))
  }
  clear()
 }
 return {add,locked,evidence,apply,reset}
}
