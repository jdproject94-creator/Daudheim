// Shared by the title settings and the in-game aiming rig. Angles are in degrees.
export const freeModes={off:[0,0],subtle:[3,2],balanced:[6,4],heavy:[10,7]}
export const ironModes={off:[0,0],subtle:[.5,.3],balanced:[1.25,.75],heavy:[2.5,1.5]}
export const freeMode=value=>typeof value==='string'&&Object.hasOwn(freeModes,value)?value:'balanced'
