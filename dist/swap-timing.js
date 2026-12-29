// Keep the HUD fade in sync with the handoff without loading the hand rigs.
export const swapDuration=5.8
export const cutOut=5.55,cutBack=5.59
export const swapLight=t=>Math.min(1,t/.21,Math.max(0,(cutOut-t)/.22,(t-cutBack)/(swapDuration-cutBack)))
export const swapCaption=t=>t>=.25&&t<3?'Here’s a fresh tape. Bring it back when you’ve got something worth showing us.':''
