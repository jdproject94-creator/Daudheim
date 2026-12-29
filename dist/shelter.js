import {brush,blockMap} from './pigment.js'
import {footlocker} from './locker-model.js'
import * as T from './lib/three.module.min.js'
import {RoundedBoxGeometry} from './lib/RoundedBoxGeometry.js'
import {ease} from './sector.js'
const {PI,sin,cos,max,abs}=Math
export function shelter(scene,land){
 const room=land.rooms.find(r=>r.name==='Draugr lodging'),root=new T.Group()
 root.name='Draugr lodging • player furnishings'
 root.rotation.y=-PI/2;root.position.set(room.doorX,0,room.z);scene.add(root)
 let seed=814
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const tex=(width,height,paint)=>{
  const el=document.createElement('canvas');el.width=width;el.height=height
  paint(el.getContext('2d'),width,height)
  const m=new T.CanvasTexture(el)
  m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
  return m
 }
 const canvas=tex(512,512,(g,w,h)=>{
  g.fillStyle='#97896d';g.fillRect(0,0,w,h)
  for(let i=0;i<500;i++){g.fillStyle=i%2?'#352c222f':'#c1bd9938';g.fillRect(0,i,512,1);g.fillRect(i,0,1,512)}
  for(let x of [28,39,57,440,460,476]){g.fillStyle='#3c372b99';g.fillRect(x,0,6,512)}
  for(let i=0;i<3000;i++){g.fillStyle=i%2?'#15110b23':'#eee0b217';g.fillRect(r()*512,r()*512,1+r()*10,1+r()*4)}
 })
 blockMap(canvas,96)
 const basic=(color,map=null)=>brush(new T.MeshLambertMaterial({color,map}),'prop')
 const metal=basic(0x383330),pale=basic(0xcebd9d,canvas),wrap=basic(0x71705c,canvas)
 const cube=new T.BoxGeometry()
 function mesh(parent,geo,mat,x,y,z){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 function box(group,x,y,z,w,h,d,m,bevel=0){
  const o=mesh(group,bevel?new RoundedBoxGeometry(w,h,d,1,bevel):cube,m,x,y,z)
  if(!bevel)o.scale.set(w,h,d)
  return o
 }
 // Iron cot and an uneven quilt, lifted at the knees while the player sits up.
 const bed=new T.Group();root.add(bed);bed.position.set(2.17,0,7.45)
 const anchor=land.cot={x:room.doorX-bed.position.z,z:room.z+bed.position.x}
 land.walls.push({...anchor,y:0,w:2.2,d:1.11,h:.64})
 footlocker(root,land,bed,tex,room)
 const shadow=land.shadow(anchor.x,anchor.z,3.68,2.13)
 shadow.position.y=.067
 box(bed,0,.424,0,1.16,.11,2.27,metal)
 box(bed,0,.536,0,1.127,.184,2.24,pale,.05)
 box(bed,0,.683,.806,.84,.138,.481,pale,.065).rotation.y=.11
 for(let s of [-1,1]){
  for(let j of [-1,1])box(bed,s*.557,j<0?.382:.553,j*1.1,.041,j<0?.683:1,.041,metal)
  box(bed,0,s<0?.712:1.044,s*1.1,1.16,.052,.052,metal)
 }
 const quilt=new T.PlaneGeometry(1.32,1.74,20,26);quilt.rotateX(-PI/2)
 const verts=quilt.attributes.position,unfold=[]
 for(let i=0;i<verts.count;i++){
  let x=verts.getX(i),z=verts.getZ(i)
  const edge=max(0,abs(x)-.52)
  const h=.034*sin(32*x+z*6+sin(z*9+x*5))+.022*sin(23*z+7*x)+r()*.005
  const m=Math.exp(-((abs(x)-.196)**2)*48)
  verts.setX(i,x-edge*Math.sign(x)*.77)
  unfold.push([h-.15*(edge/.14)**1.45,m*(.14+.18*Math.exp(-((z-.08)**2)*11))])
 }
 const fabric=mesh(bed,quilt,wrap,0,.68,-.181);wrap.side=T.DoubleSide
 let lastCover=-1
 function cover(amount){
  if(amount===lastCover)return
  lastCover=amount
  for(let i=0;i<verts.count;i++)verts.setY(i,unfold[i][0]+unfold[i][1]*amount)
  quilt.computeVertexNormals();verts.needsUpdate=true
 }

 function update(t,cam){
  root.visible=cam.position.distanceTo(root.position)<24
  if(root.visible)cover(1-ease(13,14.37,t))
 }
 return {update}
}
