import {guns,stkTactical} from './arsenal.js'

// Contact times are authored in seconds. The simulation supplies normalized
// progress, so faster handling also advances the sound without a second clock.
const exchange=[
 [.16,'reach'],[.48,'release'],[.526,'scrape'],[.82,'pouch'],
 [1.36,'reach'],[1.63,'seat'],[1.75,'slap']
]
const track=(length,...tail)=>exchange.concat(tail).map(([t,name])=>[t/length,name])
export const stkHandling={
 action:'stk',cues:track(stkTactical,[1.94,'reach']),
 emptyCues:track(guns.stk47.reload,[1.96,'reach'],[2.12,'pull'],[2.28,'snap'],[2.52,'reach'])
}
