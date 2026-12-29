import {m01Pool} from './daudheim-pool.mjs'
export const catalog={
 gender:['Male','Female'],face:['Nordic','Scarred','Mediterranean','Veteran','Steppe I','Steppe II','West African','Freckled'],
 hair:['Shaved','Crew cut','Side part','Brushed back','Tight coils','Receding','Broken fringe','Swept fade','Curtains'],
 beard:['None','Stubble','Short full','Chin beard','Boxed','Mutton chops','Heavy full','Van Dyke'],
 mustache:['None','Natural','Chevron','Horseshoe','Pencil','Walrus','Handlebar'],
 hairColor:['Black','Dark brown','Chestnut','Ash blond','Copper','Iron grey','Silver'],
 eyes:['Dark brown','Hazel','Grey green','Steel blue','Slate grey']
}
catalog.womenHair=[...catalog.hair.slice(0,6),'Long center part','Long waves','Long fringe']
export const pool=m01Pool(catalog)
