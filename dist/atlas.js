import {hint as keyHint} from './key-hints.js'
import {monument} from './monument.js'
import {sanctuary} from './tor-profile.js'
import {inTor,LIMIT,GRID,broker,places,roadX,roadZ,ease} from './sector.js'
import {seams,bed,waterline,dryBed} from './terrain.js'
import {biome,localityAt,districts,frozenHost} from './biomes.js'
import {bridgeAt,bridges,ring} from './hydrology.js'
import {freightLines,gateRadius} from './wayprint.js'
import {myths} from './myths.js'
import {finishSteps} from './loading-steps.js'

const {PI,hypot,round,min,max,floor}=Math
export const threshold={name:'Messel Obelisk',x:0,z:sanctuary.z,openZ:sanctuary.z+monument.entry,detail:'Climb the north steps and walk into the Obelisk to reach Messel Pit. The return trip drops you somewhere outside The Tor.'}
export const tor={name:'The Tor',x:0,z:0,detail:'The Tor is home to many of the Draugr. Metzger offers hunting jobs at the Feast Hall.'}
export const ward={name:'The Ward',ink:'#8feadf',x:-5,z:38,openX:-3,openZ:38,get detail(){return 'The Ward keeps Wunders out of The Tor. Find it on the west shoulder of the south road and press '+keyHint('KeyF')+' to read how it works.'}}
const keyNames=[threshold,tor,broker,ward]
const witnessed=p=>[...(p.known||[])].filter(o=>o.id?.startsWith('witness-'))
export function destinations(p){
 const bases=places.filter(site=>site.kind!=='camp'||p.known.has(site))
 const groups=[['The Tor',keyNames],['Norse landmarks',[...myths,...witnessed(p)]],['Altered regions',seams],['Bases and traders',bases]]
 const spans=bridges.filter(b=>isCharted(p,b)).sort((a,b)=>a.name.localeCompare(b.name))
 if(spans.length)groups.push(['Surveyed bridges',spans])
 const catalog=[]
 const opts=groups.map(([label,items])=>'<optgroup label="'+label+'">'+items.map(item=>{
  const id=catalog.push(item)-1
  return '<option value="'+id+'">'+item.name+'</option>'
 }).join('')+'</optgroup>').join('')
 return {catalog,opts}
}
export const inArea=(p,o)=>hypot(p.x-o.x,p.z-o.z)<(o.r||o.radius||8)
export function isCharted(p,o){
 if(keyNames.includes(o))return true
 const offset=(GRID-1)/2
 return p.known?.has(o)||p.seen?.has(round(o.x/10)+offset+(round(o.z/10)+offset)*GRID)
}
export function locality(p){
 const closest=myths.find(o=>inArea(p,o))||witnessed(p).find(o=>inArea(p,o))||places.find(o=>inArea(p,o))||seams.find(o=>inArea(p,o))
 if(closest)return closest.name
 if(inArea(p,threshold))return threshold.name
 if(inTor(p.x,p.z))return tor.name
 if(frozenHost(p.x,p.z))return 'The Frozen Host'
 return bridgeAt(p.x,p.z)?.name||localityAt(p.x,p.z)
}

// Prepare the chart during equipment loading so the first draw of the
// Muninn doesn't have to sample a million elevations on the input frame.
let raster
function* relief(){
 const n=1000,d=2*LIMIT/n
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=n
 const ctx=sheet.getContext('2d'),im=ctx.createImageData(n,n)
 const heights=new Float32Array(n*n)
 // The terrain shader samples the climate field every 16 metres. A row of
 // 15 m colour swatches is enough. Keep actual shorelines at full scale.
 const swatches=Array.from({length:n/5},()=>({}))
 for(let i=0;i<n;i++){
  if(i%32===0)yield i/(2*n)
  for(let j=0;j<n;j++)heights[i*n+j]=bed((j+.5)*d-LIMIT,(i+.5)*d-LIMIT)
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  if(!j&&i%32===0)yield .5+i/(2*n)
  const k=i*n+j,h=heights[k],left=j?heights[k-1]:h,up=i?heights[k-n]:h
  const wet=h<waterline
  const contour=floor(left/5)!==floor(h/5)||floor(up/5)!==floor(h/5)
  const slope=min(13,max(-10,7*(h-left+h-up)))
  const noise=((i*13^j*7^k*379)&7)*.53
  const a=slope+noise+(contour?11:0)+min(12,h*.23)
  // Preserve the printed hypsometry under the survey hatching. The dry wash
  // is ochre and the solid northern ice is distinct from open water.
  const x=(j+.5)*d-LIMIT,z=(i+.5)*d-LIMIT
  const b=swatches[floor(j/5)]
  if(!(i%5||j%5))biome(x+2*d,z+2*d,b)
  const pan=dryBed(x,z)*b.s,ice=frozenHost(x,z)?1:0
  im.data[4*k]=(wet?17:25+22*b.n+19*b.e+29*b.s+11*b.w+22*pan+12*ice)+a
  im.data[4*k+1]=(wet?70:42+20*b.n+2*b.e-7*b.s+8*b.w+22*pan+26*ice)+a
  im.data[4*k+2]=(wet?91:45+27*b.n+3*b.e-13*b.s-10*b.w+11*pan+24*ice)+.6*a
  im.data[4*k+3]=255
 }
 ctx.putImageData(im,0,0)
 return raster=sheet
}

