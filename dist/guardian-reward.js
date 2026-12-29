// The Swamp Behemoth only dies once per save. Keep its physical loot
// intact until the body leaves the world. A pending claim, not a second
// item stack, survives sleep, serialization and corpse pool evictions.
const isEye=row=>row[0]==='eye'
const hasEye=body=>body.type==='behemoth'&&body.list?.some(isEye)

export function trackEye(p){
 const state=p.cacheState??={}
 state.pendingEye=true
}

export function claimEye(p,body,lines){
 if(body.type==='behemoth'&&lines.some(isEye)&&p.cacheState)delete p.cacheState.pendingEye
}

export function reconcileEye(p,ui,restore=false){
 if(!p.cacheState?.pendingEye&&!restore)return
 // Also adopt a still-unclaimed trophy in pre-update saves. A missing
 // corpse in an old save is ambiguous, since the player may have sold it.
 if(p.drops?.some(hasEye)){trackEye(p);return}
 if(!p.cacheState?.pendingEye)return
 delete p.cacheState.pendingEye
 const locker=p.locker??=[]
 if(p.eye>0||locker.some(o=>o.id==='eye'&&o.n>0))return
 locker.push({id:'eye',n:1})
 ui?.notify?.('Eye of the deep recovered  /  Check your personal footlocker')
}
