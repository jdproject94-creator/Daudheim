// Export the exact painted viewmodel asset. The renderer uses cm, glTF metres.
import {writeFileSync} from 'node:fs'
import {crc32,deflateSync} from 'node:zlib'
import {fm500} from '../dist/fm500.js'
const {geometry:g,name,material}=fm500()
const bin=[],accessors=[],bufferViews=[]
let size=0
const add=(a,type,componentType,target)=>{
 const count=a.length/(type==='VEC3'?3:type==='VEC2'?2:1)
 const i=accessors.length
 bufferViews.push({buffer:0,byteOffset:size,byteLength:a.byteLength,target})
 const acc={bufferView:i,componentType,count,type}
 if(i===0){
  acc.min=[Infinity,Infinity,Infinity];acc.max=acc.min.map(x=>-x)
  a.forEach((x,j)=>{const k=j%3;acc.min[k]=Math.min(x,acc.min[k]);acc.max[k]=Math.max(x,acc.max[k])})
 }
 accessors.push(acc)
 const pad=(4-a.byteLength%4)%4
 bin.push(Buffer.from(a.buffer),Buffer.alloc(pad));size+=a.byteLength+pad
 return i
}
const p=[],n=[],c=[],tex=[],idx=[],unique=new Map()
const {position,normal,color,uv}=g.attributes
for(let j=0;j<position.count;j++){
 const v=[position,normal,color].map(a=>a.array.slice(3*j,3*j+3))
 v.push(uv.array.slice(2*j,2*j+2))
 const key=v.join(':')
 if(!unique.has(key)){
  unique.set(key,p.length/3)
  p.push(...v[0].map(x=>x*.01));n.push(...v[1]);c.push(...v[2]);tex.push(...v[3])
 }
 idx.push(unique.get(key))
}
const attrs={POSITION:add(new Float32Array(p),'VEC3',5126,34962),NORMAL:add(new Float32Array(n),'VEC3',5126,34962),COLOR_0:add(new Float32Array(c),'VEC3',5126,34962)}
attrs.TEXCOORD_0=add(new Float32Array(tex),'VEC2',5126,34962)
const indices=add(new Uint16Array(idx),'SCALAR',5123,34963)
// RGBA8, top row first, matching the runtime DataTexture's flipY=false.
function png({width,height,data}){
 const be=i=>{const b=Buffer.alloc(4);b.writeUInt32BE(i);return b}
 const chunk=(name,payload=Buffer.alloc(0))=>{
  const bytes=Buffer.concat([Buffer.from(name),payload])
  return Buffer.concat([be(payload.length),bytes,be(crc32(bytes))])
 }
 const stride=width*4,raw=Buffer.alloc(height*(stride+1))
 for(let y=0;y<height;y++)raw.set(data.subarray(y*stride,(y+1)*stride),1+y*(stride+1))
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',Buffer.concat([be(width),be(height),Buffer.from([8,6,0,0,0])])),
  chunk('IDAT',deflateSync(raw)),chunk('IEND')])
}
const pixels=png(material.map.image),pad=(4-pixels.length%4)%4
const imageView=bufferViews.length
bufferViews.push({buffer:0,byteOffset:size,byteLength:pixels.length})
bin.push(pixels,Buffer.alloc(pad));size+=pixels.length+pad
const doc={asset:{version:'2.0',generator:'Daudheim'},scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],
 meshes:[{name,primitives:[{attributes:attrs,indices,material:0}]}],materials:[{name:material.name,pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:.16,roughnessFactor:.84}}],
 images:[{bufferView:imageView,mimeType:'image/png'}],textures:[{source:0,sampler:0}],
 samplers:[{magFilter:9728,minFilter:9728,wrapS:33071,wrapT:33071}],
 accessors,bufferViews,buffers:[{byteLength:size}]}
let json=JSON.stringify(doc)
json+=' '.repeat((4-json.length%4)%4)
const words=(...a)=>Buffer.from(new Uint32Array(a).buffer)
writeFileSync(process.argv[2]||name+'.glb',Buffer.concat([words(0x46546c67,2,28+json.length+size,json.length,0x4e4f534a),Buffer.from(json),words(size,0x004e4942),...bin]))
console.log({triangles:idx.length/3,vertices:p.length/3,size})
