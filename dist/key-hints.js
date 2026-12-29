import {keyName} from './hotkeys.js'

// Keyboard hints follow the local input settings, independently of the
// loaded character. Headless views use the same factory layout.
let current
export function useKeyHints(bindings){current=bindings}
export const hint=code=>keyName(current?.[code]??code)

// Item definitions predate the settings page and are built once at import.
// Substitute their keyboard instructions only when the item is displayed.
export function itemHelp(text){
 return text?.replace(/Press ([15R]) to /g,(_,id)=>'Press '+hint(id==='R'?'KeyR':'Digit'+id)+' to ')
}
