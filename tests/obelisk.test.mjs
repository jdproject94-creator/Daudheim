import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fresh} from '../dist/gear.js'
import {conditions} from '../dist/sector.js'
import {initRun} from '../dist/orders.js'
import {holdings,redeem,intakeScreen} from '../dist/intake.js'
import {personalTape,tapes} from '../dist/field-tapes.js'
import {crossingHint,crossingNotice} from '../dist/briefing.js'
import {aisle} from '../dist/homecoming.js'
import {atStone,entersStone,stone} from '../dist/crossing.js'
import {obelisk} from '../dist/obelisk.js'
import {monument} from '../dist/monument.js'
import {record,archiveSize} from '../dist/threshold.js'
import {readArchive} from '../dist/landmarks.js'
import {records,trails,recordingNote} from '../dist/recordings.js'

function player(){
 const p=fresh()
 initRun(p)
 return Object.assign(p,{...aisle,elapsed:0,climate:conditions(0),ledger:[]})
}

test('a new hire has no payment or recording prompt at the bar',()=>{
 const p=player()
 assert.equal(p.gear.val,'stk47')
 assert.equal(crossingHint({...p,opening:true}),'')
 assert.equal(p.credits,0)
 assert.equal(holdings(p).count,0)
 assert.equal(crossingHint(p),'')
 Object.assign(p,{x:0,z:stone.z+12,firstTape:1})
 assert.ok(atStone(p).approaching)
 assert.equal(crossingHint(p),'tape')
 assert.match(crossingNotice(crossingHint(p)),/footage.*Messel Pit.*trailer.*900/)
 p.z=stone.z+24
 assert.equal(crossingHint(p),'')
 p.z=stone.z+4
 p.firstTape=2
 assert.equal(crossingHint(p),'home')
 assert.doesNotMatch(crossingNotice(crossingHint(p)),/tape|900/)
})

test('only inward steps in the north and south openings cross in both worlds',()=>{
 const p=player()
 for(const inMessel of [true,false])for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const d=monument.apron+.32
  Object.assign(p,{inMessel,x:stone.x+u*d,z:(inMessel?0:stone.z)+v*d})
  assert.equal(atStone(p).near,true)
  assert.equal(entersStone(p,0,0),false)
  assert.equal(entersStone(p,u*.1,v*.1),false)
  assert.equal(entersStone(p,v*.1,-u*.1),false)
  assert.equal(entersStone(p,-u*.1,-v*.1),v!==0)
  assert.equal(entersStone({...p,opening:true},-u*.1,-v*.1),false)
 }
})

