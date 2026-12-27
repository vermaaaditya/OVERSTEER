import fs from 'node:fs'
import vm from 'node:vm'
const main=fs.readFileSync('main.js','utf8'),stage=fs.readFileSync('stage.js','utf8')
const context={console}
vm.runInNewContext(`
const {sin,cos}=Math
${stage.match(/const heading=.*/)[0]}
const fmt=String,keys=new Set(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), $=()=>({}), show=m=>mode=m
let saved,pb=null,localStorage={setItem:(_,v)=>saved=JSON.parse(v)}
${main.match(/let mode=.*/)[0]}
${main.slice(main.indexOf('const step'),main.indexOf('let last'))}
for(let target of [19,24,30,37]){
 mode='run';s=x=v=steer=time=0;yaw=travel=heading(0);trace=[]
 let hits=0
 for(let i=0;i<24000&&mode==='run';i++){
 keys.clear()
 if(v<target)keys.add('KeyW')
 let turn=heading(s+v*.38)-yaw-x*.083-(travel-heading(s))*.25
 if(Math.abs(turn)>.008)keys.add(turn>0?'KeyD':'KeyA')
 const prev=v;tick();if(prev-v>1)hits++
 }
 console.log(target,mode,time,hits,saved?.trace.length)
 if(mode!=='finish'||!saved)throw Error('finish failed')
}
`,context)
