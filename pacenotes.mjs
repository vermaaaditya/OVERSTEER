import {heading} from './physics.mjs'
import {endless,totalLength} from './course.mjs'

// Divide the centreline at changes in curvature. Ignore barely perceptible
// corrections, and find the high-curvature portion of each long sweeper.
export const turns=[]
function sample(from,to){
 turns.length=0
 let start=from,peak=0,apex=from
 let prev=heading(from),next=heading(from+1)
 for(let m=from+1;m<=to;m++){
  const bend=next-prev
  prev=next;next=heading(m+1)
  if(Math.abs(bend)>peak){peak=Math.abs(bend);apex=m}
  if((endless||m<to)&&bend*(next-prev)>=0)continue
  const degrees=(prev-heading(start))*180/Math.PI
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
 if(!endless)turns.push({entry:to,apex:to,exit:Infinity,kind:'finish',label:'FINISH'})
}
const straight={kind:'straight',label:'STRAIGHT',apex:-1}
let windowAt=-1
if(!endless)sample(0,totalLength)

export function cue(s){
 if(endless&&(windowAt<0||s<windowAt||s>=windowAt+320)){
  // Include earlier bends to preserve a turn already in progress.
  windowAt=Math.floor(s/320)*320
  sample(Math.max(0,windowAt-360),windowAt+960)
 }
 const index=turns.findIndex(t=>t.exit>=s)
 if(index<0)return {turn:straight,distance:0}
 const turn=turns[index]
 return {turn,next:turns[index+1],distance:Math.max(0,Math.ceil(turn.entry-s))}
}
