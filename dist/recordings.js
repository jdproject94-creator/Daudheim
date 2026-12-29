// Each four-record trail works in any order. The starting point is wherever
// the player happens across the first recording, no job or prior save needed.
export const trails=[
 ['Birdsong','arc1','The intake sheet at Messel confirms that Rook Four got back before the eight-day cutoff. He signed with his left hand.'],
 ['White current','stk47','Ernst’s rifle was still in the locker. The stock smelled of pine tar.'],
 ['The bell keeper','val','The names carved into the rifle stock match the names on the new bell. Lutz is on both lists.'],
 ['Last shift','stk47','The crew found Otto’s lockout key tucked under the trigger guard of his rifle.'],
 ['Permafrost','val','The range card in the rifle case lists all six members of the team from Sleet Camp.'],
 ['The long watch','stk47','The last observer left the rifle in the locker. The final entry in the patrol book reads “Your turn.”']
]
export const records=[
 [78,104,'Rook Down','crash','Rook Four’s buggy had a full tank. The roll cage had collapsed over the passenger seat. Someone had cut the driver free.'],
 [-74,123,'Mercy Point','ward','The medic at Mercy Point treated Rook Four’s right arm. She remembered stitching a little castle on his cuff.'],
 [-81,-37,'Thrush Receiver','dish','A man whistled the same three notes between distress calls on the receiver. The crew recognised Rook Four’s whistle.'],
 [93,-145,'Wayside Bell','bell','There was blood on the bell winch. Someone had carved the three notes of Rook Four’s whistle into the wood.'],
 [287,-244,'Kiln Nine','stack','The night crew at Kiln Nine reported white sparks coming up through cracks in the floor.'],
 [448,-592,'Salt Wind','mill','White crystals had formed under the mill blades. When Ernst picked one up, it crumbled to ash.'],
 [102,-586,'Porcelain Ridge','dish','Ernst was on watch when the insulators on the ridge split. The flash blinded him.'],
 [-257,-557,'The Plaster Ward','ward','The ward still had Ernst’s transfer order. A line had been drawn through his name.'],
 [-531,222,'The Split Bell','bell','The bell keeper cut the rope the day they buried Lutz. He put a bench by the bell for visitors.'],
 [-617,-35,'Cinder Yard','stack','The casting mould at Cinder Yard still held the names from the old bell. The letters were backwards in the sand.'],
 [-749,305,'Fallow Wheel','mill','At the windmill, one end of the old bell rope was tied to the hub. The other hung down a dry well.'],
 [-526,607,'The Choir','dish','The radio picked up a low, steady note on every frequency. It sounded like the bell at the yard.'],
 [234,366,'Brickworks Six','stack','The crew heard Otto singing by the boiler. They left in a hurry, with their lunches still wrapped on the bench.'],
 [563,351,'The Factory Run','crash','The truck carried forty pairs of work boots, all size 42. Otto wore a 46.'],
 [790,510,'Union Cross','ward','The foreman went to the medics at Union Cross looking for Otto. He was still in his work clothes.'],
 [414,776,'The Strike','mill','The mill kept running for nineteen days after the crew went on strike. Otto’s last pay slip shows a deduction for six minutes of downtime.'],
 [-1038,-630,'Cold Mirror','dish','The receiver at Cold Mirror picked up a woman reading out temperatures after dark.'],
 [-735,-836,'Sleet Camp','ward','At Sleet Camp, the six members of the team had to scrape frost from the inside of their masks.'],
 [-999,-1140,'Ice Bell','bell','Six sets of tracks led to the bell. One boot left a distinctive crooked row of nail marks in the ice.'],
 [-1302,-1119,'The White Wreck','crash','The truck was riddled with bullet holes. All the shots had been fired into the engine.'],
 [1064,835,'Border Wheel','mill','A buried wire had caught in the wheel. Each turn pulled more of it out of the ground.'],
 [685,1254,'The Last Patrol','crash','The patrol book was under the driver’s seat. It listed a new observer each spring. The column for return dates was empty.'],
 [1292,1373,'Vigil Furnace','stack','The patrol burned its old maps in the furnace. An outline of the border was scratched into a sheet of tin.'],
 [1375,828,'First Light Beacon','bell','The observer marked each morning’s date on a spent cartridge case. The cases stood in a row at the base of the beacon.']
]
const conditions=['after dark','in rain','in daylight','in thick fog']
export function recordingNote(i,complete=false){
 if(!records[i])return
 const [,,name,,entry]=records[i],[title,,ending]=trails[Math.floor(i/4)]
 const text=entry+(complete?' '+ending:'')+'  The reserve compartment opens '+conditions[i%4]+'.'
 return {id:'tape-'+i,title:title+'  /  '+name,text}
}
