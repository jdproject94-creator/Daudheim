import {waystar} from '../../dist/waystar.js'
import {ravenStencil} from '../../dist/raven-mark.js'
import {readFileSync as read,writeFileSync as write,readdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {guns,stkTactical} from '../../dist/arsenal.js'
import {kbpTactical} from '../../dist/kbp-cycle.js'
import {talonTactical} from '../../dist/talon-cycle.js'
import {skills} from '../../dist/gear.js'
import {rates} from '../../dist/recorder.js'
import {places,publicFaction} from '../../dist/sector.js'
import {trails} from '../../dist/recordings.js'
import {fittings} from '../../dist/rig.js'
import {EFP,HIP,ADS,EYE_FOV} from '../../dist/viewmodel.js'
import {inertiaPresets,inertiaMode} from '../../dist/inertia-presets.js'
import {printHeight,wobbleHeights} from '../../dist/field-style.js'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {resolve,relative} from 'node:path'
const file=resolve(process.argv[2]||'/mnt/data/Daudheim-Game-Design-Manual.html')
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
assert(relative('dist',file).startsWith('..'))
const dir='docs/manual/',src=f=>read(f,'utf8'),get=f=>src(dir+f)
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const md=input=>execFileSync('pandoc',['-f','gfm','--wrap=none','-t','html5','--no-highlight'],{input,encoding:'utf8'}).replace(/<h(\d) id="[^"]+">/g,'<h$1>').replace(/<table>/g,'<div class="scroll"><table>').replaceAll('</table>','</table></div>')
const table=(h,r)=>[h,h.map(()=>'---'),...r].map(row=>'| '+row.join(' | ')+' |').join('\n')
const pos=v=>[v.x,v.y,v.z].join(', ')
const tactical={val:talonTactical,stk47:stkTactical,pm:kbpTactical}
const groups=[
 ['Rig and apparel','body-fit wolfshead m01-roster human-appearance packed-gloves arm-constraints sleeve-motion field-arms field-raven'],
 ['Gait and navigation','npc-handling npc-aim npc-idle npc-walk npc-run npc-crouch posture tactical-gait stair-steps step-surface guest-gait actor-contact life-native'],
 ['First-person view','muninn field-tablet camera-input player-body look-input play-pointer hotkey-input hotkey-page ballistics hall-doors patrol-shelters woodland'],
 ['EFP and combat','homecoming wardbore ward-audio wardbore-framing wardbore-grip wardbore-icon weapon-framing weapon-inertia equipment-transfer cover-tilt weapon-recoil shot-motion discharge combat-scheduling issued-arsenal field-issue stk-motion talon-rig kbp-rig knife-combo bow'],
 ['Settlement','ninth-horn-polish hall-doors horn-cycle horn-table eighth-horn-seats tor-return crowd orum-chest tor-defenses tor-fringe field-works'],
 ['A-Life and trade','field-life bounties holdup holdup-cargo camp-control camp-flags camp-hud convoy-pack convoy-risk convoy-supply can-alarms field-logistics field-command'],
 ['Recording and travel','recorder field-recorder tape-swap'],
 ['River, travel and saves','watershed bridge-walk atlas-watershed watershed-save'],
 ['Regional terrain','terrain-print flora-art woodland remnant-stone frozen-host ground-cover'],
 ['Survival and field HUD','coffee-tin field-meal field-packet mess-tin meal-audio field-bottle canteen-refill canteen-stock canteen-audio thermal field-shade field-vitals field-log field-readings ambient-temperature display-units display-options menu-clock belt-visibility hotbar hotkey-input hotkey-page camera-input sandbox-dialogue'],
 ['Weather and world','niflmist-flow niflmist-forecast niflmist-pace undr water-surface regional-air emission'],
 ['Creatures','boar-model boar-motion boar-combat barrows paw-steps stray-motion ragdoll-audit'],
 ['Rendering and release','loading title-load field-style field-mix field-sound habitat muninn-receiver player-hurt field-render field-loop combat-cache tor-batch']]
const tests=readdirSync('tests').filter(s=>s.endsWith('.test.mjs'))
// Approved field frames live with the manual, outside the game download.
const hornFrame=(key,caption)=>`<figure class="horn-frame"><img width="960" height="540" loading="lazy" src="ninth-horn/${key}.png" alt="${esc(caption)}"><figcaption>${esc(caption)}</figcaption></figure>`
const a={
fieldRaven:`<figure><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="208" height="208" role="img" aria-label="Field Operatives raven 08C" style="background:#202c37" fill="#e6dfce" fill-rule="evenodd">${ravenStencil.map(p=>'<polygon points="'+p.join(' ')+'"/>').join('')}</svg><figcaption>Field Operatives · 08C · Issued stencil</figcaption></figure>`,
trossWaystar:`<figure><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="208" height="208" role="img" aria-label="Trossmen Waystar" style="background:#23302c" fill="#e9cd93" fill-rule="evenodd">${waystar.map(p=>'<polygon points="'+p.join(' ')+'"/>').join('')}</svg><figcaption>Trossmen · Waystar · Issued stencil</figcaption></figure>`,
hornDay:hornFrame('day','Courtyard in daylight. Dark posts divide the limewash into bays. The frame remains readable from across the fire.'),
hornAwning:hornFrame('awning','At the entrance, follow the canopy braces back to the post collars. The lantern picks out the worn door crest and the rim of the sign.'),
hornDetails:[
 ['window','Shutter and ironwork','The hinge straps reach the casing. The brace rises from the lower hinge to the far corner.'],
 ['dormer','Roof and dormer','The tile courses run down to the eave. The dormer ridge meets the roof without a gap.'],
 ['night','Courtyard at night','The same courtyard after dark. The upper gable recedes while the lamp, windows and fire retain separate pools of light.'],
 ['interior','Taproom','The bar carries the same dark framing, restrained metal highlights and visible wood grain into the room.']
].map(([key,label,caption])=>`<details class="horn-detail"><summary>${label}</summary>${hornFrame(key,caption)}</details>`).join('\n\n'),
skills:table(['Skill','Per rank or unlock'],Object.values(skills).map(x=>[x.name,x.desc])),
rates:table(['Clip','Orum','Per tape','Cooldown'],Object.values(rates).map(([n,v,l,t])=>[n,v,l||'—',t?t+' s':'—'])),
places:table(['Site','Affiliation','X','Z'],places.map(p=>[p.name,publicFaction(p.faction),p.x,p.z])),
trails:table(['Recording set','Completion item'],trails.map(([name,id])=>[name,guns[id]?.name??fittings[id][2]])),
guns:table(['Weapon','Capacity','Damage','Reload · s','Base Orum'],Object.entries(guns).map(([id,g])=>[g.name,g.cap,g.pellets>1?g.dmg+' × '+g.pellets:g.dmg,tactical[id]?tactical[id]+' / '+g.reload:g.reload,g.price])),
inertia:table(['Preset','Response time','Hands','Camera'],Object.entries(inertiaPresets).map(([id,p])=>[p.label+(id===inertiaMode()?' (default)':''),p.response+'×',p.hands+'×',p.camera+'×'])),
stance:table(['Pose','Position · cm','Rotation · rad','FOV','Relief'],[['EFP',pos(EFP.position),pos(EFP.rotation),EFP.fov+'°',EFP.ironRelief+' cm'],['Sidearm',pos(HIP.position),pos(HIP.rotation),EYE_FOV+'°',-ADS.position.z+' cm']]),
print:table(['Soft wobble','Cold print','Target height'],[[true,false],[false,true],[true,true],[false,false]].map(([softWobble,coldPrint])=>[softWobble?'On':'Off',coldPrint?'On':'Off',softWobble?wobbleHeights.map(n=>n+'p').join(' / '):coldPrint?printHeight({coldPrint})+'p':'Saved detail'])),
tests:'Run a named test with `node --test tests/NAME.test.mjs`. These are recommended checks by area. The list is not a test report.\n\n'+table(['Area','Test names'],groups.map(([k,v])=>[k,v.split(' ').filter(x=>tests.includes(x+'.test.mjs')).join(' · ')]))
}
let pages=[]
function add(title,body,group){pages.push({title,body,group,id:'ch'+(pages.length+1)})}
const design=get('design.md').replace(/\{\{(\w+)\}\}/g,(_,k)=>{assert(a[k]);return a[k]})
for(const chunk of design.trim().split(/^# /m).filter(Boolean)){
 const [name,...lines]=chunk.split('\n')
 add(name,md(lines.join('\n')),'Design manual')
}
const count=pages.length
for(const f of ['ENGINE.md','AGENTS.md']){
 const input=src(f).split('\n').slice(1).join('\n').split('## Manual maintenance')[0].replace('Read and follow skills/self-refine-skill/SKILL.md','')
 add(f==='ENGINE.md'?'Engine reference':'Art and production rules','<p class="note">Project reference · '+f+'. Dated sections describe earlier builds. For current decisions, use the design chapters and decision register.</p>'+md(input),'Technical appendix')
}
const book=JSON.parse(get('dossier.json'))
let records=0
for(const [k,rows] of Object.entries(book)){
 const cover=k==='Start Here'
 const list=cover?rows.filter(r=>r.some(Boolean)):rows.slice(5)
 if(!cover)records+=list.length
 const content=cover?list.map(r=>'<p>'+esc(r.filter(Boolean).join(' · '))+'</p>').join(''):list.map(row=>{
 const n=k==='Decisions'?2:1
 return '<section class="record"><h3>'+row.slice(0,n).map(esc).join(' · ')+'</h3><dl>'+row.map((v,i)=> !v||i<n?'':'<dt>'+esc(rows[4][i])+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></section>'
 }).join('')
 add(cover?'Dossier guide':k,'<p class="note">Historical source · Worldbuilding Dossier, revision 02. Includes v48 observations, approved 2047 material and drafts. Dates, terms and older rates may be superseded. See <a href="#ch14">current decisions</a>.</p>'+content,'Dossier archive')
}
const seq=i=>String(i+1).padStart(2,'0')
const nav=pages.map((p,i)=>(pages[i-1]?.group!==p.group?'<h4>'+p.group+'</h4>':'')+'<a href="#'+p.id+'"><b>'+seq(i)+'</b>'+esc(p.title)+'</a>').join('')
const body=pages.map((p,i)=>'<article id="'+p.id+'"><small>'+esc(p.group)+' &nbsp; / &nbsp; '+seq(i)+'</small><h2>'+esc(p.title)+'</h2>'+p.body.replace(/<(\/?)h([1-5])\b/g,(_,s,n)=>'<'+s+'h'+(+n+1))+'<a class="up" href="#top">Back to contents ↑</a></article>').join('')
const b64=f=>read('dist/'+f).toString('base64')
const items={nav,body,records,count,mark:b64('mark.svg'),hero:b64('threshold-stairs.webp'),font:b64('lib/barlow-condensed-latin-800-normal.woff2'),license:esc(src('dist/lib/barlow-condensed-LICENSE.txt')),revision:get('edition.txt').trim()}
const html=get('layout.html').replace(/@@(\w+)@@/g,(_,k)=>{assert(items[k]);return items[k]})
 .replace(/src="ninth-horn\/([a-z]+)\.png"/g,(_,key)=>`src="data:image/png;base64,${read(dir+'ninth-horn/'+key+'.png').toString('base64')}"`)
assert(!html.includes('undefined°')&&!html.includes('@@')&&!html.includes('{{'))
assert(pages[13].title==='Writing and continuity')
write(file,html)
console.log(file,pages.length,'sections',records,'records',body.length,'characters')
