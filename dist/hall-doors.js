import * as T from './lib/three.module.min.js'
import {rng} from './sector.js'
import {drinkingHorn} from './eighth-horn.js'

const {abs,max,min}=Math
const leafWidth=.874,travel=.875,depth=.119
const track={y:2.447,w:.215,h:.133,d:3.636}
const signs=[-1,1]

// One painted pair per establishment. Both faces read correctly when the
// doors meet. Edge wear, lock plates and fasteners stay on the timber.
function paint(horn,boar){
 const canvas=document.createElement('canvas')
 canvas.width=192;canvas.height=256
 const g=canvas.getContext('2d'),r=rng(horn?721:948)
 const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)}
 const metal='#202325',gold='#cf9e61',dark='#140f10',ink=horn?'#782e24':'#30504c'
 function rivet(x,y){
  fill(dark,x-2,y-1,5,5);fill('#765a3d',x-2,y-2,4,4);fill(gold,x-1,y-2,3,1)
 }
 fill(dark,0,0,192,256)
 for(let i=0;i<8;i++){
  const x=i*24
  fill((horn?['#81432a','#6c3928','#925538']:['#475955','#4b645b','#3a5048'])[i%3],x+1,0,23,256)
  fill('#dda765',x+1,0,1,256)
  for(let j=0;j<126;j++){
   const y=r()*256
   fill(j%3?'#100d0d38':'#dbb48138',x+1+r()*22,y,1,2+42*r())
  }
  for(let j=0;j<5;j++)fill('#1a100fa0',x+3+r()*17,r()*256,1,9+r()*39)
 }
 for(let i=0;i<40;i++){
  fill('#160f0d0a',0,0,192,i)
  fill('#0b0e0f0c',0,256-i,192,i)
 }
 for(const y of [12,100,172,229]){
  fill('#100d0bbd',0,y,192,17);fill(metal,0,y,192,13)
  fill('#978673',0,y,192,1);fill('#583f30',0,y+10,192,2)
  for(let i=0;i<8;i++)rivet(12+24*i,y+6)
 }
 for(const x of [0,89,96,185]){
  fill(dark,x,0,7,256);fill(metal,x+1,0,5,256);fill('#716558',x+1,0,1,256)
  for(const y of [18,105,179,235])rivet(x+3,y)
 }
 for(const side of signs){
  const x=side<0?13:158
  fill(dark,x,118,21,47);fill(ink,x+2,120,17,43)
  for(let j=0;j<3;j++)fill(gold,x+4,129+9*j,13,3)
  const u=side<0?68:105
  fill(dark,u,115,19,47);fill('#655346',u+1,116,17,43);fill(metal,u+2,117,15,42)
  for(const y of [120,155])rivet(u+9,y)
 }
 if(horn)drinkingHorn(g,96,62,36)
 else g.drawImage(boar,388,0,156,160,62,27,68,70)
 for(let i=0;i<2700;i++)fill(i%3?'#0d0e1155':'#f4cf8a66',r()*192,r()*256,1+r()*3,1)
 fill(dark,95,0,2,256)
 fill('#ffffff',0,0,1,1)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false
 return new T.MeshLambertMaterial({map,vertexColors:true,flatShading:true})
}

