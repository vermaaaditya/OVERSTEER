import {endless,routeSeed,route} from './course.mjs'
// Distances in metres along the same centreline for both surfaces.
export const jumps=[382,724,1126,1765,2102]
const ramps=[.093,.1,.118,.097,.09]
const bumps=[106,123,307,512,649,811,965,983,1040,1292,1371,1500,1515,1660,1903,2058,2225,2340]
const baseGrade=endless?route.rolling:routeSeed?route.descent:s=>.071+.025*Math.sin(s/63)+.017*Math.cos(s/24)

// Build a compact height profile once. A ramp eases into a straight incline,
// arcs across the lip and blends back onto the original surface without a step.
const relief=new Float64Array(2521)
function ramp(t){
 if(t< -8)return (t+14)**2/12
 if(t<0)return 11+t
 if(t<5)return 11+t-.2*t*t
 if(t<11)return 16-t
 return (21-t)**2/20
}
for(const [i,lip] of jumps.entries()){
 for(let t=-14;t<=21;t++)relief[lip+30+t]+=ramps[i]*ramp(t)
}
for(const [i,s] of bumps.entries()){
 const half=5+i%3,depth=(i%4===1?-.069:.073)+.011*(i%3)
 for(let t=-half;t<=half;t++)relief[s+30+t]+=.5*depth*(1+Math.cos(Math.PI*t/half))
}
// One jump per 400 m. Prefer the straightest approach and landing.
const features=new Array(16)
export function section(s){
 const id=Math.floor(s/400),slot=id&15
 if(features[slot]?.id===id)return features[slot]
 const start=id*400
 let best=Infinity,lip
 for(let x=start+136;x<=start+292;x+=12){
  let cost=0
  for(let t=-8;t<=48;t+=4)cost+=Math.abs(route.mountain(x+t)-route.mountain(x+t-4))
  if(cost<best){best=cost;lip=x}
 }
 const hash=Math.imul(id^routeSeed,0x9e3779b1)>>>0
 return features[slot]={id,lip,angle:.095+.026*(hash/4294967296),bump:start+46+(hash%33)}
}
function ripple(t,w,a){return Math.abs(t)<w?a*(1+Math.cos(Math.PI*t/w))*.5:0}
function height(s){
 if(endless){
  const {lip,angle,bump}=section(s),t=s-lip
  if(t>=-14&&t<=21)return ramp(t)*angle
  return ripple(s-bump,7,.098)+ripple(s-bump-19,6,-.074)+ripple(s-lip-67,8,.12)
 }
 const i=Math.floor(s)+30,t=s-Math.floor(s)
 return (relief[i]||0)*(1-t)+(relief[i+1]||0)*t
}
// The renderer integrates this grade at the centre of each 1 m strip.
// Positive grade indicates descent. Roll and pitch use the same profile.
export function grade(s){
 return baseGrade(s)+height(s-.5)-height(s+.5)
}
export function roadDrop(s,end){
 return (end-s)*baseGrade((s+end)*.5)+height(s)-height(end)
}
export function takeoff(s,end,velocity){
 if(velocity<14)return false
 if(endless){const {lip,angle}=section(s);return s<lip&&lip<=end&&velocity*velocity*.4*angle>9.81}
 for(let i=0;i<jumps.length;i++){
  // Lose contact only if the lip bends away faster than gravity.
  if(s<jumps[i]&&jumps[i]<=end)return velocity*velocity*.4*ramps[i]>9.81
 }
 return false
}

// Ease steering demand over each takeoff and its landing area. Warping
// the sample distance instead of the angle keeps curvature continuous.
export function sprintHeading(s){
 let u=s
 for(const lip of jumps){
  if(s<lip-20)break
  const f=Math.min(1,(s-lip+20)/60)
  u-=35*f*f*(3-2*f)
 }
 return route.mountain(u)
}
