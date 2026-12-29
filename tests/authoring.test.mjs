import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,rmSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {Scene,PerspectiveCamera,Texture,Vector3} from 'three'
import {fieldCinema,localStudio} from '../dist/field-cinema.js'
import {cameraState,createTimeline,duration} from '../engine/timeline.js'
import {createImpactPool} from '../engine/impacts.js'
import {importSheet} from '../tools/openvfx.mjs'

test('Studio is inert outside an explicit local edit session',()=>{
 for(const hostname of ['localhost','127.0.0.1','[::1]']){
  assert.equal(localStudio({hostname,search:'?studio=1'}),true)
  assert.equal(localStudio({hostname,search:'?studio=0'}),false)
 }
 assert.equal(localStudio({hostname:'localhost.invalid',search:'?studio=1'}),false)
 const cinema=fieldCinema({cam:null})
 assert.equal(cinema.editing(),false)
 cinema.view()
})

test('Theatre offsets apply to a fresh opening pose at the chosen frame',async()=>{
 const cam=new PerspectiveCamera(56)
 const state=cameraState()
 const tracks=state.sheetsById.Homecoming.sequence.tracksByObject['Camera offsets'].trackData
 assert.equal(Object.keys(tracks).length,7)
 for(const track of Object.values(tracks)){
  assert.equal(track.keyframes.at(-1).position,duration)
  assert.ok(track.keyframes.every(k=>k.value===0))
 }
 tracks['camera-fov'].keyframes[1].value=5
 tracks['camera-dolly'].keyframes[1].value=10
 const timeline=createTimeline(cam,state)
 await timeline.project.ready
 timeline.apply()
 assert.equal(cam.fov,56)
 assert.equal(cam.position.z,0)
 timeline.sequence.position=.91
 timeline.apply()
 assert.equal(cam.fov,61)
 assert.equal(cam.position.z,-.1)
})

test('Optional atlas playback advances once, recycles and disposes its own maps',async()=>{
 const scene=new Scene(), texture=new Texture(), at=new Vector3(1,2,3)
 const clip={columns:2,rows:2,frames:3,fps:20,width:24,height:12}
 const pool=await createImpactPool({scene,texture,clip,capacity:1})
 const sprite=scene.children[0]
 assert.ok(!sprite.visible)
 pool.play(at,{height:2})
 assert.deepEqual(sprite.position,at)
 assert.equal(sprite.scale.x,4)
 const uv=()=>sprite.material.map.offset.toArray()
 assert.deepEqual(uv(),[0,.5])
 pool.update(.05);assert.deepEqual(uv(),[.5,.5])
 pool.update(.05);assert.deepEqual(uv(),[0,0])
 pool.update(.06);assert.ok(!sprite.visible)
 pool.play(at);assert.deepEqual(uv(),[0,.5])
 assert.deepEqual(texture.repeat.toArray(),[1,1])
 pool.dispose();pool.dispose()
 assert.equal(scene.children.length,0)
 await assert.rejects(createImpactPool({scene,texture,clip:{...clip,frames:5}}),/atlas/)
})

test('OpenVFX CLI validates an offline sheet and emits only local media and metadata',t=>{
 const root=mkdtempSync(join(tmpdir(),'daudheim-test-'))
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const hash=b=>createHash('sha256').update(b).digest('hex')
 const runtime=JSON.stringify({sets:{core:{files:[]},'host:three':{files:[]}}})
 writeFileSync(join(root,'runtime.json'),runtime)
 mkdirSync(join(root,'files/sheets'),{recursive:true})
 const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGP4/x8AAwAB//wl3FEAAAAASUVORK5CYII=','base64')
 function file(path,bytes){
  writeFileSync(join(root,'files',path),bytes)
  return {path,bytes:bytes.length,sha256:hash(bytes)}
 }
 const sheets=[file('sheets/puff.png',pixel),file('sheets/puff.json',JSON.stringify({preset:'puff'}))]
 const index={name:'openvfx',format:1,version:'0.1.1',revision:'local-test',effects:[],runtime:{sha256:hash(runtime)},sheets}
 writeFileSync(join(root,'index.json'),JSON.stringify(index))
 const wav=join(root,'silent.wav')
 writeFileSync(wav,Buffer.from('524946462600000057415645666d74201000000001000100401f0000803e00000200100064617461020000000000','hex'))
 const args=[root,'puff',join(root,'out'),'1','1','1','30',wav]
 const target=importSheet(args)
 assert.deepEqual(readdirSync(target).sort(),['atlas.png','clip.json','cue.wav'])
 assert.equal(JSON.parse(readFileSync(join(target,'clip.json'),'utf8')).cue,'cue.wav')
 assert.deepEqual(readFileSync(join(target,'atlas.png')),pixel)
 assert.throws(()=>importSheet(['https://invalid.example',...args.slice(1)]),/local filesystem/)
 writeFileSync(join(root,'files/sheets/puff.png'),Buffer.alloc(pixel.length))
 args[2]=join(root,'bad')
 assert.throws(()=>importSheet(args),/checksum|sha256|hash|mismatch/i)
})

test('A local sound starts at the sprite position and is stopped when a slot is reused',async()=>{
 const starts=[],positions=[],stops=[],scene=new Scene()
 const param={setTargetAtTime(){}},nodes={connect(){},disconnect(){}}
 const listener={getInput(){},context:{
  currentTime:3,
  async decodeAudioData(){return {duration:.01}},
  createBufferSource(){return {...nodes,detune:param,playbackRate:param,start:t=>starts.push(t),stop:t=>stops.push(t)}},
  createGain(){return {...nodes,gain:param}},
  createPanner(){return {...nodes,setPosition:(...pos)=>positions.push(pos),setOrientation(){}}}
 }}
 const clip={columns:1,rows:1,frames:1,fps:10,width:1,height:1}
 const pool=await createImpactPool({scene,texture:new Texture(),clip,listener,wav:new ArrayBuffer(1),capacity:1})
 const at=new Vector3(4,8,1)
 pool.play(at)
 assert.deepEqual(starts,[3])
 assert.deepEqual(positions,[at.toArray()])
 pool.play(at,{volume:0})
 assert.deepEqual(stops,[3])
 assert.deepEqual(starts,[3])
 pool.dispose()
 assert.equal(scene.children.length,0)
})
