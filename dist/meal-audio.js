import {loadStrip} from './provision-cuts.js'

// Two takes per contact. Pan only the material in the hands, never
// chewing or swallowing. Durations are measured on the mastered strip.
export const cuts=[
 ['sleeve0',370],['sleeve1',460],
 ['fold0',430],['fold1',380],
 ['rip0',490],['rip1',510],
 ['slide0',620],['slide1',580],
 ['rye0',690],['rye1',640],
 ['roll0',610],['roll1',610],
 ['rim0',490],['rim1',520],
 ['broth0',520],['broth1',500],
 ['oats0',500],['oats1',540],
 ['taste0',460],['taste1',490],
 ['finish0',450],['finish1',460]
]
export function loadMeals(ctx,bank){
 return loadStrip(ctx,bank,import.meta.url,'meals',cuts)
}
export const mealPan={fold:-.13,rip:.05,slide:-.08,rim:-.08,broth:-.07,oats:-.07}
