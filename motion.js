import * as T from 'three'
import {scene,point,cam} from './stage.js'
import {grade} from './physics.mjs'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const canvas=document.createElement('canvas')
canvas.width=canvas.height=128
const ctx=canvas.getContext('2d')
const fade=ctx.createRadialGradient(64,64,10,64,64,64)
fade.addColorStop(0,'#000d');fade.addColorStop(1,'#0000')
ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
const shade=new T.Mesh(new T.PlaneGeometry(3.7,6.2),new T.MeshBasicMaterial({
 map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
}))
scene.add(shade)
const wind=document.createElement('canvas')
wind.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1'
document.body.append(wind)
const c=wind.getContext('2d')
const streaks=Array.from({length:36},(_,i)=>({a:i*2.4,t:Math.random(),rate:.7+Math.random()}))
export function motionEffects(d,dt,running){
 shade.visible=running&&(d.airborne||d.landing>.05)
 if(shade.visible){
  shade.position.copy(point(d.s,d.x,.07))
  shade.rotation.set(-Math.PI/2-grade(d.s),-d.yaw,0,'YXZ')
  shade.material.opacity=.8/(1+d.height*.23)
 }
 const speed=T.MathUtils.smoothstep(d.v,21,45)
 wind.hidden=!running||reduced.matches||speed===0
 if(!running||reduced.matches)return
 cam.position.y-=.17*d.landing**2
 if(wind.hidden)return
 if(wind.width!==innerWidth||wind.height!==innerHeight){wind.width=innerWidth;wind.height=innerHeight}
 const w=wind.width,h=wind.height
 c.clearRect(0,0,w,h)
 c.lineWidth=1.4
 const gust=Math.sin(performance.now()*.0017)*.13+(d.travel-d.yaw)*.65
 for(const p of streaks){
  p.t=(p.t+dt*(.7+speed)*p.rate)%1
  const r=.23+p.t*p.t*.49
  const x=w*Math.cos(p.a),y=h*Math.sin(p.a)
  const len=.025+.11*speed*p.t
  c.strokeStyle='rgba(240,250,255,'+(.46*speed*Math.sin(Math.PI*p.t))+')'
  c.beginPath();c.moveTo(w*.5+x*r,h*.46+y*r)
  c.lineTo(w*.5+x*(r+len)+gust*w*len,h*.46+y*(r+len))
  c.stroke()
 }
}