// Bake the pull handles, track and cheek plates into their owner's mesh.
function fittings(mat,side){
 const pos=[],uv=[],colors=[],cube=new T.BoxGeometry().toNonIndexed()
 const {position:p,uv:t,normal:n}=cube.attributes
 function box(x,y,z,w,h,d,tint,painted=false){
  const col=new T.Color(tint)
  for(let i=0;i<p.count;i++){
   pos.push(x+w*p.getX(i),y+h*p.getY(i),z+d*p.getZ(i))
   const f=n.getX(i),face=painted&&f
   if(face)uv.push(((1-f*side)*48+.5+95*t.getX(i))/192,(.5+255*t.getY(i))/256)
   else uv.push(.5/192,255.5/256)
   const k=painted&&!face?.095:1
   colors.push(col.r*k,col.g*k,col.b*k)
  }
 }
 const steel=0x3b3935,rim=0xb48954
 if(side){
  box(0,1.229,0,depth,2.306,leafWidth,0xffffff,true)
  for(const s of signs){
   const z=-side*.267
   for(const y of [.997,1.215])box(s*.084,y,z,.069,.041,.073,steel)
   box(s*.117,1.106,z,.036,.263,.041,rim)
   box(s*.118,1.106,z,.041,.16,.045,0x664231)
   for(const y of [.236,2.207])box(s*.063,y,0,.014,.052,leafWidth-.01,steel)
  }
 }else{
  box(0,track.y,0,track.w,track.h,track.d,steel)
  for(const s of signs){
   box(s*.111,2.446,0,.026,.023,3.64,rim)
   box(s*.106,2.395,0,.036,.045,3.64,0x191b1c)
   box(0,2.441,s*1.774,.27,.212,.132,0x6b4333)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,a,stride] of [['position',pos,3],['color',colors,3],['uv',uv,2]])
  geo.setAttribute(key,new T.Float32BufferAttribute(a,stride))
 geo.computeVertexNormals();geo.computeBoundingSphere();cube.dispose()
 return new T.Mesh(geo,mat)
}

export function hallDoors(scene,land,sound){
 const doors=[]
 for(const room of land.rooms){
  const horn=room.name==='The Eighth Horn'
  if(!horn&&room.name!=='Feast Hall')continue
  const x=room.doorX+Math.sign(room.x-room.doorX)*.256,z=room.doorZ
  const point={x,y:1.14,z},mat=paint(horn,land.feastInk)
  const root=fittings(mat,0)
  root.name=room.name+' • sliding doors'
  root.position.set(x,0,z);scene.add(root)
  // The fixed track stays over the entrance when the leaves retract.
  ;(land.walls.cameraPanels??=[]).push({...track,x,z,y:track.y-track.h/2})
  const panels=signs.map(s=>{
   const mesh=fittings(mat,s)
   mesh.name=room.name+' • sliding panel'
   root.add(mesh)
   const span=travel+leafWidth
   const panel={z:z+s*leafWidth/2,d:leafWidth}
   const wall={x,z:z+s*span/2,w:depth,d:span,y:.076,h:2.306,panel,
    bindSlide(set){this.slide=set;set(panel.z,panel.d)}}
   land.walls.push(wall)
   return {s,mesh,wall}
  })
  // Only the moving rail can be interrupted. Fire the stop on contact.
  const pitch=horn?1.035:.965
  let t=0,goal=0,hold=0,busy=false,stopRail
  function quiet(){
   stopRail?.();stopRail=undefined
  }
  function pose(){
   const fraction=t*t*t*(10+t*(6*t-15))
   for(const {s,mesh,wall} of panels){
    mesh.position.z=s*(leafWidth/2+travel*fraction)
    wall.panel.z=z+mesh.position.z
    wall.slide?.(wall.panel.z,leafWidth)
   }
  }
  const occupied=a=>abs(a.x-x)<.68&&abs(a.z-z)<1.3
  function reset(p){
   quiet()
   t=goal=!p.inMessel&&occupied(p)?1:0
   busy=!!t;hold=3;pose()
  }
  function start(next){
   if(goal===next)return
   goal=next;hold=4
   quiet()
   const stop=sound.cue(goal?'hallSlide':'hallReturn',goal?.30:.29,pitch,0,point)
   if(typeof stop==='function')stopRail=stop
  }
  function update(p,dt,actors){
   busy=occupied(p)
   let request=false
   for(const a of actors){
    if(!(a.active&&a.hp>0||a.crossing&&a.alive||a.active&&a.mode)||abs(a.z-z)>1.35)continue
    if(occupied(a))busy=true
    if((a.ally||a.crossing||a.human||a.mode)&&abs(a.x-x)<1.88&&abs(a.z-z)<.97)request=true
   }
   if(request||busy&&t>0&&goal===0)start(1)
   if(busy||request)hold=4
   else if(t===1&&goal===1&&(hold-=dt)<=0)start(0)
   if(t===goal)return
   t=goal?min(1,t+dt/.78):max(0,t-dt/.78)
   pose()
   if(t===goal){
    quiet()
    sound.cue(goal?'hallBump':'hallStop',goal?.27:.395,pitch,0,point)
   }
  }
  const open=()=>start(1),close=()=>{if(!busy)start(0)}
  function focus(p){
   if(t!==goal||t&&busy||abs(p.z-z)>1.28)return
   const dx=x-p.x,dz=z-p.z
   if(abs(dx)>2.52||-Math.sin(p.yaw)*Math.sign(dx)<.44)return
   if(abs(dz+Math.cos(p.yaw)*abs(dx/Math.sin(p.yaw)))>1.13)return
   p.focus={what:'gate',text:(t?'Close':'Open')+'  /  '+room.name,use:t?close:open}
  }
  pose()
  doors.push({room,root,x,z,update,reset,focus,get closed(){return t===0},get amount(){return t}})
 }
 return {
  doors,
  reset(p){for(const door of doors)door.reset(p)},
  update(p,dt,actors){for(const door of doors)door.update(p,dt,actors)},
  focus(p){if(!p.inMessel&&!p.scene&&!p.opening&&!p.consume&&!p.skin)for(const door of doors)door.focus(p)}
 }
}

