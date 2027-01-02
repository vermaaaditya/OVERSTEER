import {tunnel} from './maps.mjs'
let fxBus,fxLevel=1
export function setEffectsVolume(value){
 fxLevel=Math.min(1,Math.max(0,value))
 if(fxBus)set(fxBus.gain,fxLevel,.015)
}
let windGain,windFilter,tyreFilter,skidPan,roadWash,tunnelGain,impactFilter,gravel,landingId=0
let impactGain,scrapeGain,hitId=0
let ctx,master,rumble,whine,hiss,noise,filter,intake,boost,tire,burst,previous=0
let coast,coastGain,vent,pipeGain,pressure=0,priorLoad=0,priorGear=1,lastTime=0,lastVent=-1

const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v))
function set(p,v,t=.036){p.setTargetAtTime(v,ctx.currentTime,t)}
function prepare(){
 if(!window.AudioContext)return
 if(!ctx){
 ctx=new AudioContext()
 loadEffects()
 const gain=(node,v=0)=>{const g=ctx.createGain();g.gain.value=v;node.connect(g);return g}
 const band=(type,f,q)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b}
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=5;fxBus=ctx.createGain();fxBus.gain.value=fxLevel;comp.connect(fxBus);fxBus.connect(ctx.destination)
 master=ctx.createGain();master.gain.value=0;master.connect(comp)
 installMotor()
 const osc=(type)=>{const a=ctx.createOscillator();a.type=type;a.start();return a}
 // Four exhaust pulses per 720-degree cycle, unequal amplitudes and manifold delay.
 rumble=osc('sine')
 const real=new Float32Array(97),imag=real.slice()
 for(let h=1;h<=96;h++)for(let j=0;j<4;j++){
 const phase=h*(j*Math.PI*.5+[0,.017,-.012,.026][j])
 const power=[1,.81,.95,.73][j]/(1+h*.09)
 real[h]+=Math.cos(phase)*power;imag[h]+=Math.sin(phase)*power
 }
 rumble.setPeriodicWave(ctx.createPeriodicWave(real,imag))
 filter=band('lowpass',480,.68)
 rumble.connect(filter);intake=gain(filter);intake.connect(master)
 const pipe=band('peaking',157,1.3);pipe.gain.value=6
 const delay=ctx.createDelay();delay.delayTime.value=.0124
 filter.connect(delay);delay.connect(pipe);pipeGain=gain(pipe);pipeGain.connect(master)
 // Closed throttle exhaust has a longer, less even pulse and less high end.
 const falloff=real.map((v,i)=>v*(i%4===0?.55:1.6)/(1+i*.12))
 const lag=imag.map((v,i)=>(v+.17*real[i])/(1+i*.08))
 coast=osc('sine');coast.setPeriodicWave(ctx.createPeriodicWave(falloff,lag))
 const resonator=band('lowpass',890,1.13)
 coast.connect(resonator);coastGain=gain(resonator);coastGain.connect(master)
 whine=osc('sine');boost=gain(whine);boost.connect(master)
 noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 hiss=ctx.createBufferSource();hiss.buffer=noise;hiss.loop=true;hiss.start()
 windFilter=band('lowpass',850,.65)
 hiss.connect(windFilter);windGain=gain(windFilter);windGain.connect(master)
 gravel=band('bandpass',580,.75)
 hiss.connect(gravel);scrapeGain=gain(gravel);scrapeGain.connect(master)
 impactFilter=band('lowpass',870,1.2)
 hiss.connect(impactFilter);impactGain=gain(impactFilter);impactGain.connect(master)
 tyreFilter=band('bandpass',1470,.65);hiss.connect(tyreFilter);tire=gain(tyreFilter)
 skidPan=ctx.createStereoPanner()
 tire.connect(skidPan).connect(master)
 const spray=band('bandpass',3100,.48)
 hiss.connect(spray);roadWash=gain(spray);roadWash.connect(master)
 const echo=ctx.createDelay(.2),bounce=band('lowpass',1700,.8)
 echo.delayTime.value=.086
 filter.connect(echo);coastGain.connect(echo);tire.connect(echo)
 echo.connect(bounce);tunnelGain=gain(bounce);tunnelGain.connect(master)
 const pop=band('lowpass',1650,.7);hiss.connect(pop);burst=gain(pop);burst.connect(master)
 const relief=band('bandpass',3250,1.7);hiss.connect(relief);vent=gain(relief);vent.connect(master)
 }
}
export function soundStart(){
 prepare()
 if(!ctx)return
 previous=pressure=priorLoad=0
 lastTime=ctx.currentTime
 ctx.resume();set(master.gain,.62)
}
export function mute(){stopCall();if(master)set(master.gain,0,.014)}
export function mix(d){
 if(!ctx)return
 const now=ctx.currentTime,dt=clamp(now-lastTime,.001,.1)
 const load=d.throttle*(d.shift>.04?.11:1),rev=clamp((d.rpm-1100)/5900)
 const limiter=d.rpm>6890&&Math.sin(now*87)<0?.52:1
 const mud=d.surface==='mud',asphalt=d.surface==='asphalt',depth=d.water||0
 const power=clamp(load*limiter+(depth*.16+(d.spin||0)*.07)*load)
 const spool=power*rev
 pressure+=(spool-pressure)*(1-Math.exp(-dt*(spool>pressure?5:10)))
 if((priorLoad>.62&&load<=.62||priorGear<d.gear)&&pressure>.19&&now-lastVent>.23){
  vent.gain.cancelScheduledValues(now)
  vent.gain.setValueAtTime(.001,now)
  vent.gain.linearRampToValueAtTime(.33*pressure,now+.017)
  vent.gain.exponentialRampToValueAtTime(.001,now+.295)
  lastVent=now
 }
 priorGear=d.gear;priorLoad=load;lastTime=now
 const blend=.38
 set(rumble.frequency,d.rpm/120,.016)
 set(coast.frequency,d.rpm/120,.022)
 set(filter.frequency,300+d.rpm*.156+power*1540)
 set(intake.gain,blend*(.11+.59*Math.sqrt(power)))
 set(pipeGain.gain,blend*(.055+.126*power))
 set(coastGain.gain,blend*(.19+.21*rev)*Math.sqrt(1-power))
 set(whine.frequency,460+d.rpm*.164+pressure*970)
 set(boost.gain,pressure*.025)
 mixMotor(d.rpm,power)
 set(tunnelGain.gain,tunnel(d.s)?.22:0,.18)
 set(gravel.frequency,asphalt?1470:mud?290:580)
 set(impactFilter.frequency,asphalt?1780:mud?590:870)
 set(scrapeGain.gain,.32*d.scrape*clamp(d.v/20),.045)
 if(d.landing>.01&&d.landId&&landingId!==d.landId){
  const hit=clamp(d.landing),pitch=asphalt?139:mud?76:102
  knock(now,pitch,.09+.3*hit,.16+.095*hit)
  knock(now+.057,pitch*.79,.05+.16*hit,.11)
 }
 landingId=d.landId||0
 if(d.impact>0&&d.crashId>0&&hitId!==d.crashId){
  const k=d.crashStrength
  impactGain.gain.cancelScheduledValues(now)
  impactGain.gain.setValueAtTime(.36+1.3*k,now)
  impactGain.gain.exponentialRampToValueAtTime(.001,now+.16+.18*k)
  const thud=ctx.createOscillator(),env=ctx.createGain()
  thud.frequency.value=107;thud.frequency.exponentialRampToValueAtTime(41,now+.13)
  env.gain.value=.14+.46*k;env.gain.exponentialRampToValueAtTime(.001,now+.19)
  thud.connect(env).connect(master);thud.start();thud.stop(now+.2)
 }
 hitId=d.crashId
 const airflow=clamp((d.v-10)/36)
 set(windFilter.frequency,400+1400*airflow,.12)
 set(windGain.gain,airflow**2*(.22+.04*Math.sin(now*4.1))+(d.airborne?.09:0),.1)
 const drift=clamp(Math.abs(d.travel-d.yaw)*2.5)
 set(skidPan.pan,clamp(d.roll*.6,-.65,.65),.07)
 set(tyreFilter.frequency,depth>0?1050:mud?420+120*d.throttle:asphalt?790+drift*520:1470)
 set(tyreFilter.Q,asphalt?.65+drift*3:.65)
 const roll=.0027*d.v*(mud?1.5:asphalt?.57:1)
 set(tire.gain,d.airborne?0:roll+drift*(asphalt?.19:.085))
 set(roadWash.gain,d.airborne?0:Math.sqrt(depth)*clamp(d.v/16)*.62,.06)
 if(d.fire>0&&!previous){
 const now=ctx.currentTime
 burst.gain.cancelScheduledValues(now);burst.gain.setValueAtTime(1.1,now)
 burst.gain.exponentialRampToValueAtTime(.001,now+.103)
 const thump=ctx.createOscillator(),g=ctx.createGain()
 thump.connect(g).connect(master);thump.frequency.value=186
 thump.frequency.exponentialRampToValueAtTime(41,now+.105)
 g.gain.value=.83;g.gain.exponentialRampToValueAtTime(.001,now+.118)
 thump.start();thump.stop(now+.12)
 }
 previous=d.fire
}

