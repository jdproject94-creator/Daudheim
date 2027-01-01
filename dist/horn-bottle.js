// Reuse the authored Horn Helles model, including the original glass and
// labels. Pivot at the hand so the base rests 72 mm below it. Shared meshes
// and textures avoid per-guest allocation of the painted bottle atlas.
import * as T from './lib/three.module.min.js'
import {raben} from './hands9.js'
export const bottleLip=.1572,bottleBase=.072
const templates=new Map()
export function mountHornBottle(parent){
 const key=typeof document!=='undefined'
 if(!templates.has(key)){
  const model=new T.Group();raben(model)
  model.name='Horn Helles bottle'
  model.scale.setScalar(.01);model.position.y=bottleLip
  templates.set(key,model)
 }
 const bottle=templates.get(key).clone()
 parent.add(bottle)
 return bottle
}
