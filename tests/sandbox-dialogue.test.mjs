import test from 'node:test'
import assert from 'node:assert/strict'
import {conversationData,sideTalk} from '../dist/camp-talk.js'
import {residents,horn} from '../dist/hearth-stories.js'
import {groups,skies,local} from '../dist/field-stories.js'
import {conditions,places,weather} from '../dist/sector.js'
import {outstanding,settle} from '../dist/contacts.js'
import {fieldGuide} from '../dist/bulletin.js'
import {gossip} from '../dist/voices.js'
import {think} from '../dist/recognition.js'

const player=()=>({x:12,z:19,elapsed:0,hp:100,climate:conditions(0),known:new Set(),identity:{name:'Lea Vogel'},hunger:80,thirst:70,sleep:90,cacheState:{}})
const guard={name:'Lynx',faction:'Merc',role:'Field Operative'}
const patron={name:'Kurt Stein',faction:'Draugr',seated:true,where:'The Eighth Horn'}
const forbidden=/50[ ,]?000|voiceprint|proof of life|last transmission|lost (?:a[n]? )?(?:hour|time)|touch(?:es|ing)? (?:the )?(?:stone|obelisk)|glove|first (?:field )?tape|field cam intake|data-story|undefined|\bNaN\b/i

test('all named conversations have matching replies without old story prompts or a premature tape hint',()=>{
 const p=player()
 for(const name of Object.keys(residents)){
  const c={...guard,name}
  const first=conversationData(p,c)
  assert.equal(first.lead,residents[name][0])
  assert.deepEqual(first.topics[0],residents[name].slice(1,3))
  assert.deepEqual(first,conversationData(p,c))
  assert.equal(first.topics.length,7)
  for(const [q,r] of first.topics){
   assert.ok(q?.length&&r?.length)
   assert.doesNotMatch(q+r,forbidden)
  }
  if(name!==patron.name)assert.doesNotMatch(JSON.stringify(first),/Falk/)
 }
 assert.doesNotMatch(fieldGuide(),forbidden)
 assert.match(fieldGuide(),/Your faction.*Field Operatives/)
 for(const {name} of places)assert.ok(local[name]?.length,name)
})

test('Falk is only a missing person in optional bar talk, even with old save fields',()=>{
 const p=player()
 for(let i=0;i<=8;i++){
  p.story=i
  const screen=gossip(p,patron,0)
  assert.match(screen,/went missing here in Daudheim/)
  assert.doesNotMatch(screen,forbidden)
  for(const id of ['spire','hall','broker']){
   assert.deepEqual(outstanding(p,{id}),[])
   assert.equal(settle(p,{id},{},'story'),false)
  }
 }
})

test('all nine weather fronts have bar and outdoor lines, including when a drop is active',()=>{
 const p=player()
 p.cacheState.air={x:12,z:-45,until:212}
 for(const weatherName of Object.keys(weather)){
  p.climate={...p.climate,weather:weatherName}
  for(const c of [patron,...Object.keys(groups).map(faction=>({...guard,faction}))]){
   const {topics}=conversationData(p,c)
   const bank=c.seated?horn.skies:skies
   assert.ok(bank[weatherName].some(line=>topics[3][1].includes(line)),weatherName)
   assert.match(topics[5][1],/Mule Drop.*north/)
   assert.doesNotMatch(JSON.stringify(topics),forbidden)
  }
 }
 p.emission={sheltered:true}
 assert.match(conversationData(p,patron).lead,/safe here/)
 assert.match(sideTalk(p,guard,'The Tor',s=>s),/safe here/)
})

test('dialogue follows live warnings and reports without inventing a missing patrol or stale signal',()=>{
 const p=player()
 p.event={id:'box',x:12,z:100,until:60}
 assert.match(conversationData(p,guard).news,/supply case.*south/)
 p.elapsed=61
 p.life={news:[{date:p.climate.date,clock:'06:20',unit:'Whistle',urgent:true,desc:'Fighting at the gate.'}]}
 assert.match(conversationData(p,guard).news,/Whistle.*Fighting at the gate/)
 p.factions={watchNight:{end:99,name:'South',pack:[{hp:1}]}}
 assert.match(conversationData(p,guard).lead,/Monsters at the south gate/)
 p.factions.watchNight={live:true,end:99,name:'East',team:0}
 p.factions.raids=[{id:'raid',gate:{},end:99,start:[{}]}]
 p.factions.states={'raid-0':{hp:50}}
 assert.match(conversationData(p,guard).lead,/Raiders at the east gate/)
 p.factions.states['raid-0'].hp=0
 assert.equal(conversationData(p,guard).alarm,undefined)
})

test('the player does not think about a lost home or a main quest near the bar or Obelisk',()=>{
 for(const z of [19,-80]){
  const p={...player(),story:0,x:0,z,crossings:0,elapsed:30,inner:{seen:{},next:0}}
  think(p)
  assert.doesNotMatch(p.thought?.text||'',/Metzger|Falk|house|tape/i)
 }
})
