// Order shared by survey profiles, the sound bank and the visual pool.
export const wunderNames=['Blitz','Kiln','Galdr','Webb','Krank','Wirbel','Nadel','Rekrut']
const old=['Arc bloom','Ember well','Gravity fault','Nattvev','Caustic bank','Gallows wind','Needle storm','Drumhead']
const rename=new Map(old.map((name,i)=>[name.toLowerCase(),wunderNames[i]]))
rename.set('wire ghost','Webb')
rename.set('fire gut',wunderNames[1])
const former=new RegExp('\\b(?:'+[...rename.keys()].join('|')+')\\b','gi')
export function wunderText(text){
 return text.replace(former,m=>rename.get(m.toLowerCase()))
  .replace(/\ban Undr\b/g,'a Wunder').replace(/\bAn Undr\b/g,'A Wunder')
  .replace(/\bUndrs?\b(?= (?:out|are|from forming|and the artifacts|can burn|nearby and))/g,'Wunders')
  .replace(/\bUndrs\b/g,'Wunders').replace(/\bUndr\b/g,'Wunder')
}
export function wunderViewerId(id){
 if(typeof id!=='string'||!id.startsWith('artifact-'))return id
 const name=rename.get(id.slice(9).replaceAll('-',' '))
 return name?'artifact-'+name.toLowerCase().replaceAll(' ','-'):id
}
