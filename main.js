import {maps,map,mud,coast} from './maps.mjs'
import {captureFinish} from './finish-camera.js'
import {setupUI} from './release-ui.js'
import {createRadio} from './radio.js'
import {section} from './road-profile.mjs'
import {motionEffects} from './motion.js'
import {distance,newEvent,advanceEvent,recover} from './race.mjs'
import {circuit,title,conditions,bestKey,lap,lapCount,totalLength,routeSeed,endless,dryTrack} from './course.mjs'
import {activate,collect} from './boost.mjs'
import {pickups} from './pickups.js'
import {multiplayer} from './multiplayer.js'
import {effect} from './audio.js'
import raceCss from './race.css?inline'
document.head.appendChild(document.createElement('style')).textContent=raceCss
import {navigate,mapSize} from './navigation.js'
import {initPhase3} from "./phase3.js"
import {scene,prewarm,setStageDry,showRoom,cam,render,V,point,resolutionRatio,setGraphics,presetNames} from './stage.js'
import {drive,reset,step,heading,grade} from './physics.mjs'
import {grid,advanceGrid,place,standings,difficulties} from "./rivals.mjs"
import {car,rivalModels,ghost,configure,garagePose,animateCar,importCar} from './car.js'
import {press,resetSnow} from './snow.js'
import {spray,clearSpray} from './fx.js'
import {mix,mute,soundStart,victory,startCue} from './audio.js'
const $=id=>document.getElementById(id),keys=new Set()
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{console.warn('Local storage unavailable')}}
const gfx=$('gfx'),selector=$('quality')
for(const name of presetNames)selector.add(new Option(name,name))
let frames=0,windowStart=0,warmup=2
let adaptive=read('adaptive-resolution','off')==='on',renderRatio=1,stableWindows=0
$('adaptive').value=adaptive?'on':'off'
$('adaptive').onchange=()=>{
 adaptive=$('adaptive').value==='on'
 save('adaptive-resolution',$('adaptive').value)
 renderRatio=1;stableWindows=0;resolutionRatio(1)
}
// Use half-second windows and hysteresis. Keep individual long frames (shader
// compilation, background tabs) from triggering repeated target reallocations.
function pace(fps){
 if(!adaptive||document.hidden||waiting||fps<5)return
 const target=selector.value==='Ultra'?30:60
 const minimum=selector.value==='Ultra'?.56:.72
 let next=renderRatio
 if(fps<target*.965){
  next=Math.max(minimum,renderRatio*Math.max(.7,Math.min(.92,Math.sqrt(fps/target)*.94)))
  stableWindows=0
 }else if(fps>=target*.997&&renderRatio<1){
  if(++stableWindows>=(target===60?30:12)){
   next=Math.min(1,renderRatio+.04);stableWindows=0
  }
 }else stableWindows=0
 if(next!==renderRatio){
  renderRatio=next;resolutionRatio(next);warmup=2
 }
}
function resetMeter(){
 frames=0;windowStart=0;warmup=2;$('fps').textContent='–';$('ms').textContent=''
}
function chooseQuality(name){
 selector.value=presetNames.includes(name)?name:'High'
 renderRatio=1;stableWindows=0
 setGraphics(selector.value)
 save('graphics-preset',selector.value)
 resetMeter()
}
chooseQuality(read('graphics-preset',matchMedia('(pointer:coarse)').matches?'Low':'High'))
selector.onchange=()=>{chooseQuality(selector.value);selector.blur()}
function updateMeter(now){
 if(warmup>0){warmup--;windowStart=now;return}
 const elapsed=now-windowStart
 ++frames
 if(elapsed<550)return
 pace(frames*1000/elapsed)
 $('fps').textContent=Math.round(frames*1000/elapsed)
 $('ms').textContent=(elapsed/frames).toFixed(1)+' ms'
 frames=0;windowStart=now
}
let pb=endless?null:read(bestKey,null)
const fmt=t=>Math.floor(Math.round(t*1000)/60000)+':'+(Math.round(t*1000)%60000/1000).toFixed(3).padStart(6,'0')
if(pb)$('best').textContent=fmt(pb.time)
let mode='menu',d=reset(),time=0,trace=[],split='',until=0,acc=0,prior,view=0,snap=true
const career=initPhase3(map)
const dry=dryTrack,laps=lapCount
const opponents=$('opponents'),track=$('track'),format=$('format')
const duelCourse=!!map.duel&&!endless&&new URLSearchParams(location.search).get('duel')==='1'
const selected=map.id
track.replaceChildren(...maps.map(m=>new Option(m.title.toUpperCase(),m.id)))
let event=newEvent(laps)
const target=(mud?115:95)*(circuit?laps/2:1)
function chooseEvent(){
 setStageDry(dry);d.dry=dry
 $('title').textContent=title
 $('conditions').textContent=endless?'ENDLESS  ·  FREE DRIVE  ·  '+map.surface.toUpperCase():conditions
 $('gold').textContent=fmt(target)
 $('best').textContent=pb?fmt(pb.time):'–:––.–––'
 career.select(selected+'-'+laps)
 $('dailyline').textContent=career.dailySummary()
}
function loadStage(next,kind,online=false,retain=false){
 const url=new URL(location.href)
 url.search=''
 url.searchParams.set('track',next)
 if(kind==='endless')url.searchParams.set('mode','endless')
 if(next==='ember')url.searchParams.set('laps',online?2:kind)
 if(online)url.searchParams.set('duel','1')
 else if(retain)url.searchParams.set('seed',routeSeed)
 location.replace(url.href)
}
track.value=selected
track.onchange=()=>loadStage(track.value,track.value==='ember'?2:endless?'endless':'sprint')
const formatsForTrack=map.formats.map(f=>[String(f),String(f).toUpperCase()])
format.replaceChildren()
$('lengths').replaceChildren()
if(circuit){
 const label=document.createElement('small')
 label.textContent='LAPS'
 $('lengths').appendChild(label)
}
for(const [value,label] of formatsForTrack){
 format.add(new Option(label,value))
 const b=document.createElement('button')
 b.dataset.format=value;b.textContent=label
 b.setAttribute('aria-label',circuit?value+' laps':label)
 $('lengths').appendChild(b)
}
format.value=circuit?String(laps):endless?'endless':'sprint'
format.onchange=()=>loadStage(selected,format.value,false,circuit&&!duelCourse)
$('checkpoint').onclick=()=>{
 if(mode!=='run'||waiting||duel.active)return
 d=recover(event,d);d.slope=grade(d.s);snap=true;clearSpray();resetSnow();crashPulse=0
 split='RECOVERED';until=time+1.3;$('checkpoint').blur()
}
document.body.classList.toggle('freeDrive',endless)
$('nitro').hidden=endless
const radio=createRadio(endless)
const dynamic=endless||mud||coast
document.body.classList.toggle('special',(mud||coast)&&!endless)
let nightStart=dynamic&&read('night-start',false)
function departure(){
 $('departure').textContent=nightStart?'☾  NIGHT':'☀  DAY'
 $('departure').setAttribute('aria-pressed',String(!!nightStart))
}
if(dynamic){
 departure()
 $('departure').onclick=()=>{nightStart=!nightStart;save('night-start',nightStart);departure();$('departure').blur()}
}
$('bar').hidden=endless
opponents.querySelector('[value="4"]').disabled=endless||!map.duel||circuit&&laps!==2
$('roomTrack').textContent=title+' / '+(circuit?'2 LAPS':'SPRINT')
$('title').textContent=title
$('conditions').textContent=conditions
const startText=()=>endless?'DRIVE  ❯❯':level===4?'MULTIPLAYER  ❯❯':circuit?'START CIRCUIT  ❯❯':'START STAGE  ❯❯'
function celebration(text,win=false){
 $('headline').textContent=text
 $('venue').textContent=title+'   /   '+(circuit?laps+' LAPS':'SPRINT')
 $('menu').classList.toggle('winner',win)
}
const duel=multiplayer((rival,x)=>start(false,rival,x),(mine,theirs)=>{
 $('go').textContent=theirs?'REMATCH ❯❯':'NEW ROOM ❯❯'
 celebration(!theirs?'FINISH':mine===theirs?'DRAW':mine<theirs?'VICTORY':'P2',!!theirs&&mine<theirs)
 $('tag').textContent=!theirs?'RIVAL LEFT':mine===theirs?'DRAW':mine<theirs?'P1 / 2   ·   VICTORY':'P2 / 2   ·   FINISH'
 $('conditions').textContent=theirs?'RIVAL   '+fmt(theirs)+'   ·   GAP   '+Math.abs(mine-theirs).toFixed(3)+' S':'UNRANKED RACE'
})
let level=read('frostpeak-difficulty',2)
if(!Number.isInteger(level)||(!difficulties[level]&&level!==4))level=2
level=endless?0:duelCourse?4:level===4?2:level
opponents.value=String(level)
$('go').textContent=startText()
opponents.onchange=()=>{level=Number(opponents.value);if((level===4)!==duelCourse){if(level!==4)save('frostpeak-difficulty',level);loadStage(selected,format.value,level===4);return}$('go').textContent=startText();save('frostpeak-difficulty',level);opponents.blur()}
// The accessible button groups and keyboard controls use one setup state.
const formats=document.querySelectorAll('[data-format]')
const rivals=document.querySelectorAll('[data-rival]')
function reflectSetup(){
 $('stageNo').textContent='0'+(track.selectedIndex+1)
 $('rivalCaption').textContent=['SOLO  /  TIME TRIAL','2 BOTS  /  ROOKIE','2 BOTS  /  CLUB','2 BOTS  /  EXPERT','ONLINE  /  PRIVATE DUEL'][level]
 for(const b of formats)b.setAttribute('aria-pressed',b.dataset.format===$('format').value)
 for(const b of rivals){
  b.setAttribute('aria-pressed',b.dataset.rival===opponents.value)
  b.disabled=opponents.options[Number(b.dataset.rival)].disabled
  if(b.disabled)b.title='Available in Frostpeak Sprint and Ember Ring'
  else b.removeAttribute('title')
 }
}
function pick(control,value){
 control.value=value
 control.dispatchEvent(new Event('change',{bubbles:true}))
}
$('nativeSetup').setAttribute('aria-hidden','true')
for(const el of $('nativeSetup').querySelectorAll('select,a'))el.tabIndex=-1
for(const control of [track,$('format'),opponents])control.addEventListener('change',reflectSetup)
for(const b of formats)b.onclick=()=>{if(b.dataset.format!==format.value)pick(format,b.dataset.format)}
for(const b of rivals)b.onclick=()=>pick(opponents,b.dataset.rival)
$('prevTrack').onclick=()=>pick(track,track.options[(track.selectedIndex+maps.length-1)%maps.length].value)
$('nextTrack').onclick=()=>pick(track,track.options[(track.selectedIndex+1)%maps.length].value)

