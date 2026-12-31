import {circuit,routeSeed,lapCount,dryTrack,bestKey} from './course.mjs'
import css from './phase3.css?inline'

const key=circuit?'oversteer:ember:career1':'oversteer:frostpeak:career1'
const today=()=>new Date().toISOString().slice(0,10)
const times=t=>Math.floor(Math.round(t*1000)/60000)+':'+(Math.round(t*1000)%60000/1000).toFixed(3).padStart(6,'0')
const challenges=[
 ['Summit sprint',105,'time'],['Clear line',130,'clean'],['Loose snow',125,'drift'],
 ['Ice breaker',100,'time'],['No contact',145,'clean'],['Hairpin hunter',135,'drift'],['Alpine rush',110,'time']
]
const rules={time:'Beat the clock',clean:'No impacts',drift:'Drift for 3 seconds'}
function mission(day){
 const [title,par,rule]=challenges[Math.floor(Date.parse(day)/86400000)%challenges.length]
 return {title,par,rule,description:rules[rule]+' · '+times(par)}
}
const valid=name=>typeof name==='string'&&/^[a-zA-Z0-9_-]{2,16}$/.test(name)
const validTime=n=>Number.isFinite(n)&&n>0&&n<86400
function read(name){try{return JSON.parse(localStorage.getItem(name))}catch{return null}}

