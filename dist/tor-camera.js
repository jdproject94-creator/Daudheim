import {ward} from './atlas.js'
import * as T from './lib/three.module.min.js'

// Fixed security cameras. The square and both road approaches are covered
// from opposite sides, so the same patrol can pass through several shots.
const shots=[
 ['MARKET', -5.16,5.13,25.68, 5.07,1.46,19.75, 39],
 ['WARD',   3.47,4.31,32.67,ward.x,1.64,ward.z, 31],
 ['STAIR',   4.98,5.68,-27.5, 0,14,-72, 37],
 ['SOUTH',   6.48,5.26,40.16, 0,1.63,52, 44]
]
const channel=t=>Math.floor(t/7)%shots.length
const inRoom=eye=>eye.x>=8.39&&eye.x<=22.66&&eye.z>=15.9&&eye.z<=30.1
export const watchingSouth=(eye,t)=>inRoom(eye)&&shots[channel(t)][0]==='SOUTH'
const point=(...xyz)=>new T.Vector3(...xyz)
const X=8.97,Y=1.95,Z=17.42,angle=1.25
const ca=Math.cos(angle),sa=Math.sin(angle)
const pos=(u,v,w=0)=>point(X+ca*u+sa*w,Y+v,Z-sa*u+ca*w)

function housing(k){
 const metal=0x454b45,dark=0x181c1c,coated=0x242829
 const {box,rod,link,fire}=k
 function piece(u,v,d,w,h,z,c,m){
  const p=pos(u,v,d)
  box(p.x,p.y,p.z,w,h,z,c,m,angle)
 }
 // The screen sits on a cantilever, angled into the room.
 // Keep the boom close to the sloping bezel instead of blocking the
 // empty space in front of one corner with a single wide rectangle.
 const span=2.034/4,depth=.27
 for(let i=0;i<4;i++){
  const p=pos((i-1.5)*span,-.033,-.057)
  k.cameraBounds(p.x,p.y,p.z,span*ca+depth*sa,1.26,span*sa+depth*ca,true)
 }
 box(8.512,Y,Z,.112,.627,.302,metal)
 for(const s of [-1,1]){
  link(point(8.52,Y+s*.205,Z),pos(0,s*.205,-.15),.082,metal)
  piece(s*.985,-.025,-.016,.064,1.237,.172,coated)
  piece(0,.56*s,-.016,1.924,.073,.172,coated)
  for(const t of [-1,1])piece(s*.983,t*.561,.071,.022,.024,.011,0x9c995e)
 }
 piece(0,0,-.105,1.893,1.063,.173,dark)
 piece(0,0,.017,1.941,1.144,.089,dark)
 piece(0,-.612,-.028,1.939,.095,.173,coated)
 for(let i=-8;i<=8;i++)piece(i*.032,-.608,.061,.014,.045,.011,dark)
 for(let i=0;i<3;i++)piece(.603+i*.072,-.609,.065,.052,.021,.013,metal)
 piece(.889,-.608,.068,.031,.019,.017,0xf05537,fire)
 const cord=[pos(.731,-.527,-.151),pos(.731,-.789,-.153),point(8.81,1.03,16.74),point(8.7,.869,16.8)]
 for(let i=1;i<cord.length;i++){
  const a=cord[i-1],b=cord[i],p=a.clone().lerp(b,.5)
  k.cameraBounds(p.x,p.y,p.z,Math.abs(a.x-b.x)+.034,Math.abs(a.y-b.y)+.034,Math.abs(a.z-b.z)+.034)
  rod(a,b,.017,dark)
 }
}

