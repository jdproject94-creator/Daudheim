"""Build the tiny original low-resolution transition-static sprite atlas."""
from pathlib import Path
from random import Random
from PIL import Image
W,H,FRAMES=288,162,12
rng=Random(300130)
# Muted phosphor/graphite palette; avoid a high-luminance full-screen flash.
colors=[(int(v*.95),v,int(v*.91)) for v in range(12,156,9)]
atlas=Image.new('P',(W,H*FRAMES))
atlas.putpalette([c for rgb in colors for c in rgb]+[0]*(768-len(colors)*3))
pixels=bytearray()
for frame in range(FRAMES):
    bands={rng.randrange(H):rng.choice((-3,-2,1,2,3)) for _ in range(14)}
    tear=(frame*23+17)%H
    for y in range(H):
        bias=bands.get(y,0)+bands.get(y-1,0)
        if (y-tear)%H<4: bias+=2
        if 5<=(y-tear)%H<9: bias-=2
        phase=rng.randrange(16)
        row=rng.randrange(-1,2)
        for x in range(W):
            # Fine noise with intermittent horizontal RF streaks.
            rf=rng.randrange(3,12)
            stripe=(1 if ((x+phase)//24)%2==0 else -1) if (y-tear)%H<9 else 0
            value=rf+bias+row+stripe
            pixels.append(max(0,min(len(colors)-1,value)))
atlas.frombytes(bytes(pixels))
atlas.save(Path(__file__).resolve().parent.parent/'dist'/'view-handoff.png',optimize=True,bits=4)
