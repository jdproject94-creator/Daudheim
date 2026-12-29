// A single implementation serves synchronous authoring tools and gameplay.
// The generator returns the actual scene records from its final step.
export function finishSteps(steps){
 let part
 do{part=steps.next()}while(!part.done)
 return part.value
}
export async function loadSteps(steps,report){
 let i=0,part=steps.next()
 while(!part.done){
  await report(part.value,i++)
  part=steps.next()
 }
 return part.value
}
