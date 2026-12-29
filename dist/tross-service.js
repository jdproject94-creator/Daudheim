// Residents keep their own faces, tablet grips, tools and gait pivots. The
// standard coat and pack fit over those poses without a second live rig.
import {batch} from './body-mesh.js'
import {panelUV} from './operative-textile.js'
import {trossTorso,trossFabric} from './tross-uniform.js'
import {trossHead} from './tross-head.js'

let coat,mask
export function trossServiceKit(top,head,lodge=false){
 if(!coat){
  const kit=batch(trossFabric(),8)
  const body=kit.part(kit.root,'torso'),helmet=kit.part(kit.root,'mask')
  trossTorso(kit,body)
  trossHead(kit,helmet)
  kit.finish(panelUV)
  coat=body.children[0]
  coat.name='Trossman jacket'
  mask=helmet.children[0]
 }
 const jacket=coat.clone()
 jacket.position.y=.899
 jacket.scale.set(lodge?1.19:1.23,1.025,1.22)
 top.add(jacket)
 head.add(mask.clone())
}
