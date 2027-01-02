import {retrieval} from './road-news.js'
import {survey,position,clearance} from './anomaly-fields.js'
import {ground,water} from './terrain.js'
import * as T from './lib/three.module.min.js'
import {LIMIT,safe,rng} from './sector.js'

const {PI,cos,sin,hypot,min,max,abs}=Math
const tau=PI*2
const names=['Arc spark','Ember heart','Gravity lens','Black sun']
const ids=['spark','heart','lens','relic']
const colors=['#60edff','#ff8956','#cb9cff','#ffd777']
const radii=[0,38,62,88],reveal=[0,7,11,16]

// A safe pocket just outside each core. Test the collection point and a
// second step leading away from the field so a tree can't seal off an item.
export function seedArtifacts(land,phys){
 const {fields}=land
 survey(land,phys)
 const taken=[]
 for(const [key,field] of fields.entries()){
  field.artifact=null
  field.core.dry=true
  if(!field.bearing)continue
  const origin=field.torBoundaryPrevious||field
  const random=rng(Math.round(origin.x*19713+origin.z*79031))
  const rare=random()<.09&&hypot(origin.x,origin.z)>115
  const id=ids[rare?3:field.variant],angle=random()*tau
  let artifact=null
  for(let i=0;i<28;i++){
   const a=angle+i*2.399963,rad=max(3.96,field.reach+1.35)+random()*1.94
   const dx=cos(a),dz=sin(a),x=field.x+dx*rad,z=field.z+dz*rad
   if(max(abs(x),abs(z))>LIMIT-1.8||water(x,z)>.42||safe(x,z)||land.indoors?.(x,z))continue
   if(phys?.blocked(x,z,.84)||phys?.blocked(x+dx*1.1,z+dz*1.1,.83))continue
   if(fields.some(f=>abs(f.x-x)<f.reach+1.28&&hypot(f.x-x,f.z-z)<f.reach+1.28))continue
   if(taken.some(f=>abs(f.x-x)<3&&abs(f.z-z)<3&&hypot(f.x-x,f.z-z)<2.4))continue
   // A save-compatible slot, only materialized by an active sweep.
   artifact={id,x,z,key}
   taken.push(artifact)
   break
  }
  field.artifact=artifact
  field.core.dry=!artifact
 }
}

function findPocket(p,field,land,phys){
 const angle=Math.atan2(p.z-field.z,p.x-field.x)
 let point=null
 for(let i=0;i<168;i++){
  const a=angle+i*2.399963,r=Math.max(4.1,field.reach+1.5)+i*.11
  const x=field.x+cos(a)*r,z=field.z+sin(a)*r
  if(max(abs(x),abs(z))>LIMIT-1.8||water(x,z)>.45||safe(x,z)||land.indoors?.(x,z))continue
  if(phys?.blocked(x,z,.67)||phys?.blocked(x+cos(a),z+sin(a),.52))continue
  if(land.fields.some(f=>abs(f.x-x)<f.reach+1.12&&hypot(f.x-x,f.z-z)<f.reach+1.12))continue
  if(field.artifact&&hypot(x-field.artifact.x,z-field.artifact.z)<3)continue
  point={x,z};break
 }
 return point
}
// Old saves can contain an exposed bolt find inside a newly enlarged
// footprint. Keep its item and owner key when moving it onto safe ground.
export function recoverFinds(p,land,phys){
 for(const find of Object.values(p.boltFinds??{})){
  if(!find||!land.fields[find.key])continue
  if(!land.fields.some(f=>hypot(find.x-f.x,find.z-f.z)<f.reach+1.12))continue
  const next=findPocket(find,land.fields[find.key],land,phys)
  if(next){find.x=next.x;find.z=next.z}
 }
}
// A live bolt can expose a second, independent pocket even after a normal harvest.
export function disturb(p,field,land,phys,roll=Math.random){
 const key=field.core.key
 if(Object.hasOwn(p.boltLog,key))return 'spent'
 p.boltLog[key]=true
 if(roll()>=.05)return 'empty'
 const point=findPocket(p,field,land,phys)
 if(!point)return 'empty'
 p.boltFinds[key]={...point,id:ids[roll()<.09?3:field.variant],key,bolt:true}
 return 'found'
}

