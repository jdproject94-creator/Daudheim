import {EYE_FOV} from './viewmodel.js'
import {stairStage} from './stair-stage.js'
import * as T from './lib/three.module.min.js'

const clamp=T.MathUtils.clamp, V=()=>new T.Vector3(),PI=Math.PI
const presets={
 Studio:[0xddeaff,0xb8a88d,2.14,0xffedda,2.37,0x99ceff,3.4,'#536975','#10181f'],
 Dusk:[0xa9caff,0x725140,1.23,0xc1d9ff,1.65,0xff8840,4.7,'#374354','#0c1019'],
 Neutral:[0xffffff,0xffffff,2.92,0xffffff,.42,0xffffff,.26,'#767776','#292c30']
}
function backdrop(){
 const uniforms={bright:{value:new T.Color()},edge:{value:new T.Color()},aspect:{value:1}}
 const scene=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms,
  vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}',
  fragmentShader:`
   varying vec2 p;
   uniform vec3 bright,edge;
   uniform float aspect;
   void main(){
    vec2 q=vec2(p.x*pow(aspect,.54),p.y-.15);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    gl_FragColor=vec4(mix(edge,bright,exp(-2.34*dot(q,q))),1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=.027*grain;
   }`
 }))
 quad.frustumCulled=false;scene.add(quad)
 return {scene,quad,uniforms}
}

// Faded grid and registration marks centered under the visible mesh.
function platform(){
 const surface=document.createElement('canvas')
 surface.width=surface.height=1536
 const g=surface.getContext('2d')
 g.translate(768,768)
 g.strokeStyle='#bad6d94a';g.lineWidth=1.3
 for(let i=-768;i<=768;i+=64){
  g.beginPath();g.moveTo(i,-768);g.lineTo(i,768);g.moveTo(-768,i);g.lineTo(768,i);g.stroke()
 }
 const fade=g.createRadialGradient(0,0,175,0,0,765)
 fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0')
 g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(-768,-768,1536,1536)
 g.globalCompositeOperation='source-over'
 const shade=g.createRadialGradient(0,0,0,0,0,240)
 shade.addColorStop(0,'#01060ce6');shade.addColorStop(.4,'#03080c99');shade.addColorStop(1,'#01060b00')
 g.fillStyle=shade;g.fillRect(-240,-240,480,480)
 g.lineWidth=2
 for(let i=0;i<120;i++){
  g.strokeStyle=i%30?'#cde0de7a':'#f59959'
  g.beginPath();g.moveTo(0,260);g.lineTo(0,i%30?i%5?266:274:285);g.stroke();g.rotate(PI/60)
 }
 g.beginPath();g.arc(0,0,254,0,PI*2);g.stroke()
 const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const floor=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 floor.rotation.x=-PI/2
 return floor
}

function measure(root,box){
 root.updateMatrixWorld(true)
 const local=new T.Box3()
 let triangles=0
 root.traverseVisible(o=>{
  if(!o.isMesh||o.material?.visible===false||o.material?.opacity===0)return
  const g=o.geometry
  if(!g?.attributes.position)return
  if(o.isSkinnedMesh||o.isInstancedMesh){
   o.skeleton?.update()
   o.computeBoundingBox()
   local.copy(o.boundingBox)
  }else{
   if(!g.boundingBox)g.computeBoundingBox()
   local.copy(g.boundingBox)
  }
  if(!local.isEmpty())box.union(local.applyMatrix4(o.matrixWorld))
  triangles+=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)*(o.isInstancedMesh?o.count:1)/3
 })
 return Math.round(triangles)
}

