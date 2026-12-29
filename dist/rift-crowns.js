// Landmarks of the six mineral provinces. Generate in the fault batch so
// every shard shares the same lighting, viewer controls and fog as its bed.
import {ground} from './terrain.js'
import {rng} from './sector.js'
import {Vector3} from './lib/three.module.min.js'
const {cos,sin,PI,max}=Math,T=2*PI
export function crest(site,index,pos,ore,walls){
 const dice=rng(48571+index*751),y=ground(site.x,site.z)
 const v=(x,h,z)=>new Vector3(site.x+x,h+y,site.z+z)
 const pol=(angle,r,h)=>v(cos(angle)*r,h,sin(angle)*r)
 const pole=new Vector3(0,1,0),side=new Vector3(1,0,0)
 function tri(a,b,c,k,phase){
  pos.push(...a.toArray(),...b.toArray(),...c.toArray())
  const shine=index+.22+.77*dice()
  for(let i=0;i<3;i++)ore.push(k,shine,phase)
 }
 function bar(a,b,w,h,n=5,phase=0,lit=0){
  const line=b.clone().sub(a).normalize()
  const l=line.clone().cross(Math.abs(line.y)>.94?side:pole).normalize()
  const t=l.clone().cross(line)
  const point=(p,f,r)=>p.clone().addScaledVector(l,cos(f)*r).addScaledVector(t,sin(f)*r)
  const twist=.44*dice(),s=lit?-lit:.61+dice()*.35
  let p=point(a,twist,w),q=point(b,0,h)
  for(let i=1;i<=n;i++){
   const u=point(a,T*i/n+twist,w),d=point(b,T*i/n,h)
   const light=s>0?s*(.49+.83*dice()):s
   if(w>0){tri(p,u,q,light,phase);tri(p,u,a,light,phase)}
   if(h>0){tri(u,d,q,light,phase);tri(q,d,b,light,phase)}
   p=u;q=d
  }
 }
 function shard(p,w,h,phase,lit=0){
  const a=p.clone().add(new Vector3(.29*w,-h*.77,-w*.3))
  const b=p.clone().add(new Vector3(-.55*w,h*.53,.37*w))
  bar(a,p,0,w,5,phase,lit);bar(p,b,w,0,5,phase,lit)
 }
 function rootWall(r,h){
  walls.push({x:site.x,z:site.z,w:r*2,d:r*2,y:-1,h:h+1})
 }
 if(index===0){
  // Niflheim. A pair of fangs bend into a crown of blue rime.
  for(let j=0;j<2;j++){
   const angle=j*PI+.37
   for(let k=0;k<7;k++){
    const a=angle+(k-3)*.26,r=11+3*dice(),h=11+15*sin(.32+k*.43)
    const base=pol(a,r,-1)
    base.y=ground(base.x,base.z)-1.2
    const elbow=pol(a,r*.84,h*.56),tip=pol(a,5+2*dice(),h)
    bar(base,elbow,1.3,1.57);bar(elbow,tip,1.68,0)
    bar(elbow,pol(a,3.8,h*.93),.52,0,4,0,.65)
    walls.push({x:base.x,z:base.z,y:-.45,w:2.3,d:2.3,h:h*.54})
    for(let i=0;i<4;i++)shard(pol(a+.4*dice(),5+2*dice(),h*.67+3*dice()),.21,2+dice(),1+T*dice(),.29)
   }
  }
  shard(v(0,16,0),2.12,8,.95,.61)
 }else if(index===1){
  // Bifrost. A broken bridge suspends three parallel bands of glass.
  const point=(a,channel)=>v(21*cos(a),10+15*sin(a),channel+3*cos(a))
  for(let k=0;k<25;k++){
   const a=k*PI/25,b=a+.113,p=1.6+.84*k
   if(k===11||k===19)continue
   bar(point(a,0),point(b,0),1.63,1.74,6,p)
   for(const edge of [-1,1])bar(point(a,1.62*edge),point(b,1.62*edge),.12,.13,4,p,.88)
   const d=point(a+.058,0)
   bar(d,d.clone().addScaledVector(pole,-2.31-4.5*dice()),1.14,.03,4,p)
   for(let i=0;i<3;i++)shard(point(a+.07,6*dice()-3),.19,1.51,1+T*dice(),.64)
  }
 }else if(index===2){
  // Yggdrasil. A hollow stone tree sheds luminous seeds from its arms.
  bar(v(0,-3,0),v(.33,12,0),4.3,2.25,8)
  bar(v(.33,11.3,0),v(-1,24,-2),2.29,1.61,7)
  rootWall(3.3,21)
  for(let j=0;j<14;j++){
   const a=j*2.4,s=14.2+dice()*9,r=13+dice()*9
   const p=pol(a,4.2,s+4),q=pol(a+.17,r*.72,s+7),tip=pol(a,r,s+9+dice()*5)
   bar(v(0,s-2,-1),p,1.9,1.51);bar(p,q,1.54,.93);bar(q,tip,.99,.05)
   bar(q,pol(a+.49,r*.82,s+11),.72,.12)
   const knee=pol(a,4.9,6.3)
   bar(v(.3,11,0),knee,1.46,1)
   bar(knee,pol(a+.25,9.8,4.3),1.03,.037)
   for(let k=0;k<11;k++){
    const t=pol(a+dice()*.67-.21,r*.72+dice()*7,s+2+dice()*11)
    shard(t,.23+.5*dice(),.57+dice()*2,1+T*dice(),k%4?.52:0)
   }
  }
 }else if(index===3){
  // Muspelheim. Cooled basalt hangs around a split furnace.
  shard(v(0,17,0),3,13,1,1.3)
  for(let k=0;k<48;k++){
   const angle=k*.372,r=5.7+k*.352,h=8.9+.355*k+1.7*sin(angle*3)
   const p=pol(angle,r,h)
   shard(p,.83+dice()*.82,3+4*dice(),angle+1)
   shard(pol(angle,r-2,h),.32,3.7,angle+1,.86)
   shard(pol(angle+.37,r+2,h+3),.48,1.98,angle+2)
  }
 }else if(index===4){
  // Hvergelmir. Dark islands drip suspended streams back toward the sky.
  for(let k=0;k<9;k++){
   const a=k*2.4,r=k?19+8*dice():0,h=k?16+15*dice():23,w=k?3+dice()*3:8
   const p=1+dice()*T
   bar(pol(a,r,h-9),pol(a,r,h),.17,w,8,p)
   bar(pol(a,r,h-.22),pol(a,r,h+1.2),w,w*.83,8,p)
   for(let j=0;j<8;j++){
    const seed=pol(a,r,h-.21).add(new Vector3(.85*w*cos(j*PI*.25),0,.85*w*sin(j*PI*.25)))
    bar(seed,seed.clone().addScaledVector(pole,-4-dice()*4),.082,.031,4,p,.56)
    shard(seed.clone().addScaledVector(pole,-7-dice()*4),.166,.62,1+dice()*T,.82)
   }
  }
 }else{
  // Vigrid. A spiral of floating shield stones bearing cuts of golden light.
  const runes=[[[0,0,0,4],[0,3,1,4],[0,2,1,3]],[[0,0,0,4],[0,4,1,3],[0,2,1,3],[0,2,1,0]],[[0,0,0,4],[-1,4,0,2],[0,2,1,4]],[[0,0,0,4],[-1,3,0,4],[0,4,1,3]]]
  for(let j=0;j<19;j++){
   const a=j*.452,r=11+j*1.26,phase=1+j*.78
   const p=pol(a,r,0)
   const h=max(y,ground(p.x,p.z))+8+.55*j
   function stone(u,v,w){
    return new Vector3(p.x-w*cos(a)-u*sin(a),h+v,p.z-w*sin(a)+u*cos(a))
   }
   const corners=[[-2,-.65],[2,-.65],[2,.65],[-2,.65]]
   const base=corners.map(([u,w])=>stone(u,-3.5,w)),top=corners.map(([u,w])=>stone(u,4.9,w))
   for(let i=0;i<4;i++){
    const k=(i+1)%4
    tri(base[i],base[k],top[k],.74,phase);tri(base[i],top[k],top[i],.83,phase)
    tri(base[i],base[k],stone(.3,-6,.21),.53,phase);tri(top[i],top[k],stone(0,6,0),.61,phase)
   }
   for(const [u,v,x,z] of runes[j%runes.length])for(const dir of [-1,1]){
    bar(stone(u,v-1.3,.694*dir),stone(x,z-1.3,.694*dir),.12,.12,4,phase,.78)
   }
  }
 }
}