const models=rivalModels(grid(2).map(b=>b.color))
let bots=[],waiting=false,countdown=0
function startLights(beat){
 const lights=$('launch')
 if(lights.dataset.beat===String(beat))return
 lights.dataset.beat=beat
 $('startNumber').textContent=beat||'GO!'
 if(!ui.prefs.reduced&&!ui.prefs.flash){
  $('startNumber').animate([
   {opacity:.2,transform:'translateY(8px) scale(.74)'},
   {opacity:1,transform:'translateY(0) scale(1.08)',offset:.42},
   {opacity:1,transform:'scale(1)'}
  ],{duration:245,easing:'ease-out'})
 }
 startCue(beat)
}
function updateRivals(dt){
 for(const [i,model] of models.entries()){
  const b=bots[i],car=model.root
  car.visible=false
  if(!b||(duel.active&&duel.left)||mode!=='run'||b.finish)continue
  const gap=distance(b)-distance(d),dx=Math.abs(b.x-d.x)
  if(!circuit&&(gap>140||gap< -22))continue
  // Ghost through contact and keep a trailing car out of the chase camera.
  const clearance=Math.max(dx/2.05,Math.abs(gap)/4.4)
  const chase=view<2&&gap<0&&gap> -10
  const fade=Math.min(1,Math.max(.13,(clearance-.6)*2.5),chase?Math.max(.13,dx/1.9):1)
  car.visible=true
  car.position.copy(point(b.s,b.x,.012+b.height))
  car.rotation.set(-grade(b.s)+b.pitch,-b.yaw,0,'YXZ')
  model.update(b,dt,fade)
 }
}
function raceHud(){
 $('position').hidden=!bots.length
 $('launch').hidden=!waiting&&time>=launchAt
 if(duel.active){
  $('gaps').hidden=duel.left
  $('place').textContent=duel.left?'RIVAL LEFT':'P'+place(bots,d.s)+' / 2'
 }
 if(!bots.length)return
 if(!duel.active)$('gaps').hidden=false
 if(!duel.active)$('place').textContent=waiting?'GRID  /  3':'P'+place(bots,distance(d))+' / 3'
 $('gaps').textContent=bots.map(b=>{
  const gap=distance(b)-distance(d)
  return b.name.padEnd(5)+(b.finish?'FIN':waiting?'READY':Math.abs(gap)<.5?'EVEN':(gap>0?'↑ ':'↓ ')+Math.round(Math.abs(gap))+' m')
 }).join('\n')
}
let driftSeconds=0,inSlide=false,lastCrash=0,crashPulse=0,sideHit=0
const stock={paint:'#ec4316',rim:0,wing:2,kit:1,livery:0,vehicle:0}
let config={...stock,...read('r4',{})}
const choices={wing:['Clean','Club','Rally'],rim:['Arctic','Forged','Carbon','Glacier'],kit:['Stock','Street','Wide'],vehicle:['R4 Turbo','Alpine RS','Atlas X SUV'],livery:['Rally','Summit','Pure']}
const locked=k=>!(k==='vehicle'&&config.vehicle===2)&&['livery','vehicle'].includes(k)&&!career.isUnlocked(k,config[k])
for(const k in choices)if(!choices[k][config[k]]||locked(k))config[k]=stock[k]
const surfaceCanvas=document.querySelector('body>canvas')
let hood=false,opening=0,zoom=1,angle=-46,focus=-46,height=2.2,drag,menuAngle=-.72,introTime=0
let autoOrbit=true
function changeScenery(){
 menuAngle=-.72;autoOrbit=true;introTime=0
}
$('dailyline').textContent=career.dailySummary()
$('daily').onclick=()=>career.open('daily')
$('scores').onclick=()=>career.open('rankings')
$('results').onclick=()=>career.open('results')
$('shareRun').onclick=()=>career.share()
function updateGarage(){
 $('paint').value=config.paint
 for(const k in choices){
  const cell=$(k)
  cell.textContent=choices[k][config[k]]
  cell.style.color=locked(k)?'#ff985c':''
 }
 for(const b of $('paints').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.color===config.paint)
 $('ride').textContent=choices.vehicle[config.vehicle].toUpperCase()
 $('status').textContent=locked('vehicle')?'Preview · Beat a daily or finish 5 stages to unlock.':locked('livery')?(config.livery===1?'Preview · Finish a stage to unlock.':'Preview · Finish clean or complete 3 stages.'):''
 configure(config)
}
for(const [k,name] of Object.entries({wing:'SPOILER',rim:'RIMS',kit:'BODY KIT',vehicle:'EDITION',livery:'LIVERY'})){
 const row=document.createElement('article')
 row.innerHTML='<small>'+name+'</small><div><button aria-label="Previous '+name+'">❮</button><b id="'+k+'"></b><button aria-label="Next '+name+'">❯</button></div>'
 $('choices').appendChild(row)
 row.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  config[k]=(config[k]+(i?1:-1)+choices[k].length)%choices[k].length
  setOrbit({wing:-35,rim:-88,kit:-139,vehicle:-152,livery:-100}[k]);updateGarage()
 })
}
for(const hex of ['#ec4316','#ffba11','#f2f5f9','#2371ee','#00a486','#9f55f7','#15191e']){
 const swatch=document.createElement('button')
 swatch.dataset.color=hex;swatch.style.background=hex;swatch.ariaLabel='Paint '+hex
 swatch.onclick=()=>{config.paint=hex;updateGarage()};$('paints').insertBefore(swatch,$('paint'))
}
$('paint').oninput=e=>{config.paint=e.target.value;updateGarage()}
function setOrbit(n){
 focus=((n+540)%360)-180
 $('rotate').value=focus
}
$('rotate').oninput=e=>setOrbit(Number(e.target.value))
for(const b of document.querySelectorAll('[data-a]'))b.onclick=()=>{setOrbit(Number(b.dataset.a));height=2.15}
$('zoom').onclick=()=>{zoom=zoom<1.14?1.36:1;$('zoom').textContent=zoom>1?'−':'＋'}
$('hood').onclick=()=>{
 hood=!hood;$('hood').setAttribute('aria-pressed',hood)
 $('hood').textContent=hood?'CLOSE HOOD':'OPEN HOOD'
 if(hood)setOrbit(-143)
 height=hood?3.8:2.2
}
surfaceCanvas.addEventListener('pointerdown',e=>{
 if(!['garage','menu'].includes(mode))return
 drag={x:e.clientX,y:e.clientY};surfaceCanvas.setPointerCapture(e.pointerId)
})
surfaceCanvas.onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(mode==='garage'){setOrbit(focus-dx*.45);height=Math.max(.8,Math.min(5,height+dy*.022))}
 if(mode==='menu'){menuAngle-=dx*.007;autoOrbit=false}
 drag={x:e.clientX,y:e.clientY}
}
surfaceCanvas.onlostpointercapture=()=>drag=null
surfaceCanvas.onwheel=e=>{
 if(mode!=='garage')return
 e.preventDefault();zoom=Math.max(.85,Math.min(1.56,zoom-e.deltaY*.0014));$('zoom').textContent=zoom>1?'−':'＋'
}
$('reset').onclick=()=>{config={...stock};updateGarage()}
$('openGarage').onclick=()=>{
 prior=mode;show('garage');ghost.visible=false
 angle=-46;setOrbit(angle);zoom=1;height=2.2;$('zoom').textContent='＋';updateGarage()
}
$('done').onclick=()=>{
 if(hood)$('hood').click()
 opening=0;garagePose(0)
 for(const k of ['vehicle','livery'])if(locked(k))config[k]=read('r4',stock)[k]||0
 updateGarage();save('r4',config);scene.add(car);show(prior);snap=true
}
$('model').onchange=async e=>{
 try{await importCar(e.target.files[0]);$('status').textContent='Model loaded for this session.';$('hood').hidden=true}
 catch(err){$('status').textContent=err.message}
}
updateGarage();chooseEvent();reflectSetup()
const velocity=V(),lastCamera=V()
let shot,skip=false,finishSound=false,landTime=5,launchAt=0
const ui=setupUI({
 load:id=>pick(track,id),quality:selector,change:chooseQuality,
 chooseCamera:i=>{view=i;snap=true;$('camera').textContent='C / '+cameras[i]},
 mode:()=>mode,start:()=>start(),pause,boost,recover:()=>$('checkpoint').click()
})
$('skipShot').onclick=()=>{skip=true}
function show(state){
 resolutionRatio(state==='run'?renderRatio:1)
 document.body.classList.remove('inShot')
 $('skipShot').hidden=true
 ui.enter(state)
 if(state==='finish'&&mode==='garage'){
  skip=true;finishSound=true
 }else if(state==='finish'){
  shot=captureFinish(cam,car,d,velocity,ui.prefs.reduced)
  skip=ui.prefs.reduced;finishSound=false
  document.body.classList.toggle('inShot',!skip)
  $('skipShot').hidden=skip
 }
 $('menu').classList.toggle('resultsView',state==='finish')
 $('podium').hidden=state!=='finish'
 mode=state;keys.clear();releaseTouch()

 $('pause').textContent=duel.active?'EXIT':'❚❚'
 $('after').hidden=duel.active||state!=='finish'
 $('field').hidden=state!=='menu'
 $('tag').hidden=state==='menu'
 $('home').hidden=!['paused','finish'].includes(state)
 if(state!=='run')ghost.visible=false
 $('activity').hidden=endless||state==='finish'
 introTime=0;drag=null
 if(state==='menu')chooseEvent()
 $('dailyline').textContent=career.dailySummary()
 ;(state==='run'?$('hud'):document.querySelector('header')).append(gfx)
 radio.state(state)
 resetMeter()
 $('menu').hidden=state==='run'||state==='garage'
 $('shade').hidden=state==='run'
 $('garage').hidden=state!=='garage'
 $('hud').hidden=state!=='run'&&!(state==='finish'&&!skip)
 if(state==='finish')clearSpray()
 if(state!=='run'&&state!=='finish'){mute();animateCar({...d,boost:0,fire:0},0)}
}
$('home').onclick=()=>{
 duel.close()
 d=reset();time=until=acc=0;trace=[];resetSnow();clearSpray();animateCar(d,0)
 $('title').textContent=title
 $('tag').textContent='01  /  ALPINE TIME TRIAL'
 $('go').textContent=startText()
 show('menu');changeScenery(0)
}
function start(retry=false,rival=null,x=0){
 if(mode==='garage')return
 if(level===4&&!duelCourse)return
 if(level===4&&!rival){
  if(mode==='run')return
  if(mode==='finish'&&duel.rematch())return
  duel.open();return
 }
 soundStart()
 if(mode!=='paused'||retry){
 d=reset();time=until=acc=0;landTime=5;launchAt=0;trace=[];resetSnow();clearSpray();career.start();event=newEvent(laps);$('bar').max=endless?1:totalLength
 mapSize(false);bots=rival?[rival]:grid(level);waiting=bots.length>0
 d.x=x
 hudText('timer',endless?'0.00 KM':fmt(0))
 $('bar').value=0;nextHud=0
 delete $('launch').dataset.beat
 countdown=waiting?3:0
 if(waiting)startLights(3)
 driftSeconds=lastCrash=crashPulse=0;inSlide=false
 }
 raceHud();snap=true;last=performance.now();show('run')
}
function pause(){
 if(mode!=='run')return
 if(duel.active){$('home').click();return}
 show('paused');$('title').textContent='PAUSED';$('go').textContent='RESUME  ❯❯';$('tag').textContent=title+' / '+fmt(time)
}
const cameras=['CHASE','LOW','HOOD','AERIAL','CINEMA']
$('camera').onclick=()=>{view=(view+1)%cameras.length;$('viewPick').value=view;snap=true;$('camera').textContent='C / '+cameras[view]}
$('go').onclick=()=>start()
$('pause').onclick=pause
onblur=()=>{keys.clear();releaseTouch();if(!duel.active)pause()}
onkeydown=e=>{
 if(document.querySelector('dialog[open]'))return
 if(e.key==='Enter'&&e.target.tagName==='BUTTON')return
 if(mode==='garage'){if(e.code==='Escape')$('done').click();return}
 if(mode==='finish'&&document.body.classList.contains('inShot')&&['Space','Enter','Escape'].includes(e.code)){e.preventDefault();skip=true;return}
 if(mode==='run'&&!e.repeat&&e.code==='KeyH')return $('beams').click()
 if(mode==='run'&&!e.repeat&&e.code==='KeyF')return ui.capture()
 if(e.code==='KeyG'&&!e.repeat){chooseQuality(presetNames[(selector.selectedIndex+1)%presetNames.length]);return}
 if(e.target===opponents||e.target===$('track')||e.target===$('format'))return
 if(e.code==='KeyQ'&&!e.repeat&&mode==='run')return $('checkpoint').click()
 if(e.target===selector&&['ArrowDown','ArrowUp','Enter','Space'].includes(e.code))return
 if(e.code==='Space')e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyB'||e.code==='ShiftLeft')return boost()
 if(mode==='run'&&radio.key(e.code))return
 if(e.code==='KeyM'&&mode==='run')return $('stageMap').click()
 if(e.code==='KeyC'&&mode==='run')return $('camera').click()
 if(e.code==='Escape')return mode==='paused'?start():pause()
 if(e.code==='KeyR'||(e.code==='Enter'&&mode!=='run'))return start(e.code==='KeyR')
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
function boost(){
 if(mode==='run'&&!waiting&&activate(d))effect('nitro')
}
$('nitro').onclick=boost
const touches=new Map()
const pads=[...document.querySelectorAll('[data-k]')]
function updateTouch(){
 for(const b of pads)b.classList.toggle('down',[...touches.values()].includes(b.dataset.k))
}
function releaseTouch(){touches.clear();updateTouch()}
for(const b of pads){
 b.onpointerdown=e=>{
  e.preventDefault();b.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,b.dataset.k);updateTouch()
 }
 b.onpointermove=e=>{
  if(!touches.has(e.pointerId))return
  const next=document.elementFromPoint(e.clientX,e.clientY)
  if(next?.dataset.k&&next.parentNode===b.parentNode){
   touches.set(e.pointerId,next.dataset.k);updateTouch()
  }
 }
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{touches.delete(e.pointerId);updateTouch()}
 b.oncontextmenu=e=>e.preventDefault()
}
function tick(){
 const held=touches.size?new Set([...keys,...touches.values()]):keys
 const gas=held.has('KeyW')||held.has('ArrowUp')?1:ui.input.gas,brake=held.has('KeyS')||held.has('ArrowDown')?1:ui.input.brake,hb=held.has('Space')||ui.input.drift
 if(waiting){
  countdown=duel.active?duel.remaining/1000:Math.max(0,countdown-step)
  if(countdown>1e-6){startLights(Math.min(3,Math.ceil(countdown-1e-6)));return}
  waiting=false;launchAt=.8;startLights(0)
 }
 let input=ui.input.steer
 // The newest direction wins when adjacent key presses overlap.
 for(const key of held){
  if(key==='KeyD'||key==='ArrowRight')input=1
  if(key==='KeyA'||key==='ArrowLeft')input=-1
 }

 const old=d.s,air=d.airborne
 drive(d,input,gas,brake,hb)
 if(air&&!d.airborne)landTime=0
 landTime+=step
 if(collect(d,old))effect('pickup')
 inSlide=!d.airborne&&d.v>8&&Math.abs(d.yaw-d.travel)>.14&&d.scrape<.15
 if(inSlide)driftSeconds+=step
 if(d.crashId!==lastCrash){lastCrash=d.crashId;sideHit=d.crashSide;crashPulse=d.crashStrength}
 time=duel.active?duel.elapsed:time+step
 if(bots.length&&!duel.active)advanceGrid(bots,d,time,laps)
 const mark=advanceEvent(event,d,time,step)
 if(!endless&&!duel.active&&trace.length<24000&&trace.length<=time*20)trace.push([+d.s.toFixed(2),+d.x.toFixed(2),+d.yaw.toFixed(3),d.lap||0,+d.height.toFixed(2)])
 if(mark==='checkpoint'||mark==='lap'){
  split=mark==='lap'?'LAP '+event.lapTimes.length+' · '+fmt(event.lapTimes.at(-1)):'CP '+event.passed+' · '+fmt(time)
  if(mark==='lap'&&event.lapTimes.length>1&&event.lapTimes.at(-1)===Math.min(...event.lapTimes))split='FASTEST LAP · '+fmt(event.lapTimes.at(-1))
  if(endless)split=(event.passed*.6).toFixed(1)+' KM  ·  CHECKPOINT'
  effect('tick')
  until=time+1.7

 }
 if(mark==='finish'){
 time=Math.round(time*1000)/1000
 driftSeconds=Math.round(driftSeconds*1000)/1000
 if(duel.active){
  celebration('FINISH')
  show('finish')
  $('title').textContent=fmt(time)
  $('tag').textContent='FINISHED   /   WAITING FOR RIVAL'
  $('conditions').textContent='HEAD TO HEAD'
  $('go').textContent='NEW ROOM  ❯❯'
  duel.done(d,config.vehicle===2,time)
  return
 }
 const record=!pb||time<pb.time
 if(record){pb={time,trace};$('best').textContent=fmt(time);if(routeSeed||dry){
  const recent=read('ghost-history',[]).filter(k=>k!==bestKey)
  if(recent.length>=5){try{localStorage.removeItem(recent.shift())}catch{}}
  save('ghost-history',[...recent,bestKey])
 }
 save(bestKey,pb)}
 const race=bots.length?{level:difficulties[level],rows:standings(bots,time,laps)}:null
 const result=career.finish({time,drift:driftSeconds,impacts:d.crashId,race,lapTimes:event.lapTimes,splits:event.splits,longest:event.longest})
 const rank=race?race.rows.findIndex(r=>r.name==='YOU')+1:0
 celebration(rank===1?'VICTORY':rank?'P'+rank:record?'NEW BEST':'FINISH',rank===1||(!rank&&record))
 show('finish')
 $('conditions').textContent=result.unlocks.length?'UNLOCKED  ·  '+result.unlocks.join(' + '):(result.dailyWon?'DAILY WON   ·   ':'')+driftSeconds.toFixed(1)+' S DRIFT   ·   '+d.crashId+' IMPACTS'
 $('title').textContent=fmt(time);$('tag').textContent=(time<=target?'GOLD':time<=target*120/95?'SILVER':'BRONZE')+(record?'  /  NEW BEST':'  /  FINISH')
 if(race)$('tag').textContent='P'+(race.rows.findIndex(r=>r.name==='YOU')+1)+' / 3   ·   '+$('tag').textContent
 $('go').textContent=race?'REMATCH  ❯❯':'RACE GHOST  ❯❯'
 }
}
let flight=0
function camera(dt){
 const {s,x,v,yaw,travel}=d
 const narrow=cam.aspect<1
 if(mode==='menu'||mode==='garage'||mode==='finish'||mode==='paused'){
 const shop=mode==='garage',portrait=innerWidth<=650&&narrow
 introTime+=dt
 angle+=(((focus-angle+540)%360)-180)*(1-Math.exp(-dt*10))
 opening+=((hood?1:0)-opening)*(1-Math.exp(-dt*10))
 garagePose(opening)
 const moving=!ui.prefs.reduced
 const reveal=moving&&!shop&&mode==='menu'?Math.exp(-introTime*1.6):0
 const a=shop?angle*Math.PI/180:mode==='menu'?menuAngle+(moving&&autoOrbit?.23*Math.sin(introTime*.23):0)+.58*reveal:-.73
 const radius=shop?8.75:8.35+3*reveal
 const offset=V(Math.sin(a),0,Math.cos(a))
 const h=shop?height:1.7+2.5*reveal+.22*Math.sin(a*3)
 const center=car.position.clone()
 cam.position.copy(center).addScaledVector(offset,radius);cam.position.y+=h
 const width=shop?1.6:2.23
 const target=portrait?V(0,shop?-2.97:4.3,0):V(-offset.z*width,shop?.74:1.02,offset.x*width)
 const fov=portrait?Math.max(55,2*Math.atan(.344/cam.aspect)*180/Math.PI):Math.max(shop?35:38,(shop?60:68)/cam.aspect)
 if(shop){
  const goalOffset=offset.clone().multiplyScalar(hood?1:0)
  target.add(goalOffset);target.y+=opening*.2
  target.x/=zoom;target.z/=zoom
  if(portrait)target.y/=zoom
 }
 cam.lookAt(center.add(target));cam.fov=fov/(shop?zoom:1)
 }else if(mode==='run'||snap){
 const dir=travel*.76+yaw*.04+heading(s)*.20
 const chaseRate=13-5*d.drift
 flight=snap||ui.prefs.reduced?0:flight+((d.airborne?1:0)-flight)*(1-Math.exp(-dt*7))
 let back=view===1?5.35:6.45+.61*d.drift+(config.vehicle===2?.46:0)
 if(narrow)back+=1.65
 back+=flight*1.5
 let pos=car.position.clone().add(V(-Math.sin(dir)*back,view===1?1.87:3.07,Math.cos(dir)*back))
 const aim=dir*.47+heading(s+5+Math.min(6,v*.14))*.53
 let target=car.position.clone().add(V(Math.sin(aim)*8,(view===1?.86:1.12)-8*grade(s),-Math.cos(aim)*8))
 // Frame the landing strip independently of the airborne chassis.
 const ground=car.position.y-d.height
 pos.y-=d.height*.63
 target.y=ground+(view===1?.86:1.12)+d.height*.41+point(s+8).y-point(s).y
 cam.fov=(narrow?72:57)+Math.min(26,v*.57)+Math.min(1,d.boost*3)*6
 if(view===2){
 pos=car.localToWorld(V(0,config.vehicle===2?1.62:1.33,-1.03));target=car.localToWorld(V(0,.84,-14));cam.fov=77
 }else if(view===3){
 pos=point(s-11,x*.32,11.6);target=point(s+8,x*.57);cam.fov=60
 }else if(view===4){
 const t=time*.56
 pos=point(s-7*Math.cos(t),Math.sin(t)*6.5,3.45+Math.sin(t*2)*1.88)
 target=car.position.clone().add(V(0,.73,0));cam.fov=48
 }
 cam.position.lerp(pos,snap||view===2||view===4?1:1-Math.exp(-dt*chaseRate))
 cam.lookAt(target);snap=false
 crashPulse*=Math.exp(-dt*9)
 const strength=ui.prefs.reduced?0:ui.prefs.shake/100
 cam.rotateZ(sideHit*crashPulse*.034*strength)
 cam.position.y+=(Math.sin(time*72)*crashPulse*.055-Math.sin(landTime*24)*d.landing*.19)*strength
 }
 cam.updateProjectionMatrix()
}
const speedText=document.createTextNode(''),rpmText=document.createTextNode('')
const revBar=document.createElement('em'),unit=document.createElement('small')
unit.textContent='KM/H'
$('speed').replaceChildren(speedText,unit)
$('tach').replaceChildren(rpmText,revBar)
function hudText(id,text){
 const node=$(id)
 if(node.textContent!==text)node.textContent=text
}
let nextHud=0,last=performance.now()
function frame(now){
 if(mode!=='run'&&mode!=='finish'&&now!==last&&now-last<42){requestAnimationFrame(frame);return}
 const dt=Math.max(0,Math.min(.14,(now-last)/1000));last=now
 ui.poll()
 if(duel.active)duel.update(d,config.vehicle===2,dt)
 if(mode==='run'){
 updateMeter(now);acc+=dt
 while(acc>=step&&mode==='run'){tick();acc-=step}
 d.dry=dry;const {s,v,rpm,gear}=d
 hudText('timer',endless?(s/1000).toFixed(2)+' KM':fmt(time));$('bar').value=distance(d)
 hudText('checkpoint',endless?'CP '+event.passed:'CP '+event.passed+'/'+(totalLength/600))
 hudText('airtime',event.air>.1&&time<event.airUntil?'AIR '+event.air.toFixed(2)+' S':'')
 const ref=pb?.trace[Math.floor(time*20)]
 const delta=ref&&!bots.length&&!endless&&time>2?Math.round(d.s-ref[0]):0
 navigate(d,bots,time<until?split:delta?(delta>0?'+':'')+delta+' M  /  GHOST':'',now)
 if(now>=nextHud){
 nextHud=now+50;raceHud()
 if(circuit)$('lap').textContent='LAP '+Math.min(laps,1+Math.floor(s/lap))+' / '+laps
 if(endless){
  const gap=section(s).lip-s
  hudText('lap',gap>=0&&gap<100?'JUMP  ·  '+Math.ceil(gap)+' M':s<250?'FREE DRIVE':(mud?['CEDAR TRAIL','TIMBER BRIDGE','LAKE BASIN','WETLANDS']:coast?['OCEAN ROAD','CLIFFSIDE','SALT POINT','HEADLAND']:['PINE PASS','HIGH MEADOW','STONE GORGE','SUNSET VILLAGE'])[Math.round(s/600)%4])
 }
 $('nitro').classList.toggle('charged',!!(d.charges||d.boost))
 hudText('nitro',d.boost?'BOOST '+d.boost.toFixed(1):'BOOST '+(matchMedia('(pointer:coarse)').matches?'':'[B] ')+d.charges+'/2')
 hudText('drift',crashPulse>.16?'IMPACT':inSlide?'DRIFT   '+driftSeconds.toFixed(1)+' s':d.scrape>.4?(mud?'MUD BANK':dry?'ROADSIDE':'SNOWBANK'):'')
 speedText.data=Math.round(v*3.6)+' '
 $('tach').classList.toggle('redline',rpm>6600)
 rpmText.data='G'+gear+'   '+Math.round(rpm/10)*10+' RPM'
 revBar.style.transform='scaleX('+rpm/7500+')'
 }
 if(mode==='run'){mix(d);press(d)}
 const f=time*20,i=Math.floor(f),p=pb?.trace[i],q=pb?.trace[i+1]
 ghost.visible=mode==='run'&&!bots.length&&!!q&&(p[3]||0)===(d.lap||0)&&p[3]===q[3]&&Math.abs(p[0]-s)>2&&Math.abs(p[0]-s)<145
 if(ghost.visible){
 const [gs,gx,gy]=p.map((n,j)=>n+(q[j]-n)*(f-i))
 ghost.position.copy(point(gs,gx,.06+(p[4]||0)));ghost.rotation.set(-grade(gs),-gy,0,'YXZ')
 }
 }
 if(mode==='garage'){car.position.set(0,.012,0);car.rotation.set(0,0,0)}
 else if(mode==='finish'){
  const state=shot.advance(dt,skip)
  animateCar(state,dt)
  if(shot.elapsed<4.5)mix(state)
  else if(!finishSound){
   finishSound=true;mute();victory()
   document.body.classList.remove('inShot')
   $('skipShot').hidden=true;$('hud').hidden=true
  }
 }else if(mode==='menu'){
 const at=0
 car.position.copy(point(at,0,.012));car.rotation.set(-grade(at),-heading(at),0,'YXZ')
 }else{
 car.position.copy(point(d.s,d.x,.012+d.height));car.rotation.set(-grade(d.s)+d.pitch,-d.yaw,0,'YXZ')
 }
 if(mode==='run'){animateCar(ui.prefs.flash?{...d,fire:0}:d,dt)}else if(mode==='garage'){animateCar({...d,boost:0,fire:0,roll:0,load:0,braking:false,steer:0,wheels:[0,0,0,0]},0)}
 if(mode!=='finish'){
  lastCamera.copy(cam.position)
  camera(dt)
  if(mode==='run'&&dt>0)velocity.copy(cam.position).sub(lastCamera).divideScalar(dt)
 }
 motionEffects(d,dt,mode==='run'&&!ui.prefs.reduced)
 d.highBeams=$('beams').getAttribute('aria-pressed')==='true'
 pickups(d,time,mode==='run')
 updateRivals(dt)
 if(mode==='garage')showRoom(car)
 else{
  if(mode==='run')spray(dt,d)
  render(dt,mode==='menu'?{s:0,v:0,slide:0,yaw:0,travel:0}:mode==='finish'?{...d,v:0}:d,car,time,nightStart)
 }
 requestAnimationFrame(frame)
}
prewarm().finally(()=>{
 last=performance.now()
 frame(last)
 requestAnimationFrame(()=>{
  changeScenery()
  document.body.classList.add('ready')
  setTimeout(()=>$('intro')?.remove(),640)
 })
})