test('the optional archive explains the two routes, Falk and the Draugr without a quest',()=>{
 const pages=Array.from({length:archiveSize},(_,i)=>record(player(),i)).join(' ')
 assert.match(pages,/Walk into the Obelisk/)
 assert.match(pages,/gone missing in Daudheim/)
 assert.match(pages,/nine full days/)
 assert.match(pages,/Altland records them as deceased/)
 assert.match(pages,/work independently/)
 assert.doesNotMatch(pages,/glove|touch|time loss|lost time|bounty|data-do="cross|turn in your tape/i)
})

test('the personal tape pays once at the trailer, including after trying an expired button',()=>{
 const p=player()
 p.firstTape=1
 assert.equal(redeem(p,personalTape.id),undefined)
 assert.equal(p.credits,0)
 p.inMessel=true
 assert.match(intakeScreen(p),/Turn in your tape.*900/)
 assert.equal(redeem(p,personalTape.id).amount,900)
 assert.equal(p.firstTape,2)
 assert.equal(redeem(p,personalTape.id),undefined)
 assert.equal(redeem(p,'all'),undefined)
 assert.equal(p.credits,900)
 assert.equal(p.ledger.length,1)
 assert.equal(p.ledger[0].amount,900)
 assert.match(intakeScreen(p),/Blank tape loaded/)
})

test('bulk sale includes the first 900, uses damaged tape prices and excludes ordinary cassettes',()=>{
 const p=player(),id=tapes[0].id
 Object.assign(p,{inMessel:true,firstTape:1,[id]:2,tape:3})
 p.positions[id]=8
 assert.equal(holdings(p).total,966)
 assert.equal(redeem(p,'all').count,3)
 assert.equal(p.firstTape,2)
 assert.equal(p.tape,3)
 assert.equal(p.credits,966)
 assert.equal(p.positions[id],undefined)
 p[id]=1
 assert.equal(redeem(p,id).amount,33)
 assert.equal(p.credits,999)
})

test('each set of field recordings pays out only on the fourth distinct find, in any order',()=>{
 const p=player(),ui={notify(){}},sound={level(){}}
 assert.equal(records.length,24)
 for(const [group,[,gun,ending]] of trails.entries()){
  for(const n of [3,1,0,2]){
   const i=group*4+n,got=readArchive(p,{i},ui,sound),last=n===2
   assert.equal(got.some(([item])=>item===gun),last)
   assert.deepEqual(p.lore.at(-1),recordingNote(i,last))
   assert.equal(p.lore.at(-1).text.includes(ending),last)
   assert.equal(!!p.cacheState.trails['tape'+group],!last)
   assert.equal(readArchive(p,{i},ui,sound).some(([item])=>item===gun),false)
  }
 }
 assert.equal(p.lore.length,records.length)
})

test('both realms share the carved reliefs and recess only the north and south faces',()=>{
 const tower=earth=>obelisk(null,0,0,earth).root.getObjectByName('Black stone')
 const pit=tower(true),tor=tower(false)
 const m=pit.material.uniforms,d=tor.material.uniforms
 assert.equal(m.reliefMap.value,d.reliefMap.value)
 assert.equal(m.gateMap.value,d.gateMap.value)
 assert.notEqual(d.reliefMap.value,d.gateMap.value)
 assert.equal(m.reliefSurface.value,d.reliefSurface.value)
 assert.equal(m.gateSurface.value,d.gateSurface.value)
 assert.notEqual(d.gateSurface.value,d.reliefSurface.value)
 assert.doesNotMatch(Object.keys(m).join(' '),/rune/i)
 for(const [name,width,height] of [['relief',1024,4096],['threshold',1152,1152]])for(const id of [name,name+'-surface']){
  const file=readFileSync(new URL('../dist/blade-'+id+'.webp',import.meta.url))
  assert.equal(file.toString('ascii',8,16),'WEBPVP8L')
  const size=file.readUInt32LE(21)
  assert.equal((size&16383)+1,width)
  assert.equal(((size>>>14)&16383)+1,height)
 }
 const {position:p}=pit.geometry.attributes
 const ring=[]
 for(let i=0;i<p.count;i++)
  if(Math.abs(p.getY(i)-2.7)<.001)ring.push([p.getX(i),p.getZ(i)])
 for(const sign of [-1,1]){
  const depth=x=>Math.max(...ring.filter(([a])=>Math.abs(a-x)<.001).map(([,z])=>sign*z))
  assert.ok(depth(1.54)-depth(0)>.48)
  assert.equal(depth(0),depth(-1.21))
  assert.equal(depth(0),depth(1.21))
  // The two side centres are solid. Rounded corners now reach them
  // through successively deeper strips instead of a single flat wall.
  assert.ok(ring.some(([x,z])=>sign*x>3.17&&Math.abs(z)<1e-5))
  assert.ok(ring.every(([x,z])=>Math.abs(z)>1e-5||Math.abs(x)>3.17))
 }
})

test('the memorial blade clears the approach and narrows to a single tip above the fuller',()=>{
 const {root}=obelisk(null)
 const {attributes:{position:p,uv},index}=root.getObjectByName('Black stone').geometry
 const widths=new Map(),groove=new Map()
 for(let i=0;i<p.count;i++){
  const x=Math.abs(p.getX(i)),y=p.getY(i),z=Math.abs(p.getZ(i))
  if(y<2.5)assert.ok(Math.max(x,z)<=monument.apron)
  widths.set(y,Math.max(x,widths.get(y)||0))
  if(Math.abs(uv.getY(i))===1)groove.set(y,Math.max(x,groove.get(y)||0))
 }
 const levels=[...widths.keys()].sort((a,b)=>a-b)
 assert.equal(levels.at(-1),monument.height)
 assert.equal(widths.get(monument.height),0)
 const shoulder=levels.find(y=>Math.abs(y-7.45)<.001)
 assert.equal(widths.get(shoulder),Math.max(...widths.values()))
 const blade=levels.filter(y=>y>=shoulder)
 for(let i=1;i<blade.length;i++)assert.ok(widths.get(blade[i])<widths.get(blade[i-1]))
 assert.ok(widths.get(monument.crown)<widths.get(26)*.7)
 assert.ok(Math.abs(groove.get(26)/widths.get(26)-.184)<.001)
 const cuts=levels.filter(y=>y<.8&&widths.get(y)<3.1)
 assert.equal(cuts.length,6)
 for(let i=0;i<6;i+=2)assert.ok(cuts[i+1]-cuts[i]>.07)
 for(const y of levels.filter(y=>y>48))assert.ok(groove.get(y)<.03*widths.get(y)||y===monument.height)
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
  const edge=(to,k)=>p.getComponent(to,k)-p.getComponent(a,k)
  assert.ok([0,1,2].some(j=>{
   const k=(j+1)%3
   return Math.abs(edge(b,j)*edge(c,k)-edge(b,k)*edge(c,j))>1e-9
  }))
 }
})


