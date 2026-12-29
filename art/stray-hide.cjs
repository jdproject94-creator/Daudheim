// node art/stray-hide.cjs /path/to/1344x756-turnaround.webp
// Build the dog's indexed albedo atlas from the supplied four-view painting.
const panels={
 flank:[284,216,746,696,0,0,.345],front:[80,164,278,711,162,0,.30],
 back:[789,221,892,568,224,0,.30],face:[110,164,249,348,0,169,.47],
 skull:[284,216,430,374,68,169,.53],rump:[756,346,860,718,224,107,.29],
 chest:[105,314,255,497,149,169,.46]
}
require('./pelt-atlas.cjs')(panels,require('node:path').resolve(__dirname,'../dist/stray-coat.js'),'stray-hide.cjs').catch(e=>{console.error(e);process.exitCode=1})
