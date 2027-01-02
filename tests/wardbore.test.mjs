import test from 'node:test'
import assert from 'node:assert/strict'
const {fresh,stats,use}=await import('../dist/gear.js'),{receive}=await import('../dist/orders.js'),{readBar,drawSlot}=await import('../dist/hotbar.js')
const {createCombat}=await import('../dist/game-combat.js'),{advanceLoad,cycle,ward}=await import('../dist/ward-field.js')
const T=await import('../dist/lib/three.module.min.js')
function fixture(){
 const p=fresh();stats(p)
 receive(p,'wardbore');assert(use(p,'wardbore','second'))
 p.mag.wardbore=2;p.shells=50;p.hotbar=readBar(p);assert.equal(p.hotbar[3],'wardbore')
 Object.assign(p,{stance:0,walk:0,yaw:0,pitch:0,kick:0,delay:0,ads:0,magnification:1,liftInput:0,sideInput:0})
 const quiet={alert(){}},sound={cue(){},click(){},shot(){}}
 const game=createCombat({runtime:{p},sound,scene:new T.Scene(),V:()=>new T.Vector3(),cam:new T.PerspectiveCamera(),cover:{ready:()=>true},ui:{notify(){}},targets:[],stories:{flight:{}},signs:{},lab:{state:{kick:1}},enemies:[],hostiles:quiet,life:quiet,wild:quiet,deer:quiet,smallGame:quiet})
 function step(dt){
  cycle(p,dt,sound,game.reload)
  if(p.reload){
   p.reload=Math.max(0,p.reload-dt)
   advanceLoad(p,'wardbore',ward,sound)
  }
 }
 return {game,p,step}
}
test('Every shell is committed once per contact regardless of frame size or reserve',()=>{
 for(const dt of [.008,.041,.24,8])for(let n=1;n<=5;n++){
  const {game,p,step}=fixture();p.mag.wardbore=0;p.shells=n
  game.reload();assert.equal(p.wardLoad.n,n)
  while(p.reload){step(dt);assert.equal(p.shells+p.mag.wardbore,n)}
  assert.equal(p.mag.wardbore,n);game.reload();assert.equal(p.reload,0)
 }
})
test('A weapon change between contacts retains only the first completed insert',()=>{
 const {p,game,step}=fixture()
 game.reload()
 step(1.03/p.handling);assert.equal(p.shells,50)
 step(.02/p.handling);assert.equal(p.shells,49)
 assert(drawSlot(p,2,game));assert.equal(p.reload,0)
 assert(drawSlot(p,3,game));assert.equal(p.mag.wardbore,3)
 game.reload();step(9);assert.equal(p.mag.wardbore,5);assert.equal(p.shells,47)
})
test('A shot cannot double-fire and an early reload waits for the cycle',()=>{
 const {game,p,step}=fixture()
 game.fire();game.fire()
 assert.equal(p.mag.wardbore,1);assert(Number.isFinite(p.pitch))
 game.reload();step(.5);assert.equal(p.reload,0)
 step(.30);assert(p.reload>0);step(8);assert.equal(p.mag.wardbore,5)
})
test('Tor Supply and Stall 12 sell the same weapon and packs, and an interrupted load survives save / restore',async()=>{
 const {initRun,byId,stock,quote,trade}=await import('../dist/orders.js')
 const {stalls}=await import('../dist/records.js')
 const {snapshot,restore}=await import('../dist/vault.js')
 const {conditions}=await import('../dist/sector.js')
 const {beginLoad}=await import('../dist/ward-field.js')
 const {market}=await import('../dist/exchange.js')
 const {itemIcon}=await import('../dist/gear.js')
 assert.match(itemIcon('wardbore'),/viewBox="0 0 380 100"/)
 const land={features:[],ruins:[],dens:[],indoors:()=>null}
 const customer=()=>{
  const p=fresh()
  initRun(p);stats(p)
  return Object.assign(p,{elapsed:0,credits:5000,climate:conditions(0),known:new Set(),seen:new Set(),ledger:[]})
 }
 for(const store of [byId('vesna'),stalls[0]]){
  const p=customer()
  Object.assign(p,{x:store.x,z:store.z})
  assert.match(market(p,store,'guns',{}),/data-trade="wardbore"/)
  assert.match(market(p,store,'supply',{}),/data-trade="shells"/)
  assert(stock(p,store,'guns').includes('wardbore'))
  assert(stock(p,store,'supply').includes('shells'))
  assert.equal(quote(p,store,'wardbore').cost,3200)
  assert.deepEqual(quote(p,store,'shells'),{cost:80,amount:10})
  assert(trade(p,store,'wardbore','guns'));assert(trade(p,store,'shells','supply'))
  assert(use(p,'wardbore','second'))
  assert.equal(p.mag.wardbore,5)
  p.mag.wardbore=2;beginLoad(p,'wardbore',ward)
  p.reload-=1.1/p.handling;advanceLoad(p,'wardbore',ward)
  const q=customer();restore(q,JSON.parse(JSON.stringify(snapshot(p,land,0))),land,0,()=>{})
  assert.deepEqual([q.gear[q.gun],q.mag.wardbore,q.shells,q.reload],['wardbore',3,9,0])
  assert(use(q,'wardbore'))
  assert(trade(q,store,'wardbore','sell'))
  assert.equal(q.shells,12)
 }
})
test('M01 sling keeps both hands seated through release, return, full aim and reload',async()=>{
 const {wardOperative}=await import('../dist/ward-carrier.js')
 const view=wardOperative(),joint=name=>view.root.getObjectByName(name)
 try{
  const gun=joint('weapon'),prop=joint('Wardbore-12 · body')
  assert.ok(prop)
  for(const [clip,duration] of Object.entries(view.clips)){
   let pulses=0,visible=false
   for(let k=0;k<=duration*60;k++){
    view.pose(clip,k/60);view.root.updateMatrixWorld(true)
    assert.equal(joint('Wardbore-12 · body'),prop)
    const shell=joint('Wardbore-12 · reload prop')
    if(!visible&&shell.visible)pulses++
    visible=shell.visible
    for(const side of [-1,1]){
     const hand=joint('hand'+side),fore=joint('fore'+side)
     const socket=new T.Vector3().fromArray(hand.userData.wrist).applyMatrix4(hand.matrix).applyMatrix4(gun.matrix)
     const cuff=new T.Vector3(0,-.286,0).applyQuaternion(fore.quaternion).add(fore.position)
     assert.ok(socket.distanceTo(cuff)<.00001,clip+' '+k)
    }
   }
   assert.equal(pulses,clip==='Reload'?3:0)
  }
 }finally{view.dispose()}
})

test('Wardbore damage budget is meaningful against the baseline 100-HP game character',async()=>{
 const {guns}=await import('../dist/arsenal.js')
 assert.equal(guns.wardbore,ward)
 assert.equal(ward.dmg,18)
 assert.equal(ward.pellets*ward.dmg,126)
 assert.ok(ward.dmg*3<100)
})
