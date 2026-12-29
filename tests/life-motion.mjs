export async function motion(base=new URL('../dist/',import.meta.url),hz=30){
 const original=Math.random
 let seed=985412
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const load=name=>import(new URL(name+'.js',base))
 const [T,{factions},{ecology},{collision},{Crowd},{ground},{fresh,stats},{initRun},{conditions,regions}]=await Promise.all(
  ['lib/three.module.min','factions','ecology','movement','crowd','terrain','gear','orders','sector'].map(load))
 const scene=new T.Scene(),phys=collision([]),land={...regions(),features:[],walls:[],indoors:()=>false,shadow:()=>new T.Group()}
 const crowd=phys.crowd=new Crowd(phys.blocked,ground)
 const sound={cue(){},hurt(){}},enemies=factions(scene,land,phys,sound,{notify(){}})
 const road=ecology(scene,land,phys,sound,enemies,{}, {list:[]})
 const actors=[...road.list,...enemies.list]
 let p
 function reset(x,z){
  seed=985412
  p=fresh();initRun(p);stats(p)
  Object.assign(p,{x,z,y:0,yaw:0,hp:1e6,stance:0,sprint:0,walk:0,hurt:0,elapsed:0,climate:conditions(0),drops:[],known:new Set(),seen:new Set(),ledger:[]})
  crowd.begin();enemies.reset(p);road.reset(p)
 }
 function frame(){
  const dt=1/hz
  p.elapsed+=dt;p.hurt=Math.max(0,p.hurt-dt)
  crowd.begin()
  for(const m of actors)if(m.active&&m.hp>0)crowd.join(m)
  enemies.update(p,dt,p.elapsed,[])
  road.update(p,dt,p.elapsed,[])
 }
 const result=[]
 try{
  for(const [x,z] of [[0,0],[149,-109],[160,198],[-146,140],[248,-288]]){
   reset(x,z)
   if(x===149){p.gear.hood=p.gear.vest=null;stats(p);p.hp=1e6;enemies.alert(p,24)}
   const history=new Map()
   let flips=0,trapped=0,jitter=0,active=0,worst=0
   for(let tick=0;tick<hz*60;tick++){
    frame()
    for(const m of actors)if(m.active&&m.hp>0){
     active++
     const h=history.get(m)||{}
     if(h.serial!==m.serial||tick%hz===0){
      Object.assign(h,{serial:m.serial,x:m.x,z:m.z,x0:m.x,z0:m.z,dx:0,dz:0,d:0,reversed:0,push:0})
      history.set(m,h)
     }
     const dx=m.x-h.x,dz=m.z-h.z,d=Math.hypot(dx,dz)
     if(d>.004&&h.d>.004&&dx*h.dx+dz*h.dz<-.8*d*h.d){flips++;h.reversed++}
     if(m.move)h.push++
     h.x=m.x;h.z=m.z;h.dx=dx;h.dz=dz;h.d=d
     if(tick%hz===hz-1){
      const net=Math.hypot(h.x-h.x0,h.z-h.z0)
      if(net<.09&&h.push>.8*hz)trapped++
      if(h.reversed>=3&&net<.25){
       jitter++
       if(h.reversed>worst){worst=h.reversed;console.error('reversals',worst,m.name||m.id,h.x,h.z,m.s?.order?.kind,m.record?.mind?.intent?.kind,m.target?.name)}
      }
     }
    }
   }
   result.push({x,z,active,flips,trapped,jitter,worst})
  }
  return result
 }finally{Math.random=original}
}
console.log(JSON.stringify(await motion(process.argv[2]?new URL("file://"+process.argv[2]+"/"):undefined,+(process.argv[3]||30))))
