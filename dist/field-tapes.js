import {spriteImage} from './item-sprite.js'
// Serialized stacks use stable tape IDs. The depot's old audio cassette
// ('tape') is a different item and stays usable for Pasha's requisition.
const catalogue=[
 // Field patrols
 ['01','road',1,125,'Dry Socks','A patrol wades a ford with their boots tied round their necks. The last man stops to carry a stray across.'],
 ['02','road',1,145,'Mile Six','A gloved hand chalks a detour around a flooded cutting. The camera lingers on the new footbridge long enough to read its load plate.'],
 ['03','road',1,160,'The Toll','A road crew pays in batteries. In the wing mirror you can count the men hiding in the ditch.'],
 ['04','road',2,280,'Dead Ground','A whistle. The Rogues rise out of the bracken on both sides of the road. One turns his map toward the lens.'],
 ['05','road',2,335,'The Tin Wire','A boot snags a wire in the bracken. Empty ration tins knock together. Someone up the hill puts down a cup.'],
 ['06','road',2,395,'Clean Water','Pale strands uncoil in a sealed flask as the patrol crosses a stream. The filter still reads SAFE.'],
 ['07','road',3,650,'The Harvest','A drone hangs over a Wunder. Its claws close around a shard, and for one frame you can see clean through the ground beneath it.'],
 ['08','road',3,780,'Black Antlers','A stag turns in the birches. The camera catches a clear view of its antlers just before it charges.'],
 ['09','road',4,1450,'The Long Watch','A pale face sways above the mist. In the next frame the creature is close enough to see its teeth.'],
 ['10','road',4,1650,'Under the Ribs','The rafters of a pale longhouse draw together. On the thermal track, a pulse travels the length of every rib.'],
 // The Tor perimeter
 ['11','wire',1,130,'Change of Watch','Dawn at the south gate. A sentry pours the last of his coffee into the cupped steel lid of his relief’s flask.'],
 ['12','wire',1,155,'Low Wire','A boot pins the loose mesh down. Two fresh sets of prints lead from the trees to the gap under the fence.'],
 ['13','wire',2,320,'The Breach','Three shapes race past a wounded sentry. All three keep their eyes on the black stone above the roofs.'],
 ['14','wire',3,710,'Between Pulses','A loose nail rises from a board beyond the south fence, hangs for two beats, then drops.'],
 ['15','wire',4,1540,'Roll Call','The sentry counts six people in line for the Obelisk. In the wet stone there are seven reflections. The seventh waves.'],
 // A fresh arrival has footage from the Messel side of the passage.
 ['16','lift',1,135,'On the Way Down','Through the lift mesh, rows of floodlights drift upward. Someone uses a coat sleeve to wipe rain off the lens.'],
 ['17','lift',1,165,'Last Check','A clerk tugs twice on each recorder strap. On the desk, a row of little green lights comes on in the same order.'],
 ['18','lift',2,355,'Shale Face','A work light catches a fossil in the shaft wall. There are five perfectly spaced fingernails at the end of its foreleg.'],
 ['19','lift',3,740,'Across the Glass','An Operative walks into the Obelisk at Messel Pit. The next frame shows the shore of a frozen lake in Daudheim.'],
 ['20','lift',4,1600,'Coming Home','A woman reaches Messel Pit and takes off her helmet. She opens a locket and holds a photograph up to the camera.']
]
// The reader quotes this share before any registration adjustment.
export const damagedPercent=26
export const tapes=catalogue.map(([number,route,tier,fullPrice,title,desc])=>({
 id:'fieldTape'+number,code:'FT-'+number,route,tier,fullPrice,price:Math.round(fullPrice*damagedPercent/100),title,desc
}))
// Loaded in the player's own recorder. It can never drop from a patrol,
// enter a locker, or be sold as an ordinary recovered tape.
export const personalTape={id:'firstFieldTape',code:'FT-00',route:'personal',tier:2,price:900,
 title:'Your first patrol',desc:'Your camera recorded several close encounters over two days in Daudheim. The footage is clear enough for the intake desk to use.'}
export const tapeById=Object.fromEntries([...tapes,personalTape].map(t=>[t.id,t]))
const groups={}
for(const t of tapes)(groups[t.route+t.tier]??=[]).push(t)

// Resolve on death, before NPC searches. Keep the result with the body's
// possessions. The tape can subsequently change hands, never be rolled again.
// A separate saved sequence leaves patrol routing and combat RNG untouched.
export function recoverTape(life,record,list,route='road'){
 if(!record||record.tapeChecked)return
 record.tapeChecked=true
 const serial=life.camReturns||0
 life.camReturns=serial+1
 // Mix the original shift seed with the recovery number. About one in
 // five recorders fails. Only 4% of readable wafers carry exceptional footage.
 let u=(life.camSeed+Math.imul(serial+1,0x9e3779b9))>>>0
 u=Math.imul(u^(u>>>16),0x7feb352d)
 u=Math.imul(u^(u>>>15),0x846ca68b)
 u=(u^(u>>>16))>>>0
 if((u&255)<49)return
 const r=(u>>>8)&255
 const tier=r<128?1:r<207?2:r<246?3:4
 const pool=groups[route+tier],t=pool[(u>>>16)%pool.length]
 list.unshift([t.id,1])
}

// A weatherproof ceramic memory wafer in the same keyed housing used in the
// Messel reader. The thermal label carries the last two digits of its file.
const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717']
function serial(number){
 let path=''
 for(let i=0;i<2;i++)for(let y=0;y<5;y++)for(let x=0;x<3;x++){
  if(digits[number[i]][y]&(4>>x))path+='M'+(x*2+39+i*8)+' '+(y*2+33)+'h2v2h-2z'
 }
 return path
}
const icons={}
export function tapeIcon(id){
 const tape=tapeById[id]
 if(!tape)return ''
 if(icons[id])return icons[id]
 const tag=tape.code.slice(-2),light=['','#9ac6c7','#bfdb7a','#80caff','#ebb1ff'][tape.tier]
 return icons[id]=`<svg class="fieldTape" aria-hidden="true" viewBox="0 0 64 64">
 ${spriteImage('fieldTape')}
 <g transform="translate(0 0) scale(.64)" stroke="none">
 <path fill="#ded4af" d="M36 31h22v14H36z"/>
 <path fill="#231c14" d="${serial(tag)}"/>
 <path fill="${light}" d="M27 69h${tape.tier*6}v3H27z"/>
 </g></svg>`
}