export function createStage(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.autoClear=false
 const scene=new T.Scene(),ground=new T.Scene(),camera=new T.PerspectiveCamera()
 const sky=backdrop(),steps=stairStage(),floor=platform(),key=new T.DirectionalLight(),rim=new T.DirectionalLight(),fill=new T.HemisphereLight()
 const edges=new T.MeshBasicMaterial({color:0xffd5a4,wireframe:true,side:T.DoubleSide})
 scene.add(fill,key,rim);ground.add(floor,steps.mesh)
 const center=V(),pan=V(),size=V(),eye=V(),side=V(),up=V()
 let model,action,yaw=0,pitch=0,zoom=1,fit=1,fpv=false,aspect=1,frame=new T.Box3()
 function light(name){
  const [top,bottom,a,warm,b,cold,c,middle,edge]=presets[name]
  fill.color.set(top);fill.groundColor.set(bottom);fill.intensity=a
  key.color.set(warm);key.intensity=b;rim.color.set(cold);rim.intensity=c
  sky.uniforms.bright.value.set(middle);sky.uniforms.edge.value.set(edge)
 }
 function basis(y,p){
  eye.set(Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p))
  side.set(Math.cos(y),0,-Math.sin(y))
  up.crossVectors(eye,side)
 }
 function frameView(){
  if(!model||frame.isEmpty())return
  frame.getCenter(center);frame.getSize(size)
  const scale=Math.max(size.x,size.y,size.z,.001)
  floor.position.set(center.x,(model.groundY??frame.min.y)-.004*scale,center.z)
  floor.scale.setScalar(Math.max(size.x,size.z,size.y*.55)*3.85)
  const detail=model.views?.[action]
  if(detail?.at){
   center.set(...detail.at)
   fit=detail.distance/Math.min(1,aspect/(detail.aspect??1))
   return
  }
  const tan=Math.tan(PI/12)
  basis(detail?.yaw??model.yaw??.36,detail?.pitch??model.pitch??.16)
  fit=0
  for(let i=0;i<8;i++){
   const v=V().set(i&1?size.x:-size.x,i&2?size.y:-size.y,i&4?size.z:-size.z).multiplyScalar(.5)
   fit=Math.max(fit,v.dot(eye)+Math.max(Math.abs(v.dot(up))/.79,Math.abs(v.dot(side))/(aspect*.84))/tan)
  }
  fit=Math.max(scale*1.33,fit)
 }
 function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight)
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7,2300/Math.max(w,h)))
  renderer.setSize(w,h,false)
  aspect=w/h;sky.uniforms.aspect.value=aspect
  if(model?.firstPerson)model.root.aspect=aspect
  frameView()
 }
 function reset(){
  const detail=model?.views?.[action]
  yaw=detail?.yaw??model?.yaw??.36;pitch=detail?.pitch??model?.pitch??.16;zoom=1;pan.setScalar(0);fpv=false
 }
 function remove(){
  if(model)scene.remove(model.root)
  model=null;frame.makeEmpty();reset()
 }
 function show(next,clip){
  if(model!==next){remove();model=next;scene.add(next.root);reset()}
  const refit=model.views&&clip!==action
  action=clip
  if(refit)reset()
  if(!model.firstPerson||model.orbitOnly?.includes(action))fpv=false
  if(model.firstPerson)model.root.aspect=aspect
  const duration=model.clips?.[clip]||0
  frame.makeEmpty()
  // Sample the full action once. The camera stays fixed through a lunge or reload.
  if(duration)for(const f of [.24,.5,.78,1]){
   model.pose(clip,f*duration,0);measure(model.root,frame)
  }
  model.pose?.(clip,0,0)
  const count=measure(model.root,frame)
  if(frame.isEmpty()||!Number.isFinite(frame.max.length())||frame.min.equals(frame.max))throw Error('No visible model geometry for '+clip)
  if(model.headroom)frame.max.y+=model.headroom
  frameView()
  return count
 }
 function render(time,dt=0){
  camera.aspect=aspect
  renderer.clear()
  renderer.render(sky.scene,camera)
  if(!model)return
  model.pose?.(action,time,dt)
  if(fpv){
   camera.position.setScalar(0);camera.quaternion.identity()
   camera.fov=model.eyeFov??EYE_FOV;camera.near=.01;camera.far=6
  }else{
   basis(yaw,pitch)
   // Keep depth precision on the raised embroidery and narrow rail edges as the orbit changes.
   camera.fov=30;camera.near=.04*fit/zoom;camera.far=fit*30
   const target=V().copy(center).add(pan)
   camera.position.copy(target).addScaledVector(eye,fit/zoom)
   camera.lookAt(target)
  }
  camera.updateProjectionMatrix()
  key.position.set(-3,5,4).applyQuaternion(camera.quaternion)
  rim.position.set(3,3,-4).applyQuaternion(camera.quaternion)
  const stairs=steps.update(action,time)
  floor.visible=!stairs&&!model.hidePlatform
  if(!fpv&&(stairs||camera.position.y>floor.position.y)){
   floor.material.opacity=clamp((camera.position.y-floor.position.y)/fit*5,0,1)
   renderer.render(ground,camera)
  }
  renderer.render(scene,camera)
 }
 function drag(x,y,move){
  if(fpv)return
  if(move){
   basis(yaw,pitch)
   const d=fit/zoom*2*Math.tan(PI/12)/canvas.clientHeight
   pan.addScaledVector(side,-x*d).addScaledVector(up,y*d)
  }else{
   yaw-=x*.009;pitch=clamp(pitch+y*.009,-1.548,1.548)
  }
 }
 function destroy(){
  remove();steps.dispose();floor.material.map.dispose();edges.dispose()
  for(const mesh of [floor,sky.quad]){mesh.material.dispose();mesh.geometry.dispose()}
  renderer.dispose();renderer.forceContextLoss()
 }
 light('Studio');resize()
 return {light,show,render,drag,resize,reset,remove,destroy,
  wire(enabled){scene.overrideMaterial=enabled?edges:null},
  first(enabled){fpv=enabled},
  zoom(factor){if(!fpv)zoom=clamp(zoom*factor,.28,18)},
  get fpv(){return fpv},
  get zoomLevel(){return zoom}
 }
}
