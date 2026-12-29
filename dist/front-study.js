// The field study runs in an unsaved session. Only the forecast clock is
// offset, so comparisons keep the light angle, actor positions and loadout.
const fronts=[
 ['blod','Blodrain',553,598],['niflmist','Niflmist',358,381],
 ['ash','Ashfall',30,65],['rain','Rainfall',470,511],['clear','Clear',244,286],['storm','Thunderstorm',649,696]
]
const requested=new URLSearchParams(globalThis.location?.search).get('weather')
let current=fronts.findIndex(([key])=>key===(requested==='pale'?'niflmist':requested))
export const study=current>=0
export function frontPicker(){
 const panel=document.createElement('nav')
 panel.id='frontPicker'
 panel.setAttribute('aria-label','Weather preview')
 panel.innerHTML='<small>Field study</small>'+fronts.map(([,label],i)=>'<button type="button" data-study="'+i+'">'+label+'</button>').join('')+'<small>[ ] Cycle</small>'
 document.getElementById('hud').append(panel)
 document.documentElement.classList.add('weatherStudy')
 const buttons=panel.querySelectorAll('button')
 function choose(p,index){
  current=(index+fronts.length)%fronts.length
  const [key,,from,to]=fronts[current]
  p.study={from:2*from,to:2*to,start:p.elapsed}
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)))
  const url=new URL(location.href)
  url.searchParams.set('weather',key)
  try{history.replaceState(null,'',url)}catch{}
 }
 return (p,offset=0)=>choose(p,current+offset)
}
