import assert from 'node:assert/strict'
import {cue,turns} from './pacenotes.mjs'
import {heading} from './physics.mjs'

assert.equal(cue(0).turn.label,'RIGHT')
assert.equal(cue(210).turn.label,'SHARP LEFT')
assert.equal(cue(280).turn.label,'SHARP RIGHT')
assert.equal(cue(885).turn.label,'SHARP LEFT')
assert.equal(cue(952).turn.label,'SHARP RIGHT')
assert.equal(cue(2400).turn.label,'FINISH')
for(const t of turns.slice(0,-1)){
 assert.equal(cue(t.apex).turn,t)
 assert.equal(cue(t.apex).distance,0)
 const dir=heading(t.apex+3)-heading(t.apex-3)
 assert.equal(t.side,dir>0?'RIGHT':'LEFT')
}
for(let s=1;s<2400;s++){
 const a=cue(s-1),b=cue(s)
 if(a.turn===b.turn)assert.equal(b.distance,Math.max(0,a.distance-1))
 else assert.equal(a.next,b.turn)
}
console.log('Navigation checked at every metre across',turns.length-1,'turns.')
