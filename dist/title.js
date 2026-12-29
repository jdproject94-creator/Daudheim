const $=s=>document.getElementById(s)
const logo=$('logo'),c=logo.getContext('2d')
let seed=38837
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function draw(){
 // Fit the stone between the E and M as its own letter. Reserve the
 // extra height of the canvas for the tip above the capital line.
 const left='DAUDHE',right='M',span=176,base=486,top=70
 seed=38837
 c.clearRect(0,0,logo.width,logo.height)
 c.save();c.font='900 540px BC, sans-serif';c.textBaseline='alphabetic'
 const a=c.measureText(left),b=c.measureText(right)
 const scale=(1996-span)/(a.actualBoundingBoxLeft+a.actualBoundingBoxRight+b.actualBoundingBoxLeft+b.actualBoundingBoxRight)
 const cx=7+(a.actualBoundingBoxLeft+a.actualBoundingBoxRight)*scale+span/2
 c.translate(7,top);c.scale(scale,(base-top)/(a.actualBoundingBoxAscent+a.actualBoundingBoxDescent))
 c.fillStyle='#e7e3d4';c.fillText(left,a.actualBoundingBoxLeft,a.actualBoundingBoxAscent)
 c.fillText(right,(cx+span/2-7)/scale+b.actualBoundingBoxLeft,a.actualBoundingBoxAscent);c.restore()
 c.save();c.translate(cx,0)
 const facet=(color,...points)=>{
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=color;c.fill()
 }
 const face=c.createLinearGradient(0,70,0,base)
 face.addColorStop(0,'#ffdd9b');face.addColorStop(.64,'#d89f5b');face.addColorStop(1,'#ffe1a1')
 facet('#865735',[0,1],[45,76],[62,base],[-62,base],[-45,76])
 facet(face,[0,1],[4,96],[5,base],[-62,base],[-45,76])
 facet('#fff0be',[0,1],[-45,76],[4,96])
 facet('#cb894a',[0,1],[4,96],[45,76])
 facet('#624029',[4,96],[42,79],[57,base],[5,base])
 facet('#f5ba72',[43,72],[62,base],[56,base],[39,80])
 facet('#fff1c2',[0,94],[5,95],[8,base],[1,base])
 // A hairline of light rising from the threshold.
 facet('#191915',[-23,base],[-19,299],[-12,base])
 facet('#fff9da',[-34,432],[-20,411],[-8,432],[-20,454])
 c.restore()
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<16200;i++){
  const x=r()*2010,y=r()*496,d=.85+Math.pow(r(),10)*3.8
  c.globalAlpha=.15+.85*r()
  c.fillRect(x,y,d,d*r()*1.3)
  if(r()<.04)for(let k=0;k<13;k++)c.fillRect(x+r()*18,y+r()*8,r()*5,r()*5)
 }
 for(let i=0;i<185;i++){
  c.save();c.translate(r()*2010,r()*496);c.rotate(r()*.42-.98);c.globalAlpha=.12+.78*r();c.fillRect(0,0,2+Math.pow(r(),4)*100,r()*2+.6);c.restore()
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=1
}
draw();document.fonts.load('900 540px BC').then(draw)
const canvas=$('weather'),g=canvas.getContext('2d'),menu=$('menu')
let w,h
function size(){w=canvas.width=innerWidth;h=canvas.height=innerHeight}
size();window.addEventListener('resize',size)
const rain=Array.from({length:255},()=>[r(),r(),r()]),ash=Array.from({length:57},()=>[r(),r(),r(),r()])
let last=0
function loop(t){
 requestAnimationFrame(loop)
 if(menu.hidden||document.hidden||t-last<32)return
 last=t;const s=t/1000
 g.clearRect(0,0,w,h);g.strokeStyle='#c7d8e9'
 for(let [x,y,d] of rain){
  y=((y+s*(.39+d*.9))%1)*h;x=((x+2-((s*(.39+d*.9)*.22)%1))%1)*w
  g.globalAlpha=.024+d*.11;g.beginPath();g.moveTo(x,y);g.lineTo(x-3-d*7,y+10+d*20);g.stroke()
 }
 for(let [x,y,d,a] of ash){
  let u=((x+s*(a*.056+.02))%1)*w,v=(1-((y+s*d*.08)%1))*h+Math.sin(x*50+s)*14
  g.globalAlpha=(.48+.45*Math.sin(d*46+s*2))*(.15+.85*u/w)
  g.fillStyle='#fe792b';g.shadowColor='#ff5e0b';g.shadowBlur=7;g.fillRect(u,v,1+d*4,.6+1.4*d)
 }
 g.shadowBlur=0;g.globalAlpha=1
 const dt=s%18.1
 if(dt<.58){g.fillStyle='rgba(157,182,218,'+((dt<.15?.15:dt<.25?.0:.09)*(1-dt/.58))+')';g.fillRect(0,0,w,h)}
}
requestAnimationFrame(loop)
