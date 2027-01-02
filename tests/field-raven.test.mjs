import test from 'node:test'
import assert from 'node:assert/strict'
import {ravenStencil,ravenIcon} from '../dist/raven-mark.js'
import {inkAt,insignia} from '../dist/allegiances.js'
import {crest} from '../dist/contacts.js'
import {fieldGuide} from '../dist/bulletin.js'
import {fieldWeave} from '../dist/field-cut.js'
import {paintArms} from '../dist/operative-arms.js'
import {expeditionProp} from '../dist/expedition-kit.js'

test('08C stays open at the eye and below the breast on every FO stamp',()=>{
 assert.equal(insignia[3],ravenStencil)
 for(const svg of [crest('Merc'),fieldGuide({})]){
  for(const p of ravenStencil)assert.ok(svg.includes(p.join(' ')))
  assert.ok(svg.includes('fill-rule="evenodd"'))
 }
 assert.ok(crest('Merc',null,true).includes(ravenIcon))
 assert.ok(!crest('Scientist').includes(ravenIcon))
 assert.ok(!inkAt(3,53,28)&&inkAt(3,53,23)&&!inkAt(3,50,83))
 const arm=new Set()
 paintArms({rect(){},line(){},pixel(x,y,c){if(c===0xc3c1b3)arm.add(x+y*256)}},true)
 const chest=fieldWeave(1).map.image.data
 for(const [w,h] of [[29,24],[54,54]])for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const actual=w===29?arm.has(218+x+(216+y)*256):chest[4*(2*(5+x)+2*(5+y)*512)]>70
  assert.equal(actual,inkAt(3,(x+.5)*100/w,(y+.5)*100/h),[w,x,y].join('/'))
 }
})

function printed(kind,owner){
 const mesh=expeditionProp(kind,owner).children[0]
 const {width,height,data}=mesh.material.map.image,uv=mesh.geometry.attributes.uv
 const tiles=new Set()
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i)*width,v=(1-uv.getY(i))*height
  if(u%128===2&&v%64===62)tiles.add(u-2+(height-v+61)*width)
 }
 return [...tiles].some(t=>{
  let matches=0
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
   const sample=data[4*(t+6+x-(8+y)*width)]>135
   if(sample===inkAt(3,(x+.5)*100/48,(y+.5)*100/48))matches++
  }
  return matches>48*48*.95
 })
}
test('issued shelter prints follow ownership without leaking to other cached tents',()=>{
 for(const kind of ['tent','zipped']){
  assert.equal(printed(kind,'Seeker'),false)
  assert.equal(printed(kind,'Merc'),true)
  assert.equal(printed(kind,'Seeker'),false)
 }
 for(let cut=0;cut<3;cut++){
  assert.equal(printed('patrol/mid/6/'+cut,'Merc'),true)
  assert.equal(printed('patrol/mid/4/'+cut,'Scientist'),false)
 }
})
