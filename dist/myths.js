// Shared by the heightfield, forest, map and isolated inspection stage.
// Each coordinate is the walkable centre of the site.
const impressions={
 dial:'There’s a name and a pair of dates scratched into the brass. They’re exactly seven days apart.',
 loom:'The threads hang between three stone spindles. Up close, I can hear them humming like the Obelisk.',
 bones:'The ribs are big enough to walk under. Someone tied a clothesline to one of them and left a sock hanging there.',
 horn:'There’s a Mimir inventory stamp on the rim of the horn. I found three pairs of damaged ear protectors in the grass below.',
 keel:'The ship hangs above the ridge. I could hear waves underneath it, even this far from water.',
 well:'The water rises out of the well. At the top of the stream it breaks into pieces of blue glass.',
 serpent:'The surveyors painted metre marks on the serpent’s side. The rest of its body disappears under the ridge.'
}
export const myths=[
 ['dial','Máni’s Dial',-137,66,11,'A large brass dial with a series of rings around it.'],
 ['loom','Loom of the Norns',275,-300,11,'Three stone spindles draw thread through empty air.'],
 ['bones','Fáfnir’s Spine',-362,224,10,'A vaulted path beneath ribs too large for any fossil in Messel.'],
 ['horn','Gjallarhorn',1013,-82,11,'A copper horn rising through the trees. Its mouth faces the quarry.'],
 ['keel','Naglfar',745,713,13,'A burial ship riding the air above the wooded ridge.'],
 ['well','Mimir’s Well',-1020,-845,9,'Water climbs out of a spring and breaks into blue glass.'],
 ['serpent','Jörmungandr',-140,1313,13,'A great serpent vanishes beneath the southern ridge.']
].map(([id,name,x,z,radius,detail])=>({id:'myth-'+id,name,x,z,radius,detail,entry:impressions[id],kind:'myth'}))
