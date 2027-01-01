import {loadTime,inserted} from './ward-motion.js'
import {swingClips,swordStudy} from './sword-timing.js'
import {lightAttacks,lightDuration,joinLights} from './knife-combo.js'
// An isolated copy of the player's rigs. The Blender assets, materials, fitting
// rules and animation tracks all come from the game. Never change the player's
// equipment, ammunition, clock or active weapon to inspect one here.
import * as T from './lib/three.module.min.js'
import { items } from './gear.js'
import {viewFov} from './viewmodel.js'
import { guns, stkTactical } from './arsenal.js'
import { fittings, compatible, sockets } from './rig.js'
import { prepareArmory, hasModel } from './forge-rig.js'
import { compoundBow } from './bow-model.js'
import { kbpStages,kbpTactical } from './kbp-cycle.js'
import { talonStages, tacticalStages, talonTactical } from './talon-cycle.js'
import { audition } from './inspect-audio.js'
import { makeWeapon } from './weapon.js'
import { makeTools, durations } from './hands9.js'

const exchange=[['Paddle',.48],['Remove',.82],['Seat',1.63]]
const stkStages={
 Reload:exchange.map(([label,t])=>[label,t/stkTactical]),
 'Empty reload':[...exchange,['Pull',2.187],['Release',2.295]].map(([label,t])=>[label,t/guns.stk47.reload])
}
const side = -1.36
const hands = new Set(['CuffL', 'CuffR', 'Grip', 'Support'])
const palms = new Set(['Wrapped glove', 'Pinch grip', 'Knife grip', 'Support palm', 'Focus palm'])
const tiltBlade = new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0), -Math.PI/2)

let shared
function makeRig() {
  const root = new T.Group()
  root.name = 'Player equipment'
  root.aspect = 16/9
  const weapon = makeWeapon(root), tools = makeTools(root)
  const find = name => root.getObjectByName(name)
  const shade = find('First person').children.find(o => o.isMesh && o.renderOrder === 10)
  const masked = []
  function hide(o) {
    if (!o.visible) return
    masked.push(o)
    o.visible = false
  }
  function reset() {
    for (const o of masked) o.visible = true
    masked.length = 0
    root.quaternion.identity()
  }
  // Isolate a complete animated subtree in its local orientation. Keep its
  // original parentage so the next pose can still solve wrists and sleeves.
  function isolate(node, axis = node) {
    for (let n = node; n !== root; n = n.parent)
      for (const child of n.parent.children) if (child !== n) hide(child)
    for (let n = axis; n !== root; n = n.parent) root.quaternion.premultiply(n.quaternion)
    root.quaternion.invert()
  }
  // Settle the draw in one step. Sampling the animation tracks at an absolute
  // phase makes seeking backwards and switching clips independent of frame rate.
  function equip(id, options = {}) {
    tools.update()
    weapon.setHidden(false)
    weapon.update({weapon:id, dt:.5, time:0, rounds:guns[id]?.cap, reserve:72, ...options})
    if (shade) hide(shade) // camera-space vignette, not part of the optic
  }
  function tool(options) {
    weapon.setHidden(true)
    tools.update({dt:.5, ...options})
  }
  function profile(id) {
    const gun = find(guns[id].name)
    isolate(gun)
    for (const child of gun.children) if (hands.has(child.name)||child.userData.heldHand) hide(child)
  }
  return {root, find, reset, hide, isolate, equip, tool, profile}
}

