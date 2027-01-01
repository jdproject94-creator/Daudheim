import {freightSigns} from './dispatch-signs.js'
import {freightLighting} from './dispatch-light.js'
import * as T from './lib/three.module.min.js'
import {dispatchDoors} from './dispatch-doors.js'
import {dispatchFit} from './dispatch-fit.js'
import {rng} from './sector.js'

// Local origin at public threshold. Negative X runs from dispatch to receiving.
export function dispatchHall(k){
 const {room,box,local,V,flat,beam,wall,rect,face,surface,pipe,wood,metal,plaster,tin,lit,glass,shade,spill,halo,canvas,lights,world}=k
 const light=freightLighting(room)
 if(k.freightAtlas)light.coat(k.freightAtlas)
 const doors=dispatchDoors({...k,light}),X=room.doorX,Z=room.z,H=Math.PI/2,sides=[-1,1],rand=rng(5042)
 const oak=0xa17a58,tar=0x563f31,post=0x856247,iron=0x565453
 const boards=canvas(1024,1024,g=>{
  freightSigns(g)
  // Keep the original wear pass on the same random stream as the hall.
  for(let j=0;j<16000;j++){g.fillStyle=j%3?'#24160c16':'#ffe4ae20';g.fillRect(rand()*1024,rand()*1024,1+rand()*9,rand()*5)}
 },false)
 const ink=new T.MeshLambertMaterial({map:boards,vertexColors:true,side:T.DoubleSide})
 function sign(x,y,z,w,h,v,n){
  box(x,y,z,w+.14,h+.13,.092,tar,wood)
  rect(V(x,y,z+.05),V(w,0,0),V(0,h,0),0xffffff,ink,0,1-v-n,1,n)
 }
 function glow(x,y,z,r){
  halo(x,y,z,1.11,0xffc881,.21)
  const p=world(x,y,z)
  const inside=Math.abs(p.x-room.x)<13&&Math.abs(p.z-room.z)<5
  light.add(p,inside?'inside':r===4.2?'bay':'wall')
  if(inside)lights.push({...p,private:true,power:1.1,radius:r*.75,color:0xffc489})
  if(inside)flat(x,.052,z,r,r,0x8c562c,spill)
 }
 function cage(x,y,z){
  box(x,y,z,.22,.42,.19,0xedc78d,lit)
  for(const s of sides){
   box(x,y+.22*s,z,.29,.06,.26,iron,metal)
   box(x+.099*s,y,z+.1,.023,.44,.025,tar)
  }
  glow(x,y,z+.12,3.5)
 }
 // Window assemblies are recessed between independent sill and header rails.
 function bay(x,w,window,office=false,pocket=false){
  const base=window?1.13:3.73
  wall(x,0,0,w,3.75,.21)
  box(x,base/2,0,w,base,.18,0x8b7662,wood)
  if(window)box(x,3.22,0,w,1.05,.18,0x756052,wood)
  const count=Math.ceil(w/.24)
  for(let i=0;i<count;i++){
   const u=x-w/2+(i+.5)*w/count
   const col=[0x847265,0x96816c,0x716358,0x887460][Math.floor(rand()*4)]
   box(u,(base+.68)/2,.104,w/count-.009,base-.68,.048,col,wood)
   if(window)box(u,3.2,.104,w/count-.009,1,.048,col,wood)
  }
  for(let j=0;j<3;j++){
   const n=Math.max(1,Math.round(w/(j===1?.64:.53)))
   for(let i=0;i<n;i++)box(x-w/2+(i+.5)*w/n,.105+j*.226,(pocket ? .045 : .115)+rand()*(pocket ? .015 : .025),w/n-.013,.217,.18,[0x989389,0x80796e,0x777774,0xaba18f][Math.floor(rand()*4)],plaster)
  }
  box(x,.72,pocket ? .086 : .134,w,.092,pocket ? .124 : .205,tar,wood)
  box(x,base/2,-.101,w,base,.036,office?0xdfc79d:0xbdac94,plaster)
  for(let i=0;i<4;i++)box(x,.14+i*.216,-.146,w,.21,.05,oak,wood)
  if(!window)return
  box(x,1.905,0,w,1.58,.049,0x809496,glass)
  for(const side of sides){
   for(const s of sides){
    box(x+s*w*.48,1.92,side*.115,.095,1.83,pocket ? .066 : .135,post,wood)
    box(x,1.92+s*.806,side*(pocket ? .102 : .128),w+.13,.108,pocket ? .092 : .2,post,wood)
   }
   box(x,1.91,side*.057,.042,1.57,.044,tar)
   for(let i of sides)box(x,1.91+i*.265,side*.058,w,.045,.045,tar)
  }
 }
 // Posts project 294 mm. Leave 44.5 mm behind the 103 mm leaves.
 const receivingTrack=.39,endTrack=.21
 function portal(width,h,track=endTrack){
  const w=width+.08
  wall(0,h,0,w,3.76-h,.2)
  box(0,(h+3.72)/2,0,w,3.72-h,.23,oak,wood)
  for(const s of sides)box(s*(w/2+.073),h/2,0,.18,h,.31,post,wood)
  box(0,h+.098,0,w+.58,.195,.39,post,wood)
  // A four-sided rebate almost touches the inner face of the moving leaf.
  // The sill finishes level with the floor. No raised collision across it.
  const lip=.048,back=-.108,front=track-.0515-.002,depth=front-back
  const mid=(front+back)/2,seal=0x302620
  for(const a of sides){
   const u=a*(width/2-lip+.05)
   box(u,h/2,mid,.1,h,depth,seal)
   wall(u,0,mid,.1,h,depth)
  }
  box(0,h-lip/2,mid,width-2*lip,lip,depth,seal)
  box(0,.019,mid,width-2*lip,.038,depth,iron)
  box(0,h+.18,track,w*2.05,.085,.108,iron,metal)
 }
 function end(front){
  const width=front?2.04:3.24
  portal(width,front?2.53:2.99)
  for(const s of sides){
   const l=width/2+.04
   bay(s*(l+2.61)/2,2.61-l,false,false,true)
   bay(s*3.23,1.24,true,false,!front)
   bay(s*4.425,1.15,false)
   // Suspend the existing lantern just forward of the sliding pocket.
   const lampX=s*(l+.39),lampZ=.412
   const railY=(front?2.53:2.99)+.18
   box(lampX,(2.54+railY)/2,lampZ,.048,railY-2.54,.048,iron)
   box(lampX,railY,.333,.055,.05,.21,iron)
   cage(lampX,2.29,lampZ)
  }
  for(let i=-22;i<=22;i++){
   const h=3.57-Math.abs(i)*.147
   box(i*.226,3.7+h/2,0,.219,h,.16,i%3?0x826e57:0x655343,wood)
  }
  for(const s of sides){
   beam(V(4.75*s,3.7,.18),V(1.66*s,5.96,.18),.204,.19,post,wood)
   box(4.82*s,1.88,.14,.25,3.76,.28,tar,wood)
  }
  box(0,3.71,.164,10.63,.27,.29,post,wood)
  box(0,5.27,.129,.21,3.25,.22,post,wood)
  if(front){sign(0,4.44,.34,5.15,1.11,0,.25);sign(0,3.15,.23,2.35,.38,.75,.125)}
 }
 function roofY(z){return 7.45-.666*Math.abs(z)+.23*Math.max(0,Math.abs(z)-4.6)**2}
 function truss(x){
  box(x,3.64,0,.23,.28,10.6,post,wood)
  box(x,5.33,0,.19,3.25,.19,post,wood)
  for(const s of sides){
   box(x,1.86,s*4.81,.30,3.72,.32,post,wood)
   // Keep the dispatch noticeboard clear of the knee brace.
   const short=s===1&&Math.abs(x+26/6)<.01
   beam(V(x,short?3.14:2.36,s*4.72),V(x,3.59,s*(short?4.29:3.34)),.19,.19,oak,wood)
   beam(V(x,3.69,s*3.84),V(x,5.94,s*1.69),.16,.17,post,wood)
   beam(V(x,7.19,0),V(x,3.77,s*5.15),.257,.21,post,wood)
   box(x,3.59,s*4.74,.33,.53,.35,iron,metal)
  }
 }
 local(X,Z,0,()=>{
  flat(-13,.014,0,27.8,11.7,0x100e0d,shade)
  flat(-13,.031,0,26,10,0x342821)
  for(let i=0;i<48;i++){
   let u=0
   while(u<25.99){
    const len=Math.min(26-u,u===0?2+rand()*4:5+rand()*1.6)
    flat(-u-len/2,.04,-5+(i+.5)*10/48,len-.008,.202,[0xcbaa82,0xc69c6c,0xb68e65,0xb39774][i%4],wood)
    u+=len
   }
  }
  // Flush sills and continuous yard, no raised step or separate tread.
  for(const [x,yaw] of [[0,H],[-26,-H]])local(x,0,yaw,()=>end(x===0))
  for(const s of sides)local(-13,s*5,s>0?0:Math.PI,()=>{
   for(let i=0;i<6;i++){
    const u=(i-2.5)*26/6
    if(i===2&&s===1){
     local(u,0,0,()=>{portal(3.22,3.02,receivingTrack);for(const a of sides)bay(a*1.908,26/12-1.65,false);sign(0,3.41,.28,3.31,.354,.875,.125)})
    }else if(i===4||i===1||i===3&&s<0){
     bay(u,1.4,true)
     for(const a of sides)bay(u+a*1.433,26/12-.7,false)
    }else bay(u,26/6,false,s>0&&i===5)
   }
   for(let i=0;i<=6;i++)box(-13+i*26/6,1.86,.146,.246,3.72,.296,tar,wood)
   for(let j of [-6.5,1.96,10.62])cage(j,2.59,.28)
  })
  for(let i=0;i<=6;i++)truss(-i*26/6)
  wall(-13,3.55,0,26,.29,10)
  for(const s of sides){
   const runs=[0,1.56,3.12,4.63,5.28,5.95]
   for(let j=1;j<runs.length;j++){
    const a=runs[j-1],b=runs[j],A=roofY(a),B=roofY(b)
    for(let i=0;i<18;i++){
     const x=-26.77+i*1.53
     const patch=rand()<.14
     const lift=patch?.025:0
     surface([V(x,A+lift,s*a),V(x+1.53,A+lift,s*a),V(x+1.53,B+lift,s*b),V(x,B+lift,s*b)],patch?0xfffee8:[0xc3c5c3,0xcccabe,0xb7bbb8,0x9da09a][Math.floor(rand()*4)],tin,0,rand(),.7,.58)
     if(patch)surface([V(x,A-.012,s*a),V(x+1.53,A-.012,s*a),V(x+1.53,B-.012,s*b),V(x,B-.012,s*b)],0x9c978f,tin)
    }
    box(-13,B-.112,s*b,27.5,.174,.166,tar,wood)
    for(const x of [-26.78,.78])beam(V(x,A+.09,s*a),V(x,B+.09,s*b),.314,.23,oak,wood)
   }
   for(let i=0;i<=12;i++){
    const x=-26+i*26/12
    beam(V(x,4.21,s*4.47),V(x,3.8,s*5.97),.134,.17,post,wood)
   }
  }
  box(-13,7.47,0,26.1,.32,.37,post,wood)
  for(const a of [0,-26])beam(V(a,7.47,0),V(a+(a?-.99:.99),7.73,0),.31,.37,oak,wood)
  // South receiving apron. The clear bay aligns with the rail doors.
  flat(-11,.02,7.52,11.4,5.1,0x211611,shade)
  for(const x of [-17.15,-13.18,-9,-6]){
   box(x,1.53,9.3,.24,3.06,.24,post,wood);wall(x,0,9.3,.26,3.15,.26)
   box(x,.22,9.3,.39,.44,.39,0x8b8375,plaster)
   beam(V(x,2.06,9.3),V(x,3.43,7.89),.18,.17,oak,wood)
   for(const s of sides)beam(V(x,2.22,9.3),V(x+s*.72,2.99,9.3),.14,.15,post,wood)
   beam(V(x,3.69,5),V(x,2.98,9.9),.21,.22,post,wood)
  }
  for(let i=0;i<7;i++)rect(V(-16.54+i*1.72,3.47,7.45),V(1.72,0,0),V(0,.73,-4.94),i%3?0xb8ab96:0x928676,tin,0,0,.8,1.5)
  box(-11.38,3.018,9.41,12.15,.24,.22,post,wood)
  wall(-11,3,7.38,10.7,.21,4.6)
  for(const u of [-15.17,-9.45]){
   pipe(V(u,3.09,8.68),V(u,3.31,8.68),.21,iron,metal,8,.045)
   pipe(V(u,3.03,8.68),V(u,3.09,8.68),.146,0xeac591,lit)
   glow(u,3.06,8.68,4.2)
  }
  dispatchFit(k,sign,glow)
 })
 doors.add('Dispatch',X+endTrack,Z,H,2.04,2.53,false)
 doors.add('Receiving',X-13-26/12,Z+5+receivingTrack,0,3.22,3.02,true)
 doors.add('West doors',X-26-endTrack,Z,-H,3.24,2.99,false)
 doors.yard=light.bake(k.walls.slice(k.start))
 return doors
}
