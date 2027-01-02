import {isometric} from './isometric.js'
import {encounterView,encounterHud} from './iso-encounter.js'
import {advanceLoad,cycle} from './ward-field.js'
import {beginFlick} from './smoking.js'
import {skyGaze} from './sky-gaze.js'
import {createPopulation} from './game-population.js'
import {createCombat} from './game-combat.js'
import {createMelee} from './game-melee.js'
import {createMonsters} from './game-monsters.js'
import {createMovement} from './game-movement.js'
import {createLoot} from './game-loot.js'
import {createSurvival} from './game-survival.js'
import {createCamera} from './game-camera.js'
import {createRender} from './game-render.js'
import {gateStairs,clearTime} from './gate-walk.js'
import {createTravel} from './game-travel.js'
import {ride,restoreLift} from './messel-route.js'
import {rememberAnimal} from './roaming.js'
import {prepareChart} from './atlas.js'
import {fieldJobs} from './field-jobs.js'
import {campSites} from './camp-sites.js'
import {crossings} from './field-command.js'
import {lightAttacks} from './knife-combo.js'
import {weaponInertia} from './weapon-inertia.js'
import {coverTilt} from './cover-tilt.js'
import {viewLighting} from './view-light.js'
export {prepareBarrows} from './barrows.js'
export {playPointer} from './play-pointer.js'
import {freeAim} from './free-aim.js'
import {canLook,frameLook} from './look-input.js'
import {targetLines,printHeight} from './field-style.js'
import {drawBatches,prepareBatches,seatBatches} from './patrol-batches.js'
import {FieldScene,patrolView} from './field-scene.js'
import {strikeEffects} from './strike.js'
import {impactPool} from './impact-pool.js'
import {waterContact} from './field-contact.js'
import {playerBody} from './player-body.js'
import {fieldCamera} from './field-camera.js'
import {swapDuration,swapCaption} from './tape-swap.js'
import {villageWatch} from './village-watch.js'
import {nightWatch} from './night-watch.js'
import {onKit} from './deposits.js'
import {fieldLight} from './field-light.js'
import {fieldDynamics} from './field-dynamics.js'
import {fieldCinema,studioMode} from './field-cinema.js'
import {fieldTools,physicsEnabled} from './field-tools.js'
import {EYE_FOV} from './viewmodel.js'
import {frameAim,worldSocket} from './weapon-hud.js'
import {zero,turnDial,optics,lookScale,settle} from './handling.js'
import {populatePacks} from './packhunt.js'
import {kitActions} from './fieldkit.js'
import {stkMode} from './stk-cycle.js'
import {base,spec} from './rig.js'
import {makeTools,barHand} from './hands9.js'
import {aisle,drawRifle,welcomeCues} from './homecoming.js'
import {scouting} from './optics.js'
import {ground,water} from './terrain.js'
import {ecology} from './ecology.js'
import {recognition} from './recognition.js'
import {wildlife} from './wildlife.js'
import {habitat} from './habitat.js'
import {caches,wreckWalls} from './caches.js'
import * as T from './lib/three.module.min.js'
import {stormRider} from './storm-rider.js'
import {hunting} from './hunting.js'
import {wildSigns} from './wildsigns.js'
import {expeditionSteps} from './expedition.js'
import {transit} from './transit.js'
import {hallDoors,hallView} from './hall-doors.js'
import {torGates} from './tor-gates.js'
import {obelisk} from './obelisk.js'
import {loadSteps} from './loading-steps.js'
import {stone,relocate,recoverBanks} from './crossing.js'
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
import {cuesFor} from './forge-rig.js'
export {prepareCast} from './identities.js'
export {prepareArmory} from './forge-rig.js'
import {weaponRain} from './weapon-rain.js'
import {makeWeapon} from './weapon.js'
import {holdupNotice} from './holdup.js'
import {bindCrowd} from './crowd.js'
import {collision,dist} from './movement.js'
import {shelter} from './shelter.js'
import {hares} from './hares.js'
import {deerHerd} from './deer-herd.js'
import {prepareDeer} from './red-deer.js'
import {predation} from './predation.js'
import {registerTime} from './registry.js'
import {updateEmission,shelterGuide,shelterOrders} from './emission.js'
import {firstDusk,READY,ease,conditions,safe,culls,broker,survey} from './sector.js'
import {stats,use} from './gear.js'
const {sin,cos,min,max,hypot,abs,random,PI,atan2,floor}=Math
const V=(...v)=>new T.Vector3(...v)
import {guns,issueRifle} from './arsenal.js'
import {fieldReadings} from './field-readings.js'
import {formatClock} from './display-units.js'
import {hourSeconds,places,crossesBoom} from './sector.js'
import {field} from './field.js'
import {factions} from './factions.js'
import {snapshot,restore} from './vault.js'
import {ringWire} from './hearthside.js'
import {unsafeRest,sleepWatch} from './camp-sleep.js'
import {campAction} from './camp-orders.js'
import {initRun,survive,sleepFor,task} from './orders.js'
export async function createGame(canvas,cfg,sound,ui,progress){
 const metrics=ui.metrics?.begin?ui.metrics:null
 const trace=new URLSearchParams(globalThis.location?.search).get('cameraDebug')==='1'
  ?(await import('./look-diagnostics.js')).lookDiagnostics(ui):null
 // Keep the player and clocks live across resets and Messel transitions.
 const runtime={free:freeAim()}
 runtime.nextLight=lightAttacks()
 runtime.knifeTail=null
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
 const scene=new FieldScene(),cam=new T.PerspectiveCamera(cfg.fov,1,.045,384)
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
 let sized=false
 function resize(){
  for(const c of [cam,view,eye]){
   c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()
  }
  runtime.lastLines=targetLines(cfg);runtime.lastPrintHeight=printHeight(cfg)
  canvas.classList.toggle('pixelPrint',!!runtime.lastPrintHeight)
  const scale=min(devicePixelRatio||1,(runtime.lastLines===432?536:runtime.lastLines)/innerHeight,Math.sqrt(budget.pixels/(innerWidth*innerHeight)))
  const unit=printHeight(cfg)?1:2
  const w=max(2,unit*Math.round(innerWidth*scale/unit)),h=max(2,unit*Math.round(innerHeight*scale/unit))
  if(w!==canvas.width||h!==canvas.height||!sized){renderer.setSize(w,h,false);print.resize(w,h);sized=true}
 }
 resize()
 const cells=new URLSearchParams(globalThis.location?.search).get('cells')!=='0'
 const land=await loadSteps(landscapeSteps(scene,view,soft,cells,cam),(label,i)=>progress(15+i,label))
 land.relays.strike=sound.relay
 await progress(27,'Furnishing the Ninth Horn')
 const home=shelter(scene,land)
 const obel=obelisk(scene,stone.x,stone.z)
 obel.root.position.y=ground(stone.x,stone.z)
 gateStairs(stone.z,obel.root.position.y,land.footStairs)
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
 metrics?.connect?.(gl,jobs,cfg)
 const phys=collision(land.walls,jobs)
 const cover=coverTilt(cam,eye,weapon,phys,sound,runtime.free)
 const refuge=shelterGuide(land,phys),takeCover=shelterOrders(land,refuge)
 const shadowBody=playerBody(scene,cam,ground,stands,land.footStairs,land.illumination)
 const dynamics=physicsEnabled?fieldDynamics(scene,land.walls,bar,ground):null
 const sparks=impactPool(scene,ground)
 runtime.strikes=strikeEffects(land,runtime,sound,sparks)
 stories.flight.bind(phys,runtime.strikes)
 await progress(36,'Preparing the settlement')
 const enemies=[]
 const patrol=settlement(scene,land,phys,sound),unstable=anomalies(scene,land,sound,phys,ui,view)
 const hostiles=factions(scene,land,phys,sound,ui,takeCover,runtime.strikes)
 await progress(39,'Preparing wildlife')
 await prepareDeer()
 const smallGame=hares(scene,land,phys,sound)
 const deer=deerHerd(scene,land,phys,sound)
 const wild=wildlife(scene,land,phys,sound,ui),extras=caches(scene,land,phys,sound,ui)
 land.wildSites=wild.sites
 const updateHabitat=habitat(sound,land.walls.trees,wild,water)
 await progress(42,'Charting patrol routes')
 const world=field(scene,land,phys,sound,ui,unstable,hostiles,extras,cam)
 const life=ecology(scene,land,phys,sound,hostiles,world,wild,jobs?.stats,takeCover)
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
 const {dismiss,spawn,populate,guide,contract}=createPopulation({
  runtime,sound,ui,land,refuge,enemies,hostiles
 })
 const defense=nightWatch(land,phys,life,hostiles,wild,world,enemies,spawn,dismiss,ui,patrol.walkers)
 const strays=enemies.filter(m=>m.type==='dog')
 targets.push(...enemies,...wild.list,...deer.list,...smallGame.list)
 await progress(50,'Building the contact index')
 for(const actor of targets)if(actor.root)actor.root.userData.coldPrintProtected=true
 if(stories.flight.drone?.root)stories.flight.drone.root.userData.coldPrintProtected=true
 if(signs.stag?.root)signs.stag.root.userData.coldPrintProtected=true
 for(const sign of signs.walkers)if(sign.root)sign.root.userData.coldPrintProtected=true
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
 const seated=seatBatches(contact.staff)
 const halls=land.rooms.filter(r=>r.name==='The Ninth Horn'||r.name==='Feast Hall')
 const cellView=entries&&hallView(entries,land,bar,emil.root,patrol.broker)
 if(cellView)land.illumination.cellShadows(cellView.shadowPass)
 const displayPatrols=patrolView(scene,[...targets,...patrol.walkers],land.illumination,seated,halls,cellView,{phys,contact,actors:[...gateActors,...signs.walkers,stories.flight.drone],broker:patrol.broker,emil})
 const iso=isometric(scene,bar,entries,shadowBody,phys,cam,canvas,land,stories,
  [...targets,stories.flight.drone,signs.stag].filter(Boolean),displayPatrols.canSee)
 runtime.iso=iso
 const drawEncounterHud=encounterHud()
 iso.prepare()
 function setViewMode(mode){
  runtime.iso.enabled=mode==='isometric'
  if(!runtime.iso.enabled&&runtime.iso.active)runtime.iso.step(runtime.p,0,{})
  if(!runtime.iso.enabled&&runtime.p){
   runtime.p.interactionContact=null
   if(runtime.p.focus?.contact?.subject)runtime.p.focus=null
   encounterView(runtime.p,null);drawEncounterHud(runtime.p,null,[])
  }
 }
 setViewMode(cfg.viewMode)
 const walkers=[targets,contact.staff,patrol.walkers,crossers.travellers,[emil]]
 const wakes=waterContact(land.waterFX,walkers,runtime.strikes.splash)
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
 weapon.prime('zweihander')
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
 let resizeTimer
 window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(resize,120)
 })
 const tablet=weapon.tablet
 const gaze=skyGaze(land,phys,cam,tablet)
 function prepareWorld(){
  shadowBody.update(runtime.p,runtime.t,runtime.iso?.active,land.indoors)
  land.illumination.update(runtime.t,runtime.p,weapon.muzzle,eye,!!runtime.iso?.active)
  lightHands(runtime.t,runtime.indoor)
  wakes.update(runtime.t,cam.position)
  sparks.upload()
 }
 async function ready(){
  budget.reset()
  resize()
  for(const key of [runtime.p.gear.val,runtime.p.gear.second,runtime.p.gear.pm])weapon.prime(base(key))
  if(runtime.p.study){
   runtime.p.climate=conditions(runtime.p.elapsed,runtime.p.study.from)
   runtime.indoor=land.indoors(runtime.p.x,runtime.p.z)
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
 let lastStudy
 let nextBolt
 runtime.refresh=0
 async function reset(player,retry=false,saved=null,muleRead=false){
  runtime.free.reset();cover.reset();inertia.reset();weapon.transfer.reset()
  runtime.shotWeapon=null
  beads.reset()
  turns.reset()
  runtime.wakeAlarm=null
  runtime.gateClear=0;runtime.steppedIn=false;player.scene=null
  player.wardCycle=0;player.wardLoad=player.wardQueued=player.wardShot=null
  runtime.p=player;runtime.p.emission=null;runtime.p.fall=null;cam.position.opticZoom=0;cam.far=384;actions.clear(runtime.p);stats(runtime.p);runtime.p.award=ui.award;rounds.clear();outgoing.clear();dynamics?.reset()
  if(!saved&&!runtime.p.gear.val)use(runtime.p,issueRifle)
  // The weapon check is keyed to this absolute clock, as are saved runs.
  runtime.t=drawRifle
  Object.assign(runtime.p,{opening:true,credits:0,inMessel:false,crossings:0,lastLanding:null,introTime:runtime.t,lean:0,gun:'val',...aisle,y:0,vy:0,ads:0,walk:0,gait:0,sprint:0,dip:0,stance:0,kick:0,shake:0,delay:0,stride:0,st:runtime.p.maxSt,rest:0,hurt:0,lit:false,reload:0,drained:false,hit:0,blade:null,queuedCut:null})
  runtime.nextLight=lightAttacks();runtime.knifeTail=null
  sheet=null;kitAsh(0,{},true,true);land.clearTracks();runtime.lastStep=runtime.lightning=0;nextBolt=32;runtime.thunder=0;runtime.refresh=0;runtime.pitClock=0;runtime.indoor=land.indoors(runtime.p.x,runtime.p.z)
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
  populatePacks(runtime.p,land.dens,saved?.data)
  sparks.reset();land.waterFX.reset()
  Object.assign(runtime.p,{climate:conditions(0),known:new Set(),seen:new Set(),tile:null,job:null,ledger:[],near:false,elapsed:0,clockStart:0,courtyard:null,guide:broker})
  initRun(runtime.p)
  gates.reset(saved?saved.data:runtime.p)
  entries?.reset(saved?saved.data:runtime.p)
  land.freight.reset(saved?saved.data:runtime.p)
  stories.doors.reset(saved?saved.data:runtime.p)
  land.hunt?.door.reset(saved?saved.data:runtime.p)
  runtime.p.torClearUntil=saved?0:firstDusk
  if(saved){
   runtime.t=READY+saved.data.elapsed;nextBolt=runtime.t+16+random()*18
   restore(runtime.p,saved,land,runtime.t,(den,slot,state)=>{
    const m=enemies.find(a=>!a.active&&a.type===den.type)
    if(!m)return
    spawn(m,slot,den);Object.assign(m,state);m.root.position.set(m.x,ground(m.x,m.z),m.z);m.root.rotation.y=m.facing
   })
   if(!saved.data.watershed)recoverBanks(runtime.p,phys,land.fields)
   unstable.recover(runtime.p)
   if(runtime.p.event?.id==='bloom'&&!land.fields.some(f=>f.artifact&&dist(f,runtime.p.event)<.1)){
    const a=land.fields.reduce((best,f)=>f.artifact&&!(runtime.p.harvest[f.artifact.key]>runtime.p.elapsed)&&(!best||dist(f,runtime.p.event)<dist(best,runtime.p.event))?f:best,null)
    if(a){runtime.p.event.x=a.x;runtime.p.event.z=a.z}
    else runtime.p.event=null
   }
   if(runtime.p.inMessel){
    if(!runtime.pit)await preparePit((f,label)=>progress(80+4*f,label))
    restoreLift(runtime)
    actions.clear(runtime.p);runtime.p.near=false;runtime.indoor=null
   }else{
    relocate(runtime.p,phys.player,!saved.data.watershed,land.fields)
    runtime.indoor=land.indoors(runtime.p.x,runtime.p.z);runtime.p.near=dist(runtime.p,broker)<3.34&&phys.clear(runtime.p,broker)
   }
  }
  land.hunt?.begin(runtime.p,phys,sound,gateActors)
  zero(runtime.p);optics(runtime.p,0);frameAim(cam,runtime.p,cfg.fov)
  for(const a of places)if(a.kind!=='camp')runtime.p.known.add(a)
  phys.crowd.begin()
  visitors.reset(runtime.p)
  runtime.p.concealed=stories.doors.concealed(runtime.p)
  localWatch.reset()
  runtime.p.wildlife.packSeed??=runtime.p.life?.seed??Math.floor(Math.random()*2147483647)
  world.travel(runtime.p,true);life.reset(runtime.p);hostiles.reset(runtime.p);wild.reset(runtime.p);deer.reset(runtime.p);smallGame.reset(runtime.p);extras.reset(runtime.p,muleRead);signs.reset();rider.reset();stories.reset()
  if(!runtime.p.inMessel)survey(runtime.p,land)
  if(saved){
   if(runtime.p.emission)updateEmission(runtime.p,land)
   guide();runtime.refresh=runtime.t+.21
  }else populate()
  if(!runtime.p.inMessel)indexBodies(runtime.p)
  if(retry&&!saved)skip()
 }
 function sequence(dt){
  const p=runtime.p
  if(dt>0)welcomeCues(sound,p.introTime,runtime.t,base(p.gear[p.gun]))
  p.introTime=runtime.t
  if(runtime.t>=READY){p.opening=false;ui.handoff?.()}
 }
 function skip(){
  const p=runtime.p
  if(!p.opening)return
  const id=p.gear[p.gun]
  runtime.t=READY;sequence(0);weapon.update({time:runtime.t,dt:.3,weapon:base(id),rounds:p.mag[id],mounts:p.mounts[id]||{},identity:p.identity,gear:p.gear})
 }
 function look(dx,dy){if(canLook(runtime.p))turns.add(dx,dy)}
 function mouseLook(e){if(canLook(runtime.p))turns.locked(e)}
 function pointerEvidence(e){if(canLook(runtime.p))turns.evidence(e)}
 const {select,holster,equipPacked,heal,reload,shot,dir,body,impact,emitter,laser,
  outgoing,rounds,fire,damage}=createCombat({
  runtime,sound,ui,trace,lab,scene,cam,stories,phys,cover,dynamics,enemies,
  hostiles,deer,smallGame,wild,world,life,signs,actions,targets,sparks,wakes,populate,
  V
 })
 const {startKnife,advanceKnife,swordInput}=createMelee({
  runtime,inertia,sound,ui,cam,phys,targets,select,shot,dir,body,impact,damage,
  V
 })
 const {updateMonsters}=createMonsters({
  runtime,sound,land,phys,enemies,defense,strays,sparks,fall
 })
 const {move}=createMovement({
  runtime,sound,ui,lab,inertia,land,stands,phys,world,populate
 })
 const {inspect,takeLoot,skin}=createLoot({
  runtime,sound,ui,land,world,actions,guide,fall
 })
 const still={forward:0,right:0,crouch:true,run:false}
 const {exposure,conditionsOfBody,front}=createSurvival({
  runtime,sound,ui,land,guide
 })
 function tick(dt,input){
  const p=runtime.p
  runtime.t+=dt
  if(p.opening){indexBodies(p);sequence(dt);return}
  runtime.lightning=max(0,runtime.lightning-dt*4.3)
  p.elapsed+=dt;registerTime(p,dt,ui.notify)
  const study=p.study
  p.climate=conditions(p.elapsed,study?min(study.to,study.from+max(0,p.elapsed-study.start)*2.5):p.elapsed,study?null:p)
  if(!study&&crossesBoom(p.climate,dt))sound.ventBoom()
  if(study&&study!==lastStudy){
   lastStudy=study;sheet=null;nextBolt=runtime.t+5;runtime.lightning=runtime.thunder=0
  }
  if(p.climate.blod>.45&&runtime.t>nextBolt){
   const angle=atan2(.77715*sin(p.climate.a),cos(p.climate.a))+(random()<.5?-1:1)*(.19+.46*random())
   sheet={angle,start:runtime.t,delay:.27+.26*random(),power:.74+.22*random()}
   nextBolt=runtime.t+17+random()*18;runtime.thunder=runtime.t+2.3+random()*2.5
  }
  if(sheet){
   const age=runtime.t-sheet.start,after=age-sheet.delay
   if(age<0||age>2.4||p.climate.blod<.15)sheet=null
   else{
    p.climate.sheetAngle=sheet.angle
    const leader=.21*ease(0,.13,age)*(1-ease(.13,.41,age))
    const stroke=ease(0,.04,after)*Math.exp(-max(0,after)*6.8)
    const glow=.22*ease(.09,.34,after)*(1-ease(.34,1.78,after))
    runtime.lightning=max(runtime.lightning,sheet.power*(leader+stroke+glow))
   }
  }
  if(p.climate.storm>.38&&runtime.t>nextBolt){runtime.lightning=1.26;nextBolt=runtime.t+15+random()*19;distantThunder=random()<.54;runtime.thunder=runtime.t+(distantThunder?2.4+random()*2:.35+random()*.55)}
  if(runtime.thunder&&runtime.t>=runtime.thunder){runtime.thunder=0;sound.thunder(p.climate.blod>.18||distantThunder)}
  p.hit=max(0,p.hit-dt);p.hurt=max(0,p.hurt-dt)
  settle(p,dt)
  if(p.wardCycle||p.wardLoad)cycle(p,dt,sound,reload)
  p.shake*=Math.exp(-dt*13);p.kick=max(0,p.kick-dt*8.4);p.delay=max(0,p.delay-dt)
  if(p.reload){
   const before=1-p.reload/p.reloadTime
   p.reload=max(0,p.reload-dt)
   const active=p.gear[p.gun]
   const profile=cuesFor(base(active))
   if(base(active)==='wardbore')advanceLoad(p,active,spec(p,active),sound)
   else if(base(active)==='val')sound.talonReload?.(before,1-p.reload/p.reloadTime,p.reloadTime,!p.mag[active])
   else if(base(active)==='pm')sound.kbpReload?.(before,1-p.reload/p.reloadTime,p.reloadTime,!p.mag[active])
   else if(profile)sound.handling?.(profile,before,1-p.reload/p.reloadTime,!p.mag[active],p[spec(p,active).ammo])
   if(!p.reload&&base(active)!=='wardbore'){
    const id=p.gear[p.gun],g=spec(p,id)
    if(g){const n=min(g.cap-p.mag[id],p[g.ammo]);p.mag[id]+=n;p[g.ammo]-=n}
   }
  }
  land.freight.update(p,dt,gateActors,sound)
  gates.update(p,dt,gateActors)
  entries?.update(p,dt,gateActors)
  land.hunt?.door.update(p,dt,gateActors,sound)
  stories.doors.update(p,dt,gateActors)
  const oldX=p.x,oldZ=p.z
  move(dt,p.skin?still:input)
  if(runtime.iso?.active)runtime.iso.sight.track(p)
  p.concealed=stories.doors.concealed(p)
  if(runtime.steppedIn)return
  indexBodies(p)
  camera();front(dt);gaze(p,dt)
  if(p.hp<=0){fall();return}
  const danger=unstable.danger(p,p.elapsed)
  if(danger&&!p.hurt){
   const before=p.hp
   p.hurt=.86;p.shake=.06;p.hp=max(0,p.hp-Math.round(danger.damage*(1-.01*p.skills.science)*(1-.01*p.ward)));sound.hurt(p,before-p.hp,'exposure')
   sound.cue('wunderHit:'+danger.kind,.24,.96+.06*danger.pitch)
   if(danger.impulse)p.vy=danger.impulse
   if(!p.hp){fall();return}
  }
  // Wait for free hands. Never cut off a shot, reload or sight picture.
  if(p.flickPending)beginFlick(p,input)
  // A held use button must not fire the rifle when the last provision runs out.
  if(!input.fire||input.tap)p.releaseUse=false
  if(input.fire&&(p.tool||p.consume))p.releaseUse=true
  const occupied=p.tool||p.consume||p.releaseUse
  actions.update(p,input,dt);optics(p,dt)
  cover.update(dt,p,input)
  inertia.advance(dt,cover.kg)
  const held=p.gear[p.gun],bow=base(held)==='bow'
  if(!bow||occupied||p.skin||p.blade||p.reload||p.sprint>.5)p.bowDraw=0
  const sword=p.gun==='knife'&&held==='zweihander'
  swordInput(input,dt,sword&&!occupied&&!p.skin)
  if(p.skin)skin(dt)
  else if(!occupied&&p.gun==='knife'&&!sword){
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
  }else if(!bow&&!sword&&!occupied&&(input.tap||(input.fire&&guns[p.gear[p.gun]]?.auto&&stkMode(p,p.gear[p.gun])==='AUTO')))fire()
  input.tap=input.heavy=false
  const follow=!occupied&&!p.skin&&p.gun==='knife'&&p.gear.knife&&!p.delay&&!p.blade?.nextWeapon&&
    (p.queuedCut?!p.queuedCut.heavy:input.fire)
  advanceKnife(dt,follow);rounds.update(dt)
  metrics?.phase?.('movement and weapons')
  localWatch(p,runtime.t,dt,enemies,wild.list)
  for(const m of enemies)if(!m.incursion)seekHuman(m,p)
  for(const m of wild.list)seekHuman(m,p)
  if(!p.hp){fall();return}
  defense.invasion(p)
  const encounterCamera=runtime.iso?.active?runtime.iso.camera:null
  encounterView(p,encounterCamera)
  updateMonsters(dt)
  if(!p.hp)return
  exposure(dt,p.x-oldX,p.z-oldZ)
  if(p.hp>0)survive(p,dt,ui,sound)
  metrics?.phase?.('monsters and survival')
  if(p.hp>0)hostiles.update(p,dt,runtime.t,enemies,world.drop)
  if(p.hp>0){wild.update(p,dt,runtime.t,enemies,hostiles);deer.update(p,dt,runtime.t);smallGame.update(p,dt,runtime.t)}
  metrics?.phase?.('combat AI')
  if(p.hp>0)life.update(p,dt,runtime.t,enemies)
  drawEncounterHud(p,p.hp>0?encounterCamera:null,targets)
  metrics?.phase?.('patrols and world')
  if(p.hp>0)defense.guns(p,runtime.t,dt)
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
  const p=runtime.p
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
 const {camera,syncView}=createCamera({
  runtime,cfg,cam,view,cinema,stories,phys
 })
 const {render}=createRender({
  runtime,cfg,sound,ui,metrics,renderer,soft,print,lab,scene,cam,view,
  hands,eye,weapon,tools,beads,inertia,kitAsh,resize,land,home,bar,emil,
  holdBeer,stories,stands,entries,phys,cover,patrol,unstable,hostiles,
  wild,extras,updateHabitat,world,life,rider,observeField,signs,visitors,
  scouts,targets,packed,contact,displayPatrols,prepareWorld,readings,
  emitter,laser,outgoing,camera,syncView,resonance:()=>resonance(),
  pitFrame:dt=>pitFrame(dt)
 })
 // The Messel cordon has its own geometry and movement. While outside,
 // freeze the expedition (including emission and enemy clocks).
 runtime.pitClock=0
 runtime.steppedIn=false
 const {preparePit,resonance,cross,walkGate,cashTapes,pitFrame}=createTravel({
  runtime,sound,ui,progress,metrics,turns,renderer,soft,print,cam,eye,
  inertia,land,obel,emil,stories,gates,entries,phys,dynamics,hostiles,
  deer,smallGame,wild,extras,updateHabitat,life,rider,signs,crossers,actions,registry,
  indexBodies,readings,populate,outgoing,rounds,camera,render
 })
 function update(dt,input){
  const p=runtime.p
  // Consume exactly once, before movement, weapon traces and every substep.
  const yaw=p.yaw,pitch=p.pitch
  if(runtime.iso?.enabled)runtime.iso.step(p,simulationDelta(dt),input)
  if(runtime.iso?.active){turns.reset();runtime.free.reset()}
  else{
   turns.apply(p,cfg.sense*.000053*lookScale(p))
   inertia.look(p.yaw-yaw,p.pitch-pitch,simulationDelta(dt))
   runtime.free.step(p,input,cfg,simulationDelta(dt),yaw,pitch)
  }
  if(metrics){
   metrics.begin(renderer.info)
   try{advance(dt,input)}finally{metrics.end(renderer.info)}
  }else advance(dt,input)
  if(trace)trace.end(p,cam,canLook(p))
 }
 function advance(dt,input){
  scene.userData.retina=runtime.p
  const p=runtime.p
  if(!ui.benchmark?.running&&budget.sample(dt,canvas.width*canvas.height))resize()
  dt=simulationDelta(dt)
  if(p.scene?.gate){
   input.tap=input.heavy=input.jump=false
   walkGate(dt)
   return
  }
  if(runtime.gateClear)runtime.gateClear=max(0,runtime.gateClear-dt/clearTime)
  if(p.opening&&cinema.editing()){runtime.t=p.introTime=cinema.cursor();render(0);return}
  if(p.inMessel){
   cover.reset()
   p.pitTime=runtime.pitClock+=dt;p.focus=null
   if(ride(p,runtime.pitClock)){
    input.jump=input.tap=input.heavy=false
    render(dt);return
   }
   if(p.swap){
    p.swap.age+=dt
    if(p.swap.age>=swapDuration)ui.slotted()
    render(dt);return
   }
   const n=stepCount(dt)
   for(let i=0;i<n&&!runtime.steppedIn;i++)move(dt/n,input)
   if(runtime.steppedIn&&cross())return
   input.tap=input.heavy=false
   render(dt);return
  }
  if(p.hp<=0)fall()
  if(p.fall){
   const f=p.fall
   if(f.done)return
   runtime.t+=dt;f.age+=dt;runtime.lightning=max(0,runtime.lightning-dt*4.3)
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
  for(let i=0;i<n&&p.hp>0&&!runtime.steppedIn;i++)tick(dt/n,input)
  if(runtime.steppedIn&&cross())return
  if(p.hp<=0)fall()
  dynamics?.update(dt,p)
  jobs?.plan(p.life,p.alert>.48||p.hurt>.18||dt>.025)
  render(dt)
 }
 function rest(h,campName){
  const p=runtime.p
  const before=p.elapsed
  const tent=stories.doors.inside(p)
  const f=campName?{what:'market',obj:{name:campName}}:p.focus?.tent?p.focus:world.focus(p)
  if(f?.tent&&(f.tent!==tent||tent.amount!==1||!tent.goal||unsafeRest(p,tent.site)))return false
  const site=tent?.site??campName?.site
  if(site&&unsafeRest(p,site))return false
  let wake
  const watch=site?until=>(wake=sleepWatch(p,site,until)):undefined
  if(!['bed','market'].includes(f?.what)||!sleepFor(p,h,watch))return false
  inertia.reset()
  p.emission=null
  if(p.elapsed-before>8)p.skyBurn=p.skyDose=0
  h=Math.round((p.elapsed-before)/hourSeconds)
  actions.clear(p);runtime.t+=p.elapsed-before;nextBolt=runtime.t+23;runtime.thunder=runtime.lightning=0
  phys.crowd.begin()
  enemies.forEach(dismiss);world.travel(p);life.reset(p);hostiles.reset(p);wild.reset(p);deer.reset(p);smallGame.reset(p);signs.reset();rider.reset();stories.reset();rounds.clear();outgoing.clear();dynamics?.reset();populate();runtime.refresh=runtime.t+.35
  indexBodies(p)
  visitors.update(p,view,runtime.t)
  p.reload=0;p.blade=null;p.queuedCut=null;p.ads=p.walk=p.gait=p.sprint=p.kick=p.shake=0
  p.lean=0;p.hurt=0;zero(p)
  if(wake){
   const label=wake.line?'Tin wire':'Camp under attack'
   p.restNotice=[formatClock(p.climate.clock)+'  /  '+label,p.restNotice].filter(Boolean).join(' · ')
   // The menu will restore the play mix before sounding the wire.
   if(wake.line)runtime.wakeAlarm=()=>{
    const actor=life.list.find(m=>m.active&&m.s===wake.s&&m.index===wake.i)
    if(actor)wake.line.contacts.set(actor,{held:true,last:p.elapsed})
    ringWire(site,wake.line,wake,p.elapsed,sound,true)
   }
   return true
  }
  sound.cue('cloth',.31)
  ui.scene?.(formatClock(p.climate.clock)+'   /   '+p.climate.date,'After '+h+(h===1?' hour':' hours'),p.climate.weather+'   ·   '+(f.tent?.room.name||campName?.name||(f.what==='bed'?'Draugr lodging':f.obj.name)),null,true)
  return true
 }
 function work(a,job){const ok=task(runtime.p,a,job,land,ui,sound);populate();return ok}
 function deliver(place){const ok=extras.courier(runtime.p,place);if(ok)populate();return !!ok}
 function loot(){const ok=world.loot(runtime.p);populate();return ok}
 function mark(id){runtime.p.chosen=id;guide()}
 function save(){return snapshot(runtime.p,land,runtime.t)}
 ui.benchmark?.attach(scene,canvas)
 function wakeAlarm(){
  const ring=runtime.wakeAlarm
  runtime.wakeAlarm=null
  ring?.()
 }
 return {setViewMode,get iso(){return runtime.iso},muleSight:(dt,playing)=>extras.tutorial.observe(runtime.p,dt,view,playing),wakeAlarm,camp:(id,cmd)=>campAction(runtime.p,id,cmd,rest),lab,ready,refuge,swapCaption,cashTapes,registry,reset,update,select,holster,equipPacked,casualties:land.casualties,dial:(aim,delta)=>turnDial(runtime.p,aim,delta),tool:name=>actions.tool(runtime.p,name),consume:id=>actions.consume(runtime.p,id),refill:()=>actions.refill(runtime.p),heal,skip,reload,look,mouseLook,pointerEvidence,clearLook:turns.reset,contract,save,rest,work,deliver,loot,inspect,takeLoot,deposit:id=>extras.deposit(runtime.p,id),mark,tablet,holdupNotice,fieldNotes:stories.notes,landmarks:land.landmarks,ruins:land.ruins,fields:land.fields,rooms:land.rooms,walls:land.walls}
}
