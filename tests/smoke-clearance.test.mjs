import test from 'node:test'
import assert from 'node:assert/strict'
import {viewer} from './talon-viewer.mjs'
import {guns} from '../dist/arsenal.js'
import {compatible,fittings} from '../dist/rig.js'
import {mouthRig} from '../dist/cigarette-rig.js'
import {ironModes,freeModes} from '../dist/free-aim-presets.js'
import {Quaternion,Vector3} from '../dist/lib/three.module.min.js'

// Scan projected triangles in the same 360-line view as the equipment.
// Keep the rightmost cigarette edge and leftmost weapon edge on each row.
const v=new Vector3(),cache=new WeakMap()
function edge(root,eye,right){
 const rows=new Float32Array(360).fill(right?-Infinity:Infinity)
 root.traverseVisible(o=>{
  if(!o.isMesh||!o.material.visible||o.material.opacity===0||/jacket|glove|wrist|sleeve/i.test(o.name))return
  const g=o.geometry,p=g.attributes.position,ix=g.index
  let points=cache.get(g)
  if(!points)cache.set(g,points=new Float32Array(3*p.count))
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyMatrix4(eye.matrixWorldInverse)
   points[i*3]=v.x
   points[i*3+1]=v.y;points[i*3+2]=-v.z
  }
  const focal=180*eye.projectionMatrix.elements[5]
  function line(a,b){
   // Stocks and sleeves can straddle the near plane. Clip before dividing.
   let da=points[a+2],db=points[b+2]
   if(da<eye.near&&db<eye.near)return
   let ax=points[a],ay=points[a+1],bx=points[b],by=points[b+1]
   if(da<eye.near){
    const u=(eye.near-da)/(db-da)
    ax+=u*(bx-ax);ay+=u*(by-ay);da=eye.near
   }else if(db<eye.near){
    const u=(eye.near-db)/(da-db)
    bx+=u*(ax-bx);by+=u*(ay-by);db=eye.near
   }
   let y=180-focal*ay/da,end=180-focal*by/db
   if(Math.max(y,end)<0||Math.min(y,end)>=360||y===end)return
   const x=ax*focal/da,slope=(bx*focal/db-x)/(end-y)
   const stop=Math.min(359,Math.max(y,end))
   for(let j=Math.max(0,Math.ceil(Math.min(y,end)));j<=stop;j++){
    const at=x+(j-y)*slope
    rows[j]=right?Math.max(rows[j],at):Math.min(rows[j],at)
   }
  }
  const n=ix?.count??p.count
  for(let i=0;i<n;i+=3){
   const a=3*(ix?ix.getX(i):i),b=3*(ix?ix.getX(i+1):i+1),c=3*(ix?ix.getX(i+2):i+2)
   line(a,b);line(b,c);line(c,a)
  }
 })
 return rows
}
test('the burning cigarette stays left of every aimed weapon and compatible sight',async t=>{
 const {gun,eye,sample}=await viewer(t),smoke=mouthRig(eye)
 const stick=eye.getObjectByName('Smoking • mouth').children[0]
 for(const weapon of Object.keys(guns)){
  const optics=Object.keys(fittings).filter(k=>fittings[k][0]==='optic'&&compatible(weapon,k))
  for(const optic of [null,...optics]){
   const mounts=optic?{optic}:{}
   for(let k=0;k<20;k++)sample({weapon,mounts,dt:1/60})
   let gap=Infinity,when=''
   const pitch=new Quaternion(),horizontal=new Vector3(1,0,0)
   const axis=new Vector3(0,1,0),free={x:0,y:0,rig:new Quaternion()}
   // Centre, maximum left travel, then both left corners. Bow draw is
   // independent of aiming, so also check held and undrawn strings.
   for(const sweep of [0,1,2,3])for(const left of [89,60,44,20,5,.001]){
    let ads=0
    smoke(left,0,undefined,weapon)
    for(let frame=0;frame<42;frame++){
     ads+=(Number(frame>=1&&frame<22)-ads)*.3
     smoke(left,ads,1/60,weapon)
     const mix=Math.min(1,ads/.88)
     const yaw=freeModes.heavy[0]+((optic?0:ironModes.heavy[0])-freeModes.heavy[0])*mix*mix*(3-2*mix)
     free.x=sweep&&weapon!=='bow'?yaw*Math.PI/180:0
     free.rig.setFromAxisAngle(axis,free.x)
     if(sweep>=2&&free.x)free.rig.multiply(pitch.setFromAxisAngle(horizontal,(sweep===2?-1:1)*ironModes.heavy[1]*Math.PI/180))
     sample({weapon,ads,mounts,cover:{free,lift:0,side:0},bowDraw:weapon==='bow'&&sweep?(sweep===3?1-ads:sweep%2):ads,time:1+frame/60,dt:1/60,walk:.48,stride:frame*.18})
     const a=edge(stick,eye,true),b=edge(gun.receiver,eye,false)
     for(let y=0;y<360;y++)if(b[y]-a[y]<gap){gap=b[y]-a[y];when=left+'s frame '+frame+' row '+y}
    }
   }
   const label=weapon+' / '+(optic||'standard')
   t.diagnostic(label+' minimum clearance '+gap.toFixed(1)+' px')
   assert.ok(Number.isFinite(gap)&&gap>=3,label+' at '+when)
  }
 }
})
