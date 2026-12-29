import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh} from '../dist/gear.js'
import {conditions} from '../dist/sector.js'
import {initRun} from '../dist/orders.js'
import {holdings,redeem,intakeScreen} from '../dist/intake.js'
import {personalTape,tapes} from '../dist/field-tapes.js'
import {crossingHint,crossingNotice} from '../dist/briefing.js'
import {aisle} from '../dist/homecoming.js'
import {atStone,entersStone,stone} from '../dist/crossing.js'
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

test('an inward step crosses from each face in both worlds, standing and moving along the stone do not',()=>{
 const p=player()
 for(const inMessel of [true,false])for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const d=monument.apron+.32
  Object.assign(p,{inMessel,x:stone.x+u*d,z:(inMessel?0:stone.z)+v*d})
  assert.equal(atStone(p).near,true)
  assert.equal(entersStone(p,0,0),false)
  assert.equal(entersStone(p,u*.1,v*.1),false)
  assert.equal(entersStone(p,v*.1,-u*.1),false)
  assert.equal(entersStone(p,-u*.1,-v*.1),true)
  assert.equal(entersStone({...p,opening:true},-u*.1,-v*.1),false)
 }
})

test('the optional archive explains the two routes, Falk and the Draugr without a quest',()=>{
 const pages=Array.from({length:archiveSize},(_,i)=>record(player(),i)).join(' ')
 assert.match(pages,/Walk into the Obelisk/)
 assert.match(pages,/gone missing in Daudheim/)
 assert.match(pages,/Most build a life in Daudheim/)
 assert.match(pages,/thrill/)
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
