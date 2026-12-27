import {cam,render,V,point,setGraphics,presetNames} from './stage.js'
import {drive,reset,step,heading,grade,surface} from './physics.mjs'
import {car,body,ghost,configure,animateCar,importCar} from './car.js'
import {press,resetSnow} from './snow.js'
import {spray} from './fx.js'
import {mix,mute,soundStart} from './audio.js'
const $=id=>document.getElementById(id),keys=new Set()
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{console.warn('Local storage unavailable')}}
const gfx=$('gfx'),selector=$('quality')
for(const name of presetNames)selector.add(new Option(name,name))
let frames=0,windowStart=0,warmup=2
function resetMeter(){
 frames=0;windowStart=0;warmup=2;$('fps').textContent='–';$('ms').textContent=''
}
function chooseQuality(name){
 selector.value=presetNames.includes(name)?name:'High'
 setGraphics(selector.value)
 save('graphics-preset',selector.value)
 resetMeter()
}
chooseQuality(read('graphics-preset','High'))
selector.onchange=()=>{chooseQuality(selector.value);selector.blur()}
function updateMeter(now){
 if(warmup>0){warmup--;windowStart=now;return}
 const elapsed=now-windowStart
 ++frames
 if(elapsed<550)return
 $('fps').textContent=Math.round(frames*1000/elapsed)
 $('ms').textContent=(elapsed/frames).toFixed(1)+' ms'
 frames=0;windowStart=now
}
let pb=read('frost-jolt1',null)
const fmt=t=>Math.floor(t/60)+':'+(Math.floor(t*1000)%60000/1000).toFixed(3).padStart(6,'0')
if(pb)$('best').textContent=fmt(pb.time)
let mode='menu',d=reset(),time=0,trace=[],split='',until=0,acc=0,prior,view=0,snap=true
const stock={paint:'#ec4316',rim:0,wing:2,kit:1}
let config=read('r4',{...stock})
const choices={wing:['Clean','Club','Rally'],rim:['Arctic','Forged','Carbon','Glacier'],kit:['Stock','Street','Wide']}
function updateGarage(){
 $('paint').value=config.paint
 for(let k in choices)$(k).textContent=choices[k][config[k]]
 configure(config)
}
for(let [k,name] of Object.entries({wing:'SPOILER',rim:'RIMS',kit:'BODY KIT'})){
 const row=document.createElement('article')
 row.innerHTML='<small>'+name+'</small><div><button>❮</button><b id="'+k+'"></b><button>❯</button></div>'
 $('choices').appendChild(row)
 row.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{config[k]=(config[k]+(i?1:-1)+choices[k].length)%choices[k].length;updateGarage()})
}
$('paint').oninput=e=>{config.paint=e.target.value;configure(config)}
$('reset').onclick=()=>{config={...stock};updateGarage()}
$('openGarage').onclick=()=>{prior=mode;show('garage');ghost.visible=false}
$('done').onclick=()=>{save('r4',config);show(prior);snap=true}
$('model').onchange=async e=>{
 try{await importCar(e.target.files[0]);$('status').textContent='Model loaded for this session.'}
 catch(err){$('status').textContent=err.message}
}
updateGarage()
function show(state){
 mode=state;keys.clear()
 ;(state==='run'?$('hud'):document.querySelector('header')).append(gfx)
 resetMeter()
 $('menu').hidden=state==='run'||state==='garage'
 $('shade').hidden=state==='run'
 $('garage').hidden=state!=='garage'
 $('hud').hidden=state!=='run'
 if(state!=='run')mute()
}
function start(retry=false){
 if(mode==='garage')return
 soundStart()
 if(mode!=='paused'||retry){
 d=reset();time=until=acc=0;trace=[];resetSnow()
 }
 snap=true;last=performance.now();show('run')
}
function pause(){
 if(mode!=='run')return
 show('paused');$('title').textContent='PAUSED';$('go').textContent='RESUME  ❯❯';$('tag').textContent='FROSTPEAK / '+fmt(time)
}
const cameras=['CHASE','LOW','HOOD','AERIAL','CINEMA']
$('camera').onclick=()=>{view=(view+1)%cameras.length;snap=true;$('camera').textContent='C / '+cameras[view]}
$('go').onclick=()=>start()
$('pause').onclick=pause
onblur=pause
onkeydown=e=>{
 if(mode==='garage'){if(e.code==='Escape')$('done').click();return}
 if(e.code==='KeyG'&&!e.repeat){chooseQuality(presetNames[(selector.selectedIndex+1)%presetNames.length]);return}
 if(e.target===selector&&['ArrowDown','ArrowUp','Enter','Space'].includes(e.code))return
 if(e.code==='Space')e.preventDefault()
 if(e.repeat)return
 if(e.code==='KeyC'&&mode==='run')return $('camera').click()
 if(e.code==='Escape')return mode==='paused'?start():pause()
 if(e.code==='KeyR'||(e.code==='Enter'&&mode!=='run'))return start(e.code==='KeyR')
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.k)
}
function tick(){
 const gas=keys.has('KeyW')||keys.has('ArrowUp'),brake=keys.has('KeyS')||keys.has('ArrowDown'),hb=keys.has('Space')
 let input=0
 // The newest direction wins when adjacent key presses overlap.
 for(const key of keys){
  if(key==='KeyD'||key==='ArrowRight')input=1
  if(key==='KeyA'||key==='ArrowLeft')input=-1
 }
 const old=d.s
 drive(d,input,gas,brake,hb)
 time+=step
 const {s,x,yaw}=d
 if(trace.length<=time*20)trace.push([s,x,yaw])
 if(Math.floor(s/600)>Math.floor(old/600)){
 split='S'+Math.floor(s/600)+'  '+fmt(time);until=time+2
 }
 if(s>=2400){
 const record=!pb||time<pb.time
 if(record){pb={time,trace};$('best').textContent=fmt(time);save('frost-jolt1',pb)}
 show('finish')
 $('title').textContent=fmt(time);$('tag').textContent=(time<=95?'GOLD':time<=120?'SILVER':'BRONZE')+(record?'  /  NEW BEST':'  /  FINISH')
 $('go').textContent='RACE GHOST  ❯❯'
 }
}
function camera(dt){
 const {s,x,v,yaw,travel}=d
 const narrow=cam.aspect<1
 if(mode==='menu'){
 cam.position.copy(point(narrow?-10:-7.2,-5.2,2.2))
 cam.lookAt(point(0,narrow?0:-2.56,narrow?4.55:1.07));cam.fov=narrow?Math.max(57,2*Math.atan(.253/cam.aspect)*180/Math.PI):Math.max(41,72/cam.aspect)
 }else if(mode==='garage'){
 const angle=Number($('rotate').value)*Math.PI/180
 const offset=V(Math.sin(angle),0,Math.cos(angle))
 cam.position.copy(car.position).addScaledVector(offset,narrow?8.4:8.35);cam.position.y+=2.12
 cam.lookAt(car.position.clone().add(narrow?V(0,-1.75,0):V(-offset.z*1.67,.77,offset.x*1.67)))
 cam.fov=narrow?Math.max(55,2*Math.atan(.338/cam.aspect)*180/Math.PI):Math.max(34,58/cam.aspect)
 }else if(mode==='run'||snap){
 const dir=travel*.66+yaw*.14+heading(s)*.20
 const chaseRate=13+9*d.slide
 let back=view===1?5.35:6.45
 let pos=car.position.clone().add(V(-Math.sin(dir)*back,view===1?1.87:3.07,Math.cos(dir)*back))
 const aim=dir*.47+heading(s+5)*.53
 let target=car.position.clone().add(V(Math.sin(aim)*8,(view===1?.86:1.12)-8*grade(s),-Math.cos(aim)*8))
 cam.fov=57+v*.34
 if(view===2){
 pos=car.localToWorld(V(0,1.33,-1.03));target=car.localToWorld(V(0,.84,-14));cam.fov=77
 }else if(view===3){
 pos=point(s-11,x*.32,11.6);target=point(s+8,x*.57);cam.fov=60
 }else if(view===4){
 const t=time*.56
 pos=point(s-7*Math.cos(t),Math.sin(t)*6.5,3.45+Math.sin(t*2)*1.88)
 target=car.position.clone().add(V(0,.73,0));cam.fov=48
 }
 cam.position.lerp(pos,snap||view===2||view===4?1:1-Math.exp(-dt*chaseRate))
 cam.lookAt(target);snap=false
 }
 cam.updateProjectionMatrix()
}
let nextHud=0,last=performance.now()
function frame(now){
 if(mode!=='run'&&now!==last&&now-last<42){requestAnimationFrame(frame);return}
 const dt=Math.max(0,Math.min(.14,(now-last)/1000));last=now
 if(mode==='run'){
 updateMeter(now);acc+=dt
 while(acc>=step&&mode==='run'){tick();acc-=step}
 const {s,v,rpm,gear}=d
 const preview=Math.min(23,10+v*.4)
 const bend=heading(s+preview)-heading(s+1)
 $('timer').textContent=fmt(time);$('bar').value=s
 $('note').textContent=time<until?split:(surface(s)==='ice'?'ICE · ':'')+(Math.abs(bend)<.135?'STRAIGHT':(bend>0?'RIGHT ↗':'↖ LEFT')+(Math.abs(bend)/preview>.032?'  TIGHT':''))
 if(now>=nextHud){
 nextHud=now+50
 $('speed').innerHTML=Math.round(v*3.6)+' <small>KM/H</small>'
 $('tach').innerHTML='G'+gear+' &nbsp; '+Math.round(rpm/10)*10+' RPM<em style="transform:scaleX('+rpm/7500+')"></em>'
 }
 mix(d);press(d)
 const f=time*20,i=Math.floor(f),p=pb?.trace[i],q=pb?.trace[i+1]
 ghost.visible=!!q&&Math.abs(p[0]-s)>2&&Math.abs(p[0]-s)<145
 if(ghost.visible){
 const [gs,gx,gy]=p.map((n,j)=>n+(q[j]-n)*(f-i))
 ghost.position.copy(point(gs,gx,.06));ghost.rotation.set(-grade(gs),-gy,0,'YXZ')
 }
 }
 car.position.copy(point(d.s,d.x,.012));car.rotation.set(-grade(d.s),-d.yaw,0,'YXZ')
 if(mode==='run'){animateCar(d,dt)}else if(mode==='garage'){animateCar({...d,fire:0,roll:0,load:0,braking:false,steer:0,wheels:[0,0,0,0]},0)}
 camera(dt);if(mode==='run')spray(dt,d);render(dt,d,car);requestAnimationFrame(frame)
}
frame(last)