// The rifle sweep expires at 141 m. Keep a live, damageable actor beyond
// that last step, even with the scope lowered. The extra streaming margin
// absorbs movement between population ticks and small offsets from a post.
export const liveRange=164,releaseRange=174
// Exponential fog already includes the optical compensation in land.update.
// Stop returning IDs at ~7% transmittance, before the figure disappears.
export const idRange=(zoom,fog)=>Math.min(118+250*zoom,1.64/(fog||.011))
// A camp is culled by its centre, but a vendor may be at the edge.
export const campRange=(zoom,fog)=>idRange(zoom,fog)+30
