import {tracks} from './music.js'
import {soundscape} from './sound.js'

const byId=id=>document.getElementById(id)
const notice=byId('notice')
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const players=[]
for(const {id,title} of tracks){
 const row=byId('track').content.firstElementChild.cloneNode(true)
 const button=row.querySelector('button'),seek=row.querySelector('input')
 const [time,duration]=row.querySelectorAll('.times span')
 const audio=new Audio()
 players.push(audio)
 audio.preload='metadata'
 audio.volume=.65
 row.querySelector('strong').textContent=title
 seek.setAttribute('aria-label','Seek in '+title)
 function refresh(){
  const active=!audio.paused&&!audio.ended
  row.classList.toggle('active',active)
  button.setAttribute('aria-label',(active?'Pause ':'Play ')+title)
  time.textContent=clock(audio.currentTime)
  if(Number.isFinite(audio.duration)&&audio.duration>0){
   seek.disabled=false
   seek.max=audio.duration
   seek.value=audio.currentTime
   seek.style.setProperty('--pos',100*audio.currentTime/audio.duration+'%')
   duration.textContent=clock(audio.duration)
   seek.setAttribute('aria-valuetext',time.textContent+' of '+duration.textContent)
  }
 }
 button.onclick=async()=>{
  notice.textContent=''
  if(!audio.paused){audio.pause();return}
  for(const other of players)if(other!==audio)other.pause()
  try{await audio.play()}
  catch(error){
   if(error.name!=='AbortError')notice.textContent='Could not play '+title+'. Try again.'
  }
 }
 seek.oninput=()=>{audio.currentTime=Number(seek.value);refresh()}
 for(const name of ['loadedmetadata','durationchange','play','pause','ended','timeupdate'])audio.addEventListener(name,refresh)
 audio.src=new URL('./music/'+id+'.mp3',import.meta.url)
 refresh()
 byId('tracks').append(row)
}

// Each kind of field sound can accompany the score. Replace only that
// layer when comparing two surfaces, calls or locations.
let sound
const layer={loop:null,step:null,call:null}
function cancel(kind){
 const entry=layer[kind]
 if(!entry)return
 clearTimeout(entry.timer)
 entry.button.classList.remove('active')
 entry.button.removeAttribute('aria-busy')
 if(kind==='loop'){
  entry.button.setAttribute('aria-pressed','false')
  sound?.habitat({})
 }
 layer[kind]=null
}
async function sample(kind,button,play){
 const stop=kind==='loop'&&layer.loop?.button===button
 cancel(kind)
 notice.textContent=''
 if(stop)return
 const entry=layer[kind]={button}
 button.setAttribute('aria-busy','true')
 try{
  if(!sound){
   sound=soundscape(undefined,undefined,true)
   sound.scene('audition')
  }
  sound.unlock()
  sound.volume(.82)
  await sound.primeField()
  // A later click or Stop all can supersede a pending bank decode.
  if(layer[kind]!==entry)return
  button.removeAttribute('aria-busy')
  button.classList.add('active')
  play(entry)
 }catch{
  if(layer[kind]!==entry)return
  cancel(kind)
  notice.textContent='Field audio unavailable. Check that audio is enabled and try again.'
 }
}
for(const button of byId('habitats').children){
 button.setAttribute('aria-pressed','false')
 button.onclick=()=>sample('loop',button,()=>{
  sound.habitat({[button.dataset.loop]:1})
  button.setAttribute('aria-pressed','true')
 })
}
const pace=byId('pace')
let sprint=false,crouch=false
for(const button of pace.children)button.onclick=()=>{
 sprint=button===byId('sprint')
 crouch=button===byId('crouch')
 for(const option of pace.children)option.setAttribute('aria-pressed',String(option===button))
}
for(const button of byId('surfaces').children){
 const surface=button.dataset.step
 button.onclick=()=>sample('step',button,entry=>{
  const running=sprint,duck=crouch,delay=duck?573:running?289:395
  let count=0
  function step(){
   if(layer.step!==entry)return
   if(count===4){cancel('step');return}
   sound.step(running,surface==='water'?.12:0,duck,false,surface)
   count++
   entry.timer=setTimeout(step,delay)
  }
  step()
 })
}
for(const button of byId('birds').children){
 button.onclick=()=>sample('call',button,entry=>{
  sound.crow(null,.63,1,button.dataset.call==='alarm')
  entry.timer=setTimeout(()=>cancel('call'),1250)
 })
}
function stopAll(){
 for(const player of players){
  player.pause()
  if(player.readyState)player.currentTime=0
 }
 for(const kind of Object.keys(layer))cancel(kind)
 sound?.volume(0)
 notice.textContent=''
}
byId('stop').onclick=stopAll
window.addEventListener('pagehide',stopAll)