export async function prepareChart(progress){
 if(raster)return
 let deadline=performance.now()+24
 for(const fraction of relief()){
  if(performance.now()<deadline)continue
  await progress(fraction)
  deadline=performance.now()+24
 }
}
export function landscape(c,s){
 c.drawImage(raster??finishSteps(relief()),-LIMIT,-LIMIT,LIMIT*2,LIMIT*2)
 // Ringed Wunders are radio sightings. The solid chart is still earned on foot.
 for(const {x,z,r,ink} of seams){
  const radius=max(12/s,r),a=c.createRadialGradient(x,z,0,x,z,radius*1.45)
  a.addColorStop(0,ink+'6c');a.addColorStop(.64,ink+'24');a.addColorStop(1,ink+'00')
  c.fillStyle=a;c.fillRect(x-2*radius,z-2*radius,4*radius,4*radius)
 }
}

// The shader uses the old gate roads near The Tor, then fades them into
// the freight tracks. Keep that overlap local. A full legacy grid would
// invent dozens of crossings on the new watershed.
let tracks,streets
function roadPaths(){
 tracks=new Path2D()
 for(const line of freightLines){
  tracks.moveTo(line[0],line[1])
  for(let i=2;i<line.length;i+=2)tracks.lineTo(line[i],line[i+1])
 }
 streets=new Path2D()
 for(const lane of [-1,0,1])for(const vertical of [true,false]){
  if(!vertical&&!lane)continue
  let pen=false
  for(let t=-204;t<=204;t+=2){
   const wobble=.41*Math.sin(.212*t),bend=1-ease(-154,-126,t)+ease(-34,-32,t)
   const x=vertical?lane?roadX(t,lane):wobble+bend*(roadX(t,0)-wobble):t
   const z=vertical?t:roadZ(t,lane)
   if(x*x+z*z>204*204){pen=false;continue}
   if(pen)streets.lineTo(x,z)
   else streets.moveTo(x,z)
   pen=true
  }
 }
}
// Called inside the survey clip. Even a partially surveyed deck reveals
// only the section the player saw. Labels require a surveyed centre.
export function chartRoads(c,s){
 if(!tracks)roadPaths()
 c.save()
 c.lineJoin='round'
 for(const [width,tint] of [[6,'#544f3d'],[4.7,'#b49a6d'],[.17,'#e4cf9c']]){
  c.lineWidth=max(width,.85/s);c.strokeStyle=tint
  c.stroke(streets)
  c.save()
  c.beginPath();c.rect(-LIMIT,-LIMIT,2*LIMIT,2*LIMIT)
  c.moveTo(gateRadius,0);c.arc(0,0,gateRadius,0,2*PI);c.clip('evenodd')
  c.stroke(tracks);c.restore()
 }
 for(const {x,z,ew,half,width} of bridges){
  c.save();c.translate(x,z)
  if(!ew)c.rotate(PI/2)
  const edge=max(.31,.92/s),w=max(width,1.45/s)
  c.fillStyle='#251f1b';c.fillRect(-half,-w-edge,2*half,2*(w+edge))
  c.fillStyle='#917253';c.fillRect(-half,-w,2*half,2*w)
  c.fillStyle='#ffcf89'
  for(const dir of [-1,1]){
   c.fillRect(-half,dir*w-edge/2,half*2,edge)
   c.fillRect(dir*(half-edge/2)-edge/2,-w-edge,edge,2*(w+edge))
  }
  c.restore()
 }
 c.restore()
}

// Printed regions are common knowledge. They are never selectable targets
// and cannot expose unknown camps, archive entries or patrols.
export function chartNames(p,zoom,s,label,activeSpot){
 if(zoom<=1){
  const [x,z]=ring.reduce((a,b)=>a[1]>b[1]?a:b)
  label('OUROBOROS',x,z,0,'#95ced9')
  for(const [k,u,v,ink] of [['n',0,-1,'#aed2db'],['s',0,1,'#dbab8b'],['w',-1,0,'#bcc68e'],['e',1,0,'#c9bfb5']]){
   label(districts[k][0].toUpperCase(),u*1145,v*1145,0,ink)
  }
 }
 if(zoom>=2)for(const b of bridges){
  if(!isCharted(p,b)||activeSpot(b.x,b.z))continue
  label(b.name,b.x,b.z+(b.ew?b.width+10/s:0),b.ew?0:1,'#ffcf89')
 }
}
const runes={
 'myth-dial':'M0-8V8M-8 0H8M0-5L5 0 0 5-5 0Z',
 'myth-loom':'M-6 6V-5L6 4V-6M6-5-6 4M0-7V7',
 'myth-bones':'M0-7V7M-6 3L0-1 6 3M-6-2 0-6 6-2M-4 6 0 3 4 6',
 'myth-horn':'M-6-5L3-2 6-6 4 3-2 6-6 4 0 3Z',
 'myth-keel':'M-7 1-4 5H4L7 1M0 4V-7L5 0H-4L0-5',
 'myth-well':'M-5 6H5M-4 2L0-6 4 2 0 4Z',
 'myth-serpent':'M2-6H-2L-5-3 4 3 1 6H-3M0-8 4-6 0-4'
}
const paths=new Map()
function rune(c,key){
 const d=runes[key]||(key.startsWith('witness-')?'M-5-3L0-7 5-3 0 1-5-3 M0 1V7 M-4 4H4':null)
 if(!d)return
 if(!paths.has(key))paths.set(key,new Path2D(d))
 c.stroke(paths.get(key))
}

