import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Vector3,Scene,PerspectiveCamera} from '../dist/lib/three.module.min.js'
import {playerBody} from '../dist/player-body.js'
import {items} from '../dist/gear.js'
import {plateIds} from '../dist/icons.js'
import {visualPack} from '../dist/field-look.js'

const packs=plateIds.filter(id=>items[id]?.[1]==='pack')
const coats=[null,...plateIds.filter(id=>items[id]?.[1]==='vest')]

// Shoot at the outer back of the jacket and the inner face of the pack
// from opposite directions. Both distances use the same torso frame.
function contacts(torso,pack){
 const coat=torso.children.find(o=>o.isMesh&&!o.name)
 const a=new Vector3(),b=new Vector3(),d=new Vector3(),ray=new Raycaster()
 const samples=[]
 // Sample just beside the shared centre edge to avoid ambiguous ray hits.
 for(const y of [.315,.36,.405])for(const x of [-.024,.002,.024]){
  a.set(x,y,-1).applyMatrix4(torso.matrixWorld)
  b.set(x,y,0).applyMatrix4(torso.matrixWorld)
  ray.set(a,d.subVectors(b,a).normalize())
  const back=ray.intersectObject(coat)[0]
  ray.set(b,d.negate())
  const pad=ray.intersectObject(pack)[0]
  assert.ok(back&&pad,'missing jacket or backing panel')
  samples.push(Math.round((a.distanceTo(b)-back.distance-pad.distance)*1000))
 }
 return samples
}

test('integrated body packs and available mantles follow both player builds through outfit swaps and movement',t=>{
 const rig=playerBody(new Scene(),new PerspectiveCamera(),()=>0,null,()=>null)
 const p={x:0,y:0,z:0,hp:100,vy:0,gun:'val',gear:{hood:'hood',val:'stk47'},kick:0,gait:0}
 const poses=[[0,0,0,0],[.043,0,0,0],[.085,1,0,0],[0,0,1,1]]
 let tick=0
 t.after(()=>rig.actor.model.dispose())
 for(const gender of [0,1]){
  p.identity={gender,coat:gender}
  for(const vest of coats){
   p.gear.vest=vest
   for(const mantle of [...packs,null]){
    p.gear.pack=mantle
    const pack=visualPack(p.gear)
    rig.update(p,tick++/60,true)
    const torso=rig.actor.root.getObjectByName('torso')
    const bags=torso.getObjectsByProperty('name','Backpack')
    assert.equal(bags.length,pack?1:0)
    if(!pack)continue
    const bag=bags[0]
    if(pack!=='research')assert.ok(bag.getObjectByName('Backpack / '+pack))
    for(const [i,[step,sprint,stance,ads]] of poses.entries()){
     Object.assign(p,{sprint,stance,ads})
     for(let j=0;j<12;j++){
      p.z-=step
      rig.update(p,tick++/60,true)
     }
     rig.actor.root.updateMatrixWorld(true)
     assert.equal(bag.parent,torso)
     const mm=contacts(torso,bag)
     assert.ok(mm.filter(x=>x>=0).length>=6&&Math.max(...mm)<25,
      [gender,vest,pack,i,mm].join('/'))
    }
   }
  }
 }
})