// Scope visibility to one draw, including independent monitor cameras.
// Nothing here changes AI activity, clocks, contact registration or physics.
export function hallView(entries,land,bar,emil,broker){
 const hidden=[],casters=[]
 const rooms=entries.doors.map(door=>{
  const {room}=door,horn=room.name==='The Eighth Horn'
  const min=new T.Vector3(room.x-room.w/2,0,room.z-room.d/2)
  const max=new T.Vector3(room.x+room.w/2,room.ridge-room.rise,room.z+room.d/2)
  const bounds=new T.Box3(min,max)
  const opening=new T.Box3().setFromCenterAndSize(new T.Vector3(door.x,1.22,door.z),new T.Vector3(.68,2.64,2.04))
  return {door,bounds,opening,inner:bounds.clone().expandByScalar(-.15),
   occupants:horn?[bar.inside,emil]:[land.feast,broker.root,broker.shadow]}
 })
 const outside=[...land.outdoors,bar.yard]
 let current
 function hide(root,casts=false){
  if(!root.visible)return
  root.visible=false;hidden.push(root)
  if(casts)casters.push(root)
 }
 function begin(eye,frustum){
  current=null
  for(const {door,bounds,inner,opening,occupants} of rooms){
   // Both cells are live throughout movement, even for a sliver of light.
   // Keep both sides close to the threshold and on roof/lean transitions.
   if(abs(eye.x-door.x)<.54&&abs(eye.z-door.z)<1.3)continue
   if(!door.closed&&(!frustum||frustum.intersectsBox(opening)))continue
   if(inner.containsPoint(eye))current=bounds
   else if(bounds.distanceToPoint(eye)>.18)for(const obj of occupants)hide(obj,!door.closed)
  }
  if(current){
   for(const root of outside)hide(root,true)
   for(const {bounds,door} of rooms)if(current!==bounds)hide(door.root,true)
  }
  return !!current
 }
 // Moving shadows can still reach through a doorway behind the camera.
 // Restore those casters for the scheduled light pass after list construction.
 function shadowPass(show){
  for(const obj of casters){
   obj.visible=show
   if(show&&!obj.isMesh)obj.updateMatrixWorld(true)
  }
 }
 function end(){
  for(const obj of hidden)obj.visible=true
  hidden.length=casters.length=0;current=null
 }
 return {begin,end,shadowPass,intersects:s=>current.intersectsSphere(s)}
}
