import * as T from 'three'
import {scene,point,overlay} from './stage.js'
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
// One screen-space batch drawn after grading. No second full-size composited
// canvas or per-frame 2D path rasterization.
const count=36,positions=new Float32Array(count*4*3),indices=[],sides=[]
const streaks=Array.from({length:count},(_,i)=>{
 const j=i*4
 indices.push(j,j+1,j+2,j+2,j+1,j+3)
 sides.push(-1,1,-1,1)
 return {x:Math.cos(i*2.4),y:Math.sin(i*2.4),t:Math.random(),rate:.7+Math.random()}
})
const geometry=new T.BufferGeometry()
const vertices=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage)
geometry.setAttribute('position',vertices)
geometry.setAttribute('edge',new T.Float32BufferAttribute(sides,1))
geometry.setIndex(indices)
const wind=new T.Mesh(geometry,new T.ShaderMaterial({
 transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`attribute float edge;varying float side,amount;
 void main(){side=edge;amount=position.z;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying float side,amount;
 void main(){gl_FragColor=vec4(.941,.98,1.,amount*(1.-smoothstep(.15,1.,abs(side))));}`
}))
wind.frustumCulled=false;wind.visible=false;overlay.add(wind)
export function motionEffects(d,dt,running){
 shade.visible=running&&(d.airborne||d.landing>.05)
 if(shade.visible){
  shade.position.copy(point(d.s,d.x,.07))
  shade.rotation.set(-Math.PI/2-grade(d.s),-d.yaw,0,'YXZ')
  shade.material.opacity=.8/(1+d.height*.23)
 }
 const speed=T.MathUtils.smoothstep(d.v,21,45)
 wind.visible=running&&!reduced.matches&&speed>0
 if(!wind.visible)return
 const w=innerWidth,h=innerHeight
 const gust=Math.sin(performance.now()*.0017)*.13+(d.travel-d.yaw)*.65
 let i=0
 for(const p of streaks){
  p.t=(p.t+dt*(.7+speed)*p.rate)%1
  const r=.23+p.t*p.t*.49,len=.025+.11*speed*p.t
  const x=p.x*r*2,y=.08-p.y*r*2
  const dx=(p.x+gust)*len*2,dy=-p.y*len*2
  const scale=2.4/Math.max(.001,Math.hypot(dx*w,dy*h))
  const u=dy*h*scale/w,v=-dx*w*scale/h
  const opacity=.46*speed*Math.sin(Math.PI*p.t)
  vertices.setXYZ(i++,x-u,y-v,opacity)
  vertices.setXYZ(i++,x+u,y+v,opacity)
  vertices.setXYZ(i++,x+dx-u,y+dy-v,opacity)
  vertices.setXYZ(i++,x+dx+u,y+dy+v,opacity)
 }
 vertices.needsUpdate=true
}
