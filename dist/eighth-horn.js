// One die for the street blade, enamel fascia, bar mirror and coasters.
// Draw in the canvas coordinate system so even the smallest version gets
// a clean silhouette rather than a resampled photograph.
export function drinkingHorn(g,x,y,r,coin=true){
 g.save();g.translate(x,y);g.scale(r/64,r/64)
 const gilt='#e8ae52',bright='#ffedb4',dark='#111d1e',rust='#985027',edge='#482817'
 const spot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
 const shape=(d,c,w=0)=>{
  g.beginPath();g.moveTo(...d[0])
  for(let i=1;i<d.length;i++){
   const p=d[i]
   if(p.length===2)g.lineTo(...p)
   else if(p.length===4)g.quadraticCurveTo(...p)
   else g.bezierCurveTo(...p)
  }
  g.closePath()
  if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}
  else{g.fillStyle=c;g.fill()}
 }
 if(coin){
  spot(0,0,63,gilt);spot(0,0,60,dark);spot(0,0,56,rust);spot(0,0,54,'#263d39')
  for(let i=0;i<8;i++){
   g.save();g.rotate(i*Math.PI/4);shape([[-4,-56],[0,-62],[4,-56],[0,-52]],bright);g.restore()
  }
 }else g.scale(1.21,1.21)
 g.lineJoin='round'
 // Steep flared bowl, long swept tip and a silvered lip in perspective.
 const horn=[[-46,-14],[-5,-37],[-5,3,16,7],[34,11,47,-16],[46,16,22,30],[-2,44,-32,28,-46,-14]]
 shape(horn,dark,9);shape(horn,bright,4);shape(horn,gilt)
 shape([[-44,-13],[-5,-36],[-5,4,14,7],[27,10,37,-2],[24,21,2,12],[-11,6,-19,-22],[-40,-10]],rust)
 shape([[-38,-12],[-12,39,23,23],[-1,39,-28,26,-43,-9]],bright)
 shape([[-32,-2],[-15,25,6,24],[-22,20,-32,-2]],bright)
 // Twin brass ferrules with black enamel and punched rivets.
 shape([[-43,-6],[-28,-6,-6,-28],[-4,-15],[-14,-2,-37,3]],edge)
 shape([[-39,-5],[-16,-12,-7,-24],[-6,-20],[-16,-9,-38,-2]],bright)
 shape([[-19,24],[-9,21,-4,2],[3,7],[0,24,-12,29]],dark)
 shape([[-14,25],[-5,20,-2,6],[0,8],[-3,22,-12,26]],bright)
 shape([[18,7],[23,7],[32,23],[27,27]],dark)
 shape([[31,2],[40,-2,47,-16],[45,2,37,15]],bright)
 spot(46,-15,4.5,gilt);spot(47,-16,2,bright)
 g.save();g.translate(-26,-25);g.rotate(-.51)
 const band=[[-27,-4],[0,7,27,-4],[26,5],[0,17,-26,5]]
 shape(band,dark,5);shape(band,gilt)
 g.fillStyle=dark;g.strokeStyle=bright;g.lineWidth=3.2
 g.beginPath();g.ellipse(0,-4,26.7,7.6,0,0,Math.PI*2);g.fill();g.stroke()
 for(let i=0;i<8;i++){const u=(i-3.5)*6.43;spot(u,7-u*u*.008,1.28,edge)}
 g.restore()
 // The northern star above the mouth of the horn.
 shape([[17,-41],[21,-30],[31,-26],[21,-23],[17,-11],[13,-23],[3,-26],[13,-30]],bright)
 g.restore()
}
