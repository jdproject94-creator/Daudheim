import {memoryTopic,recognizes,markMeeting} from './personal-history.js'
import {calendarAt,hourSeconds} from './world-clock.js'
import {formatClock} from './display-units.js'
import {places,inTor} from './sector.js'
import {locality} from './atlas.js'
import {residents,horn} from './hearth-stories.js'
import {local,groups,skies,rumours} from './field-stories.js'

const station=new Map(places.map(a=>[a.id,a.name]))
const arrivals=[
 ['Good to see a friendly face. I’ve just come through from Messel.',
  'I walked into the Obelisk at Messel Pit and came out here. First thing I did was check my map.'],
 ['Give me a second. I’m getting my bearings.',
  'I knew I could end up anywhere in Daudheim. It’s different when you actually have to work out where you are.'],
 ['I’ve just arrived. How’s the road to The Tor?',
  'It was quick. One step into the Obelisk and I was here. Now I need to find a road.']
]
const duties=[
 'Corpse Hounds can circle around behind you. If you hear one in the brush, check the other side of the road too.',
 'Watch your shins around the camps. They hang empty tins on wire between the stakes.',
 'Look for the last stake and walk around it. Crouch all you like, you’ll still catch the wire.',
 'The gangs fight each other. If you hear shooting, check both sides of the road before you move up.'
]
const wireStories={
 guard:['At night, monsters sometimes come right through the gates and head up toward the Obelisk. We try to stop them at the fence.',
 'We watch the south, east and west roads. Some nights it’s raiders. Other nights we get a pack of monsters.'],
 Merc:['The central area is relatively stable, but packs of monsters still come up the roads. We post guards at the gates.',
 'If you’re coming in after dark and hear shooting, look for cover first. Our patrols may be fighting raiders.'],
 Scientist:['When monsters get through the gates, they head for the steps. We still don’t know why.',
 'No one knows exactly why Wunders are rarer here. The wildlife still has to be kept out.'],
 Remnant:['The people at The Tor take turns guarding the road at night. They’ve got families there, just like we do at the mill.'],
 Seeker:['The gates are dangerous after dark. I stop and listen before I bring a delivery in.'],
 Draugr:['I’ve seen a pack run straight for the steps to the Obelisk. The guards had to get right in their way.',
 'We don’t see many Wunders this close to the Blade. It takes people with rifles to keep the raiders out.']
}
function wireAlarm(p,tor,inn){
 const wave=p.factions?.watchNight
 if(!(wave?.end>p.elapsed))return
 const monsters=wave.pack?.some(m=>m.hp>0)
 const raid=wave.live&&wave.team!=null&&p.factions.raids?.find(r=>r.gate&&r.end===wave.end)
 if(!monsters&&!raid?.start?.some((_,i)=>p.factions.states?.[raid.id+'-'+i]?.hp>0))return
 const threat=monsters?'monsters':'raiders'
 const gate=wave.name?wave.name.toLowerCase()+' gate':'fence'
 if(!tor)return 'The Tor just reported '+threat+' at the '+gate+'. Be careful if you’re heading that way.'
 return (monsters?'Monsters':'Raiders')+' at the '+gate+'! '+(inn?'Stay inside until the guards give the all clear.':'Keep clear of the road and watch the steps.')
}
const shifts={
 Night:['Easy with the light. It’s hard to see after you’ve had that in your eyes.','Long night. How are you holding up?'],
 'First light':['It’s getting light. Were you out all night?'],
 Dawn:['Morning. How was the road?'],
 Morning:['Morning. What’s up?','Heading out already?'],
 Midday:['Stopping for lunch?','How’s your day going?'],
 Afternoon:['Afternoon. Have you been out long?','Good to see you. Got a minute?'],
 'Golden hour':['Heading back soon? There’s still a little daylight left.'],
 Dusk:['It’ll be dark soon. You’ve got a place to stay?'],
 'Blue hour':['Evening. What’s on your mind?']
}
const hash=s=>Array.from(s).reduce((a,b)=>(Math.imul(a,33)+b.codePointAt(0))>>>0,7)
const sessions=new WeakMap()
function direction(p,o){
 const dx=o.x-p.x,dz=o.z-p.z
 return Math.hypot(dx,dz)<25?'nearby':'to the '+['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8]
}
// Give actual reports, including the original text of a patrol's message.
// An urgent message might describe a fight, a delivery or a missing patrol.
function fieldNews(p,where){
 if(p.emission)return p.emission.sheltered?'That’s the emission warning. We’re safe here. Wait for it to pass.':'An emission’s coming! Get inside or reach a campfire before it hits.'
 const air=p.cacheState?.air
 if(air&&air.until>p.elapsed&&!air.claimedBy)return 'There’s a Mule Drop '+direction(p,air)+'. Look for the red flare. Other patrols can hear that beacon too.'
 const event=p.event
 if(event&&event.until>p.elapsed){
  if(event.id==='aid')return 'The patrol at '+(station.get(event.place)||'a nearby camp')+' has food, water and medicine to spare. Get there before they leave.'
  if(event.id==='box')return 'A supply case is sending a signal '+direction(p,event)+'. Your journal has the location.'
  if(event.id==='bloom')return 'Someone spotted an artifact at a Wunder '+direction(p,event)+'. Take your Echo if you go looking for it.'
 }
 const price=Object.entries(p.life?.prices||{}).find(([id,v])=>v.until>p.elapsed&&station.get(id)===where)?.[1]
 if(price)return price.rate<1?price.unit+' got through. Supplies are cheaper here for a while.':'We’re short on supplies. Prices are up until the next delivery.'
 const report=p.life?.news?.find(o=>o.date&&o.date===p.climate?.date&&o.urgent&&o.desc&&o.unit&&o.clock)
 if(report)return 'A message from '+report.unit+' at '+formatClock(report.clock)+'. “'+report.desc+'”'
 if(Math.hypot(p.x,p.z)<110&&!p.cacheState?.recordings?.[0])return 'There’s an overturned buggy southeast of the south gate. Look for the amber case. We left it for Rook Four.'
 if(p.cacheState?.lastRelay)return 'The last scout report gave these coordinates. '+p.cacheState.lastRelay
}
function status(p){
 if(p.hp<.36*(p.maxHP||100))return p.kit?'You’re hurt. Use that medical kit before you go any farther.':'You’re hurt. Crouch by a campfire and stay still for a bit. It’ll help.'
 if(p.thirst<20)return 'You look thirsty. Got any water left?'
 if(p.hunger<18)return 'When did you last eat? Have a ration before you head out.'
 if(p.sleep<14)return 'You can barely keep your eyes open. Find a bed and get some sleep.'
}
function arrivalLine(c,first){
 if(c.actor?.target)return 'Get down! We’ve got company.'
 if(c.actor?.hp>0&&c.actor.hp<60)return 'I’m hurt. I only just got here. Did you see what hit me?'
 return first
}
function work(p){
 const j=p.job
 if(!j)return 'Metzger in The Tor pays for hunting. For deliveries, supplies and other jobs, ask a trader.'
 if(j.done>=j.count)return 'You’ve finished that hunt. Talk to Metzger in The Tor to collect your money.'
 const left=j.count-j.done
 return 'Metzger’s tracking your hunt. You still need '+left+' more '+(left===1?'kill':'kills')+' before you can collect.'
}

// Keep the same questions and replies while a conversation is open.
// Returning later can change the weather, local news and casual remarks.
export function conversationData(p,c,label=''){
 const clock=p.climate||{},guard=c.actor?.guard,arrival=c.arrival||c.role==='New crossing'
 const home=guard?c.actor.s?.unit:station.get(c.place)
 const where=c.where||(home==='Tor Supply'&&guard?'The Tor':home)||(!['On patrol','Switchback'].includes(label)&&label)||locality(p)
 const f=Object.hasOwn(groups,c.faction)?c.faction:'Draugr'
 const key=[c.name,f,c.actor?.record?.mind?.key??c.actor?.s?.members?.[c.actor.index]?.mind?.key,c.actor?.s?.id,home].join('|')
 let visits=sessions.get(p)
 if(!visits)sessions.set(p,visits=new Map())
 let visit=visits.get(key)
 if(!visit||visit.time!==p.elapsed){
  if(visits.size>320)visits.delete(visits.keys().next().value)
  visit={time:p.elapsed,count:visit?visit.count+1:0}
  visits.set(key,visit)
 }
 const stable=hash(key),n=stable+visit.count+Math.floor(calendarAt(p,p.elapsed||0)/hourSeconds)
 const pick=list=>list[n%list.length]
 const inn=where==='The Ninth Horn'||c.name==='Emil'?horn:null
 const [question,beliefs,reasons,tips]=inn?.groups[f]||groups[f]
 const person=(!c.actor&&!arrival&&Object.hasOwn(residents,c.name))?residents[c.name]:null
 const close=inn?.tor||local[where]||(inTor(p.x,p.z)?local['The Tor']:local.Dornwald)
 const lookout=guard||/sentry|lookout|watch|guard|overwatch/i.test(c.role||'')
 const tor=inn||c.actor?.s?.tor||where==='The Tor'||inTor(p.x,p.z)
 const alarm=wireAlarm(p,tor,inn)
 const news=fieldNews(p,where)
 const weather=inn?.skies||skies,shift=inn?.shifts||shifts
 const front=clock.blod>.5?'Blodrain':clock.pale>.5?'Niflmist':clock.weather
 const giant=f==='Remnant'&&front==='Blodrain'
 const sky=pick(weather[front]||weather['Overcast'])
 const greeting=pick(shift[clock.phase]||shift.Morning)
 const sentry=lookout&&tor&&f==='Merc'
 const wire=sentry||(tor&&!visit.count&&!inn)||n%3===0
 const ordinary=c.enRoute||person?.[0]||(lookout?'I’ve got a minute. What do you need?':greeting)
 const name=p.identity?.nameMode==='callsign'?p.identity.name:p.identity?.name?.split(' ')[0]
 const remembered=recognizes(p,{...c,resident:!!person})
 const again=remembered&&name&&!['Draugr','Field Operative'].includes(p.identity.name)?'Good to see you again, '+name+'.':greeting
 const [first,passage]=arrivals[stable%arrivals.length]
 const lead=(p.emission&&news)||alarm||(c.returning&&person?ordinary:status(p))||(arrival?arrivalLine(c,first):!visit.count?(remembered&&!person?again:ordinary):[ordinary,again,sky,greeting][visit.count%4])
 const report=alarm||p.emission?null:news?['Anything on the radio?',news]:null
 const helped=c.actor?.record?.mind?.helpedAt
 const supply=helped&&p.life?.bases?.[helped.id]?.report
 const receipt=helped&&supply&&['Did the supplies get through?',
  'I was at Camp '+helped.number+' when you brought supplies.'+
  (supply.at>=helped.at&&supply.supplies?.[0]===0?' The last count put us out of rations again.':'')]
 const topics=[
  receipt|| (arrival?['What was the crossing like?',passage]:person?[person[1],person[2]]:['What keeps you here?',reasons[stable%reasons.length]]),
  [inn?'What’s nearby?':'What should I know about this area?',pick(close)],
  ['Any advice for the field?',pick(tips)],
  giant?['What do you call this red rain?','We call it Ymir’s Blood. You might know it as Blodrain. '+sky]:['How’s the weather?',sky],
  [question,pick(beliefs)],
  report||(wire?['What happens at the gates after dark?',pick(wireStories[sentry?'guard':f])]:['Seen anything unusual out there?',pick(rumours)]),
  lookout?['What should I watch for on the road?',pick(duties)]:[p.job?'What’s left on my hunt?':'Where can I get work?',work(p)]
 ]
 const memory=memoryTopic(p,{...c,resident:!!person})
 if(memory)topics.push(memory)
 else if(remembered)topics.push(['Have we met before?','We spoke before. Good to see you again.'])
 return {where,lead,topics,n,visits:visit.count,news,alarm,giant}
}

export function sideTalk(p,who,place,escape){
 const {topics,n,visits,news,alarm,giant}=conversationData(p,who,place)
 const selected=giant?3:topics.length>7&&!alarm&&!p.emission?7:news&&!alarm&&!p.emission&&visits%2===0?5:!visits&&!who.actor&&residents[who.name]?0:!visits&&local[place]?1:[1,4,0,5,3,6,2][n%7]
 const [ask,say]=p.emission?['What’s that horn?',news]:alarm?['What’s happening at The Tor?',alarm]:topics[selected]
 return '<details><summary class="answer"><span>'+escape(ask)+'</span><em>Ask</em></summary><div class="spoken"><strong>'+escape(who.name)+'</strong><p>'+escape(say)+'</p></div></details>'
}

export function rememberContact(p,c){if(c)markMeeting(p,{...c,resident:!c.actor&&Object.hasOwn(residents,c.name)})}
