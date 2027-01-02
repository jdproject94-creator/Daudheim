import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mimirStencil,printMimir,packStamp} from '../dist/mimir-mark.js'
import {inkAt,insignia} from '../dist/allegiances.js'
import {expeditionProp} from '../dist/expedition-kit.js'

test('Mimir prints match contact stencil at chest, sleeve and building scales',()=>{
 assert.equal(insignia[5],mimirStencil)
 for(const [w,h] of [[11,11],[53,52],[52,52],[24,34],[16,16]]){
  const pixels=new Set()
  printMimir((x,y)=>pixels.add(x+y*w),0,0,w,h,1)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)
   assert.equal(pixels.has(x+y*w),inkAt(5,(x+.5)*100/w,(y+.5)*100/h))
 }
 for(const kind of ['eye','lockup'])for(const color of ['white','black','navy']){
  const svg=readFileSync(new URL('../dist/mimir/mimir-'+kind+'-'+color+'.svg',import.meta.url),'utf8')
  for(const poly of mimirStencil)assert.ok(svg.includes('points="'+poly.join(' ')+'"'))
 }
})

test('Mimir lab tent, lab bunker and Station Six use the painted Institute plate',()=>{
 const mark=[]
 printMimir((x,y)=>mark.push([x,y]),38,6,52,52,1)
 for(const [kind,min] of [['patrol/mid/4/0',1],['bunker',3],['stationSix',3]]){
  const mesh=expeditionProp(kind,'Scientist').children[0]
  const {width,height,data}=mesh.material.map.image
  const uv=mesh.geometry.attributes.uv,counts=new Map()
  for(let i=0;i<uv.count;i++){
   const u=uv.getX(i)*width,v=(1-uv.getY(i))*height
   if(u%128===2&&v%64===62){
    const tile=u-2+(height-v+61)*width
    counts.set(tile,(counts.get(tile)||0)+1)
   }
  }
  const hits=[...counts].filter(([t])=>{
   const red=(x,y)=>data[(t+x-y*width)*4]
   return red(12,32)<85&&red(115,32)<85&&mark.filter(([x,y])=>red(x,y)>120).length>mark.length*.85
  })
  assert.ok(hits.some(([,count])=>count>=min),kind)
 }
})

test('Deep Pool retains the amber sounding and open basin on the pack',()=>{
 const rows=Array.from({length:15},()=>Array(11).fill('.'))
 packStamp((x,y,c)=>{rows[y][x]=c},0,0,'#','+')
 assert.equal(rows[0].join(''),'.....+.....')
 assert.equal(rows[4].join(''),'.#########.')
 assert.equal(rows[11].join(''),'##.......##')
 assert.equal(rows[14].join(''),'....###....')
})
