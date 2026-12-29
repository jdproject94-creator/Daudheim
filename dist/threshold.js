import {hint as keyHint} from './key-hints.js'
// The archive can be read on either side of the crossing. Opening it never moves the player.
const fossils=['Fossils','Excavation log',
 '18 m · The shale preserved a small horse and the remains of its last meal. We could still see the veins in the leaves.',
 '64 m · What looked like two overlapping skeletons turned out to be one animal with six legs.',
 '109 m · The next specimen had four legs. Each ended in what looked like a human hand. We were able to take a fingerprint.']
export const fossilEntry={id:'messel-log',title:'The Messel fossils',text:fossils.slice(2).join(' ')}
const findings=entry=>entry.slice(2).map(a=>'<p>'+a+'</p>').join('')
export function sampleLog(){
 return `<section class="obelisk-file specimen-file" aria-label="Messel excavation log">
 <article><header><small>Altland &nbsp; / &nbsp; Messel Pit &nbsp; • &nbsp; 2042</small><h2>${fossils[1]}</h2></header>
 <div class="leaf">${findings(fossils)}</div>
 <footer><small>Saved to your Muninn</small><button data-do="back">Close &nbsp; / &nbsp; F</button></footer></article></section>`
}
const archive=[
 ['Discovery','The Messel excavation',
  'In 2042, a team at Messel Pit in Altland found unusual fossils deep in the shale. Some had more limbs than any known animal of their kind.',
  'At a depth of 229 metres, an excavator struck the top of a stone monument. It took three weeks to uncover the full 51 metres of the Obelisk.',
  'Dr. Jonas Falk walked into the Obelisk and disappeared from view. He returned through it and named the place on the other side Daudheim.'],
 fossils,
 ['Daudheim','Beyond the Obelisk',
  'The landscape resembles the area around Messel Pit. In Daudheim, patches of ground called Wunders can burn you, shock you or pull you off your feet.',
  'The Tor is a settlement around the Obelisk. A device called the Ward keeps Wunders from forming inside the walls. Guards patrol the fence to keep animals and monsters out.'],
 ['Fieldwork','Field Operatives',
  'Altland hires Field Operatives to explore Daudheim. They wear cameras so researchers can study what they encounter in the field.',
  'The Mimir Institute studies the Wunders and the artifacts found inside them. Traders buy artifacts, supplies and parts recovered from monsters.',
  'You can take paid jobs from people in The Tor and other settlements. Check your Muninn for the details of jobs you accept.'],
 ['Draugr','The eight-day rule',
  'After eight full days in Daudheim, Altland declares you legally dead and seizes your property there. You become Draugr. Each return to Messel pauses the clock. It never resets.',
  'Some Draugr return to Altland to earn back what they lost. Most build a life in Daudheim instead. Some stay for the thrill. Others have no family waiting for them and little to lose by staying.'],
 ['Falk','Dr. Jonas Falk',
  'Dr. Falk is the lead scientist at the Mimir Institute. He made the first recorded crossing between Messel Pit and Daudheim.',
  'He has since gone missing in Daudheim. His whereabouts are unknown.']
]
export const archiveSize=archive.length
export function record(p,i=0){
 const earth=!!p.inMessel,page=archive[i]
 return `<section class="obelisk-file" aria-label="The Messel Obelisk">
 <aside><img alt="" src="mark.svg"><div>Altland &nbsp; / &nbsp; 2042</div><blockquote>Become a Field Operative.</blockquote><small>Apply at Messel Pit</small></aside>
 <article><header><small>Mimir Institute &nbsp; / &nbsp; Field archive</small><h2>The Messel Obelisk</h2></header>
 <nav aria-label="Field records">${archive.map((a,n)=>`<button data-do="leaf${n}" aria-pressed="${i===n}">${a[0]}</button>`).join('')}</nav>
 <div class="leaf"><h3>${page[1]}</h3>${findings(page)}</div>
 <div class="rules"><p class="${earth?'':'here'}"><b>From The Tor</b> Walk into the Obelisk to travel straight to <strong>Messel Pit</strong>.</p>
 <p class="${earth?'here':''}"><b>From Messel Pit</b> Walk into the Obelisk to arrive <strong>somewhere outside The Tor</strong>. The landing point changes each time.</p></div>
 <footer><button data-do="back">Close archive &nbsp; / &nbsp; F</button></footer>
 </article></section>`
}
let timer
export function crossing(el,p){
 clearTimeout(timer)
 el.querySelector('span').textContent=p.inMessel?'Altland':'Outside The Tor'
 el.querySelector('strong').textContent=p.inMessel?'Messel Pit':'Daudheim'
 el.querySelector('small').textContent=p.inMessel?'280 m below the rim':keyHint('KeyM')+' · Shelter, field recording and Obelisk bearings'
 el.hidden=false
 timer=setTimeout(()=>el.hidden=true,2200)
}
