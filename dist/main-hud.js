import {feedReadout} from './camera-feed.js'
import {minuteSeconds} from './world-clock.js'
import {hornAlert} from './horn-alert.js'
import {slotActions} from './hotkeys.js'
import {hint} from './key-hints.js'
import {crossingHint,crossingNotice} from './briefing.js'
import {gapToStone} from './monument.js'
import {formatClock,formatTemperature} from './display-units.js'
import {forecastDial} from './weather-dial.js'
import {observe} from './contacts.js'
import {portraitName} from './lineage.js'
import {spec} from './rig.js'
import {canteenLevel} from './gear.js'
import {consumable,provisions} from './hotbar.js'
import {fieldVitals} from './field-vitals.js'
import {xpNext,itemIcon} from './gear.js'
import {items} from './gear.js'
import {icon} from './icons.js'
import {overheadBearing} from './bearings.js'

export function createHud({
  app,$,cfg,belt,drawBar,beltState,drawTape,keys,coarse,input,talk,showBodies,
  notify,swapScene,fine
}){
 const impacts=[]
 const drawVitals=fieldVitals($('fieldVitals'),portraitName,xpNext)
 const slotHeld=action=>keys.has(action)
 function equipmentHUD(p){
  const now=performance.now(),z=p.opticZoom||0
  const visibility=beltState(p,now,slotActions.some(slotHeld),coarse.matches||!fine.matches,app.pickedAt,input.aim)
  if(belt.dataset.visibility!==visibility)belt.dataset.visibility=visibility
  drawBar(p,cfg.hotkeys)
  drawVitals(p)
  const tip=$('glassHint'),glass=p.tool==='binoculars'
  $('prompt').classList.toggle('besideGlass',glass)
  if(!glass)p.glassDrawn=null
  else p.glassDrawn??=p.elapsed
  const since=glass?Math.min(p.elapsed-p.glassDrawn,p.elapsed-(p.ringTime??-10)+2.15):8
  tip.hidden=!glass||z>.1||since>3.35
  if(!tip.hidden){
   tip.style.opacity=Math.min(1,(3.35-since)*1.8)
   talk('glassHint',p.wantedPower+'×   '+(coarse.matches?'Aim to look':'RMB to look   ·   Wheel to zoom'))
  }
  const lens=$('optic9')
  lens.hidden=z<.56
  if(!lens.hidden){
   lens.style.opacity=Math.min(1,(z-.56)*5.2)
   lens.style.setProperty('--close',Math.max(0,Math.min(1,(z-.565)/.18,(.985-z)/.15)))
   talk('binPower',(p.wantedPower||6)+'×')
   talk('direction9',String(Math.round((-p.yaw*180/Math.PI%360+360)%360)%360).padStart(3,'0')+'°')
  }
  const wheel=$('scopeInfo')
  wheel.hidden=!(p.dial&&!p.tool&&p.ads>.8&&!p.reload)
  if(!wheel.hidden){
   talk('sightValue',p.wantedPower+'×')
   const scale=p.dial
   wheel.style.setProperty('--power',100*(p.wantedPower-scale[1])/(scale.at(-1)-scale[1])+'%')
   wheel.classList.toggle('set',p.elapsed-p.ringTime<.55)
  }
  $('ammo').hidden=!!(p.tool||p.consume)
  if(p.shotFrom){
   const {x,z,damage}=p.shotFrom;p.shotFrom=null
   const bearing=Math.atan2(x-p.x,p.z-z)
   let arc=impacts.find(a=>Math.cos(bearing-a.bearing)>.94)
   if(!arc){
    if(impacts.length===5)impacts.shift().node.remove()
    arc={node:document.createElement('i')};impacts.push(arc);$('arcs9').appendChild(arc.node)
   }
   Object.assign(arc,{bearing,at:now,weight:Math.min(1,.8+damage/90)})
  }
  for(let i=impacts.length-1;i>=0;i--){
   const a=impacts[i],life=1-(now-a.at)/1220
   if(life<=0){a.node.remove();impacts.splice(i,1);continue}
   a.node.style.transform='rotate('+(a.bearing+(app.game?.iso?.active?app.game.iso.bearing:p.yaw))+'rad) scale('+(1+Math.pow(life,8)*.18)+')'
   a.node.style.opacity=Math.min(1,life*1.7)*a.weight
  }
 }
 function toolHint(p){
  if(p.tool==='water'){
   if(!p.water)return p.focus?.what==='refill'?'':'Empty canteen · Find water to refill'
   return '<kbd>'+(coarse.matches?'Attack':'LMB')+'</kbd> Drink · '+canteenLevel(p)
  }
  if(consumable(p.tool))return '<kbd>'+(coarse.matches?'Attack':'LMB')+'</kbd> '+provisions[p.tool]+' · '+items[p.tool][0]
  if(p.tool==='binoculars')return ''
  const note=p.disturbed?.until>p.elapsed?p.disturbed.text:p.echoReadout||'Sweeping'
  return note+' &nbsp; / &nbsp; <kbd>LMB</kbd> Toss bolt &nbsp; <kbd>'+hint('KeyY')+'</kbd> Stow'
 }
 let lastAimLeft,lastEast,lastNorth
 // The atlas uses metres relative to the Tor. Its positive Z axis points south.
 function coordinates(p){
  const east=Math.round(p.x),north=-Math.round(p.z)
  if(east===lastEast&&north===lastNorth)return
  lastEast=east;lastNorth=north
  const digits=n=>String(Math.abs(n)).padStart(4,'0')
  talk('coordinates',(east<0?'W':'E')+digits(east)+'  '+(north<0?'S':'N')+digits(north))
 }
 app.pickedAt=-Infinity
 let lastClock
 let lastDegrees
 let lastUnit
 const drawFeed=feedReadout($('cameraFeedLine'))
 let lastFormat
 let lastHoldup
 function reportHoldup(msg){
  if(lastHoldup===msg)return
  lastHoldup=msg;notify(msg.text)
 }
 function draw(p,lightning,left,field,top=50){
  drawFeed(p,cfg)
  if(p.opening){$('pulseText').hidden=$('pulse').hidden=true;return}
  if(p.swap){swapScene();return}
  if(p.scene)return
  if(top!==50||$('aim').style.top)$('aim').style.top=$('hit').style.top=top===50?'':top+'%'
  if(left!==lastAimLeft){
   $('aim').style.left=$('hit').style.left=left+'%'
   lastAimLeft=left
  }
  drawTape(p)
  if(p.climate.clock!==lastClock||cfg.clockFormat!==lastFormat){
   lastClock=p.climate.clock;lastFormat=cfg.clockFormat
   talk('logClock',formatClock(lastClock))
  }
  talk('locationName',field.place)
  if(field.celsius!==lastDegrees||cfg.temperatureUnit!==lastUnit){
   lastDegrees=field.celsius;lastUnit=cfg.temperatureUnit
   talk('airTemperature',formatTemperature(lastDegrees))
  }
  const note=crossingHint(p),stoneHint=$('stoneHint')
  if(note!==stoneHint.dataset.note){
   stoneHint.dataset.note=note;stoneHint.hidden=!note;stoneHint.innerHTML=crossingNotice(note,p)
  }
  $('hud').classList.toggle('earth',!!p.inMessel)
  forecastDial(p.climate,p.inMessel)
  if(p.inMessel){
   talk('target','')
   talk('range',p.focus?.what==='reader'?'Marta Dietz   ·   Altland clerk':p.intakeFocus||(p.byLift?'Rim lift   ·   Board at west gate':p.focus?.what==='samples'?'Mimir’s fossil collection':p.focus?'Walk in to enter Daudheim':(p.firstTape===1||p.recorder?.total)?'Field Cam Intake   ·   East trailer':'Obelisk   ·   '+Math.ceil(gapToStone(p.x,p.z))+' m'))
   $('aim').style.opacity=.55
   $('chatMerc').hidden=!p.focus||!coarse.matches
   if(coarse.matches&&p.focus)talk('chatMerc',p.focus.text)
   const label=p.focus&&!coarse.matches?'<kbd>'+hint('KeyF')+'</kbd> '+p.focus.text:''
   $('prompt').classList.remove('besideGlass')
   if(app.prevPrompt!==label){$('prompt').innerHTML=label;app.prevPrompt=label}
   return
  }
  observe(p,$('recognition'))
  $('pulseText').hidden=$('pulse').hidden=!p.emission
  if(p.emission){
   const pulse=$('pulse'),a=p.emission
   const alert=$('pulseText'),key=Math.ceil(a.left)+'/'+a.sheltered
   if(alert.dataset.reading!==key){
    const {title,action,clock,active}=hornAlert(a)
    alert.dataset.reading=key
    alert.dataset.phase=active?'active':'warning'
    talk('hornTitle',title)
    talk('hornAction',action)
    talk('hornClock',clock)
   }
   pulse.style.setProperty('--storm',a.left>16?.03:((a.sheltered?.14:.33)*(.76+.24*Math.sin(p.elapsed*2.6))).toFixed(2))
  }
  $('boss').hidden=!p.boss
  if(p.boss){
   $('boss').firstChild.textContent=p.boss.name+'  ·  '+Math.ceil(p.boss.hp)
   $('boss').querySelector('i').style.transform='scaleX('+p.boss.hp/p.boss.maxHP+')'
  }
  $('hearth').hidden=!p.nearHeat&&!p.skin
  if(p.skin||p.nearHeat){
   const comfort=p.thermal?.value<0?'Warming up':p.thermal?.wet>0?'Drying off':'Full health'
   talk('hearth',p.skin?'Harvesting   /   '+p.skin.f.obj.name:p.warm?'Warming up   ·   Healing':
    p.hp>=p.maxHP?comfort:p.stance>.5?'Stay still to heal':hint('KeyC')+'   /   Crouch here to heal')
  }
  $('awareness').hidden=!(p.alert>.04||p.stance>.4)
  $('detection').style.transform='scaleX('+Math.min(p.alert,1)+')'
  talk('alertText',p.alert>=.95?'Detected':p.alert>.07?'Suspicious':'Concealed')
  const mule=p.cacheState?.air,urgent=mule&&mule.until>p.elapsed&&(!p.cacheState.muleRead||p.chosen==='air'||Math.hypot(mule.x-p.x,mule.z-p.z)<70)
  const bulletin=urgent?mule:p.event?.until>p.elapsed?p.event:null
  const holdup=app.game.holdupNotice?.(p,reportHoldup)
  $('noticeEvent').hidden=!bulletin&&!p.points&&!holdup
  if(bulletin||p.points||holdup){
   const news=bulletin?hint('KeyM')+'  /  '+bulletin.name+'  ·  '+Math.ceil((bulletin.until-p.elapsed)/minuteSeconds)+' min':''
   const points=p.points?hint('KeyM')+'  /  '+p.points+(p.points===1?' skill point':' skill points'):''
   talk('noticeEvent',[holdup,news,points].filter(Boolean).join('\n'))
  }
  const overhead=!!app.game?.iso?.active
  const yaw=(-(overhead?app.game.iso.bearing:p.yaw)*180/Math.PI%360+360)%360
  $('isoCompass').hidden=!overhead
  if(overhead){
   const compass=overheadBearing(app.game.iso.bearing,p.yaw,p,p.nav?p.guide:null)
   const rose=$('isoCompass')
   rose.style.setProperty('--heading',compass.heading+'deg')
   rose.style.setProperty('--facing',compass.facing+'deg')
   $('isoCompassDestination').hidden=compass.waypoint===null
   if(compass.waypoint!==null)rose.style.setProperty('--destination',compass.waypoint+'deg')
   talk('isoCompassReadout',compass.label)
   talk('isoCompassRotateHelp',hint('MouseMiddle')+' · Orbit view')
  }
  showBodies(p,app.game.casualties,yaw)
  $('cardinals').style.transform='translateX('+(-yaw*3.1/15)+'em)'
  talk('meds',p.kit)
  talk('status',[p.lit?'Light on':'',p.afloat>.55?'Swimming':p.stance>.5?'Crouched':''].filter(Boolean).join('  ·  '))
  equipmentHUD(p)
  const shoulder=overhead&&(app.game.iso.camera?.userData?.shoulderWeight||0)>.035
  const shoulderCursor=shoulder&&app.game.iso.shoulderCursor&&!p.consume&&!p.tool
  const fantasyCursor=overhead&&(!shoulder||shoulderCursor)&&!p.consume&&!p.tool&&(p.gear[p.gun]==='bow'||p.gear[p.gun]==='zweihander')
  const capturedCursor=overhead&&app.locked&&!app.game.iso.orbiting
  $('aim').classList.toggle('iso-captured',capturedCursor)
  $('aim').classList.toggle('iso-fantasy',fantasyCursor)
  $('aim').classList.toggle('iso-shoulder',shoulderCursor)
  $('aim').style.opacity=(shoulderCursor||capturedCursor)?.92:fantasyCursor?.86:p.consume||p.tool&&p.tool!=='echo'?0:p.tool==='echo'?.58:p.gun?Math.max(0,1-p.ads*2):0
  $('hit').style.opacity=p.hit*7;$('hit').style.color=p.red?'#ff6139':p.plated?'#ffc149':'white'
  $('wound').style.opacity=p.hurt+(p.hp<31?.34:0)
  $('flash').style.opacity=lightning*.078
  const blade=p.gun==='knife',id=p.gear[p.gun],gun=spec(p,id),mag=p.mag[id],reserve=p[gun?.ammo]
  const state=p.tool+':'+(p.mounts[id]?Object.values(p.mounts[id]).join('|'):'')+':'+id+':'+mag+'/'+reserve+!!p.reload+gun?.label
  if(state!==app.prevAmmo){
   app.prevAmmo=state
   $('adsBtn').textContent=p.tool?'Aim':blade?(id==='zweihander'?'Block':'Stab'):'Aim'
   const readout=$('ammo')
   if(blade&&id==='zweihander'){
    readout.innerHTML=icon(id)+'<strong>Zweihänder</strong><div class="bladeKey">'+(coarse.matches?'Attack':'LMB')+' · TAP CUT / HOLD THRUST</div><small>'+(coarse.matches?'Block':'RMB')+' · HOLD TO BLOCK</small>'
   }else if(blade){
    readout.innerHTML=icon('knife')+'<strong>FM-500</strong><div class="bladeKey">'+(coarse.matches?'Attack':'LMB')+' / LIGHT</div><small>'+(coarse.matches?'Stab / REVERSE GRIP':'RMB / DOWNSTAB')+'</small>'
   }else if(gun){
    const bow=gun.ammo==='arrows'
    const status=p.reload?(bow?'NOCKING':'RELOADING'):bow?'HOLD FIRE · RELEASE':gun.label
    const low=mag<=(bow?0:3)
    const fill=Math.min(100,Math.max(0,mag/gun.cap*100))
    readout.innerHTML=itemIcon(id,p.mounts[id])+'<strong>'+items[id][0]+'</strong>'+
     '<div class="roundCount'+(low?' low':'')+'"><b>'+String(mag).padStart(2,'0')+'</b> / '+String(reserve).padStart(2,'0')+'</div>'+
     '<small'+(p.reload?' class="loading"':'')+'>'+status+'</small>'+
     '<i aria-hidden="true" class="magLevel" style="--fill:'+fill+'%"></i>'
   }else readout.innerHTML='<strong>Unarmed</strong>'
  }
  const {guide,nav}=p
  const range=nav?Math.round(Math.hypot(guide.x-p.x,guide.z-p.z)):0,bearing=nav?Math.atan2(guide.x-p.x,p.z-guide.z)*180/Math.PI:0
  const diff=(bearing-yaw+540)%360-180
  $('track').style.left='clamp(14%,calc(50% + '+(diff*3.1/15)+'em),86%)'
  $('track').hidden=!nav
  coordinates(p)
  talk('waypointDistance',nav?range+' m':'')
  talk('target',nav?nav.name:'')
  talk('range',nav?(nav.kind||'Destination')+'   /   '+range+' m   '+['N','NE','E','SE','S','SW','W','NW'][Math.round((bearing+360)/45)%8]:'')
  $('hazardEntry').hidden=!p.hazard
  if(p.hazard)talk('hazardEntry',p.hazard.name+'   /   Move clear')
  $('chatMerc').hidden=!p.focus||!coarse.matches
  if(coarse.matches&&p.focus)talk('chatMerc',p.focus.text)
  const label=p.skin||p.consume||p.opticZoom>.7||(app.game?.iso?.active?app.game.iso.aim:p.ads>.72)?'':p.focus&&!coarse.matches?'<kbd>'+hint('KeyF')+'</kbd> '+p.focus.text:p.tool?toolHint(p):blade?'':!p.gun?'<kbd>'+hint('Tab')+'</kbd> Equip a weapon':mag===0&&!p.reload?(reserve?'<kbd>'+hint('KeyR')+'</kbd> Reload':'Out of ammo'):''
  if(app.prevPrompt!==label){$('prompt').innerHTML=label;app.prevPrompt=label}
 }
 return {drawVitals,draw}
}