function entry(id, name, detail, clips, sample, {
  gun, group='Equipment', yaw=.36, orbitOnly=['Profile']
} = {}) {
  return {
    id, name, detail, group,
    async create() {
      await prepareArmory(gun)
      for (const key of ['val','pm','knife',gun]) {
        if (key && key!=='stk47' && key!=='bow' && !hasModel(key)) throw new Error('Unable to load ' + key + ' from the armory')
      }
      const rig = shared ??= makeRig()
      const playback = {}
      return {
        ...(gun==='wardbore'?{
          audition:(sound,clip,duration,from,to)=>audition(sound,clip,duration,from,to,gun),
          rest:{Reload:.42,'Empty reload':.42}
        }:{}),
        ...(gun==='val'||gun==='pm'||gun==='stk47'?{
          markers:gun==='stk47'?stkStages:gun==='pm'?kbpStages:{Reload:tacticalStages,'Empty reload':talonStages},
          audition:(sound,clip,duration,from,to)=>audition(sound,clip,duration,from,to,gun),
          rest:{Reload:.42,'Empty reload':.42,Equip:.42}
        }:{}),
        root:rig.root, clips, yaw, eyeFov:viewFov(gun), firstPerson:orbitOnly.length < Object.keys(clips).length, orbitOnly,
        pose(clip, t = 0) {
          rig.reset()
          sample(rig, clip, t, clips[clip] ? t / clips[clip] : 0, playback)
        }
      }
    }
  }
}

// One complete stride at the unmodified player movement speeds in game.js.
const movement = {Walk:2*Math.PI/(3.68*2.16), Sprint:2*Math.PI/(6.24*1.74)}
function gait(clip, phase) {
  if (!movement[clip]) return
  const sprint = Number(clip === 'Sprint')
  return {walk:.6 + .13*sprint, sprint, stride:phase*2*Math.PI}
}

function archery(id,g){
  return entry('gun-'+id,g.name,'Hunting · Split limbs, twin cams and an open pin sight',
    {Profile:0,Held:0,Aim:0,Draw:2.9,Nock:g.reload,...movement},(rig,clip,t,phase)=>{
      const show=clip==='Draw',age=t-1.43
      const ads=clip==='Aim'?1:show?Math.min(1,t/.49,Math.max(0,1-age/.52)):0
      const pull=show&&age<.48?Math.max(0,Math.min(1,(t-.23)/.75)):ads
      const reload=show?Math.max(0,(age-.3)/g.reload):0
      rig.equip(id,{
        ...gait(clip,phase),time:t,ads,bowAge:show&&age>=0?age:1,bowDraw:pull*pull*(3-2*pull),
        kick:show&&age>=0?Math.max(0,1-age*8.4):0,
        reload:clip==='Nock'?phase:reload<1?reload:0,
        rounds:clip==='Nock'||show&&age>=0&&reload<1?0:1
      })
      if(clip==='Profile')rig.profile(id)
    },{gun:id,group:'Weapons',yaw:side})
}
function firearm([id, g]) {
  if(id==='bow')return archery(id,g)
  const mounts = {}
  for (const part of [id==='stk47'?'holo1':'arc1','tube','front','rail','longmag','stock'])
    if (compatible(id,part)) mounts[fittings[part][0]] = part
  const clips = {Profile:0, Held:0, Aim:0, Reload:id==='stk47'?stkTactical:id==='val'?talonTactical:id==='pm'?kbpTactical:g.reload, 'Empty reload':g.reload, ...movement}
  if(id==='wardbore')Object.assign(clips,{Idle:4.28,Equip:.62,'Raise sights':1.6,Fire:1.48,Reload:loadTime(3)})
  if (id === 'stk47') {Object.assign(clips,{Idle:4.27,Equip:.62,'Raise sights':1.6});clips.Fire = 1.4; clips.Burst = clips['Aimed burst'] = 1.8; clips.Inspect = 5.06; clips['H-1 aim'] = 0}
  if (id === 'pm') Object.assign(clips,{Idle:4.27,Equip:.62,'Raise sights':1.6,Fire:1.3})
  if (id === 'val') Object.assign(clips,{Idle:4.27,Equip:.62,'Raise sights':1.6,Fire:1.3,Burst:1.78,'Aimed burst':1.78,Inspect:5.06})
  if (Object.keys(mounts).length) clips.Fitted = 0
  return entry('gun-'+id, g.name, g.label + ' · ' + g.cap + ' rounds', clips, (rig, clip, t, phase) => {
    const empty = clip === 'Empty reload'
    const count=id==='wardbore'?(empty?g.cap:clip==='Reload'?3:0):0
    const inspect = clip === 'Inspect'
    // The same linear recoil recovery as game.js, sampled without timers.
    const aimedBurst = clip==='Aimed burst'
    const shots = aimedBurst || clip==='Burst' ? 5 : clip==='Fire' ? 1 : 0
    const age = t - .28
    const n = Math.min(shots, Math.max(0, Math.floor(age / g.delay)+1))
    const shotTime = n ? age-(n-1)*g.delay : 1
    rig.equip(id, {
      shotTime, shotIn:shots&&!n?-age:undefined, kick:Math.max(0, 1-shotTime*8.4),
      ...gait(clip, phase),
      time:inspect ? 14.39 + t : t, inspect,
      equip:clip==='Equip'?Math.min(1,t*3.9):undefined,
      ads:clip==='Raise sights'?T.MathUtils.smoothstep(t,.18,.41)*(1-T.MathUtils.smoothstep(t,1.12,1.39)):aimedBurst || clip === 'Aim' || clip === 'H-1 aim' ? 1 : 0,
      reload:clip === 'Reload' || empty ? phase : 0,
      insertCount:count||undefined,rounds:count?g.cap-count+inserted(t,count):empty ? 0 : g.cap-n, mounts:clip === 'Fitted' || clip === 'H-1 aim' ? mounts : undefined
    })
    if (clip === 'Profile' || clip === 'Fitted') rig.profile(id)
  }, {gun:id, group:'Weapons', yaw:side, orbitOnly:['Profile','Fitted']})
}

