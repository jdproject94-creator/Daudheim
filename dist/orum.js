// Saved journal entries, HUD cues and templates all carry the same legacy
// token. Decode only at the DOM boundary, including plain-text notifications.
const token='\ue071'
function stamp(node){
 if(node.nodeType!==3&&node.nodeType!==1||!node.textContent.includes(token))return
 if(node.nodeType===1){
  const tree=document.createTreeWalker(node,NodeFilter.SHOW_TEXT)
  const hits=[]
  while(tree.nextNode())if(tree.currentNode.data.includes(token))hits.push(tree.currentNode)
  hits.forEach(stamp)
  return
 }
 const parent=node.parentElement
 if(!parent||parent.closest('textarea,script,style,[contenteditable]'))return
 if(parent.closest('option')){node.data=node.data.replaceAll(token,'Orum ');return}
 const fragment=document.createDocumentFragment()
 for(const [i,s] of node.data.split(token).entries()){
  if(i){
   const coin=document.createElement('orum-coin')
   coin.setAttribute('role','img')
   coin.setAttribute('aria-label','Orum ')
   fragment.append(coin)
  }
  if(s)fragment.append(s)
 }
 node.replaceWith(fragment)
}
const changes=new MutationObserver(records=>{
 for(const record of records){
  if(record.type==='characterData')stamp(record.target)
  else for(const node of record.addedNodes)stamp(node)
 }
})
for(const root of document.querySelectorAll('#overlay,#footerInfo,#notices,#gains,#fieldCam,#tapeEntry,#stoneHint,#prompt,#crossing,#noticeEvent,#target,#sceneText')){
 stamp(root)
 changes.observe(root,{childList:true,characterData:true,subtree:true})
}
