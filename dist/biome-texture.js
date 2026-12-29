import * as T from './lib/three.module.min.js'
import {biome} from './biomes.js'
let texture
export function biomeTexture(){
 if(texture)return texture
 const n=216,data=new Uint8Array(n*n*4),b={}
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
  biome(i*16-1720,j*16-1720,b)
  for(const v of [b.n,b.e,b.s,b.w])data[k++]=Math.round(v*255)
 }
 texture=new T.DataTexture(data,n,n)
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
 return texture
}
