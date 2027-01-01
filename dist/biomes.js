// One continuous field in metres. Negative Z faces the ice wall.
// Bend the divides along the ridges, so crossing a diagonal doesn't flip
// the ground, weather and canopy between two mutually exclusive zones.
const {sin,cos,sqrt,max,min}=Math
export function smooth(a,b,t){const q=max(0,min(1,(t-a)/(b-a)));return q*q*(3-2*q)}
export function biome(x,z,out={}){
 const r=sqrt(x*x+z*z)
 const X=x+sin(.011*z+.003*x)*46+cos(.023*x-.007*z)*17
 const Z=z+cos(.009*x-.002*z)*53+sin(.017*z+.011*x)*19
 const f=smooth(611,955,r+sin(.008*x+.007*z)*31+cos(.016*x-.009*z)*17)
 const h=smooth(-255,255,Math.abs(X)-Math.abs(Z))*f
 out.n=Z<0?f-h:0;out.s=Z>=0?f-h:0
 out.e=X>=0?h:0;out.w=X<0?h:0
 out.mid=1-f;out.r=r
 return out
}
export const districts={
 n:['Reifmarke','Frostwood','Frozen Mire','White Barrens','Glacial Moraine','Niflheim Vale'],
 e:['Jötunmarke','Birch Rise','Hrafnheath','Stonefall','Grey Fells','Giant’s Foot'],
 s:['Aschenmarke','Ashwood','The Burn Scar','Cinder Flats','Sulfur Fields','Volcanic Foothills'],
 w:['Eichenmarke','Hirschhain','Erlenbruch','The Drowned Acres','Goldweide','Neunfälle']
}
export function districtAt(x,z,b=biome(x,z)){
 if(b.r<640)return 'mid'
 return b.n+b.s>b.w+b.e?z<0?'n':'s':x<0?'w':'e'
}
export function localityAt(x,z){
 const b=biome(x,z),key=districtAt(x,z,b)
 if(key==='mid')return 'Dornwald'
 const i=1+(b.r>765)+(b.r>973)+(b.r>1140)+(b.r>1330)
 return districts[key][i]
}
// Use the district, even when a smaller landmark replaces its map label.
export const inNiflheim=(x,z)=>z<0&&localityAt(x,z)===districts.n.at(-1)
// The north lip of the rift reaches beyond the foothills into Sulfur Fields.
export const muspelheimRift={x:135,z:1392,r:96,name:'Muspelheim',ink:'#ff7440'}
export function inMuspelheim(x,z){
 if(z<=0)return false
 const rift=muspelheimRift
 return (x-rift.x)**2+(z-rift.z)**2<rift.r**2||localityAt(x,z)===districts.s.at(-1)
}
export function hostMargin(x,z){
 const u=(x+86)/182,v=(z+1320)/111
 return (1-sqrt(u*u+v*v)+.054*sin(x*.039+z*.018)+.03*cos(z*.066-x*.04))*111
}
export const frozenHost=(x,z)=>z< -1175&&z> -1460&&x> -300&&x<120&&hostMargin(x,z)>0
