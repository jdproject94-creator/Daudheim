import {localityAt,frozenHost} from './biomes.js'
import {LIMIT,inTor,broker} from './sector.js'
import {bridges} from './hydrology.js'
import {isCharted,threshold} from './atlas.js'

const {abs,round,hypot,max,min}=Math
export const sectorName=(x,z)=>inTor(x,z)?'The Tor':frozenHost(x,z)?'The Frozen Host':localityAt(x,z)

// Sample the visible ground, not the player's position. Choose a point
// inside each belt even when a curved boundary crosses a corner of the map.
export function belts(cx,cz,width,height){
 const areas=new Map()
 for(let j=-6;j<=6;j++)for(let i=-9;i<=9;i++){
  const x=cx+i*width/21,z=cz+j*height/16
  if(abs(x)>LIMIT||abs(z)>LIMIT)continue
  const name=sectorName(x,z)
  if(!areas.has(name))areas.set(name,[])
  areas.get(name).push({x,z})
 }
 const result=[]
 for(const [name,points] of areas){
  if(points.length<13)continue
  let x=0,z=0
  for(const p of points){x+=p.x;z+=p.z}
  x/=points.length;z/=points.length
  const distance=p=>(p.x-x)**2+(p.z-z)**2
  const anchor=points.reduce((a,b)=>distance(a)<distance(b)?a:b)
  result.push({name,...anchor,size:points.length})
 }
 return result.sort((a,b)=>b.size-a.size)
}

export function roomVisible(p,r){
 if(r.ruin&&!p.known.has(r)||r.survey&&!p.known.has(r.survey))return false
 return inTor(r.x,r.z)||isCharted(p,r)
}
export function detailLevel(site){
 if(site.ruin||site.kind==='camp'||site.kind==='hideout'||site.kind==='landmark')return 2
 if(site.kind==='vendor')return 4
 if(site.id?.startsWith('witness-'))return 2
 return site.kind?1:4
}
// Only previously identified features enter the local index. Keep the
// original object so a pin can still resolve to the proper door or vendor.
export function pointsInView(p,game,zoom,cx,cz,width,height){
 if(zoom<2)return []
 const points=[]
 function add(o){
  if(!o.name||abs(o.x-cx)>width/2||abs(o.z-cz)>height/2)return
  if(points.some(a=>a.name===o.name&&hypot(a.x-o.x,a.z-o.z)<18))return
  points.push(o)
 }
 add(threshold)
 for(const b of bridges)if(isCharted(p,b))add(b)
 for(const a of p.known)if(zoom>=detailLevel(a))add(a)
 if(zoom>=4){
  add(broker)
  for(const r of game.rooms)if(roomVisible(p,r))add(r)
 }
 if(zoom>=5)for(const n of game.fieldNotes||[])if(isCharted(p,n))add(n)
 const distance=a=>(a.x-cx)**2+(a.z-cz)**2
 return points.sort((a,b)=>distance(a)-distance(b))
}

// Resolve lettering after symbols have been placed. All collision boxes
// and type sizes are CSS pixels, independent of chart zoom and pixel ratio.
export function lettering(c,s,w,h,left,top){
 const blocked=[],queue=[]
 function box(x,y,width,height){return {x,y,width,height}}
 const compact=min(w,h)<380
 blocked.push(box(0,0,126,compact?48:58),box(w-62,0,62,89),box(0,h-39,compact?72:105,39),box(w-66,h-148,66,148))
 function reserve(x,z,r){
  const u=(x-left)*s,v=(z-top)*s
  if(u>=-r&&v>=-r&&u<w+r&&v<h+r)blocked.push(box(u-r,v-r,2*r,2*r))
 }
 function free(b){
  return b.x>=4&&b.y>=4&&b.x+b.width<w-4&&b.y+b.height<h-4&&
   !blocked.some(a=>b.x<a.x+a.width+2&&a.x<b.x+b.width+2&&b.y<a.y+a.height+2&&a.y<b.y+b.height+2)
 }
 const priority={target:0,major:compact?2:1,district:compact?1:2,region:3,site:4,minor:5,belt:6}
 function label(name,x,z,side=1,tint='#e4e3cc',kind='site'){
  const u=round((x-left)*s),v=round((z-top)*s)
  if(!name||u<0||u>w||v<0||v>h)return
  queue.push({text:name.toUpperCase(),u,v,side,tint,kind})
 }
 function paint(){
  c.save();c.translate(left,top);c.scale(1/s,1/s)
  c.textBaseline='middle';c.textAlign='center';c.lineJoin='round'
  const shown=new Set()
  for(const {text,u,v,side,tint,kind} of queue.sort((a,b)=>priority[a.kind]-priority[b.kind])){
   const district=kind==='district',area=district||kind==='region'||kind==='belt',target=kind==='target'
   if(area&&shown.has(text))continue
   const size=round(min(15,max(12,w/52)))+(area&&!compact?2:0)
   c.font='500 '+size+'px IM,monospace'
   c.letterSpacing=(area?.95:.15)+'px'
   const width=Math.ceil(c.measureText(text).width)+(target?8:4),height=size+3
   const dirs=area?[0]:side?[side,-side]:[0,1,-1]
   const offsets=area?[0,-22,22,-44,44]:[0,-20,20,-39,39]
   let place
   search:for(const dy of offsets)for(const dir of dirs){
    let x=dir===0?u-width/2:dir===1?u+13:u-width-13
    if(area)x=max(6,min(x,w-width-6))
    const b=box(round(x),round(v+dy-height/2),width,height)
    if(free(b)){place=b;break search}
   }
   // At phone landscape scale the whole valley can be only 120 px high.
   // Keep cardinal names in their respective margins, clear of the symbols.
   if(!place&&district&&h<210){
    const right=u>w/2+1||abs(u-w/2)<=1&&v<h/2
    const x=right?(w+h)/2+7:(w-h)/2-width-7
    const b=box(round(x),round(max(6,min(h-height-6,v-height/2))),width,height)
    if(free(b))place=b
   }
   if(!place)continue
   blocked.push(place);shown.add(text)
   const {x,y}=place,mid=y+height/2
   if(!area&&abs(mid-v)>4){
    const end=max(x,min(u,x+width))
    c.beginPath();c.moveTo(u,v);c.lineTo(end,mid)
    c.lineWidth=.85;c.strokeStyle=tint;c.stroke()
   }
   if(target){
    c.fillStyle='#ffc278';c.fillRect(x,y,width,height)
    c.fillStyle='#101616'
   }else{
    c.lineWidth=2.8;c.strokeStyle='#091314ed'
    c.strokeText(text,x+width/2,mid)
    c.fillStyle=area?'#f4eed6':'#ffffef'
   }
   c.fillText(text,x+width/2,mid)
  }
  c.restore()
 }
 return {reserve,label,paint}
}
