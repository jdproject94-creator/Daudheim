// Local only. Initialize Core before Studio, and use the same Dataverse
// module for the project and Studio's reactive view of its properties.
export {createTimeline} from './timeline.js'
import module from '@theatre/studio'
const studio=module.default??module
export function initialize(){
 studio.initialize({persistenceKey:'daudheim-homecoming-v49',usePersistentStorage:true})
 return {
  show(lens){studio.ui.restore();studio.setSelection([lens])},
  hide(){studio.ui.hide()},
  export(id){return studio.createContentOfSaveFile(id)}
 }
}
