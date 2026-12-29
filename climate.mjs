const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
// Six minutes per day. The race clock stops when the game is paused.
export function climate(seconds,nightStart,seed){
 const hour=((nightStart?23:17)+seconds/15)%24
 const height=-Math.cos(hour*Math.PI/12)
 const daylight=smooth((height+.22)/.54)
 const twilight=4*daylight*(1-daylight)
 // Each 40s region blends into its neighbour. Seed the intensity and wind,
 // with a clear interval between storm fronts.
 const interval=Math.floor(seconds/40),t=smooth((seconds%40-19)/21)
 const gust=i=>(Math.imul(seed^Math.imul(i+1,0x9e3779b1),0x85ebca6b)>>>0)/4294967296
 const phase=i=>i%4
 const rain=i=>phase(i)===1?.65+gust(i)*.35:phase(i)===2?.16:0
 const cloud=i=>phase(i)===1?.81:phase(i)===2?.83+gust(i)*.17:phase(i)===3?.18:0
 const blend=f=>f(interval)*(1-t)+f(interval+1)*t
 const wet=blend(rain),mist=blend(cloud)
 return {hour,height,daylight,twilight,wet,mist,lamps:Math.max(1-daylight,.68*mist)}
}
