import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {arms} from '../dist/inspect-arms.js'

// B.8 uses separate folded panels. Test the actual seam pairs rather than
// counting boundary edges across the hidden contact-driver geometry.
function checkHand({geometry,userData},label){
 const {position:p,uv}=geometry.attributes
 const {uvPairs,wristRows}=userData
 assert.ok(uvPairs.length&&wristRows.length,label+' missing seam map')
 for(const [a,b] of uvPairs){
  const gap=Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b),p.getZ(a)-p.getZ(b))
  assert.ok(gap<1e-4,label+' split leather seam '+a+' '+b+' '+gap)
  assert.ok(Number.isFinite(uv.getY(a))&&Number.isFinite(uv.getY(b)))
 }
 const wrist=wristRows[0]
 assert.ok([6,8].includes(wrist.length),label+' cuff ring')
 const row=wrist.map(i=>[p.getX(i),p.getY(i),p.getZ(i)])
 const mean=row.reduce((s,v)=>s.map((x,i)=>x+v[i]/row.length),[0,0,0])
 for(const v of row)assert.ok(Math.hypot(...v.map((x,i)=>x-mean[i]))<3.85,label+' cuff fit')
}

test('Both B.8 gloves keep closed seams through grip and release',async t=>{
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 const ctx=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
  createLinearGradient:()=>ctx,createRadialGradient:()=>ctx,measureText:()=>({width:20})
 },{get:(o,k)=>o[k]??(()=>{})})
 const prev=globalThis.fetch
 globalThis.fetch=async url=>new Response(await readFile(url))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 t.after(()=>{globalThis.fetch=prev;delete globalThis.document})
 for(const id of ['stk47','val','pm','knife']){
  const rig=await arms.find(a=>a.id==='gun-'+id).create()
  for(const clip of id==='knife'?['Held','Slash','Thrust','Stab','Combo','Double cut']:['Held','Aim','Reload','Empty reload']){
   const duration=rig.clips[clip]
   for(let i=0;i<=(duration?8:0);i++){
    rig.pose(clip,duration*i/8)
    const seen=[]
    rig.root.traverseVisible(node=>{
     if(node.isMesh&&node.userData.b8){
      checkHand(node,[id,clip,i,node.name].join(' '))
      seen.push(node.userData.side)
     }
    })
    assert.deepEqual(seen.sort(),[-1,1])
   }
  }
 }
})
