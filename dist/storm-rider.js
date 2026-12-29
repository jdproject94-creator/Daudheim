import {sighting} from './footage-sight.js'
// A cut-paper apparition, only two quads. Their frame in the sky is
// established once, so turning away can actually lose sight of the rider.
import * as T from './lib/three.module.min.js'
import {frontPeriod} from './sector.js'

const {sin,cos,min,max,sqrt,PI,floor}=Math,turn=2*PI
const night='#08121c',coal='#102032',pelt='#527080',silver='#a1c7c9',fire='#ffcd90',ice='#dcffff'
const fade=(a,b,v)=>{const u=min(1,max(0,(v-a)/(b-a)));return u*u*(3-2*u)}
const duration=3.56

function sheet(scene,w,h,tag){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapNearestFilter;map.generateMipmaps=true
 const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
  map,fog:false,transparent:true,depthWrite:false,side:T.DoubleSide
 }))
 mesh.material.forceSinglePass=true
 mesh.renderOrder=-12 // drawn behind the translucent rain and vapour
 mesh.name=tag
 scene.add(mesh)
 const g=c.getContext('2d')
 function path(points){
  g.beginPath();g.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
 }
 function shape(col,...points){
  path(points);g.closePath();g.fillStyle=col;g.fill()
 }
 function line(col,width,...points){
  path(points);g.strokeStyle=col;g.lineWidth=width;g.stroke()
 }
 function ring(x,y,r,width,col){
  g.beginPath();g.arc(x,y,r,0,turn);g.lineWidth=width;g.strokeStyle=col;g.stroke()
 }
 function glow(x,y,r,tint){
  const l=g.createRadialGradient(x,y,0,x,y,r)
  l.addColorStop(0,tint);l.addColorStop(.39,tint+'7d');l.addColorStop(1,tint+'00')
  g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r)
 }
 return {mesh,g,shape,line,ring,glow,clear(){
  g.clearRect(0,0,w,h)
  map.needsUpdate=true
 }}
}

function team(art,x,y,phase,far){
 const {g,shape,line,glow}=art
 const r=far?.9:1
 const hair=far?'#263a4a':'#162738',hide=far?'#4a6574':'#293f4f'
 g.save();g.translate(x,y-2.45*sin(phase+.32));g.scale(r,r)
 g.rotate(.052*sin(phase-1)-.052)
 // Hip and shoulder anchor each three-part leg. Swing, extension, tuck,
 // then the hoof sweeps back with the ground before the next stride.
 function leg(front,back){
  const q=phase+(front?0:PI-.27)+(back?.94:0)
  const h=front?12:-13,k=sin(q),tuck=max(0,-k)
  const dx=17*cos(q)+(front?3:-4),dy=17+4*k-7*tuck
  const d=sqrt(dx*dx+dy*dy)
  const bend=(front?1:-1)*sqrt(max(1,13*13-d*d*.25))/d
  const elbow=h+dx*.5+dy*bend,heel=dy*.5-dx*bend
  const foot=h+dx,drop=dy+4-4*tuck,tip=foot+(front?2:3)-6*tuck
  const c=back?night:coal
  line(c,6.1,h,0,elbow,heel,foot,dy)
  line(c,5,foot,dy,tip,drop)
  if(!back)line(hair,1.3,h+1,-1,elbow+1,heel-1,foot+1,dy-1)
  shape(c,tip-2,drop-2,tip+1,drop-2,tip+4,drop+2,tip-2,drop+2)
  line(back?pelt:ice,1.3,tip-1,drop+2,tip+4,drop+2)
 }
 leg(true,true);leg(false,true)
 shape(night,-15,-9,11,-10,20,-19,26,-16,21,1,12,6,-7,10,-18,5,-20,-3,-26,-6,-27,-13,-20,-8)
 leg(true,false);leg(false,false)
 shape(hair,-19,-6,-13,-10,5,-9,21,-19,26,-14,16,0,4,5,-4,6,-11,2,-18,3,-15,-2)
 shape(hide,-22,-7,-13,-11,6,-10,23,-22,21,-15,11,-7,4,-3,7,-8,-9,-6,-15,-3,-12,-7)
 line(ice,1.5,-18,-9,-12,-11,6,-10,19,-17)
 shape(coal,6,-10,12,-14,17,-1,12,5)
 line(fire,1.65,9,-12,14,1)
 // The long, backward-sweeping horns have a split silhouette even at
 // the small angular size of the team against the sky.
 g.translate(22,-17+1.4*sin(phase-.9));g.rotate(.057*cos(phase))
 shape(night,4,-6,10,-9,9,-4,14,3,12,7,9,7,6,15,3,5,-5,0,-12,-6,-3,-6)
 shape(hide,-3,-6,4,-10,10,-3,14,2,10,5,6,1,4,10,2,5,-2,2)
 shape(hair,1,-2,5,-3,9,2,5,3,3,7,-1,1)
 shape(night,10,2,14,1,14,5,10,6)
 for(let i=0;i<2;i++){
  g.save();g.translate(3*i,-2*i);g.rotate(.23*i)
  shape(night,-2,-4,-6,-12,-12,-15,-22,-16,-30,-12,-21,-20,-12,-20,-3,-16,4,-7)
  line(i?night:hide,3,-29,-13,-21,-19,-12,-19,-3,-15,4,-7)
  g.restore()
 }
 line(night,2.5,3,-2,8,-1)
 line(fire,1.7,5,-2,7,-2)
 if(!far)glow(6,-2,4,'#ffbf67')
 g.restore()
}

