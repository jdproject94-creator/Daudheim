// The two study prints share one final color pass. Keep the user's normal
// pixel-detail choice intact while a preset controls the render target.
export const printHeight=cfg=>cfg.softWobble?360:cfg.coldPrint?240:0
export const printMode=cfg=>cfg.coldPrint?2:cfg.softWobble?1:0
export const targetLines=cfg=>printHeight(cfg)||cfg.lines||432
