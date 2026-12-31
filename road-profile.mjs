import {endless,routeSeed,route} from './course.mjs'
import {mud,coast,lakeCenter,depth,bridge,tunnel} from './maps.mjs'

// Avoid takeoffs and landing zones under roofs, on the wooden bridge or in the lake.
function clearLip(s){
 if(mud&&Math.abs(s-lakeCenter(s))<150)return false
 for(let t=-18;t<=70;t+=11)if(bridge(s+t)||tunnel(s+t))return false
 return true
}
// Distances in metres along the same centreline for both surfaces.
export const jumps=[382,724,1126,1765,2102].filter(clearLip)
const ramps=[.093,.1,.118,.097,.09]
const bumps=[106,123,307,512,649,811,965,983,1040,1292,1371,1500,1515,1660,1903,2058,2225,2340]
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Use the same continuous lake bed and water level in rendering and tyre physics.
function mudGrade(s){
 const bank=Math.abs(s-lakeCenter(s))
 const land=ease((bank-70)/52)
 return land*(route.rolling(s)*.68+.008*Math.sin(s/4.3)+.011*Math.sin(s/1.87))
}
// Integrating this profile gives a maximum 3.4 m excursion from datum.
const coastGrade=s=>.029*Math.cos(s/86)+.027*Math.cos(s/32)
const baseGrade=mud?mudGrade:coast?coastGrade:endless?route.rolling:routeSeed?route.descent:s=>.071+.025*Math.sin(s/63)+.017*Math.cos(s/24)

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
 let best=Infinity,lip=Infinity
 for(let x=start+136;x<=start+292;x+=12){
  if(!clearLip(x))continue
  let cost=0
  for(let t=-8;t<=48;t+=4)cost+=Math.abs(rawHeading(x+t)-rawHeading(x+t-4))
  if(cost<best){best=cost;lip=x}
 }
 const hash=Math.imul(id^routeSeed,0x9e3779b1)>>>0
 return features[slot]={id,lip,angle:.095+.026*(hash/4294967296),bump:start+46+(hash%33)}
}
function ripple(t,w,a){return Math.abs(t)<w?a*(1+Math.cos(Math.PI*t/w))*.5:0}
function reliefAt(s){
 if(endless){
  const {lip,angle,bump}=section(s),t=s-lip
  if(t>=-14&&t<=21)return ramp(t)*angle
  return ripple(s-bump,7,.098)+ripple(s-bump-19,6,-.074)+ripple(s-lip-67,8,.12)
 }
 const i=Math.floor(s)+30,t=s-Math.floor(s)
 return (relief[i]||0)*(1-t)+(relief[i+1]||0)*t
}
function height(s){
 if(!mud)return reliefAt(s)
 const bank=Math.abs(s-lakeCenter(s))
 // Uninterrupted flat water plane from lip to lip, plus 5 cm raised banks.
 if(bank<=60)return -depth(s)
 if(bank<70)return .025*(1-Math.cos((bank-60)*Math.PI/10))
 return .05+reliefAt(s)*ease((bank-70)/30)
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

// Adjust the sampling speed rather than clamping yaw at a feature boundary.
// The integral of the smoothstep derivative keeps each crossing approach C1.
function slowZone(s,center,radius,edge){
 const a=Math.abs(s-center),x=Math.min(1,Math.max(0,(a-radius)/edge))
 const removed=Math.min(radius,a)+edge*(x-x**3+.5*x**4)
 return s-(radius+edge*.5)-Math.sign(s-center)*removed
}
function rawHeading(s){
 if(mud){
  const center=lakeCenter(s),cycle=(center-1200)/2400
  const u=slowZone(s,center,83,68)-234*cycle
  return route.mountain(u*.88)*.94
 }
 if(coast)return route.mountain(.89*s+24*Math.sin(s/95))*1.04
 return route.mountain(s)
}
export const endlessHeading=rawHeading
// Ease steering demand over each takeoff and its landing area. Warping
// the sample distance instead of the angle keeps curvature continuous.
export function sprintHeading(s){
 if(mud)return rawHeading(s)
 let u=s
 for(const lip of jumps){
  if(s<lip-20)break
  const f=Math.min(1,(s-lip+20)/60)
  u-=35*f*f*(3-2*f)
 }
 return rawHeading(u)
}
