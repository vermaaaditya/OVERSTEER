import {circuit,lap,lapCount,endless} from './course.mjs'
const row=[[42,0],[234,-2],[455,2],[676,0],[857,-2],[1060,2]]
export const bottles=endless?[]:circuit?Array.from({length:lapCount},(_,i)=>row.map(([s,x])=>[s+i*lap,x])).flat():
 [...row,[1280,-1],[1485,2],[1660,0],[1890,-2],[2100,1],[2290,0]]

export function activate(d){
 if(!d.charges||d.boost>0||d.v<1)return false
 d.charges--
 d.boost=1.65
 return true
}
export function collect(d,previous){
 for(const [s,x] of bottles){
  if(previous<s&&s<=d.s&&Math.abs(d.x-x)<1.38&&d.charges<2){
   d.charges++
   return true
  }
 }
 return false
}
