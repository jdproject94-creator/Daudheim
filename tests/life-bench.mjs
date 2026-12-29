// node tests/life-bench.mjs [absolute path to another checkout's dist]
// Same seeded world, elapsed time and camera. AI, collision and poses only.
// Run each version in a fresh process or document. The optional WebGL test
// uses an isolated preview page with this module copied alongside the game:
// import {exercise} from './life-run.js'
// document.querySelector('pre').textContent=JSON.stringify(await exercise(new URL('./',location.href),true))
// Leave the preview page and its copy out of the production build.
// Keep the camera, seed and fixed step unchanged. For an A/B, alternate
// five runs of each version. Compare medians across runs. The simulation
// results are [median, p95] milliseconds, the browser returns elapsed-time
// FPS for four 30-frame batches. Neither includes the full environment.
export async function exercise(base=new URL('../dist/',import.meta.url),render=false){
 const original=Math.random
 let seed=985412
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const load=name=>import(new URL(name+'.js',base))
 const [T,{factions},{ecology},{collision},{Crowd},{ground},{fresh,stats},{initRun},{conditions,regions},{catchUp}]=await Promise.all(
  ['lib/three.module.min','factions','ecology','movement','crowd','terrain','gear','orders','sector','roadlife'].map(load))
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
  const dt=1/60
  p.elapsed+=dt;p.hurt=Math.max(0,p.hurt-dt)
  crowd.begin()
  for(const m of actors)if(m.active&&m.hp>0)crowd.join(m)
  enemies.update(p,dt,p.elapsed,[])
  road.update(p,dt,p.elapsed,[])
 }
 const count=()=>actors.filter(a=>a.active&&a.hp>0).length
 const dist=values=>{
  const sorted=values.sort((a,b)=>a-b)
  return [0.5,0.95].map(q=>+sorted[Math.floor(q*sorted.length)].toFixed(4))
 }
 try{
  reset(0,0)
  if(render){
   const renderer=new T.WebGLRenderer({antialias:false})
   renderer.setSize(640,360);document.body.appendChild(renderer.domElement)
   scene.background=new T.Color(0x687583);scene.add(new T.HemisphereLight(0xffeedd,0x776655,2))
   const camera=new T.PerspectiveCamera(60,16/9,.05,180)
   camera.position.set(0,10,24);camera.lookAt(0,0,-24)
   const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   const batches=[]
   for(let i=0;i<4;i++){
    let start
    for(let j=0;j<=38;j++){
     const t=await raf()
     if(j===8)start=t
     if(j===38)batches.push(30000/(t-start))
     frame();renderer.render(scene,camera)
    }
   }
   return {live:count(),squads:p.life.squads.length,batches,FPS:4/batches.reduce((sum,v)=>sum+1/v,0)}
  }
  const results={}
  for(const [name,x,z] of [['Tor',0,0],['Contact',149,-109]]){
   reset(x,z)
   if(name==='Contact'){
    // Keep one exposed target alive for the entire measured firefight.
    p.gear.hood=p.gear.vest=null;stats(p);p.hp=1e6
    enemies.alert(p,24)
   }
   for(let i=0;i<360;i++)frame()
   const samples=[],initial=count(),hp=p.hp
   for(let i=0;i<1800;i++){
    const t=performance.now();frame();samples.push(performance.now()-t)
   }
   if(name==='Contact'&&!(p.hp>0&&p.hp<hp))throw new Error('Inactive contact scenario')
   results[name]={initial,final:count(),damage:hp-p.hp,ms:dist(samples)}
  }
  const sleep=[]
  for(let i=0;i<28;i++){
   reset(0,0);p.elapsed=960
   const t=performance.now();catchUp(p)
   if(i>2)sleep.push(performance.now()-t)
  }
  results.sleep8h={ms:dist(sleep)}
  return results
 }finally{Math.random=original}
}
if(typeof document==='undefined'){
 const base=process.argv[2]?new URL('file://'+process.argv[2]+'/'):undefined
 console.log(JSON.stringify(await exercise(base)))
}
