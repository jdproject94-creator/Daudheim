import * as T from './lib/three.module.min.js'
import {waystar} from './waystar.js'
import {batch} from './body-mesh.js'
import {weathered} from './oilskin.js'

// Local to the expedition pack, with the negative Z axis pointing aft.
// The two pockets stop at -.296. Only the stays reach into the bag.
const leather=0x493527,iron=0x3a3933,brass=0xc7954e,hemp=0xc8a26b
const bundles=new Map()
let cloth
export function convoyLoad(type){
 if(bundles.has(type))return bundles.get(type).clone()
 const {root,part,rect,shape,drape,finish}=batch(cloth??=weathered(),10)
 const load=part(root,type==='tross-grain'?'Grain sacks':'Supply crate')
 const plank=(...args)=>rect(load,...args)
 // Back stays, crosspiece and iron-shod shelf pick up both loads.
 for(const side of [-1,1]){
  plank(0x573d29,.108*side,.426,-.3,.032,.482,.068)
  plank(iron,.115*side,.331,-.4,.036,.021,.232)
  plank(leather,.115*side,.274,-.389,.026,.217,.022,-.991)
 }
 plank(0x805936,0,.352,-.414,.454,.021,.194)
 plank(0x705338,0,.611,-.31,.336,.028,.032)
 if(type==='tross-grain'){
  for(const s of [-1,1]){
   const x=s*.109,h=s<0?.684:.642,z=-.424
   drape(load,s<0?0xb9a075:0x8b805d,[
    [.36,.084,.07,x,z,.018,.65],[.389,.105,.089,x,z,.038,.87],
    [.465,.103,.087,x,z,.023,1],[.494,.098,.082,x,z,.019,.76],
    [.536,.103,.087,x,z,.031,1],[h-.049,.075,.065,x-.004*s,z,.067,1],
    [h,.027,.025,x-.013*s,z,.054,.76],[h+.042,.053,.047,x-.017*s,z,.104,1.1]
   ],.7,10)
   drape(load,hemp,[[h-.011,.036,.032,x-.013*s,z,0,.79],[h+.01,.036,.032,x-.013*s,z,0,1]],.85,8)
   plank(hemp,x-.013*s,h,-.458,.091,.014,.018,0,0,.33*s)
   plank(leather,.16*s,.49,-.306,.114,.037,.017)
  }
  plank(leather,0,.49,-.511,.431,.037,.015)
  for(const s of [-1,1])plank(leather,.212*s,.49,-.405,.014,.037,.207)
  plank(brass,-.067,.49,-.522,.042,.045,.01)
  plank(iron,-.067,.49,-.529,.027,.029,.007)
 }else{
  plank(0x402f23,0,.501,-.417,.421,.278,.148)
  for(let i=0;i<4;i++)plank(i%2?0x8a653f:0x795336,0,.398+i*.069,-.496,.424,.064,.019)
  for(const y of [.38,.634])plank(0x996f46,0,y,-.423,.438,.031,.176)
  for(const s of [-1,1]){
   plank(iron,.21*s,.505,-.421,.023,.273,.159)
   plank(leather,.146*s,.505,-.513,.036,.286,.016)
   plank(leather,.146*s,.651,-.417,.036,.012,.193)
   plank(leather,.146*s,.629,-.319,.036,.052,.018)
   plank(0x909088,.146*s,.538,-.524,.049,.047,.011)
   plank(iron,.146*s,.538,-.53,.026,.026,.006)
  }
  for(const path of waystar){
   const outline=new T.Shape()
   for(let i=0;i<path.length;i+=2)outline[i?'lineTo':'moveTo'](path[i]-50,50-path[i+1])
   shape(load,hemp,0,.505,-.507,.00178,.00178,.00178,0,Math.PI,0,new T.ShapeGeometry(outline))
  }
 }
 finish()
 load.children[0].geometry.userData.shared=true
 bundles.set(type,load)
 return load.clone()
}
