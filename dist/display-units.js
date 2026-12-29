// Preferences are local to the player, not part of the character save.
// Keep game time and archived reports in their original HH:MM representation.
export const displayDefaults={clockFormat:'12h',temperatureUnit:'C'}
export function assignDisplayUnit(cfg,key,value){
 if(key==='clockFormat'&&(value==='12h'||value==='24h')||
    key==='temperatureUnit'&&(value==='C'||value==='F')){
  cfg[key]=value
  return true
 }
 return false
}

let use24=false,fahrenheit=false
export function setDisplayUnits(cfg){
 use24=cfg.clockFormat==='24h'
 fahrenheit=cfg.temperatureUnit==='F'
}

export function formatClock(clock){
 if(use24||!clock||!/^([01]\d|2[0-3]):[0-5]\d$/.test(clock))return clock
 const hour=Number(clock.slice(0,2))
 return (hour%12||12)+clock.slice(2)+(hour<12?' AM':' PM')
}

export function formatTemperature(celsius){
 return Math.round(fahrenheit?celsius*9/5+32:celsius)+(fahrenheit?'°F':'°C')
}
