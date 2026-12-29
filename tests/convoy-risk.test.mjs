import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseAmbush,avoidConvoy,interceptPoint} from '../dist/convoy-risk.js'
import {canopyShade} from '../dist/terrain.js'

function unit(id,team,x,count=2){
 return {x,z:200,id,team,hp:100*count,members:Array.from({length:count},()=>({hp:100,loaded:15,reserve:20}))}
}
function road(){
 const a=unit(1,0,240),b=unit(2,4,260,4)
 b.cargo={water:4,kit:1,ration:3,stew:2}
 b.angle=-Math.PI/2
 return {a,b,L:{at:7,squads:[a,b]}}
}

test('outlaws target valuable freight, avoid strong escorts and act on real guard losses',()=>{
 const {a,b,L}=road()
 assert.equal(chooseAmbush(L,a),b)
 assert.equal(avoidConvoy(L,a,b),false)
 L.squads.push(unit(3,3,263))
 assert.equal(chooseAmbush(L,a),null)
 assert.equal(avoidConvoy(L,a,b),true)
 L.squads.pop()
 b.cargo={ration:3}
 assert.equal(chooseAmbush(L,a),null)
 b.members[0].hp=0
 assert.equal(chooseAmbush(L,a),b)
 for(const m of a.members)m.loaded=m.reserve=0
 assert.equal(chooseAmbush(L,a),null)
})

test('a ceasefire partner does not count as backup, fighters from the same gang do',()=>{
 const {a,b,L}=road()
 b.cargo={ration:3}
 const support=unit(3,1,241)
 L.squads.push(support)
 L.ties={1:{mode:'truce',until:60}}
 assert.equal(chooseAmbush(L,a),null)
 support.team=0
 assert.equal(chooseAmbush(L,a),b)
 b.cargo={}
 a.ambush=b.id
 assert.equal(chooseAmbush(L,a),null)
 assert.equal(avoidConvoy(L,a,b),true)
})

test('intercepts anticipate heading and skip a receding column or a protected trader',()=>{
 const {a,b,L}=road()
 b.x=300
 const cut=interceptPoint(a,b)
 assert.ok(cut.x<b.x&&cut.x>a.x)
 assert.equal(chooseAmbush(L,a),b)
 b.angle=Math.PI/2
 assert.equal(chooseAmbush(L,a),null)
 b.brake=2
 assert.deepEqual(interceptPoint(a,b),{x:b.x,z:b.z})
 b.x=a.x=0;b.z=a.z=0
 assert.equal(chooseAmbush(L,a),null)
 assert.equal(avoidConvoy(L,a,b),true)
})

test('empty road convoys pass both ways but fire can be returned, and defenders hold their post',()=>{
 const {a,b,L}=road()
 b.cargo={}
 const outlaw={team:0,x:240,z:200,s:a},guard={team:4,x:260,z:200,s:b}
 assert.ok(avoidConvoy(L,outlaw,guard)&&avoidConvoy(L,guard,outlaw))
 guard.target=outlaw
 assert.equal(avoidConvoy(L,outlaw,guard),false)
 guard.target=null
 a.combat=L.at+1
 assert.equal(avoidConvoy(L,a,b),false)
 a.combat=0
 const defender={team:0,home:{x:255,z:200},x:254,z:200,hp:98}
 assert.equal(avoidConvoy(L,defender,guard),false)
 b.origin='post-2'
 assert.equal(avoidConvoy(L,a,b),false)
 assert.equal(avoidConvoy(L,unit(4,2,230),b),false)
})

test('concealment at the attackers’ position can justify a marginal haul',()=>{
 const {a,b,L}=road()
 b.cargo={stew:2}
 assert.equal(chooseAmbush(L,a),null)
 canopyShade(a.x,a.z,2)
 assert.equal(chooseAmbush(L,a),b)
})
