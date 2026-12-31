// Shared by the route generator, physics, stage renderer and event menus.
export const maps=[
 {id:'snow',title:'Frostpeak',surface:'Packed snow',scenery:'alpine',weather:'snow',light:'winter',formats:['sprint','endless'],duel:true},
 {id:'dry',title:'Pinecrest',surface:'Asphalt',scenery:'pine',weather:'rain',light:'summer',formats:['sprint','endless']},
 {id:'ember',title:'Ember Ring',surface:'Snow',scenery:'wind farm',weather:'clear',light:'sunset',formats:[2,3,5],duel:true},
 {id:'mud',title:'Blackwater',surface:'Mud + lake',scenery:'woodland',weather:'rain',light:'overcast',formats:['sprint','endless']},
 {id:'coast',title:'Azure Coast',surface:'Coastal asphalt',scenery:'cliffs',weather:'rain',light:'golden',formats:['sprint','endless']}
]
const selected=new URLSearchParams(globalThis.location?.search).get('track')
export const map=maps.find(m=>m.id===selected)||maps[0]
export const mud=map.id==='mud',coast=map.id==='coast'
export const lakeCenter=s=>Math.floor(s/2400)*2400+1200
export function depth(s){
 const d=Math.abs(s-lakeCenter(s))
 return mud&&d<60?.33*(.5+.5*Math.cos(Math.PI*d/60)):0
}
export const bridge=s=>mud&&s%2400>=550&&s%2400<610
export const tunnel=s=>coast&&((s%2400>=665&&s%2400<840)||(s%2400>=1720&&s%2400<1870))
