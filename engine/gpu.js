// Optional, isolated renderer for future node-material scenes. The shipped
// field and its WebGL render targets continue to use the classic renderer.
import { WebGPURenderer, MeshStandardNodeMaterial, TSL } from 'three/webgpu'
export async function createNodeRenderer(canvas,{forceWebGL=false}={}){
 const renderer=new WebGPURenderer({canvas,forceWebGL,antialias:false,powerPreference:'high-performance'})
 try{await renderer.init();return renderer}
 catch(error){renderer.dispose();throw error}
}
// World-aligned deposits on upward-facing stone. Both backends use the same graph.
export function dampStone(){
 const {uniform,vec3,positionWorld,normalWorld,mx_noise_float,mix,smoothstep}=TSL
 const wet=uniform(.4),material=new MeshStandardNodeMaterial()
 const grit=mx_noise_float(positionWorld.mul(4.8)).mul(.5).add(.5)
 const damp=smoothstep(.16,.82,normalWorld.y).mul(wet.clamp(0,1)).mul(grit.mul(.42).add(.58))
 const dry=mix(vec3(.058,.049,.041),vec3(.235,.219,.201),grit)
 material.colorNode=mix(dry,dry.mul(vec3(.38,.47,.52)),damp)
 material.roughnessNode=mix(.89,.22,damp)
 return {material,wet}
}
