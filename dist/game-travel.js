import {passage,walkView,steps,throughGate} from './gate-walk.js'
import {atDoor,board} from './messel-route.js'
import {updateCampHud} from './camp-hud.js'
import {redeem} from './intake.js'
import {zero} from './handling.js'
import {stepSurface} from './step-surface.js'
import {messelSteps} from './messel.js'
import {loadSteps} from './loading-steps.js'
import {stone,atStone,landing,perimeter} from './crossing.js'
import {myths} from './myths.js'
import {assetStage,presented} from './asset-stage.js'
import {dist} from './movement.js'
import {survey} from './sector.js'
const {cos,hypot,abs,atan2}=Math

export function createTravel({
  runtime,sound,ui,progress,metrics,turns,renderer,soft,print,cam,eye,
  inertia,land,obel,emil,stories,gates,entries,phys,dynamics,hostiles,
  deer,smallGame,wild,extras,updateHabitat,life,rider,signs,crossers,actions,registry,
  indexBodies,readings,populate,outgoing,rounds,camera,render
}){
 async function preparePit(report){
  const built=await loadSteps(messelSteps(eye.userData.handMats),(label,i)=>report(.15*i,label))
  const assets=assetStage(renderer,soft?48:144,print.prepareMaterial)
  assets.collect(built.scene)
  await assets.run(built.scene,cam,null,null,(f,label)=>report(.6+.4*f,f<.17?label:'Pre-rendering Messel Pit'))
  runtime.pitPhys=perimeter(built.walls)
  runtime.pit=built
 }
 function resonance(){
  const p=runtime.p
  if(p.inMessel){
   p.byLift=runtime.pit.atLift(p)
   if(!p.hoist&&atDoor(p)&&!p.vy){
    p.focus={what:'lift',text:p.rim?'Wait & ride to the Obelisk':'Wait & ride to Messel rim',use:()=>board(runtime)}
   }
   if(p.rim||p.hoist){
    if(!p.hoist&&Math.abs(p.x-7)<2.25&&p.z> -165&&p.z< -161&&cos(p.yaw)>.3)
     p.focus={what:'plaque',text:'Read the Messel plaque'}
    sound.obelisk(0)
    return 0
   }
  }
  const {near,strength,approaching}=atStone(p)
  const gate=p.scene?.gate?p.scene:null
  if(approaching&&!p.inMessel&&!p.opening&&p.firstTape===0)p.firstTape=1
  sound.obelisk(strength)
  land.freight?.focus(p);crossers(p,runtime.t);gates.focus(p)
  if(p.inMessel){
   if(runtime.pit.atReader(p))p.focus={what:'reader',text:'Trade Field Tapes'}
   else if(runtime.pit.atSamples(p))p.focus={what:'samples',text:'Read excavation log'}
  }else{
   obel.update(runtime.t,strength,p.climate.light,hypot(p.x-stone.x,p.z-stone.z),
    Math.max(crossers.wake||0,gate?.side===1?gate.wake:0),gate?.side===-1?gate.wake:0)
   if(!p.focus&&!p.opening&&!p.scene&&!p.consume&&!p.skin){
    stories.focus(p)
    const obj=!p.focus&&myths.find(o=>dist(p,o)<o.radius*.79)
    if(obj)p.focus={what:'myth',obj,text:'Examine  /  '+obj.name}
   }
  }
  if(!p.inMessel&&!p.opening&&!p.scene&&!p.skin&&!p.consume&&p.z>18.25&&p.z<20.33&&abs(p.x-12.45)<1.65&&(runtime.iso?.active?(!runtime.iso.aim&&!p.interactionContact&&(!p.focus||p.focus.what==='chat')):cos(p.yaw)>.28))
   p.focus={what:'chat',point:{x:12.45,z:17.45},text:'Talk to Emil',speaker:emil.root.userData.contact}
  const c=runtime.iso?.active?p.interactionContact:p.contact
  if(!p.inMessel&&c&&!c.hostile&&!c.undr&&!c.drone&&c.distance<3.75&&!p.opening&&!p.skin&&!p.consume&&!p.scene){
   const action=p.focus?.what
   const trading=action==='market'&&(c.place===p.focus.obj?.id&&registry[c.place]?.name===c.name||p.focus.obj?.kind==='patrol'&&c.actor?.s?.id===p.focus.obj.squad)
   if(runtime.iso?.active&&c.nearby&&action&&action!=='chat'&&!trading){
    // A nearby person is the fallback only. An actual object interaction
    // retains priority unless the player has deliberately pointed at the person.
   }else if(c.place==='broker')p.focus={what:'contract',point:c.point,text:'Metzger  /  Hunting & trade'}
   else if(!trading)p.focus={what:'chat',point:c.point??(c.actor?{x:c.actor.x,z:c.actor.z}:undefined),text:'Talk to '+c.name,contact:c}
  }
  if(near&&!p.opening&&!p.skin&&!p.consume&&!p.scene){
   p.focus={what:'stone',text:'Read the Obelisk archive'}
  }
  entries?.focus(p)
  land.hunt?.door.focus(p,sound)
  actions.focus(p)
  stories.doors?.focus(p)
  return strength
 }
 function cross(){
  if(!runtime.steppedIn||runtime.p.scene)return false
  runtime.steppedIn=false
  const p=runtime.p,returning=!p.inMessel
  const event=p.life?.passage
  if(returning){
   // The field simulation pauses during the player walk. Let the
   // operative finish first so the camera never overtakes a frozen pack.
   if(p.z>stone.z&&event&&p.elapsed>=event.at&&
      !throughGate(event.z-stone.z,p.elapsed-event.at).hidden)return false
  }else if(runtime.pit.gateBusy?.(runtime.pitClock,Math.sign(p.z)))return false
  const dest=returning?{x:0,z:15.6}:landing(runtime.p,land,phys)
  if(!dest){ui.notify('No safe landing point. Try again.');return false}
  const s=p.scene=passage(p,p.inMessel?0:stone.z)
  s.dest=dest;s.wake=s.shroud=0
  p.focus=p.contact=p.interactionContact=null
  runtime.free?.reset();turns.reset()
  ui.gateHUD?.(true)
  render(0)
  return true
 }
 function walkGate(dt){
  const p=runtime.p,s=p.scene
  if(!s?.gate)return
  const previous=s.age
  s.age=Math.min(s.duration,previous+dt)
  const view=walkView(s)
  s.shroud=view.shroud;s.wake=view.wake
  if(p.inMessel)p.pitTime=runtime.pitClock+=dt
  else runtime.t+=dt
  const contact=Math.floor((steps.edge-view.d)/steps.run)
  if(contact>=0&&contact<steps.count&&contact!==(s.contact??-1)){
   s.contact=contact
   sound.step(false,0,false,false,'stone',0)
  }
  // The crest falls under the veil just before the realm changes.
  if(previous<1&&s.age>=1)sound.cue(p.inMessel?'hazeIn':'hazeOut',.42)
  render(dt)
  if(s.age<s.duration)return
  // The simulation stays on the safe side of the rail until the destination
  // is ready. Saves and failed loads can never strand a body inside the stone.
  const dest=s.dest,returning=!p.inMessel
  p.scene=null
  p.focus=p.contact=p.interactionContact=null
  metrics?.start(returning?'To Messel':'To Daudheim')
  if(!returning)ui.checkpoint?.('crossing')
  if(returning&&!runtime.pit){
   // The main loop pauses synchronously. Commit the crossing only once
   // all assets are ready so a failed upload leaves the player in place.
   ui.loadPit(async()=>{
    await preparePit((f,label)=>progress(4+87*f,label))
    await progress(93,'Preparing the view')
    arrive(dest,true)
    await presented(renderer.getContext())
   })
  }else{
   arrive(dest,returning)
   ui.crossed()
  }
  return true
 }
 function arrive(dest,returning){
  const p=runtime.p
  turns.reset();inertia.reset()
  actions.clear(p);zero(p);rounds.clear();outgoing.clear();dynamics?.reset()
  Object.assign(p,dest,{inMessel:returning,rim:false,hoist:null,pitTime:0,crossings:(p.crossings||0)+1,
   y:0,vy:0,pitch:returning?.23:-.04,yaw:returning?0:atan2(dest.x,dest.z-stone.z),
   lit:false,near:false,crouch:false,stance:0,lean:0,walk:0,gait:0,ads:0,sprint:0,
   blade:null,queuedCut:null,reload:0,shake:0,kick:0,hurt:0,hit:0,
   focus:null,contact:null,interactionContact:null,alert:0,boss:null,hazard:null,nearHeat:false,emission:null})
  runtime.thunder=runtime.lightning=runtime.pitClock=0
  runtime.indoor=null
  if(!returning){
   p.lastLanding=p.x+','+p.z
   p.tile=null;survey(p,land)
   phys.crowd.begin()
   life.reset(p);hostiles.reset(p);wild.reset(p);deer.reset(p);smallGame.reset(p);signs.reset();rider.reset();stories.reset();extras.reset(p)
   runtime.refresh=runtime.t+.18;populate();indexBodies(p)
  }
  runtime.gateClear=1
  render(0)
 }
 function cashTapes(id){
  const p=runtime.p
  if(!p.inMessel||!runtime.pit?.atReader(p)||p.focus?.what!=='reader')return
  const sale=redeem(p,id)
  if(sale){
   runtime.pit.submit(runtime.pitClock,sale.amount,sale.count)
   if(sale.exchange){
    eye.userData.handMats.wear.update(p.gear,p.identity)
    p.swap={age:0,amount:sale.amount}
   }
   else sound.cue('meshPacket',.23,.77)
  }
  return sale
 }
 function pitFrame(dt){
  const p=runtime.p
  camera()
  // The shared camera stays parented to the dormant Daudheim scene.
  cam.updateMatrixWorld(true)
  const proximity=resonance()
  runtime.pit.scene.userData.gateShroud=p.scene?.shroud||runtime.gateClear||0
  runtime.pit.update(runtime.pitClock,cam,proximity,p.swap,sound,p.scene?.gate?p.scene:null)
  p.checkingIn=!!p.hoist||(!p.rim&&runtime.pit.inside(p))
  p.intakeFocus=p.hoist?(p.rim?'Descending':'Ascending')+'   /   '+Math.round(p.y)+' m above pit floor':p.rim?
   (p.byLift?'Personnel lift   /   Pit floor':p.z> -155&&p.x<8?'Grube Messel   /   Observation deck':p.z> -155?'Rim bridge   /   Visitor centre '+Math.ceil(165+p.z)+' m':'Grube Messel   /   Altland'):runtime.pit.inspect(p)
  sound.listen?.(p,cam,p.checkingIn,0,null,land,stepSurface)
  sound.weather?.(.85,p.checkingIn,.66)
  updateHabitat(p,dt,p.checkingIn)
  updateCampHud(p)
  ui.draw(p,0,50,readings(p))
  print.draw(runtime.pit.scene,cam,null,eye,.45)
 }
 return {preparePit,resonance,cross,walkGate,cashTapes,pitFrame}
}
