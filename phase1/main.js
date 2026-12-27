import {scene,cam,render,V,point,heading} from './stage.js'
import {car,body,wheels,ghost,spray} from './car.js'
const $=id=>document.getElementById(id),keys=new Set(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
let pb=JSON.parse(localStorage.getItem('frost1')||'null')
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0')
if(pb)$('best').textContent=fmt(pb.time)
let mode='menu',s=0,x=0,v=0,yaw=heading(0),travel=yaw,steer=0,time=0,trace=[],split='',until=0,acc=0
let audio,engine,volume
function show(state){
 mode=state;keys.clear()
 $('menu').hidden=$('shade').hidden=state==='run'
 $('hud').hidden=state!=='run'
 if(volume)volume.gain.value=0
}
function start(retry=false){
 if(!audio&&window.AudioContext){
 audio=new AudioContext();engine=audio.createOscillator();volume=audio.createGain()
 const filter=audio.createBiquadFilter();filter.frequency.value=290
 engine.type='sawtooth';engine.connect(filter).connect(volume).connect(audio.destination);engine.start()
 }
 audio?.resume()
 if(mode!=='paused'||retry){
 s=x=v=steer=time=until=acc=0;yaw=travel=heading(0);trace=[]
 cam.position.copy(point(-6,0,2.8))
 }
 show('run')
}
function pause(){
 if(mode!=='run')return
 show('paused');$('title').textContent='PAUSED';$('go').textContent='RESUME  ❯❯';$('tag').textContent='FROSTPEAK / '+fmt(time)
}
$('go').onclick=()=>start()
$('pause').onclick=pause
onblur=pause
onkeydown=e=>{
 if(e.code==='Space')e.preventDefault()
 if(e.repeat)return
 if(e.code==='Escape')return mode==='paused'?start():pause()
 if(e.code==='KeyR'||(e.code==='Enter'&&mode!=='run'))return start(e.code==='KeyR')
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.k)
}
const step=1/120
function tick(){
 const gas=keys.has('KeyW')||keys.has('ArrowUp'),brake=keys.has('KeyS')||keys.has('ArrowDown'),hb=keys.has('Space')
 const input=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
 const snow=Math.abs(x)>5,grip=snow?.62:1
 steer+=(input-steer)*step*9
 v=clamp(v+step*((gas?10:0)-(brake?16:0)-(hb?7:0)-1.1-.0046*v*v-(snow?v*.56:0)-Math.abs(travel-yaw)*6),0,46)
 // Body rotates ahead of momentum. Limit lateral acceleration by tire grip.
 const rate=steer*Math.min(v*.21,1.95,29/(v+4))*(hb?1.48:1)
 yaw+=rate*step
 const limit=(hb?7:14)*grip/Math.max(v,4)
 travel+=clamp((yaw-travel)*(hb?2.3:6),-limit,limit)*step
 yaw=travel+clamp(yaw-travel,hb?-.82:-.43,hb?.82:.43)
 const a=heading(s),old=s
 x+=v*Math.sin(travel-a)*step
 s+=v*Math.max(0,Math.cos(travel-a))*step/clamp(1-x*(heading(s+.5)-heading(s-.5)),.55,1.55)
 if(Math.abs(x)>5.65){
 x=Math.sign(x)*5.61;v*=.64;travel=yaw=heading(s)-Math.sign(x)*.13
 }
 time+=step
 if(trace.length<=time*20)trace.push([s,x,yaw])
 if(Math.floor(s/600)>Math.floor(old/600)){
 split='S'+Math.floor(s/600)+'  '+fmt(time);until=time+2
 }
 if(s>=2400){
 const record=!pb||time<pb.time
 if(record){
 pb={time,trace};$('best').textContent=fmt(time)
 try{localStorage.setItem('frost1',JSON.stringify(pb))}catch{}
 }
 show('finish')
 $('title').textContent=fmt(time);$('tag').textContent=(time<=95?'GOLD':time<=120?'SILVER':'BRONZE')+(record?'  /  NEW BEST':'  /  FINISH')
 $('go').textContent='RACE GHOST  ❯❯'
 }
}
let last=performance.now()
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now
 if(mode==='run'){
 acc+=dt
 while(acc>=step&&mode==='run'){tick();acc-=step}
 const bend=heading(s+45)-heading(s+14)
 $('timer').textContent=fmt(time);$('bar').value=s
 $('note').textContent=time<until?split:Math.abs(bend)<.22?'STRAIGHT':(bend>0?'RIGHT ↗':'↖ LEFT')+(Math.abs(bend)>.78?'  TIGHT':'')
 $('speed').innerHTML=Math.round(v*3.6)+' <small>KM/H</small>'
 if(volume){volume.gain.value=.039;engine.frequency.value=48+v*2.3+(v%10)*5}
 const f=time*20,i=Math.floor(f),p=pb?.trace[i],q=pb?.trace[i+1]
 ghost.visible=!!q&&Math.abs(p[0]-s)>2
 if(ghost.visible){
 const [gs,gx,gy]=p.map((n,j)=>n+(q[j]-n)*(f-i))
 ghost.position.copy(point(gs,gx,.06));ghost.rotation.set(-.075,-gy,0,'YXZ')
 }
 }
 car.position.copy(point(s,x,.025));car.rotation.set(-.075,-yaw,0,'YXZ')
 body.rotation.z=steer*v*.002;body.rotation.x=-.02*Math.min(1,v/5)*Number(keys.has('KeyS'))
 for(const w of wheels){if(mode==='run')w.rotation.x-=v*dt/.39;w.rotation.order='YXZ';w.rotation.y=w.position.z<0?-steer*.35:0}
 if(mode==='menu'){
 const narrow=cam.aspect<1
 cam.position.copy(point(narrow?-9:-6.8,-5.2,2.2))
 cam.lookAt(point(0,narrow?0:-2.45,narrow?3.5:.9));cam.fov=narrow?57:41
 }else if(mode==='run'){
 const dir=travel*.58+heading(s)*.42
 cam.position.lerp(car.position.clone().add(V(-Math.sin(dir)*6,3.15,Math.cos(dir)*6)),1-Math.exp(-dt*10))
 cam.lookAt(point(s+8,x*.78,1.16));cam.fov=59+v*.32
 spray(dt,v,Math.abs(yaw-travel)*v)
 }
 cam.updateProjectionMatrix();render(dt);requestAnimationFrame(frame)
}
frame(last)
