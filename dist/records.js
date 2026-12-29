import {sites,places,rover} from './sector.js'
const post=id=>sites.find(s=>s.id===id)
export const records=[
 ['hall',2.3,-1.6,'The names on the beam','There are twenty-six names carved into the beam. Arvid’s is the only one without a notch beside it. His axe still hangs here.'],
 ['depot',2.6,-5.5,'Lindenmarkt stalls','The market plan is drawn on the back of a death certificate. Stall 04 handles armor repairs. Stall 12 sells ammunition.'],
 ['pump',10,4,'The jetty','The mooring rope has grown into the ladder. The lamp on the jetty still has fresh batteries.'],
 ['green',3,-1.8,'Garden notice','Two cups of beans for lamp oil. Please bring the spade back when you finish digging.'],
 ['radio',4,-10.5,'Relay log','The night watch recorded a call from an old call sign. They couldn’t identify the speaker.'],
 ['train',-7.5,-6,'Bunkhouse 34','A note under the door reads, “Are the men from the loan office still outside? Let me know when they leave.”'],
 ['quarry',6.5,11.7,'Last shift','A pay slip for nine shifts and two nights of overtime is tucked inside a polished boot. The worker’s widow signed for his pay.']
].map(([id,x,z,title,text])=>({id,x:post(id).x+x,z:post(id).z+z,title,text}))
// Keep text keyed by the same IDs used in saved field notes.
export const stories=[
 ['hand',54,-172,10,'The Buried Giant','The surveyors put a nail between the thumb and forefinger to measure how far the fingers curl. They’ve moved a handspan toward the palm.'],
 ['hall',-69,-215,13,'The Breathing Hall','The ribs move as if the hall is breathing. The beds are set well back from the walls.'],
 ['stone',527,438,13,'The Seven Voices','Each stone gives off a different note. Standing in the middle, I could hear all seven.'],
 ['cradle',-90,-116,16,'A cradle in the rye','The cradle was empty. When I stopped it rocking, I heard a child cry in the trees behind me.'],
 ['rope',-46,-113,7,'The belay','The rope ends in midair. It’s stretched tight, as if someone is hanging from it.'],
 ['digger',215,152,10,'Second cut','I recognize that dent in the cab. I saw this excavator at Messel Pit.'],
 ['zipped',168,-312,7,'One berth','The tent is zipped shut from the inside. I heard someone move, but nobody answered when I called.'],
 ['rope',-583,694,7,'The other end','Someone scratched a set of initials off the brass inspection tag. Two other sets are still legible.'],
 ['parking',-274,-18,10,'The holding yard','The keys are sorted by owner. After eight days, the clerk sends them back to Messel.'],
 ['weir',-1160,475,26,'The Orchard Weir','The lower arches have water marks on both faces. A second line of roofs continues under the channel.'],
 ['ashVillage',-361,1055,23,'Unterbrand','The drill log gives the depth of the market square as 4.6 metres. The crew struck the clock mechanism first.'],
 ['spur',1109,16,16,'Spur Camp','The survey cable is still on the drum. They cut the line at the camp end and took the brake with them.'],
 ['abandonedLab',305,-1285,14,'Station Six','The snow stake has been extended twice. Someone punched the numbers into the steel by hand.']
].map(([art,x,z,radius,name,entry],i)=>({art,x,z,radius,name,entry,detail:entry,kind:'myth',id:'witness-'+art+'-'+i}))
export const fieldNote={
 iceLog:['Core register','The sample sleeve marked 06 came back with the seal intact. Someone has logged it as a second issue.'],
 wellLog:['Pressure record','The gauge is disconnected. The last reading on the paper chart is a shift and a half after the crew pulled the line.'],
 desk:['Radio relay','Nearby patrols and field stations pass messages between their radios. The desk also dispenses medical foam for injuries.'],
 supplies:['Sealed provisions','There’s food and filtered water here. If you’ve already taken some today, check again tomorrow.'],
 generator:['Field generator','The service card lists four names, all written in the same hand.'],
 charger:['Solar charger','The instructions show how to angle the panels toward the sun. Someone drew the eclipse over every diagram.'],
 zipped:['Sealed shelter','The tent is zipped shut from inside. A pair of heels presses against the far end.'],
 notices:['Eighth-day notice','A seizure order covers part of a recruitment poster. Altland can take the property of anyone still missing after eight full days.'],
 scratches:['Eight marks','Someone counted off eight days on the wall. There’s a seizure order for a house in Aldebrück below the marks.']
}
const depot=post('depot')
export const stalls=[{...depot,vendor:null,x:depot.x-6,id:'depot-ammo',name:'Stall 12 · Ammunition'},{...depot,vendor:null,x:depot.x+6,id:'depot-repair',name:'Stall 04 · Repairs'}]
export function nearFire(p,source,radius=3.25){
 const set=(x,z)=>{if(source){source.x=x;source.z=z}return true}
 if(Math.hypot(p.x-rover.x,p.z-rover.z-1.57)<radius)return set(rover.x,rover.z+1.57)
 for(const a of places){
  if(a.kind==='vendor')continue
  const camp=a.kind==='camp'
  const x=a.fire?.x??a.x-(camp?0:3.9),z=a.fire?.z??a.z+(camp?1.94:5.23)
  if(Math.abs(p.x-x)<radius&&Math.hypot(p.x-x,p.z-z)<radius)return set(x,z)
 }
 return false
}
