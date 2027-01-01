// 19 px Muninn sprites. Shared cloud bank, with separate light and shadow pixels.
const bank=[
 '.......wwww',
 '......wwwwwws',
 '.....wwwwwwhhs',
 '...wwwwwhhhhhs',
 '..wwwhhhhhhhhwws',
 '.wwhhhhhhhhhhhhhss',
 '.whhhhhhhshhhhhhhss',
 '.shhhhhsssssshhhhhS',
 '..ssssssssssssssss',
 '...SSSSSSSSSSSSSS'
]
const rain=[
 '.....bb...bb...bb',
 '....bb...bb...bb',
 '...b....b....b',
 '',
 '....bb...bb...bb',
 '...bb...bb...bb',
 '..b....b....b'
]
const eclipse=[
 '...ywwwy',
 '.ywwSSSwwy',
 '.wSSSSSSSw',
 'ywSSSSSSSwy',
 'wSSSSSSSSSw',
 'wSSSSSSSSSw',
 'ySSSSSSSSSy',
 'yySSSSSSSyy',
 '.ySSSSSSSy',
 '.yyySSSyyy',
 '...yyyyy'
]
function sun(x,y){
 return [...Array(y).fill(''),...eclipse.map(row=>'.'.repeat(x)+row)]
}
// The cloud covers the lower rim. Only its transparent margin shows sky.
const overcast=sun(7,2)
bank.forEach((row,i)=>{
 const sky=overcast[i+8]||''
 overcast[i+8]=row.replace(/\./g,(_,x)=>sky[x]||'.')+sky.slice(row.length)
})
const glyphs={
 Rainfall:['',...bank,...rain],
 Blodrain:['',...bank,
 '...r.....r.....r',
 '..rr....rrr...rr',
 '.rrr....rrr..rrr',
 '.rrR...wrrrr.rrR',
 '..R....wrrrr..R',
 '.......rrrrR',
 '........rRR'],
 Thunderstorm:[...bank.slice(0,8),
 '..sssss..wwwy..sss',
 '...SSS..wwyy..SSS',
 '.......wwyy',
 '......wwyyyyyy',
 '.....wwyyyyyy',
 '.........yyy',
 '........yyy',
 '.......yy',
 '......yy',
 '.....y'],
 'Low overcast':['','','',...bank,
 '',
 '..hhhhhhhhhh..sss',
 '...ssssssss',
 '',
 '.....sssssssssss'],
 Overcast:overcast,
 'Valley fog':[
 '','','',
 '..........sss',
 '.........shhhs',
 '.....ss.shhhhhhss',
 '....shhhhhhhhhhhhs',
 '.sssssssssssssssss',
 '',
 '....wwwwwwwwww..hh',
 '',
 '.hhhhhh..hhhhhhhh',
 '',
 '...hhhhhhhhh..ss',
 '',
 '.......sssssss'],
 Niflmist:[
 '......b',
 '...b.bwb.b',
 '....b.w.b',
 '.....bwb.......bb',
 '..bbwwwwwbb...bw..b',
 '.....bwb.........b',
 '....b.w.b......bb',
 '...b.bwb.b..bbb',
 '......b',
 '',
 '.bbbbbbbbbb..bbbbb',
 '...............ss',
 '...wwwwwwwwww',
 '...ss',
 '.bbbbbb..bbbbbbbbb',
 '..............ss',
 '.....ssssssss'],
 Ashfall:[
 '.......s..hh',
 '......shhhhhs..s',
 '...s..ssssss',
 '.........s..s',
 '.....r..s.....y',
 '.........y..r',
 '...s..y..r....s',
 '........rrr',
 '.......ryyyr',
 '......hryrrrs',
 '.....hrrrsrrss',
 '....hrrsssrssss',
 '...hssrsssssssss',
 '..hssssssSSSSSSss',
 '.hssssSSSSSSSSSSss',
 'ssssSSSSSSSSSSSSSSS'],
 Clear:sun(4,4),
 Night:[
 '',
 '.......www',
 '.....wwww',
 '....wwwb......w',
 '...wwwb.......w',
 '..wwwb......wwwww',
 '..wwbb........w',
 '.wwwbb........w',
 '.wwwbb',
 '.wwbbb',
 '.bwbbbs.....w',
 '..bbbbbs',
 '..bbbbbbss......b',
 '...bbbbbbbssssbb',
 '....bbbbbbbbbbb',
 '.....ssbbbbbbs',
 '.......sssss']
}
const inks={w:'#fff1ca',h:'#b7c1bd',s:'#778992',S:'#394750',y:'#edaa45',b:'#88cbe0',r:'#f35c39',R:'#942d20'}
function stamp(rows){
 const paths={}
 rows.forEach((row,y)=>{
  for(const run of row.matchAll(/([a-zA-Z])\1*/g)){
   const ink=run[1],w=run[0].length
   paths[ink]=(paths[ink]||'')+'M'+run.index+' '+y+'h'+w+'v1h-'+w+'Z'
  }
 })
 return Object.entries(paths).map(([ink,d])=>'<path fill="'+inks[ink]+'" d="'+d+'"/>').join('')
}
let previous=''
export function forecastDial(c,messel){
 const name=messel?'Rain':c.weather
 const symbol=messel?'Rainfall':name==='Clear'&&c.light<.14?'Night':name
 const labels={move:'Move',stealth:'Stealth',regen:'Stamina regen',sprint:'Sprint',melee:'Melee'}
 const active=[]
 if(!messel)for(const [k,v] of Object.entries(c.effects||{})){
  const n=Math.round(Math.abs(v))
  if(n)active.push('<i class="'+(v<0?'drain':'boon')+'">'+labels[k]+' <b>'+(v<0?'−':'+')+n+'%</b></i>')
 }
 const key=name+symbol+active.join('')
 if(previous===key)return
 previous=key
 const fx=document.getElementById('skyEffects')
 fx.innerHTML=active.join('');fx.hidden=!active.length
 document.getElementById('skyName').textContent=name
 const dial=document.getElementById('skyDial')
 if(dial.dataset.front!==symbol){
  document.getElementById('skyIcon').innerHTML=stamp(glyphs[symbol]||bank)
  dial.dataset.front=symbol
 }
}
