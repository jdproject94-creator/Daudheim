// One silhouette per front. The eclipse ring is the clear-day symbol.
const cloud='M4 14L1 11 4 7 8 7 12 2 17 5 18 8 21 8 23 11 20 14Z'
const glyphs={
 Ashfall:'M1 19L9 9 15 9 23 19ZM8 16L12 12 16 16M8 5L11 2M14 7L18 3M17 9L21 6',
 'Niflmist':'M6 1V11M2 3L10 9M2 9L10 3M13 8H20L23 5 20 2M1 14H19L22 11M4 19H14L17 22',
 'Rainfall':cloud+' M7 17l-2 4 M13 17l-2 4 M19 17l-2 4',
 'Blodrain':cloud+' M12 12q-6 7 0 10q6-3 0-10z M5 17l-2 4 M19 17l-2 4',
 Thunderstorm:cloud+' M13 11l-5 7h5l-2 5 6-8h-5z',
 'Valley fog':'M2 7h14m3 0h3M5 11h17M2 15h7m3 0h8M6 19h11',
 'Low overcast':cloud+' M5 18h14M9 21h7',
 'Broken cloud':'M9 10L10 6 14 4 18 5 20 9 19 13M15 0V3M20 4L22 2M21 10H24M5 6L8 7M3 21L1 18 3 15 6 15 10 10 14 11 17 16 21 16 23 19 20 21Z',
 Clear:'M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 Night:'M19 17A9 9 0 0 1 9 3a9.5 9.5 0 1 0 10 14M17 4v6m-3-3h6'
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
 document.getElementById('skyIcon').setAttribute('d',glyphs[symbol]||cloud)
 document.getElementById('skyDial').dataset.front=symbol
}