function carriage(art,u){
 const {g,shape,line,ring,glow}=art
 // The wheels spin independently of the bounce of the sprung cart.
 const stride=u*turn*2.12,bob=1.57*sin(2*stride),gust=sin(11*u)
 art.clear()
 g.save()
 // Backlight the silhouette with a faint break in the cloud.
 g.globalAlpha=.3+.055*sin(11*u)
 glow(144,76,86,'#9eb7cf')
 glow(221,69,64,'#93adbc')
 for(let i=0;i<29;i++){
  const n=(u*(1.14+.091*(i%4))+i*.38197)%1
  const x=112-103*n,y=98+16*sin(7*i)+10*n*sin(i*3+u*5)
  g.globalAlpha=(1-n)*.75
  line(i%5?ice:fire,1+i%2,x,y,x+6+i%7,y+1.5)
 }
 g.globalAlpha=1
 const ay=83+bob
 team(art,239,65,stride+.82,true)
 line(night,3.8,131,ay,188,78,241,66)
 line(night,2.5,133,67,188,71,255,50)
 line(silver,1,133,65,188,69,255,49)
 line(night,4,121,ay+6,182,90,191,91)
 line(fire,1.4,124,ay+5,179,89,191,90)
 team(art,184,94,stride,false)
 line(night,2,133,66,168,77+gust*2,205,77)
 line(fire,1.2,133,65,168,76+gust*2,205,76)
 g.save();g.translate(113,ay)
 // Wind ripples along the hem, rather than moving the cape as one flap.
 const hem=(n)=>-15+9*sin(10*u-.73*n)+.14*n
 shape('#283d52',5,-31,-12,-34,-32,hem(1)-10,-59,hem(2)-5,-46,hem(3),-65,hem(4)+5,-39,hem(5)+4,-50,hem(6)+9,-24,hem(7)+9,-9,2)
 shape('#52748e',2,-31,-15,-36,-34,hem(1)-10,-55,hem(2)-6,-28,hem(2),-23,-18)
 line(fire,1.65,0,-34,-15,-36,-34,hem(1)-10,-55,hem(2)-6)
 shape(night,-12,-32,-1,-35,14,-25,25,-20,23,-14,11,-15,6,-4,16,5,-15,6,-11,-17,-20,-26)
 shape(pelt,-11,-32,1,-35,10,-29,3,-24,0,-12,-5,-18)
 shape(silver,8,-27,15,-23,24,-20,21,-17,12,-19)
 line(fire,2,-12,-12,6,-14)
 // White hide at the shoulders and an old ring brooch.
 shape(silver,-17,-35,-8,-39,5,-36,4,-29,-2,-31,-6,-26,-9,-30,-13,-29)
 line(ice,1.6,-17,-35,-8,-39,1,-38)
 ring(-5,-31,3.4,2.2,night);ring(-5,-31,2.3,1.8,fire)
 // A windblown red beard, unhelmed head and a short forged hammer.
 shape('#863d2c',-4,-41,4,-46,12,-43,13,-39,16,-35,13,-34,13,-23,6,-20,8,-28,-2,-31,-18,-30,-9,-37)
 shape('#e69751',-14,-38,0,-44,8,-46,14,-42,6,-41,-4,-37)
 shape(fire,5,-40,12,-41,15,-36,10,-35,12,-32,8,-32)
 line(ice,1.7,9,-38,12,-38)
 shape('#c47845',5,-33,13,-33,17,-23,14,-24,14,-19,9,-24)
 line(fire,1.5,9,-33,13,-29,13,-26)
 g.save();g.translate(-13,-28);g.rotate(.09*gust+.22)
 line(night,8,1,0,-8,-6,-8,-18);line(silver,3,-1,-1,-9,-7,-9,-17)
 line(fire,2,-6,-10,-11,-10);line(night,4,-8,-11,-10,-33)
 glow(-10,-33,15,'#94c6d4')
 shape(night,-23,-36,-16,-42,-11,-41,0,-41,3,-35,2,-25,-21,-25)
 line(ice,2,-20,-34,-15,-39,-1,-39,1,-37)
 line(fire,2,-12,-37,-12,-28)
 g.restore()
 // Bronze rim, clinker boards and opening at the raised prow.
 shape(night,-28,-10,-14,-7,13,-8,27,-17,30,-23,34,-21,31,-8,23,5,-18,8,-25,1)
 line(fire,2.4,-28,-10,-15,-7,13,-8,27,-17,30,-23,35,-21)
 line(pelt,3,-22,-3,18,-3,27,-10)
 g.restore()
 g.save();g.translate(113,100+bob*.57);g.rotate(u*8.64)
 for(let j=0;j<4;j++){
  g.rotate(PI*.25)
  line(night,3,-16,0,16,0)
  line(pelt,1,-16,-1,16,-1)
 }
 ring(0,0,16,5,night);ring(0,0,14,1.5,fire);ring(0,0,18,1.48,silver)
 ring(0,0,3,5,night);ring(0,0,2,2,fire)
 g.restore()
 // Branching light bleeds into the slipstream from the axle.
 for(let i=0;i<2;i++){
  const dy=i?5:0
  line(i?ice:fire,1.32,108,115,83,116+dy,76,119+gust*4,61,116,52,120+dy,25,121-gust*5)
 }
 g.restore()
}


