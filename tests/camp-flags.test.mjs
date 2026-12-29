import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from '../dist/lib/three.module.min.js'
import {patrolPost} from '../dist/patrol.js'
import {standards,hoist} from '../dist/standards.js'
import {friendly,hostileTeams} from '../dist/allegiances.js'
import {factions,hideouts} from '../dist/factions.js'

const flag=root=>root.getObjectByName('Camp standard')
test('changing the camp cloth selects the faction emblem without repainting other posts',()=>{
 const a=flag(patrolPost(0)),b=flag(patrolPost(0))
 const original=b.geometry
 for(const k of [1,7,3,4,5,6,0]){
  hoist(a,k)
  const slot=friendly(k)?k-3:hostileTeams.indexOf(k)
  assert.equal(a.material,friendly(k)?standards():b.material)
  const {uv,color}=a.geometry.attributes
  assert.equal(uv.getX(0),slot/4)
  assert.equal(uv.getX(uv.count-1),(slot+1)/4)
  assert.equal(!!color,friendly(k))
  assert.equal(b.geometry,original)
  assert.equal(b.userData.team,0)
 }
 assert.equal(a.geometry,original)
})

test('a captured post keeps its current standard across streaming and save reloads',()=>{
 const scene=new Group()
 const land={features:[],walls:[],fields:[],indoors:()=>false,shadow:()=>new Group()}
 const api=factions(scene,land,{blocked:()=>false},{},{})
 const home=hideouts.find(h=>h.type==='outlaw'&&hideouts.every(q=>q===h||Math.hypot(q.x-h.x,q.z-h.z)>175))
 const states={}
 for(const h of hideouts)for(let i=0;i<h.count;i++)states[h.id+'-'+i]={hp:0,until:999}
 const p={x:home.x,z:home.z,y:0,hp:100,elapsed:0,life:{bases:{}},factions:{v:1,states,raids:[]}}
 api.reset(p)
 const cloth=flag(scene),post=scene.children.find(root=>flag(root)===cloth)
 assert.equal(cloth.userData.team,home.team)
 function stream(dx){
  p.x=home.x+dx
  p.elapsed+=.4
  api.update(p,.016,p.elapsed)
 }
 p.life.bases[home.id]={owner:3}
 stream(0)
 assert.equal(cloth.userData.team,3)
 p.life.bases[home.id].owner=6
 stream(84)
 assert.equal(cloth.userData.team,6)
 stream(90)
 assert.equal(post.visible,false)
 p.life.bases[home.id].owner=4
 stream(0)
 assert.equal(post.visible,true)
 assert.equal(cloth.userData.team,4)
 p.life.bases[home.id].owner=0
 api.reset(p)
 assert.equal(cloth.userData.team,0)
 delete p.life.bases
 api.reset(p)
 assert.equal(cloth.userData.team,home.team)
})
