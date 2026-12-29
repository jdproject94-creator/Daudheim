import {rememberAnimal} from './roaming.js'
import {playerTrail} from './discharge.js'
import {claimBounty} from './bounties.js'
import {prepareChart} from './atlas.js'
import {fieldJobs} from './field-jobs.js'
import {campSites} from './camp-sites.js'
import {crossings} from './field-command.js'
import {lightAttacks,lightDuration,recoverySpan,prepareLight,continueLight} from './knife-combo.js'
import {weaponInertia} from './weapon-inertia.js'
import {coverTilt} from './cover-tilt.js'
import {updateCampHud} from './camp-hud.js'
import {viewLighting} from './view-light.js'
export {prepareBarrows} from './barrows.js'
export {playPointer} from './play-pointer.js'
import {canLook,frameLook} from './look-input.js'
import {targetLines,printHeight} from './field-style.js'
import {drawBatches,prepareBatches,seatBatches} from './patrol-batches.js'
import {FieldScene,patrolView} from './field-scene.js'
import {impactPool} from './impact-pool.js'
import {waterContact} from './field-contact.js'
import {playerBody} from './player-body.js'
import {capture} from './recorder.js'
import {fieldCamera} from './field-camera.js'
import {swapDuration,swapCaption} from './tape-swap.js'
import {redeem} from './intake.js'
import {villageWatch} from './village-watch.js'
import {nightWatch} from './night-watch.js'
import {gallopLength,walkLength,biteRate,biteHit} from './stray-motion.js'
import {biteCues,strayPresence,pawCues} from './stray-audio.js'
import {runSpeed,coordinate,chasePoint} from './stray-pack.js'
import {boarGait,boarPresence,hoofStrike,resetBoar,updateBoar} from './boar-combat.js'
import {onKit} from './deposits.js'
import {fieldLight} from './field-light.js'
import {fieldDynamics} from './field-dynamics.js'
import {fieldCinema,studioMode} from './field-cinema.js'
import {fieldTools,physicsEnabled} from './field-tools.js'
import {EYE_FOV} from './viewmodel.js'
import {frameAim,aimLeft,worldSocket} from './weapon-hud.js'
import {zero,turnDial,optics,lookScale,recoil,settle} from './handling.js'
import {populatePacks,resetHunt,hunt} from './packhunt.js'
import {vitality} from './toughness.js'
import {kitActions,canteenView} from './fieldkit.js'
import {stkMode} from './stk-cycle.js'
import {base,spec} from './rig.js'
import {makeTools,barHand} from './hands9.js'
import {aisle,drawRifle,welcomeView,welcomeCues,serveBottle} from './homecoming.js'
import {scouting} from './optics.js'
import {ground,water} from './terrain.js'
import {stepSurface} from './step-surface.js'
import {ecology} from './ecology.js'
import {recognition} from './recognition.js'
import {magazine} from './ballistics.js'
import {wildlife} from './wildlife.js'
import {habitat} from './habitat.js'
import {nearFire} from './records.js'
import {caches,wreckWalls} from './caches.js'
import * as T from './lib/three.module.min.js'
import {stormRider} from './storm-rider.js'
import {hunting} from './hunting.js'
import {wildSigns} from './wildsigns.js'
import {expeditionSteps} from './expedition.js'
import {transit} from './transit.js'
import {hallDoors,hallView} from './hall-doors.js'
import {torGates} from './tor-gates.js'
import {wardSite} from './ward.js'
import {obelisk} from './obelisk.js'
import {messelSteps} from './messel.js'
import {loadSteps} from './loading-steps.js'
import {stone,atStone,entersStone,landing,perimeter,relocate,recoverBanks} from './crossing.js'
import {myths} from './myths.js'
import {courtyard} from './courtyard.js'
import {tavern} from './tavern.js'
import {barkeep} from './barkeep.js'
import {landscapeSteps} from './land.js'
import {warmPatrols,warmRaiders} from './patrol-warmup.js'
import {assetStage,presented} from './asset-stage.js'
import {frameBudget,simulationDelta,stepCount} from './frame-budget.js'
import {stageCreature,recycleFall} from './ragdoll.js'
import {monsterRig} from './monsterrigs.js'
import {makeHollow} from './hollow.js'
import {makeBeast,settlement} from './actors.js'
import {anomalies} from './anomalies.js'
import {warmGun,cuesFor} from './forge-rig.js'
export {prepareCast} from './identities.js'
export {prepareArmory} from './forge-rig.js'
import {weaponRain} from './weapon-rain.js'
import {makeWeapon} from './weapon.js'
import {holdupNotice} from './holdup.js'
import {bindCrowd} from './crowd.js'
import {biome} from './biomes.js'
import {thermalStep} from './thermal.js'
import {shadeAt} from './field-shade.js'
import {collision,clamp,dist,meleeHeight,travelStep,headwind,underCover} from './movement.js'
import {shelter} from './shelter.js'
import {deerHerd} from './deer-herd.js'
import {prepareDeer} from './red-deer.js'
import {recordWound,predation} from './predation.js'
import {registerTime} from './registry.js'
import {updateEmission,shelterGuide} from './emission.js'
import {quietDen,firstDusk,READY,ease,conditions,LIMIT,safe,culls,broker,survey} from './sector.js'
import {stats,use} from './gear.js'
const {sin,cos,min,max,hypot,abs,random,PI,atan2,floor}=Math
const V=(...v)=>new T.Vector3(...v)
import {guns,gunSound,issueRifle} from './arsenal.js'
import {fieldReadings} from './field-readings.js'
import {formatClock} from './display-units.js'
import {hourSeconds,places,crossesBoom} from './sector.js'
import {field} from './field.js'
import {factions} from './factions.js'
import {snapshot,restore} from './vault.js'
import {initRun,objectives,survive,sleepFor,xp,task,cullOffers,rep,finances,receive} from './orders.js'
export async function createGame(canvas,cfg,sound,ui,progress){
 const metrics=ui.metrics?.begin?ui.metrics:null
 const trace=new URLSearchParams(globalThis.location?.search).get('cameraDebug')==='1'
  ?(await import('./look-diagnostics.js')).lookDiagnostics(ui):null
 let nextLight=lightAttacks(),knifeTail=null
 const turns=frameLook(trace)
 await progress(13,'Starting the renderer')
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
 // Query the live renderer, avoiding a second GPU context during startup.
 const gl=renderer.getContext(),driver=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=driver?gl.getParameter(driver.UNMASKED_RENDERER_WEBGL):''
 const soft=/swiftshader|llvmpipe|lavapipe|software rasterizer|software renderer|virgl|virtualbox|microsoft basic/i.test(gpu)
 renderer.autoClear=false
 const print=fieldLight(renderer,cfg,soft),lab=fieldTools(renderer,print,ui.notify)
 const lighting=print.prepare()
 const scene=new FieldScene(),cam=new T.PerspectiveCamera(cfg.fov,1,.045,192)
 // Apply visual inertia to a copy so the gameplay eye and audio stay steady.
 const view=cam.clone(false)
 const cinema=fieldCinema({cam})
 const hands=new T.Scene(),eye=new T.PerspectiveCamera(EYE_FOV,1,.01,6)
 function worldCase(gun,offset){
  if(offset)worldSocket(cam,eye,offset.applyQuaternion(inertia.mount.quaternion).add(inertia.mount.position))
  return dynamics?.eject(cam,gun,offset)
 }
 const tabletScene=new T.Scene()
 const weapon=makeWeapon(eye,physicsEnabled?worldCase:null,cfg,tabletScene),tools=makeTools(eye),beads=weaponRain(eye,weapon)
 const inertia=weaponInertia(weapon.root,cfg)
 hands.add(eye)
 const kitAsh=onKit(eye.userData.handMats)
 const budget=frameBudget(soft)
 let lastLines,sized=false
 function resize(){
  for(const c of [cam,view,eye]){
   c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()
  }
  lastLines=targetLines(cfg)
  canvas.classList.toggle('pixelPrint',!!printHeight(cfg))
  const scale=min(devicePixelRatio||1,(lastLines===432?536:lastLines)/innerHeight,Math.sqrt(budget.pixels/(innerWidth*innerHeight)))
  const unit=printHeight(cfg)?1:2
  const w=max(2,unit*Math.round(innerWidth*scale/unit)),h=max(2,unit*Math.round(innerHeight*scale/unit))
  if(w!==canvas.width||h!==canvas.height||!sized){renderer.setSize(w,h,false);print.resize(w,h);sized=true}
 }
 resize()
 const cells=new URLSearchParams(globalThis.location?.search).get('cells')!=='0'
 const land=await loadSteps(landscapeSteps(scene,view,soft,cells,cam),(label,i)=>progress(15+i,label))
 land.relays.strike=sound.relay
 await progress(27,'Furnishing the Eighth Horn')
 const home=shelter(scene,land)
 const obel=obelisk(scene,stone.x,stone.z)
 obel.root.position.y=ground(stone.x,stone.z)
 const pulse=wardSite(scene,land.walls,sound)
 const seats=[],bar=tavern(scene,land.walls,physicsEnabled,seats,cells),emil=barkeep(),holdBeer=studioMode?barHand(bar.ale,eye):null
 land.orumChest=bar.orumChest
 emil.root.position.set(12.45,.06,17.45);scene.add(emil.root)
 land.walls.push({...stone},{x:12.45,z:17.45,w:.52,d:.42,y:.05,h:1.84})
 const stories=await loadSteps(expeditionSteps(scene,land,sound,ui),(label,i)=>progress(30+i,label))
 wreckWalls(land)
 const stands=hunting(scene,land)
 await progress(33,'Mapping shelter and rainfall')
 land.shelterMap.bind()
 const gates=torGates(scene,land.walls,sound)
 const entries=cells?hallDoors(scene,land,sound):null
 const jobs=fieldJobs(campSites,crossings)
 metrics?.connect?.(gl,jobs)
 const phys=collision(land.walls,jobs)
 const cover=coverTilt(cam,eye,weapon,phys,sound)
 const refuge=shelterGuide(land,phys)
 const shadowBody=playerBody(scene,cam,ground,stands,land.footStairs,land.illumination)
 const dynamics=physicsEnabled?fieldDynamics(scene,land.walls,bar,ground):null
 stories.flight.bind(phys)
 await progress(36,'Preparing the settlement')
 const enemies=[]
 const patrol=settlement(scene,land,phys,sound),unstable=anomalies(scene,land,sound,phys,ui,view)
 const hostiles=factions(scene,land,phys,sound,ui)
 await progress(39,'Preparing wildlife')
 await prepareDeer()
 const deer=deerHerd(scene,land,phys,sound)
 const wild=wildlife(scene,land,phys,sound,ui),extras=caches(scene,land,phys,sound,ui)
 land.wildSites=wild.sites
 const updateHabitat=habitat(sound,land.walls.trees,wild,water)
 await progress(42,'Charting patrol routes')
 const world=field(scene,land,phys,sound,ui,unstable,hostiles,extras,cam)
 const life=ecology(scene,land,phys,sound,hostiles,world,wild)
 const rider=stormRider(scene,cam,sound,Math.random,phys)
 const observeField=fieldCamera(cam,phys)
 const seekHuman=predation(hostiles,life,world,phys,patrol.walkers)
 const localWatch=villageWatch(patrol.walkers,hostiles,world)
 const signs=wildSigns(scene,land,cam,sound,phys)
 await progress(45,'Placing travellers')
 const visitors=courtyard(scene,seats,phys,land.footStairs,sound)
 const crossers=transit(scene,phys,sound,ui,life,land.footStairs)
 const actions=kitActions(scene,land,phys,cam,sound,ui),scouts=scouting(scene,land,view,life.list,life.posts,hostiles)
 const targets=[...hostiles.list,...life.list]
 const batchCharacters=new URLSearchParams(globalThis.location?.search).get('batch')==='1'
 const residents=[emil.root,...patrol.walkers.map(m=>m.root),...visitors.walkers.map(m=>m.root)]
 const packed=drawBatches(scene,batchCharacters?targets:[],land.illumination.shadowRig,residents)
 await progress(47,'Preparing hunting grounds')
 for(const {type} of culls)for(let i=0;i<6;i++){
  const model=type==='hollow'?makeHollow(109+i*7):makeBeast(type),shadow=land.shadow(0,0,type==='dog'?1.06:1.85,type==='dog'?.76:1.36)
  scene.add(model.root);enemies.push({...model,shadow,type,phase:2*i})
 }
 const defense=nightWatch(land,phys,life,hostiles,wild,world,enemies,spawn,dismiss,ui,patrol.walkers)
 const strays=enemies.filter(m=>m.type==='dog')
 targets.push(...enemies,...wild.list,...deer.list)
 await progress(50,'Building the contact index')
 const contact=recognition(scene,phys,cam,[...targets,stories.flight.drone],land.fields),registry=contact.registry
 // Keep all local walkers in one index, independent of faction and AI update order.
 function allowed(m,x,z){
  if(!m.ally&&!m.incursion&&safe(x,z))return false
  if(!m.wild)return true
  if(m.passive)return water(x,z)<.08
  return m.type==='behemoth'?hypot(x-m.home.x,z-m.home.z)<=34:water(x,z)<=.72
 }
 const gateActors=[...targets,...patrol.walkers,...visitors.walkers,...crossers.travellers]
 const indexBodies=bindCrowd(phys,ground,allowed,targets,contact.staff,[...patrol.walkers,...visitors.walkers],crossers.travellers)
 const sparks=impactPool(scene,ground)
 const seated=seatBatches(contact.staff)
 const halls=land.rooms.filter(r=>r.name==='The Eighth Horn'||r.name==='Feast Hall')
 const cellView=entries&&hallView(entries,land,bar,emil.root,patrol.broker)
 if(cellView)land.illumination.cellShadows(cellView.shadowPass)
 const displayPatrols=patrolView(scene,[...targets,...patrol.walkers],land.illumination,seated,halls,cellView)
 const walkers=[targets,contact.staff,patrol.walkers,crossers.travellers,[emil]]
 const wakes=waterContact(land.waterFX,walkers)
 land.waterFX.crossing=wakes.sweep
 await progress(52,'Preparing lights and shadows')
 land.coatProps()
 land.illumination.bind(renderer,walkers)
 const lightHands=viewLighting(hands,cam,land.illumination,land.shelterMap)
 lab.attachWater(land.waterFX.uniforms)
 await Promise.all([lighting,dynamics?.ready])
 const assets=assetStage(renderer,soft?48:144,print.prepareMaterial)
 // Prime the resident skins alongside their source geometry. Visitors
 // rebuild only when a new outfit is assigned on a change of shift.
 for(const root of residents)if(root.visible){
  for(const batch of prepareBatches(root,land.illumination.shadowRig))assets.collect(batch.mesh)
 }
 await progress(54,'Preparing patrols')
 await warmPatrols(async(team,group,camp)=>{
  assets.collect(group)
  if(camp)assets.collect(camp)
  let deadline=performance.now()+24
  await warmRaiders(team,root=>{
   if(!root.isSkinnedMesh)land.illumination.shadowRig(root)
   assets.collect(root)
   if(batchCharacters&&root.userData.kit)for(const batch of prepareBatches(root,land.illumination.shadowRig))assets.collect(batch.mesh)
   if(performance.now()>=deadline){
    deadline=performance.now()+24
    return progress(54+team,'Fitting patrol equipment')
   }
  })
  await progress(55+team,'Preparing patrols  ·  '+(team+1)+' / 8')
 })
 tools.prime()
 for(const id of Object.keys(guns))weapon.prime(id)
 world.prepareRemains()
 hostiles.primeContact()
 const staged=[]
 try{
  const variants=new Set()
  for(const m of [...enemies,...wild.list]){
   const type=m.type,barrow=m.variant||0,id=type+barrow
   if(variants.has(id))continue
   variants.add(id)
   const actor=type==='hollow'?makeHollow(109):type==='dog'||type==='boar'?makeBeast(type):monsterRig(type,barrow)
   land.illumination.shadowRig(actor.root)
   const slot={actor};staged.push(slot)
   slot.mesh=stageCreature({type,barrow,x:0,z:0,facing:0},actor,assets.collect)
   await progress(62+variants.size/12,'Preparing combat  ·  '+type)
  }
  await progress(63,'Collecting world assets')
  assets.collect(scene);assets.collect(hands,true);assets.collect(tabletScene,true)
  await assets.run(scene,view,hands,eye,(f,label)=>progress(64+15*f,label))
  await prepareChart(f=>progress(79+f,'Preparing the Muninn map'))
 }finally{
  for(const {actor,mesh} of staged){
   if(mesh)recycleFall(mesh)
   actor.dispose?.()
  }
 }
 let resizeTimer,deferredSize=false
 window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(()=>{
   // Reallocating here would clear the stored landscape under the Muninn.
   if(weapon.tablet.active)deferredSize=true
   else resize()
  },120)
 })
 const tablet={
  open:overlay=>weapon.tablet.open(overlay,print.showTablet,p.inMessel?null:eye),
  resize:weapon.tablet.resize,
  close(){
   weapon.tablet.close()
   if(deferredSize){deferredSize=false;resize()}
  }
 }
 function prepareWorld(){
  shadowBody.update(p,t)
  land.illumination.update(t,p,weapon.muzzle,eye)
  lightHands(t,indoor)
  wakes.update(t,cam.position)
  sparks.upload()
 }
 async function ready(){
  budget.reset()
  resize()
  for(const key of [p.gear.val,p.gear.second,p.gear.pm])weapon.prime(base(key))
  if(p.study){
   p.climate=conditions(p.elapsed,p.study.from)
   indoor=land.indoors(p.x,p.z)
  }
  await progress(88,'Preparing the view')
  // Use the selected save or weather study's actual spawn. The small staging
  // draws above don't include the sun's depth passes or final compositing.
  render(0)
  await progress(96,'Finishing shadows and lighting')
  await presented(renderer.getContext())
 }
 let sheet=null,distantThunder=false
 const readings=fieldReadings()
 let lastStudy,p,t,lastStep,indoor,nextBolt,lightning,thunder,refresh=0
 function dismiss(m){
  if(m.type==='dog')sound.stopStray(m)
  if(m.type==='boar')sound.stopBoar(m)
  m.active=m.root.visible=m.shadow.visible=false
  if(m.slot){rememberAnimal(m,p);m.slot.m=null}
  m.slot=null;m.incursion=null
 }
 function spawn(m,slot,den){
  const saved=slot.record
  const {x,z}=saved||slot,hollow=m.type==='hollow',boar=m.type==='boar'
  slot.m=m
  if(hollow)resetHunt(m)
  Object.assign(m,{slot,den,x,z,retaliate:null,seekAt:0,shot:false,cleanKill:false,impact:null,sx:x,sz:z,active:true,chase:false,hp:vitality[m.type],maxHP:vitality[m.type],attack:0,hit:0,death:0,walk:0,stride:m.type==='dog'?m.phase/(2*PI)%1:0,facing:m.phase,cool:.98,cry:0,speed:hollow?2.93:boar?boarGait.chase:runSpeed,pack:null,packGoal:null})
  if(saved){
   if(saved.hp>0){m.hp=saved.hp;m.shot=!!saved.shot;if(saved.last!=null)m.facing=saved.facing}
   else{saved.hp=m.hp;saved.shot=false}
  }
  if(boar)resetBoar(m)
  m.root.visible=m.shadow.visible=true;m.root.position.set(x,ground(x,z),z)
  m.pose({time:t})
 }
 function populate(){
  for(const m of enemies)if(m.active&&(dist(m,p)>(m.incursion?174:81)||m.hp<=0&&t-m.down>15))dismiss(m)
  for(const den of land.dens){
   if(dist(p,den.patrol||den)>64||quietDen(p,den))continue
   for(const slot of den.slots){
    if(slot.m||t<slot.until||dist(p,slot.record||slot)<17)continue
    const m=enemies.find(m=>!m.active&&m.type===den.type)
    if(m)spawn(m,slot,den)
   }
  }
  guide()
 }
 function guide(){
  if(p.emission)p.emission.refuge=p.emission.sheltered?null:refuge(p)
  const job=p.job
  if(!job||job.done>=job.count){objectives(p,land,hostiles,null);return}
  let best=Infinity,goal
  for(const den of land.dens){
   if(den.type!==job.type||quietDen(p,den))continue
   for(const slot of den.slots){
    if(t<slot.until)continue
    const point=slot.m||slot.record||slot,d=dist(point,p)
    if(d<best){best=d;goal=point}
   }
  }
  objectives(p,land,hostiles,goal)
 }
 function contract(id){
  if(!p.near||p.opening)return false
  if(id==='collect'){
   const job=p.job
   if(!job||job.done<job.count)return false
   finances(p,job.name+' cull',job.pay);rep(p,'Merc')
   p.work.broker=(p.work.broker||0)+1
   xp(p,45,ui,sound);ui.say?.('paid')
   sound.cue('transfer',.43);ui.notify('Contract paid   +'+job.pay.toLocaleString('en-US'))
   p.job=null
  }else if(id==='cancel'){p.job=null;ui.notify('Job cancelled')}
  else{
   const offer=cullOffers(p).find(o=>o.type===id)
   if(!offer||p.job)return false
   p.job={...offer,done:0};p.chosen='cull';ui.say?.('contract')
   ui.notify(offer.name+'   /   Hunting grounds marked on your map')
  }
  populate();return true
 }
 async function reset(player,retry=false,saved=null){
  cover.reset();inertia.reset();weapon.transfer.reset()
  shotWeapon=null
  beads.reset()
  turns.reset()
  p=player;p.emission=null;p.fall=null;cam.position.opticZoom=0;cam.far=192;actions.clear(p);stats(p);p.award=ui.award;rounds.clear();outgoing.clear();dynamics?.reset()
  if(!saved&&!p.gear.val)use(p,issueRifle)
  // The weapon check is keyed to this absolute clock, as are saved runs.
  t=drawRifle
  Object.assign(p,{opening:true,credits:0,inMessel:false,crossings:0,lastLanding:null,introTime:t,lean:0,gun:'val',...aisle,y:0,vy:0,ads:0,walk:0,gait:0,sprint:0,dip:0,stance:0,kick:0,shake:0,delay:0,stride:0,st:p.maxSt,rest:0,hurt:0,lit:false,reload:0,drained:false,hit:0,blade:null,queuedCut:null})
  nextLight=lightAttacks();knifeTail=null
  sheet=null;kitAsh(0,{},true,true);land.clearTracks();lastStep=lightning=0;nextBolt=32;thunder=0;refresh=0;pitClock=0;indoor=land.indoors(p.x,p.z)
  enemies.forEach(dismiss)
  for(const den of land.dens){
   den.slots=[]
   for(let i=0;i<3;i++){
    for(let j=0;j<30;j++){
     const a=2.094*i+j*.41+den.index,d=4+i*1.45+j*.096
     const x=den.x+cos(a)*d,z=den.z+sin(a)*d
     if(safe(x,z)||phys.blocked(x,z,.65)||land.indoors(x,z)||den.slots.some(o=>hypot(x-o.x,z-o.z)<2))continue
     den.slots.push({x,z,until:0,m:null});break
    }
   }
  }
  populatePacks(p,land.dens,saved?.data)
  sparks.reset();land.waterFX.reset()
  Object.assign(p,{climate:conditions(0),known:new Set(),seen:new Set(),tile:null,job:null,ledger:[],near:false,elapsed:0,courtyard:null,guide:broker})
  initRun(p)
  gates.reset(saved?saved.data:p)
  entries?.reset(saved?saved.data:p)
  p.torClearUntil=saved?0:firstDusk
  if(saved){
   t=READY+saved.data.elapsed;nextBolt=t+16+random()*18
   restore(p,saved,land,t,(den,slot,state)=>{
    const m=enemies.find(a=>!a.active&&a.type===den.type)
    if(!m)return
    spawn(m,slot,den);Object.assign(m,state);m.root.position.set(m.x,ground(m.x,m.z),m.z);m.root.rotation.y=m.facing
   })
   if(!saved.data.watershed)recoverBanks(p,phys,land.fields)
   unstable.recover(p)
   if(p.event?.id==='bloom'&&!land.fields.some(f=>f.artifact&&dist(f,p.event)<.1)){
    const a=land.fields.reduce((best,f)=>f.artifact&&!(p.harvest[f.artifact.key]>p.elapsed)&&(!best||dist(f,p.event)<dist(best,p.event))?f:best,null)
    if(a){p.event.x=a.x;p.event.z=a.z}
    else p.event=null
   }
   if(p.inMessel){
    if(!pit)await preparePit((f,label)=>progress(80+4*f,label))
    if(pitPhys.blocked(p.x,p.z))Object.assign(p,{x:0,z:15.6,y:0,yaw:0,pitch:.37})
    actions.clear(p);p.near=false;indoor=null
   }else{
    relocate(p,phys.player,!saved.data.watershed,land.fields)
    indoor=land.indoors(p.x,p.z);p.near=dist(p,broker)<3.34&&phys.clear(p,broker)
   }
  }
  zero(p);optics(p,0);frameAim(cam,p,cfg.fov)
  for(const a of places)if(a.kind!=='camp')p.known.add(a)
  phys.crowd.begin()
  visitors.reset(p)
  localWatch.reset()
  p.wildlife.packSeed??=p.life?.seed??Math.floor(Math.random()*2147483647)
  world.travel(p,true);life.reset(p);hostiles.reset(p);wild.reset(p);deer.reset(p);extras.reset(p);signs.reset();rider.reset();stories.reset()
  if(!p.inMessel)survey(p,land)
  if(saved){
   if(p.emission)updateEmission(p,land)
   guide();refresh=t+.21
  }else populate()
  if(!p.inMessel)indexBodies(p)
  if(retry&&!saved)skip()
 }
 function sequence(dt){
  if(dt>0)welcomeCues(sound,p.introTime,t,base(p.gear[p.gun]))
  p.introTime=t
  if(t>=READY){p.opening=false;ui.handoff?.()}
 }
 function skip(){
  if(!p.opening)return
  const id=p.gear[p.gun]
  t=READY;sequence(0);weapon.update({time:t,dt:.3,weapon:base(id),rounds:p.mag[id],mounts:p.mounts[id]||{},identity:p.identity,gear:p.gear})
 }
 function look(dx,dy){if(canLook(p))turns.add(dx,dy)}
 function mouseLook(e){if(canLook(p))turns.locked(e)}
 function pointerEvidence(e){if(canLook(p))turns.evidence(e)}
 function select(g){
  if(p.fall||p.skin||p.consume)return
  if(p.gear[g]&&(p.gun!==g||p.tool)){
   if(p.tool)actions.stow(p)
   if(p.blade&&p.blade.phase<.6){p.blade.nextWeapon=g;return}
   p.blade=p.queuedCut=knifeTail=null;p.gun=g;p.bowDraw=0;p.delay=.23;p.reload=p.kick=0
   if(g==='knife')sound.drawKnife()
   else if(base(p.gear[g])==='val')sound.cue('talon-equip')
   else sound.click()
  }else if(!p.gear[g])ui.notify('Empty weapon slot')
 }
 function equipPacked(id){
  if(p.blade||!p.bag.includes(id)||!(id==='knife'||guns[id]))return false
  const prior=p.gun
  if(p.tool)actions.stow(p)
  if(!use(p,id))return false
  // use() chooses the physical socket. Draw the new serial even when
  // the old weapon occupied that same socket.
  const slot=p.gun
  p.gun=prior===slot?null:prior
  select(slot)
  return true
 }
 function heal(){
  if(p.fall||p.consume||p.skin||p.scene||p.opening)return
  if(!actions.consume(p,'kit'))ui.notify(p.hp>=p.maxHP?'Already at full health':'No trauma kits')
 }
 function reload(){
  if(p.fall||p.tool||p.consume)return
  const id=p.gear[p.gun],g=spec(p,id)
  if(p.skin||!g||p.blade||p.reload||p.mag[id]>=g.cap)return
  if(!p[g.ammo]){ui.notify('No reserve ammunition');return}
  p.reload=p.reloadTime=g.reload/p.handling
  if(base(id)==='bow')sound.cue('nock',.31)
  else if(base(id)!=='val'&&base(id)!=='pm'&&!cuesFor(base(id)))sound.reload(p.gun)
 }
 const shot=new T.Ray(),hitpoint=V(),dir=V(),head=V(),body=V(),sph=new T.Sphere()
 function test(center,r){
  sph.center.copy(center);sph.radius=r
  return shot.intersectSphere(sph,hitpoint)?hitpoint.distanceTo(shot.origin):Infinity
 }
 function impact(l,blood,critical=false){
  shot.at(max(0,l-.045),hitpoint)
  sound.impact?.(hitpoint,blood,critical)
  sparks.burst(hitpoint,shot.direction,blood,critical)
 }
 const emitter=new T.Mesh(new T.SphereGeometry(.012,8,6),new T.MeshBasicMaterial({color:0xff3016,transparent:true,depthWrite:false}))
 const lightRay=new T.Ray()
 scene.add(emitter)
 function laser(id){
  emitter.visible=false
  if(cover.lift>.04||!p.mounts[id]?.rail||p.blade||p.scene||p.consume||p.tool||p.skin||p.reload||p.opening||p.sprint>.45)return
  lightRay.origin.copy(cam.position);cam.getWorldDirection(lightRay.direction)
  const reach=phys.trace(lightRay,62)
  if(reach>=62)return
  emitter.visible=true;lightRay.at(max(.15,reach-.034),emitter.position)
  emitter.scale.setScalar(1+reach*.088);emitter.material.opacity=.96-.005*reach
 }
 const outgoing=playerTrail(scene)
 const rounds=magazine(phys,[...targets,stories.flight.drone,signs.stag],shot,test,impact,damage,(ray,d,vel,salvo)=>{outgoing.sweep(ray,d,vel,salvo);wakes.sweep(ray,d);dynamics?.sweep(ray,d,vel,salvo)})
 let shotWeapon=null
 function fire(){
  const id=p.gear[p.gun],g=spec(p,id)
  if(!g||g.safe||p.blade||p.delay>0||p.reload)return
  if(!p.mag[id]){sound.empty();p.delay=.21;reload();return}
  const bow=g.ammo==='arrows'
  if(!bow&&!cover.ready(ui.notify))return
  p.mag[id]--;p.delay=g.delay
  shotWeapon=id
  if(bow)sound.cue('loose',.48,.96+random()*.1)
  else gunSound(sound,base(id),p.mounts[id])
  const spread=(1-p.ads)*(.002+p.walk*.009)*g.spread+p.kick*.009*g.recoil
  // Share the same impulse group for all pellets from one trigger pull.
  const salvo={}
  if(!bow&&g.pellets===1)outgoing.start(salvo)
  const projectile=bow?{...g,velocity:g.velocity*(.58+.42*p.bowDraw),dmg:g.dmg*(.35+.65*p.bowDraw)}:g
  for(let i=0;i<g.pellets;i++)rounds.fire(projectile,spread+(g.pellets>1?.061:0),cam,salvo)
  hostiles.alert(p,g.range);life.alert(p,g.range);wild.alert(p,g.range);deer.alert(p,g.range)
  for(const m of enemies)if(m.active&&m.hp>0&&dist(m,p)<g.range)m.chase=true
  trace?.beforeShot(p)
  recoil(p,g,lab.state.kick)
  trace?.afterShot(p)
 }
 function damage(m,points,title,melee=false,blocked=false,ammo){
  if(m.human&&m.hp<=0)return
  if(!m.human)recordWound(m,melee,ammo)
  if(m.drone){
   p.hit=.16;p.plated=blocked
   stories.flight.strike(m,points,p)
   p.red=m.hp<=0
   return
  }
  const stealth=!m.chase&&p.stance>.5
  if(stealth)points*=melee?3.5:1.28
  if(melee)points*=(1+p.edgeBonus*.01)*(1+p.climate.effects.melee*.01)
  const v=shot.direction
  m.impact={x:v.x,y:v.y,z:v.z,strength:clamp(Math.sqrt(points/53),.6,2.2),head:title==='Headshot'}
  m.retaliate=null
  if(m.road)life.strike(m,points,p)
  else if(m.type==='deer')deer.strike(m,points,p)
  else if(m.wild)wild.strike(m,points,p)
  else if(m.human)hostiles.strike(m,points,p)
  else{m.chase=true;m.hit=1;m.hp-=points}
  p.hit=.2;p.red=m.hp<=0;p.plated=blocked
  if(m.hp>0)return
  if(!m.human&&!m.wild){m.down=t;m.slot.until=t+270}
  const gain=(m.xp||{zealot:85,outlaw:45,hollow:35,boar:25,dog:15}[m.type]||15)+(stealth?10:0)
  p.kills++;if(!m.ally&&!m.passive)capture(p,'kill')
  ui.notify((stealth?'Silent kill':title)+'    +'+gain+' XP')
  if(p.job?.type===m.type&&p.job.done<p.job.count){
   if(++p.job.done===p.job.count)ui.notify('That’s the last one. Collect your pay from Metzger.')
  }
  if(melee&&!m.passive&&!m.ally&&p.side?.id==='oath'&&p.side.done<2&&++p.side.done===2)ui.notify('You’ve kept your oath. Go back to Yrsa.')
  if(p.side?.id==='hunt'&&m.type==='outlaw'&&p.side.done<2){
   if(++p.side.done===2)ui.notify('The road is clear. Return to your contact.')
  }
  world.drop(p,m);xp(p,gain,ui,sound);if(random()<.28)ui.say?.('kill')
  if(m.human&&m.record?.bounty)claimBounty(p,m,finances)
  populate()
 }
 function startKnife(heavy){
  if(p.skin||!p.gear.knife||p.blade)return
  if(p.delay>0){p.queuedCut={heavy};return}
  if(heavy&&p.st<23){ui.notify('Catch your breath. A stab costs 23 stamina.');return}
  p.reload=0;p.queuedCut=knifeTail=null
  p.blade={phase:0,heavy,...(heavy?{duration:.84,reverse:false}:nextLight())}
  // Light cuts stay usable as a last resort, even if the sprint bar is empty.
  if(heavy){p.st-=23;p.rest=.7}
 }
 const cut=V(),toward=V()
 function knifeContact(heavy){
  const reach=heavy?2.16:1.94
  shot.origin.copy(cam.position)
  cam.getWorldDirection(dir)
  let best=null,bestScore=-Infinity
  for(const m of targets){
   if(!m.active||m.ally||m.hp<=0)continue
   const d=dist(m,p)
   if(d>reach||d<.001)continue
   // Check the actual eye-to-body segment so a nearby wall can block a cut.
   body.set(m.x,m.root.position.y+clamp(cam.position.y-m.root.position.y+dir.y*d,.27,m.wild?m.height*.91:m.human||m.type==='hollow'?1.52:m.type==='dog'?.536:.83),m.z)
   toward.copy(body).sub(shot.origin)
   const l=toward.length()
   if(l>reach+.1)continue
   toward.normalize()
   const align=dir.dot(toward)
   if(align<(heavy?.889:.695))continue
   const score=align-.17*d
   if(score<=bestScore)continue
   shot.direction.copy(toward)
   if(phys.trace(shot,l)<l-.01)continue
   best=m;bestScore=score;cut.copy(body)
  }
  if(best){
   shot.direction.copy(cut).sub(shot.origin).normalize()
   impact(shot.origin.distanceTo(cut)-.21,true)
   sound.stab(false)
   // The first cut interrupts. A braced Behemoth still takes every
   // point of damage but finishes its swing through repeated slashes.
   if(best.type!=='behemoth'||!(best.bracedUntil>p.elapsed)){
    best.attack=0;best.cool=max(best.cool,.48)
    if(best.type==='behemoth')best.bracedUntil=p.elapsed+3.8
   }
   damage(best,heavy?110:60,heavy?'FM-500  /  Downward stab':p.blade?.reverse?'FM-500  /  Thrust':'FM-500  /  Slash',true)
   p.shake+=.026
   return .43
  }else{
   shot.direction.copy(dir)
   const l=phys.trace(shot,reach)
   if(l<reach){impact(l,false);sound.stab(true);p.shake+=.014;return 1}
   return 0
  }
 }
 function advanceKnife(dt,follow){
  const b=p.blade
  if(!b)return
  prepareLight(b,follow,nextLight)
  const old=b.phase,swish=.43-.105/b.duration
  b.phase+=dt/b.duration
  if(old<swish&&b.phase>=swish)sound.slash(b.heavy)
  if(old<.43&&b.phase>=.43)b.impact=knifeContact(b.heavy)
  if(b.nextWeapon&&b.phase>=.6){select(b.nextWeapon);return}
  if(b.phase>=1){
   p.blade=continueLight(b,follow,nextLight)
   if(p.blade)p.queuedCut=null
   else if(b.outgoing&&b.outgoing.release!=null&&b.outgoing.release+recoverySpan>1){
    // This is viewmodel recovery only. It cannot strike, queue or lock input.
    knifeTail={recover:true,incoming:b.outgoing,start:t-(b.phase-1)*b.duration,phase:0}
   }
  }
 }
 function updateMonsters(dt){
  const sheltered=safe(p.x,p.z)
  const alert=(p.sprint>.4?24:p.stance>.5?8:17)*((p.noise??1)*(1-(p.climate?.effects?.stealth||0)*.01))*(p.lit?1.24:.76+.24*p.climate.light)
  for(const m of enemies)if(m.active&&m.hp>0){
   if(m.incursion)continue
   const d=dist(p,m),r=m.retaliate,q=r?.attacker
   if(q){
    if(q.active&&q.serial===r.serial&&q.hp>0&&p.elapsed<r.until&&dist(m,q)<32){m.chase=true;continue}
    m.retaliate=null;m.chase=false;m.attack=0
   }
   if(m.chase&&(d>31||sheltered)){m.chase=false;m.attack=0}
   if(!sheltered&&!m.chase&&d<alert&&(phys.clear(m,p)||d<4))m.chase=true
  }
  coordinate(strays,p,dt)
  for(const m of enemies){
   if(!m.active)continue
   if(m.hp>0&&m.incursion){
    defense.rush(p,m)
    if(m.retaliate&&m.type==='hollow'&&m.cloak>0)resetHunt(m)
   }
   if(!m.active)continue
   if(m.hp>0)phys.crowd.ensure(m)
   const md=dist(p,m)
   m.root.visible=m.shadow.visible=md<72
   if(m.type==='dog')strayPresence(sound,m,md)
   if(m.type==='boar')boarPresence(sound,m,md,dt)
   if(m.hp<=0){
    m.death=1;m.root.visible=m.shadow.visible=false;continue
   }else if(m.type==='boar'){
    const before=m.attack
    updateBoar(m,p,dt,t,phys,sound)
    const hoof=hoofStrike(m,before)
    if(hoof&&md<26){
     const s=sin(m.facing),c=cos(m.facing),x=m.x+s*hoof,z=m.z+c*hoof
     const surface=stepSurface(land,x,z,p.climate)
     if(surface==='dirt'||surface==='grass'||surface==='gravel')sparks.earth(x,z,s,c)
    }
    if(!p.hp){fall();return}
   }else{
    const prey=m.retaliate?.attacker||p,d=dist(prey,m),oldX=m.x,oldZ=m.z,dog=m.type==='dog'
    m.cool-=dt;m.cry-=dt
    const flank=prey===p&&m.type==='hollow'?hunt(m,p,d,dt,phys):null
    let stride=0
    if(m.chase&&m.cry<=0&&d<14&&d>.01){
     const pan=cos(p.yaw)*(m.x-p.x)/d-sin(p.yaw)*(m.z-p.z)/d
     if(m.type==='hollow')sound.creature(d,pan,m)
     else sound.cue(m.type,.22,1+random()*.21,pan,m)
     m.cry=8+random()*6
    }
    if(m.attack>0){
     const before=m.attack,contact=dog?biteHit:.55
     m.attack+=dt*(dog?biteRate:1.4)
     if(dog)biteCues(sound,before,m.attack,m)
     if(before<contact&&m.attack>=contact&&d<2.18&&meleeHeight(m,prey)&&phys.clear(m,prey)){
      if(prey!==p)m.retaliate.hurt(dog?17:26)
      else if(p.hurt<.34){
       const before=p.hp
       p.hp=max(0,p.hp-Math.round((dog?13:23)*(1-p.armor/100)));p.hurt=.7;sound.hurt(p,before-p.hp)
      if(!p.hp){fall();return}
      }
     }
     if(m.attack>=1){m.attack=0;m.cool=.83}
    }else if(m.chase&&d<1.56&&meleeHeight(m,prey)&&m.cool<=0&&!(m.cloak>.06)&&phys.clear(m,prey)){
     if(dog){
      const aim=atan2(prey.x-m.x,prey.z-m.z),turn=m.facing-aim
      m.biteTurn=atan2(sin(turn),cos(turn))
      m.facing=aim
      // Commit to the takeoff bearing. Shorten the jump at point blank
      // and stop the chest short of low cover without moving the AI root.
      m.biteReach=clamp(d-.824,.09,.74)
      for(let dz=.1;dz<=m.biteReach+.07;dz+=.08){
       if(!phys.blocked(m.x+sin(m.facing)*dz,m.z+cos(m.facing)*dz,.21,0,.83))continue
       m.biteReach=max(0,dz-.1);break
      }
     }
     m.attack=.001
     if(dog)biteCues(sound,-1,m.attack,m)
    }
    else if(m.chase&&d>1.13){
     let q=flank||(dog&&prey===p?chasePoint(m,p,dt,phys):phys.route(m,prey)),dx=q.x-m.x,dz=q.z-m.z
     const length=hypot(dx,dz)||1
     const step=min(length,dt*m.speed*(flank?1.49:m.cloak>.55?1.16:1)*(1-.32*m.hit))
     const x=m.x,z=m.z
     phys.move(m,dx*step/length,dz*step/length,.255)
     if(!m.incursion&&safe(m.x,m.z)){m.x=x;m.z=z;m.chase=false}
     const angle=atan2(dx,dz)
     m.facing=m.type==='dog'?m.facing+clamp(atan2(sin(angle-m.facing),cos(angle-m.facing)),-dt*13,dt*13):angle
     stride=1
    }else if(m.chase)m.facing=atan2(prey.x-m.x,prey.z-m.z)
    else{
     const angle=t*.27+m.phase,dx=m.sx+cos(angle)*2.8-m.x,dz=m.sz+sin(angle)*3.3-m.z
     const len=hypot(dx,dz)
     if(len>.35){
      const x=m.x,z=m.z
      phys.move(m,dx/len*dt*.71,dz/len*dt*.71,.28)
      if(safe(m.x,m.z)){m.x=x;m.z=z}
      m.facing=atan2(dx,dz);stride=.42
     }
    }
    if(dog){
     const traveled=hypot(m.x-oldX,m.z-oldZ)
     const pace=traveled>.00001?stride:0
     if(!m.attack||m.attack>.16)m.walk+=(pace-m.walk)*(1-Math.exp(-dt*(pace?19:24)))
     const next=m.stride+traveled/(stride===1?gallopLength:walkLength)
     if(pace&&md<17)pawCues(sound,m,m.stride,next,stride===1)
     m.stride=next%1
    }else{
     const traveled=hypot(m.x-oldX,m.z-oldZ)
     m.walk+=((traveled>.00001?stride:0)-m.walk)*min(1,dt*9)
     m.stride+=traveled*(stride===1?9/m.speed:9*.42/.71)
    }
   }
   m.root.position.set(m.x,ground(m.x,m.z)+(land.indoors(m.x,m.z)?.055:0),m.z)
   m.root.rotation.y=m.facing
   if(m.type==='dog'&&m.attack){
    const coil=max(0,1-m.attack/.245)
    m.root.rotation.y+=m.biteTurn*coil*coil*(3-2*coil)
   }
   m.shadow.position.set(m.x,m.root.position.y+.012,m.z)
   if(m.type==='hollow')m.shadow.material.opacity=.78*(1-.96*m.cloak)
   m.hit=max(0,m.hit-dt*4.2)
   m.pose({root:m.root,x:m.x,z:m.z,facing:m.facing,footStairs:land.footStairs,footGround:ground,time:t+m.phase,walk:m.walk,stride:m.stride,attack:m.attack,boarAttack:m.boarAttack,run:m.run,chase:m.chase,biteReach:m.biteReach,hit:m.hit,death:m.death,shimmer:m.hp>0&&m.type==='hollow'?m.cloak:0})
   if(m.type==='dog'||m.type==='boar'){
    const rise=m.type==='boar'?.14*clamp((m.body.position.y-.72)/.15,0,1):.28*clamp((m.body.position.y-.44)/.22,0,1)
    m.shadow.material.opacity=.88-rise
    m.shadow.rotation.z=m.root.rotation.y+PI/2
    m.shadow.position.x+=sin(m.root.rotation.y)*m.body.position.z
    m.shadow.position.z+=cos(m.root.rotation.y)*m.body.position.z
   }
  }
  sparks.advance(dt)
 }
 const strideStep={x:0,z:0,speed:0}
 function move(dt,input){
  let {forward,right,aim,crouch,run,fire:attack}=input
  const motion=p.inMessel?pitPhys:phys.player,depth=p.inMessel?0:water(p.x,p.z),swimming=depth>1.28
  const duck=!!(crouch||p.crouch)
  const dip=duck&&swimming?.72*ease(1.28,1.65,depth):0
  p.dip=p.inMessel?0:(p.dip||0)+(dip-(p.dip||0))*(1-Math.exp(-dt*8))
  crouch=duck&&depth<.78
  let mag=hypot(forward,right)
  if(mag>1){forward/=mag;right/=mag;mag=1}
  if(p.st>23)p.drained=false
  const ads=!!(aim&&!p.tool&&!p.consume&&p.gun&&p.gun!=='knife'&&!p.blade&&!p.reload)
  const sprint=mag>.1&&!crouch&&!swimming&&run&&!p.consume&&!p.opticZoom&&!ads&&!p.blade&&!attack&&!p.drained&&!p.reload
  p.stance+=(Number(crouch)-p.stance)*min(1,dt*12)
  p.walk+=(mag-p.walk)*min(1,dt*10)
  // Preserve the original 60 Hz aim response across subdivisions.
  p.sprint+=(Number(sprint)-p.sprint)*(1-Math.pow(.85,60*dt))
  p.ads+=(Number(ads)-p.ads)*(1-Math.pow(.7,60*dt))
  p.rest-=dt
  if(sprint){p.st=max(0,p.st-(17+(p.thirst<20?8:0)+(p.sleep<20?9:0))*dt);p.rest=1.2;if(!p.st)p.drained=true}
  else if(p.rest<=0)p.st=min(p.maxSt,p.st+(p.sleep<20?10:21)*(p.hunger<20?.6:1)*dt*(p.inMessel?1:1+p.climate.effects.regen*.01))
  let platform=p.inMessel?0:stands.floor(p)
  const takeoff=input.jump&&p.y===platform&&p.st>12&&!crouch&&!swimming
  if(takeoff){p.vy=4.55;p.st-=12;p.rest=.81}
  input.jump=false
  p.vy-=13*dt
  // Capture one airborne impact before the vertical solver zeroes velocity.
  // Following the stair support each frame must not generate landings.
  const landing=p.y>platform&&p.y+dt*p.vy<=platform&&p.vy< -1.5?min(1,-p.vy/8):0
  p.y=max(platform,p.y+dt*p.vy)
  if(p.y===platform)p.vy=0
  const distance=lab.state.pace*(crouch?1.94:ads?2.28:sprint?6.24*p.speed:3.68)*dt
  const {x:dx,z:dz,speed}=travelStep(p,land,forward,right,distance,sprint,strideStep)
  const beforeX=p.x,beforeZ=p.z
  if(entersStone(p,dx,dz)){steppedIn=true;return}
  motion.move(p,dx,dz,.315,p.y,1.77-.56*p.stance)
  // Follow the supporting surface on descent, preserving jumps and ledge falls.
  if(!p.inMessel&&p.y===platform&&p.vy===0){
   const next=stands.floor(p)
   if(abs(next-platform)<=.221)p.y=platform=next
  }
  // Use resolved travel for camera, hands and footsteps. Leave p.walk
  // available to the existing effort, accuracy and interaction checks.
  const travel=p.y===platform?hypot(p.x-beforeX,p.z-beforeZ):0
  p.gait+=(min(1,travel/max(.000001,speed))-p.gait)*(1-Math.pow(5/6,dt*60))
  if(!p.inMessel&&!platform&&p.y===0&&depth<.016&&travel>0)
   land.footfall(p,t,travel,sprint,crouch)
  const interval=swimming?7.9:crouch?2.4:PI
  p.stride+=travel*(sprint?1.74:2.16)
  const contact=landing||travel>0&&p.stride>=lastStep+interval
  if(contact){
   // The impact replaces a coincident step. Resolve at the final contact,
   // including the first dry step out of water and quiet crouched movement.
   lastStep=landing?p.stride:p.stride-((p.stride-lastStep)%interval)
   const wet=p.inMessel||platform?0:water(p.x,p.z)
   const surface=stepSurface(land,p.x,p.z,p.climate,platform,p.inMessel,wet)
   sound.step(sprint,wet,crouch,wet>1.28,surface,landing)
  }
  // Sweep a small head volume out to either shoulder. Recheck after each
  // movement step so turning or strafing into a wall can't carry the eye through.
  const requested=sprint||swimming||p.y>0?0:(input.lean||0)
  let lean=p.lean+(requested-p.lean)*(1-Math.exp(-dt*15))
  if(abs(lean)<.002)lean=0
  for(let i=1;i<=10&&lean;i++){
   const h=lean*i*.047
   if(motion.blocked(p.x+cos(p.yaw)*h,p.z-sin(p.yaw)*h,.14,p.y+1.45-.59*p.stance,.35)){
    lean*=.1*(i-1);break
   }
  }
  p.lean=lean
  if(p.inMessel)return
  inertia.travel(p.yaw,travel?p.x-beforeX:0,travel?p.z-beforeZ:0,speed,crouch,ads,lean,takeoff,landing,contact,sprint)
  const room=land.indoors(p.x,p.z)
  p.near=dist(p,broker)<3.34&&phys.clear(p,broker)
  const known=p.known.size
  survey(p,land)
  if(p.known.size>known){
   const n=p.known.size-known
   xp(p,n*9,ui,sound);ui.notify('Map updated   /   +'+(n*9)+' XP')
  }
  if(t>=refresh){refresh=t+.42;world.events(p);populate()}
  indoor=room
  if(abs(p.x)>LIMIT-3||abs(p.z)>LIMIT-3){if(!p.edge)ui.notify('You’ve reached the edge of the surveyed area.');p.edge=true}else p.edge=false
 }
 function inspect(){
  if(p.opening||p.scene||p.skin||p.blade||p.consume)return
  if(p.focus?.what==='frog'){
   if(land.shallows.catch(p)){receive(p,'frog');ui.notify('Caught a marsh frog');ui.checkpoint?.()}
   p.focus=null;return
  }
  const f=world.focus(p)
  if(!f)return
  if(f.what==='drop'&&!f.obj.human&&f.obj.type!=='shambler'&&!f.obj.skinned){
   if(!p.gear.knife){ui.notify('Equip the FM-500 to skin');return}
   if(p.tool)actions.stow(p)
   p.skin={f,age:0,duration:2.65}
   p.reload=p.ads=p.sprint=0;p.queuedCut=null;sound.drawKnife()
   return
  }
  const v=world.open(p,f)
  if(!p.hp){fall();return}
  guide();return v
 }
 function takeLoot(v,i){
  const ok=world.take(p,v,i)
  if(ok)guide()
  return ok
 }
 function skin(dt){
  const s=p.skin,prev=s.age/s.duration
  s.age+=dt
  const u=s.age/s.duration
  for(const cut of [.35,.64])if(prev<cut&&u>=cut){sound.slash(false);sound.cue('stab',.28,.74+cut*.4)}
  if(p.hurt>.48||dist(p,s.f.obj)>2.7){p.skin=null;ui.notify('Skinning interrupted');return}
  if(u>=1){
   p.skin=null
   const view=world.open(p,s.f)
   guide();ui.onLoot?.(view)
  }
 }
 const still={forward:0,right:0,crouch:true,run:false}
 const district={}
 function exposure(dt,dx,dz){
  p.nearHeat=nearFire(p,p.fireAt??={})
  const {n,s}=biome(p.x,p.z,district)
  const roof=underCover(p,land,indoor)
  const shade=!roof&&(s>0||p.climate.ashfall>0)&&shadeAt(land,p)
  thermalStep(p,dt,n,s,roof,ui.notify,sound,headwind(p.climate,dx,dz),shade)
 }
 function conditionsOfBody(dt){
  const calm=!p.hurt&&!p.alert&&!p.y&&!p.skin&&!p.blade&&p.walk<.2&&p.delay<=0&&!p.reload
  p.warm=calm&&p.nearHeat&&p.stance>.8&&p.hp<p.maxHP
  p.fireTimer=p.warm?(p.fireTimer||0)+dt:0
  if(p.fireTimer>=.5){p.fireTimer-=.5;p.hp=min(p.maxHP,p.hp+1)}
 }
 function front(dt){
  // The last seconds of an electrical storm end in a Zone-wide pressure wave.
  const previous=p.emission?.sheltered
  const pulse=updateEmission(p,land),e=p.emission
  if(previous!==e?.sheltered)guide()
  if(!e)return
  if(previous===undefined){
   sound.cue('horn',.51,.98)
   ui.notify(e.sheltered?'The horn is sounding. Stay sheltered.':'The horn is sounding. Get inside or find a campfire.')
  }
  if(pulse){
   const left=e.left
   p.shake+=e.sheltered?.009:.044;lightning=max(lightning,.4)
   sound.cue('horn',e.sheltered?.17:.43,.66+left*.013)
   if(!e.sheltered){
    const before=p.hp
    p.hp=max(0,p.hp-Math.round(9*(1-p.ward*.01)*(1-p.skills.science*.01)));p.hurt=.58
    sound.hurt(p,before-p.hp,'exposure')
   }
  }
 }
 function tick(dt,input){
  t+=dt
  if(p.opening){indexBodies(p);sequence(dt);return}
  lightning=max(0,lightning-dt*4.3)
  p.elapsed+=dt;registerTime(p,dt,ui.notify)
  const study=p.study
  p.climate=conditions(p.elapsed,study?min(study.to,study.from+max(0,p.elapsed-study.start)*2.5):p.elapsed,study?null:p)
  if(!study&&crossesBoom(p.climate,dt))sound.ventBoom()
  if(study&&study!==lastStudy){
   lastStudy=study;sheet=null;nextBolt=t+5;lightning=thunder=0
  }
  if(p.climate.blod>.45&&t>nextBolt){
   const angle=atan2(.77715*sin(p.climate.a),cos(p.climate.a))+(random()<.5?-1:1)*(.19+.46*random())
   sheet={angle,start:t,delay:.27+.26*random(),power:.74+.22*random()}
   nextBolt=t+17+random()*18;thunder=t+2.3+random()*2.5
  }
  if(sheet){
   const age=t-sheet.start,after=age-sheet.delay
   if(age<0||age>2.4||p.climate.blod<.15)sheet=null
   else{
    p.climate.sheetAngle=sheet.angle
    const leader=.21*ease(0,.13,age)*(1-ease(.13,.41,age))
    const stroke=ease(0,.04,after)*Math.exp(-max(0,after)*6.8)
    const glow=.22*ease(.09,.34,after)*(1-ease(.34,1.78,after))
    lightning=max(lightning,sheet.power*(leader+stroke+glow))
   }
  }
  if(p.climate.storm>.38&&t>nextBolt){lightning=1.26;nextBolt=t+15+random()*19;distantThunder=random()<.54;thunder=t+(distantThunder?2.4+random()*2:.35+random()*.55)}
  if(thunder&&t>=thunder){thunder=0;sound.thunder(p.climate.blod>.18||distantThunder)}
  p.hit=max(0,p.hit-dt);p.hurt=max(0,p.hurt-dt)
  settle(p,dt)
  p.shake*=Math.exp(-dt*13);p.kick=max(0,p.kick-dt*8.4);p.delay=max(0,p.delay-dt)
  if(p.reload){
   const before=1-p.reload/p.reloadTime
   p.reload=max(0,p.reload-dt)
   const active=p.gear[p.gun]
   const profile=cuesFor(base(active))
   if(base(active)==='val')sound.talonReload?.(before,1-p.reload/p.reloadTime,p.reloadTime,!p.mag[active])
   else if(base(active)==='pm')sound.kbpReload?.(before,1-p.reload/p.reloadTime,p.reloadTime,!p.mag[active])
   else if(profile)sound.handling?.(profile,before,1-p.reload/p.reloadTime,!p.mag[active],p[spec(p,active).ammo])
   if(!p.reload){
    const id=p.gear[p.gun],g=spec(p,id)
    if(g){const n=min(g.cap-p.mag[id],p[g.ammo]);p.mag[id]+=n;p[g.ammo]-=n}
   }
  }
  gates.update(p,dt,gateActors)
  entries?.update(p,dt,gateActors)
  const oldX=p.x,oldZ=p.z
  move(dt,p.skin?still:input)
  if(steppedIn)return
  indexBodies(p)
  camera();front(dt)
  if(p.hp<=0){fall();return}
  const danger=unstable.danger(p,p.elapsed)
  if(danger&&!p.hurt){
   const before=p.hp
   p.hurt=.86;p.shake=.06;p.hp=max(0,p.hp-Math.round(danger.damage*(1-.01*p.skills.science)*(1-.01*p.ward)));sound.hurt(p,before-p.hp,'exposure')
   sound.cue('wunderHit:'+danger.kind,.24,.96+.06*danger.pitch)
   if(danger.impulse)p.vy=danger.impulse
   if(!p.hp){fall();return}
  }
  // A held use button must not fire the rifle when the last provision runs out.
  if(!input.fire||input.tap)p.releaseUse=false
  if(input.fire&&(p.tool||p.consume))p.releaseUse=true
  const occupied=p.tool||p.consume||p.releaseUse
  actions.update(p,input,dt);optics(p,dt)
  cover.update(dt,p,input)
  inertia.advance(dt,cover.kg)
  const held=p.gear[p.gun],bow=base(held)==='bow'
  if(!bow||occupied||p.skin||p.blade||p.reload||p.sprint>.5)p.bowDraw=0
  if(p.skin)skin(dt)
  else if(!occupied&&p.gun==='knife'){
   if(p.blade){
    if((input.heavy||input.tap)&&(1-p.blade.phase)*p.blade.duration<.17)p.queuedCut={heavy:!!input.heavy}
   }else if(p.queuedCut&&!p.delay){
    const {heavy}=p.queuedCut;p.queuedCut=null;startKnife(heavy)
   }else if(input.heavy)startKnife(true)
   else if(input.tap||input.fire)startKnife(false)
  }else if(bow&&!occupied&&!p.blade&&!p.reload&&!p.delay&&p.sprint<=.5){
   if(!p.mag[held]){
    if(p.arrows)reload()
    else if(input.tap)ui.notify('Out of arrows')
   }else if(input.fire||input.tap){
    if(!p.bowDraw)sound.cue('bowDraw',.21)
    p.bowDraw=min(1,p.bowDraw+dt/.72)
   }else if(p.bowDraw){
    if(p.bowDraw>=.20)fire()
    p.bowDraw=0
   }
  }else if(!bow&&!occupied&&(input.tap||(input.fire&&guns[p.gear[p.gun]]?.auto&&stkMode(p,p.gear[p.gun])==='AUTO')))fire()
  input.tap=input.heavy=false
  const follow=!occupied&&!p.skin&&p.gun==='knife'&&p.gear.knife&&!p.delay&&!p.blade?.nextWeapon&&
    (p.queuedCut?!p.queuedCut.heavy:input.fire)
  advanceKnife(dt,follow);rounds.update(dt)
  metrics?.phase?.('movement and weapons')
  localWatch(p,t,dt,enemies,wild.list)
  for(const m of enemies)if(!m.incursion)seekHuman(m,p)
  for(const m of wild.list)seekHuman(m,p)
  if(!p.hp){fall();return}
  defense.invasion(p)
  updateMonsters(dt)
  if(!p.hp)return
  exposure(dt,p.x-oldX,p.z-oldZ)
  if(p.hp>0)survive(p,dt,ui,sound)
  metrics?.phase?.('monsters and survival')
  if(p.hp>0)hostiles.update(p,dt,t,enemies,world.drop)
  if(p.hp>0){wild.update(p,dt,t,enemies,hostiles);deer.update(p,dt,t)}
  metrics?.phase?.('combat AI')
  if(p.hp>0)life.update(p,dt,t,enemies)
  metrics?.phase?.('patrols and world')
  if(p.hp>0)defense.guns(p,t,dt)
  for(const m of enemies)if(m.active){
   if(!m.incursion){rememberAnimal(m,p);continue}
   const r=m.incursion
   r.hp=m.hp;r.shot=m.shot;r.x=m.x;r.z=m.z;r.facing=m.facing
  }
  if(p.hp>0){unstable.touch?.(p,targets,dt);conditionsOfBody(dt)}
  if(p.hp<=0){p.hp=0;fall()}
 }
 // Freeze the simulation on the lethal hit. Capture the real viewing angle
 // and sample clearance behind the head so leaning beside cover stays safe.
 function fall(){
  if(p.fall)return
  p.hp=0;p.thermal.locked=0
  const eye=cam.position.clone(),yaw=cam.rotation.y
  const f=p.fall={age:0,eye,yaw,pitch:cam.rotation.x,roll:cam.rotation.z,fov:cam.fov,travel:0,done:false}
  for(let j=1;j<=19;j++){
   const d=.046*j,x=eye.x+sin(yaw)*d,z=eye.z+cos(yaw)*d
   if(phys.blocked(x,z,.16,0,1.7))break
   f.travel=d
  }
  sound.death()
  ui.fall?.(0)
 }
 function collapse(f){
  const a=f.age,pull=ease(.065,.93,a),tilt=ease(.14,.94,a)
  const sag=sin(PI*ease(0,.42,a)),hit=max(0,a-.9)
  const bounce=.088*sin(hit*23)*Math.exp(-hit*9)
  const x=f.eye.x+sin(f.yaw)*pull*f.travel,z=f.eye.z+cos(f.yaw)*pull*f.travel
  const floor=ground(x,z)+max(.19,water(x,z)+.056)
  const drop=clamp((a-.1)/.8,0,1)
  const y=f.eye.y+(floor-f.eye.y)*drop*drop-.065*sag
  cam.position.set(x,max(floor-.04,y+bounce),z)
  cam.rotation.set(clamp(f.pitch+(1.21-f.pitch)*tilt-.144*sag-.165*ease(.87,1.64,a)+bounce,-1.49,1.48),
   f.yaw+.133*pull-.052*sag,f.roll*(1-pull)-.325*pull-.095*ease(.86,1.67,a)-bounce*.78,'YXZ')
  cam.fov=f.fov+(cfg.fov-f.fov)*ease(0,.32,a)
  cam.updateProjectionMatrix()
 }
 function camera(){
  if(p.fall){collapse(p.fall);return}
  if(p.opening){welcomeView(cam,t,cfg.fov);cinema.view(t);return}
  cam.rotation.set(clamp(p.pitch+p.pull,-1.5,1.5),p.yaw+p.sway,p.torque-.197*p.lean,'YXZ')
  cam.position.set(p.x+.47*p.lean*cos(p.yaw),(p.inMessel?0:ground(p.x,p.z))+p.y+1.67-.073*p.lean*p.lean-.59*p.stance,p.z-.47*p.lean*sin(p.yaw))
  const depth=p.inMessel?0:water(p.x,p.z)
  // Water depth is relative to the ground or bridge deck. A raised
  // platform, step or jump also lifts the clothing clear of the water.
  p.immersion=max(0,depth-p.y)
  p.afloat=ease(1.04,1.43,depth)
  p.floatY=max(0,depth-1.28+.59*p.stance)
  cam.position.y+=p.floatY+p.afloat*(.034*sin(t*2.8)+.043*p.gait*sin(.8*p.stride))
  // Crouch lowers the eye in deep water, leaving the capsule on the bed.
  cam.position.y-=p.dip||0
  // Visual drop only. Preserve player pitch, targeting and hit queries.
  if(p.blade?.heavy){
   const u=p.blade.phase
   cam.position.y-=.039*ease(.34,.535,u)*(1-ease(.55,.9,u))
  }
  if(p.skin){
   const obj=p.skin.f.obj,u=p.skin.age/p.skin.duration,k=ease(0,.28,u)*(1-ease(.77,1,u)),delta=atan2(p.x-obj.x,p.z-obj.z)-p.yaw
   cam.rotation.y=p.yaw+k*atan2(sin(delta),cos(delta))
   const crouch=ease(.01,.28,u)*(1-ease(.75,1,u))
   const cut=sin(PI*ease(.25,.44,u))+.87*sin(PI*ease(.53,.73,u))
   const reach=clamp(dist(p,obj)-.49,0,.5)*crouch
   const nx=p.x-sin(cam.rotation.y)*reach,nz=p.z-cos(cam.rotation.y)*reach
   if(!phys.blocked(nx,nz,.17,.66,.35)){cam.position.x=nx;cam.position.z=nz}
   cam.position.y-=crouch*(.66-.355*p.stance+.046*cut)*(1-p.afloat)
   const height=cam.position.y-ground(obj.x,obj.z)-max(.1,water(obj.x,obj.z))
   cam.rotation.x=p.pitch+k*(-atan2(height,max(.27,dist(cam.position,obj)))-p.pitch-.044*cut+.018*sin(4*PI*u))
   cam.rotation.z+=k*(.061-.056*cut+.026*sin(5*PI*u))
  }
  if(p.consume?.id==='water')canteenView(cam,p.consume)
  if(p.consume?.id==='kit'){
   const u=p.consume.phase,k=ease(.28,.6,u)*(1-ease(.74,.97,u)),press=sin(PI*ease(.58,.71,u))
   cam.rotation.x=clamp(cam.rotation.x-.19*k-.041*press,-1.53,1.53)
   cam.rotation.y+=.098*k
   cam.rotation.z+=.064*k-.017*press
  }
  if(!p.inMessel&&p.y>0)stories.limitPatrolEye(cam.position)
  frameAim(cam,p,cfg.fov)
 }
 function syncView(){
  view.copy(cam,false)
  view.position.opticZoom=cam.position.opticZoom
 }
 let warmed1,warmed2,warmed3
 function render(dt){
  metrics?.phase?.('physics and events')
  if(lastLines!==targetLines(cfg))resize()
  if(p.inMessel){pitFrame(dt);return}
  if(p.gear.val!==warmed1||p.gear.second!==warmed2||p.gear.pm!==warmed3){
   warmed1=p.gear.val;warmed2=p.gear.second;warmed3=p.gear.pm
   for(const key of [warmed1,warmed2,warmed3])warmGun(base(key))
  }
  camera()
  if(p.fall){
   syncView();view.updateMatrixWorld(true)
   land.shallows.bind(p)
   land.update(t,lightning,p.lit,false,p.climate,lab.state)
   home.update(t,view);ui.fall?.(p.fall.age)
   prepareWorld()
   print.draw(scene,view,null,eye,p.climate.light)
   return
  }
  if(p.scene){
   const {point,age,duration,rest}=p.scene,u=age/duration
   const a=ease(0,.24,u)*(1-ease(.85,1,u))
   const yaw=point?atan2(p.x-point.x,p.z-point.z):p.yaw+.13*sin(PI*u)
   const pitch=point?-Math.atan2(.18,dist(p,point)):rest?-.31:-.62
   cam.rotation.set(p.pitch+(pitch-p.pitch)*a,p.yaw+atan2(sin(yaw-p.yaw),cos(yaw-p.yaw))*a+.012*sin(u*5)*a,.015*sin(PI*2*u),'YXZ')
   cam.position.y-=a*(rest?.4:.10);cam.fov=cfg.fov*(1-a*(.24+.16*u));cam.updateProjectionMatrix()
  }
  sound.listen?.(p,cam,!!indoor,water(p.x,p.z),phys,land,stepSurface)
  const id=p.gear[p.gun]
  // Keep footfall phase tied to the ground. The arms absorb most of
  // the motion at a walk and let a little more through while running.
  const carryGait=p.gait*(.6+.13*p.sprint)
  // Kick bottoms out before the trigger finger has returned to the
  // frame. After recoil, let the viewmodel advance its own shot clock.
  const modelId=base(id),shotTime=p.kick||modelId!=='pm'?(1-p.kick)/8.4:undefined
  eye.userData.scopePower=!p.tool&&!p.reload&&p.dial?p.magnification:1
  if(knifeTail){
   knifeTail.phase=(t-knifeTail.start)/lightDuration
   if(knifeTail.phase>=knifeTail.incoming.release+recoverySpan-1||p.gun!=='knife'||p.blade||p.skin||p.tool||p.consume)knifeTail=null
  }
  const gaitScale=inertia.pose(p,cover,dt,knifeTail)
  const reloadPhase=p.reload?1-p.reload/p.reloadTime:0
  const stowing=weapon.update({time:t,dt,item:id,cover:p.scene?null:cover,lit:p.lit,bowDraw:p.bowDraw,mounts:p.mounts[id]||{},gear:p.gear,identity:p.identity,afloat:p.afloat||0,skin:p.skin?p.skin.age/p.skin.duration:null,inspect:p.opening,weapon:(p.opening&&t<drawRifle)||p.tool||p.consume?null:modelId,blade:p.blade||knifeTail,ads:p.ads,rounds:p.mag[p.gear[p.gun]],reserve:p[guns[id]?.ammo]||0,cycleSound:sound.cycleSound,kick:p.kick,walk:carryGait*gaitScale,stride:p.stride,reload:reloadPhase,sprint:p.sprint*min(1,p.gait*1.25),
   fireMode:stkMode(p,id),shot:shotWeapon!==null&&shotWeapon===id,shotTime})
  if(!stowing)inertia.handling(weapon,dt,p.ads,reloadPhase,p.mounts[id]?.optic,t)
  shotWeapon=null
  if(weapon.transfer.moving)emitter.visible=false
  else laser(id)
  syncView()
  inertia.applyView(view)
  weapon.setHidden(!stowing&&!!(p.tool||p.consume||(p.opening&&t<drawRifle)))
  if(!stowing)tools.update({time:t,dt,gear:p.gear,identity:p.identity,tool:p.tool,zoom:p.opticZoom,throwPhase:p.throwPhase,consume:p.consume,water:p.water,signal:p.echoSignal||0,walk:carryGait,stride:p.stride})
  land.shallows.bind(p)
  land.update(t,lightning,p.lit,false,p.climate,lab.state)
  kitAsh(t,p.climate,indoor||p.opening||(p.climate.blod>0&&land.shelterMap.covered(cam.position)))
  stories.update(p,t,dt,life.list);signs.update(p,t,dt)
  rider.update(p,t,dt,indoor);stands.update(p)
  if(holdBeer&&(p.opening||bar.opening)){
   serveBottle(bar.ale,cam,p.opening?t:READY)
   holdBeer(p.opening?t:READY,cam)
   bar.opening=p.opening
  }
  emil.root.visible=hypot(view.position.x-12.45,view.position.z-17.45)<42
  if(emil.root.visible)emil.pose(holdBeer&&p.opening&&t<13.67?'Serve':'Idle',t,bar.ale)
  visitors.update(p,view,t)
  bar.update(t,view,p.opening,renderer,soft,p.climate.clock,displayPatrols)
  if(dt>0&&!p.opening&&abs(p.x-15.5)<7.6&&abs(p.z-23)<6.65){
   // A nearby glass settles on the oak. The other tables answer out of time.
   const beat=(at,period)=>t%period>=at&&t%period-dt<at
   if(beat(7.89,16))sound.cue('tumbler',.26,1,0,{x:12.8,y:1.12,z:18.1})
   if(beat(1.38,13.26))sound.cue('tumbler',.15,.87,0,{x:16.6,y:.9,z:21.8})
   if(beat(6.1,17.33))sound.cue('tumbler',.12,1.19,0,{x:11.24,y:.9,z:27.6})
  }
  home.update(t,view)
  scouts(p,t)
  patrol(p,t);unstable(p,t)
  metrics?.phase?.('animation and terrain')
  world.display(p,t,targets)
  metrics?.phase?.('remains')
  if(!p.opening){extras.update(p,t,hostiles);contact.identify(p);world.focus(p);const road=life.focus(p);if(road)p.focus=road;else if(!p.focus)p.focus=land.shallows.focus(p)}
  resonance()
  observeField(p,dt,indoor,wild.list,stories.flight.drone)
  const covered=!!indoor||p.climate.rain>0&&land.shelterMap.covered(cam.position)
  beads.update(dt,!p.blade&&!p.tool&&!p.consume&&!p.skin&&!p.scene&&guns[id]&&base(id)!=="bow"?id:null,p.climate,covered)
  sound.weather?.(p.climate.rain,covered,p.climate.wind,p.climate.ashfall,p.climate.flurry,p.climate.pale)
  updateHabitat(p,dt,indoor,covered,entries?.doors)
  updateCampHud(p)
  ui.draw(p,lightning*(1-.91*p.climate.blod),aimLeft(view),readings(p,indoor))
  prepareWorld()
  metrics?.phase?.('effects and HUD')
  if(p.scene)outgoing.clear()
  else outgoing.draw(weapon.muzzle,eye,view)
  try{
   displayPatrols.begin(view)
   packed.begin()
   print.draw(scene,view,p.scene?null:hands,eye,p.climate.light)
  }finally{packed.end();displayPatrols.end()}
  metrics?.phase?.('render submission')
 }
 // The Messel cordon has its own geometry and movement. While outside,
 // freeze the expedition (including emission and enemy clocks).
 let pit,pitPhys,pitClock=0,steppedIn=false
 async function preparePit(report){
  const built=await loadSteps(messelSteps(eye.userData.handMats),(label,i)=>report(.15*i,label))
  const assets=assetStage(renderer,soft?48:144,print.prepareMaterial)
  assets.collect(built.scene)
  await assets.run(built.scene,cam,null,null,(f,label)=>report(.6+.4*f,f<.17?label:'Pre-rendering Messel Pit'))
  pitPhys=perimeter(built.walls)
  pit=built
 }
 function resonance(){
  const {near,strength,approaching}=atStone(p)
  if(approaching&&!p.inMessel&&!p.opening&&p.firstTape===0)p.firstTape=1
  sound.obelisk(strength)
  pulse(p,t);crossers(p,t);gates.focus(p)
  if(p.inMessel){
   p.byLift=pit.atLift(p)
   if(pit.atReader(p))p.focus={what:'reader',text:'Trade Field Tapes'}
   else if(pit.atSamples(p))p.focus={what:'samples',text:'Read excavation log'}
  }else{
   obel.update(t,strength,p.climate.light,hypot(p.x-stone.x,p.z-stone.z))
   if(!p.focus&&!p.opening&&!p.scene&&!p.consume&&!p.skin){
    stories.focus(p)
    const obj=!p.focus&&myths.find(o=>dist(p,o)<o.radius*.79)
    if(obj)p.focus={what:'myth',obj,text:'Examine  /  '+obj.name}
   }
  }
  if(!p.inMessel&&!p.opening&&!p.scene&&!p.skin&&!p.consume&&p.z>18.25&&p.z<20.33&&abs(p.x-12.45)<1.65&&cos(p.yaw)>.28)
   p.focus={what:'chat',text:'Talk to Emil',speaker:emil.root.userData.contact}
  const c=p.contact
  if(!p.inMessel&&c&&!c.hostile&&!c.undr&&!c.drone&&c.distance<3.75&&!p.opening&&!p.skin&&!p.consume&&!p.scene){
   const action=p.focus?.what
   const trading=action==='market'&&(c.place===p.focus.obj?.id&&registry[c.place]?.name===c.name||p.focus.obj?.kind==='patrol'&&c.actor?.s?.id===p.focus.obj.squad)
   if(c.place==='broker')p.focus={what:'contract',text:'Metzger  /  Hunting & trade'}
   else if(!trading)p.focus={what:'chat',text:'Talk to '+c.name}
  }
  if(near&&!p.opening&&!p.skin&&!p.consume&&!p.scene){
   p.focus={what:'stone',text:'Read the Obelisk archive'}
  }
  entries?.focus(p)
  actions.focus(p)
  return strength
 }
 function cross(){
  if(!steppedIn)return false
  steppedIn=false
  const returning=!p.inMessel
  const dest=returning?{x:0,z:15.6}:landing(p,land,phys)
  if(!dest){ui.notify('No safe landing point. Try again.');return false}
  metrics?.start(returning?'To Messel':'To Daudheim')
  if(!returning)ui.checkpoint?.('crossing')
  if(returning&&!pit){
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
  turns.reset();inertia.reset()
  actions.clear(p);zero(p);rounds.clear();outgoing.clear();dynamics?.reset()
  Object.assign(p,dest,{inMessel:returning,crossings:(p.crossings||0)+1,
   y:0,vy:0,pitch:returning?.23:-.04,yaw:returning?0:atan2(dest.x,dest.z-stone.z),
   lit:false,near:false,crouch:false,stance:0,lean:0,walk:0,gait:0,ads:0,sprint:0,
   blade:null,queuedCut:null,reload:0,shake:0,kick:0,hurt:0,hit:0,
   focus:null,contact:null,alert:0,boss:null,hazard:null,nearHeat:false,emission:null})
  thunder=lightning=pitClock=0
  indoor=null
  if(!returning){
   p.lastLanding=p.x+','+p.z
   p.tile=null;survey(p,land)
   phys.crowd.begin()
   life.reset(p);hostiles.reset(p);wild.reset(p);deer.reset(p);signs.reset();rider.reset();stories.reset();extras.reset(p)
   refresh=t+.18;populate();indexBodies(p)
  }
  sound.cue('threshold',.45,.95)
  render(0)
 }
 function cashTapes(id){
  if(!p.inMessel||!pit?.atReader(p)||p.focus?.what!=='reader')return
  const sale=redeem(p,id)
  if(sale){
   pit.submit(pitClock,sale.amount,sale.count)
   if(sale.exchange){
    eye.userData.handMats.wear.update(p.gear,p.identity)
    p.swap={age:0,amount:sale.amount}
   }
   else sound.cue('meshPacket',.23,.77)
  }
  return sale
 }
 function pitFrame(dt){
  camera()
  // The shared camera stays parented to the dormant Daudheim scene.
  cam.updateMatrixWorld(true)
  const proximity=resonance()
  pit.update(pitClock,cam,proximity,p.swap,sound)
  p.checkingIn=pit.inside(p)
  p.intakeFocus=pit.inspect(p)
  sound.listen?.(p,cam,p.checkingIn,0,null,land,stepSurface)
  sound.weather?.(.85,p.checkingIn,.66)
  updateHabitat(p,dt,p.checkingIn)
  updateCampHud(p)
  ui.draw(p,0,50,readings(p))
  print.draw(pit.scene,cam,null,eye,.45)
 }
 function update(dt,input){
  // Consume exactly once, before movement, weapon traces and every substep.
  const yaw=p.yaw,pitch=p.pitch
  turns.apply(p,cfg.sense*.000053*lookScale(p))
  inertia.look(p.yaw-yaw,p.pitch-pitch,simulationDelta(dt))
  if(metrics){
   metrics.begin(renderer.info)
   try{advance(dt,input)}finally{metrics.end(renderer.info)}
  }else advance(dt,input)
  if(trace)trace.end(p,cam,canLook(p))
 }
 function advance(dt,input){
  if(!ui.benchmark?.running&&budget.sample(dt,canvas.width*canvas.height))resize()
  dt=simulationDelta(dt)
  if(p.opening&&cinema.editing()){t=p.introTime=cinema.cursor();render(0);return}
  if(p.inMessel){
   cover.reset()
   pitClock+=dt;p.focus=null
   if(p.swap){
    p.swap.age+=dt
    if(p.swap.age>=swapDuration)ui.slotted()
    render(dt);return
   }
   const n=stepCount(dt)
   for(let i=0;i<n&&!steppedIn;i++)move(dt/n,input)
   if(steppedIn&&cross())return
   input.tap=input.heavy=false
   render(dt);return
  }
  if(p.hp<=0)fall()
  if(p.fall){
   const f=p.fall
   if(f.done)return
   t+=dt;f.age+=dt;lightning=max(0,lightning-dt*4.3)
   render(dt)
   if(f.age>=2.45){f.done=true;ui.end('dead')}
   return
  }
  if(p.scene){
   p.scene.age+=dt
   if(p.scene.age>=p.scene.duration)ui.finish?.()
   render(dt);return
  }
  const n=stepCount(dt)
  for(let i=0;i<n&&p.hp>0&&!steppedIn;i++)tick(dt/n,input)
  if(steppedIn&&cross())return
  if(p.hp<=0)fall()
  dynamics?.update(dt,p)
  jobs?.plan(p.life,p.alert>.48||p.hurt>.18||dt>.025)
  render(dt)
 }
 function rest(h){
  const before=p.elapsed
  const f=world.focus(p)
  if(!['bed','market'].includes(f?.what)||!sleepFor(p,h))return false
  inertia.reset()
  p.emission=null
  h=Math.round((p.elapsed-before)/hourSeconds)
  actions.clear(p);t+=p.elapsed-before;nextBolt=t+23;thunder=lightning=0
  phys.crowd.begin()
  enemies.forEach(dismiss);world.travel(p);life.reset(p);hostiles.reset(p);wild.reset(p);deer.reset(p);signs.reset();rider.reset();stories.reset();rounds.clear();outgoing.clear();dynamics?.reset();populate();refresh=t+.35
  indexBodies(p)
  visitors.update(p,view,t)
  p.reload=0;p.blade=null;p.queuedCut=null;p.ads=p.walk=p.gait=p.sprint=p.kick=p.shake=0
  p.lean=0;p.hurt=0;zero(p)
  sound.cue('cloth',.31)
  ui.scene?.(formatClock(p.climate.clock)+'   /   '+p.climate.date,'After '+h+(h===1?' hour':' hours'),p.climate.weather+'   ·   '+(f.what==='bed'?'Draugr lodging':f.obj.name),null,true)
  return true
 }
 function work(a,job){const ok=task(p,a,job,land,ui,sound);populate();return ok}
 function deliver(place){const ok=extras.courier(p,place);if(ok)populate();return !!ok}
 function loot(){const ok=world.loot(p);populate();return ok}
 function mark(id){p.chosen=id;guide()}
 function save(){return snapshot(p,land,t)}
 ui.benchmark?.attach(scene,canvas)
 return {lab,ready,refuge,swapCaption,cashTapes,registry,reset,update,select,equipPacked,casualties:land.casualties,dial:(aim,delta)=>turnDial(p,aim,delta),tool:name=>actions.tool(p,name),consume:id=>actions.consume(p,id),refill:()=>actions.refill(p),heal,skip,reload,look,mouseLook,pointerEvidence,clearLook:turns.reset,contract,save,rest,work,deliver,loot,inspect,takeLoot,deposit:id=>extras.deposit(p,id),mark,tablet,holdupNotice,landmarks:land.landmarks,ruins:land.ruins,fields:land.fields,rooms:land.rooms,walls:land.walls}
}
