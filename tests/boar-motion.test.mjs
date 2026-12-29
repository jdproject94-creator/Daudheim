import assert from 'node:assert/strict'
import test from 'node:test'
import {Box3,Vector3} from '../dist/lib/three.module.min.js'
import {makeBeast} from '../dist/actors.js'
import {boarGait,boarGore,boarRam} from '../dist/boar-combat.js'

function foot(shin){
 const mesh=shin.children.find(o=>o.isMesh)
 const p=mesh.geometry.attributes.position,rest=mesh.geometry.bindShape.attributes.position
 const bounds=new Box3(),v=new Vector3()
 for(let i=0;i<p.count;i++)if(rest.getY(i)<shin.userData.to[1]*.78)
  bounds.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld))
 return bounds
}
function pose(model,m){
 model.pose(m)
 model.root.updateMatrixWorld(true)
 return model.limbs.map(([,shin])=>foot(shin))
}
const minY=feet=>Math.min(...feet.map(b=>b.min.y))

test('boar walk and gallop lock their planted hooves, then clear the ground',()=>{
 const model=makeBeast('boar')
 for(const run of [0,1]){
  const length=run?boarGait.run:boarGait.walk,peak=[]
  // Limb order is left rear, left fore, right rear, right fore.
  for(const [i,at] of (run?[.43,0,.515,.085]:[.75,0,.25,.5]).entries()){
   let last
   for(const t of [0,.05,.16,run?.22:.56]){
    const f=at+t,box=pose(model,{walk:1,run,stride:f*2*Math.PI})[i]
    const shin=model.limbs[i][1]
    const z=new Vector3().fromArray(shin.userData.to).applyMatrix4(shin.matrixWorld).z+length*f
    assert.ok(Math.abs(box.min.y)<.0001,[i,run,f,box.min.y].join(" "))
    if(last!==undefined)assert.ok(Math.abs(last-z)<.0001)
    last=z
   }
  }
  for(let i=0;i<=180;i++){
   const feet=pose(model,{walk:1,run,stride:i/180*2*Math.PI})
   peak.push(minY(feet))
   for(const j of [0,2])assert.ok(!feet[j].intersectsBox(feet[j+1]),'hoof crossing at '+i)
  }
  assert.ok(Math.min(...peak)>-.001)
  assert.ok(run?Math.max(...peak)>.08:Math.max(...peak)<.001)
 }
})

test('rooting, tusk drive, forefoot landing and staggered ram stamps',()=>{
 const model=makeBeast('boar'),{head}=model
 const at=(boarAttack,attack)=>pose(model,{boarAttack,attack,chase:true})
 pose(model,{time:0})
 const start=head.getWorldPosition(new Vector3())
 pose(model,{time:3.2})
 assert.ok(head.getWorldPosition(new Vector3()).y<start.y-.12)
 at('gore',.275)
 const coil=head.getWorldPosition(new Vector3())
 const strike=at('gore',boarGore.contact)
 assert.ok(head.getWorldPosition(new Vector3()).y>coil.y+.24)
 assert.ok(strike[3].min.y>.19&&strike[1].min.y<.025)
 const apex=at('gore',.59)
 assert.ok(apex[1].min.y>.17&&apex[3].min.y>.26)
 assert.ok(head.getWorldPosition(new Vector3()).y>start.y+.22)
 assert.ok(at('gore',boarGore.land)[3].min.y<.002)
 const first=at('ram',boarRam.impact+.07),second=at('ram',boarRam.impact+.12)
 assert.ok(first[1].min.y>.06&&first[3].min.y<.002)
 assert.ok(second[3].min.y>.06&&second[1].min.y<.002)
})

test('a moving boar never deforms a second animal or the shared ragdoll bind shape',()=>{
 const a=makeBeast('boar'),b=makeBeast('boar')
 const geom=model=>model.limbs[1][1].children[0].geometry
 const ga=geom(a),gb=geom(b),rest=ga.bindShape.attributes.position.array.slice()
 const before=gb.attributes.position.array.slice()
 pose(a,{walk:1,run:1,stride:3})
 assert.notDeepEqual(ga.attributes.position.array,before)
 assert.deepEqual(gb.attributes.position.array,before)
 assert.deepEqual(ga.bindShape.attributes.position.array,rest)
 pose(a,{time:0})
 assert.deepEqual(ga.attributes.position.array,before)
})
