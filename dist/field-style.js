// Keep the PSX raster independent of the saved detail used without a print.
// These are ceilings. The frame budget and display size still win.
export const wobbleHeights=[360,540,720]
export const wobbleHeight=value=>wobbleHeights.includes(value)?value:540
export const printHeight=cfg=>cfg.softWobble?wobbleHeight(cfg.wobbleLines):cfg.coldPrint?240:0
export const printMode=cfg=>cfg.coldPrint?2:cfg.softWobble?1:0
// Cold Print is now a scenery sampling grid, not a compulsory low-resolution
// render target. Important silhouettes are retained at the finer raster;
// existing display size and adaptive pixel budget remain authoritative.
export const targetLines=cfg=>cfg.coldPrint?Math.max(540,cfg.softWobble?wobbleHeight(cfg.wobbleLines):cfg.lines||432):printHeight(cfg)||cfg.lines||432
export function coldGrid(cfg,w,h){
 const n=Math.min(h,printHeight(cfg)||h)
 return [Math.max(1,Math.round(w*n/h)),n]
}