export function initPhase3(stage={id:circuit?'ember':dryTrack?'dry':'snow',title:circuit?'Ember Ring':dryTrack?'Pinecrest':'Frostpeak'}){
 const factor=circuit?lapCount/2:stage.id==='mud'?115/95:1
 const daily=day=>{const goal=mission(day);goal.par*=factor;goal.description=rules[goal.rule]+' · '+times(goal.par);return goal}
 let title=stage.title
 const style=document.createElement('style')
 style.textContent=css
 document.head.append(style)
 const dialog=document.createElement('dialog')
 dialog.id='p3-dialog'
 dialog.setAttribute('aria-label',title+' race centre')
 dialog.innerHTML=`<div class="titlebar"><strong>${title}</strong><button aria-label="Close" data-action="close">×</button></div>
 <nav>${['daily','results','rankings','rewards'].map(id=>'<button data-tab="'+id+'">'+id+'</button>').join('')}</nav>
 <div class="contents"></div><div class="status" aria-live="polite"></div>`
 document.body.append(dialog)
 dialog.addEventListener('keydown',e=>e.stopPropagation())
 const $=sel=>dialog.querySelector(sel)
 const content=$('.contents'),status=$('.status')
 const previous=read(bestKey)
 const profile=read(key)||{count:validTime(previous?.time)?1:0,clean:0,history:[],wins:[],last:null}
 let history=profile.history,route='snow-1'
 function select(id){
  route=id;title=circuit?'Ember Ring · '+lapCount+' laps':stage.title
  $('.titlebar strong').textContent=title
  profile.boards??={}
  if(routeSeed||dryTrack||lapCount>2){
   route=bestKey
   history=profile.boards[route]??=[]
   const entries=Object.keys(profile.boards).filter(k=>k.startsWith('oversteer:v1:')&&k!==route)
   for(const k of entries.slice(0,-11))delete profile.boards[k]
  }else history=circuit||id==='snow-1'?profile.history:(profile.boards[id]??=[])
  board='device'
 }
 if(!routeSeed&&!history.length&&validTime(previous?.time))history.push({time:previous.time,day:'Previous best'})
 let attempt=today(),tab='daily',board='device',version=0,saved=true
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(profile))}catch{saved=false}}
 const line=(a,b)=>'<div class="line"><div>'+a+'</div><strong>'+b+'</strong></div>'
 const unlocked=(type,id)=>id===0||(
  type==='vehicle'?id===1&&(profile.wins.length>0||profile.count>=5):
  type==='livery'&&(id===1?profile.count>=1:id===2&&(profile.clean>0||profile.count>=3)))
 const rewards=[
  ['livery',1,'Summit livery','Finish a stage'],
  ['livery',2,'Pure livery','Finish without impacts or complete 3 runs'],
  ['vehicle',1,'Alpine RS','Beat a daily challenge or complete 5 runs']
 ]
 function finish({time,drift=0,impacts=0,race=null,lapTimes=[],splits=[],longest=0}){
  if(!validTime(time))return null
  const before=rewards.map(([type,id])=>unlocked(type,id))
  const goal=daily(attempt)
  const dailyWon=time<=goal.par&&(goal.rule==='clean'?impacts===0:goal.rule==='drift'?drift>=3:true)
  if(dailyWon&&!profile.wins.includes(attempt))profile.wins.push(attempt)
  profile.count++
  if(!impacts)profile.clean++
  const unlocks=rewards.filter(([type,id],i)=>!before[i]&&unlocked(type,id)).map(r=>r[2])
  const run={stage:stage.id,routeSeed,lapCount,dryTrack,circuit,title,lapTimes,splits,longest,time,drift,impacts,race,unlocks,dailyWon,day:attempt}
  profile.last=run
  history.push({time,day:attempt})
  history.sort((a,b)=>a.time-b.time)
  history.splice(10)
  save()
  return run
 }
 const raceText=value=>String(value).replace(/[^a-zA-Z ]/g,'')
 const hero=(k,t,s)=>'<div class="hero"><div class="eyebrow">'+k+'</div><h2>'+t+'</h2><p>'+s+'</p></div>'
 function render(){
  version++
  dialog.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab))
  status.textContent=saved?'':'Device storage unavailable. Progress lasts for this session.'
  const run=profile.last
  const day=today(),goal=daily(day)
  if(tab==='daily'){
   const complete=profile.wins.includes(day)
   content.innerHTML=hero('Daily challenge / '+day,goal.title,goal.description)+
    line('Today',complete?'<span class="ok">Complete ✓</span>':'Open')+
    line('Daily wins',profile.wins.length)+
    line('Daily reward',unlocked('vehicle',1)?'Alpine RS unlocked':'Unlock Alpine RS')+
    '<p>Every stage start counts. Finish within the target time'+(goal.rule==='clean'?' without hitting a bank':goal.rule==='drift'?' with at least three seconds of drift':'')+'. A new challenge starts at midnight UTC.</p>'+
    '<button class="primary" data-action="close">Back to stage</button>'
  }else if(tab==='rewards'){
   content.innerHTML=hero('Driver progress',profile.count+' finish'+(profile.count===1?'':'es'),profile.clean+' clean · '+profile.wins.length+' daily wins')+
    rewards.map(([type,id,title,desc])=>line(title+'<div class="muted">'+desc+'</div>',unlocked(type,id)?'<span class="ok">Ready ✓</span>':'Locked')).join('')+
    '<p class="muted">Equip unlocked items in the garage. Progress stays on this device.</p>'
  }else if(tab==='results'){
   if(!run){content.innerHTML=hero('Last run','Grid ready','Finish a stage to unlock your first result.');return}
   content.innerHTML=hero((run.title||'Frostpeak')+' / '+run.day,times(run.time),run.dailyWon?'Daily challenge complete':'Daily challenge missed')+
    (run.race?'<div class="eyebrow">AI race · ' +raceText(run.race.level)+'</div>'+run.race.rows.map((r,i)=>line('P'+(i+1)+' · '+raceText(r.name),r.time?times(r.time):Math.ceil(2400-r.s)+' m to go')).join(''):'')+
    (run.lapTimes||[]).map((t,i)=>line('Lap '+(i+1)+(run.lapTimes.length>1&&t===Math.min(...run.lapTimes)?' · FASTEST':''),times(t))).join('')+
    (run.splits||[]).map((t,i)=>line('CP '+(i+1),times(t))).join('')+
    line('Longest jump',(run.longest||0).toFixed(2)+' s')+
    line('Drift time',run.drift.toFixed(1)+' s')+line('Bank impacts',run.impacts)+
    (run.unlocks.length?line('Unlocked',run.unlocks.join(' · ')):'')+
    '<div class="actionbar"><button class="primary" data-action="share">Share result</button><button data-action="rank">View rankings</button></div>'
  }else{
   content.innerHTML='<div class="eyebrow">' +title+' / Top 10</div><div class="actionbar">'+
    (circuit||routeSeed||dryTrack?['device']:['device','world']).map(id=>'<button data-board="'+id+'" aria-pressed="'+(board===id)+'">'+id+'</button>').join('')+
    '</div><div id="p3-ranks"></div>'
   if(board==='device')$('#p3-ranks').innerHTML=history.map((r,i)=>line('<div class="rank">'+String(i+1).padStart(2,'0')+'</div>'+r.day,times(r.time))).join('')||'<p>Your first finish will appear here.</p>'
   else world()
  }
 }
 async function world(post){
  const requested=++version
  const box=$('#p3-ranks')
  box.innerHTML='<p>Loading world rankings…</p>'
  try{
   if(!/^https?:$/.test(location.protocol))throw Error()
   const response=await fetch('/api/leaderboard?route='+route,post?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(post)}:{cache:'no-store'})
   if(response.status===400){box.innerHTML='<p>This run could not be ranked.</p>';return}
   if(!response.ok)throw Error()
   const {rows}=await response.json()
   if(requested!==version)return
   if(!Array.isArray(rows))throw Error()
   box.innerHTML=rows.filter(r=>valid(r.name)&&validTime(r.ms/1000)).slice(0,10).map((r,i)=>line('<div class="rank">'+String(i+1).padStart(2,'0')+'</div>'+r.name,times(r.ms/1000))).join('')||'<p>No published runs yet.</p>'
   if(post)status.textContent='Run submitted. Each name keeps its fastest time.'
   const best=history[0]
   if(best)box.insertAdjacentHTML('beforeend','<p class="muted">Publish your alias and best time ('+times(best.time)+') to this public board. Times are player-reported.</p><form class="actionbar"><input aria-label="Driver alias" placeholder="DRIVER NAME" maxlength="16" pattern="[a-zA-Z0-9_\\-]{2,16}" required><button class="primary">Post time</button></form>')
  }catch{
   if(requested===version)box.innerHTML='<p>The world board is offline. Your device leaderboard is still available.</p>'
  }
 }
 function open(next='daily'){
  tab=next==='leaderboard'?'rankings':next
  if(!dialog.open)dialog.showModal()
  render()
 }
 async function share(){
  const run=profile.last
  if(!run){open('results');return}
  const msg='Oversteer • '+(run.title||'Frostpeak')+' in '+times(run.time)+' • '+run.drift.toFixed(1)+'s drifting • '+run.impacts+' impacts. Can you beat it?'
  const url='https://oversteer-five.vercel.app/?track='+(run.stage||(run.circuit?'ember':run.dryTrack?'dry':'snow'))+'&seed='+(Number(run.routeSeed)||0)+'&laps='+(Number(run.lapCount)||1)
  try{
   if(navigator.share){await navigator.share({title:'Oversteer',text:msg,url});return}
   await navigator.clipboard.writeText(msg+' '+url)
   if(!dialog.open)open('results')
   status.textContent='Result and game link copied.'
  }catch(error){
   if(error.name==='AbortError')return
   open('results')
   status.innerHTML='<textarea readonly aria-label="Result to copy"></textarea>'
   $('textarea').value=msg+' '+url
   $('textarea').select()
  }
 }
 dialog.onsubmit=e=>{
  e.preventDefault()
  const name=$('input').value.trim()
  if(valid(name))world({name,ms:Math.round(history[0].time*1000)})
 }
 dialog.onclick=e=>{
  const {action,tab:next,board:which}=e.target.dataset
  if(next)open(next)
  if(which){board=which;render()}
  if(action==='close')dialog.close()
  if(action==='share')share()
  if(action==='rank')open('rankings')
 }
 return {select,open,start(){attempt=today()},finish,share,getRun:()=>profile.last,isUnlocked:unlocked,dailySummary:()=>daily(today()).description}
}