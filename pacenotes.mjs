import {heading} from './physics.mjs'

// Divide the centreline at changes in curvature. Ignore barely perceptible
// corrections, and find the high-curvature portion of each long sweeper.
export const turns=[]
let start=0,peak=0,apex=0
for(let m=1;m<=2400;m++){
 const bend=heading(m)-heading(m-1)
 if(Math.abs(bend)>peak){peak=Math.abs(bend);apex=m}
 if(m<2400&&bend*(heading(m+1)-heading(m))>=0)continue
 const degrees=(heading(m)-heading(start))*180/Math.PI
 const size=Math.abs(degrees)
 if(size>=14){
  let entry=start
  while(entry<apex-10&&Math.abs(heading(entry+1)-heading(entry))<peak*.38)entry++
  const kind=size>=85?'sharp':size>=45?'medium':'easy'
  const side=degrees>0?'RIGHT':'LEFT'
  turns.push({entry,apex,exit:Math.min(m,apex+11),kind,side,label:(kind==='sharp'?'SHARP ':kind==='easy'?'EASY ':'')+side})
 }
 start=m;peak=0
}
turns.push({entry:2400,apex:2400,exit:Infinity,kind:'finish',label:'FINISH'})

export function cue(s){
 const index=turns.findIndex(t=>t.exit>=s)
 const turn=turns[index]
 return {turn,next:turns[index+1],distance:Math.max(0,Math.ceil(turn.entry-s))}
}
