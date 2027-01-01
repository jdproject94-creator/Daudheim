import {hint as keyHint} from './key-hints.js'
// The archive can be read on either side of the crossing. Opening it never moves the player.
const fossils=['Fossils','Excavation log',
 '18 m · The shale preserved a small horse and the remains of its last meal. We could still see the veins in the leaves.',
 '64 m · What looked like two overlapping skeletons turned out to be one animal with six legs.',
 '109 m · The next specimen had four legs. Each ended in what looked like a human hand. We were able to take a fingerprint.']
export const fossilEntry={id:'messel-log',title:'The Messel fossils',text:fossils.slice(2).join(' ')}
const findings=entry=>entry.slice(2).map(a=>'<p>'+a+'</p>').join('')
const plaque=['Altland','Grube Messel',
 'Some 48 million years ago, a lake filled a volcanic crater here. Fine mud sealed leaves, insects and small horses in layers that became oil shale.',
 'Mining exposed the fossil beds. In 1995 the Messel Pit Fossil Site entered the World Heritage List.',
 '2032   /   After unusual remains appeared in the shale, drilling struck stone at 229 metres. Three weeks of excavation exposed the 51-metre Obelisk. The lift ends at its base.']
export const plaqueEntry={id:'messel-rim',title:'Grube Messel · Rim plaque',text:plaque.slice(2).join(' ')}
export function sampleLog(rim=false){
 const page=rim?plaque:fossils
 return `<section class="obelisk-file specimen-file" aria-label="${page[1]}">
 <article><header><small>Altland &nbsp; / &nbsp; Messel Pit &nbsp; • &nbsp; 2032</small><h2>${page[1]}</h2></header>
 <div class="leaf">${findings(page)}</div>
 <footer><small>Saved to your Muninn</small><button data-do="back">Close &nbsp; / &nbsp; F</button></footer></article></section>`
}
const archive=[
 ['Discovery','The Messel excavation',
  'In 2032, a team at Messel Pit in Altland found unusual fossils deep in the shale. Some had more limbs than any known animal of their kind.',
  'At a depth of 229 metres, an excavator struck the top of a stone monument. It took three weeks to uncover the full 51 metres of the Obelisk.',
  'Geologist Dr. Oswin Kessler led the first authorized human expedition. The party scattered on crossing. Kessler returned with incomplete evidence and founded the Mimir Institute in 2033.'],
 fossils,
 ['Daudheim','Beyond the Obelisk',
  'The landscape resembles the area around Messel Pit. In Daudheim, patches of ground called Wunders can burn you, shock you or pull you off your feet.',
  'The Tor grew from Mimir’s reception camp near the Messel Blade. The central region is comparatively stable; guards patrol the gates to keep animals and monsters out.'],
 ['Fieldwork','Field Operatives',
  'Altland hires Field Operatives to explore Daudheim. They wear cameras so researchers can study what they encounter in the field.',
  'The Mimir Institute studies the Wunders and the artifacts found inside them. Traders buy artifacts, supplies and parts recovered from monsters.',
  'You can take paid jobs from people in The Tor and other settlements. Check your Muninn for the details of jobs you accept.'],
 ['Draugr','The nine-day rule',
  'After nine full days in Daudheim, Altland declares you legally dead and seizes your property there. You become Draugr. Each return to Messel pauses the clock. It never resets.',
  'Draugr is a local term; Altland records them as deceased. Some return to Altland to earn back what they lost, some settle among the Daudfolk, and others work independently in Daudheim.'],
 ['Falk','Dr. Jonas Falk',
  'Dr. Falk is a scientist at the Mimir Institute.',
  'He has since gone missing in Daudheim. His whereabouts are unknown.']
]
export const archiveSize=archive.length
export function record(p,i=0){
 const earth=!!p.inMessel,page=archive[i]
 return `<section class="obelisk-file" aria-label="The Messel Obelisk">
 <aside><img alt="" src="mark.svg?v=blade2"><div>Altland &nbsp; / &nbsp; 2042</div><blockquote>Become a Field Operative.</blockquote><small>Apply at Messel Pit</small></aside>
 <article><header><small>Mimir Institute &nbsp; / &nbsp; Field archive</small><h2>The Messel Obelisk</h2></header>
 <nav aria-label="Field records">${archive.map((a,n)=>`<button data-do="leaf${n}" aria-pressed="${i===n}">${a[0]}</button>`).join('')}</nav>
 <div class="leaf"><h3>${page[1]}</h3>${findings(page)}</div>
 <div class="rules"><p class="${earth?'':'here'}"><b>From The Tor</b> Walk into the Obelisk through either arch to travel straight to <strong>Messel Pit</strong>.</p>
 <p class="${earth?'here':''}"><b>From Messel Pit</b> Walk into the Obelisk through either arch to arrive <strong>somewhere outside The Tor</strong>. The landing point changes each time.</p></div>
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
