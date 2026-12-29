import {setEffectsVolume} from './audio.js'
import {Howl,Howler} from 'howler'
import {library} from './radio-library.js'
import css from './radio.css?inline'
import alpine from './alpine.mp3'
import ridge from './music/ridge.mp3'
import fuse from './music/fuse.mp3'
import torque from './music/torque.mp3'
import tunnel from './music/tunnel.mp3'
import orbit from './music/orbit.mp3'
import slip from './music/slip.mp3'
import rush from './music/rush.mp3'

const song=(title,url)=>({title,url,format:'mp3'})
const stations=[
 ['Alpine FM','Melodic house','#56e2d2',[song('Alpine Air',alpine),song('First Light',ridge)]],
 ['Redline','Phonk / electro','#ff6036',[song('Short Fuse',fuse),song('Torque Limit',torque)]],
 ['Midnight Drive','Synthwave','#c499ff',[song('Tunnel Vision',tunnel),song('Low Orbit',orbit)]],
 ['Velocity','Drum & bass','#d2f866',[song('Slipstream',slip),song('Rush Hour',rush)]],
 ['My Music','On this device','#82b7ff',[]],
 ['Radio Off','Engine only','#b8c7d4',[]]
]
const art=[
 '<path d="M0 70 33 22 47 40 66 14 100 61V100H0"/><path fill="#102a38" d="M0 83 36 44 54 60 74 39 100 76V100H0"/>',
 '<path d="M0 95 50 5H69L19 95ZM33 95 83 5H100L52 95ZM65 95 100 32V66L84 95Z"/>',
 '<circle cx="50" cy="47" r="33"/><path stroke="#190d30" stroke-width="5" d="M0 48H100M0 59H100M0 70H100"/><path d="M29 100 48 74 38 100M71 100 52 74 62 100"/>',
 '<path d="M0 19H86L49 52H95L13 96 43 63H4L50 31H0Z"/>',
 '<path d="M37 23 78 15V65H70V31L45 36V74H37Z"/><circle cx="32" cy="74" r="13"/><circle cx="65" cy="65" r="13"/>',
 '<path stroke="currentColor" stroke-width="7" fill="none" d="M50 14V49M32 28A31 31 0 1 0 68 28"/>'
]
const cover=i=>'<svg aria-hidden="true" viewBox="0 0 100 100" style="color:'+stations[i][2]+'">'+art[i]+'</svg>'
const key='oversteer-radio-v1'
export function createRadio(endless){
 document.head.appendChild(document.createElement('style')).textContent=css
 const $=id=>document.getElementById(id)
 const button=$('radio'),panel=$('radioPanel'),toast=$('nowPlaying')
 $('gfx').before(button)
 button.hidden=false
 let prefs={}
 try{prefs=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const initial=endless&&localStorageSafe() ? 0 : 5
 function localStorageSafe(){try{return localStorage.getItem('alpine-radio')!=='"off"'}catch{return true}}
 let station=Number.isInteger(prefs.station)&&stations[prefs.station]?prefs.station:initial
 let index=Number.isInteger(prefs.index)?prefs.index:0
 let volume=Number.isFinite(prefs.volume)?Math.max(0,Math.min(1,prefs.volume)):.21
 let fx=Number.isFinite(prefs.fx)?Math.max(0,Math.min(1,prefs.fx)):1,fxOn=prefs.fxOn!==false
 let repeat=!!prefs.repeat,shuffle=!!prefs.shuffle,previous=prefs.previous>=0&&prefs.previous<5?prefs.previous:0
 let lastIndex=Number.isInteger(prefs.lastIndex)?prefs.lastIndex:0
 let mode='menu',current=null,warm=null,paused=false,timer,libraryReady=false
 const list=()=>stations[station][3]
 const personal=stations[4][3]
 function save(){
  try{localStorage.setItem(key,JSON.stringify({station,index,volume,fx,fxOn,shuffle,repeat,previous,lastIndex}))}catch{}
 }
 function message(text){$('radioStatus').textContent=text}
 function dispose(entry){
  if(!entry)return
  entry.sound.unload()
  if(entry.blob)URL.revokeObjectURL(entry.blob)
 }
 function clear(){
  const old=current
  current=null
  dispose(old);dispose(warm);warm=null
  toast.hidden=true;clearTimeout(timer)
 }
 function announce(){
  if(mode!=='run')return
  toast.innerHTML=cover(station)+'<div><small></small><b></b></div>'
  toast.querySelector('small').textContent=stations[station][0]
  toast.querySelector('b').textContent=list()[index]?.title||'Radio Off'
  toast.hidden=false
  clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,3600)
 }
 function make(track){
  const blob=track.file?URL.createObjectURL(track.file):null
  const sound=new Howl({src:[blob||track.url],format:[track.format],html5:!!blob,volume,preload:false})
  const entry={track,sound,blob}
  sound.on('loaderror',()=>{
   entry.failed=true
   if(current===entry){message('Cannot load this track. Try another.');paused=true;clear();draw()}
  })
  sound.on('playerror',()=>{
   if(current!==entry)return
   paused=true;clear();message('Playback blocked. Tap Play to retry.');draw()
  })
  sound.on('play',()=>{
   if(current!==entry)return
   if(mode!=='run'||paused){sound.pause();return}
   announce();draw()
  })
  sound.on('end',()=>{
   if(current!==entry||mode!=='run'||paused)return
   if(repeat||list().length===1){sound.play();return}
   skip(1,true)
  })
  return entry
 }
 function sync(){
  const track=list()[index]
  if(mode!=='run'||paused||!track){
   current?.sound.pause()
   toast.hidden=true
   return
  }
  if(current?.track!==track){
   const next=warm?.track===track&&!warm.failed?warm:null
   if(next)warm=null
   clear()
   current=next||make(track)
   current.sound.volume(volume)
   if(current.sound.state()==='unloaded')current.sound.load()
  }
  if(current&&!current.sound.playing())current.sound.play()
 }
 function choose(i,n=0){
  if(i===4&&!personal.length){
   message('Choose audio files to start My Music.')
   $('radioFiles').click()
   return
  }
  if(i===5&&station!==5){previous=station;lastIndex=index}
  station=i;index=n;paused=false
  message('');save()
  if(!list().length||current?.track!==list()[index])clear()
  sync();draw()
 }
 function skip(delta,auto=false){
  const size=list().length
  if(!size)return
  if(auto&&shuffle&&size>1)delta=1+Math.floor(Math.random()*(size-1))
  choose(station,(index+size+delta)%size)
 }
 function cycle(){
  let next=(station+1)%stations.length
  if(next===4&&!personal.length)next=5
  choose(next)
 }
 function toggle(){
  if(station===5){
   const target=previous===4&&!personal.length?0:previous
   choose(target,stations[target][3][lastIndex]?lastIndex:0)
  }
  else choose(5)
 }
 function draw(){
  button.textContent='♫ '+(station===5?'Radio':stations[station][0])
  button.title='Radio · T to switch · N to mute'
  button.setAttribute('aria-label','Radio · '+stations[station][0])
  panel.style.setProperty('--tint',stations[station][2])
  for(const [i,b] of [...$('stations').children].entries())b.setAttribute('aria-pressed',String(i===station))
  $('radioTitle').textContent=list()[index]?.title||stations[station][0]
  $('radioToggle').textContent=station===5?'Off':paused?'Play':'On'
  $('radioToggle').setAttribute('aria-pressed',String(station!==5&&!paused))
  $('radioBack').disabled=$('radioNext').disabled=list().length<2
  $('radioShuffle').setAttribute('aria-pressed',String(shuffle))
  $('radioRepeat').setAttribute('aria-pressed',String(repeat))
  $('radioVolume').value=Math.round(volume*100)
  $('radioGain').textContent=Math.round(volume*100)+'%'
  $('songs').replaceChildren()
  list().forEach((track,i)=>{
   const row=document.createElement('div'),b=document.createElement('button')
   b.textContent=(index===i?'▶  ':'')+track.title
   b.onclick=()=>choose(station,i)
   row.append(b)
   if(station===4){
    const del=document.createElement('button')
    del.textContent='×';del.setAttribute('aria-label','Remove '+track.title)
    del.onclick=async()=>{
     try{await library.remove(track.id)}catch{message('Cannot update storage on this device.')}
     const at=personal.indexOf(track)
     if(at<0)return
     personal.splice(at,1)
     if(station!==4)return
     if(!personal.length)choose(5)
     else if(at===index)choose(4,index%personal.length)
     else{if(at<index)index--;save();draw()}
    }
    row.append(del)
   }
   $('songs').append(row)
  })
 }
 stations.forEach(([name,genre],i)=>{
  const b=document.createElement('button')
  b.innerHTML=cover(i)+'<span>'+name+'<small>'+genre+'</small></span>'
  b.onclick=()=>choose(i)
  $('stations').append(b)
 })
 const ready=library.read().then(rows=>personal.push(...rows)).catch(()=>message('Device storage unavailable. Imports last until reload.')).finally(()=>{
  libraryReady=true
  if(station===4&&!personal.length)station=5
  if(!list()[index])index=0
  draw()
  if(station===4)sync()
 })
 $('radioFiles').onchange=async e=>{
  const files=[...e.target.files];e.target.value=''
  await ready
  const rows=[]
  for(const file of files){
   const format=file.name.split('.').pop().toLowerCase()
   if(!file.size||!['mp3','ogg','wav','m4a','aac','flac','webm'].includes(format)||!Howler.codecs(format))continue
   rows.push({id:Date.now().toString()+'-'+String(rows.length).padStart(5,'0'),title:file.name.replace(/\.[^.]+$/,''),file,format})
  }
  if(!rows.length)return message('Choose a supported audio file such as MP3 or WAV.')
  const start=personal.length
  personal.push(...rows);choose(4,start)
  if(rows.length!==files.length)message('Skipped unsupported files.')
  try{await library.add(rows)}catch{message('Storage full or unavailable. New tracks last until reload.')}
 }
 $('radioImport').onclick=()=>$('radioFiles').click()
 $('radioToggle').onclick=()=>{if(paused){paused=false;message('');sync();draw()}else toggle()}
 $('radioNext').onclick=()=>skip(1)
 $('radioBack').onclick=()=>skip(-1)
 $('radioShuffle').onclick=()=>{shuffle=!shuffle;save();draw()}
 $('radioRepeat').onclick=()=>{repeat=!repeat;save();draw()}
 $('radioVolume').oninput=e=>{
  volume=Number(e.target.value)/100
  current?.sound.volume(volume);save();$('radioGain').textContent=e.target.value+'%'
 }
 function effects(){
  $('fxToggle').textContent=fxOn?'On':'Off'
  $('fxToggle').setAttribute('aria-pressed',String(fxOn))
  $('fxVolume').value=Math.round(fx*100)
  $('fxGain').textContent=Math.round(fx*100)+'%'
  setEffectsVolume(fxOn?fx:0)
 }
 effects()
 $('fxToggle').onclick=()=>{fxOn=!fxOn;effects();save()}
 $('fxVolume').oninput=e=>{fx=Number(e.target.value)/100;effects();save()}
 $('radioClose').onclick=()=>panel.close()
 button.onclick=()=>{button.blur();if(mode==='run')cycle();else panel.showModal()}
 // Keep just the current track and one upcoming built-in song in memory.
 setInterval(()=>{
  if(!current?.sound.playing()||mode!=='run'||station>=4||repeat||warm)return
  const left=current.sound.duration()-current.sound.seek()
  if(left>0&&left<9){warm=make(list()[(index+1)%list().length]);warm.sound.load()}
 },500)
 addEventListener('pagehide',clear)
 addEventListener('pageshow',e=>{if(e.persisted)sync()})
 draw()
 return {
  state(next){
   mode=next
   if(panel.open)panel.close()
   if(mode==='run')$('pause').before(button)
   else $('gfx').before(button)
   button.hidden=!['menu','paused','run'].includes(mode)
   if(mode==='run'&&station===4&&!libraryReady)return
   sync()
  },
  key(code){
   if(code==='KeyN')toggle()
   else if(code==='KeyT')cycle()
   else if(code==='BracketLeft')skip(-1)
   else if(code==='BracketRight')skip(1)
   else return false
   return true
  }
 }
}
