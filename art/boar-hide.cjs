// node art/boar-hide.cjs /path/to/1344x756-turnaround.webp
// Texture islands preserve the distinct shoulder and haunch scars on each flank.
const panels={
 side:[32,306,405,578,0,0,.49],
 right:[440,356,661,575,0,137,.52],
 face:[832,309,997,529,117,135,.54],
 rear:[1094,330,1256,522,184,0,.43],
 ivory:[935,366,1025,478,211,136,.48]
}
require('./pelt-atlas.cjs')(panels,require('node:path').resolve(__dirname,'../dist/boar-coat.js'),'boar-hide.cjs').catch(e=>{console.error(e);process.exitCode=1})