export function crystals(scene,glow){
 const ring=new T.TorusGeometry(.175,.012,4,14)
 const facet=new T.OctahedronGeometry(.13)
 const stone=new T.IcosahedronGeometry(.135,0)
 const point=new T.SphereGeometry(.028,6,5)
 return ids.map((id,i)=>{
  const root=new T.Group(),turn=new T.Group()
  root.name=id;root.visible=false;root.userData.coldPrintProtected=true
  scene.add(root);root.add(turn)
  const color=colors[i]
  const material=new T.MeshStandardMaterial({color,roughness:.26,flatShading:true,emissive:color,emissiveIntensity:.32})
  const bright=new T.MeshBasicMaterial({color})
  function add(geo,mat){
   const item=new T.Mesh(geo,mat);turn.add(item);return item
  }
  if(i===0){
   for(let n=0;n<3;n++){
    const o=add(facet,n===1?bright:material)
    o.rotation.z=-(n-1)*.42;o.position.set((n-1)*.092,n%2?.028:-.034,0)
    o.scale.set(.52,n===1?1.72:1.23,.48)
   }
  }else if(i===1){
   const o=add(stone,material);o.scale.set(1,1.34,1)
   for(let n=0;n<3;n++){
    const shell=add(ring,bright)
    shell.rotation.set(1.3,0,0)
    shell.scale.setScalar(n===1?.89:.68);shell.position.y=(n-1)*.103
   }
  }else if(i===2){
   add(ring,bright)
   const rim=add(ring,material);rim.rotation.y=PI*.5
   add(stone,material).scale.set(.68,.68,.68)
  }else{
   const sun=add(new T.SphereGeometry(.144,10,7),new T.MeshBasicMaterial({color:0x0a0705}))
   sun.renderOrder=1
   const arc=add(ring,bright);arc.rotation.y=.55
   add(ring,material).rotation.x=1.59
  }
  const motes=Array.from({length:6},()=>add(point,bright))
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const cast=new T.Mesh(new T.PlaneGeometry(1.74,1.74),new T.MeshBasicMaterial({map:glow,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  cast.rotation.x=-PI/2
  root.add(halo,cast)
  let lastSignal=null,acquired=0
  return {root,show(a,t,fade){
   if(!root.visible||lastSignal!==a||t<acquired){lastSignal=a;acquired=t}
   const emerge=min(1,(t-acquired)*2.7),lift=1-(1-emerge)**3
   fade*=.19+.81*lift
   const s=t+a.x,y=.16+.65*lift+.102*sin(s*2.79)
   root.visible=true;root.position.set(a.x,ground(a.x,a.z)+water(a.x,a.z),a.z)
   turn.rotation.set(.28*cos(s),s*1.6,.24*sin(s))
   turn.position.y=halo.position.y=y;cast.position.y=.033
   turn.scale.setScalar(fade*(.99+.061*sin(s*5.8)))
   halo.scale.setScalar(1.46+.19*cos(s*4.7));halo.material.opacity=fade*.81
   cast.material.opacity=fade*(.49+.11*sin(s*5.8))
   for(let j=0;j<motes.length;j++){
    const b=2.63*j+s*2.26,r=.245+.06*sin(b*1.67)
    motes[j].position.set(cos(b)*r,sin(j*2.31+s*3)*.212,sin(b)*r)
    motes[j].scale.setScalar(.63+.37*cos(4.15*s+j))
   }
  }}
 })
}

// Render the instrument only while held. Separate static HUD casing from
// the moving glass display, which updates at 30 Hz even on high-refresh GPUs.
function instrument(){
 const hud=globalThis.document?.getElementById?.('hud')
 if(!hud)return ()=>{}
 const box=document.createElement('div')
 box.id='resonator'
 box.hidden=true
 box.innerHTML='<div class="aerial"></div><div class="resonator-dial"></div><div class="shell"><div class="serial"><b>ECHO 1</b><i></i><small>38 M</small></div><div class="glass"><canvas width="328" height="328"></canvas><div class="reading"><span></span><strong></strong></div></div><div class="handle"><i></i><b></b></div></div>'
 hud.appendChild(box)
 const f=q=>box.querySelector(q)
 const c=f('canvas').getContext('2d'),serial=f('.serial b'),dist=f('small'),name=f('.reading span'),text=f('.reading strong'),glow=f('.serial i'),meter=f('.handle i')
 let painted=-1
 const trace={}
 const line=(x,y,u,v,color,w=1)=>{
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 const circle=(x,y,r,color,w=1)=>{
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
 }
 function set(o,value){if(o.textContent!==value)o.textContent=value}
 return (p,t,tier,range,d,target,contacts,flash)=>{
  if(!tier){if(!box.hidden)box.hidden=true;painted=-1;return}
  if(t>=painted&&t-painted<1/30)return
  painted=t
  if(box.hidden)box.hidden=false
  const right=cos(p.yaw),rightZ=-sin(p.yaw)
  const color=target?colors[ids.indexOf(target.id)]:'#8ffbd2'
  const resolve=tier>1||d<=reveal[tier]
  const tint=resolve?color:'#8ffbd2'
  const zoom=target?min(range,max(12,d*1.5)):range
  const power=target?Math.round(13*(1-d/range)*.92)+1:0
  set(serial,'ECHO '+tier);set(dist,Math.round(zoom)+' M')
  set(name,target?resolve?names[ids.indexOf(target.id)]:'Signal':p.hazard?.dry?'No signal':'Scanning')
  set(text,target?(d>10?Math.round(d):d.toFixed(1))+' m':'—')
  glow.style.opacity=''+(flash*.72+.28)
  meter.style.width=(power/13*100)+'%'
  box.style.setProperty('--phosphor',tint)
  box.style.setProperty('--swing',(.8*sin(t*1.3)+sin(p.stride)*p.walk*1.94)+'deg')
  box.style.setProperty('--bob',(cos(p.stride*2)*p.walk*3.21+sin(t*2.15)*1.87)+'px')
  const r=73
  c.setTransform(2,0,0,2,164,164)
  c.clearRect(-82,-82,164,164)
  for(const size of [r*.33,r*.67,r])circle(0,0,size,'#65ffe657',.7)
  for(let j=0;j<48;j++){
   const a=tau*j/48,x=cos(a),y=sin(a)
   const outer=j%12===0,inner=j%3===0
   line(r*x,r*y,(r+(outer?7:inner?4:2))*x,(r+(outer?7:inner?4:2))*y,outer?'#bdffdf':'#76c6ac99',outer?1.6:.9)
  }
  line(-r,0,r,0,'#6acda346',.8);line(0,-r,0,r,'#6acda346',.8)
  // An actual forward wedge and a rotating phosphor sweep.
  c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-PI*.68,-PI*.32)
  c.fillStyle='#54e7b51a';c.fill()
  const sweep=t*3.82
  for(let j=0;j<20;j++){
   const a=sweep-.046*j
   c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a-.048,a);c.fillStyle='rgba(90,255,208,'+(.2-j*.01)+')';c.fill()
  }
  line(0,0,cos(sweep)*r,sin(sweep)*r,'#81ffdbcc',1)
  // Player is anchored at center and forward is always up, including when leaning.
  c.save()
  c.beginPath();c.arc(0,0,r+.1,0,tau);c.clip()
  for(const field of contacts){
   const core=field.core,o=core||field
   if(core&&tier<3||!core&&tier===1&&o!==target)continue
   const dx=o.x-p.x,dz=o.z-p.z
   const x=(dx*right+dz*rightZ)*r/zoom,y=(dz*right-dx*rightZ)*r/zoom
   if(x*x+y*y>r*r*1.05)continue
   if(core){
    // Survey-grade heads resolve the last three seconds of drift. Tail
    // samples use the exact simulation clock, so paths survive a reload.
    if(field.drift){
     for(let j=6;j>0;j--){
      position(field,(p.elapsed??t)-.5*j,trace)
      const U=trace.x-p.x,V=trace.z-p.z
      c.beginPath();c.arc((U*right+V*rightZ)*r/zoom,(V*right-U*rightZ)*r/zoom,1.8-.17*j,0,tau)
      c.fillStyle='rgba(255,172,98,'+(.88-.11*j)+')';c.fill()
     }
    }
    // Track the moving contact without outlining either damage radius.
    line(x-2,y-2,x+2,y+2,'#ff8d53');line(x-2,y+2,x+2,y-2,'#ff8d53')
   }else{
    const col=resolve?colors[ids.indexOf(o.id)]:tint
    if(o===target){
     line(0,0,x,y,col+'85',1)
     circle(x,y,6+(1-flash)*5,col+'8c',1.15)
    }
    c.save();c.translate(x,y);c.rotate(.785);c.fillStyle=col
    c.fillRect(-3.1,-3.1,6.2,6.2);c.restore()
   }
  }
  c.restore()
  // A detector can report an energized but barren core. The amber contacts
  // remain visually distinct from collectible returns, even at the rim.
  const h=p.hazard
  if(h){
   const proximity=max(0,1-clearance(h,p.x,p.z)/6)
   c.strokeStyle='rgba(255,141,77,'+(.33+min(1,proximity)*.5)+')';c.lineWidth=2
   for(let j=0;j<12;j++){
    const a=tau*j/12
    c.beginPath();c.arc(0,0,r-3,a+.04,a+.045+min(1,proximity)*.405);c.stroke()
   }
  }
  c.beginPath();c.moveTo(0,-7);c.lineTo(4,4);c.lineTo(0,2);c.lineTo(-4,4);c.closePath()
  c.fillStyle='#effffd';c.fill()
 }
}

export function detector(scene,land,phys,sound,glow){
 seedArtifacts(land,phys)
 const panel=instrument(),contacts=[]
 let models=[]
 const close=[null,null,null,null],distances=[0,0,0,0]
 let exposed=null,scanning=false,ping=-1,priorTime=-1,target=null,last=-1
 // A Luchs sweep brings a real pocket to the surface. Scanning and bare
 // hands use one inventory path, one harvest timer, and the same crystal.
 function surfaced(p){
  const key=p.cacheState?.luchs?.surface
  return key!=null&&!(p.harvest?.[key]>p.elapsed)?land.fields[key]?.artifact:null
 }
 function accessible(p,a){
  if(!a||(!p.scanning&&a!==surfaced(p))||p.opening||!(p.hp>0)||!a.bolt&&(p.harvest?.[a.key]||0)>p.elapsed)return false
  const d=hypot(a.x-p.x,a.z-p.z)
  return d<2.18&&(d<.1||!phys||phys.clear(p,a))
 }
 function take(p){
  const a=p.find
  if(!accessible(p,a)||(a.bolt?p.boltFinds?.[a.key]:land.fields[a.key]?.artifact)!==a)return null
  p.find=null
  if(!p.harvest)p.harvest={}
  if(a.bolt)delete p.boltFinds[a.key]
  else{
   if(surfaced(p)===a)p.cacheState.luchs.surface=null
   p.harvest[a.key]=p.elapsed+1440
   const flight=p.cacheState?.luchs?.mission
   if(flight?.key===a.key&&!flight.loaded&&flight.phase!=='leave')retrieval(p,a.id,'field')
  }
  target=null
  const model=models[ids.indexOf(a.id)]
  if(model)model.root.visible=false
  sound.cue('transfer',.26,1.38)
  return a.id
 }
 function scan(p,t){
  p.find=null;p.echoSignal=0;p.echoReadout=''
  const active=!p.opening&&p.hp>0
  const pocket=active&&surfaced(p),open=pocket&&hypot(p.x-pocket.x,p.z-pocket.z)<68?pocket:null
  const visible=open?ids.indexOf(open.id):-1
  if(visible>=0&&!models.length)models=crystals(scene,glow)
  if(!p.scanning||!active){
   if(scanning||exposed!==open){
    if(scanning)panel(p,t,0)
    for(let i=0;i<models.length;i++)if(i!==visible)models[i].root.visible=false
   }
   scanning=false
   exposed=open
   if(open){
    models[visible].show(open,t,1)
    if(accessible(p,open))p.find=open
   }
   return
  }
  exposed=null
  if(!scanning||t<priorTime){
   scanning=true;ping=last=-1;target=null
   sound.cue('pickup',.17,1.13)
  }
  priorTime=t
  const tier=max(1,min(3,p.detector|0))
  const range=Math.round(radii[tier]*(1+.01*(p.skills?.science||0)))
  const show=reveal[tier],mission=p.cacheState?.luchs?.mission
  let nearest=null,d=Infinity
  close.fill(null);distances.fill(show);contacts.length=0
  for(const field of land.fields){
   if(abs(field.x-p.x)>range+32||abs(field.z-p.z)>range+32)continue
   if(tier===3)contacts.push(field)
   for(let slot=0;slot<2;slot++){
   const a=slot?p.boltFinds?.[field.core.key]:field.artifact
   if(!a||!a.bolt&&(p.harvest?.[a.key]||0)>p.elapsed)continue
   if(!a.bolt&&mission?.key===a.key&&mission.phase==='hover')continue
   const r=hypot(a.x-p.x,a.z-p.z)
   if(r>range)continue
   contacts.push(a)
   const i=ids.indexOf(a.id)
   if(r<distances[i]){close[i]=a;distances[i]=r}
   if(r<d){d=r;nearest=a}
   }
  }
  // Only exposed pockets remain visible after stowing the receiver.
  if(!models.length&&close.some(Boolean))models=crystals(scene,glow)
  for(let i=0;i<models.length;i++){
   if(i===visible&&(!close[i]||close[i]===open||distances[i]>2.18))models[i].show(open,t,1)
   else if(close[i])models[i].show(close[i],t,min(1,(show-distances[i])*.91))
   else models[i].root.visible=false
  }
  if(nearest){
   const progress=min(1,1-d/range)
   p.echoSignal=progress;p.echoReadout=(tier>1||d<=show?names[ids.indexOf(nearest.id)]:'Signal')+' · '+d.toFixed(1)+' m'
   // Trigger from simulation time so the display freezes cleanly on pause.
   const rate=.18+1.07*(1-progress)**.83
   if(nearest!==target||t-last>=rate||last<0){
    const pan=((nearest.x-p.x)*cos(p.yaw)-(nearest.z-p.z)*sin(p.yaw))/max(d,.5)
    sound.cue('click',.14+.14*progress,.41+.41*progress,.87*pan)
    last=ping=t
   }
   if(d<2.18&&accessible(p,nearest))p.find=nearest
  }
  target=nearest
  panel(p,t,tier,range,d,target,contacts,target?max(0,1-(t-ping)*3.9):.31+.24*sin(t*4))
 }
 scan.take=take
 return scan
}
