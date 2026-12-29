"""Pack Blender exports into the game's web assets. Usage: python3 art/pack.py OUTPUT [pm knife ...]
Every web rig is a gzip-compressed GLB with a secondary buffer for identical
glove, cuff and pose data. Per-model AO and the timeline stay with each weapon.
"""
from pathlib import Path
import gzip, sys, json, struct

dest=Path(__file__).resolve().parent.parent/'dist'/'forge'
dest.mkdir(parents=True,exist_ok=True)
src=Path(sys.argv[1])
keys=sys.argv[2:] or 'knife falcon vektor grom berkut jackal wraith volk lynx ulf norn brine kestrel lance rook eiger'.split()
def aligned(data):
 return data+b'\0'*(-len(data)%4)
def emit(key,data):
 (dest/(key+'.bin')).write_bytes(gzip.compress(bytes(data),compresslevel=8,mtime=0))
def read(id):
 buf=(src/(id+'.glb')).read_bytes()
 n,=struct.unpack_from('<I',buf,12)
 root=json.loads(buf[20:20+n]);raw=buf[28+n:]
 assert all('byteStride' not in v for v in root['bufferViews'])
 return root,[raw[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in root['bufferViews']]
shared=bytearray()
ref,views=read('pm')
lookup={}
for mesh in ref['meshes']:
 if mesh['name'] not in ['Left','Right','SleeveL','SleeveR']:continue
 p=mesh['primitives'][0]
 for ix in [p['indices'],*p['attributes'].values(),*(v for t in p.get('targets',[]) for v in t.values())]:
  blob=views[ref['accessors'][ix]['bufferView']]
  if blob in lookup:continue
  lookup[blob]=len(shared);shared.extend(aligned(blob))
# Re-use the reference PM buffers for incremental animation builds.
if len(sys.argv)>2:
 assert bytes(shared)==gzip.decompress((dest/'gloves.bin').read_bytes()),'Rebuild all assets after changing shared hand geometry'
else:emit('gloves',shared)
for id in keys:
 if id=='pm':continue # shared glove source only, the live KBP-9 is built in JS
 doc,views=read(id)
 doc['buffers'].append({'uri':'gloves.bin','byteLength':len(shared)})
 payload=bytearray()
 for i,blob in enumerate(views):
  view=doc['bufferViews'][i]
  if blob in lookup:view.update(buffer=1,byteOffset=lookup[blob])
  else:
   view.update(byteOffset=len(payload));payload.extend(aligned(blob))
 doc['buffers'][0]['byteLength']=len(payload)
 j=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()
 j+=b' '*(-len(j)%4)
 data=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(payload),len(j),0x4e4f534a)+j+struct.pack('<II',len(payload),0x004e4942)+payload
 emit(id,data)
print('Packed',len(keys),'weapons,',sum(p.stat().st_size for p in dest.glob('*.bin')),'bytes')
