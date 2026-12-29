// Menu inventory and character creation may open before a game exists.
// Gameplay awaits prepareFigure so its HUD print stays synchronous.
let studio,pending,revision=0
export function prepareFigure(){
 return pending??=import('./effigy.js').then(m=>studio=m).catch(error=>{
  pending=undefined
  throw error
 })
}
export function hideFigure(){
 revision++
 studio?.hideFigure()
}
export async function showFigure(canvas,...args){
 const ticket=++revision
 try{
  const loaded=await prepareFigure()
  if(ticket===revision&&canvas?.isConnected)await loaded.showFigure(canvas,...args)
 }catch(error){
  if(ticket===revision)console.error('Could not render character preview',error)
 }
}
export function hudPrint(p){
 return studio.hudPrint(p)
}
