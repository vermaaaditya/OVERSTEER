import {map,maps,mud,coast} from './maps.mjs'
import css from './release.css?inline'
const $=id=>document.getElementById(id)
const palettes=[
 ['#4688b9','#fed6ab','#759bb1','#e9f6ff','#91b3c8'],
 ['#59adcb','#ffe5a1','#426f62','#758b49','#303845'],
 ['#9f6486','#ffac5e','#854e56','#dbcbd6','#596680'],
 ['#516d7a','#adc99a','#314b3e','#503929','#916246'],
 ['#117db0','#ffe391','#387685','#caa471','#4a4856']
]
function illustration(i){
 const [a,b,c,d,e]=palettes[i]
 const trees=Array.from({length:22},(_,k)=>{
  const x=k*16,h=12+(k*31)%39
  return '<path fill="#0b2636" opacity=".86" transform="translate('+x+' '+(72+Math.abs(k-10)*2)+')" d="M-9 0L0 -'+h+' 9 0Z"/>'
 }).join('')
 const water='<path fill="'+(i===4?'#268bad':'#6d928a')+'" d="M0 62H320V102H0Z"/><path stroke="#ffe1a7" stroke-width="2" d="M206 71h37m-48 5h41m-14 6h30"/>'
 const towers=[66,104,251].map(x=>'<path fill="#faf6ec" transform="translate('+x+' 47)" d="M-2 38L0 0 2 38ZM0 0L-20 -17 -4 -7 0 0 24 -11 8 0 0 0 -5 26 -5 9Z"/>').join('')
 return '<svg viewBox="0 0 320 128" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky'+i+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset=".65" stop-color="'+b+'"/></linearGradient></defs><path fill="url(#sky'+i+')" d="M0 0H320V128H0Z"/><circle fill="#fff3c4" cx="225" cy="50" r="21"/><path fill="'+c+'" d="M0 47L31 20 83 51 131 9 190 64 272 38 320 13V124H0Z"/>'+(i===0?'<path fill="#edf9ff" d="M83 51L131 9 155 32 127 22 112 40 115 28Z"/>':'')+'<path fill="'+d+'" d="M0 52L115 74 202 68 320 49V128H0Z"/>'+(i>=3?water:'')+(i===2?towers:i===4?'<path fill="#63553e" d="M0 25L54 41 94 110 0 127Z"/>':trees)+'<path fill="'+e+'" d="M149 67C240 71 63 91 233 128H70C46 90 222 75 149 67Z"/><path stroke="#ffeecb" stroke-dasharray="8 6" stroke-width="2" fill="none" d="M157 70C205 80 55 96 151 128"/>'+(i===3?'<path fill="#84aeae" opacity=".9" d="M0 84H320V97H0Z"/>':'')+'</svg>'
}

export function setupUI({load,quality,change,chooseCamera,mode,start,pause,boost,recover}){
 document.head.appendChild(document.createElement('style')).textContent=css
 const panel=$('settings'),cards=$('mapCards')
 const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
 const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
 const prefs={shake:55,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,flash:false,...read('drive-settings',{})}
 $('maps').onclick=()=>cards.showModal()
 $('mapGrid').innerHTML=maps.map((m,i)=>'<button data-map="'+m.id+'" aria-pressed="'+(map===m)+'">'+illustration(i)+'<b>'+m.title+'</b><small>'+m.surface+' / '+(m.id==='ember'?'Circuit':'Sprint · Endless')+'</small></button>').join('')
 for(const b of cards.querySelectorAll('[data-map]'))b.onclick=()=>load(b.dataset.map)
 for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close()
 $('settingsButton').onclick=()=>{
  $('graphicsPick').value=quality.value
  panel.showModal()
 }
 $('audioPick').onclick=()=>{panel.close();$('radio').click()}
 $('graphicsPick').innerHTML=quality.innerHTML
 $('graphicsPick').onchange=e=>change(e.target.value)
 $('viewPick').onchange=e=>chooseCamera(+e.target.value)
 const apply=()=>{
  document.body.classList.toggle('calm',prefs.reduced)
  document.body.classList.toggle('noFlash',prefs.flash)
  $('shakePct').textContent=prefs.shake+'%'
 }
 for(const name of ['shake','reduced','flash']){
  const input=$(name),prop=name==='shake'?'valueAsNumber':'checked'
  input[prop]=prefs[name]
  input.oninput=()=>{prefs[name]=input[prop];save('drive-settings',prefs);apply()}
 }
 apply()
 let last=[],tutorial=0
 function hint(){
  if(matchMedia('(pointer:coarse)').matches)$('lesson').textContent='Hold GAS · Steer ◀ ▶ · Tap DRIFT to slide · CP to recover  ×'
  $('lesson').hidden=false;clearTimeout(tutorial)
  tutorial=setTimeout(()=>{$('lesson').hidden=true},7800)
  save('drive-help',true)
 }
 $('lesson').onclick=()=>{$('lesson').hidden=true}
 $('showHelp').onclick=()=>{panel.close();hint()}
 function capture(){
  const active=document.body.classList.toggle('capture')
  $('captureMode').checked=active
 }
 $('captureMode').onchange=capture
 $('beams').onclick=()=>{
  const b=$('beams')
  b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'))
  b.blur()
 }
 const input={gas:0,brake:0,steer:0,drift:false}
 function poll(){
  const pad=navigator.getGamepads?.()?.[0]
  if(!pad){last=[];input.gas=input.brake=input.steer=0;input.drift=false;return}
  const buttons=pad.buttons.map(b=>b.pressed),hit=n=>buttons[n]&&!last[n]
  last=buttons
  const x=pad.axes[0]||0
  input.steer=Math.sign(x)*Math.max(0,(Math.abs(x)-.13)/.87)
  input.gas=pad.buttons[7]?.value||0;input.brake=pad.buttons[6]?.value||0;input.drift=!!buttons[0]
  if(document.querySelector('dialog[open]'))return
  if(mode()==='run'){
   if(hit(9))pause()
   if(hit(1))boost()
   if(hit(2))recover()
   if(hit(3))$('camera').click()
   if(hit(5))$('beams').click()
  }else if(['menu','paused','finish'].includes(mode())&&(hit(0)||hit(9)))start()
 }
 return {prefs,poll,input,capture,enter(state){
  if(state==='run'&&!read('drive-help',false))hint()
  else $('lesson').hidden=true
  $('settingsButton').hidden=state==='finish'
  $('beams').hidden=!(document.body.classList.contains('freeDrive')||mud||coast)
 }}
}
