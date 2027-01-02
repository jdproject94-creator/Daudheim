import {looks as old,identity,irises,colors,kits,cleanName} from './lineage.js'
import {catalog,pool} from './m01-catalog.mjs'
import {rollName,callsignDeck} from './names.js'
import {showFigure} from './figure-loader.js'
const captions={face:'Face',eyes:'Eyes',hair:'Hair',beard:'Beard',mustache:'Mustache',toneIndex:'Skin tone',hairColor:'Hair color',coat:'Gear color',helmetStyle:'Helmet style',helmet:'Helmet color',start:'Starting kit'}
// The controls index the new catalog. Save records, thumbnail tiles and
// portrait rendering retain the edition-69 IDs used by the rest of the world.
const {toneIndex,coat,helmetStyle,helmet,start}=old
const looks={...catalog,toneIndex,coat,helmetStyle,helmet,start}
const base=pool.fromProfile(identity({}))
const saved=(key,index)=>pool.toIdentity({}, {...base,[key]:index})
const eyeSwatches=catalog.eyes.map((_,i)=>irises[saved('eyes',i).eyes])
const hairSwatches=catalog.hairColor.map((_,i)=>colors[saved('hairColor',i).color])
const faceTiles=catalog.face.map((_,i)=>saved('face',i).face)
export function creator(el,p,confirm,leave,editing=false){
 const original=identity(editing?p.identity:{name:rollName(0),beard:0,face:0})
 const draft={...original,...pool.fromProfile(original)}
 const profile=()=>identity(pool.toIdentity(draft,draft))
 const nextCall=callsignDeck()
 const names={[draft.nameMode]:draft.name}
 if(draft.otherName)names[draft.nameMode==='full'?'callsign':'full']=draft.otherName
 const prior=[]
 let view='portrait',keepFull=editing
 const row=key=>'<div class="birthRow" data-line="'+key+'"><span>'+captions[key]+'</span><div><button aria-label="Previous '+captions[key]+'" data-key="'+key+'" data-to="-1">‹</button><b></b><button aria-label="Next '+captions[key]+'" data-key="'+key+'" data-to="1">›</button></div></div>'
 const swatches=(key,list)=>'<div class="swatches" data-line="'+key+'"><span>'+captions[key]+'</span><div>'+list.map((v,i)=>'<button title="'+looks[key][i]+'" aria-label="'+looks[key][i]+'" data-key="'+key+'" data-value="'+i+'" style="--swatch:#'+v.toString(16).padStart(6,'0')+'"></button>').join('')+'</div></div>'
 el.innerHTML='<section class="birth" role="dialog" aria-label="Create your Field Operative"><div class="mirror"><div class="knotRing"></div><canvas tabindex="0" aria-label="Rotate character with drag or arrow keys"></canvas><small>ᛉ &nbsp; THE TOR &nbsp; / &nbsp; REGISTER OF THE LOST</small><div class="orbit"><button data-spin="-1" aria-label="Turn left">‹</button><button data-view="portrait">Portrait</button><button data-view="kit">Field kit</button><button data-spin="1" aria-label="Turn right">›</button></div></div><div class="book">'+
 '<header><div><small>ALTLAND &nbsp; / &nbsp; FIELD OPERATIVE</small><h2>Who are you?</h2></div><button aria-label="Cancel creation" id="forget">×</button></header>'+
 '<div class="nameKind" role="group" aria-label="Name type"><button data-kind="full">Full name</button><button data-kind="callsign">Callsign</button><span id="nameHint"></span></div><div class="inkName"><input id="trueName" aria-describedby="nameHint" maxlength="24" autocomplete="off" spellcheck="false" placeholder="Enter a name"><button id="rollName" title="Randomize name" aria-label="Randomize name"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" stroke-width="1.7"></rect><path d="M7.8 7.8h.1m8.3 0h.1M12 12h.1m-4.3 4.2h.1m8.3 0h.1" stroke-width="3.4" stroke-linecap="round"></path></svg><small>Roll</small></button></div>'+
 '<div class="chooseGender"><button data-key="gender" data-value="0">Man</button><button data-key="gender" data-value="1">Woman</button></div>'+
 '<div class="plates" role="group" aria-label="Face presets">'+looks.face.map((name,i)=>'<button data-key="face" data-value="'+i+'" title="'+name+'" aria-label="'+name+'" style="--x:'+(faceTiles[i]%4)*100/3+'%;--row:'+Math.floor(faceTiles[i]/4)+'"></button>').join('')+'</div>'+row('face')+row('toneIndex')+swatches('eyes',eyeSwatches)+row('hair')+swatches('hairColor',hairSwatches)+row('beard')+row('mustache')+row('coat')+row('helmetStyle')+row('helmet')+row('start')+
 '<p class="kitNote"></p><footer><button id="castLots" class="secondary">Randomize</button><button id="beginRun" class="primary">Enter The Tor &nbsp; ›</button></footer></div></section>'
 const panel=el.firstChild,input=panel.querySelector('input'),canvas=panel.querySelector('canvas')
 if(editing){
  panel.querySelector('[data-line="start"]').remove()
  panel.querySelector('h2').textContent='Your Field Operative'
  panel.setAttribute('aria-label','Edit character')
  panel.querySelector('#beginRun').textContent='Save changes'
  panel.querySelector('#forget').setAttribute('aria-label','Cancel changes')
 }
 function nameField(mode){
  draft.nameMode=mode
  const call=mode==='callsign',label=call?'Callsign':'Full name'
  for(const b of panel.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',b.dataset.kind===mode)
  panel.querySelector('#nameHint').textContent=call?'Radio identity':'Surname optional'
  input.setAttribute('aria-label',label)
  input.placeholder=call?'Enter a callsign':'First name or full name'
  const roll=panel.querySelector('#rollName')
  roll.title=call?'Randomize callsign':'Randomize name'
  roll.setAttribute('aria-label',roll.title)
  if(names[mode]==null)suggest()
  input.value=draft.name=names[mode]
  input.setCustomValidity('')
 }
 nameField(draft.nameMode)
 input.onfocus=()=>input.select()
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();panel.querySelector('#beginRun').focus()}}
 input.oninput=()=>{input.setCustomValidity('');names[draft.nameMode]=draft.name=input.value
  if(draft.nameMode==='full')keepFull=true}
 function refresh(){
  for(const b of panel.querySelectorAll('[data-key][data-value]'))b.setAttribute('aria-pressed',draft[b.dataset.key]===+b.dataset.value)
  panel.querySelector('.plates').style.setProperty('--y',draft.gender?2:0)
  panel.querySelector('[data-line="beard"]').hidden=!!draft.gender
  panel.querySelector('[data-line="mustache"]').hidden=!!draft.gender
  for(const line of panel.querySelectorAll('.birthRow')){
   const k=line.dataset.line
   line.querySelector('b').textContent=(k==='hair'&&draft.gender?catalog.womenHair:looks[k])[draft[k]]
  }
  panel.querySelector('.kitNote').textContent=editing?'You’ll keep your gear and everything you’ve earned.':kits[draft.start]
  for(const b of panel.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',view===b.dataset.view)
  const gear={...p.gear}
  if(!editing)Object.assign(gear,{hood:'hood',vest:'vest',pack:null})
  showFigure(canvas,{identity:profile(),gear,mounts:p.mounts},true,view==='portrait',false,view)
 }
 function suggest(){
  const call=draft.nameMode==='callsign'
  if(!call)keepFull=false
  input.value=draft.name=names[draft.nameMode]=call?nextCall(input.value):rollName(draft.gender,input.value)
  input.setCustomValidity('')
 }
 function refreshGivenName(){
  if(keepFull)return
  if(draft.nameMode==='full')suggest()
  else delete names.full
 }
 panel.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {key,value,to,spin}=b.dataset
  if(b.dataset.kind){nameField(b.dataset.kind);return}
  if(b.id==='forget'){leave();return}
  if(b.id==='beginRun'){
   if(!cleanName(input.value)){input.setCustomValidity(draft.nameMode==='callsign'?'Enter a callsign to continue.':'Enter at least a first name.');input.reportValidity();return}
   draft.otherName=names[draft.nameMode==='full'?'callsign':'full']||''
   draft.name=cleanName(input.value);confirm(profile());return
  }
  if(spin){import('./effigy.js').then(m=>m.turnBy(.56*Number(spin)));return}
  if(b.id==='rollName'){suggest();return}
  if(b.dataset.view)view=b.dataset.view
  if(b.id==='castLots'){
   Object.assign(draft,pool.forNPC(Math.floor(Math.random()*4294967296)))
   draft.toneIndex=0
   draft.helmet=0
   draft.coat=Math.floor(Math.random()*looks.coat.length)
   view='portrait'
   refreshGivenName()
  }
  if(key){
   const len=looks[key].length,old=draft.gender
   if(key==='gender')prior[old]={hair:draft.hair,face:draft.face,beard:draft.beard,mustache:draft.mustache,toneIndex:draft.toneIndex,hairColor:draft.hairColor,eyes:draft.eyes}
   if(key==='coat')draft.helmet=0
   draft[key]=to?(draft[key]+Number(to)+len)%len:+value
   if(key==='gender'&&old!==draft.gender){
    refreshGivenName()
    Object.assign(draft,prior[draft.gender]||{beard:0,mustache:0})
   }
   view=['coat','helmetStyle','helmet','start'].includes(key)?'kit':'portrait'
  }
  refresh()
 }
 refresh()
}

