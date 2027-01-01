import {sprite} from './item-sprite.js'
import {equipmentPrint,icon} from './icons.js'
const menuArt={start:equipmentPrint('hood'),gear:equipmentPrint('pack'),models:icon('pm'),settings:sprite('settings'),saves:sprite('fieldTape'),newhero:equipmentPrint('vest')}
for(const [action,art] of Object.entries(menuArt)){
 const glyph=document.querySelector('#menu nav [data-do="'+action+'"] svg')
 if(glyph)glyph.outerHTML=art
}
const $=s=>document.getElementById(s)
let seed=38837
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const canvas=$('weather'),g=canvas.getContext('2d'),menu=$('menu')
let w,h
function size(){w=canvas.width=innerWidth;h=canvas.height=innerHeight}
size();window.addEventListener('resize',size)
// Sparse windblown frost across the northern approach.
const frost=Array.from({length:82},()=>[r(),r(),r()])
let last=0
function loop(t){
 requestAnimationFrame(loop)
 if(menu.hidden||document.hidden||t-last<40)return
 last=t
 g.clearRect(0,0,w,h)
 g.fillStyle='#deefff'
 for(const [x,y,d] of frost){
  const s=t*.001*(.4+d)
  const u=((x+s*.014)%1)*w+Math.sin(y*20+s)*6,v=((y+s*.038)%1)*h
  g.globalAlpha=(.08+.29*d)*Math.min(1,v/h*2)
  g.fillRect(Math.floor(u),Math.floor(v),1+Math.round(d),1+Math.round(d))
 }
}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(loop)
