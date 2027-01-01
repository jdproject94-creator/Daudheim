const {sin,PI}=Math
export const hareEntry={id:'european-hare',name:'European Hare',group:'Wildlife',keywords:'Feldhase small game',
 detail:'Dornwald and Eichenmarke meadows. Forest margins at Birch Rise.',
 async create(){
  const {europeanHare,hopMarkers}=await import('./european-hare.js')
  const {root,pose,dispose}=europeanHare(),angles={'3/4':-1.06,Front:0,Left:PI/2,Back:PI,Right:-PI/2,Head:-.84}
  const clips={Idle:6,Hop:.61,Run:.36,Graze:4}
  return {root,clips,dispose,angles:Object.keys(angles),groundY:0,views:{},markers:{Hop:hopMarkers,Run:hopMarkers},
   camera(clip,angle){
    const yaw=angles[angle]
    if(angle==='Head'){
     const [height,distance]=clip==='Graze'?[.30,1.26]:clip==='Idle'?[.41,.76]:[.45,1.13]
     return {at:[0,height,.22],yaw,pitch:.055,distance,aspect:1.28}
    }
    return {at:[0,.33,0],yaw,pitch:.07,distance:1.58,aspect:1.3}
   },
   pose(clip,t){
    const f=t/clips[clip]
    pose({phase:clip==='Hop'||clip==='Run'?f%1:null,feed:clip==='Graze'?sin(PI*f)**2:0},t)
   }
  }
 }
}
