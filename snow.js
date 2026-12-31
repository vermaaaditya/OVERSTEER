import {mud,coast} from './maps.mjs'
import {circuit} from './course.mjs'
import * as T from 'three'

const n=512, size=n*n
const height=new Float32Array(size),color=new Uint8Array(size*4),normal=color.slice(),orm=color.slice()
const byte=x=>Math.min(255,Math.max(0,x))
let seed=982
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function texture(bytes){
 const map=new T.DataTexture(bytes,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=4;map.needsUpdate=true
 return map
}
for(let octave=4;octave<=512;octave*=2){
 const data=Float32Array.from({length:octave**2},()=>rand()-.5)
 const sample=(i,j)=>data[(i%octave)+(j%octave)*octave]
 for(let i=0;i<size;i++){
 const u=i%n*octave/n,v=Math.floor(i/n)*octave/n,x=Math.floor(u),y=Math.floor(v)
 const a=u-x,b=v-y
 height[i]+=((1-b)*(sample(x,y)*(1-a)+sample(x+1,y)*a)+b*(sample(x,y+1)*(1-a)+sample(x+1,y+1)*a))*(4/octave)**.32
 }
}
const pure=color.slice(),pureOrm=color.slice()
for(let i=0;i<size;i++){
 const h=height[i],x=i%n,y=Math.floor(i/n)
 const lane=Math.abs(x/n-.5)*12
 const groove=Math.exp(-(((Math.abs(lane-1.87)-.95+h*.055)/.19)**2))
 const shade=byte(213+h*52+rand()*19-groove*49)
 const albedo=byte(202+h*73+rand()*28)
 pure.set([albedo*.91,albedo*.96,albedo,255],4*i)
 pureOrm.set([byte(235+36*h),byte(190+h*62),0,255],4*i)
 color.set([shade*.93,shade*.97,shade,255],4*i)
 const dx=height[y*n+(x+1)%n]-height[y*n+(x+n-1)%n]
 const dy=height[(i+n)%size]-height[(i+size-n)%size]
 normal.set([byte(128-dx*245),byte(128-dy*245),245,255],i*4)
 orm.set([byte(242-groove*65+35*h),byte(188+h*91-groove*88),0,255],4*i)
}
const map=texture(color),normalMap=texture(normal),aoMap=texture(orm)
// A 128 m rolling texture. Only the changed scanlines travel to the GPU.
// Three's partial texture updates expect RGBA rows.
const width=256,rows=2048,pixels=new Uint8Array(width*rows*4)
const tracks=new T.DataTexture(pixels,width,rows)
tracks.wrapT=T.RepeatWrapping
tracks.minFilter=tracks.magFilter=T.LinearFilter
tracks.needsUpdate=true
const cursor={value:-100}
let previousX=0,full=true
tracks.onUpdate=()=>{full=false}
export function resetSnow(){
 pixels.fill(0);tracks.clearUpdateRanges();tracks.needsUpdate=true;full=true;cursor.value=-100
}
export function press(d){
 if(d.dry&&!mud)return
 const s=d.s-1.35,end=Math.floor(s*16)
 const x=d.x-1.35*Math.sin(d.yaw-d.travel)
 if(d.v<.5||end<=Math.floor(cursor.value*16))return
 const start=cursor.value===-100?end-2:Math.max(Math.floor(cursor.value*16)+1,end-96)
 if(cursor.value===-100)previousX=x
 for(let r=start;r<=end;r++){
  const base=(r&(rows-1))*width*4
  pixels.fill(0,base,base+width*4)
  const center=previousX+(x-previousX)*(r-start+1)/(end-start+1)
  if(!d.airborne)for(const side of [-1,1]){
   const u=Math.round(width*(.5+(center+side*.94)/12))
   for(let j=Math.max(0,u-4);j<Math.min(width,u+4);j++)
    pixels[base+j*4]=Math.abs(j-u)>=3?102:r%3===0?255:200
  }
  if(!full)tracks.addUpdateRange(base,width*4)
 }
 previousX=x;cursor.value=s;tracks.needsUpdate=true
}
export function powder(ice=false,bank=false){
 const packed=bank?texture(pureOrm):aoMap
 const mat=new T.MeshStandardMaterial({map:bank?texture(pure):map,normalMap,aoMap:packed,roughnessMap:packed,roughness:ice?.39:1,metalness:ice?.13:0,
 color:bank?0xf4faff:ice?0x82b1c9:0xb3c5d4,side:T.DoubleSide})
 mat.normalScale.setScalar(ice?.23:.64)
 mat.customProgramCacheKey=()=>bank?"bank":"road"
 mat.onBeforeCompile=sh=>{
 sh.uniforms.ruts={value:tracks};sh.uniforms.cursor=cursor
 sh.fragmentShader='uniform sampler2D ruts;uniform float cursor;\n'+sh.fragmentShader
 .replace('#include <map_fragment>',`#include <map_fragment>
 float roadS=vMapUv.y*12.;
 ${circuit?"roadS+=1200.*floor((cursor-roadS+.25)/1200.);":""}
 vec2 rutUV=vec2(vMapUv.x,roadS/128.);
 float mask=${bank?'0.':'1.'}*step(0.,vMapUv.x)*step(vMapUv.x,1.)*step(cursor-88.,roadS)*step(roadS,cursor+.25);
 float rut=texture2D(ruts,rutUV).r*mask;
 diffuseColor.rgb*=1.-.39*rut;`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 float lip=texture2D(ruts,rutUV+vec2(.005,0.)).r-texture2D(ruts,rutUV-vec2(.005,0.)).r;
 normal=normalize(normal+normalize(dFdx(-vViewPosition))*.24*lip*mask);`)
 .replace('#include <opaque_fragment>',`// Approximate blue transmission from multiple scattering through packed snow.
 float wrap=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.);
 outgoingLight+=diffuseColor.rgb*vec3(.044,.097,.16)*(.48+wrap)*(1.-rut);
 #include <opaque_fragment>`)
 }
 return mat
}
export {normalMap}

// Linear albedo. Centre dashes repeat every six metres at the road UV scale.
export function summerGround(){
 if(mud)return marshGround()
 const tarmac=new Uint8Array(size*4),turf=new Uint8Array(size*4)
 for(let i=0;i<size;i++){
  const x=Math.abs((i%n+.5)/n-.5)*12,z=Math.floor(i/n)*12/n,h=height[i]
  const grain=rand()-.5
  const paint=byte(171+grain*52+h*25)
  const tar=byte(21+grain*15+6*h+Math.max(0,x-4.3)*12-4*Math.cos((x-.9)*3.25))
  const grass=byte(54+40*h+grain*25)
  const rgb=Math.abs(x-4.75)<.075?[paint,paint,paint*.91]:
    x<.079&&z%6<2.6?[paint,paint*.56,paint*.07]:[tar*.93,tar*.98,tar*1.04]
  tarmac.set([...rgb,255],i*4)
  turf.set([grass*(coast?.96:.53+h*.24),grass,grass*(coast?.51:.2),255],i*4)
 }
 const material=(pixels,scale)=>{
  const mat=new T.MeshStandardMaterial({map:texture(pixels),normalMap,roughness:.92,side:T.DoubleSide})
  mat.normalScale.setScalar(scale)
  return mat
 }
 return {asphalt:material(tarmac,.18),grass:material(turf,.81)}
}

// Shared terrain noise keeps mud, pooled water, and gloss in register.
function marshGround(){
 const dirt=new Uint8Array(size*4),peat=dirt.slice(),gloss=dirt.slice(),bumps=dirt.slice(),boards=dirt.slice()
 for(let i=0;i<size;i++){
  const j=i*4,h=height[i],v=Math.floor(i/n)/n,x=(i%n)/n*12-6
  const lane=Math.abs(x+.15*Math.sin(2*Math.PI*v)+.09*h)
  const rut=Math.exp(-((Math.abs(lane-1.82)-.94)**2)/.06)
  const pool=T.MathUtils.smoothstep(-h+.32*rut,.3,.63)
  const grit=(rand()-.5)*16
  const shade=byte(36+grit+14*h-11*rut+pool*16)
  dirt.set([shade,.49*shade+pool*5,.21*shade+pool*6,255],j)
  peat.set([byte(22+14*h+grit),byte(29+25*h+grit),byte(9+6*h),255],j)
  gloss.set([byte(248-rut*70),byte(207-pool*157-rut*34),0,255],j)
  const strength=.8-.78*pool
  bumps.set([128+(normal[j]-128)*strength,128+(normal[j+1]-128)*strength,249,255],j)
  const grain=63+12*h+grit+9*Math.sin(v*384*Math.PI)+5*Math.sin(Math.floor(v*32))
  const seam=(Math.floor(i/n)%16)<1
  boards.set(seam?[17,9,4,255]:[grain,.61*grain,.32*grain,255],j)
 }
 // Reuse the rolling tyre impression shader, omitting the snow transmission.
 const road=powder()
 road.map=texture(dirt);road.normalMap=texture(bumps)
 road.aoMap=road.roughnessMap=texture(gloss);road.color.setScalar(1)
 road.customProgramCacheKey=()=> 'marsh'
 const compile=road.onBeforeCompile
 road.onBeforeCompile=shader=>{
  compile(shader)
  shader.fragmentShader=shader.fragmentShader.replace(/outgoingLight\+=diffuseColor\.rgb[^;]*;/,'')
 }
 const grass=new T.MeshStandardMaterial({map:texture(peat),roughness:.87,normalMap,side:T.DoubleSide})
 const wood=new T.MeshStandardMaterial({map:texture(boards),roughness:.59,normalMap,side:T.DoubleSide})
 wood.normalScale.setScalar(.13)
 return {asphalt:road,grass,wood}
}
