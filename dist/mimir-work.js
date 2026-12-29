export const readingSeconds=15,rescueSeconds=8

// Sample the saved expedition clock. Streaming a group in, or looking
// through a scope, must never initiate a new reading or advance a rescue.
export function workProgress(s,i){
 const job=s.mimir
 if(!job||!(job.progress>0))return 0
 if(job.phase==='rescue'){
  // One Field Operative checks the casualty while the other covers them.
  const lead=s.members[0].hp?0:1
  return job.kind==='search'&&i===lead&&job.progress<rescueSeconds?job.progress/rescueSeconds:0
 }
 if(job.phase!=='study'||i<2)return 0
 // Offset the second instrument check so the researchers alternate at the
 // start and finish of each reading. Leave time to get into position.
 const offset=i===2||!s.members[2].hp?1:4
 const beat=(job.progress%readingSeconds-offset)/10
 return beat>0&&beat<1?beat:0
}

export const takingCover=(s,i)=>i>=2&&s.mimir?.kind==='survey'&&
 (s.mimir.phase==='stranded'||s.mimir.phase==='rescue')