test('both entrance faces sit in a shallow foot and the side profile tapers above the sill',()=>{
 const {position:p}=obelisk(null).root.getObjectByName('Black stone').geometry.attributes
 for(const sign of [-1,1]){
  const depths=new Map()
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)
   assert.ok(Math.abs(p.getX(i))<4.07)
   if(y<.789)continue
   depths.set(y,Math.max(depths.get(y)||0,sign*p.getZ(i)))
  }
  // Arch rings are sampled independently of the horizontal blade sections.
  const levels=[...depths].filter(([y])=>y>=5.19).sort(([a],[b])=>a-b)
  assert.ok(Math.abs(Math.max(...depths.values())-2.42)<1e-5)
  assert.ok(depths.get(16)<=1.02&&depths.get(26)<=.87&&depths.get(monument.crown)<=.55)
  for(let i=1;i<levels.length;i++)assert.ok(levels[i][1]<levels[i-1][1])
 }
})

test('east and west bevels mirror across the same axis from the foot to the tip',()=>{
 const tower=obelisk(null).root.getObjectByName('Black stone')
 const {index,attributes:{position:p,uv}}=tower.geometry
 const facets=new Set()
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i)
  if(Math.abs(uv.getY(a))<3)continue
  const points=[a,index.getX(i+1),index.getX(i+2)].map(j=>[p.getX(j),p.getY(j),p.getZ(j)])
  facets.add(points.map(v=>v.join()).sort().join('/'))
 }
 assert.ok(facets.size>0)
 for(const key of facets){
  const points=key.split('/').map(v=>v.split(',').map(Number))
  for(const [sx,sz] of [[-1,1],[1,-1]]){
   const mirror=points.map(([x,y,z])=>[sx*x,y,sz*z].join()).sort().join('/')
   assert.ok(facets.has(mirror),mirror)
  }
 }
})

test('nine concentric arch rings keep their depth through both crowns and share watertight seams',()=>{
 const {attributes:{position:p},index}=obelisk(null).root.getObjectByName('Black stone').geometry
 const edges=new Map()
 const point=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(n=>Math.round(n*1e5)).join(',')
 for(let k=0;k<index.count;k+=3){
  const tri=[0,1,2].map(j=>index.getX(k+j))
  tri.forEach((i,j)=>{
   const next=tri[(j+1)%3]
   // Only the underside buried in the plinth may remain open.
   if(p.getY(i)<.034&&p.getY(next)<.034)return
   const a=point(i),b=point(next),key=[a,b].sort().join('/')
   const e=edges.get(key)||[]
   e.push(a<b?1:-1)
   edges.set(key,e)
  })
 }
 for(const [key,pair] of edges){
  assert.equal(pair.length,2,key)
  assert.equal(pair[0]+pair[1],0,key)
 }
 for(const side of [-1,1]){
  const radii=[1.21,1.222,1.25,1.28,1.31,1.347,1.4,1.47,1.54],counts=radii.map(()=>0)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=side*p.getZ(i)
   if(z<0||y<3.80599||y>5.13||Math.abs(x)>1.55)continue
   const radius=Math.hypot(x,(y-3.806)/.85)
   const j=radii.findIndex(r=>Math.abs(radius-r)<1e-5)
   assert.ok(j>=0)
   assert.ok(Math.abs(2.42-.08*(y-.79)-z-[.49,.475,.42,.279,.15,.089,.05,.014,0][j])<1e-5)
   counts[j]++
  }
  assert.deepEqual(counts,radii.map(()=>61))
 }
})


test('the ornament follows each rounded jamb without breaks or reversals',()=>{
 const {position:p,arc}=obelisk(null).root.getObjectByName('Black stone').geometry.attributes
 assert.equal(p.count,arc.count)
 for(const face of [1,-1])for(const flank of [1,-1]){
  const curve=new Map()
  for(let i=0;i<p.count;i++){
   const x=flank*p.getX(i),z=face*p.getZ(i)
   if(Math.abs(p.getY(i)-2.7)>.00001||x<2.43||z<0)continue
   if(curve.has(x)){
    const [oldZ,oldU]=curve.get(x)
    assert.ok(oldZ===z&&oldU===arc.getX(i))
   }
   curve.set(x,[z,arc.getX(i)])
  }
  const pts=[...curve].sort(([a],[b])=>a-b)
  assert.ok(pts.length>=10)
  assert.ok(Math.abs(pts[0][1][1]-2.44)<1e-5)
  assert.equal(pts.at(-1)[1][1],6.75)
  let scale
  for(let j=1;j<pts.length;j++){
   const [x,[z,u]]=pts[j],[a,[b,v]]=pts[j-1]
   assert.ok(z<b&&u>v)
   const slope=(u-v)/Math.hypot(x-a,z-b)
   scale??=slope
   assert.ok(Math.abs(slope-scale)<1e-4)
  }
 }
})
