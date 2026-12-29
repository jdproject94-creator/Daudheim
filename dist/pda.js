import {formatClock} from './display-units.js'
import {hint as keyHint} from './key-hints.js'
import {broadcast,tune} from './wire-view.js'
import {publicReports,confidence} from './field-intel.js'
import {crossings,owner,factionName} from './field-command.js'
import {friendly} from './allegiances.js'
import {routeCard} from './dispatches.js'
import {status} from './registry.js'
import {mapRelief} from './terrain.js'
import {inTor,broker,LIMIT,GRID,places} from './sector.js'
import {bridgeAt} from './hydrology.js'
import {localityAt} from './biomes.js'
import {landscape,locality,destinations,waymarks,isCharted,chartRoads,chartNames} from './atlas.js'
const {sin,cos,PI,abs,hypot,min,max,round}=Math
import {conversation,response} from './contacts.js'
import {skillView,journal} from './exchange.js'
import {orum,cullOffers} from './orders.js'
import {fieldGuide} from './bulletin.js'
import {bounties} from './bounties.js'
import {board,wireBoard} from './contract-board.js'
const tabs={map:'Map',journal:'Journal',contracts:'Contracts',factions:'Factions',wallet:'Wallet',skills:'Skills',radio:'Radio'}
const symbols={
 contracts:'M5 3h14v18H5zM9 7h6M12 10a3 3 0 1 0 .01 6A3 3 0 0 0 12 10M12 8v3m0 4v3m-5-5h3m4 0h3',
 factions:'M4 3v18M4 4l8-1 8 3-2 4 2 4-8-3-8 1M9 8l2-2 2 2-2 2z',
 journal:'M5 3h15v18H5zM8 3v18M11 8h6M11 12h6M11 16h3',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
 wallet:'M21 8V6H5a2 2 0 0 1 0-4h13v4M3 4v15q0 2 2 2h16v-5m1-6h-6a3 3 0 0 0 0 6h6zM16 13h1',
 skills:'M10 3h4v4h-4zM3 17h4v4H3zm14 0h4v4h-4zM12 7v5H5v5m14 0v-5h-7',
 radio:'M12 21V9m-2 0a2 2 0 1 1 4 0 2 2 0 1 1-4 0M8 4a6 6 0 0 0 0 10M16 4a6 6 0 0 1 0 10M5 1a10 10 0 0 0 0 16M19 1a10 10 0 0 1 0 16'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>'
export function contracts(p){
 const j=p.job,done=j&&j.done===j.count
 const line=done?'You finished the hunt. I’ve got your pay right here.':j?'Check your map for the nearest hunting ground. You can take them down anywhere.':p.climate?.light<.34?'Going out after dark? Switch off your light if you want to get close. Which job do you want?':'I pay for Corpse Hounds, boars and Hollows. Pick one hunt and come back when you’re done.'
 let options=response('data-hall="supply"','What’s cooking?','Meals')+response('data-hall="guns"','Show me the bow and arrows.','Hunting gear')+response('data-hall="sell"','I’ve got something for the kitchen.','Sell game','Clean cuts pay full price. Firearm damage reduces the value.')
 if(j){
  options+=response(done?'data-task="collect"':'disabled',done?'I’m here for my pay.':j.name+'  ·  '+j.done+' / '+j.count,done?'Collect '+orum(j.pay):'Active',done?j.name:j.desc,done)
  if(!done)options+=response('data-task="cancel"','I need to call off the hunt.','Abandon')
 }else for(const o of cullOffers(p))options+=response('data-task="'+o.type+'"','I’ll take the '+({dog:'Corpse Hound',boar:'boar',hollow:'Hollow'})[o.type]+' job.','Accept · '+orum(o.pay),o.desc)
 return conversation(p,{name:'Metzger',faction:'Draugr',role:'Hunts & provisions'},'The Tor',line,options,'What keeps the Wunders out?','Mimir’s Ward is on the west shoulder of the south road. It keeps Wunders from forming inside The Tor. The fence and the sentries keep the animals out.')
}
export function terminal(overlay,id,p,game){
 let view=''
 const room=game.rooms.find(r=>abs(p.x-r.x)<=r.w/2&&abs(p.z-r.z)<=r.d/2)
 const {climate}=p
 const open=bounties(p)
 const area=locality(p),routes=id==='map'?destinations(p):null
 if(id==='map')view='<div class="chart"><canvas id="survey" aria-label="Daudheim field chart. Select a marker to set a waypoint."></canvas>'+
  '<div class="north">N<i></i></div><div id="scale"></div>'+
  '<button id="wideChart" aria-pressed="false">World map</button>'+
  '<div class="zoom"><button aria-label="Zoom in" data-step="1">+</button><button id="centerOn" aria-label="Center on player">◎</button><button aria-label="Zoom out" data-step="-1">−</button></div></div>'+
  '<aside class="telemetry"><small>Daudheim · '+climate.phase+'</small><h3>'+area+'</h3><p>'+climate.weather+'</p><div class="meter"><i style="width:'+100*p.seen.size/(GRID*GRID)+'%"></i></div><span>'+(100*p.seen.size/(GRID*GRID)).toFixed(1)+'% surveyed</span>'+
  routeCard(p,game)+
  '<select id="destination" aria-label="Choose a destination"><option value="">Route to…</option>'+routes.opts+'</select>'+
  '<div class="intel"><small></small><b></b><span></span><p id="routeNote"></p><button id="locate">Locate target</button></div>'+
  '<div class="legend"><p><i class="obelisk-key"></i>Messel Obelisk</p><p><i>◆</i>Contractor</p><p><i class="rune-key"></i>Norse landmark</p><p><i>✚</i>Trade & rest</p><p><i>×</i>Hostile post</p><p><i>◇</i>Recorder</p><p><i>△</i>Wunders</p><p><i>╫</i>Timber bridge</p><p><i>⚑</i>Road control</p></div><p class="pinHint">Select a spot to mark a waypoint</p></aside>'
 const record=(label,meta,value)=>'<div class="entry"><i>✓</i><div>'+label+'<small>'+meta+'</small></div><em>'+(value>0?'+':value<0?'−':'')+orum(abs(value))+'</em></div>'
 if(id==='wallet')view='<div class="ledger"><div class="balance"><small>Orum &nbsp; / &nbsp; Balance</small><strong>'+orum(p.credits)+'</strong><span>'+status(p).toUpperCase()+' · '+(climate.daysInside||0)+' days inside</span></div>'+
  '<div class="receipts">'+p.ledger.map(e=>record(e.title,e.date+' &nbsp; / &nbsp; '+formatClock(e.time),e.amount)).join('')+
  (p.ledger.length?'':'<p class="tip">Payments and purchases will appear here.</p>')+'</div></div>'
 if(id==='factions')view=fieldGuide(p)
 if(id==='skills')view=skillView(p)
 if(id==='journal')view=journal(p,game)
 if(id==='contracts')view=board(p,open,game.holdupNotice?.(p))
 if(id==='radio')view=broadcast(p)
 overlay.innerHTML='<section class="terminal" aria-label="Muninn FT-12 field terminal"><header><img alt="" src="mark.svg"><b>Muninn FT-12</b><span>'+status(p)+'</span><time>'+climate.date+' &nbsp; / &nbsp; '+formatClock(climate.clock)+'</time><button data-do="back" aria-label="Close Muninn">×</button></header>'+
  '<nav>'+Object.entries(tabs).map(([k,name])=>'<button aria-pressed="'+(k===id)+'" data-tab="'+k+'">'+icon(k)+name+(k==='contracts'&&open.length?'<sup>'+open.length+'</sup>':'')+'</button>').join('')+'</nav>'+
  '<section class="screen '+id+'">'+view+'</section>'+
  '<footer><span>'+(id==='map'?(room?.name||area)+' &nbsp; / &nbsp; '+String(round((-p.yaw*180/PI%360+360)%360)%360).padStart(3,'0')+'°':'Daudheim &nbsp; / &nbsp; '+area)+'</span><button data-do="back"><kbd>'+keyHint('KeyM')+'</kbd> Close</button></footer></section>'
 if(id==='radio')tune(overlay)
 if(id==='contracts')wireBoard(overlay,p,open)
 if(id!=='map')return
 const canvas=overlay.querySelector('#survey')
 const map=canvas.parentElement
 const wide=map.querySelector('#wideChart'),dest=overlay.querySelector('#destination')
 const village=inTor(p.x,p.z)&&(!p.nav||p.guide===broker||inTor(p.guide.x,p.guide.z))
 let zoom=village?3:p.nav?hypot(p.guide.x-p.x,p.guide.z-p.z)>165?1:2:3
 let s=1,drag=null,cx=village?0:p.x,cz=village?-23:p.z,markers=[]
 if(p.chosen?.startsWith('bounty')&&p.nav===p.objectives?.[p.chosen]){
  cx=p.guide.x;cz=p.guide.z;zoom=2
 }
 const clamp=x=>max(-LIMIT,min(LIMIT,x))
 function updatePin(){
  const {nav,guide}=p,d=round(hypot(guide.x-p.x,guide.z-p.z))
  const found=routes.catalog.find(site=>site.name===nav?.name)
  let note=''
  if(found?.detail&&(!found.kind||isCharted(p,found)))note=found.detail
  else if(found?.half)note=localityAt(found.x,found.z)+' · '+2*found.half+' m timber span'
  else if(found?.kind==='myth'||found?.r)note=isCharted(p,found)?'Surveyed':'Unconfirmed sighting'
  const intel=overlay.querySelector('.intel')
  intel.querySelector('b').textContent=nav?.name||'No destination'
  intel.querySelector('small').textContent=nav?.kind||'Map'
  intel.querySelector('span').textContent=nav?(nav.pay?orum(nav.pay)+'  /  ':'')+d.toLocaleString('en-US')+' m':''
  intel.querySelector('#routeNote').textContent=note||nav?.desc||'Choose a destination or track a job in your journal.'
  intel.querySelector('#locate').textContent='Locate '+(nav?'target':'Metzger')
 }
 function setPin(site){
  const {x,z}=site.vendor||site
  p.pin={x:site.openX??x,z:site.openZ??z,name:site.phenomenon||site.name||'Waypoint'}
  game.mark('pin')
  updatePin()
 }
 const spans=[3200,1160,420,184,116,61]
 function paint(){
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1.5)
  if(!w||!h)return
  canvas.width=w*dpr;canvas.height=h*dpr
  const ctx=canvas.getContext('2d')
  s=Math.min(w,h)/spans[zoom]
  const c=ctx,W=w/s,H=h/s
  c.scale(dpr,dpr);c.translate(w/2-cx*s,h/2-cz*s);c.scale(s,s)
  function line(x,y,u,v){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  const minX=cx-W/2,maxX=cx+W/2,minZ=cz-H/2,maxZ=cz+H/2
  c.fillStyle='#091215';c.fillRect(minX,minZ,W,H)
  c.fillStyle='#142227';c.fillRect(-LIMIT,-LIMIT,LIMIT*2,LIMIT*2)
  landscape(c,s)
  c.strokeStyle='#85948f23';c.lineWidth=1/s
  for(let x=minX-H;x<maxX;x+=12/s)line(x,minZ,x+H,maxZ)
  c.save();c.beginPath();c.rect(-43,-99,86,152)
  for(const cell of p.seen){
   const x=(cell%GRID-(GRID-1)/2)*10,z=(Math.floor(cell/GRID)-(GRID-1)/2)*10
   if(x>=minX-9&&x<=maxX+9&&z>=minZ-9&&z<=maxZ+9){
    c.moveTo(x+7.8,z);c.arc(x,z,7.8,0,PI*2)
   }
  }
  c.clip()
  landscape(c,s)
  c.fillStyle='#c0d9bf24';c.fillRect(minX,minZ,W,H)
  mapRelief(c,minX,maxX,minZ,maxZ,s)
  if(zoom>=2)for(const a of game.walls){
   if(a.x<minX-3||a.x>maxX+3||a.z<minZ-3||a.z>maxZ+3)continue
   if(a.h>6&&max(a.w,a.d)<4){
    c.fillStyle='#162c2ad9';c.beginPath();c.arc(a.x,a.z,1.81+.71*sin(a.x*25),0,2*PI);c.fill()
    c.fillStyle='#4d644c';c.beginPath();c.arc(a.x-.2,a.z-.32,1.13,0,2*PI);c.fill()
   }else if(a.h<1.5&&Math.max(a.w,a.d)>1.6){
    c.fillStyle='#93a39990';c.fillRect(a.x-a.w/2,a.z-a.d/2,a.w,a.d)
   }
  }
  chartRoads(c,s)
  c.restore()
  const step=zoom>3?10:zoom>1?25:100
  c.strokeStyle='#a2dad524';c.lineWidth=1/s
  for(let i=-LIMIT;i<=LIMIT;i+=step){line(i,minZ,i,maxZ);line(minX,i,maxX,i)}
  const labels=[{start:0,end:110,y:26},{start:0,end:110,y:44},{start:w-55,end:w,y:47}]
  function reserve(x,z,size){
   const px=(x-minX)*s,py=(z-minZ)*s
   labels.push({start:px-size,end:px+size,y:py})
  }
  reserve(p.x,p.z,15)
  const activeSpot=(x,z)=>p.nav&&Math.hypot(p.guide.x-x,p.guide.z-z)*s<Math.max(18,8*s)
  function label(name,x,z,side=1,tint='#f3eddb',force=false){
   if(x<minX-7||x>maxX+7||z<minZ-7||z>maxZ+7)return
   c.save();c.translate(x,z);c.scale(1/s,1/s)
   c.font='500 '+Math.min(14,Math.max(11,w/60))+'px IM,monospace'
   const px=(x-minX)*s,space=c.measureText(name).width+17
   if(side){
    if(px+space>w)side=-1
    else if(px-space<0)side=1
   }
   const py=(z-minZ)*s,dx=!side?px-space/2:side>0?px+5:px-space
   if(!side&&(dx<0||dx+space>w)){c.restore();return}
   for(const off of [0,18,-18,36,-36]){
    const y=py+off
    if(y<7||y>h-7||labels.some(t=>dx<t.end&&dx+space>t.start&&Math.abs(t.y-y)<16)){
     if(off!==-36)continue
     if(!force||y<7||y>h-7){c.restore();return}
    }
    c.translate(0,off);labels.push({start:dx,end:dx+space,y});break
   }
   c.textAlign=!side?'center':side>0?'left':'right';c.textBaseline='middle';c.strokeStyle='#0a171b';c.lineWidth=4
   c.strokeText(name,side*7,0);c.fillStyle=tint;c.fillText(name,side*7,0);c.restore()
  }
  if(zoom>=3){
  c.strokeStyle='#82d4bc';c.lineWidth=1.75/s
  for(const i of [-1,1])for(const j of [-1,1]){
   const edge=j<0?-98:52
   line(42*i,3*j,42*i,edge);line(3*i,edge,42*i,edge)
   if(j<0)line(4*i,-32,4*i,-70)
  }
  }
  c.strokeStyle='#a19866';c.lineWidth=1/s;c.strokeRect(-LIMIT,-LIMIT,LIMIT*2,LIMIT*2)
  if(zoom>=2)for(const r of game.rooms){
   if(r.x+r.w/2<minX||r.x-r.w/2>maxX||r.z+r.d/2<minZ||r.z-r.d/2>maxZ)continue
   if(r.ruin&&!p.known.has(r)||r.survey&&!p.known.has(r.survey))continue
   if(!inTor(r.x,r.z)&&!isCharted(p,r))continue
   c.fillStyle=r.ruin?'#d8b781':room===r?'#c37036':'#798e85';c.strokeStyle=room===r?'#ffbc79':'#d5dacc'
   c.lineWidth=1.4/s
   c.fillRect(r.x-r.w/2,r.z-r.d/2,r.w,r.d);c.strokeRect(r.x-r.w/2,r.z-r.d/2,r.w,r.d)
   if(Number.isFinite(r.doorX)&&Number.isFinite(r.doorZ)){c.fillStyle='#182525';c.fillRect(r.doorX-.47,r.doorZ-.96,.94,1.92)}
   const side=Math.sign(r.x)
   if(!r.survey&&(r.ruin?zoom>=2:zoom>=4)&&!activeSpot(r.x,r.z)&&!places.some(a=>a.name===r.name)){
    const name=w<530&&!r.ruin?r.name.split(' ')[0]:r.name
    label(name,r.x+side*r.w/2,r.z,side)
   }
  }
  markers=waymarks(c,p,zoom,s,label,activeSpot)
  for(const obj of p.known)if((!obj.ruin||obj.outfit)&&obj.kind!=='myth'&&obj.x>minX-14&&obj.x<maxX+14&&obj.z>minZ-14&&obj.z<maxZ+14){
   if(zoom<2&&(obj.kind!=='settlement'||markers.some(o=>hypot(o.x-obj.x,o.z-obj.z)*s<18)))continue
   if(obj.outfit){
    c.save();c.translate(obj.x,obj.z);c.scale(1/s,1/s);c.lineWidth=1.7
    c.strokeStyle='#d8b781';c.fillStyle='#192420'
    c.beginPath();c.moveTo(-7,4);c.lineTo(0,-6);c.lineTo(7,4);c.closePath();c.fill();c.stroke()
    c.beginPath();c.moveTo(0,-4);c.lineTo(0,4);c.stroke();c.restore()
    if(!activeSpot(obj.x,obj.z))label(obj.name,obj.x+8/s,obj.z,1,'#d8b781')
    continue
   }
   if(obj.kind==='landmark'){
    const opened=p.cacheState?.recordings?.[obj.i],tint=opened?'#b6ada0':'#e3be77'
    c.save();c.translate(obj.x,obj.z);c.scale(1/s,1/s);c.rotate(Math.PI/4)
    c.fillStyle='#181914';c.strokeStyle=tint;c.lineWidth=1.45;c.fillRect(-4,-4,8,8);c.strokeRect(-4,-4,8,8)
    if(opened){c.fillStyle=tint;c.fillRect(-1.8,-1.8,3.6,3.6)}
    c.restore()
    if(!activeSpot(obj.x,obj.z)&&zoom>=3)label(obj.name,obj.x,obj.z+13/s,1,tint)
    continue
   }
   if(obj.kind){
    const camp=p.life?.bases?.[obj.id]
    const hostile=camp?!friendly(camp.owner):obj.kind==='hideout',tint=camp?.contested?'#ffc258':hostile?'#ff7960':obj.faction==='Remnant'?'#ffb56e':'#75fbd1'
    c.save();c.translate(obj.x,obj.z);c.scale(1/s,1/s)
    if(hostile)c.rotate(.7854)
    c.fillStyle='#101d20';c.beginPath();c.arc(0,0,9,0,PI*2);c.fill()
    c.fillStyle=tint;c.fillRect(-6,-1.5,12,3);c.fillRect(-1.5,-6,3,12);c.restore()
    if(!activeSpot(obj.x,obj.z)&&zoom>=(obj.kind==='settlement'?1:obj.kind==='vendor'?4:3))label(camp?'Camp '+(Number(obj.id.slice(5))+1)+' · '+factionName(camp.owner):obj.name,obj.x,obj.z+13/s,1,tint)
    continue
   }
   c.save();c.translate(obj.x,obj.z);c.scale(1/s,1/s)
   c.fillStyle='#ff775c';c.beginPath();c.moveTo(0,-9);c.lineTo(-8,6);c.lineTo(8,6);c.fill()
   c.fillStyle='#121717';c.fillRect(-1,-4,2,5);c.fillRect(-1,2,2,2);c.restore()
   if(!activeSpot(obj.x,obj.z)&&zoom>=4)label((obj.phenomenon||obj.name)+(obj.drift?' · mobile':''),obj.x+1,obj.z,1,'#ffb1a0')
  }
  if(zoom>=2&&p.life?.fronts)for(const [i,f] of Object.entries(publicReports(p.life))){
   const point=crossings[i],team=owner(p.life,f),contested=f.contested>p.life.at
   if(!point||!contested&&team==null||!isCharted(p,point))continue
   const {x,z}=point
   if(x<minX||x>maxX||z<minZ||z>maxZ||activeSpot(x,z))continue
   const tint=contested?'#f0bf75':friendly(team)?'#b9c992':'#ff9179'
   c.save();c.translate(x,z);c.scale(1/s,1/s)
   c.fillStyle='#101d20';c.fillRect(-5,-8,12,15)
   c.fillStyle=tint;c.fillRect(-3,-6,1.5,12);c.fillRect(-2,-6,7,5)
   c.restore()
   if(zoom>=3)label((contested?'Contested':factionName(team))+(confidence(f,p.life.at)<.57?' ?':''),x+7/s,z,1,tint)
  }
  for(const a of p.life?.squads||[]){
   if(!a.ally||!a.met||a.hp<=0||activeSpot(a.x,a.z)||a.x<minX||a.x>maxX||a.z<minZ||a.z>maxZ)continue
   c.save();c.translate(a.x,a.z);c.scale(1/s,1/s);c.rotate(-a.angle+Math.PI)
   c.fillStyle='#b9c992';c.strokeStyle='#1b251c';c.lineWidth=1.3
   c.beginPath();c.moveTo(0,-7);c.lineTo(6,6);c.lineTo(0,3);c.lineTo(-6,6);c.closePath();c.fill();c.stroke()
   c.restore()
   if(zoom>=3)label(a.unit+(a.team===4&&!a.origin?' · Convoy':''),a.x+7/s,a.z,1,'#d0daac')
  }
  for(const bag of p.cacheState?.stashes||[]){
   c.save();c.translate(bag.x,bag.z);c.scale(1/s,1/s)
   c.strokeStyle='#ffdf96';c.lineWidth=2;c.fillStyle='#301e10';c.fillRect(-5,-5,10,10);c.strokeRect(-5,-5,10,10);c.restore()
   if(zoom>2)label('Stash',bag.x,bag.z+11/s,1,'#ffdf96')
  }
  const q=p.guide
  if(p.nav){
   c.strokeStyle='#ffbb68';c.setLineDash([5/s,6/s]);c.lineWidth=1.7/s;line(p.x,p.z,q.x,q.z);c.setLineDash([])
   c.beginPath();c.arc(q.x,q.z,max(9,9/s),0,2*PI);c.fillStyle='#fc8c383a';c.fill();c.stroke()
   if(zoom!==0||!p.nav.name.includes('Obelisk'))label(p.nav.name,q.x+4/s,q.z+14/s,1,'#ffd398',true)
  }
  if(zoom>=3){
  c.save();c.translate(broker.x,broker.z);c.scale(1/s,1/s);c.rotate(PI/4);c.fillStyle='#ff9a4c';c.fillRect(-5,-5,10,10);c.restore()
  if(zoom>=4&&!activeSpot(broker.x,broker.z))label('Metzger',broker.x-1,broker.z+3,-1,'#ffba79')
  }
  chartNames(p,zoom,s,label,activeSpot)
  c.translate(p.x,p.z);c.rotate(-p.yaw);c.scale(1/s,1/s)
  const beam=c.createRadialGradient(0,0,5,0,0,76)
  beam.addColorStop(0,'#3df9d88f');beam.addColorStop(1,'#46e5d000')
  c.fillStyle=beam;c.beginPath();c.moveTo(0,0);c.arc(0,0,76,-2.17,-.97);c.fill()
  c.beginPath();c.moveTo(0,-14);c.lineTo(9,10);c.lineTo(0,5);c.lineTo(-9,10);c.closePath()
  c.strokeStyle='#031b23';c.lineWidth=5;c.stroke();c.fillStyle='#45f5d6';c.fill();c.lineWidth=1.55;c.strokeStyle='#dafff5';c.stroke()
  map.querySelectorAll('[data-step]').forEach(b=>b.disabled=zoom+Number(b.dataset.step)<0||zoom+Number(b.dataset.step)>5)
  const size=[200,100,50,25,10,5][zoom],bar=map.querySelector('#scale')
  bar.textContent=size+' m';bar.style.width=size*s+'px'
  wide.setAttribute('aria-pressed',String(zoom===0))
  wide.textContent=zoom===0?'Local map':'World map'
 }
 function focus(x,z,l){
  cx=clamp(x);cz=clamp(z);zoom=l
  paint()
 }
 function changeZoom(value,event){
  const next=min(5,max(0,zoom+value))
  if(next===zoom)return
  if(!next){focus(0,0,0);return}
  if(event){
   const r=canvas.getBoundingClientRect()
   const delta=(1-spans[next]/spans[zoom])/s
   cx=clamp(cx+(event.clientX-r.left-r.width/2)*delta)
   cz=clamp(cz+(event.clientY-r.top-r.height/2)*delta)
  }
  zoom=next;paint()
 }
 wide.onclick=()=>zoom===0?focus(p.x,p.z,3):focus(0,0,0)
 for(const b of map.querySelectorAll('[data-step]'))b.onclick=()=>changeZoom(Number(b.dataset.step))
 canvas.onwheel=e=>{e.preventDefault();changeZoom(-Math.sign(e.deltaY),e)}
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  drag=[e.clientX,e.clientY,cx,cz];canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(drag&&e.isPrimary){
   cx=clamp(drag[2]-(e.clientX-drag[0])/s)
   cz=clamp(drag[3]-(e.clientY-drag[1])/s)
   paint()
  }
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.isPrimary)drag=null}
 canvas.onpointerup=e=>{
  if(!e.isPrimary)return
  if(drag&&hypot(e.clientX-drag[0],e.clientY-drag[1])<4){
   const r=canvas.getBoundingClientRect()
   const x=clamp(cx+(e.clientX-r.left-r.width/2)/s),z=clamp(cz+(e.clientY-r.top-r.height/2)/s)
   const range=o=>hypot(x-o.x,z-o.z)*s
   const point=markers.find(o=>range(o)<14)||[...p.known,broker].filter(o=>range(o)<10).sort((a,b)=>range(a)-range(b))[0]
   const deck=bridgeAt(x,z,2/s)
   setPin(point||(deck&&isCharted(p,deck)?deck:{x,z}));paint()
  }
  drag=null
 }
 dest.onchange=()=>{
  const site=routes.catalog[dest.value]
  if(!site)return
  setPin(site)
  focus(site.x,site.z,site.r?2:site.kind==='myth'?3:4)
  dest.value=''
  dest.blur()
 }
 map.querySelector('#centerOn').onclick=()=>focus(p.x,p.z,4)
 overlay.querySelector('#locate').onclick=()=>focus(p.guide.x,p.guide.z,p.nav?3:4)
 updatePin();paint()
 return paint
}
