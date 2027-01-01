// Equal-power cover transition. A grounded sole stays a single voice on
// homogeneous material. No continuous terrain polling or synthetic layer.
export function bootContact(surface,sprint,crouch,landing,side,emit,point){
 const rate=(landing?.9:crouch?.946:sprint?1.036:1)*(.973+.054*Math.random())
 const gain=point?point.level:landing?.31+.12*landing:crouch?.09:sprint?.327:.253
 const pan=point?0:side*(landing?.04:.115)
 if(typeof surface==='string')return emit(surface,gain,rate,pan,point)
 const {base,cover,mix}=surface
 // One spatial source per NPC so patrols cannot crowd out other voices.
 if(point)return emit(mix>=.5?cover:base,gain,rate,pan,point)
 const angle=mix*Math.PI*.5
 emit(base,gain*Math.cos(angle),rate,pan)
 emit(cover,gain*Math.sin(angle),rate,pan)
}
