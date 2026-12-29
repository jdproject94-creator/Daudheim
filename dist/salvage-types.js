// Opt in by item ID. New drops, useful gear, workshop parts, trophies and
// research specimens must never become bulk-sale items by default.
const odds=new Set(['wire','watch','tape','locket','battery','tobacco','bolts'])
export const artifacts=['spark','heart','lens','relic']
export function specimen(p){
 const choice=p.side?.specimen
 return artifacts.includes(choice)&&p[choice]>0?choice:artifacts.find(k=>p[k]>0)
}

// Keep the entire requested stack out of the trash tray. Manual sales can
// still use surplus units. Artifact order matches the hand-in at the post.
export function reserved(p,id){
 const job=p?.side
 if(!job||!id)return false
 return id==='knife'&&job.id==='oath'||job.part===id||job.id==='artifact'&&specimen(p)===id
}
export function reservedCount(p,id){
 return reserved(p,id)?p.side.qty||1:0
}
export const borrowed=(p,id)=>id==='bow'&&p.work?.brokerBow>0
export function junk(p,id){
 return odds.has(id)&&!reserved(p,id)
}
