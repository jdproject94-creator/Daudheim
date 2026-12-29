// Survey datum shared by the two realms. The rig projects 30 cm beyond
// the base of the stone. Leave a clear lane between the two work lamps.
export const monument={height:51,crown:44,foot:3.193,shoulder:2.23,apron:3.5,entry:4.8}
export const gapToStone=(x,z)=>Math.hypot(Math.max(0,Math.abs(x)-monument.apron),Math.max(0,Math.abs(z)-monument.apron))
// Ground-level intake trailer on the Messel side.
export const insideIntake=(x,z)=>x>10.03&&x<16.17&&z> -7.23&&z<5.27