const comboCount=9
const pair=[{direction:-1,roll:.19},{direction:1,roll:.13}]
pair[0].outgoing=pair[1].incoming=joinLights(pair[0],pair[1])
const knife = entry('gun-knife', 'FM-500', 'Slash, forward thrust and reverse-grip stab',
  {Profile:0, Held:0, Sequence:4.4, Combo:comboCount*lightDuration, 'Double cut':2*lightDuration, Slash:lightDuration, Thrust:lightDuration, Stab:.84, ...movement, Skinning:2.65},
  (rig, clip, t, phase, playback) => {
    if(clip==='Double cut'){
      const i=t<lightDuration?0:1
      rig.equip('knife',{time:t,blade:{...pair[i],phase:t/lightDuration-i}})
      return
    }
    if(clip==='Combo'){
      // Scrubbing samples the same moves. A new loop draws a fresh series.
      if(!playback.combo||(playback.time>phase+.8&&phase<.03)){
        const next=playback.nextLight??=lightAttacks()
        let incoming=playback.combo?.at(-1).outgoing
        playback.combo=Array.from({length:comboCount},()=>{
          const stroke=next()
          stroke.incoming=incoming
          stroke.outgoing=incoming=joinLights(stroke,next.peek())
          return stroke
        })
      }
      playback.time=phase
      const index=Math.min(comboCount-1,Math.floor(t/lightDuration))
      const u=t/lightDuration-index
      rig.equip('knife',{time:t,blade:{...playback.combo[index],phase:u}})
      return
    }
    if(clip==='Sequence'){
      if(t>=1.07&&t<1.62){clip='Slash';phase=(t-1.07)/.55}
      else if(t>=1.68&&t<2.23){clip='Thrust';phase=(t-1.68)/.55}
      else if(t>=2.48&&t<3.32){clip='Stab';phase=(t-2.48)/.84}
    }
    const blade = ['Slash','Thrust','Stab'].includes(clip) ? {
      phase, heavy:clip === 'Stab', reverse:clip === 'Thrust'
    } : null
    rig.equip('knife',{time:t, blade, skin:clip === 'Skinning' ? phase : null, ...gait(clip,phase)})
    if (clip === 'Profile') {
      rig.isolate(rig.find('Hilt pivot'))
      rig.root.quaternion.premultiply(tiltBlade)
    }
  }, {group:'Weapons', yaw:side})

