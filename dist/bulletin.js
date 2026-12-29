import {agreements} from './field-command.js'
import {insignia} from './allegiances.js'
// Instrument and freight recognition plates, engraved at Muninn resolution.
const figure=mule=>'<svg viewBox="0 0 180 180" aria-hidden="true" stroke="currentColor" stroke-width="2" fill="none"><path opacity=".32" d="M4 29H176M4 151H176M25 8V172M155 8V172M90 8V172" stroke-dasharray="4 5"/>'+
 (mule?'<path d="M90 63L153 82V129L90 154L27 129V82ZM27 82L90 104L153 82M90 104V154M39 87V127L78 142V101M102 101V142L141 127V87M46 76L111 97V146M70 69L134 89V137M111 69L46 89V137M134 76L70 97V146M49 87L76 80M72 74L83 70"/><path d="M83 15V40H75L90 56L105 40H97V15ZM58 50L35 33M122 50L145 33M51 61L21 55M129 61L159 55" stroke-width="3"/>':
 '<path d="M32 153H148L157 163H23ZM44 153V39H136V153M58 153V43M122 153V43M38 39V31H142V39ZM68 31V22H112V31M84 22V11H96V22M43 57H58M122 57H136M69 40V66H111V40M65 46H115M65 53H115M65 60H115M83 66V80H97V66M72 80H108V104H72ZM69 87H111M69 95H111M38 68Q22 77 29 111L43 121M142 68Q158 77 151 111L137 121M49 104H131V146H49ZM50 117H131M80 130H100"/><circle cx="65" cy="131" r="8"/><circle cx="115" cy="131" r="8"/>')+'</svg>'
export function fieldNotice(mode,p){
 const mule=mode==='mule',air=p.cacheState?.air
 const range=air?Math.ceil(Math.hypot(air.x-p.x,air.z-p.z)):0
 return '<section class="obelisk-file field-plate '+mode+'"><aside>'+figure(mule)+'<div>'+(mule?'Freight  /  M–07':'Ward  /  03–B')+'</div><blockquote>'+(mule?'“When the flare goes up, check the trees before you go for the case.”':'“You get used to feeling the pulse through the floor.”')+'</blockquote><small>'+(mule?'Switchback · Courier':'Emil · The Eighth Horn')+'</small></aside><article><header><small>'+(mule?'Supply case &nbsp; / &nbsp; Time paused':'Mimir Institute &nbsp; / &nbsp; The Tor')+'</small><h2>'+(mule?'Mule Drop':'The Ward')+'</h2></header>'+
 (mule?'<div class="leaf"><h3>Red flare &nbsp; / &nbsp; '+range+' m</h3><p>A supply case from Messel Pit landed nearby. Cases sent through the Obelisk can end up anywhere in Daudheim.</p><p>Follow the red flare to find the case. Its beacon also draws rival gangs. They’ll fight each other for the supplies.</p><p>Check the area before you approach. If a gang takes the cargo, look for the person carrying it.</p></div><div class="rules"><p class="here">Press <b>M</b> to track the Mule Drop in your journal. Press <strong>F</strong> beside the case to search it.</p></div>':
 '<div class="leaf"><h3>How The Tor keeps Wunders out</h3><p>Wunders are dangerous areas where the ground can burn you, shock you or pull you off your feet.</p><p>The Mimir Institute built the Ward to stop Wunders from forming inside The Tor. The pulses you feel through the ground come from the Ward on the west shoulder of the south road.</p><p>Its protection ends at the fence. Monsters and raiders can still get through the gates.</p></div><div class="rules"><p class="here">Outside The Tor, watch for Wunders and stay clear of their centers.</p></div>')+
 '<footer><span>ᛉ &nbsp; '+(mule?'Flare spotted':'Saved to your journal')+'</span><button data-do="back">'+(mule?'Resume':'Close')+' &nbsp; [F]</button></footer></article></section>'
}
const people=[
 ['Draugr','Residents','Altland declares people legally dead after eight full days missing in Daudheim. Some go back to rebuild what they lost. Most stay here, especially those who enjoy the danger or have little family or property to return to.','e2af7a','M50 4V96M14 24L50 60L86 24M28 88L50 66L72 88'],
 ['Field Operatives','Registered','Altland hires operatives to explore Daudheim. Field Operatives wear cameras on their vests and record what they encounter. You can trade with friendly patrols and take paid jobs at settlements.','abbfcc','M50 4L90 25V66L50 96L10 66V25ZM50 18V79M24 36H76M24 52L50 68L76 52'],
 ['Mimir Institute','Researchers','Mimir researchers study Wunders and the artifacts found near them. They built the Ward in The Tor. Their traders pay well for artifacts and sell Echo detectors at a discount.','85d7d4','M8 50Q50 0 92 50Q50 100 8 50ZM50 34L65 50L50 66L35 50Z'],
 ['Trossmen','Couriers','Trossmen scout the roads and deliver supplies between settlements. Their traders pay well for hides, tusks and other animal parts.','dfbc7a',4],
 ['The Remnant','Oathbound','The Remnant follow the old Norse traditions and want the Obelisk sealed. Their home is Skadi’s Mill. Ask Yrsa about work or sell your hunting trophies there.','df9774','M50 95V7L85 32L50 57L85 82M15 32L50 7M15 82L50 57'],
 ['Rogues','Outlaws','The Rogues raid travelers and fight other gangs over supplies. Look for a coin marked with two cuts.','e1ce99',0],
 ['Black Toll','Raiders','These raiders prey on travelers and fight other gangs over Mule Drops. Their yellow insignia has a diagonal slash.','f1bc4c',1],
 ['Wolfshead','Outlaws','Wolfshead began with fugitives who bought entry permits before Altland could arrest them. After eight days the state declared them dead. Their crews offer new arrivals shelter in exchange for a share of stolen freight. They hunt patrols for their trackers and field tapes. A single recording can give away a camp or put a face to a name on Altland’s death register.','d6dfe0',7],
 ['Sun Choir','Cult','The Sun Choir worships the black sun. Armed followers guard their shrines and attack outsiders. Their symbol is a circle with four rays.','c1a1ed',2]
]
export function fieldGuide(p){
 const current=p?.identity?.faction==='Draugr'?0:1
 const deals=agreements(p?.life)
 const changes=deals.length?'<h3>Field relations</h3>'+deals.map(row=>'<p>'+row+'</p>').join(''):''
 return '<div class="tor-guide">'+changes+'<h3>Who’s who in Daudheim</h3>'+people.map(([name,role,desc,ink,id],i)=>{
  const badge=typeof id==='number'?insignia[id].map(poly=>'<polygon points="'+poly.join(' ')+'" fill="currentColor"/>').join(''):'<path d="'+id+'" stroke="currentColor" fill="none" stroke-width="8"/>'
  return '<article style="--thread:#'+ink+'"><svg aria-hidden="true" viewBox="0 0 100 100">'+badge+'</svg><div><small>'+(i===current?'Your faction':role)+(i>=5?' &nbsp;/&nbsp; Hostile':'')+'</small><h4>'+name+'</h4><p>'+desc+'</p></div></article>'
 }).join('')+'</div>'
}
