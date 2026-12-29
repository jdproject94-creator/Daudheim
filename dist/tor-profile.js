// One profile for the surveyed land, stone treads, people and collision.
// All four flights begin and end on even coordinates of the ground mesh.
export const sanctuary={x:0,z:-80,level:16}
export function ascent(z){
 const d=Math.max(0,-z-32)
 return Math.min(16,4*Math.floor(d/10)+Math.min(4,d%10*.5))
}
export function descent(z){
 const d=Math.max(0,-z-88)
 return Math.max(0,16-4*Math.floor(d/10)-Math.min(4,d%10*.5))
}
export function hill(x,z,base){
 if(Math.abs(x)>44||z> -32||z< -132)return base
 // Retaining bed for the north firing bay. Only raise vertices outside
 // the stair bedding. Preserve both ends of the original landing.
 if(x>=-10&&x<=-6&&z>=-102&&z<=-98)return 12
 const u=Math.abs(x),d=-z
 const t=Math.max(0,Math.min(1,(u-12)/28))
 // The north gate rests on the first landing above the forest.
 const crown=d<88?ascent(z):descent(z)
 const mask=t*t*(3-2*t)
 const shoulder=2.1*Math.sin(x*.28+z*.08)+1.41*Math.cos(x*.47-z*.153)
 const extra=(1-mask)*crown*(1+.06*mask*shoulder)
 const verge=Math.min(1,(d-32)/8,(132-d)/6,(44-u)/4)
 // Recess the triangular bedding slightly so the tread nosings take light.
 const recess=((d>32&&d<70||d>88&&d<126)&&u<=4) ? .095 : 0
 return base*(1-verge)+extra-recess
}