const sword = entry('gun-zweihander','Zweihänder','Two-handed greatsword · leather wrap and swept quillons',
  {Profile:0,Held:0,...swingClips,...movement},(rig,clip,t,phase)=>{
    rig.equip('zweihander',{time:t,...swordStudy(clip,phase),...gait(clip,phase)})
    if(clip==='Profile')rig.isolate(rig.find('Zweihänder'))
  },{group:'Weapons',yaw:.12})

const gloves = entry('gear-hands', 'Player hands', 'First-person gloves, cuffs and sleeves',
  {Arms:0, 'Left hand':0, 'Right hand':0, 'Rifle grip':0, 'Pistol grip':0, 'Knife grip':0, Reload:stkTactical},
  (rig, clip, t, phase) => {
    if (clip === 'Rifle grip' || clip === 'Pistol grip' || clip === 'Reload') {
      rig.equip(clip === 'Pistol grip' ? 'pm' : 'stk47', {time:t, reload:phase})
      return
    }
    rig.equip('knife')
    if (clip === 'Left hand' || clip === 'Right hand') {
      const hand = rig.find('FM-500').getObjectByName(clip.split(' ')[0])
      rig.isolate(hand)
    } else if (clip === 'Arms') rig.hide(rig.find('Hilt pivot'))
  }, {orbitOnly:['Left hand','Right hand']})

// The armor slot changes the tint of the actual first-person cuffs.
function clothing(slot, name, ids) {
  const choices = Object.fromEntries(ids.map(id => [items[id][0],id]))
  const clips = Object.fromEntries(Object.keys(choices).map(label => [label,0]))
  const result = entry('gear-'+slot, name, 'As worn in first person', clips, (rig, clip) => {
    rig.equip('knife',{gear:{[slot]:choices[clip]}})
    rig.hide(rig.find('Hilt pivot'))
  }, {orbitOnly:[]})
  result.keywords = Object.keys(choices).join(' ')
  return result
}

const tablet = entry('gear-tablet', 'Muninn FT-12', 'Field terminal manufactured by Mimir',
  {Held:0, Broadcast:9}, (rig, clip, t) => {
    rig.equip(null, {tablet:true, time:clip === 'Broadcast' ? 6 + t : 9.8})
  }, {yaw:.18, orbitOnly:[]})

function equipment([id, name, detail, action, duration]) {
  const clips = {Profile:0, Held:0, [action]:duration ?? durations[id]}
  if(id==='water')clips.Refill=durations.water
  return entry('gear-'+id, name, detail, clips, (rig, clip, t, phase) => {
    const consume = clip==='Refill' ? {id,phase,held:true,refill:true,water:0}
      : id === 'kit' || id === 'water' || id === 'coffee' || action === 'Eat' ? (clip === action ? {id, phase, held:true} : null)
      : durations[id] ? {id, phase:clip === action ? phase : .15} : null
    rig.tool({
      tool:id, time:t, consume, signal:.67, throwPhase:id === 'echo' ? phase : null,
      zoom:id === 'binoculars' ? .785 * Math.sin(Math.PI*phase)**2 : 0
    })
    if (clip === 'Profile') {
      const item = rig.find('Field equipment').getObjectByName(id)
      if (id === 'kit') return rig.isolate(item.children[0])
      rig.isolate(item, item.children[0])
      item.traverse(node => { if (palms.has(node.name)) rig.hide(node) })
    }
  })
}

const bolt = entry('gear-bolt', 'Threaded bolt', 'Thrown to test a Wunder',
  {Profile:0, Throw:.82}, (rig, clip, t, phase) => {
    rig.tool({tool:'echo', time:t, throwPhase:phase})
    if (clip === 'Profile') rig.isolate(rig.find('Threaded bolt'))
  })

