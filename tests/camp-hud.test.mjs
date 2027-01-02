import test from 'node:test'
import assert from 'node:assert/strict'
import {campSites,campRadius,hideouts} from '../dist/camp-sites.js'
import {prepareCamps,advanceCamps} from '../dist/camp-control.js'
import {updateCampHud} from '../dist/camp-hud.js'

test('the camp panel tracks live ownership, pacts, progress and the earlier squad deadline',t=>{
 const home=campSites[0]
 const base={owner:0,attacker:null,contested:false,progress:0,hold:0,waiting:0,sent:true,taken:false}
 const life={at:15,bases:{[home.id]:base},squads:[],ties:{1:{a:0,b:1,until:25,mode:'truce'}}}
 const p={x:home.x,z:home.z,life}
 let panel
 // Exercise the public update function without loading the full WebGL scene.
 const previous=globalThis.document
 t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document})
 globalThis.document={
  createElement:()=>({
   children:[{},{},{},{},{},{},{}],dataset:{},setAttribute(){},
   style:{getPropertyValue(k){return this[k]},setProperty(k,v){this[k]=v}}
  }),
  getElementById:id=>{
   if(id==='notices')return {}
   assert.equal(id,'fieldLog')
   return {insertBefore(node){assert.equal(panel,undefined);panel=node}}
  }
 }
 const draw=(change={},dx=0)=>{
  Object.assign(base,change)
  p.x=home.x+dx
  updateCampHud(p)
  assert.ok(!panel.hidden)
  return panel.children.slice(2).map(el=>el.textContent).join(' / ')
 }
 assert.match(draw({},campRadius+1),/Rogues.*Enter to capture/)
 const rogue=panel.children[0].innerHTML
 assert.match(draw({attacker:3,progress:.56},campRadius),/Capturing.*56%/)
 assert.equal(panel.style['--fill'],'56%')
 assert.match(draw({contested:true}),/Contested.*56%/)
 assert.match(draw({contested:false,attacker:1}),/Ceasefire.*Black Toll/)
 assert.equal(panel.style['--fill'],'')
 life.squads.push({hp:40,team:1,x:p.x+12,z:p.z,members:[{hp:40,x:p.x,z:p.z,at:life.at}]})
 assert.match(draw({attacker:null}),/Ceasefire.*Black Toll/)
 life.at=25
 assert.match(draw({attacker:1}),/Black Toll advancing/)
 assert.match(draw({owner:3,attacker:null,taken:true,sent:false,player:true}),/Field Operatives.*Stay for 2 operatives.*0:45/)
 assert.notEqual(panel.children[0].innerHTML,rogue)
 assert.match(draw({hold:30,waiting:30}),/0:15/)
 assert.equal(panel.style['--fill'],'66%')
 assert.match(draw({waiting:0},campRadius+1),/2 reinforcements.*1:30/)
 assert.match(draw({hold:110}),/2 reinforcements.*0:10/)
 assert.match(draw({sent:true}),/2 deployed.*Secured/)
 const run={hp:100,team:4,x:home.x+64,z:home.z,sortie:{home:home.id,kind:'delivery'}}
 life.squads.push(run)
 assert.match(draw(),/Trossmen.*64 m inbound/)
 life.stores={[home.id]:{items:{ration:3,water:4,kit:1,ammo:8,rounds:2,m43:6}}}
 assert.match(draw(),/Food 3.*Water 4.*Kits 1.*Ammo 16/)
 assert.match(panel.children[6].textContent,/Trossmen inbound · 64 m/)
 assert.equal(panel.dataset.short,'false')
 life.stores[home.id].items.ration=0
 draw();assert.equal(panel.dataset.short,'true')
 base.previous=0;life.at=25;base.report={at:25,owner:3,changes:base.changes||0,warning:true,inbound:[['raid',120,0]]}
 assert.match(draw(),/Counterattack · Rogues.*120 m/)
 assert.equal(panel.dataset.tone,'danger')
 base.report.owner=0;assert.doesNotMatch(draw(),/Counterattack/)
 base.report=null
 run.sortie.kind='unloading'
 assert.match(draw(),/Trossmen.*Unloading/)
 life.squads.pop()
 assert.match(draw({owner:0,player:false,sent:false,hold:0}),/Rogues.*2 reinforcements.*2:00/)
 assert.equal(panel.children[0].innerHTML,rogue)
 updateCampHud({...p,inMessel:true})
 assert.ok(panel.hidden)
 updateCampHud({...p,x:p.x+32})
 assert.ok(panel.hidden)
 // Advance a real cleared camp through takeover and dispatch.
 const states={}
 for(let i=0;i<home.count;i++)states[home.id+'-'+i]={hp:0,until:500}
 p.hp=100;p.factions={states}
 life.squads=[];delete life.bases
 prepareCamps(life)
 let squads=0
 const step=seconds=>{
  life.at+=seconds
  advanceCamps(p,seconds,false,()=>squads++)
  return draw()
 }
 assert.match(step(6),/Capturing.*50%/)
 assert.match(step(6),/Field Operatives.*0:45/)
 assert.match(step(44),/Stay for 2 operatives.*0:01/)
 assert.equal(squads,0)
 assert.match(step(1),/Awaiting guard.*Radio/)
 assert.equal(squads,1)
 for(const site of hideouts){
  life.bases[site.id]=base
  updateCampHud({life,x:site.x,z:site.z})
  assert.equal(!panel.hidden,site.type==='outlaw',site.id)
 }
})
