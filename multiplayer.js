import {Peer} from 'peerjs'
import {circuit} from './course.mjs'
import {reset} from './physics.mjs'
import {soundStart,mute} from './audio.js'

const $=id=>document.getElementById(id)
const dialog=$('lobby'),status=$('roomStatus')
const prefix='oversteer-v1-'+(circuit?'e':'f')+'-'
async function hasRelay(){
 if(location.protocol==='file:')return false
 try{
  const res=await fetch('/race-transport',{method:'HEAD',signal:AbortSignal.timeout(3500)})
  return res.headers.get('X-Oversteer')==='relay'
 }catch{return false}
}
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('')

// Private two-driver, non-contact races. Local inputs never wait on the network.
// Only pose and timing data cross the data channel. No rankings for peer times.
export function multiplayer(launch,finish){
 let requested=false,otherReady=false
 let peer,link,timeout,host,remote,target,lastPacket,sent,go,localTime,left
 function close(){
  const old=peer
  peer=link=remote=target=null
  clearTimeout(timeout);timeout=null
  old?.destroy()
  $('hostRoom').disabled=$('joinRoom').disabled=false
 }
 function lost(message){
  if(remote){
   if(remote.finish&&localTime){left=true;$('go').textContent='NEW ROOM  ❯❯';return}
   if(!remote.finish&&!left){
    left=true
    remote.name='LEFT'
    if(localTime)finish(localTime,0)
   }
   return
  }
  close()
  status.textContent=message
 }
 function start(delay){
  requested=otherReady=false;target=null
  clearTimeout(timeout)
  go=performance.now()+delay
  lastPacket=performance.now()
  sent=localTime=0;left=false
  remote={...reset(),name:'RIVAL',laneSide:host?1:-1,x:host?1.65:-1.65,finish:0}
  dialog.close()
  launch(remote,-remote.x)
 }
 function match(){
  if(!requested||!otherReady||!host||!link?.open)return
  sent=performance.now();link.send(['replayPing'])
 }
 function receive(packet){
  if(!Array.isArray(packet))return
  if(!remote){
   if(packet[0]==='ping'&&!host)link.send(['pong'])
   else if(packet[0]==='pong'&&host){
    const latency=Math.min(700,(performance.now()-sent)/2)
    link.send(['start',3200-latency])
    start(3200)
   }else if(packet[0]==='start'&&!host&&Number.isFinite(packet[1]))start(Math.max(2500,Math.min(3200,packet[1])))
   return
  }
  if(remote.finish&&localTime&&!left){
   if(packet[0]==='again'){
    otherReady=true
    if(!requested)$('go').textContent='ACCEPT REMATCH ❯❯'
    match()
   }
   if(requested&&otherReady&&packet[0]==='replayPing'&&!host)link.send(['replayPong'])
   if(requested&&otherReady&&packet[0]==='replayPong'&&host){
    link.send(['restart',3200-Math.min(700,(performance.now()-sent)/2)])
    start(3200)
   }else if(requested&&otherReady&&packet[0]==='restart'&&!host&&Number.isFinite(packet[1]))start(Math.max(2500,Math.min(3200,packet[1])))
   return
  }
  if(remote.finish||left||packet.length!==10||!packet.every(Number.isFinite))return
  const [s,x,yaw,v,roll,load,wheel,brake,atlas,time]=packet
  if(s<0||s>2401||Math.abs(x)>6||Math.abs(yaw)>18||v<0||v>80||
    Math.max(Math.abs(roll),Math.abs(load),Math.abs(wheel))>1||time<0||time>86400)return
  lastPacket=performance.now()
  target={s,x,yaw,v,roll,load}
  remote.wheels[0]=remote.wheels[1]=wheel
  remote.braking=!!brake;remote.atlas=!!atlas
  if(s>=2400&&time){
   remote.finish=time;remote.s=2400
   if(localTime)finish(localTime,time)
  }
 }
 function attach(conn){
  if(link||remote){conn.close();return}
  link=conn
  clearTimeout(timeout)
  timeout=setTimeout(()=>lost('Connection timed out. Try a new room.'),25000)
  conn.on('open',()=>{
   if(link!==conn)return
   status.textContent='Connected · Starting race'
   if(host){sent=performance.now();conn.send(['ping'])}
  })
  conn.on('data',packet=>{if(link===conn)receive(packet)})
  for(const event of ['close','error'])conn.on(event,()=>{if(link===conn)lost('Connection lost. Try a new room.')})
 }
 function waiting(id){
  clearTimeout(timeout)
  timeout=setTimeout(()=>lost('Room expired. Create another to retry.'),180000)
  status.textContent='ROOM  '+id+'  ·  Waiting for rival'
 }
 function relay(id){
  const url=new URL('/race-room/'+(host?'host':'join')+'/'+(circuit?'e':'f')+'-'+id,location.href)
  url.protocol=location.protocol==='https:'?'wss:':'ws:'
  const socket=new WebSocket(url)
  const current=peer={destroy:()=>socket.close()}
  const conn={
   get open(){return socket.readyState===WebSocket.OPEN},
   send(packet){if(this.open)socket.send(JSON.stringify(packet))}
  }
  socket.onclose=()=>{if(peer===current)lost('Room unavailable. Check the code and course.')}
  socket.onmessage=e=>{
   if(peer!==current)return
   let packet
   try{packet=JSON.parse(e.data)}catch{return}
   if(!link&&packet==='waiting')waiting(id)
   else if(!link&&packet==='ready'){
    link=conn
    if(host){sent=performance.now();conn.send(['ping'])}
   }else if(link)receive(packet)
  }
 }
 async function connect(create){
  host=create
  const id=host?code():$('roomCode').value.trim().toUpperCase()
  if(!/^[A-Z2-9]{6}$/.test(id)){status.textContent='Enter the six-character room code.';return}
  soundStart()
  $('hostRoom').disabled=$('joinRoom').disabled=true
  status.textContent='Connecting…'
  timeout=setTimeout(()=>lost('Connection timed out. Check your networks and course.'),25000)
  const attempt=timeout
  const local=await hasRelay()
  if(timeout!==attempt||!dialog.open)return
  if(local)return relay(id)
  const current=peer=new Peer(host?prefix+id:undefined)
  current.on('error',()=>{if(peer===current&&!remote)lost('Room unavailable. Check the course and code or try another network.')})
  current.on('connection',conn=>{if(current===peer&&host)attach(conn);else conn.close()})
  current.on('open',()=>{
   if(peer!==current)return
   if(!host){attach(current.connect(prefix+id,{reliable:true,serialization:'json'}));return}
   waiting(id)
  })
 }
 $('hostRoom').onclick=()=>connect(true)
 $('joinRoom').onclick=()=>connect(false)
 $('cancelRoom').onclick=()=>dialog.close()
 dialog.onclose=()=>{if(!remote){close();mute()}}
 function send(d,atlas,time){
  if(link?.open&&!left)link.send([d.s,d.x,d.yaw,d.v,d.roll,d.load,d.wheels[0],+d.braking,+atlas,time])
 }
 return {
  rematch(){
   if(!remote?.finish||!localTime||left||!link?.open)return false
   if(!requested){
    requested=true;link.send(['again']);$('go').textContent='WAITING FOR RIVAL'
    timeout=setTimeout(()=>{if(requested)lost()},30000)
    match()
   }
   return true
  },
  open(){close();status.textContent='Create a room or enter a code.';dialog.showModal()},
  close,
  get active(){return !!remote},
  get left(){return left},
  get elapsed(){return Math.max(0,(performance.now()-go)/1000)},
  get remaining(){return Math.max(0,go-performance.now())},
  update(d,atlas,dt){
   const now=performance.now()
   if(now-lastPacket>12000&&!left&&!remote.finish)lost()
   if(now-sent>50&&!localTime){send(d,atlas,0);sent=now}
   if(target&&!remote.finish)for(const key in target)remote[key]+=(target[key]-remote[key])*(1-Math.exp(-dt*18))
  },
  done(d,atlas,time){
   localTime=time;send(d,atlas,time)
   if(remote.finish||left)finish(time,remote.finish)
  }
 }
}