function breach(art,age,leaving){
 const {g,glow,line}=art
 art.clear()
 const f=age/.68,h=fade(0,.14,f)*(1-fade(.31,1,f))
 if(h<=0)return
 g.save()
 g.globalAlpha=h
 glow(95,96,96,leaving?'#ffc995':'#98cefc')
 glow(95,96,57,'#efffff')
 const fork=[95,1,85,28,104,52,89,54,103,71,91,95,99,120,85,127,86,149,71,178]
 line('#70cdff',6,...fork);line(ice,2.9,...fork)
 line(ice,1.7,94,57,75,65,62,61,44,79,35,75,14,95)
 line(ice,1.35,98,118,119,114,124,127,144,128,178,159)
 for(let i=0;i<16;i++){
  const a=i*2.4,r=(56-i%4*6)*f,w=1.84*(1-f)
  line(ice,w,95+cos(a)*r,96+sin(a)*r,95+cos(a)*(r+6),96+sin(a)*(r+6))
 }
 g.restore()
}

// All weather cycles have one thunder front. Record even a failed roll so
// repeatedly looking up, opening the map or reloading can't farm sightings.
export function stormRider(scene,cam,sound,random=Math.random,phys){
 let film,cart,gate,active=false,start,side,span,alt,size,lastFrame,beat
 const basis=new T.Quaternion()
 function reset(){
  if(cart)cart.mesh.visible=gate.mesh.visible=false
  active=false
 }
 function position(mesh,x,y,scale,flip=1){
  // Travel around a distant arc inside the 192 m far plane, even when
  // the player turns to track a lightning fork at either end.
  const depth=171
  const q=depth/sqrt(depth*depth+x*x+y*y)
  mesh.position.set(x*q,y*q,-depth*q).applyQuaternion(basis).add(cam.position)
  scale*=q
  mesh.quaternion.copy(basis)
  mesh.scale.set(scale*flip,scale*mesh.material.map.image.height/mesh.material.map.image.width,1)
 }
 function update(p,t,dt,room){
  if(p.inMessel||p.fall||p.opening||p.scene||p.climate.storm<.5){reset();return}
  if(!active){
   if(dt<=0||room||p.pitch<.28||p.afloat>.85||!p.cacheState)return
   const cycle=floor(p.elapsed/frontPeriod)
   if(p.cacheState.stormSeen===cycle)return
   p.cacheState.stormSeen=cycle
   const sample=random()
   if(sample>=.10)return
   // The same draw selects travel direction. Allocate textures on first
   // sighting, keeping the other nine storms out of the draw list entirely.
   side=sample<.05?1:-1
   if(!cart){
    cart=sheet(scene,320,160,'Storm • goat team')
    gate=sheet(scene,192,192,'Storm • lightning seam')
   }
   basis.copy(cam.quaternion)
   const h=171*Math.tan(cam.fov*PI/360),w=h*cam.aspect
   size=min(26.8,.222*h,.32*w)
   span=min(77,.56*w)
   alt=h*max(.042,.457-.309*(p.pitch-.28))
   active=true;start=t;lastFrame=beat=-1
   film=sighting('rider',cycle)
  }
  const age=t-start
  if(age<0||age>duration+.56){reset();return}
  const u=min(1,max(0,(age-.15)/duration)),phase=floor(age*24)
  const mix=2*u-1
  const x=side*span*mix,y=alt+size*(.17*(1-mix*mix)+.07*mix)
  // The team clears the first fork and runs into the second. Both forks
  // stay fixed in the sky, not attached to the moving chariot.
  const arrival=age<.68,flash=arrival?age:age-duration+.12
  gate.mesh.visible=flash>=0&&flash<.68
  if(gate.mesh.visible){
   const edge=arrival?-1:1
   gate.mesh.material.opacity=.69
   position(gate.mesh,edge*side*span,alt+size*.07*edge,size*1.02,edge*side)
   if(phase!==lastFrame)breach(gate,flash,!arrival)
  }
  cart.mesh.visible=u>0&&u<1
  if(cart.mesh.visible){
   const dissolve=fade(0,.08,u)*(1-fade(.92,1,u))
   const scale=(1-.16*mix*mix)*(.24+.76*dissolve)
   position(cart.mesh,x,y,size*scale,side)
   cart.mesh.rotateZ(side*(.07-.16*mix+.012*sin(age*8)))
   cart.mesh.material.opacity=.87*dissolve
   // Only the visible chariot counts. The flash can appear behind a roof.
   film(p,dt,cam,phys,!room&&dissolve>.5?cart.mesh.position:null,180)
   if(phase!==lastFrame)carriage(cart,age)
   const stamp=floor(age*4.24)
   if(stamp!==beat&&!room){
    // Quiet pairs of axle knocks set against the existing storm ambience.
    sound?.cue?.('boot:wood'+(stamp%2),.013*dissolve,stamp%2?.67:.59,side*mix*.65)
   }
   beat=stamp
  }
  lastFrame=phase
 }
 return {update,reset}
}
