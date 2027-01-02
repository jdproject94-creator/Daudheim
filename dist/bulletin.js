import {agreements} from './field-command.js'
import {insignia} from './allegiances.js'
import {hint} from './key-hints.js'

function muleNotice(p){
 const air=p.cacheState?.air
 const range=air?Math.ceil(Math.hypot(air.x-p.x,air.z-p.z)):0
 // Leave the freight in view on displays that can fit the guide beside it.
 const right=air&&(air.x-p.x)*Math.cos(p.yaw)-(air.z-p.z)*Math.sin(p.yaw)<0
 const use=hint('KeyF')
 return `<section class="muleGuide" data-side="${right?'right':'left'}" role="dialog" aria-modal="true" aria-labelledby="muleTitle" aria-describedby="muleInfo">
  <header>
   <h2 id="muleTitle"><img width="272" height="84" src="mule-plate.png?v=918931a7d41a" alt="Mule Drop"></h2>
   <div><i aria-hidden="true"></i>Red flare <span>${range} m</span></div>
  </header>
  <div id="muleInfo">
   <p>Follow the flare to the supplies. If outlaws get there first, look for a <strong>yellow case</strong> strapped to the carrier’s pack.</p>
   <dl>
    <dt><kbd>${use}</kbd></dt><dd>Search the supply case up close</dd>
    <dt><kbd>${hint('KeyM')}</kbd></dt><dd>Track in Muninn <b>›</b> Journal <b>›</b> Mule Drop</dd>
   </dl>
  </div>
  <footer><span>Paused</span><button type="button" data-do="back"><kbd>${use}</kbd> Resume</button></footer>
 </section>`
}

export function fieldNotice(mode,p){return mode==='mule'?muleNotice(p):''}
const people=[
 ['Draugr','Independent','Draugr is the local name for living people whom Altland records as deceased after nine full days in Daudheim. The state revokes their registration and seizes their Earth-side assets, but they can still cross the Messel Blade. Some settle among the Daudfolk; others make their living independently as guides, mercenaries and contractors. Being Draugr does not by itself imply loyalty to any faction.','e2af7a','M50 4V96M14 24L50 60L86 24M28 88L50 66L72 88'],
 ['Field Operatives','Registered contractors','Established in 2034 under Mimir’s exploration program, Field Operatives protect expeditions, survey unfamiliar territory and recover Relics. They earn pay by completing contracts, not a standing salary, and receive separate research bonuses for useful Field Cam evidence. Camps and friendly patrols provide supplies and support. Their Mimir-designed F–42 chest recorder and personal OD-04 autonomous observation drone are paired with the Muninn FT-12. The drone surveys the surroundings and documents expeditions without a remote pilot.','abbfcc','M50 4L90 25V66L50 96L10 66V25ZM50 18V79M24 36H76M24 52L50 68L76 52'],
 ['Mimir Institute','Researchers','Founded in 2033 by Dr. Oswin Kessler with Altland funding, Mimir studies Daudheim’s ecology, Wunders and Relics. It maintains research infrastructure in and beyond the Tor. Mimir exchanges medical supplies and laboratory support for agricultural research by Daudfolk farmers, despite unresolved land claims. Its scientific interests sometimes conflict with Altland’s commercial extraction priorities.','85d7d4','M8 50Q50 0 92 50Q50 100 8 50ZM50 34L65 50L50 66L35 50Z'],
 ['Trossmen','Freight cooperative','Trossmen began as Mimir’s civilian logistics contractors. After commercial permits opened in 2041, independent haulers and couriers organized Longhouse Logistics in 2042 to coordinate freight, contracts and route information. Experienced operators set shared standards, while regional posts retain autonomy. Their neutrality allows them to carry goods across faction boundaries.','dfbc7a',4],
 ['Daudfolk','Settlers','Daudfolk came on temporary permits to establish permanent homes independent of Altland. Many have been declared deceased by Altland. They grow crops and medicinal herbs, exchanging agricultural observations and samples with Mimir for medicine and research support. Skadi’s Mill is one of their settlements.','df9774','M50 95V7L85 32L50 57L85 82M15 32L50 7M15 82L50 57'],
 ['Rogues','Outlaws','The Rogues raid travelers and fight other gangs over supplies. Look for a coin marked with two cuts.','e1ce99',0],
 ['Black Toll','Raiders','These raiders prey on travelers and fight other gangs over Mule Drops. Their yellow insignia has a diagonal slash.','f1bc4c',1],
 ['Wulfshead','Independent outlaw crews','Fugitives, indebted contractors and deserters who stayed after the 2041 permit opening formed independent crews that reject Altland’s authority. They share a name and reputation, not one commander. Northern founding crews require recruits to return with the skull of a native white wolf. Many crews survive by stealing freight, but they generally regard Daudfolk as neutral suppliers rather than enemies; severe shortages can drive raids on farms.','d6dfe0',7],
 ['Sun Choir','Religious movement','The Choir reveres the Messel Blade and eclipsed sun. Its followers interpret Ragnaband as evidence of incomplete Ragnarök and blame the abandonment of old Norse practices for its interruption. Some preserve Relics as offerings for the gods yet to come; militant followers believe Midgard must fall before renewal. These are their religious convictions, not established scientific explanations.','c1a1ed',2]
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