function attachment([part, [slot, , name]]) {
  const gun = part==='holo1'?'stk47':slot==='muzzle'?'pm':'val'
  return entry('fitting-'+part.toLowerCase(), name, sockets[slot] + ' · ' + guns[gun].name,
    {Profile:0, Mounted:0, Held:0, Aim:0}, (rig, clip) => {
      rig.equip(gun, {mounts:{[slot]:part}, ads:clip === 'Aim' ? 1 : 0})
      if (clip === 'Profile') rig.isolate(rig.find(name))
      if (clip === 'Mounted') rig.profile(gun)
    }, {gun, yaw:side, orbitOnly:['Profile','Mounted']})
}

export const arms = [
  ...Object.entries(guns).map(firearm), knife, sword, gloves, tablet,
  clothing('vest','Sleeve colors',['vest','scout','heavy','ghost','eclipse','winter','bastion','ion','reeds']),
  ...[
    ['echo','Echo detector','Tracks nearby Wunders. Comes with a bolt.','Throw',.82],
    ['binoculars','K-6 field glasses','6×42 binoculars','Focus',1.2],
    ['kit','Trauma kit','A7 field stimpack · SPEC-2047','Inject'],
    ['ale','Horn Helles','Brown glass · 5.2% ABV · The Tor','Drink'],
    ['water','Field canteen','Dornwald · 0.75 L · Two drinks','Drink'],
    ['coffee','Tinned coffee','No. 7 · Black · 250 ml','Drink'],
    ['ration','Field ration','Pressed meat between rye crackers','Eat'],
    ['roast','Smoked boar','Smoked boar in rye flatbread','Eat',durations.ration],
    ['porridge','Barley porridge','Barley cooked in stock with onions','Eat',durations.stew],
    ['stew','Hunter’s stew','Smoked boar and potatoes with a field spoon','Eat']
  ].map(equipment),
  bolt, ...Object.entries(fittings).map(attachment)
]

// Freeze just the weapon pieces, with their actual sights and attachments.
// Do not parent the first-person armature into the inventory scene.
let rack
export async function carriedGun(id,mounts){
 if(id==='bow'){
  // The inventory figure carries the unloaded bow crosswise with the
  // grip in its right hand and the far limb resting on the left palm.
  const out=new T.Group(),item=new T.Group()
  out.add(item)
  const bow=compoundBow(item)
  bow.shaft.removeFromParent()
  item.scale.setScalar(.01)
  item.rotation.x=Math.PI/2
  return out
 }
 if(id==='wardbore'){
  const out=new T.Group(),prop=new T.Group()
  const {wardModel}=await import('./wardbore.js')
  wardModel(prop)
  prop.scale.setScalar(.01);prop.rotation.y=-Math.PI/2
  prop.position.x=-.148;out.add(prop)
  return out
 }
 await prepareArmory(id)
 if(id!=='stk47'&&!hasModel(id))return
 const rig=rack??=makeRig()
 rig.reset();rig.equip(id,{mounts});rig.profile(id)
 const item=new T.Group()
 rig.root.updateMatrixWorld(true)
 rig.root.traverseVisible(node=>{
  if(!node.isMesh)return
  const m=new T.Mesh(node.geometry,node.material)
  node.matrixWorld.decompose(m.position,m.quaternion,m.scale)
  item.add(m)
 })
 rig.reset()
 const box=new T.Box3().setFromObject(item),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
 if(size.length()<.001)return
 for(const piece of item.children)piece.position.sub(center)
 const long=Math.max(size.x,size.y,size.z)
 item.scale.setScalar((id==='pm'?.234:Math.min(1.19,Math.max(.54,long>.1&&long<2?long:long*.01)))/long)
 if(long===size.z)item.rotation.y=-Math.PI/2
 if(long===size.y)item.rotation.z=-Math.PI/2
 const out=new T.Group();out.add(item)
 return out
}
