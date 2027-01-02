// Saved numeric choices are validated before either game UI or mesh generation.
export const hairNames=[
 ['Classic side part','French crop','Slicked back','Messy fringe','Textured quiff','Mid-length shag','Buzz cut','Top knot','Wavy flow','Curtain cut','Shaved'],
 ['Classic bob','Pixie cut','Messy bun','Braided crown','Long wavy flow','French braid','Half-up / half-down','Curtain bangs & shag','High ponytail','Short wavy chop','Shaved']
]
export const looks={
 gender:['Man','Woman'],face:Array.from({length:8},(_,i)=>'Face 0'+(i+1)),
 eyes:['Blue','Grey','Green','Hazel','Amber','Brown','Deep brown'],hair:hairNames[0],color:['Chestnut','Flax','Ash blond','Copper','Black','Silver','Dark brown','Auburn'],
 beard:['Clean shaven',"Five o’clock shadow",'Short boxed','Full natural','Goatee','Balbo','Verdi','Rugged full'],
 mustache:['None','Pencil','Chevron','English','Horseshoe','Handlebar','Walrus'],
 toneIndex:['Face default','Pale','Light','Tan','Umber','Brown','Deep'],
 helmetStyle:['Patrol','Respirator'],coat:['Midnight','Slate','Spruce'],helmet:['Match body','Midnight','Slate','Spruce'],start:['Warden','Ranger','Medic']
}
export const colors=[0x654536,0xd2ae79,0x9b8262,0xab5930,0x282321,0xbdb6aa,0x433028,0x713b27]
export const skinTones=[undefined,0xd9bca7,0xc49d86,0xb88869,0x98664b,0x794d39,0x55392e]
const tones=[
 [0xc2a594,0xb7927f,0xc8ac9b,0xb79a88,0xb99981,0xba926d,0xa97b61,0x845843],
 [0xc6ae9e,0xb7927d,0xc3ad9e,0xcaab99,0xb29885,0xb69372,0x9d7357,0x83573c]
]
export function skinColor(p){
 return skinTones[p?.toneIndex]??tones[p?.gender===1?1:0][p?.face]
}
export const irises=[0x5d849d,0x879599,0x648159,0x8c6c3d,0xb67942,0x69422a,0x35261d]
export const dyes=[0x252d3b,0x35425b,0x525c47]
export const kits=[
 'Field Operative gear and StK-47. 100 spare rounds and 3 scrap for one workshop fitting.',
 'Field Operative gear and StK-47. 100 spare rounds and an extra ration.',
 'Field Operative gear and StK-47. 70 spare rounds and two extra trauma kits.'
]
export const cleanName=v=>String(v??'').normalize('NFC').replace(/[^\p{L}\p{M}0-9 ’.'-]/gu,'').trim().replace(/\s+/g,' ').slice(0,24)
export function identity(source){
 const out={name:cleanName(source?.name)||'Operative',faction:source?.faction==='Draugr'?'Draugr':'Merc',
  nameMode:source?.nameMode==='callsign'?'callsign':'full',otherName:cleanName(source?.otherName)}
 for(const [k,a] of Object.entries(looks))out[k]=a[source?.[k]]!=null&&Number.isInteger(source[k])?source[k]:k==='coat'||k==='beard'&&!source?1:0
 if(out.gender)out.beard=out.mustache=0
 else if(source?.mustache==null&&out.beard>1)out.mustache=2
 out.edition=69
 return out
}
export function portraitName(info){
 const {name,nameMode}=identity(info)
 return nameMode==='callsign'?name:name.split(' ')[0]
}
export function assignKit(p,draft){
 p.identity=identity(draft)
 Object.assign(p.gear,{hood:'hood',vest:'vest',pack:null})
 if(p.identity.start===0)p.scrap+=3
 if(p.identity.start===1)p.ration++
 if(p.identity.start===2){p.kit+=2;p.m43=Math.max(0,p.m43-30)}
}
