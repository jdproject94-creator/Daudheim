import test from 'node:test'
import assert from 'node:assert/strict'
import {sectionTarget,sectionRoofHeight,cutaway} from '../dist/interior-cutaway.js'
import {ground} from '../dist/terrain.js'
import {Scene,OrthographicCamera,Mesh,BoxGeometry,MeshLambertMaterial,ShaderLib,Vector3} from '../dist/lib/three.module.min.js'

test('actual occupation takes precedence over a fully revealed nearby doorway; overlapping room retains current occupant',()=>{
 const exterior={x:4,z:0,w:4,d:4}
 const occupied={x:0,z:0,w:4,d:4}
 const near={room:exterior,x:2,z:0,amount:1}
 const home={room:occupied,x:2,z:0,amount:0}
 // Both reveal values are 1 here, but this point is physically in home.
 const p={x:1.6,z:0}
 for(const list of [[near,home],[home,near]])assert.deepEqual(sectionTarget(list,p),{room:occupied,goal:1})
 const overlap={room:{x:1.5,z:0,w:4,d:4},x:3.5,z:0,amount:1}
 assert.equal(sectionTarget([overlap,home],p,occupied).room,occupied)
 assert.equal(sectionTarget([near],{x:1.6,z:0},null).room,exterior)
 assert.equal(sectionTarget([{...near,amount:0}],{x:1.6,z:0},null).goal,0)
})

test('actual eave height preserves tall rear wall while clearing a roof and near walls; no floor cut',()=>{
 const room={name:'Feast Hall',x:10,z:30,w:12.2,d:14,ridge:8.23,rise:4.56,doorX:3.9,doorZ:30}
 const scene=new Scene(),camera=new OrthographicCamera(-12,12,8,-8,.18,100)
 camera.rotation.set(-.856,0,0,'YXZ');camera.updateMatrixWorld()
 camera.userData.operatingPoint=new Vector3(room.x,ground(room.x,room.z)+.83,room.z)
 const shell=new Mesh(new BoxGeometry(),new MeshLambertMaterial())
 shell.name='Village • masonry and utility lines';scene.add(shell)
 const mask=cutaway(scene,null,null,{rooms:[room]},null,camera)
 const shader={...ShaderLib.lambert,uniforms:{}}
 shell.material.onBeforeCompile(shader,{})
 const p={x:room.x,z:room.z,y:0},floor=ground(room.x,room.z)
 mask.step(p,.30)
 const h=sectionRoofHeight(room)
 assert.ok(h>2.9&&h<3.1,h);assert.equal(sectionRoofHeight({fly:'tent'}),1.58)
 assert.equal(sectionRoofHeight({}),1.97)
 assert.ok(mask.clipped(room.x,floor+h+.1,room.z))
 assert.ok(!mask.clipped(room.x,floor+.1,room.z))
 assert.ok(!mask.clipped(room.x,floor+2.5,room.z-room.d/2))
 assert.ok(mask.clipped(room.x,floor+1,room.z+room.d/2))
 camera.rotation.y=Math.PI;camera.updateMatrixWorld()
 mask.step(p,.016)
 assert.ok(mask.clipped(room.x,floor+1,room.z-room.d/2))
 assert.ok(!mask.clipped(room.x,floor+2.5,room.z+room.d/2))
 assert.match(shader.fragmentShader,/if\(sectionOrigin\.w<=0\.\)\{[\s\S]*?#if defined\(USE_INSTANCING\) && defined\(OUTDOOR_LOOSE\)[\s\S]*?foregroundSection\(1\.\);[\s\S]*?#endif[\s\S]*?return;/)
 assert.match(shader.fragmentShader,/if\(any\(greaterThan\(edge,pad\)\)\)return;[\s\S]*?foregroundSection\(weight\);/)
 // Close zoom changes only the colour relief blend; the same physical
 // section and doorway rules still govern the cursor and open footprint.
 camera.userData.shoulderWeight=.45;mask.step(p,.016)
 assert.equal(shader.uniforms.foregroundShoulder.value,.45)
 assert.match(shader.fragmentShader,/cover=mix\(cover,shoulderForeground\(vForegroundPoint\),foregroundShoulder\)/)
 assert.match(shader.fragmentShader,/smoothstep\(\.04,\.36,offset.z\)\*\(1.-smoothstep\(2.1,4.,offset.z\)\)/)
 assert.ok(!mask.clipped(room.x,floor+.1,room.z))
 camera.userData.shoulderWeight=1;mask.step(p,.016)
 assert.equal(shader.uniforms.foregroundShoulder.value,1)
 mask.end()
 assert.equal(shader.uniforms.foregroundShoulder.value,0)
 assert.equal(shader.uniforms.sectionOrigin.value.w,0)
 assert.equal(shader.uniforms.foregroundFocus.value.w,0)
 mask.reset()
 assert.equal(mask.clipped(room.x,floor+5,room.z),false)
})

test('sealed neighbor still bounds the active roof cutaway padding',()=>{
 const a={x:0,z:0,w:4,d:4,doorX:0,doorZ:2}
 const sealed={x:4.4,z:0,w:4,d:4,sealed:true}
 const scene=new Scene(),camera=new OrthographicCamera()
 camera.rotation.set(-.856,0,0,'YXZ');camera.updateMatrixWorld()
 const mask=cutaway(scene,null,null,{rooms:[a,sealed]},null,camera)
 const y=ground(a.x,a.z)+3.4
 mask.step({x:0,z:0,y:0},.5)
 assert.ok(mask.clipped(2.1,y,0),'active eave')
 assert.ok(!mask.clipped(2.5,y,0),'sealed neighboring roof edge')
 mask.end()
})