function label(){
 const c=document.createElement('canvas');c.width=320;c.height=180
 const g=c.getContext('2d'),map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.NearestFilter;map.minFilter=T.LinearMipmapLinearFilter
 let key=''
 function write(i,clock){
  const id=i+' '+clock
  if(key===id)return
  key=id
  g.clearRect(0,0,320,180)
  g.fillStyle='#031516b8'
  g.fillRect(0,0,134,24);g.fillRect(250,0,70,24)
  g.fillRect(0,155,89,25)
  g.font='bold 17px monospace';g.fillStyle='#f3ffed'
  g.fillText(i<0?'TOR   //   08':'0'+(i+1)+'  '+shots[i][0],9,18)
  g.fillText(clock,260,18)
  if(i<0){
   g.textAlign='center';g.fillText('THE TOR   /   STANDBY',160,97);g.textAlign='left'
  }else{
   g.fillText('LIVE',31,173)
   g.fillStyle='#ff6037';g.fillRect(12,161,10,11)
  }
  g.fillStyle='#eaffff96'
  for(const [x,s] of [[10,1],[310,-1]])for(const [y,t] of [[34,1],[144,-1]]){
   g.fillRect(x,y,13*s,2*t);g.fillRect(x,y,2*s,11*t)
  }
  map.needsUpdate=true
 }
 write(-1,'--:--')
 return {map,write}
}

export function securityMonitor(root,k){
 housing(k)
 const captions=label(),camera=new T.PerspectiveCamera(41,16/9,.14,124)
 const display=new T.ShaderMaterial({
  uniforms:{picture:{value:null},titles:{value:captions.map},phase:{value:0}},
  vertexShader:`varying vec2 st;
  void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D picture,titles;
  uniform float phase;
  varying vec2 st;
  void main(){
   vec2 p=st*2.-1.;
   vec3 f=texture2D(picture,st).rgb;
   float luminance=dot(f,vec3(.22,.69,.09));
   float voltage=1.06*luminance/(luminance+.24);
   float hum=fract(st.y*.57-phase*.104);
   float line=1.-.12*step(.54,fract(st.y*90.))+.053*smoothstep(.79,1.,hum);
   float snow=fract(52.982*fract(dot(floor(st*vec2(256.,144.)),vec2(.06711,.00583))+phase*.001));
   vec3 signal=vec3(.53,.94,.86)*(voltage*line+.022+.026*snow)*(1.-.14*dot(p,p));
   vec4 text=texture2D(titles,st);
   gl_FragColor=vec4(mix(signal,text.rgb,text.a),1.);
   #include <colorspace_fragment>
  }`
 })
 const screen=new T.Mesh(new T.PlaneGeometry(1.876,1.055),display)
 screen.name='Tor watch • four-channel relay'
 screen.position.copy(pos(0,0,.069));screen.rotation.y=angle;root.add(screen)
 const frustum=new T.Frustum(),vp=new T.Matrix4()
 const normal=point(sa,0,ca),delta=point()
 let target,last=-Infinity
 return function update(scene,viewer,t,renderer,soft,clock,view){
  const eye=viewer.position
  if(!inRoom(eye))return
  display.uniforms.phase.value=t
  if(t>=last&&t-last<(soft?.55:.183))return
  viewer.updateMatrixWorld()
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(viewer.projectionMatrix,viewer.matrixWorldInverse))
  // A near, edge-on CRT can overlap the old sphere test while its entire
  // face is outside the view. Test the actual front plane and the projected
  // half extents of its four corners against each frustum plane.
  if(normal.dot(delta.subVectors(eye,screen.position))<=0)return
  for(const plane of frustum.planes){
   const n=plane.normal
   const extent=.938*Math.abs(n.x*ca-n.z*sa)+.5275*Math.abs(n.y)
   if(plane.distanceToPoint(screen.position)<-extent-.001)return
  }
  // Render the actual world, with no viewmodel, HUD or recursive sampling.
  // Cache one tiny frame between captures. No allocations for distant players.
  target??=new T.WebGLRenderTarget(256,144,{colorSpace:T.SRGBColorSpace,magFilter:T.LinearFilter,minFilter:T.LinearFilter})
  const i=channel(t)
  const [,x,y,z,tx,ty,tz,fov]=shots[i]
  camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.fov=fov;camera.updateProjectionMatrix()
  const before=renderer.getRenderTarget()
  screen.visible=false
  try{
   renderer.setRenderTarget(target)
   renderer.clear()
   view?.begin(camera)
   renderer.render(scene,camera)
  }finally{
   view?.end()
   renderer.setRenderTarget(before)
   screen.visible=true
  }
  display.uniforms.picture.value=target.texture
  captions.write(i,clock||'--:--')
  last=t
 }
}
