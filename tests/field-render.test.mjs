import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../dist/lib/three.module.min.js'
import {shoreDepth,submerged} from '../dist/field-surface.js'
import {ashPrint} from '../dist/ash-print.js'
import {impactPool} from '../dist/impact-pool.js'
import {waterContact} from '../dist/field-contact.js'
import {ground,waterline} from '../dist/terrain.js'

function recorder(){
 const target=()=>new T.WebGLRenderTarget(640,360,{depthTexture:new T.DepthTexture(640,360)})
 const world=target(),front=target(),cam=new T.PerspectiveCamera(),calls=[]
 const water={uniforms:{uWaterLevel:{value:waterline},uTime:{value:0}},hasSurface:()=>true,
  setDepth(...args){this.last=args}}
 const r={target:world,setClearColor(){},clear(){},getRenderTarget(){return this.target},
  setRenderTarget(next){this.target=next},
  initRenderTarget(t){calls.push(['init',t])},
  copyTextureToTexture(a,b){calls.push(['copy',a,b]);this.target=null},
  render(scene,cam){calls.push(['render',this.target?.width,this.target?.height,scene.children[0]?.material])},
  compile(scene,cam){calls.push(['compile',scene,cam])}}
 return {world,front,cam,calls,water,r}
}
test('one opaque depth copy across multiple river tiles, none on dry ground or terrain mode',()=>{
 const {world,front,cam,calls,water,r}=recorder()
 const depth=shoreDepth(r,world,front)
 for(const width of [640,432]){
  calls.length=0;world.setSize(width,360);front.setSize(width,360)
  depth.begin(water,true)
  r.target=front;water.beforeSurface(r,cam);r.target=world
  for(let i=0;i<7;i++)water.beforeSurface(r,cam)
  assert.deepEqual(calls,[['init',front],['copy',world.depthTexture,front.depthTexture]])
  assert.equal(r.target,world)
  assert.deepEqual(water.last,[front.depthTexture,cam,width,360])
  depth.end();assert.deepEqual(water.last,[null]);assert.equal(water.beforeSurface,null)
 }
 calls.length=0;depth.begin(water,false);depth.end()
 water.hasSurface=()=>false;depth.begin(water,true);depth.end()
 assert.equal(calls.length,0)
})
test('loading warms both scenes and a resized view uses half air and quarter glow with a clean surface cut',()=>{
 const {cam,water,r,calls,world}=recorder()
 const print=ashPrint(r,{water:'terrain'}),scene=new T.Scene(),hands=new T.Scene(),eye=new T.PerspectiveCamera()
 scene.fog=new T.FogExp2(0x666666,.02)
 scene.userData.fieldRendering={waterFX:water}
 print.resize(721,405);print.warm(scene,cam,hands,eye)
 assert.deepEqual(calls,[['compile',scene,cam],['compile',hands,eye]])
 assert.equal(r.target,world)
 for(const y of [waterline+.01,waterline,waterline-.001,waterline+.01]){
  calls.length=0;cam.position.y=y
  const below=y<waterline
  assert.equal(submerged(cam,water),below)
  print.draw(scene,cam,hands,eye,.84)
  const draws=calls.slice(0,-1).map(c=>c.slice(1,3))
  const layers=[[721,405],[721,405]]
  if(!below)layers.push([361,203],[181,102])
  assert.deepEqual(draws,layers)
  const u=calls.at(-1)[3].uniforms
  assert.equal(u.underwater.value,below)
  assert.equal(u.hasAir.value,!below)
  assert.equal(u.exposure.value,1)
 }
 print.dispose()
})
test('shot crossings are clipped to solid hits and only disturb flooded ground',()=>{
 const {water}=recorder(),rings=[]
 water.ripple=(...args)=>rings.push(args)
 const {sweep}=waterContact(water,[])
 const shot=new T.Ray(new T.Vector3(508,1,-235),new T.Vector3(0,-1,0))
 assert.ok(ground(508,-235)<waterline)
 sweep(shot,1);assert.equal(rings.length,0)
 sweep(shot,2);assert.deepEqual(rings,[[508,-235,1.2]])
 shot.origin.x=0;sweep(shot,2)
 shot.direction.set(1,0,0);sweep(shot,100)
 assert.equal(rings.length,1)
})
test('NPC wakes follow the world root, keep paw cadence, and ignore hidden actors and teleports',()=>{
 const {water}=recorder(),rings=[]
 water.ripple=(...args)=>rings.push(args)
 const dog={root:new T.Group(),type:'dog'},npc={root:new T.Group(),model:{root:new T.Group()}}
 const {update}=waterContact(water,[[dog,npc]]),eye=new T.Vector3(505,1,-232)
 for(const m of [dog,npc])m.root.position.set(507,-.4,-235)
 update(0,eye)
 dog.root.position.x+=.47;npc.root.position.x+=.73;update(.19,eye)
 assert.deepEqual(rings.map(r=>r[2]),[.59,.81])
 dog.root.visible=false;dog.root.position.x+=.9;npc.root.position.x+=5;update(.38,eye)
 assert.equal(rings.length,2)
})
test('a full impact pool reuses a bounded mesh and expires cleanly',()=>{
 const scene=new T.Scene(),pool=impactPool(scene,()=>0),mesh=scene.children[0]
 const at=new T.Vector3(1,2,-3),dir=new T.Vector3(0,0,-1)
 for(let i=0;i<50;i++)pool.burst(at,dir,i%2,true)
 pool.upload();assert.equal(mesh.count,54);assert.ok(mesh.isInstancedMesh)
 pool.advance(1);pool.upload();assert.equal(mesh.visible,false)
 pool.burst(at,dir,false,false);pool.upload()
 assert.equal(mesh.count,9);assert.equal(scene.children.length,1)
 pool.reset();assert.equal(mesh.count,0)
})

test('free aim blur shares the final pass and clears for optics, empty hands and tablet',()=>{
 const {cam,r,calls}=recorder()
 const print=ashPrint(r,{water:'terrain'}),scene=new T.Scene(),hands=new T.Scene(),eye=new T.PerspectiveCamera()
 print.resize(640,360)
 const sweep=new T.Vector2(.001,-.003)
 function draw(layer,offset){
  calls.length=0
  print.draw(scene,cam,layer,eye,.84,offset)
  return calls.at(-1)[3].uniforms.aimSweep.value
 }
 assert.equal(draw(hands).length(),0)
 const count=calls.length
 const active=draw(hands,sweep)
 assert.deepEqual(active,sweep)
 assert.equal(calls.length,count)
 draw(new T.Scene(),null)
 assert.equal(active.length(),0)
 draw(hands,sweep)
 assert.equal(draw(null,sweep).length(),0)
 draw(hands,sweep)
 eye.userData.scopeLens={visible:true}
 assert.equal(draw(hands,sweep).length(),0)
 assert.ok(sweep.length()>0)
})
