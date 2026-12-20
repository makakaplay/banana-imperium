import {romanTarget} from './roman-quests.js'
// A local map preference, not part of a shared save. Either player may
// follow a different commission while advancing a common story.
const focus=new WeakMap()
export function focusedQuest(api){return focus.get(api)}
export function followRoman(api,id,manual=false){
 const point=romanTarget(api.state,id,api.time,api.position)
 if(!point){if(focus.get(api)===id)focus.delete(api);return}
 focus.set(api,id)
 if(manual)api.mark(point)
 else api.trackRoman?.(point)
}