// Symbols remain pixel sized across all map scales. A large hit area for the
// home marker at overview scale resolves to the obelisk instead of a vendor.
export function waymarks(c,p,zoom,s,label,activeSpot){
 const targets=[]
 function emblem(x,z,type,color,known,marker){
  c.save();c.translate(x,z);c.scale(1/s,1/s)
  c.lineWidth=1.65;c.lineJoin='round'
  c.fillStyle='#09151b';c.strokeStyle=color
  if(type==='threshold'){
   const glow=c.createRadialGradient(0,0,7,0,0,27)
   glow.addColorStop(0,'#85f6ff52');glow.addColorStop(1,'#59deff00')
   c.fillStyle=glow;c.fillRect(-27,-27,54,54)
   c.beginPath();c.arc(0,0,13,0,2*PI);c.fillStyle='#153244';c.fill();c.lineWidth=.95;c.stroke()
   c.fillStyle='#02070c';c.lineWidth=1.6
   c.beginPath();c.moveTo(-4,8);c.lineTo(-3,-6);c.lineTo(0,-11);c.lineTo(3,-6);c.lineTo(4,8);c.closePath();c.fill();c.stroke()
   c.fillStyle=color;c.fillRect(-7,9,14,1.5)
  }else{
   const r=zoom===0?8:11
   if(!known)c.setLineDash([3,3])
   c.beginPath();c.arc(0,0,r,0,PI*2);c.fill();c.stroke()
   c.setLineDash([])
   if(marker===ward){
    c.beginPath();c.moveTo(-8,0);c.lineTo(-4,0);c.lineTo(-2,-6);c.lineTo(1,6);c.lineTo(4,-2);c.lineTo(5,0);c.lineTo(8,0);c.stroke()
   }else if(type==='myth'){
    c.scale(r/11,r/11);rune(c,marker.id)
   }else{
    c.rotate(PI*.25);c.strokeRect(-r*.4,-r*.4,r*.8,r*.8)
   }
  }
  c.restore()
 }
 // At a large scale the village and obelisk are a single destination.
 const near=zoom>=3,site={...(near?threshold:tor)}
 const occupied=hypot(p.x-site.x,p.z-site.z)*s<26
 if(occupied){
  const x=site.x,z=site.z
  site.x+=(p.x<=site.x?1:-1)*25/s
  site.z+=-8/s
  c.beginPath();c.moveTo(x,z);c.lineTo(site.x,site.z)
  c.lineWidth=1/s;c.strokeStyle='#b0f3fc';c.stroke()
 }
 if(!near||p.nav?.name!==threshold.name)label(near?threshold.name:'The Tor · Obelisk',site.x+(occupied&&p.x>site.x?-9:9)/s,site.z,occupied&&p.x>site.x?-1:1,'#c8f7ff',true)
 targets.push({...threshold,x:site.x,z:site.z,openX:threshold.x,openZ:threshold.openZ})
 if(near){
  targets.push(ward)
  if(!activeSpot(ward.x,ward.z))label(ward.name,ward.x-7/s,ward.z,-1,'#8feadf')
 }
 for(const o of [...seams,...myths,...(zoom>=2?witnessed(p):[])]){
  if(zoom===0&&hypot(o.x-site.x,o.z-site.z)*s<23)continue
  const color=o.ink||'#eac781'
  if(!activeSpot(o.x,o.z))label(o.name,o.x+(zoom===0?3:7)/s,o.z,1,color)
  targets.push(o)
 }
 for(let i=targets.length-1;i>0;i--){
  const o=targets[i],color=o.ink||'#eac781',found=isCharted(p,o)
  if(o.r){
   c.save();c.strokeStyle=color+'a1';c.lineWidth=1.1/s;c.setLineDash([4/s,5/s])
   c.beginPath();c.arc(o.x,o.z,max(o.r,12/s),0,PI*2);c.stroke();c.restore()
  }
  emblem(o.x,o.z,o.kind||'seam',color,found,o)
 }
 emblem(site.x,site.z,'threshold','#b0f3fc',true)
 return targets
}