// The R4's original engine bank is built locally once, before the first start.
// Each loop spans an integral number of four-stroke cycles. The two passes
// settle the manifold resonances and make the loop seam continuous.
const banks=[]
function makeNote(ctx,rpm,lift){
 const hz=24000, n=hz, cycle=120/rpm, period=hz*cycle
 const buffer=ctx.createBuffer(1,n,hz),data=buffer.getChannelData(0)
 let seed=rpm+(lift?1201:3)
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)*2-1
 const pulses=new Float32Array(n)
 for(let i=0;i<rpm/30;i++){
  const cylinder=i%4
  const amp=[1,.91,.78,.98][cylinder]*(1+rand()*(lift?.19:.065))
  const start=Math.round(period*(i/4+[0,.003,-.004,.002][cylinder]+rand()*.0016))
  const width=lift?53:30
  for(let j=0;j<width*7;j++){
   const t=j/width
   const blow=(1-Math.exp(-t*15))*Math.exp(-t)
   const edge=rand()*(lift?.19:.38)*Math.exp(-t*.75)
   pulses[(start+j+n)%n]+=amp*(blow*(1+edge)-.51*t*t*Math.exp(-t))
  }
 }
 const modes=(lift?[[92,20,.74],[207,51,.44],[471,110,.25],[1035,380,.15]]:
 [[120,42,.72],[289,82,.48],[590,140,.37],[1120,290,.24],[2400,530,.17]]).map(([f,b,g])=>{
  const r=Math.exp(-Math.PI*b/hz)
  return {a:2*r*Math.cos(2*Math.PI*f/hz),b:r*r,g:g*(1-r),x:0,y:0}
 })
 let peak=0
 for(let i=0;i<2*n;i++){
  const j=i%n
  const pressure=pulses[j]-.39*pulses[(j+n-119)%n]+.24*pulses[(j+n-203)%n]
  let sample=.18*pressure
  for(const m of modes){
   const y=m.a*m.x-m.b*m.y+pressure
   sample+=m.g*(y-m.y)
   m.y=m.x;m.x=y
  }
  data[j]=Math.tanh(sample*(lift?1.25:2.2))
  if(i>=n)peak=Math.max(peak,Math.abs(data[j]))
 }
 for(let i=0;i<n;i++)data[i]/=peak
 return buffer
}
function installMotor(){
 for(const rpm of [1200,3000,4800,6600])for(const lift of [false,true]){
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=makeNote(ctx,rpm,lift);source.loop=true
  gain.gain.value=0
  source.connect(gain).connect(master)
  banks.push({rpm,lift,source,gain})
 }
 const start=ctx.currentTime+.01
 for(const note of banks)note.source.start(start)
}
function mixMotor(rpm,power){
 for(const note of banks){
  const distance=Math.abs(note.rpm-clamp(rpm,1200,6600))/1800
  const blend=Math.cos(Math.min(1,distance)*Math.PI*.5)
  const load=note.lift?Math.sqrt(1-power)*.28:Math.sqrt(power)*.57
  set(note.source.playbackRate,rpm/note.rpm,.021)
  set(note.gain.gain,blend*load,.035)
 }
}
import pickup from './sounds/confirmation_001.wav?inline'
import nitro from './sounds/maximize_004.wav?inline'
import tick from './sounds/tick_002.wav?inline'
import start0 from './sounds/start0.wav?inline'
import start1 from './sounds/start1.wav?inline'
import start2 from './sounds/start2.wav?inline'
import start3 from './sounds/start3.wav?inline'
const samples={},calls=[]
function loadEffects(){
 for(const [id,url] of Object.entries({start3,start2,start1,start0,pickup,nitro,tick})){
  const bytes=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
  const loaded=ctx.decodeAudioData(bytes.buffer).then(buffer=>samples[id]=buffer).catch(()=>null)
  if(id.startsWith("start"))calls[+id.at(-1)]=loaded
 }
}
export function effect(id){
 if(!samples[id])return
 const source=ctx.createBufferSource()
 source.buffer=samples[id]
 source.playbackRate.value=id==='nitro'?.68:1
 source.connect(master)
 source.start()
}

