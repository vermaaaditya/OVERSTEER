// The course is fixed for the lifetime of a scene (including its baked terrain).
export const circuit=new URLSearchParams(globalThis.location?.search).get('track')==='ember'
export const title=circuit?'EMBER RING':'FROSTPEAK'
export const bestKey=circuit?'ember-ring-v1':'frost-jolt1'
export const lap=1200
export const conditions=circuit?'CIRCUIT   ·   2 × 1.20 KM   ·   SNOW':'2.40 KM   ·   PACKED SNOW   ·   −8°C'
// Half a lap reverses every tangent, so integrating either half cancels the
// other exactly. Unwrapped yaw keeps steering and interpolation continuous.
export function ringHeading(s){
 const t=s*2*Math.PI/lap
 return t-.49*Math.sin(2*t)+.52*Math.sin(4*t)-.30*Math.sin(8*t)
}
export const ringGrade=s=>.036*Math.sin(s*2*Math.PI/lap)+.02*Math.sin(s*6*Math.PI/lap)
