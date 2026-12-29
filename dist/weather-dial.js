// One silhouette per front. The eclipse ring is the clear-day symbol.
const cloud='M4 14a3.5 3.5 0 0 1 1-7 6 6 0 0 1 11.6 1A3.6 3.6 0 1 1 19 14Z'
const glyphs={
 Ashfall:cloud+' M5 18l1 1-1 1-1-1z M12 17l1 1-1 1-1-1z M18 19l1 1-1 1-1-1z M10 22h.1',
 'Niflmist':'M2 9h13a3 3 0 1 0-3-3 M6 13h13a2.5 2.5 0 1 0-2.5-2.5 M3 17h10a2 2 0 1 1-2 2 M4 3l1 1-1 1-1-1Z',
 'Rainfall':cloud+' M7 17l-2 4 M13 17l-2 4 M19 17l-2 4',
 'Blodrain':cloud+' M12 12q-6 7 0 10q6-3 0-10z M5 17l-2 4 M19 17l-2 4',
 Thunderstorm:cloud+' M13 11l-5 7h5l-2 5 6-8h-5z',
 'Valley fog':'M2 7h14m3 0h3M5 11h17M2 15h7m3 0h8M6 19h11',
 'Low overcast':cloud+' M5 18h14M9 21h7',
 'Broken cloud':'M10 9a5 5 0 1 1 9 4M15 1v2m6 1-1.4 1.4M23 10h-2M5 20a3.5 3.5 0 0 1 0-7 5 5 0 0 1 9.7 1A3 3 0 1 1 16 20Z',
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
