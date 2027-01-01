import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inkPortrait} from '../dist/portrait-ink.js'
import {observe} from '../dist/contacts.js'
import {registerStudio} from '../dist/faces.js'
function image(){
 const a=new Uint8ClampedArray(64*4)
 for(let i=0;i<8;i++)for(let j=1;j<7;j++){
  const l=255*i/7
  a.set([l,l,l,255],(i*8+j)*4)
 }
 return {width:8,height:8,data:a}
}
test('the same rendered pixels print consistently, preserving facial values across affiliations',()=>{
 const a=image(),b=image(),c=image()
 inkPortrait(a,'Draugr');inkPortrait(b,'Draugr');inkPortrait(c,'Merc')
 assert.deepEqual(a,b)
 for(let i=0;i<64;i++){
  const q=i*4
  if(i%8===0||i%8===7)continue
  assert.deepEqual(a.data.slice(q,q+4),c.data.slice(q,q+4))
  if(i>=8)assert.ok(a.data[q]>=a.data[q-32])
 }
 assert.ok(a.data[4]<36&&a.data[228]>226)
 const x=image(),y=image()
 x.data.fill(0);y.data.fill(0)
 inkPortrait(x,'enemy');inkPortrait(y,'Merc')
 assert.notDeepEqual(x,y)
 assert.ok(x.data.every((v,i)=>i%4!==3||v===255))
})
test('the rotating face view leaves the background transparent',()=>{
 const a=image()
 inkPortrait(a,'Merc',true)
 assert.equal(a.data[3],0)
 assert.equal(a.data[7],255)
})
test('reusing the same head socket with a new outfit updates the HUD exactly once',t=>{
 let calls=0
 registerStudio(()=>{calls++;return '--film:url(print'+calls+')'})
 t.after(()=>registerStudio(null))
 const tag={firstChild:{},dataset:{},querySelector:()=>({})}
 const actor={model:{head:{children:[{}]}}}
 const p={elapsed:1,contact:{name:'Lynx',range:3,faction:'Merc',actor}}
 observe(p,tag)
 p.contact.range=2;actor.recoil=.1;observe(p,tag)
 assert.equal(calls,1)
 actor.model.head.children[0]={}
 observe(p,tag)
 assert.equal(calls,2)
 assert.match(tag.firstChild.innerHTML,/print2/)
})