// Short damped mechanical contacts. All transients follow the SFX mixer.
function knock(at,pitch,level,duration){
 const oscillator=ctx.createOscillator(),env=ctx.createGain()
 oscillator.frequency.setValueAtTime(pitch,at)
 oscillator.frequency.exponentialRampToValueAtTime(pitch*.4,at+duration)
 env.gain.setValueAtTime(0,at)
 env.gain.linearRampToValueAtTime(level,at+.004)
 env.gain.exponentialRampToValueAtTime(.0001,at+duration)
 oscillator.connect(env).connect(master)
 oscillator.start(at);oscillator.stop(at+duration)
}

// A short rising air sweep and a shutter click, independent of the engine fade.
export function victory(){
 if(!ctx||!noise||ctx.state!=='running')return
 const now=ctx.currentTime
 const source=ctx.createBufferSource(),sweep=ctx.createBiquadFilter(),gain=ctx.createGain()
 source.buffer=noise
 sweep.type='bandpass';sweep.Q.value=.86
 sweep.frequency.setValueAtTime(270,now)
 sweep.frequency.exponentialRampToValueAtTime(3350,now+.24)
 sweep.frequency.exponentialRampToValueAtTime(520,now+.64)
 const comp=ctx.createDynamicsCompressor()
 source.connect(sweep).connect(gain).connect(comp).connect(fxBus)
 gain.gain.setValueAtTime(0,now)
 gain.gain.linearRampToValueAtTime(.23,now+.22)
 gain.gain.exponentialRampToValueAtTime(.0001,now+.71)
 source.start();source.stop(now+.72)
 for(const t of [.23,.275]){
  const click=ctx.createBufferSource(),env=ctx.createGain()
  click.buffer=noise
  env.gain.setValueAtTime(.18,now+t)
  env.gain.exponentialRampToValueAtTime(.0001,now+t+.036)
  click.connect(env).connect(comp);click.start(now+t);click.stop(now+t+.04)
 }
}

let call,cueToken=0
function stopCall(){
 cueToken++
 if(call){call.stop();call=null}
}
export function startCue(beat){
 if(!ctx)return
 stopCall()
 const now=ctx.currentTime
 const tone=ctx.createOscillator(),gain=ctx.createGain()
 tone.frequency.value=beat?690:1380
 gain.gain.setValueAtTime(0,now)
 gain.gain.linearRampToValueAtTime(.075,now+.006)
 gain.gain.exponentialRampToValueAtTime(.0001,now+(beat?.14:.37))
 tone.connect(gain).connect(fxBus)
 tone.start(now);tone.stop(now+.4)
 // Decoding may still be in flight on the very first grid.
 const token=cueToken
 calls[beat]?.then(clip=>{
  if(!clip||token!==cueToken||ctx.currentTime-now>.38)return
  call=ctx.createBufferSource()
  call.buffer=clip
  const level=ctx.createGain()
  level.gain.value=.72
  call.connect(level).connect(fxBus)
  call.start(Math.max(now+.035,ctx.currentTime))
 })
}
