import {map,mud,coast} from './maps.mjs'
// Scene geometry, AI and navigation use a single immutable route for the race.
const params=new URLSearchParams(globalThis.location?.search)
export const circuit=params.get('track')==='ember'
export const dryTrack=map.id==='dry'||mud||coast
export const endless=!circuit&&params.get('mode')==='endless'
export const lap=1200
const requestedLaps=Number(params.get('laps'))
export const lapCount=circuit&&params.get('duel')!=='1'&&[2,3,5].includes(requestedLaps)?requestedLaps:circuit?2:1
export const totalLength=endless?Infinity:circuit?lap*lapCount:2400
const chosen=params.get('seed')
const fresh=()=>globalThis.crypto.getRandomValues(new Uint32Array(1))[0]||1
export const routeSeed=params.get('duel')==='1'?0:
 chosen!==null&&/^\d{1,10}$/.test(chosen)&&Number(chosen)<=4294967295?Number(chosen):
 typeof window!=='undefined'?fresh():0
export const title=map.title.toUpperCase()
export const bestKey=routeSeed||dryTrack||lapCount>2?'oversteer:v1:'+title+':'+lapCount+':'+routeSeed:circuit?'ember-ring-v1':'frost-jolt1'
export const conditions=circuit?'CIRCUIT   ·   '+lapCount+' × 1.20 KM   ·   SNOW':
 (endless?'ENDLESS':'2.40 KM')+'   ·   '+map.surface.toUpperCase()+(dryTrack?'':'   ·   −8°C')

// A private PRNG keeps road geometry independent of any scenery or particle draws.
export function makeRoute(seed){
 let state=seed>>>0
 function random(){
  state=(state+0x6d2b79f5)>>>0
  let t=Math.imul(state^(state>>>15),1|state)
  t^=t+Math.imul(t^(t>>>7),61|t)
  return ((t^(t>>>14))>>>0)/4294967296
 }
 const tau=Math.PI*2
 const phases=Array.from({length:12},()=>tau*random())
 const periods=[48+22*random(),25+10*random(),14+6*random()]
 const rate=.43/periods[0]+.47/periods[1]+.18/periods[2]
 // Bound yaw and curvature by construction. Forward progress along -Z always
 // exceeds 47% of distance travelled, preventing self-intersections.
 function mountain(s){
  const wave=.43*Math.sin(s/periods[0]+phases[0])+
   .47*Math.sin(s/periods[1]+phases[1])+.18*Math.sin(s/periods[2]+phases[2])
  // Long gentle roll-out at the start, with a flat tangent on the grid.
  const f=Math.max(0,Math.min(1,s/90))
  return wave*f*f*(3-2*f)*Math.min(1,.037/rate)
 }
 // All heading harmonics repeat at half a lap, but the linear term adds
 // pi. Opposite tangent vectors therefore cancel exactly when integrated.
 const a=.22+.26*random(),b=.32+.15*random(),c=.15+.14*random()
 const harmonic=t=>a*Math.sin(2*t+phases[3])+b*Math.sin(4*t+phases[4])+c*Math.sin(8*t+phases[5])
 const origin=harmonic(0)
 const loop=s=>{
  const t=s*tau/lap
  return t+harmonic(t)-origin
 }
 const hills=s=>.036*Math.sin(s*tau/lap+phases[6])+.02*Math.sin(s*3*tau/lap+phases[7])
 const descent=s=>.071+.025*Math.sin(s/63+phases[8])+.017*Math.cos(s/24+phases[9])
 const rolling=s=>.046*Math.sin(s/103+phases[10])+.024*Math.cos(s/37+phases[11])
 return {mountain,loop,hills,descent,rolling}
}
export const route=makeRoute(routeSeed)
export function ringHeading(s){
 if(routeSeed)return route.loop(s)
 const t=s*2*Math.PI/lap
 return t-.49*Math.sin(2*t)+.52*Math.sin(4*t)-.30*Math.sin(8*t)
}
export const ringGrade=s=>routeSeed?route.hills(s):.036*Math.sin(s*2*Math.PI/lap)+.02*Math.sin(s*6*Math.PI/lap)
